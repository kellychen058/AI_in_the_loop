// @vitest-environment jsdom
import { TaskContract } from "@/components/TaskContract";
import { createSeedDatabase } from "@/lib/seed";
import type { AppDatabase, AssignmentSuggestion, Task } from "@/lib/types";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Calendar preview has its own requests; this suite exercises the real task editor.
vi.mock("@/components/MiniCalendarStrip", () => ({ MiniCalendarStrip: () => null }));

interface PendingSuggestion {
	body: { estimatedHours: number; deadline: string };
	signal: AbortSignal | undefined;
	resolve: (response: Response) => void;
	reject: (error: Error) => void;
}

let host: HTMLDivElement;
let root: Root;
let db: AppDatabase;
let task: Task;
let pending: PendingSuggestion[];
const deadline = new Date(2026, 11, 4, 18).toISOString();
const nextDeadline = new Date(2026, 11, 7, 18).toISOString();

function response(reason: string, overrides: Partial<AssignmentSuggestion> = {}): Response {
	return new Response(
		JSON.stringify({
			suggestedAssigneeId: "bob",
			suggestedDeadline: deadline,
			aiReasoning: reason,
			avoidedRejections: [],
			usedFallbackAi: false,
			...overrides
		} satisfies AssignmentSuggestion)
	);
}

async function render() {
	await act(async () =>
		root.render(
			createElement(TaskContract, {
				task,
				db,
				currentUserId: "alice",
				onDone: async () => {}
			})
		)
	);
}

function button(text: string) {
	const match = [...host.querySelectorAll("button")].find(b => b.textContent?.includes(text));
	expect(match, `Missing button: ${text}`).toBeDefined();
	return match!;
}

async function ask() {
	await act(async () => button("Suggest").click());
}

async function edit(selector: string, value: string) {
	const input = host.querySelector<HTMLInputElement | HTMLTextAreaElement>(selector)!;
	expect(input).not.toBeNull();
	await act(async () => {
		const prototype = input instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
		Object.getOwnPropertyDescriptor(prototype, "value")!.set!.call(input, value);
		input.dispatchEvent(new Event("input", { bubbles: true }));
		input.dispatchEvent(new Event("change", { bubbles: true }));
	});
}

beforeEach(async () => {
	vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
	db = createSeedDatabase(new Date(2026, 10, 30, 9));
	task = structuredClone(db.tasks[0]);
	task.title = "K1 suggestion test";
	task.status = "draft";
	task.currentProposal = { ...task.currentProposal, assigneeId: "bob", proposedBy: "alice", estimatedHours: 2, deadline, proposedBlocks: [] };
	task.proposalHistory = [task.currentProposal];
	task.calendarEventIds = [];
	db.tasks = [task];
	db.rejections = [];
	pending = [];
	vi.stubGlobal(
		"fetch",
		vi.fn((url: string, init?: RequestInit) => {
			if (url === "/api/tasks/suggest") {
				// Deliberately ignores abort so response guards must still work.
				return new Promise<Response>((resolve, reject) =>
					pending.push({
						body: JSON.parse(String(init?.body)),
						signal: init?.signal ?? undefined,
						resolve,
						reject
					})
				);
			}
			if (url === "/api/workload") {
				return Promise.resolve(new Response(JSON.stringify({ breakdowns: [], affectedDependents: [] })));
			}
			throw new Error(`Unexpected endpoint: ${url}`);
		})
	);
	host = document.createElement("div");
	document.body.appendChild(host);
	root = createRoot(host);
	await render();
});

afterEach(async () => {
	await act(async () => root.unmount());
	host.remove();
	vi.unstubAllGlobals();
});

describe("TaskContract suggestion validity", () => {
	it.each([
		["hours", 'input[type="number"]', "10"],
		["deadline", 'input[type="date"]', "2026-12-07"],
		["title", 'input[placeholder="Task title"]', "Changed scope"],
		["description", "textarea", "Different deliverable"]
	])("clears a completed suggestion after editing %s", async (field, selector, value) => {
		await ask();
		await act(async () => pending[0].resolve(response("original suggestion")));
		expect(host.textContent).toContain("original suggestion");
		if (field === "description") await act(async () => button("Edit scope").click());
		await edit(selector, value);
		expect(host.textContent).not.toContain("original suggestion");
	});

	it("clears a suggestion after choosing another assignee", async () => {
		await ask();
		await act(async () => pending[0].resolve(response("original suggestion")));
		await act(async () =>
			[...host.querySelectorAll("label")]
				.find(l => l.textContent?.includes("David"))!
				.querySelector("input")!
				.click()
		);
		expect(host.textContent).not.toContain("original suggestion");
	});

	it("does not resurrect a completed result after inputs change A → B → A", async () => {
		await ask();
		await act(async () => pending[0].resolve(response("old A")));
		await edit('input[type="number"]', "3");
		await edit('input[type="number"]', "2");
		expect(host.textContent).not.toContain("old A");
	});

	it("keeps an unchanged poll but clears results on server rejection", async () => {
		await ask();
		await act(async () => pending[0].resolve(response("valid until rejected")));
		db = structuredClone(db);
		task = db.tasks[0];
		await render();
		expect(host.textContent).toContain("valid until rejected");
		task = { ...task, status: "rejected", updatedAt: new Date(2026, 10, 30, 10).toISOString() };
		db.tasks = [task];
		await render();
		expect(host.textContent).not.toContain("valid until rejected");
	});

	it("discards an old response without overwriting assignee or deadline or clearing the new request", async () => {
		await ask();
		await edit('input[type="number"]', "10");
		expect(pending[0].signal?.aborted).toBe(true);
		expect(button("Suggest").disabled).toBe(false);
		await ask();
		expect(pending[1].body.estimatedHours).toBe(10);
		await act(async () =>
			pending[0].resolve(
				response("obsolete response", {
					suggestedAssigneeId: "david",
					suggestedDeadline: nextDeadline
				})
			)
		);
		expect(host.textContent).not.toContain("obsolete response");
		expect(host.querySelector<HTMLInputElement>('input[type="date"]')!.value).toBe("2026-12-04");
		expect(button("Suggest").disabled).toBe(true);
		await act(async () => pending[1].resolve(response("new 10h response")));
		expect(host.textContent).toContain("new 10h response");
		expect(button("Suggest").disabled).toBe(false);
	});

	it("keeps a fresh response visible after applying its suggested assignee and deadline", async () => {
		await ask();
		await act(async () =>
			pending[0].resolve(
				response("fresh new terms", {
					suggestedAssigneeId: "david",
					suggestedDeadline: nextDeadline
				})
			)
		);
		expect(host.textContent).toContain("AI suggests David");
		expect(host.textContent).toContain("fresh new terms");
		expect(host.querySelector<HTMLInputElement>('input[type="date"]')!.value).toBe("2026-12-07");
		// Identical server poll does not undo a dirty editor or discard the new result.
		db = structuredClone(db);
		task = db.tasks[0];
		await render();
		expect(host.textContent).toContain("fresh new terms");
	});

	it("keeps the latest A result when earlier A and B responses finish afterwards", async () => {
		await ask();
		await edit('input[type="number"]', "3");
		await ask();
		await edit('input[type="number"]', "2");
		await ask();
		expect(pending.map(request => request.body.estimatedHours)).toEqual([2, 3, 2]);
		await act(async () => pending[2].resolve(response("latest A")));
		await act(async () =>
			pending[0].resolve(
				response("obsolete A", {
					suggestedAssigneeId: "david",
					suggestedDeadline: nextDeadline
				})
			)
		);
		await act(async () => pending[1].resolve(response("obsolete B")));
		expect(host.textContent).toContain("latest A");
		expect(host.textContent).not.toContain("obsolete A");
		expect(host.textContent).not.toContain("obsolete B");
		expect(host.querySelector<HTMLInputElement>('input[type="date"]')!.value).toBe("2026-12-04");
	});

	it("does not apply a pending result after the task is rejected remotely", async () => {
		await ask();
		task = { ...task, status: "rejected", updatedAt: new Date(2026, 10, 30, 10).toISOString() };
		db = { ...db, tasks: [task] };
		await render();
		await act(async () =>
			pending[0].resolve(
				response("before rejection", {
					suggestedAssigneeId: "david",
					suggestedDeadline: nextDeadline
				})
			)
		);
		expect(host.textContent).not.toContain("before rejection");
		expect(host.querySelector<HTMLInputElement>('input[type="date"]')!.value).toBe("2026-12-04");
	});

	it("ignores obsolete network failures and lets the new request finish", async () => {
		await ask();
		await edit('input[type="number"]', "10");
		await ask();
		await act(async () => pending[0].reject(new Error("obsolete network failure")));
		expect(host.textContent).not.toContain("obsolete network failure");
		expect(button("Suggest").disabled).toBe(true);
		await act(async () => pending[1].resolve(response("current result")));
		expect(host.textContent).toContain("current result");
	});

	it("recovers from a current network failure and can request again", async () => {
		await ask();
		await act(async () => pending[0].reject(new Error("offline")));
		expect(host.textContent).toContain("Could not load an AI suggestion. Please try again.");
		expect(button("Suggest").disabled).toBe(false);
		await ask();
		await act(async () => pending[1].resolve(response("recovered result")));
		expect(host.textContent).toContain("recovered result");
	});
});
