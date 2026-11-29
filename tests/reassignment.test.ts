import { describe, expect, it } from 'vitest';
import { pickReassignmentAlternative, type ReassignmentCandidate } from '@/lib/reassignment';
import type { RejectionRecord, TeamMember, WorkloadBreakdown, WorkloadStatus } from '@/lib/types';

// 2026-11-23 is a Monday. Local time, same convention as tests/workload.test.ts.
function at(day: number, hour: number): string {
  return new Date(2026, 10, day, hour, 0, 0, 0).toISOString();
}
const NOW = at(23, 9);
const FRI_DEADLINE = at(27, 18);
const NEXT_TUE_DEADLINE = at(1 + 30, 18); // Dec 1

function member(id: string): TeamMember {
  return {
    id,
    name: id[0].toUpperCase() + id.slice(1),
    role: 'engineer',
    weeklyHours: 30,
    workdayStartHour: 9,
    workdayEndHour: 18,
  };
}

function breakdown(memberId: string, availableHours: number, newTaskHours: number): WorkloadBreakdown {
  const remainingAfterTask = availableHours - newTaskHours;
  const remainingRatio = availableHours > 0 ? remainingAfterTask / availableHours : -1;
  const status: WorkloadStatus =
    remainingAfterTask < 0 ? 'conflict' : remainingRatio < 0.2 ? 'near_capacity' : 'ok';
  return {
    memberId,
    windowStart: NOW,
    windowEnd: FRI_DEADLINE,
    workdaysInWindow: 5,
    proratedWorkHours: 30,
    scheduledMeetingHours: 0,
    existingTaskHours: 30 - availableHours,
    availableHours,
    newTaskHours,
    remainingAfterTask,
    remainingRatio,
    status,
    explanation: '',
  };
}

function candidate(id: string, availableHours: number, newTaskHours: number): ReassignmentCandidate {
  return { member: member(id), breakdown: breakdown(id, availableHours, newTaskHours) };
}

function rejection(params: {
  assigneeId: string;
  deadline: string;
  estimatedHours: number;
  snapshotAvailable: number;
}): RejectionRecord {
  return {
    id: `r-${params.assigneeId}`,
    taskId: 't1',
    taskTitle: 'Write API docs',
    rejectedAssigneeId: params.assigneeId,
    rejectedDeadline: params.deadline,
    estimatedHours: params.estimatedHours,
    reason: 'Too busy this week',
    rejectedBy: params.assigneeId,
    workloadSnapshot: breakdown(params.assigneeId, params.snapshotAvailable, params.estimatedHours),
    createdAt: NOW,
  };
}

const base = {
  taskId: 't1',
  taskTitle: 'Write API docs',
  deadline: FRI_DEADLINE,
  estimatedHours: 4,
};

describe('pickReassignmentAlternative (E1)', () => {
  it('skips a candidate whose earlier decline still holds, even with the most free hours', () => {
    // Old behaviour sorted by remaining hours only and would have picked Bob.
    const pick = pickReassignmentAlternative({
      ...base,
      currentAssigneeId: 'alice',
      candidates: [candidate('alice', 20, 4), candidate('bob', 10, 4), candidate('david', 8, 4)],
      rejections: [
        rejection({ assigneeId: 'bob', deadline: FRI_DEADLINE, estimatedHours: 4, snapshotAvailable: 10 }),
      ],
    });
    expect(pick.best?.member.id).toBe('david');
    expect(pick.excluded).toContainEqual(expect.objectContaining({ reason: 'rejection_guard' }));
  });

  it('lets a previously declined member back in once the deadline is extended past the declined one', () => {
    const pick = pickReassignmentAlternative({
      ...base,
      deadline: NEXT_TUE_DEADLINE,
      currentAssigneeId: 'alice',
      candidates: [candidate('bob', 10, 4), candidate('david', 8, 4)],
      rejections: [
        rejection({ assigneeId: 'bob', deadline: FRI_DEADLINE, estimatedHours: 4, snapshotAvailable: 10 }),
      ],
    });
    expect(pick.best?.member.id).toBe('bob');
  });

  it('never suggests the current assignee', () => {
    const pick = pickReassignmentAlternative({
      ...base,
      currentAssigneeId: 'alice',
      candidates: [candidate('alice', 20, 4), candidate('david', 6, 4)],
      rejections: [],
    });
    expect(pick.best?.member.id).toBe('david');
  });

  it('ranks ok before near_capacity', () => {
    // carol: 4.5h free -> 0.5h left (near_capacity); david: 6h free -> 2h left (ok)
    const pick = pickReassignmentAlternative({
      ...base,
      candidates: [candidate('carol', 4.5, 4), candidate('david', 6, 4)],
      rejections: [],
    });
    expect(pick.eligible.map((c) => c.member.id)).toEqual(['david', 'carol']);
  });

  it('returns no suggestion and an hours hint when everyone is overloaded', () => {
    // Old behaviour would still have suggested the "least overloaded" member.
    const pick = pickReassignmentAlternative({
      ...base,
      estimatedHours: 5,
      candidates: [candidate('bob', 3.2, 5), candidate('david', 1, 5)],
      rejections: [],
    });
    expect(pick.best).toBeUndefined();
    expect(pick.noFitHint).toContain('3h or less');
  });

  it('suggests changing terms when every other member is blocked by an earlier decline', () => {
    const pick = pickReassignmentAlternative({
      ...base,
      currentAssigneeId: 'alice',
      candidates: [candidate('alice', 20, 4), candidate('bob', 10, 4)],
      rejections: [
        rejection({ assigneeId: 'bob', deadline: FRI_DEADLINE, estimatedHours: 4, snapshotAvailable: 10 }),
      ],
    });
    expect(pick.best).toBeUndefined();
    expect(pick.noFitHint).toMatch(/declined earlier/);
  });
});
