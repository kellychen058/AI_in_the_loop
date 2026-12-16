import { createSeedDatabase } from "@/lib/seed";
import type { AppDatabase, CalendarEvent, Task, TaskStatus, TeamMember } from "@/lib/types";
import { calculateMemberWorkload, checkAllMembersWorkload, countWorkdaysInWindow, findAffectedDependentTasks, parseWorkloadRequest } from "@/lib/workload";
import { describe, expect, it } from "vitest";

// All dates are built in local time, the same convention as src/lib/seed.ts,
// so these tests give the same result in any time zone.
// 2026-11-23 is a Monday.
function at(day: number, hour: number, minute = 0): string {
	return new Date(2026, 10, day, hour, minute, 0, 0).toISOString();
}

const MON = 23;
const TUE = 24;
const WED = 25;
const THU = 26;
const FRI = 27;
const MON_NEXT = 30;

function member(overrides: Partial<TeamMember> = {}): TeamMember {
	return {
		id: "carol",
		name: "Carol",
		role: "engineer",
		weeklyHours: 30,
		workdayStartHour: 9,
		workdayEndHour: 18,
		...overrides
	};
}

function meeting(memberId: string, start: string, end: string, id = `m-${start}`): CalendarEvent {
	return { id, memberId, title: "Meeting", start, end, kind: "meeting" };
}

function workBlock(memberId: string, taskId: string, start: string, end: string, id = `wb-${taskId}-${start}`): CalendarEvent {
	return { id, memberId, title: `Work: ${taskId}`, start, end, kind: "work_block", taskId };
}

function task(params: {
	id: string;
	assigneeId: string;
	deadline: string;
	estimatedHours: number;
	status?: TaskStatus;
	dependsOnTaskIds?: string[];
	title?: string;
	calendarEventIds?: string[];
	syncError?: string;
	updatedAt?: string;
}): Task {
	const proposal = {
		version: 1,
		assigneeId: params.assigneeId,
		deadline: params.deadline,
		estimatedHours: params.estimatedHours,
		proposedBlocks: [],
		proposedBy: "alice",
		createdAt: at(MON, 8)
	};
	return {
		id: params.id,
		meetingId: "meeting-1",
		title: params.title ?? `Task ${params.id}`,
		description: "",
		sourceQuote: "",
		aiGenerated: false,
		dependsOnTaskIds: params.dependsOnTaskIds ?? [],
		status: params.status ?? "confirmed",
		currentProposal: proposal,
		proposalHistory: [proposal],
		calendarEventIds: params.calendarEventIds ?? [],
		...(params.syncError !== undefined ? { syncError: params.syncError } : {}),
		createdAt: at(MON, 8),
		updatedAt: params.updatedAt ?? at(MON, 8)
	};
}

function slot(start: number, end: number): [number, number] {
	return [start, end];
}

// Ten hand-labelled weekly budgets from the poster evaluation. Check both
// sides of the boundary, including the case that exposed the double count.
describe("weekly capacity boundaries", () => {
	const cases: [string, string, number, [number, number][], TaskStatus, number, number, number?][] = [
		// scenario, member, budget, Monday meetings, existing task status, hours, expected free hours, optional due day
		["empty", "bob", 30, [], "confirmed", 0, 30],
		["meeting", "david", 25, [slot(10, 13)], "confirmed", 0, 22],
		["commitment", "carol", 30, [], "confirmed", 12, 18],
		["sync failure", "bob", 30, [], "sync_failed", 8, 22],
		["past due", "carol", 30, [slot(9, 11)], "confirmed", 8, 28, MON - 3],
		["draft", "david", 25, [slot(9, 10)], "draft", 4, 24],
		["mixed", "bob", 30, [slot(9, 11), slot(14, 17)], "confirmed", 6, 19],
		["almost full", "carol", 30, [slot(10, 15)], "confirmed", 24, 1],
		["fractional", "david", 25, [slot(10, 12)], "sync_failed", 4.5, 18.5],
		["overlap", "bob", 30, [slot(10, 12), slot(11, 13)], "confirmed", 0, 27]
	];

	describe.each(cases)("%s", (_scenario, id, weeklyHours, meetings, status, estimatedHours, free, dueDay = FRI) => {
		const deadline = at(FRI, 18);
		const taskDeadline = at(dueDay, 18);
		const input = {
			member: member({ id, weeklyHours }),
			now: at(MON, 9),
			deadline,
			calendarEvents: meetings.map(([start, end]) => meeting(id, at(MON, start), at(MON, end))),
			tasks: estimatedHours ? [task({ id: "existing", assigneeId: id, deadline: taskDeadline, status, estimatedHours })] : []
		};

		it("fits exactly", () => {
			const result = calculateMemberWorkload({ ...input, newTaskHours: free });
			expect(result).toMatchObject({ availableHours: free, remainingAfterTask: 0, status: "near_capacity" });
		});

		it("flags half an hour over budget", () => {
			expect(calculateMemberWorkload({ ...input, newTaskHours: free + 0.5 }).status).toBe("conflict");
		});
	});
});

describe("calculateMemberWorkload", () => {
	describe("meeting time counts once per member", () => {
		it.each([
			{ name: "identical meetings", ranges: [slot(10, 12), slot(10, 12)], hours: 2 },
			{ name: "nested meetings", ranges: [slot(10, 14), slot(11, 12), slot(13, 15)], hours: 5 },
			{ name: "unsorted chain with a gap", ranges: [slot(16, 17), slot(12, 14), slot(10, 12), slot(11, 13)], hours: 5 },
			{ name: "adjacent meetings", ranges: [slot(10, 11), slot(11, 12)], hours: 2 }
		])("handles $name", ({ ranges, hours }) => {
			const result = calculateMemberWorkload({
				member: member(),
				now: at(MON, 9),
				deadline: at(FRI, 18),
				newTaskHours: 1,
				tasks: [],
				calendarEvents: ranges.map(([start, end], i) => meeting("carol", at(MON, start), at(MON, end), String(i)))
			});
			expect(result.scheduledMeetingHours).toBe(hours);
		});

		it("clips both boundaries and ignores other members and work blocks", () => {
			const result = calculateMemberWorkload({
				member: member(),
				now: at(MON, 10, 30),
				deadline: at(MON, 16),
				newTaskHours: 1,
				tasks: [],
				calendarEvents: [
					meeting("carol", at(MON, 9), at(MON, 12)),
					meeting("carol", at(MON, 11), at(MON, 13)),
					meeting("carol", at(MON, 15), at(MON, 18)),
					meeting("bob", at(MON, 12), at(MON, 16)),
					workBlock("carol", "t1", at(MON, 13), at(MON, 15))
				]
			});
			expect(result.scheduledMeetingHours).toBe(3.5);
		});
	});

	it("1. reports ok for a comfortable workload", () => {
		const result = calculateMemberWorkload({
			member: member({ id: "bob", name: "Bob", role: "designer" }),
			now: at(MON, 9),
			deadline: at(FRI, 18),
			newTaskHours: 6,
			calendarEvents: [meeting("bob", at(TUE, 10), at(TUE, 12))],
			tasks: []
		});

		expect(result.workdaysInWindow).toBe(5);
		expect(result.proratedWorkHours).toBe(30);
		expect(result.scheduledMeetingHours).toBe(2);
		expect(result.existingTaskHours).toBe(0);
		expect(result.availableHours).toBe(28);
		expect(result.remainingAfterTask).toBe(22);
		expect(result.status).toBe("ok");
	});

	it("2. reports near_capacity when less than 20% would remain", () => {
		// 50h/week -> 10h for one full workday; 8.5h leaves 1.5h = 15%.
		const result = calculateMemberWorkload({
			member: member({ weeklyHours: 50 }),
			now: at(MON, 9),
			deadline: at(MON, 18),
			newTaskHours: 8.5,
			calendarEvents: [],
			tasks: []
		});

		expect(result.availableHours).toBe(10);
		expect(result.remainingAfterTask).toBe(1.5);
		expect(result.remainingRatio).toBe(0.15);
		expect(result.status).toBe("near_capacity");
		expect(result.explanation).toContain("(Near capacity)");
	});

	it("3. reports ok at exactly 20% remaining", () => {
		const result = calculateMemberWorkload({
			member: member({ weeklyHours: 50 }),
			now: at(MON, 9),
			deadline: at(MON, 18),
			newTaskHours: 8,
			calendarEvents: [],
			tasks: []
		});

		expect(result.remainingAfterTask).toBe(2);
		expect(result.remainingRatio).toBe(0.2);
		expect(result.status).toBe("ok");
	});

	it("4. reports a conflict for the CP1 Section 3.3 Carol example", () => {
		// 30h/week over Mon–Wed = 18h; 4h meetings; 8h existing task -> 6h free; 10h task.
		const result = calculateMemberWorkload({
			member: member(),
			now: at(MON, 9),
			deadline: at(WED, 18),
			newTaskHours: 10,
			calendarEvents: [meeting("carol", at(MON, 10), at(MON, 12)), meeting("carol", at(TUE, 14), at(TUE, 16))],
			tasks: [task({ id: "t-existing", assigneeId: "carol", deadline: at(TUE, 18), estimatedHours: 8 })]
		});

		expect(result).toMatchObject({
			memberId: "carol",
			workdaysInWindow: 3,
			proratedWorkHours: 18,
			scheduledMeetingHours: 4,
			existingTaskHours: 8,
			availableHours: 6,
			newTaskHours: 10,
			remainingAfterTask: -4,
			status: "conflict"
		});
		expect(result.explanation).toBe("Carol has 18.0h prorated budget − 4.0h meetings − 8.0h existing tasks = 6.0h available; " + "10.0h task exceeds capacity by 4.0h (Conflict).");
	});

	it("5. excludes Saturday and Sunday from a window spanning a weekend", () => {
		const result = calculateMemberWorkload({
			member: member(),
			now: at(FRI, 9),
			deadline: at(MON_NEXT, 18),
			newTaskHours: 4,
			calendarEvents: [],
			tasks: []
		});

		expect(result.workdaysInWindow).toBe(2);
		expect(result.proratedWorkHours).toBe(12);
		expect(result.status).toBe("ok");
	});

	it("6. excludeTaskId avoids double-counting the task being rescheduled", () => {
		const tasks = [task({ id: "t-1", assigneeId: "carol", deadline: at(WED, 18), estimatedHours: 5, status: "pending_assignee" })];
		const base = {
			member: member(),
			now: at(MON, 9),
			deadline: at(WED, 18),
			newTaskHours: 5,
			calendarEvents: [],
			tasks
		};

		expect(calculateMemberWorkload(base).existingTaskHours).toBe(5);
		expect(calculateMemberWorkload({ ...base, excludeTaskId: "t-1" }).existingTaskHours).toBe(0);
	});

	it("7. treats a deadline in the past as zero available hours (conflict)", () => {
		const result = calculateMemberWorkload({
			member: member(),
			now: at(WED, 9),
			deadline: at(MON, 18),
			newTaskHours: 2,
			calendarEvents: [meeting("carol", at(MON, 10), at(MON, 12))],
			tasks: []
		});

		expect(result.workdaysInWindow).toBe(0);
		expect(result.proratedWorkHours).toBe(0);
		expect(result.scheduledMeetingHours).toBe(0);
		expect(result.availableHours).toBe(0);
		expect(result.remainingRatio).toBe(-1);
		expect(result.status).toBe("conflict");
		expect(result.explanation).toContain("deadline is not in the future");
	});

	it("prorates partial first days and clamps meetings to the window", () => {
		// Window starts Mon 13:30: 4.5h of a 9h day = 0.5 workday -> 3h for 30h/week.
		// The 12:00–15:00 meeting only counts its 1.5h inside the window.
		const result = calculateMemberWorkload({
			member: member(),
			now: at(MON, 13, 30),
			deadline: at(MON, 18),
			newTaskHours: 1,
			calendarEvents: [meeting("carol", at(MON, 12), at(MON, 15))],
			tasks: []
		});

		expect(result.workdaysInWindow).toBe(0.5);
		expect(result.proratedWorkHours).toBe(3);
		expect(result.scheduledMeetingHours).toBe(1.5);
		expect(result.availableHours).toBe(1.5);
	});

	it("only counts the member's own committed tasks due by the deadline", () => {
		const tasks = [
			task({ id: "counted", assigneeId: "carol", deadline: at(TUE, 18), estimatedHours: 3 }),
			task({ id: "pending", assigneeId: "carol", deadline: at(TUE, 18), estimatedHours: 2, status: "pending_assignee" }),
			task({ id: "draft", assigneeId: "carol", deadline: at(TUE, 18), estimatedHours: 7, status: "draft" }),
			task({ id: "rejected", assigneeId: "carol", deadline: at(TUE, 18), estimatedHours: 7, status: "rejected" }),
			task({ id: "after-deadline", assigneeId: "carol", deadline: at(FRI, 18), estimatedHours: 7 }),
			task({ id: "someone-else", assigneeId: "david", deadline: at(TUE, 18), estimatedHours: 7 })
		];
		const result = calculateMemberWorkload({
			member: member(),
			now: at(MON, 9),
			deadline: at(WED, 18),
			newTaskHours: 1,
			calendarEvents: [meeting("david", at(MON, 10), at(MON, 12))],
			tasks
		});

		expect(result.existingTaskHours).toBe(5);
		expect(result.scheduledMeetingHours).toBe(0);
	});

	it.each<TaskStatus>(["confirmed", "pending_assignee", "sync_failed"])("stops counting a %s task once its own deadline has passed", status => {
		const base = {
			member: member(),
			deadline: at(FRI, 18),
			newTaskHours: 1,
			calendarEvents: [],
			tasks: [
				task({ id: "past-due", assigneeId: "carol", deadline: at(TUE, 18), estimatedHours: 8, status }),
				task({ id: "still-due", assigneeId: "carol", deadline: at(THU, 18), estimatedHours: 3, status })
			]
		};

		expect(calculateMemberWorkload({ ...base, now: at(TUE, 17) }).existingTaskHours).toBe(11);
		expect(calculateMemberWorkload({ ...base, now: at(TUE, 18) }).existingTaskHours).toBe(3);
		expect(calculateMemberWorkload({ ...base, now: at(WED, 9) })).toMatchObject({
			proratedWorkHours: 18,
			existingTaskHours: 3,
			availableHours: 15
		});
	});

	it("reports an already-overbooked member as 0h available instead of a negative number", () => {
		const result = calculateMemberWorkload({
			member: member(),
			now: at(MON, 9),
			deadline: at(MON, 18),
			newTaskHours: 1,
			calendarEvents: [],
			tasks: [task({ id: "t", assigneeId: "carol", deadline: at(MON, 17), estimatedHours: 8 })]
		});

		expect(result.availableHours).toBe(0);
		expect(result.status).toBe("conflict");
		expect(result.explanation).toContain("already overbooked by 2.0h");
	});
});

describe("countWorkdaysInWindow", () => {
	it("returns 0 for an empty or reversed window", () => {
		const params = { workdayStartHour: 9, workdayEndHour: 18 };
		const t = new Date(2026, 10, MON, 9).getTime();
		expect(countWorkdaysInWindow({ ...params, windowStartMs: t, windowEndMs: t })).toBe(0);
		expect(countWorkdaysInWindow({ ...params, windowStartMs: t, windowEndMs: t - 1 })).toBe(0);
	});
});

describe("checkAllMembersWorkload", () => {
	it("matches the seeded demo week: Carol has 6h free and a 10h task is a conflict, David's is not", () => {
		const db = createSeedDatabase(new Date(2026, 10, MON, 10));
		const results = checkAllMembersWorkload({
			db,
			now: at(MON, 9),
			deadline: at(FRI, 18),
			newTaskHours: 10
		});

		expect(results.map(r => r.memberId)).toEqual(db.members.map(m => m.id));
		const carol = results.find(r => r.memberId === "carol")!;
		expect(carol.availableHours).toBe(6);
		expect(carol.status).toBe("conflict");
		expect(results.find(r => r.memberId === "david")!.status).not.toBe("conflict");
	});
});

describe("findAffectedDependentTasks", () => {
	const tasks = [
		task({ id: "parent", assigneeId: "carol", deadline: at(TUE, 18), estimatedHours: 4, title: "Payment API" }),
		task({ id: "child", assigneeId: "david", deadline: at(WED, 18), estimatedHours: 2, dependsOnTaskIds: ["parent"] }),
		task({ id: "unrelated", assigneeId: "bob", deadline: at(MON, 18), estimatedHours: 2 })
	];

	it("8. flags downstream tasks when the parent deadline moves past the child deadline", () => {
		const affected = findAffectedDependentTasks({ taskId: "parent", newDeadline: at(THU, 18), tasks });

		expect(affected).toHaveLength(1);
		expect(affected[0]).toMatchObject({
			taskId: "child",
			assigneeId: "david",
			currentDeadline: at(WED, 18)
		});
		expect(affected[0].reason).toContain('"Payment API"');
	});

	it("does not flag anything when the parent still finishes before the child", () => {
		expect(findAffectedDependentTasks({ taskId: "parent", newDeadline: at(TUE, 12), tasks })).toEqual([]);
		expect(findAffectedDependentTasks({ taskId: "parent", newDeadline: at(WED, 18), tasks })).toEqual([]);
	});
});

describe("parseWorkloadRequest", () => {
	it("accepts a valid body with optional fields", () => {
		expect(parseWorkloadRequest({ deadline: at(FRI, 18), estimatedHours: 4, memberId: "carol", taskId: "t-1" })).toEqual({
			ok: true,
			value: { deadline: at(FRI, 18), estimatedHours: 4, memberId: "carol", taskId: "t-1" }
		});
	});

	it.each([
		["a non-object body", null],
		["a missing deadline", { estimatedHours: 4 }],
		["an invalid deadline", { deadline: "next friday", estimatedHours: 4 }],
		["negative hours", { deadline: at(FRI, 18), estimatedHours: -1 }],
		["non-numeric hours", { deadline: at(FRI, 18), estimatedHours: "4" }],
		["an empty memberId", { deadline: at(FRI, 18), estimatedHours: 4, memberId: "" }]
	])("rejects %s with a readable message", (_label, body) => {
		const result = parseWorkloadRequest(body);
		expect(result.ok).toBe(false);
		if (!result.ok) expect(result.message.length).toBeGreaterThan(0);
	});
});

describe("WS1 sync_failed capacity retention", () => {
	// Fixed local window from the WS1 contract: Mon 2026-11-30 09:00 to Fri 2026-12-04 18:00 (5 workdays).
	const WS1_NOW = new Date(2026, 10, 30, 9).toISOString();
	const WS1_DEADLINE = new Date(2026, 11, 4, 18).toISOString();
	const WS1_TASK_DEADLINE = new Date(2026, 11, 2, 18).toISOString();
	const WS1_AFTER_DEADLINE = new Date(2026, 11, 7, 18).toISOString();

	function ws1Member(overrides: Partial<TeamMember> = {}): TeamMember {
		return member({
			id: "carol",
			name: "Carol",
			weeklyHours: 30,
			workdayStartHour: 9,
			workdayEndHour: 18,
			...overrides
		});
	}

	it("counts an 8h confirmed task as baseline and flags a new 24h task as conflict", () => {
		const confirmedTask = task({
			id: "t-ws1",
			assigneeId: "carol",
			deadline: WS1_TASK_DEADLINE,
			estimatedHours: 8,
			status: "confirmed"
		});

		const result = calculateMemberWorkload({
			member: ws1Member(),
			now: WS1_NOW,
			deadline: WS1_DEADLINE,
			newTaskHours: 24,
			calendarEvents: [],
			tasks: [confirmedTask]
		});

		expect(result).toMatchObject({
			workdaysInWindow: 5,
			proratedWorkHours: 30,
			scheduledMeetingHours: 0,
			existingTaskHours: 8,
			availableHours: 22,
			newTaskHours: 24,
			remainingAfterTask: -2,
			status: "conflict"
		});
	});

	it("retains 8h committed capacity when the task status is sync_failed (single and all-members check)", () => {
		const syncFailedTask = task({
			id: "t-ws1",
			assigneeId: "carol",
			deadline: WS1_TASK_DEADLINE,
			estimatedHours: 8,
			status: "sync_failed",
			syncError: "Simulated calendar provider outage (503)."
		});

		const singleResult = calculateMemberWorkload({
			member: ws1Member(),
			now: WS1_NOW,
			deadline: WS1_DEADLINE,
			newTaskHours: 24,
			calendarEvents: [],
			tasks: [syncFailedTask]
		});

		expect(singleResult).toMatchObject({
			workdaysInWindow: 5,
			proratedWorkHours: 30,
			scheduledMeetingHours: 0,
			existingTaskHours: 8,
			availableHours: 22,
			newTaskHours: 24,
			remainingAfterTask: -2,
			status: "conflict"
		});

		const db: AppDatabase = {
			members: [ws1Member({ id: "carol", name: "Carol" }), ws1Member({ id: "david", name: "David" })],
			meetings: [],
			tasks: [syncFailedTask],
			calendarEvents: [],
			rejections: [],
			auditLog: [],
			settings: { simulateCalendarFailure: true }
		};

		const allResults = checkAllMembersWorkload({
			db,
			now: WS1_NOW,
			deadline: WS1_DEADLINE,
			newTaskHours: 24
		});

		const carol = allResults.find(r => r.memberId === "carol")!;
		const david = allResults.find(r => r.memberId === "david")!;

		expect(carol).toMatchObject({
			existingTaskHours: 8,
			availableHours: 22,
			remainingAfterTask: -2,
			status: "conflict"
		});
		expect(david).toMatchObject({
			existingTaskHours: 0,
			availableHours: 30,
			remainingAfterTask: 6,
			status: "ok"
		});
	});

	it("does not double-count capacity after recovery to confirmed with synced work_block events", () => {
		const recoveredTask = task({
			id: "t-ws1",
			assigneeId: "carol",
			deadline: WS1_TASK_DEADLINE,
			estimatedHours: 8,
			status: "confirmed",
			calendarEventIds: ["wb-1", "wb-2"]
		});
		const syncedBlocks = [
			workBlock("carol", "t-ws1", new Date(2026, 10, 30, 9).toISOString(), new Date(2026, 10, 30, 13).toISOString(), "wb-1"),
			workBlock("carol", "t-ws1", new Date(2026, 11, 1, 9).toISOString(), new Date(2026, 11, 1, 13).toISOString(), "wb-2")
		];

		const recovered = calculateMemberWorkload({
			member: ws1Member(),
			now: WS1_NOW,
			deadline: WS1_DEADLINE,
			newTaskHours: 24,
			calendarEvents: syncedBlocks,
			tasks: [recoveredTask]
		});

		expect(recovered).toMatchObject({
			scheduledMeetingHours: 0,
			existingTaskHours: 8,
			availableHours: 22,
			remainingAfterTask: -2,
			status: "conflict"
		});

		// Adding an actual meeting alongside work_block events only deducts the meeting hours.
		const withMeeting = calculateMemberWorkload({
			member: ws1Member(),
			now: WS1_NOW,
			deadline: WS1_DEADLINE,
			newTaskHours: 24,
			calendarEvents: [...syncedBlocks, meeting("carol", new Date(2026, 11, 2, 10).toISOString(), new Date(2026, 11, 2, 12).toISOString(), "m-ws1")],
			tasks: [recoveredTask]
		});

		expect(withMeeting).toMatchObject({
			scheduledMeetingHours: 2,
			existingTaskHours: 8,
			availableHours: 20,
			remainingAfterTask: -4,
			status: "conflict"
		});
	});

	it("keeps committed capacity at 8h across repeated sync failures without dropping or accumulating", () => {
		const firstFailure = task({
			id: "t-ws1",
			assigneeId: "carol",
			deadline: WS1_TASK_DEADLINE,
			estimatedHours: 8,
			status: "sync_failed",
			syncError: "Simulated calendar provider outage (503) — attempt 1.",
			updatedAt: new Date(2026, 10, 30, 9, 5).toISOString()
		});
		const repeatedFailure = task({
			id: "t-ws1",
			assigneeId: "carol",
			deadline: WS1_TASK_DEADLINE,
			estimatedHours: 8,
			status: "sync_failed",
			syncError: "Simulated calendar provider outage (503) — retry attempt 2.",
			updatedAt: new Date(2026, 10, 30, 9, 15).toISOString()
		});

		for (const failedTask of [firstFailure, repeatedFailure]) {
			const result = calculateMemberWorkload({
				member: ws1Member(),
				now: WS1_NOW,
				deadline: WS1_DEADLINE,
				newTaskHours: 24,
				calendarEvents: [],
				tasks: [failedTask]
			});

			expect(result).toMatchObject({
				existingTaskHours: 8,
				availableHours: 22,
				remainingAfterTask: -2,
				status: "conflict"
			});
		}
	});

	it("excludes a sync_failed task from its own workload query when excludeTaskId matches", () => {
		const syncFailedTask = task({
			id: "t-ws1",
			assigneeId: "carol",
			deadline: WS1_TASK_DEADLINE,
			estimatedHours: 8,
			status: "sync_failed"
		});
		const base = {
			member: ws1Member(),
			now: WS1_NOW,
			deadline: WS1_DEADLINE,
			newTaskHours: 24,
			calendarEvents: [],
			tasks: [syncFailedTask]
		};

		expect(calculateMemberWorkload(base)).toMatchObject({
			existingTaskHours: 8,
			availableHours: 22,
			remainingAfterTask: -2,
			status: "conflict"
		});

		expect(calculateMemberWorkload({ ...base, excludeTaskId: "t-ws1" })).toMatchObject({
			existingTaskHours: 0,
			availableHours: 30,
			remainingAfterTask: 6,
			status: "ok"
		});
	});

	it("ignores sync_failed tasks belonging to another member or due after the query deadline", () => {
		const otherMemberTask = task({
			id: "t-other-member",
			assigneeId: "david",
			deadline: WS1_TASK_DEADLINE,
			estimatedHours: 8,
			status: "sync_failed"
		});
		const afterDeadlineTask = task({
			id: "t-after-deadline",
			assigneeId: "carol",
			deadline: WS1_AFTER_DEADLINE,
			estimatedHours: 8,
			status: "sync_failed"
		});

		const otherMemberResult = calculateMemberWorkload({
			member: ws1Member(),
			now: WS1_NOW,
			deadline: WS1_DEADLINE,
			newTaskHours: 24,
			calendarEvents: [],
			tasks: [otherMemberTask]
		});
		expect(otherMemberResult).toMatchObject({
			existingTaskHours: 0,
			availableHours: 30,
			remainingAfterTask: 6,
			status: "ok"
		});

		const afterDeadlineResult = calculateMemberWorkload({
			member: ws1Member(),
			now: WS1_NOW,
			deadline: WS1_DEADLINE,
			newTaskHours: 24,
			calendarEvents: [],
			tasks: [afterDeadlineTask]
		});
		expect(afterDeadlineResult).toMatchObject({
			existingTaskHours: 0,
			availableHours: 30,
			remainingAfterTask: 6,
			status: "ok"
		});
	});

	it.each<TaskStatus>(["draft", "rejected", "counter_proposed"])("does not count non-committed %s tasks against capacity", nonCommittedStatus => {
		const result = calculateMemberWorkload({
			member: ws1Member(),
			now: WS1_NOW,
			deadline: WS1_DEADLINE,
			newTaskHours: 24,
			calendarEvents: [],
			tasks: [
				task({
					id: `t-${nonCommittedStatus}`,
					assigneeId: "carol",
					deadline: WS1_TASK_DEADLINE,
					estimatedHours: 8,
					status: nonCommittedStatus
				})
			]
		});

		expect(result).toMatchObject({
			existingTaskHours: 0,
			availableHours: 30,
			remainingAfterTask: 6,
			status: "ok"
		});
	});
});
