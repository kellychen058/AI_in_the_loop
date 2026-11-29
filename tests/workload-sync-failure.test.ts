import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { getCalendarAdapter, retryTaskSync } from '@/lib/calendar/adapter';
import { createSeedDatabase } from '@/lib/seed';
import { readDb, updateDb, writeDb } from '@/lib/store';
import { createDraftTask, proposeTask, respondToProposal } from '@/lib/workflow';
import { calculateMemberWorkload } from '@/lib/workload';

const NOW = new Date(2026, 10, 30, 9).toISOString();
const DEADLINE = new Date(2026, 11, 4, 18).toISOString();
let folder: string;
let dbPath: string;
beforeEach(async () => {
  folder = await fs.mkdtemp(path.join(os.tmpdir(), 'ws1-em-flow-'));
  dbPath = path.join(folder, 'db.json');
  const db = createSeedDatabase(new Date(NOW));
  db.tasks = []; db.calendarEvents = []; db.rejections = []; db.auditLog = [];
  db.members.find((member) => member.id === 'bob')!.weeklyHours = 30;
  await writeDb(db, dbPath);
});
afterEach(async () => { await fs.rm(folder, { recursive: true, force: true }); });

async function workload(excludeTaskId?: string, memberId = 'bob', deadline = DEADLINE) {
  const db = await readDb(dbPath);
  return calculateMemberWorkload({ member: db.members.find((m) => m.id === memberId)!,
    tasks: db.tasks, calendarEvents: db.calendarEvents, newTaskHours: 24,
    deadline, now: NOW, excludeTaskId });
}
async function makePending() {
  const draft = await createDraftTask({ actorId: 'alice', title: 'WS1 confirmed work',
    estimatedHours: 8, now: NOW, dbPath });
  return (await proposeTask({ taskId: draft.id, actorId: 'alice', assigneeId: 'bob',
    estimatedHours: 8, deadline: DEADLINE, now: NOW, dbPath })).task;
}
async function failSync() {
  const pending = await makePending();
  await updateDb((db) => { db.settings.simulateCalendarFailure = true; }, dbPath);
  await respondToProposal({ taskId: pending.id, actorId: 'bob', action: 'accept',
    expectedVersion: pending.currentProposal.version, now: NOW, dbPath,
    calendar: getCalendarAdapter(dbPath) });
  expect((await readDb(dbPath)).tasks[0].status).toBe('sync_failed');
  return pending.id;
}
function expectCommitted(result: Awaited<ReturnType<typeof workload>>) {
  expect(result).toMatchObject({ proratedWorkHours: 30, scheduledMeetingHours: 0,
    existingTaskHours: 8, availableHours: 22, newTaskHours: 24,
    remainingAfterTask: -2, status: 'conflict' });
}

describe('WS1 real acceptance → failed sync → retry → capacity', () => {
  it('keeps the same 8h commitment through failure, repeated failure and recovery without duplicate blocks', async () => {
    const pending = await makePending();
    expectCommitted(await workload());
    await updateDb((db) => { db.settings.simulateCalendarFailure = true; }, dbPath);
    await respondToProposal({ taskId: pending.id, actorId: 'bob', action: 'accept',
      expectedVersion: pending.currentProposal.version, now: NOW, dbPath,
      calendar: getCalendarAdapter(dbPath) });
    let db = await readDb(dbPath);
    expect(db.tasks[0].status).toBe('sync_failed');
    expect(db.calendarEvents).toHaveLength(0);
    expectCommitted(await workload());

    expect((await retryTaskSync({ taskId: pending.id, actorId: 'bob', dbPath })).ok).toBe(false);
    expectCommitted(await workload());
    expect((await readDb(dbPath)).calendarEvents).toHaveLength(0);
    await updateDb((current) => { current.settings.simulateCalendarFailure = false; }, dbPath);
    expect((await retryTaskSync({ taskId: pending.id, actorId: 'bob', dbPath })).ok).toBe(true);
    expectCommitted(await workload());
    db = await readDb(dbPath);
    expect(db.tasks[0].status).toBe('confirmed');
    expect(db.tasks[0].calendarEventIds).toHaveLength(2);
    expect(db.calendarEvents).toHaveLength(2);
    expect(new Set(db.calendarEvents.map((event) => event.id)).size).toBe(2);
    const hours = db.calendarEvents.reduce((sum, event) => sum +
      (Date.parse(event.end) - Date.parse(event.start)) / 3_600_000, 0);
    expect(hours).toBe(8);
    const before = db.calendarEvents;
    expect(await retryTaskSync({ taskId: pending.id, actorId: 'bob', dbPath })).toMatchObject({ ok: false, status: 409 });
    expect((await readDb(dbPath)).calendarEvents).toEqual(before);
  });

  it('excludes itself and other members while sync is failed', async () => {
    const id = await failSync();
    expect(await workload(id)).toMatchObject({ existingTaskHours: 0, availableHours: 30 });
    expect(await workload(undefined, 'david')).toMatchObject({ existingTaskHours: 0 });
    expectCommitted(await workload());
  });

  it('retains the existing deadline filter for a real failed-sync task', async () => {
    await failSync();
    expect(await workload(undefined, 'bob', new Date(2026, 11, 3, 18).toISOString()))
      .toMatchObject({ existingTaskHours: 0 });
    expectCommitted(await workload());
  });
});
