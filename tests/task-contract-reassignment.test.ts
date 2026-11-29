// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { TaskContract } from '@/components/TaskContract';
import { createSeedDatabase } from '@/lib/seed';
import type { Task } from '@/lib/types';

vi.mock('@/components/MiniCalendarStrip', () => ({ MiniCalendarStrip: () => null }));

it('only offers reassignment using a successful workload check of the current terms', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const db = createSeedDatabase(new Date(2026, 10, 30, 9));
  const prior = db.rejections[0];
  const proposal = {
    ...db.tasks[0].currentProposal,
    assigneeId: prior.rejectedAssigneeId,
    proposedBy: 'alice',
    deadline: prior.rejectedDeadline,
    estimatedHours: prior.estimatedHours,
  };
  const task: Task = {
    ...db.tasks[0],
    id: prior.taskId,
    title: prior.taskTitle,
    status: 'rejected',
    currentProposal: proposal,
    proposalHistory: [proposal],
  };
  const pending: Array<(response: Response) => void> = [];
  vi.stubGlobal('fetch', vi.fn(() => new Promise<Response>((resolve) => pending.push(resolve))));
  const host = document.createElement('div');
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
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    });
  }

  const workload = () =>
    Response.json({
      breakdowns: [
        prior.workloadSnapshot,
        {
          ...prior.workloadSnapshot,
          memberId: 'david',
          availableHours: 15,
          remainingAfterTask: 15 - prior.estimatedHours,
          status: 'ok',
        },
      ],
      affectedDependents: [],
    });

  try {
    await act(async () => root.render(createElement(TaskContract, {
      task, db, currentUserId: 'alice', onDone: async () => {},
    })));
    await respond(workload());
    expect(host.textContent).toContain('Switch to David');

    await editHours('20');
    expect(host.textContent).not.toContain('Switch to David');
    await respond(Response.json({ error: 'Workload unavailable' }, { status: 500 }));
    expect(host.textContent).not.toContain('Switch to David');

    await editHours('10');
    expect(host.textContent).not.toContain('Switch to David');
    await respond(workload());
    expect(host.textContent).toContain('Switch to David');
  } finally {
    await act(async () => root.unmount());
    host.remove();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  }
});
