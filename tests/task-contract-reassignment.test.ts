// @vitest-environment jsdom
import { TaskContract } from "@/components/TaskContract";
import { createSeedDatabase } from "@/lib/seed";
import type { Task } from "@/lib/types";
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";

vi.mock("@/components/MiniCalendarStrip", () => ({ MiniCalendarStrip: () => null }));

it("only offers reassignment using a successful workload check of the current terms", async () => {
	vi.useFakeTimers();
	vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
	const db = createSeedDatabase(new Date(2026, 10, 30, 9));
	const prior = db.rejections[0];
	const proposal = {
		...db.tasks[0].currentProposal,
		assigneeId: prior.rejectedAssigneeId,
		proposedBy: "alice",
		deadline: prior.rejectedDeadline,
		estimatedHours: prior.estimatedHours
	};
	const task: Task = {
		...db.tasks[0],
		id: prior.taskId,
		title: prior.taskTitle,
		status: "rejected",
		currentProposal: proposal,
		proposalHistory: [proposal]
	};
	const pending: Array<(response: Response) => void> = [];
	vi.stubGlobal(
		"fetch",
		vi.fn(() => new Promise<Response>(resolve => pending.push(resolve)))
	);
	const host = document.createElement("div");
	document.body.append(host);
	const root = createRoot(host);

	async function respond(response: Response) {
		await act(async () => {
			await vi.advanceTimersByTimeAsync(180);
			pending.shift()!(response);
		});
	}

	async function editHours(value: string) {
		const input = host.querySelector<HTMLInputElement>('input[type="number"]')!;
		await act(async () => {
			Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
			input.dispatchEvent(new Event("input", { bubbles: true }));
		});
	}

	const workload = () =>
		Response.json({
			breakdowns: [
				prior.workloadSnapshot,
				{
					...prior.workloadSnapshot,
					memberId: "david",
					availableHours: 15,
					remainingAfterTask: 15 - prior.estimatedHours,
					status: "ok"
				}
			],
			affectedDependents: []
		});

	try {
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
		await respond(workload());
		expect(host.textContent).toContain("Switch to David");

		await editHours("20");
		expect(host.textContent).not.toContain("Switch to David");
		await respond(Response.json({ error: "Workload unavailable" }, { status: 500 }));
		expect(host.textContent).not.toContain("Switch to David");

		await editHours("10");
		expect(host.textContent).not.toContain("Switch to David");
		await respond(workload());
		expect(host.textContent).toContain("Switch to David");
	} finally {
		await act(async () => root.unmount());
		host.remove();
		vi.unstubAllGlobals();
		vi.useRealTimers();
	}
});

it("does not submit a reschedule to a removed assignee", async () => {
	vi.useFakeTimers();
	vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
	const seed = createSeedDatabase(new Date(2026, 10, 30, 9));
	const db = { ...seed, members: seed.members.map(m => (m.id === "carol" ? { ...m, removed: true } : m)) };
	const task = db.tasks.find(t => t.id === "task-seed-oauth")!;
	const fetchMock = vi.fn(async (url: string) => (url === "/api/workload" ? Response.json({ breakdowns: [], affectedDependents: [] }) : Response.json({ task })));
	vi.stubGlobal("fetch", fetchMock);
	const host = document.createElement("div");
	document.body.append(host);
	const root = createRoot(host);
	const button = (label: string) => [...host.querySelectorAll("button")].find(b => b.textContent?.includes(label))!;

	try {
		await act(async () => root.render(createElement(TaskContract, { task, db, currentUserId: "alice", onDone: async () => {} })));
		await act(async () => button("Reschedule").click());
		const submit = button("Submit Replacement");
		expect(submit.disabled).toBe(true);

		const select = host.querySelector("select")!;
		expect(select.selectedOptions[0].textContent).toBe("Choose a teammate");
		expect(select.options[1].value).toBe("bob");
		await act(async () => {
			select.value = "bob";
			select.dispatchEvent(new Event("change", { bubbles: true }));
		});
		expect(submit.disabled).toBe(false);
		await act(async () => submit.click());

		const [, init] = fetchMock.mock.calls.find(([url]) => url === `/api/tasks/${task.id}/reschedule`) as unknown as [string, RequestInit];
		expect(JSON.parse(init.body as string).newAssigneeId).toBe("bob");
	} finally {
		await act(async () => root.unmount());
		host.remove();
		vi.unstubAllGlobals();
		vi.useRealTimers();
	}
});
