import type { TeamMember } from "@/lib/types";

export interface GridEvent {
	id: string;
	memberId: string;
	title: string;
	start: string;
	end: string;
	kind: "meeting" | "work_block" | "preview";
	taskId?: string;
	attendeeIds?: string[];
}

export const MEMBER_PALETTE_SIZE = 4;

export function memberColorIndex(members: TeamMember[], memberId: string): number {
	const index = members.findIndex(m => m.id === memberId);
	return (index < 0 ? 0 : index) % MEMBER_PALETTE_SIZE;
}

export function normalizeMeetingTitle(title: string): string {
	return title.trim().toLowerCase().replace(/\s+/g, " ");
}

function memberOrder(members: TeamMember[], id: string): number {
	const index = members.findIndex(m => m.id === id);
	return index < 0 ? members.length : index;
}

/**
 * Merges per-member copies of the same meeting (title + start + end) into one event with
 * every attendee, then keeps only meetings and blocks that involve a visible member.
 */
export function consolidateEvents(events: GridEvent[], members: TeamMember[], visibleMemberIds: string[]): GridEvent[] {
	const visible = new Set(visibleMemberIds);
	const meetings = new Map<string, GridEvent>();
	const result: GridEvent[] = [];

	for (const event of events) {
		if (event.kind !== "meeting") {
			if (visible.has(event.memberId)) result.push(event);
			continue;
		}
		const key = `${normalizeMeetingTitle(event.title)}|${Date.parse(event.start)}|${Date.parse(event.end)}`;
		const existing = meetings.get(key);
		const attendees = event.attendeeIds ?? [event.memberId];
		if (existing) {
			for (const id of attendees) {
				if (!existing.attendeeIds!.includes(id)) existing.attendeeIds!.push(id);
			}
		} else {
			const merged: GridEvent = { ...event, attendeeIds: [...attendees] };
			meetings.set(key, merged);
			result.push(merged);
		}
	}

	return result.filter(event => {
		if (event.kind !== "meeting") return true;
		event.attendeeIds!.sort((a, b) => memberOrder(members, a) - memberOrder(members, b));
		event.memberId = event.attendeeIds![0];
		return event.attendeeIds!.some(id => visible.has(id));
	});
}

export interface ColumnPlacement {
	column: number;
	columns: number;
}

/**
 * Google-Calendar-style placement: transitively overlapping items form a cluster; each item
 * takes the first free column and every item in the cluster shares the cluster's column count.
 */
export function layoutOverlapColumns(items: { id: string; startMs: number; endMs: number }[]): Map<string, ColumnPlacement> {
	const sorted = [...items].sort((a, b) => a.startMs - b.startMs || b.endMs - a.endMs);
	const placements = new Map<string, ColumnPlacement>();
	let cluster: { id: string; column: number }[] = [];
	let columnEnds: number[] = [];
	let clusterEnd = -Infinity;

	const flush = () => {
		for (const item of cluster) placements.set(item.id, { column: item.column, columns: columnEnds.length });
		cluster = [];
		columnEnds = [];
	};

	for (const item of sorted) {
		if (item.startMs >= clusterEnd) {
			flush();
			clusterEnd = -Infinity;
		}
		let column = columnEnds.findIndex(end => end <= item.startMs);
		if (column < 0) {
			column = columnEnds.length;
			columnEnds.push(item.endMs);
		} else {
			columnEnds[column] = item.endMs;
		}
		cluster.push({ id: item.id, column });
		clusterEnd = Math.max(clusterEnd, item.endMs);
	}
	flush();
	return placements;
}
