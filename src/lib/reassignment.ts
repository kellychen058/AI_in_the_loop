import { getBlockingRejections } from './rejectionGuard';
import type { RejectionRecord, TeamMember, WorkloadBreakdown } from './types';

/**
 * E1: pick a reassignment alternative that can actually take the task.
 *
 * Sorting by free hours alone is not enough. A candidate is excluded when:
 *  - they are the current assignee,
 *  - the new task would put them over capacity (workload status `conflict`), or
 *  - a prior decline by them still holds under the current terms (rejection guard).
 *
 * Remaining candidates are ranked `ok` before `near_capacity`, then by hours left after the task.
 * When nobody fits, `noFitHint` explains which lever (hours or deadline) would help.
 */

export interface ReassignmentCandidate {
  member: TeamMember;
  breakdown: WorkloadBreakdown;
}

export type ExclusionReason = 'current_assignee' | 'overloaded' | 'rejection_guard';

export interface ReassignmentPick {
  best?: ReassignmentCandidate;
  eligible: ReassignmentCandidate[];
  excluded: (ReassignmentCandidate & { reason: ExclusionReason })[];
  noFitHint?: string;
}

const STATUS_RANK: Record<WorkloadBreakdown['status'], number> = {
  ok: 0,
  near_capacity: 1,
  conflict: 2,
};

const floorHalf = (n: number) => Math.floor(n * 2) / 2;

export function pickReassignmentAlternative(params: {
  candidates: ReassignmentCandidate[];
  currentAssigneeId?: string;
  rejections: RejectionRecord[];
  taskId: string;
  taskTitle: string;
  deadline: string;
  estimatedHours: number;
}): ReassignmentPick {
  const eligible: ReassignmentCandidate[] = [];
  const excluded: ReassignmentPick['excluded'] = [];

  for (const candidate of params.candidates) {
    const { member, breakdown } = candidate;
    if (member.id === params.currentAssigneeId) {
      excluded.push({ ...candidate, reason: 'current_assignee' });
      continue;
    }
    const { blocking } = getBlockingRejections({
      rejections: params.rejections,
      taskId: params.taskId,
      taskTitle: params.taskTitle,
      assigneeId: member.id,
      deadline: params.deadline,
      estimatedHours: params.estimatedHours,
      availableHours: breakdown.availableHours,
    });
    if (blocking.length > 0) {
      excluded.push({ ...candidate, reason: 'rejection_guard' });
      continue;
    }
    if (breakdown.status === 'conflict') {
      excluded.push({ ...candidate, reason: 'overloaded' });
      continue;
    }
    eligible.push(candidate);
  }

  eligible.sort(
    (a, b) =>
      STATUS_RANK[a.breakdown.status] - STATUS_RANK[b.breakdown.status] ||
      b.breakdown.remainingAfterTask - a.breakdown.remainingAfterTask,
  );

  if (eligible.length > 0) return { best: eligible[0], eligible, excluded };

  return { eligible, excluded, noFitHint: buildNoFitHint(excluded, params.estimatedHours) };
}

function buildNoFitHint(
  excluded: ReassignmentPick['excluded'],
  estimatedHours: number,
): string {
  const overloaded = excluded.filter((c) => c.reason === 'overloaded');
  const maxFree = overloaded.length
    ? floorHalf(Math.max(...overloaded.map((c) => c.breakdown.availableHours)))
    : 0;

  if (maxFree >= 0.5 && maxFree < estimatedHours) {
    return `No one else has capacity for ${estimatedHours}h by this deadline. Reduce the estimate to ${maxFree}h or less, or extend the deadline.`;
  }
  if (overloaded.length > 0) {
    return 'No one else has capacity by this deadline. Extend the deadline or split the task.';
  }
  return 'Everyone else is unavailable under these terms (declined earlier or already assigned). Change the hours or deadline before reassigning.';
}
