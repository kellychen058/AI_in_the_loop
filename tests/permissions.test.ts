import { classifyTaskForDesk } from "@/lib/deskQueue";
import { createSeedDatabase } from "@/lib/seed";
import { readDb, updateDb, writeDb } from "@/lib/store";
import type { Task } from "@/lib/types";
import { createDraftTask, deleteDraftTask, proposeTask, respondToProposal, updateDraftTask, WorkflowError } from "@/lib/workflow";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

// Seed week: Mon 2026-11-23 (local).
const local = (day: number, hour: number, minute = 0) => new Date(2026, 10, day, hour, minute).toISOString();

let dbPath: string;
let tempDir: string;

beforeEach(async () => {
	tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "ai-loop-permissions-test-"));
	dbPath = path.join(tempDir, "db.json");
	await writeDb(createSeedDatabase(new Date("2026-11-23T10:00:00")), dbPath);
});

afterEach(async () => {
	await fs.rm(tempDir, { recursive: true, force: true });
});

async function expectError(promise: Promise<unknown>, status: number, code: string) {
	const error = await promise.then(
		() => undefined,
		(e: unknown) => e
	);
	expect(error).toBeInstanceOf(WorkflowError);
	expect(error).toMatchObject({ status, code });
}

async function declinedTask(): Promise<Task> {
	const draft = await createDraftTask({ actorId: "alice", title: "Docs sweep", estimatedHours: 2, dbPath });
	const { task } = await proposeTask({
		taskId: draft.id,
		actorId: "alice",
		assigneeId: "bob",
		deadline: local(27, 18),
		estimatedHours: 2,
		now: local(23, 10),
		dbPath
	});
	return (
		await respondToProposal({
			taskId: task.id,
			actorId: "bob",
			expectedVersion: task.currentProposal.version,
			action: "decline",
			reason: "On leave Friday.",
			now: local(23, 11),
			dbPath
		})
	).task;
}

describe("PM-only assignment", () => {
	it("rejects non-PM writes with 403 PM_ONLY and a different PM with NOT_ASSIGNER", async () => {
		const draft = await createDraftTask({ actorId: "alice", title: "Runbook", estimatedHours: 2, dbPath });
		const cases: Array<() => Promise<unknown>> = [
			() => createDraftTask({ actorId: "carol", title: "x", estimatedHours: 1, dbPath }),
			() => updateDraftTask({ taskId: draft.id, actorId: "bob", title: "x", dbPath }),
			() => deleteDraftTask({ taskId: draft.id, actorId: "david", dbPath }),
			() =>
				proposeTask({
					taskId: draft.id,
					actorId: "bob",
					assigneeId: "carol",
					deadline: local(27, 18),
					estimatedHours: 2,
					dbPath
				})
		];
		for (const run of cases) await expectError(run(), 403, "PM_ONLY");

		await updateDb(db => {
			db.members.find(m => m.id === "bob")!.role = "pm";
		}, dbPath);
		await expectError(updateDraftTask({ taskId: draft.id, actorId: "bob", title: "x", dbPath }), 403, "NOT_ASSIGNER");
	});

	it("allows GitHub teammates to propose their own drafts and protects them from other members", async () => {
		await updateDb(db => {
			for (const member of db.members) member.githubLogin = member.id;
		}, dbPath);
		const draft = await createDraftTask({ actorId: "bob", title: "Runbook", estimatedHours: 2, dbPath });
		const terms = { taskId: draft.id, assigneeId: "david", deadline: local(27, 18), estimatedHours: 2, now: local(23, 10), dbPath };
		await expectError(updateDraftTask({ ...terms, actorId: "alice", title: "other" }), 403, "NOT_ASSIGNER");
		await expectError(deleteDraftTask({ ...terms, actorId: "carol" }), 403, "NOT_ASSIGNER");
		await expectError(proposeTask({ ...terms, actorId: "alice" }), 403, "NOT_ASSIGNER");
		const { task } = await proposeTask({ ...terms, actorId: "bob" });
		expect(task.status).toBe("pending_assignee");
	});
});

describe("declined tasks return to the assigning PM", () => {
	it("surfaces in the PM action inbox, and deleting keeps rejection memory", async () => {
		const task = await declinedTask();
		const db = await readDb(dbPath);
		expect(
			["alice", "bob"].map(
				id =>
					classifyTaskForDesk(
						task,
						db.members.find(m => m.id === id)!
					)?.bucket
			)
		).toEqual(["action", undefined]);

		await expectError(deleteDraftTask({ taskId: task.id, actorId: "bob", dbPath }), 403, "PM_ONLY");
		await deleteDraftTask({ taskId: task.id, actorId: "alice", now: local(23, 12), dbPath });

		const after = await readDb(dbPath);
		expect(after.tasks.some(t => t.id === task.id)).toBe(false);
		expect(after.rejections.some(r => r.taskId === task.id)).toBe(true);
		expect(after.auditLog.at(-1)).toMatchObject({ action: "task_deleted", actorId: "alice", taskId: task.id });
	});
});
