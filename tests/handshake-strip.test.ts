import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { HandshakeStrip } from '@/components/HandshakeStrip';
import { createSeedDatabase } from '@/lib/seed';
import type { Task } from '@/lib/types';

const db = createSeedDatabase(new Date('2026-11-23T09:00:00'));
const rejectedTask: Task = {
  ...db.tasks[0],
  status: 'rejected',
  currentProposal: { ...db.tasks[0].currentProposal, assigneeId: 'bob' },
  calendarEventIds: [],
  confirmedVersion: undefined,
};

function text(task: Task, draftAssigneeId?: string) {
  return renderToStaticMarkup(createElement(HandshakeStrip, {
    task, members: db.members, draftAssigneeId,
  })).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
}

describe('HandshakeStrip reassignment after rejection', () => {
  it('shows the rejection for the original assignee, including when selected again', () => {
    for (const selected of [undefined, 'bob']) {
      const output = text(rejectedTask, selected);
      expect(output).toContain('Assignee Bob Lin Declined');
      expect(output).toContain('LOCKED · DECLINED');
    }
  });

  it('shows the replacement as awaiting without transferring the old rejection', () => {
    const before = structuredClone(rejectedTask);
    const output = text(rejectedTask, 'david');
    expect(output).toContain('Assignee David Wang Awaiting');
    expect(output).not.toContain('LOCKED · DECLINED');
    expect(output).toContain('LOCKED');
    expect(output).not.toContain('UNLOCKED');
    expect(output).not.toContain('Signed');
    expect(rejectedTask).toEqual(before);
  });

  it('does not label an empty assignee selection as declined', () => {
    expect(text(rejectedTask, '')).toContain('Assignee Pick assignee Awaiting');
  });

  it('keeps a previous booking visible while the replacement awaits confirmation', () => {
    const task = { ...rejectedTask, confirmedVersion: 1, calendarEventIds: ['old-booking'] };
    const output = text(task, 'david');
    expect(output).toContain('Booked v1 stays live on calendar');
    expect(output).toContain('Assignee David Wang Awaiting');
    expect(output).not.toContain('UNLOCKED');
  });

  it('retains signed and unlocked indicators for a confirmed proposal', () => {
    const task: Task = { ...rejectedTask, status: 'confirmed', calendarEventIds: ['booking'] };
    const output = text(task);
    expect(output).toContain('Assignee Bob Lin Signed');
    expect(output).toContain('UNLOCKED');
  });
});
