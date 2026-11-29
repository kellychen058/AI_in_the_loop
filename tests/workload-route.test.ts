import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AppDatabase, Task, TaskStatus, TeamMember } from '@/lib/types';
import { calculateMemberWorkload } from '@/lib/workload';

const { readDbMock } = vi.hoisted(() => ({
  readDbMock: vi.fn<() => Promise<AppDatabase>>(),
}));

// Mock only storage readDb; POST /api/workload executes the real workload engine.
vi.mock('@/lib/store', () => ({
  readDb: readDbMock,
}));

import { POST } from '@/app/api/workload/route';

// WS1 fixed local window: Mon 2026-11-30 09:00 to Fri 2026-12-04 18:00 (5 workdays).
const WINDOW_START = new Date(2026, 10, 30, 9, 0, 0, 0);
const WINDOW_END = new Date(2026, 11, 4, 18, 0, 0, 0);
const TASK_DEADLINE = new Date(2026, 11, 2, 18, 0, 0, 0).toISOString();

function makeMember(overrides: Partial<TeamMember> = {}): TeamMember {
  return {
    id: 'carol',
    name: 'Carol',
    role: 'engineer',
    weeklyHours: 30,
    workdayStartHour: 9,
    workdayEndHour: 18,
    ...overrides,
  };
}

function makeTask(params: {
  id: string;
  assigneeId: string;
  estimatedHours: number;
  deadline: string;
  status: TaskStatus;
}): Task {
  const proposal = {
    version: 1,
    assigneeId: params.assigneeId,
    deadline: params.deadline,
    estimatedHours: params.estimatedHours,
    proposedBlocks: [],
    proposedBy: 'alice',
    createdAt: WINDOW_START.toISOString(),
  };
  return {
    id: params.id,
    meetingId: 'meeting-ws1',
    title: `Task ${params.id}`,
    description: '',
    sourceQuote: '',
    aiGenerated: false,
    dependsOnTaskIds: [],
    status: params.status,
    currentProposal: proposal,
    proposalHistory: [proposal],
    calendarEventIds: [],
    createdAt: WINDOW_START.toISOString(),
    updatedAt: WINDOW_START.toISOString(),
  };
}

function makeDb(tasks: Task[]): AppDatabase {
  return {
    members: [
      makeMember({ id: 'carol', name: 'Carol', role: 'engineer', weeklyHours: 30 }),
      makeMember({ id: 'david', name: 'David', role: 'engineer', weeklyHours: 30 }),
    ],
    meetings: [],
    tasks,
    calendarEvents: [],
    rejections: [],
    auditLog: [],
    settings: { simulateCalendarFailure: false },
  };
}

function makeRequest(body: unknown): Request {
  return new Request('http://localhost:3000/api/workload', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

describe('POST /api/workload (WS1 sync_failed capacity)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(WINDOW_START);
    readDbMock.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('Case H: counts an 8h sync_failed task in HTTP workload response and matches real workload math', async () => {
    const syncFailedTask = makeTask({
      id: 'task-sync-failed',
      assigneeId: 'carol',
      estimatedHours: 8,
      deadline: TASK_DEADLINE,
      status: 'sync_failed',
    });
    const db = makeDb([syncFailedTask]);
    readDbMock.mockResolvedValue(db);

    const response = await POST(
      makeRequest({
        memberId: 'carol',
        deadline: WINDOW_END.toISOString(),
        estimatedHours: 24,
      }),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');

    const payload = await response.json();
    expect(payload.breakdowns).toHaveLength(1);
    const carol = payload.breakdowns[0];

    // Exact WS1 Case A/B/H numbers: 30h budget - 8h sync_failed = 22h available; 24h -> -2h conflict.
    expect(carol).toMatchObject({
      memberId: 'carol',
      proratedWorkHours: 30,
      scheduledMeetingHours: 0,
      existingTaskHours: 8,
      availableHours: 22,
      newTaskHours: 24,
      remainingAfterTask: -2,
      status: 'conflict',
    });

    // Cross-check against direct real calculateMemberWorkload call.
    const direct = calculateMemberWorkload({
      member: db.members[0],
      deadline: WINDOW_END.toISOString(),
      newTaskHours: 24,
      calendarEvents: db.calendarEvents,
      tasks: db.tasks,
      now: WINDOW_START.toISOString(),
    });
    expect(carol).toEqual(direct);
  });

  it('returns identical committed hours for confirmed tasks as baseline', async () => {
    const confirmedTask = makeTask({
      id: 'task-confirmed',
      assigneeId: 'carol',
      estimatedHours: 8,
      deadline: TASK_DEADLINE,
      status: 'confirmed',
    });
    readDbMock.mockResolvedValue(makeDb([confirmedTask]));

    const response = await POST(
      makeRequest({
        memberId: 'carol',
        deadline: WINDOW_END.toISOString(),
        estimatedHours: 24,
      }),
    );

    expect(response.status).toBe(200);
    const payload = await response.json();
    expect(payload.breakdowns[0]).toMatchObject({
      existingTaskHours: 8,
      availableHours: 22,
      remainingAfterTask: -2,
      status: 'conflict',
    });
  });

  it('Case F: excludeTaskId excludes a sync_failed task from its own workload check', async () => {
    const syncFailedTask = makeTask({
      id: 'task-sync-failed',
      assigneeId: 'carol',
      estimatedHours: 8,
      deadline: TASK_DEADLINE,
      status: 'sync_failed',
    });
    readDbMock.mockResolvedValue(makeDb([syncFailedTask]));

    const response = await POST(
      makeRequest({
        memberId: 'carol',
        deadline: WINDOW_END.toISOString(),
        estimatedHours: 24,
        excludeTaskId: 'task-sync-failed',
      }),
    );

    expect(response.status).toBe(200);
    const payload = await response.json();
    expect(payload.breakdowns[0]).toMatchObject({
      existingTaskHours: 0,
      availableHours: 30,
      remainingAfterTask: 6,
      status: 'ok',
    });
  });

  it('keeps sync_failed hours scoped to the assigned member when querying all members', async () => {
    const syncFailedTask = makeTask({
      id: 'task-sync-failed',
      assigneeId: 'carol',
      estimatedHours: 8,
      deadline: TASK_DEADLINE,
      status: 'sync_failed',
    });
    readDbMock.mockResolvedValue(makeDb([syncFailedTask]));

    const response = await POST(
      makeRequest({
        deadline: WINDOW_END.toISOString(),
        estimatedHours: 24,
      }),
    );

    expect(response.status).toBe(200);
    const payload = await response.json();
    expect(payload.breakdowns).toHaveLength(2);
    const carol = payload.breakdowns.find((b: { memberId: string }) => b.memberId === 'carol');
    const david = payload.breakdowns.find((b: { memberId: string }) => b.memberId === 'david');

    expect(carol).toMatchObject({ existingTaskHours: 8, availableHours: 22, status: 'conflict' });
    expect(david).toMatchObject({ existingTaskHours: 0, availableHours: 30, status: 'ok' });
  });

  it('returns 400 for an unknown memberId or malformed JSON body', async () => {
    readDbMock.mockResolvedValue(makeDb([]));

    const unknownRes = await POST(
      makeRequest({
        memberId: 'ghost',
        deadline: WINDOW_END.toISOString(),
        estimatedHours: 4,
      }),
    );
    expect(unknownRes.status).toBe(400);
    expect((await unknownRes.json()).error).toContain('Unknown memberId');

    const badJsonRes = await POST(
      new Request('http://localhost:3000/api/workload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{invalid',
      }),
    );
    expect(badJsonRes.status).toBe(400);
  });
});
