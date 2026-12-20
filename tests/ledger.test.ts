import { retryTaskSync } from "@/lib/calendar/adapter";
import { buildLedgerCards, buildLedgerDeclines } from "@/lib/ledger";
import { createSeedDatabase } from "@/lib/seed";
import { readDb, updateDb, writeDb } from "@/lib/store";
import { createDraftTask, deleteDraftTask, proposeTask, respondToProposal } from "@/lib/workflow";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const local = (day: number, hour: number) => new Date(2026, 10, day, hour).toISOString();
let dbPath: string;
let tempDir: string;

beforeEach(async () => {
	tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "ai-loop-ledger-test-"));
	dbPath = path.join(tempDir, "db.json");
	await writeDb(createSeedDatabase(new Date("2026-11-23T08:00:00")), dbPath);
});

afterEach(async () => {
	await fs.rm(tempDir, { recursive: true, force: true });
});

const setOutage = (on: boolean) =>
	updateDb(db => {
		db.settings.simulateCalendarFailure = on;
	}, dbPath);

async function proposed(title: string, assigneeId: string) {
	const draft = await createDraftTask({ actorId: "alice", title, estimatedHours: 2, now: local(23, 9), dbPath });
	return (await proposeTask({ taskId: draft.id, actorId: "alice", assigneeId, deadline: local(27, 18), estimatedHours: 2, now: local(23, 10), dbPath })).task;
}

describe("buildLedgerCards", () => {
	it("reads a counter, a failed booking and its retry as plain lines without versions", async () => {
		const task = await proposed("Review onboarding copy", "bob");
		const countered = await respondToProposal({
			taskId: task.id,
			actorId: "bob",
			expectedVersion: 1,
			action: "counter",
			newDeadline: local(27, 18),
			newEstimatedHours: 3,
			note: "Copy is longer.",
			now: local(23, 11),
			dbPath
		});
		await setOutage(true);
		await respondToProposal({ taskId: task.id, actorId: "alice", expectedVersion: countered.task.currentProposal.version, action: "accept", now: local(23, 12), dbPath });
		await setOutage(false);
		await retryTaskSync({ taskId: task.id, actorId: "alice", dbPath });

		const [card] = buildLedgerCards(await readDb(dbPath));
		expect(card).toMatchObject({ title: "Review onboarding copy", status: { label: "Booked" } });
		expect(card.events.map(e => `${e.actor} ${e.text}`)).toEqual([
			"Alice drafted it by hand",
			"Alice proposed to Bob · 2h, due Fri, Nov 27",
			"Bob asked for changes · 2h → 3h: “Copy is longer.”",
			"Alice accepted Bob's changes",
			"Calendar write failed (simulated outage)",
			"Alice retried the calendar",
			expect.stringMatching(/^Calendar booked 3h for Bob \(/)
		]);
	});
});

describe("buildLedgerCards provenance", () => {
	it("credits extracted drafts to the rules or the model, and skips drafts deleted untouched", async () => {
		const extracted = await createDraftTask({ actorId: "alice", title: "Fix login bug", estimatedHours: 2, now: local(23, 9), dbPath });
		const dropped = await createDraftTask({ actorId: "alice", title: "Scratch", estimatedHours: 1, now: local(23, 9), dbPath });
		await deleteDraftTask({ taskId: dropped.id, actorId: "alice", dbPath });
		await updateDb(db => {
			db.tasks.find(t => t.id === extracted.id)!.aiGenerated = true;
			db.auditLog = db.auditLog.filter(e => e.taskId !== extracted.id);
			db.meetings.push({ id: "mtg-sync", title: "Design sync", rawNotes: "Carol fixes the login bug.", createdBy: "alice", createdAt: local(23, 9), usedFallbackAi: true });
			db.auditLog.push({
				id: "aud-x",
				timestamp: local(23, 9),
				actorId: "alice",
				action: "meeting_ingested",
				summary: "Ingested Design sync.",
				metadata: { meetingId: "mtg-sync", taskIds: [extracted.id], usedFallbackAi: true }
			});
		}, dbPath);

		const cards = buildLedgerCards(await readDb(dbPath));
		expect(cards.find(c => c.taskId === extracted.id)?.events.map(e => `${e.actor} ${e.text}`)).toEqual(["Rule-based draft from Design sync notes"]);
		expect(cards.some(c => c.taskId === dropped.id)).toBe(false);
	});
});

describe("buildLedgerDeclines", () => {
	it("names whose terms were declined and the override that followed", async () => {
		const task = await proposed("Fix login bug", "carol");
		await respondToProposal({ taskId: task.id, actorId: "carol", expectedVersion: 1, action: "decline", reason: "Overloaded this week", now: local(23, 11), dbPath });
		await proposeTask({
			taskId: task.id,
			actorId: "alice",
			assigneeId: "carol",
			deadline: local(27, 18),
			estimatedHours: 2,
			overrideRejectedReason: "Migration finished early.",
			now: local(23, 11),
			dbPath
		});

		const [latest] = buildLedgerDeclines(await readDb(dbPath));
		expect(latest).toMatchObject({
			taskTitle: "Fix login bug",
			live: true,
			text: "Carol declined Alice's 2h due Fri, Nov 27",
			reason: "Overloaded this week",
			override: { by: "Alice", reason: "Migration finished early." }
		});
	});
});
