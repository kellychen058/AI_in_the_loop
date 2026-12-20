import { canPropose, getAssignerId, getResponderId } from "./taskRoles";
import type { CalendarEvent, Task, TaskProposal, TeamMember } from "./types";

export type DeskBucket = "action" | "waiting" | "scheduled";

export type DeskKind = "draft" | "respond" | "declined" | "sync_failed" | "waiting" | "signing" | "booked";

export interface DeskClassification {
	bucket: DeskBucket;
	priority: number;
	kind: DeskKind;
}

type DeskUser = Pick<TeamMember, "id" | "role" | "githubLogin" | "removed">;

type LiveEvent = Pick<CalendarEvent, "taskId" | "start" | "end">;
const slotKey = (slots: { start: string; end: string }[]) =>
	slots
		.map(s => `${s.start}|${s.end}`)
		.sort()
		.join();

/** The proposal the live calendar blocks came from (the latest whose slots match them), else the confirmed one. */
export function bookedProposal(task: Task, calendarEvents: LiveEvent[] = []): TaskProposal {
	const live = slotKey(calendarEvents.filter(e => e.taskId === task.id));
	const matching = live ? [...task.proposalHistory].reverse().find(p => slotKey(p.proposedBlocks) === live) : undefined;
	return matching ?? task.proposalHistory.find(p => p.version === task.confirmedVersion) ?? task.currentProposal;
}

export function getBookedAssigneeId(task: Task, calendarEvents: LiveEvent[] = []): string {
	return bookedProposal(task, calendarEvents).assigneeId;
}

export function classifyTaskForDesk(task: Task, user: DeskUser, calendarEvents: LiveEvent[] = []): DeskClassification | null {
	const isAssigner = getAssignerId(task) === user.id;

	if (task.status === "draft") {
		return canPropose(user) && isAssigner ? { bucket: "action", priority: 60, kind: "draft" } : null;
	}

	// Live blocks win: a later, unfinished proposal (legacy reschedule data) never hides the booking.
	if (task.calendarEventIds.length > 0) {
		return isAssigner || getBookedAssigneeId(task, calendarEvents) === user.id ? { bucket: "scheduled", priority: 80, kind: "booked" } : null;
	}

	const isAssignee = task.currentProposal.assigneeId === user.id;
	if (task.status === "sync_failed") {
		return isAssigner || isAssignee ? { bucket: "action", priority: 10, kind: "sync_failed" } : null;
	}
	if (task.status === "rejected") {
		return isAssigner ? { bucket: "action", priority: 20, kind: "declined" } : null;
	}
	if (task.status === "confirmed") {
		return isAssigner || isAssignee ? { bucket: "scheduled", priority: 80, kind: "booked" } : null;
	}

	if (task.confirmedVersion === task.currentProposal.version) {
		return isAssigner || isAssignee ? { bucket: "waiting", priority: 5, kind: "signing" } : null;
	}
	if (getResponderId(task) === user.id) {
		return { bucket: "action", priority: 40, kind: "respond" };
	}
	return isAssigner || isAssignee ? { bucket: "waiting", priority: 55, kind: "waiting" } : null;
}

export function groupDeskTasks(tasks: Task[], user: DeskUser | null, calendarEvents: LiveEvent[] = []): Record<DeskBucket, { task: Task; meta: DeskClassification }[]> {
	const grouped: Record<DeskBucket, { task: Task; meta: DeskClassification }[]> = {
		action: [],
		waiting: [],
		scheduled: []
	};
	if (!user) return grouped;

	for (const task of tasks) {
		const meta = classifyTaskForDesk(task, user, calendarEvents);
		if (meta) grouped[meta.bucket].push({ task, meta });
	}

	for (const list of Object.values(grouped)) {
		list.sort((a, b) => a.meta.priority - b.meta.priority || b.task.updatedAt.localeCompare(a.task.updatedAt));
	}
	return grouped;
}

export function countDeskActionItems(tasks: Task[], user: DeskUser, calendarEvents: LiveEvent[] = []): number {
	return tasks.filter(task => classifyTaskForDesk(task, user, calendarEvents)?.bucket === "action").length;
}
