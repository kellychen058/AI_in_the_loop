import { canPropose, getAssignerId, getResponderId, isCounterProposal } from "./taskRoles";
import type { Task, TeamMember } from "./types";

export type DeskBucket = "action" | "waiting" | "scheduled";

export type DeskKind = "draft" | "respond" | "respond_counter" | "declined" | "sync_failed" | "waiting" | "signing" | "booked";

export interface DeskClassification {
	bucket: DeskBucket;
	priority: number;
	kind: DeskKind;
}

type DeskUser = Pick<TeamMember, "id" | "role" | "githubLogin" | "removed">;

/** Whoever holds the live calendar blocks: the assignee of the confirmed version. */
export function getBookedAssigneeId(task: Task): string {
	const confirmed = task.proposalHistory.find(p => p.version === task.confirmedVersion);
	return confirmed?.assigneeId ?? task.currentProposal.assigneeId;
}

export function classifyTaskForDesk(task: Task, user: DeskUser): DeskClassification | null {
	const isAssigner = getAssignerId(task) === user.id;

	if (task.status === "draft") {
		return canPropose(user) && isAssigner ? { bucket: "action", priority: 60, kind: "draft" } : null;
	}

	// Live blocks win: a later, unfinished proposal (legacy reschedule data) never hides the booking.
	if (task.calendarEventIds.length > 0 && task.status !== "sync_failed") {
		return isAssigner || getBookedAssigneeId(task) === user.id ? { bucket: "scheduled", priority: 80, kind: "booked" } : null;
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
		return isCounterProposal(task) ? { bucket: "action", priority: 40, kind: "respond_counter" } : { bucket: "action", priority: 50, kind: "respond" };
	}
	return isAssigner || isAssignee ? { bucket: "waiting", priority: 55, kind: "waiting" } : null;
}

export function groupDeskTasks(tasks: Task[], user: DeskUser | null): Record<DeskBucket, { task: Task; meta: DeskClassification }[]> {
	const grouped: Record<DeskBucket, { task: Task; meta: DeskClassification }[]> = {
		action: [],
		waiting: [],
		scheduled: []
	};
	if (!user) return grouped;

	for (const task of tasks) {
		const meta = classifyTaskForDesk(task, user);
		if (meta) grouped[meta.bucket].push({ task, meta });
	}

	for (const list of Object.values(grouped)) {
		list.sort((a, b) => a.meta.priority - b.meta.priority || b.task.updatedAt.localeCompare(a.task.updatedAt));
	}
	return grouped;
}

export function countDeskActionItems(tasks: Task[], user: DeskUser): number {
	return tasks.filter(task => classifyTaskForDesk(task, user)?.bucket === "action").length;
}
