import { bookedProposal, classifyTaskForDesk, countDeskActionItems, groupDeskTasks } from "@/lib/deskQueue";
import { checkRejectedReproposal, computeUnlockLevers } from "@/lib/rejectionGuard";
import { createSeedDatabase } from "@/lib/seed";
import { readDb, writeDb } from "@/lib/store";
import { isChange } from "@/lib/taskRoles";
import { createDraftTask, deleteDraftTask, proposeTask, respondToProposal, updateDraftTask, WorkflowError } from "@/lib/workflow";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";

const tempDirs: string[] = [];

function makeTempDb(refDate = new Date("2026-11-23T09:00:00")) {
	const dir = mkdtempSync(join(tmpdir(), "living-handshake-"));
	tempDirs.push(dir);
	const dbPath = join(dir, "db.json");
	const db = createSeedDatabase(refDate);
	return { dbPath, db, refDate };
}

afterEach(() => {
	while (tempDirs.length > 0) {
		rmSync(tempDirs.pop()!, { recursive: true, force: true });
	}
});

describe("rejectionGuard & computeUnlockLevers", () => {
	it("blocks on equal hours & equal deadline and suggests honest fit <= availableHours", () => {
		const db = createSeedDatabase(new Date("2026-11-23T09:00:00"));
		const rej = db.rejections[0]; // Carol, Payment API Integration, 10h, Fri 18:00, 6h available

		const levers = computeUnlockLevers({
			rejections: db.rejections,
			taskId: "task-new-payment",
			taskTitle: "  payment api integration  ",
			assigneeId: "carol",
			deadline: rej.rejectedDeadline,
			estimatedHours: 10,
			availableHours: 6
		});

		expect(levers.isBlocked).toBe(true);
		expect(levers.strictMaxHours).toBe(10);
		expect(levers.suggestedFitHours).toBe(6);
		expect(levers.suggestedNextDeadlineIso).toBeDefined();
		expect(Date.parse(levers.suggestedNextDeadlineIso!)).toBeGreaterThan(Date.parse(rej.rejectedDeadline));
	});

	it("clears guard strictly below rejected hours or strictly after rejected deadline", () => {
		const db = createSeedDatabase(new Date("2026-11-23T09:00:00"));
		const rej = db.rejections[0];

		const byHours = checkRejectedReproposal({
			db,
			taskId: "task-new-payment",
			taskTitle: "Payment API Integration",
			assigneeId: "carol",
			deadline: rej.rejectedDeadline,
			estimatedHours: 6,
			availableHours: 6
		});
		expect(byHours.blocked).toBe(false);

		const later = new Date(Date.parse(rej.rejectedDeadline) + 24 * 60 * 60 * 1000).toISOString();
		const byDeadline = checkRejectedReproposal({
			db,
			taskId: "task-new-payment",
			taskTitle: "Payment API Integration",
			assigneeId: "carol",
			deadline: later,
			estimatedHours: 10,
			availableHours: 6
		});
		expect(byDeadline.blocked).toBe(false);
	});
});

describe("deskQueue role × status classification", () => {
	it("routes PM drafts to Needs You while hiding drafts from ICs", () => {
		const db = createSeedDatabase(new Date("2026-11-23T09:00:00"));
		const alice = db.members.find(m => m.id === "alice")!;
		const carol = db.members.find(m => m.id === "carol")!;
		const draft = { ...db.tasks[0], id: "task-draft", status: "draft" as const };

		expect(classifyTaskForDesk(draft, alice)?.bucket).toBe("action");
		expect(classifyTaskForDesk(draft, carol)).toBeNull();
	});

	it("sorts sync_failed first and files legacy declined replacements with live blocks under Booked", () => {
		const db = createSeedDatabase(new Date("2026-11-23T09:00:00"));
		const alice = db.members.find(m => m.id === "alice")!;
		const carol = db.members.find(m => m.id === "carol")!;

		const syncFailed = { ...db.tasks[1], id: "t-sync", status: "sync_failed" as const, calendarEventIds: [] };
		const declinedLive = {
			...db.tasks[0],
			id: "t-declined-live",
			status: "rejected" as const,
			calendarEventIds: ["evt-wb-carol-1"]
		};

		const groupedAlice = groupDeskTasks([declinedLive, syncFailed], alice);
		expect(groupedAlice.action.map(x => x.task.id)).toEqual(["t-sync"]);
		expect(groupedAlice.scheduled.map(x => x.task.id)).toEqual(["t-declined-live"]);
		expect(countDeskActionItems([declinedLive, syncFailed], alice)).toBe(1);

		const carolClass = classifyTaskForDesk(declinedLive, carol);
		expect(carolClass?.bucket).toBe("scheduled");
	});

	it("keeps a legacy booking with its owner when a failed replacement reused the same slots", () => {
		const db = createSeedDatabase(new Date("2026-11-23T09:00:00"));
		const [carol, david] = ["carol", "david"].map(id => db.members.find(m => m.id === id)!);
		const booked = db.tasks[0].currentProposal;
		const replacement = { ...booked, version: 2, assigneeId: "david", estimatedHours: 6 };
		const task = { ...db.tasks[0], status: "sync_failed" as const, confirmedVersion: 2, currentProposal: replacement, proposalHistory: [booked, replacement] };
		const live = booked.proposedBlocks.map(b => ({ ...b, taskId: task.id, memberId: "carol", kind: "work_block" as const }));

		expect(bookedProposal(task, live)).toBe(booked);
		expect(classifyTaskForDesk(task, carol, live)?.bucket).toBe("scheduled");
		expect(classifyTaskForDesk(task, david, live)).toBeNull();
	});
});

describe("isChange", () => {
	it("marks a counter as a change, but not a fresh proposal to the same person after the counter was declined", async () => {
		const { dbPath, db } = makeTempDb();
		await writeDb(db, dbPath);
		const at = (minute: number) => new Date(2026, 10, 23, 10, minute).toISOString();
		const draft = await createDraftTask({ actorId: "alice", title: "Copy review", estimatedHours: 2, now: at(0), dbPath });
		const terms = { taskId: draft.id, deadline: "2026-11-27T10:00:00.000Z", estimatedHours: 2, dbPath };
		await proposeTask({ ...terms, actorId: "alice", assigneeId: "bob", now: at(1) });
		const countered = await respondToProposal({ taskId: draft.id, actorId: "bob", expectedVersion: 1, action: "counter", newDeadline: terms.deadline, newEstimatedHours: 3, now: at(2), dbPath });
		expect(isChange(countered.task, countered.task.currentProposal, (await readDb(dbPath)).rejections)).toBe(true);

		await respondToProposal({ taskId: draft.id, actorId: "alice", expectedVersion: 2, action: "decline", reason: "Need it at 2h", now: at(3), dbPath });
		const { task } = await proposeTask({ ...terms, actorId: "alice", assigneeId: "bob", now: at(4) });
		expect(isChange(task, task.currentProposal, (await readDb(dbPath)).rejections)).toBe(false);
	});
});

describe("workflow hardening (stale draft, live-booking delete guard, dependentTaskIds)", () => {
	it("rejects stale draft updates with 409 STALE_DRAFT when expectedUpdatedAt mismatches", async () => {
		const { dbPath, db } = makeTempDb();
		await writeDb(db, dbPath);

		const draft = await createDraftTask({
			actorId: "alice",
			title: "Initial Draft",
			estimatedHours: 3,
			now: "2026-11-23T10:00:00.000Z",
			dbPath
		});

		await updateDraftTask({
			taskId: draft.id,
			actorId: "alice",
			expectedUpdatedAt: draft.updatedAt,
			title: "Updated from Tab 1",
			now: "2026-11-23T10:01:00.000Z",
			dbPath
		});

		await expect(
			updateDraftTask({
				taskId: draft.id,
				actorId: "alice",
				expectedUpdatedAt: draft.updatedAt,
				title: "Stale Tab 2 Edit",
				now: "2026-11-23T10:02:00.000Z",
				dbPath
			})
		).rejects.toMatchObject({ status: 409, code: "STALE_DRAFT" });
	});

	it("blocks deleting a declined replacement that still owns live calendar blocks and returns dependentTaskIds", async () => {
		const { dbPath, db } = makeTempDb();
		await writeDb(db, dbPath);

		// Legacy data: a declined replacement of the confirmed OAuth task still owns its live blocks.
		db.tasks.find(t => t.id === "task-seed-oauth")!.status = "rejected";
		await writeDb(db, dbPath);

		await expect(deleteDraftTask({ taskId: "task-seed-oauth", actorId: "alice", dbPath })).rejects.toMatchObject({ status: 409, code: "HAS_LIVE_BOOKING" });

		// Create two drafts with a dependency to verify HAS_DEPENDENTS returns dependentTaskIds
		const parent = await createDraftTask({
			actorId: "alice",
			title: "Parent Draft",
			estimatedHours: 2,
			dbPath
		});
		const child = await createDraftTask({
			actorId: "alice",
			title: "Child Draft",
			estimatedHours: 2,
			dependsOnTaskIds: [parent.id],
			dbPath
		});
		try {
			await deleteDraftTask({ taskId: parent.id, actorId: "alice", dbPath });
			throw new Error("Expected HAS_DEPENDENTS");
		} catch (err) {
			expect(err).toBeInstanceOf(WorkflowError);
			expect((err as WorkflowError).code).toBe("HAS_DEPENDENTS");
			expect((err as WorkflowError).details?.dependentTaskIds).toEqual([child.id]);
		}
	});

	it("allocates strictly monotonic proposal versions", async () => {
		const { dbPath, db } = makeTempDb();
		await writeDb(db, dbPath);

		const draft = await createDraftTask({
			actorId: "alice",
			title: "Monotonic Version Test",
			estimatedHours: 2,
			dbPath
		});
		const { task: v1 } = await proposeTask({
			taskId: draft.id,
			actorId: "alice",
			assigneeId: "bob",
			deadline: "2026-11-27T18:00:00.000Z",
			estimatedHours: 2,
			now: "2026-11-23T12:00:00.000Z",
			dbPath
		});
		expect(v1.currentProposal.version).toBe(1);
	});
});
