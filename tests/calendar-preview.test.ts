import { afterEach, describe, expect, it, vi } from 'vitest';
import { calendarPreviewRevision, isSchedulePreview, previewErrorMessage, scheduleCalendarPreview } from '@/lib/calendar/preview';
import type { CalendarEvent } from '@/lib/types';

const event: CalendarEvent = { id: 'meeting', memberId: 'bob', title: 'Meeting', kind: 'meeting', start: '2026-11-30T09:00:00+08:00', end: '2026-11-30T10:00:00+08:00' };
afterEach(() => vi.useRealTimers());

describe('preview response validation', () => {
  it('accepts full, partial and zero placement', () => {
    for (const [scheduledHours, unscheduledHours] of [[2, 0], [1, 1], [0, 2]]) {
      const blocks = scheduledHours ? [{ start: '2026-11-30T01:00:00Z', end: `2026-11-30T0${1 + scheduledHours}:00:00Z` }] : [];
      expect(isSchedulePreview({ blocks, scheduledHours, unscheduledHours }, 2)).toBe(true);
    }
  });
  it.each([null, {}, { blocks: [] }, { blocks: [], scheduledHours: -1, unscheduledHours: 2 },
    { blocks: [], scheduledHours: NaN, unscheduledHours: 0 },
    { blocks: [{ start: 'invalid', end: event.end }], scheduledHours: 2, unscheduledHours: 0 },
    { blocks: [{ start: event.end, end: event.start }], scheduledHours: 2, unscheduledHours: 0 },
  ])('rejects malformed success payload %j', (value) => {
    expect(isSchedulePreview(value)).toBe(false);
  });
  it('rejects missing durations, mismatched totals and wrong requested hours', () => {
    expect(isSchedulePreview({ blocks: [], scheduledHours: 2, unscheduledHours: 0 }, 2)).toBe(false);
    const blocks = [{ start: event.start, end: event.end }];
    expect(isSchedulePreview({ blocks, scheduledHours: 2, unscheduledHours: 0 }, 2)).toBe(false);
    expect(isSchedulePreview({ blocks, scheduledHours: 1, unscheduledHours: 0 }, 2)).toBe(false);
    expect(isSchedulePreview({ blocks: [{ start: event.start, end: '2026-11-30T09:20:00+08:00' }], scheduledHours: 0.33, unscheduledHours: 0.67 }, 1)).toBe(true);
  });
});

describe('preview error normalization', () => {
  it.each([null, {}, { error: {} }, { message: [] }, { error: '' }, { message: '   ' }, { error: 503 }])('keeps malformed error %j recoverable', (data) => {
    expect(previewErrorMessage(data, 503)).toContain('HTTP 503');
  });
  it('preserves useful string errors', () => {
    expect(previewErrorMessage({ message: {}, error: ' Temporary outage ' }, 503)).toBe('Temporary outage');
  });
});

describe('calendar preview invalidation', () => {
  it('detects bookings added, removed, moved, or reassigned by another tab', () => {
    const initial = calendarPreviewRevision([event], 'bob');
    for (const events of [[], [event, { ...event, id: 'new' }], [{ ...event, end: '2026-11-30T11:00:00+08:00' }], [{ ...event, memberId: 'david' }]]) {
      expect(calendarPreviewRevision(events, 'bob')).not.toBe(initial);
    }
  });
  it('ignores identical polls, ordering, titles and other members', () => {
    const other = { ...event, id: 'other', memberId: 'david' };
    expect(calendarPreviewRevision([other, { ...event, title: 'Renamed' }], 'bob'))
      .toBe(calendarPreviewRevision([event, other], 'bob'));
  });
  it('debounces changes and cancels without starting a request', async () => {
    vi.useFakeTimers();
    const request = vi.fn().mockResolvedValue('old');
    const cancel = scheduleCalendarPreview(request, vi.fn(), vi.fn());
    cancel();
    await vi.runAllTimersAsync();
    expect(request).not.toHaveBeenCalled();
  });
  it('rejects late responses even when the transport ignores abort', async () => {
    vi.useFakeTimers();
    let finish!: (value: string) => void;
    const results = vi.fn();
    const cancel = scheduleCalendarPreview(() => new Promise<string>((resolve) => { finish = resolve; }), results, vi.fn());
    await vi.advanceTimersByTimeAsync(200);
    cancel();
    scheduleCalendarPreview(async () => 'new', results, vi.fn());
    await vi.advanceTimersByTimeAsync(200);
    finish('old');
    await vi.runAllTimersAsync();
    expect(results.mock.calls).toEqual([['new']]);
  });
  it('ignores late errors after cancellation and delivers current errors', async () => {
    vi.useFakeTimers();
    let fail!: (error: Error) => void;
    const errors = vi.fn();
    const cancel = scheduleCalendarPreview(() => new Promise((_, reject) => { fail = reject; }), vi.fn(), errors);
    await vi.advanceTimersByTimeAsync(200);
    cancel();
    fail(new Error('obsolete'));
    scheduleCalendarPreview(async () => { throw new Error('current'); }, vi.fn(), errors);
    await vi.runAllTimersAsync();
    expect(errors).toHaveBeenCalledTimes(1);
    expect(errors.mock.calls[0][0].message).toBe('current');
  });
});
