import { consolidateEvents, layoutOverlapColumns, type GridEvent } from "@/lib/calendar/layout";
import { createSeedDatabase } from "@/lib/seed";
import type { TeamMember } from "@/lib/types";
import { describe, expect, it } from "vitest";

// 2026-11-23 is a Monday. All times are local, matching the seed.
function at(day: number, hour: number, minute = 0): string {
	return new Date(2026, 10, 23 + day, hour, minute).toISOString();
}

const members: TeamMember[] = ["alice", "bob", "carol", "david"].map(id => ({
	id,
	name: id,
	role: "engineer",
	weeklyHours: 40,
	workdayStartHour: 9,
	workdayEndHour: 18
}));
const allIds = members.map(m => m.id);

function meeting(id: string, memberId: string, title: string, start: string, end: string): GridEvent {
	return { id, memberId, title, start, end, kind: "meeting" };
}

describe("consolidateEvents", () => {
	const events: GridEvent[] = [
		meeting("m-d", "david", "Sprint 12 Planning", at(0, 10), at(0, 12)),
		meeting("m-a", "alice", "Sprint 12 Planning", at(0, 10), at(0, 12)),
		meeting("m-c", "carol", "  sprint 12   PLANNING ", at(0, 10), at(0, 12)),
		meeting("m-b", "bob", "Sprint 12 Planning", at(0, 10), at(0, 12)),
		meeting("m-other-time", "bob", "Sprint 12 Planning", at(0, 13), at(0, 14)),
		meeting("m-carol-solo", "carol", "API Design Workshop", at(2, 10), at(2, 12)),
		{ id: "wb-c", memberId: "carol", title: "Work: X", start: at(0, 10), end: at(0, 12), kind: "work_block", taskId: "t" },
		{ id: "wb-d", memberId: "david", title: "Work: X", start: at(0, 10), end: at(0, 12), kind: "work_block", taskId: "t" }
	];

	it("merges the same meeting across members into one block with ordered attendees", () => {
		const result = consolidateEvents(events, members, allIds);
		const planning = result.filter(e => e.kind === "meeting" && e.start === at(0, 10));
		expect(planning).toHaveLength(1);
		expect(planning[0].attendeeIds).toEqual(["alice", "bob", "carol", "david"]);
		expect(result.find(e => e.id === "m-other-time")?.attendeeIds).toEqual(["bob"]);
		expect(result.filter(e => e.kind === "work_block").map(e => e.id)).toEqual(["wb-c", "wb-d"]);
	});

	it("keeps every attendee in single-member view but hides meetings and blocks the member is not in", () => {
		const result = consolidateEvents(events, members, ["bob"]);
		expect(result.map(e => e.id).sort()).toEqual(["m-d", "m-other-time"]);
		expect(result.find(e => e.id === "m-d")?.attendeeIds).toEqual(["alice", "bob", "carol", "david"]);
	});

	it("does not mutate the input events", () => {
		consolidateEvents(events, members, allIds);
		expect(events[0].attendeeIds).toBeUndefined();
		expect(events[0].memberId).toBe("david");
	});

	it("merges every seeded Sprint 12 Planning copy into one 4-member meeting", () => {
		const db = createSeedDatabase(new Date(2026, 10, 23, 8));
		const result = consolidateEvents(
			db.calendarEvents,
			db.members,
			db.members.map(m => m.id)
		);
		const planning = result.filter(e => e.title === "Sprint 12 Planning");
		expect(planning).toHaveLength(1);
		expect(planning[0].attendeeIds).toHaveLength(4);
	});
});

describe("layoutOverlapColumns", () => {
	const h = (hour: number) => hour * 3_600_000;

	it.each([
		["lone event is full width", [{ id: "a", startMs: h(10), endMs: h(12) }], { a: [0, 1] }],
		[
			"two overlapping events sit side by side",
			[
				{ id: "a", startMs: h(9), endMs: h(12) },
				{ id: "b", startMs: h(10), endMs: h(11) }
			],
			{ a: [0, 2], b: [1, 2] }
		],
		[
			"back-to-back events do not share a cluster",
			[
				{ id: "a", startMs: h(9), endMs: h(10) },
				{ id: "b", startMs: h(10), endMs: h(11) }
			],
			{ a: [0, 1], b: [0, 1] }
		],
		[
			"transitive overlap shares the cluster width and reuses freed columns",
			[
				{ id: "a", startMs: h(9), endMs: h(11) },
				{ id: "b", startMs: h(10), endMs: h(13) },
				{ id: "c", startMs: h(12), endMs: h(14) },
				{ id: "d", startMs: h(15), endMs: h(16) }
			],
			{ a: [0, 2], b: [1, 2], c: [0, 2], d: [0, 1] }
		]
	])("%s", (_name, items, expected) => {
		const placements = layoutOverlapColumns(items);
		for (const [id, [column, columns]] of Object.entries(expected)) {
			expect(placements.get(id)).toEqual({ column, columns });
		}
	});
});
