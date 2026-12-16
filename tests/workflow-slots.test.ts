import { POST as previewBlocks } from "@/app/api/calendar/route";
import { LocalCalendarAdapter, retryTaskSync } from "@/lib/calendar/adapter";
import { createSeedDatabase } from "@/lib/seed";
import * as store from "@/lib/store";
import type { ProposedBlock, Task } from "@/lib/types";
import { createDraftTask, proposeTask, rescheduleTask, respondToProposal, WorkflowError } from "@/lib/workflow";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { readDb, updateDb, writeDb } = store;

const NOW = "2026-11-23T01:00:00.000Z";
const FRIDAY = "2026-11-27T10:00:00.000Z";
const PAST = "2026-11-20T10:00:00.000Z";
const HOUR_MS = 60 * 60 * 1000;

let dbPath: string;
let tempDir: string;

beforeEach(async () => {
	tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "ai-loop-slots-test-"));
	dbPath = path.join(tempDir, "db.json");
	await writeDb(createSeedDatabase(new Date("2026-11-23T10:00:00")), dbPath);
});

afterEach(async () => {
	vi.restoreAllMocks();
	vi.useRealTimers();
	await fs.rm(tempDir, { recursive: true, force: true });
});

async function draft(title: string) {
	return createDraftTask({ actorId: "alice", title, estimatedHours: 4, now: NOW, dbPath });
}

async function propose(title: string, terms: { hours?: number; deadline?: string } = {}) {
	const { id } = await draft(title);
	const { task } = await proposeTask({
		taskId: id,
		actorId: "alice",
		assigneeId: "bob",
		deadline: terms.deadline ?? FRIDAY,
		estimatedHours: terms.hours ?? 4,
		now: NOW,
		dbPath
	});
	return task;
}

async function respond(task: Task, action: "accept" | "counter", terms: { actorId?: string; hours?: number; deadline?: string } = {}) {
	const result = await respondToProposal({
		taskId: task.id,
		actorId: terms.actorId ?? "bob",
		expectedVersion: task.currentProposal.version,
		action,
		newDeadline: action === "counter" ? (terms.deadline ?? FRIDAY) : undefined,
		newEstimatedHours: terms.hours,
		now: NOW,
		dbPath
	});
	return result.task;
}

async function setCalendarOutage(simulateCalendarFailure: boolean) {
	await updateDb(db => {
		db.settings.simulateCalendarFailure = simulateCalendarFailure;
	}, dbPath);
}

async function expectRejected(promise: Promise<unknown>, code: string) {
	const error = await promise.then(
		() => undefined,
		(e: unknown) => e
	);
	expect(error).toBeInstanceOf(WorkflowError);
	expect(error).toMatchObject({ status: 409, code });
	return error as WorkflowError;
}

function totalHours(blocks: ProposedBlock[]) {
	return blocks.reduce((sum, b) => sum + (Date.parse(b.end) - Date.parse(b.start)) / HOUR_MS, 0);
}

function overlaps(a: ProposedBlock[], b: ProposedBlock[]) {
	return a.some(x => b.some(y => Date.parse(x.start) < Date.parse(y.end) && Date.parse(y.start) < Date.parse(x.end)));
}

async function bookedBlocks(taskId: string) {
	return (await readDb(dbPath)).calendarEvents.filter(e => e.taskId === taskId);
}

describe("two tasks are never booked into the same slot", () => {
	it("gives two pending tasks for the same person separate slots, and books both", async () => {
		const first = await propose("First task");
		const second = await propose("Second task");
		expect(overlaps(first.currentProposal.proposedBlocks, second.currentProposal.proposedBlocks)).toBe(false);

		expect((await respond(first, "accept")).status).toBe("confirmed");
		expect((await respond(second, "accept")).status).toBe("confirmed");

		const [a, b] = [await bookedBlocks(first.id), await bookedBlocks(second.id)];
		expect([totalHours(a), totalHours(b)]).toEqual([4, 4]);
		expect(overlaps(a, b)).toBe(false);
	});

	it("keeps the slots of a counter-proposed task reserved", async () => {
		const countered = await respond(await propose("Countered task"), "counter", { hours: 5 });
		const other = await propose("Other task");
		expect(overlaps(countered.currentProposal.proposedBlocks, other.currentProposal.proposedBlocks)).toBe(false);
	});

	it("keeps the slots of a sync_failed task reserved until the retry books them", async () => {
		const failed = await propose("Outage task");
		await setCalendarOutage(true);
		expect((await respond(failed, "accept")).status).toBe("sync_failed");
		await setCalendarOutage(false);

		const other = await propose("Proposed during outage");
		await respond(other, "accept");
		expect((await retryTaskSync({ taskId: failed.id, dbPath })).ok).toBe(true);

		expect(overlaps(await bookedBlocks(failed.id), await bookedBlocks(other.id))).toBe(false);
	});

	it.each(["local write", "success", "failure"])("ignores stale retry %s after a reschedule", async outcome => {
		const pending = await propose("Rescheduled during retry");
		await setCalendarOutage(true);
		const failed = await respond(pending, "accept");
		await setCalendarOutage(false);

		const adapter = new LocalCalendarAdapter(dbPath);
		const write = adapter.syncTaskBlocks.bind(adapter);
		vi.spyOn(adapter, "syncTaskBlocks").mockImplementationOnce(async params => {
			await rescheduleTask({ taskId: failed.id, actorId: "alice", newDeadline: FRIDAY, newEstimatedHours: 2, now: NOW, dbPath });
			if (outcome === "failure") throw new Error("Old provider failure");
			if (outcome === "success") return { eventIds: ["old-event"] };
			return write(params);
		});

		const result = await retryTaskSync({ taskId: failed.id, dbPath, adapter });
		const db = await readDb(dbPath);
		const latest = db.tasks.find(t => t.id === failed.id)!;
		expect(latest.status).toBe("pending_assignee");
		expect(latest.syncError).toBeUndefined();
		expect(await bookedBlocks(failed.id)).toEqual([]);
		expect(db.auditLog.at(-1)?.action).toBe("task_rescheduled");
		expect(result).toMatchObject({ ok: false, status: 409 });
	});

	it("does not let an unsigned proposal block other work; the first signature gets the slots", async () => {
		const huge = await propose("Huge unsigned task", { hours: 60 });
		const small = await propose("Small task");
		expect(totalHours(small.currentProposal.proposedBlocks)).toBe(4);

		expect((await respond(small, "accept")).status).toBe("confirmed");
		await expectRejected(respond(huge, "accept"), "SLOT_TAKEN");

		const countered = await respond(huge, "counter", { hours: 60 });
		await respond(countered, "accept", { actorId: "alice" });
		expect(overlaps(await bookedBlocks(huge.id), await bookedBlocks(small.id))).toBe(false);
	});

	it("lets a rescheduled task reuse its own slots", async () => {
		const confirmed = await respond(await propose("Moved task"), "accept");
		const { task } = await rescheduleTask({
			taskId: confirmed.id,
			actorId: "alice",
			newDeadline: FRIDAY,
			now: NOW,
			dbPath
		});
		expect(task.currentProposal.proposedBlocks).toEqual(confirmed.currentProposal.proposedBlocks);
	});

	it("previews the same slots that the proposal will get", async () => {
		await propose("Already pending");
		vi.useFakeTimers({ now: new Date(NOW), toFake: ["Date"] });
		const db = await readDb(dbPath);
		vi.spyOn(store, "readDb").mockResolvedValue(db);

		const response = await previewBlocks(
			new Request("http://localhost/api/calendar", {
				method: "POST",
				body: JSON.stringify({ memberId: "bob", estimatedHours: 4, deadline: FRIDAY })
			})
		);
		const preview = (await response.json()) as { blocks: ProposedBlock[] };
		vi.restoreAllMocks();

		const next = await propose("Next task");
		expect(preview.blocks).toEqual(next.currentProposal.proposedBlocks);
	});
});

describe("accepting re-checks that the signed slots are still free", () => {
	it("refuses a clash without changing anything, and a same-terms counter gets new slots", async () => {
		const task = await propose("Clashing task");
		const [block] = task.currentProposal.proposedBlocks;
		await updateDb(db => {
			db.calendarEvents.push({
				id: "evt-late-meeting",
				memberId: "bob",
				title: "Added after the proposal",
				start: block.start,
				end: block.end,
				kind: "meeting"
			});
		}, dbPath);
		const before = await readDb(dbPath);

		await expectRejected(respond(task, "accept"), "SLOT_TAKEN");
		expect(await readDb(dbPath)).toEqual(before);

		const countered = await respond(task, "counter");
		expect(overlaps(countered.currentProposal.proposedBlocks, [block])).toBe(false);
		expect((await respond(countered, "accept", { actorId: "alice" })).status).toBe("confirmed");
	});

	it("ignores other people's bookings and blocks that only touch", async () => {
		const task = await propose("Neighbouring task");
		const [block] = task.currentProposal.proposedBlocks;
		const meeting = { title: "Meeting", kind: "meeting" as const };
		const hourBefore = new Date(Date.parse(block.start) - HOUR_MS).toISOString();
		await updateDb(db => {
			db.calendarEvents.push(
				{ ...meeting, id: "evt-other", memberId: "carol", start: block.start, end: block.end },
				{ ...meeting, id: "evt-touching", memberId: "bob", start: hourBefore, end: block.start }
			);
		}, dbPath);
		expect((await respond(task, "accept")).status).toBe("confirmed");
	});
});

describe("work that does not fit before the deadline", () => {
	it("refuses a proposal, counter-proposal or reschedule with no free time, changing nothing", async () => {
		const { id } = await draft("Too late");
		const pending = await propose("Pending task");
		const confirmed = await respond(await propose("Confirmed task"), "accept");
		const before = await readDb(dbPath);

		await expectRejected(
			proposeTask({
				taskId: id,
				actorId: "alice",
				assigneeId: "bob",
				deadline: PAST,
				estimatedHours: 4,
				now: NOW,
				dbPath
			}),
			"NO_FREE_SLOTS"
		);
		await expectRejected(respond(pending, "counter", { deadline: PAST }), "NO_FREE_SLOTS");
		await expectRejected(
			rescheduleTask({
				taskId: confirmed.id,
				actorId: "alice",
				newDeadline: PAST,
				now: NOW,
				dbPath
			}),
			"NO_FREE_SLOTS"
		);
		expect(await readDb(dbPath)).toEqual(before);
	});

	it("refuses to accept after the deadline, or a stored proposal without blocks", async () => {
		const expired = await propose("Expired task");
		await expectRejected(
			respondToProposal({
				taskId: expired.id,
				actorId: "bob",
				expectedVersion: 1,
				action: "accept",
				now: FRIDAY,
				dbPath
			}),
			"NO_FREE_SLOTS"
		);

		await updateDb(db => {
			db.tasks.find(t => t.id === expired.id)!.currentProposal.proposedBlocks = [];
		}, dbPath);
		await expectRejected(respond(expired, "accept"), "NO_FREE_SLOTS");
		expect(await bookedBlocks(expired.id)).toEqual([]);
	});

	it("still lets the assignee accept a partial fit, and records what was not placed", async () => {
		const task = await propose("Big task", { hours: 60 });
		const placed = totalHours(task.currentProposal.proposedBlocks);
		expect(placed).toBeGreaterThan(0);
		expect(placed).toBeLessThan(60);

		expect((await respond(task, "accept")).status).toBe("confirmed");
		const entry = (await readDb(dbPath)).auditLog.find(e => e.taskId === task.id && e.action === "task_confirmed");
		expect(entry?.summary).toContain(`partial booking: ${placed}h placed, ${60 - placed}h unplaced`);
		expect(entry?.metadata).toMatchObject({ scheduledHours: placed, unplacedHours: 60 - placed });
	});

	it.each([4, 0.575])("does not mention a partial booking when all %sh fit", async hours => {
		const task = await respond(await propose("Normal task", { hours }), "accept");
		const entry = (await readDb(dbPath)).auditLog.find(e => e.taskId === task.id && e.action === "task_confirmed");
		expect(entry?.summary).not.toContain("partial");
		expect(entry?.metadata).toEqual({ version: 1 });
	});
});
