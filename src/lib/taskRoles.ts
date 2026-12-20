import type { RejectionRecord, Task, TaskProposal, TeamMember } from "./types";

export function canPropose(member: Pick<TeamMember, "role" | "githubLogin" | "removed"> | null | undefined): boolean {
	return !member?.removed && (member?.role === "pm" || Boolean(member?.githubLogin));
}

/** The assigner is whoever last proposed this task to someone other than themselves. */
export function getAssignerId(task: Task): string {
	for (let i = task.proposalHistory.length - 1; i >= 0; i -= 1) {
		const proposal = task.proposalHistory[i];
		if (proposal.proposedBy !== proposal.assigneeId) return proposal.proposedBy;
	}
	return task.currentProposal.proposedBy;
}

/** Who must accept, counter or decline the current version, if anyone. */
export function getResponderId(task: Task): string | undefined {
	if (task.status === "pending_assignee") return task.currentProposal.assigneeId;
	if (task.status === "counter_proposed") return getAssignerId(task);
	return undefined;
}

/**
 * True when this proposal answers the other party's terms. A decline ends that exchange,
 * so a proposal sent after it is fresh even if it follows the declined counter.
 */
export function isChange(task: Task, proposal: TaskProposal, rejections: Pick<RejectionRecord, "taskId" | "createdAt">[]): boolean {
	const index = task.proposalHistory.findIndex(p => p.version === proposal.version);
	const previous = index > 0 ? task.proposalHistory[index - 1] : undefined;
	if (!previous || previous.proposedBy === proposal.proposedBy || previous.assigneeId !== proposal.assigneeId) return false;
	return !rejections.some(r => r.taskId === task.id && r.createdAt >= previous.createdAt && r.createdAt <= proposal.createdAt);
}
