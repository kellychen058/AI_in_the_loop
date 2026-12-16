// @vitest-environment jsdom
import { act, createElement } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MiniCalendarStrip } from '@/components/MiniCalendarStrip';

const props = {
  members: [], assigneeId: 'bob', deadline: '2026-12-04T18:00:00+08:00',
  estimatedHours: 2, calendarEvents: [],
};
const placement = (hours = 2) => ({
  blocks: [{ start: '2026-11-30T01:00:00Z', end: `2026-11-30T0${1 + hours}:00:00Z` }],
  scheduledHours: hours, unscheduledHours: 0,
});
let container: HTMLDivElement;
let root: Root;
let requests: { resolve: (value: Response) => void; signal: AbortSignal }[];
async function render(extra = {}) {
  await act(async () => { root.render(createElement(MiniCalendarStrip, { ...props, ...extra })); });
}
async function tick() { await act(async () => { await vi.advanceTimersByTimeAsync(200); }); }
async function respond(index: number, data: unknown = placement(), status = 200) {
  await act(async () => { requests[index].resolve({ ok: status < 400, status, json: async () => data } as Response); });
}
function expectPending() {
  expect(container.textContent).toContain('Recalculating placement');
  expect(container.textContent).not.toContain('Placed:');
  expect(container.querySelectorAll('[title^="Proposed slot:"]')).toHaveLength(0);
}
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  requests = [];
  // Intentionally ignore abort so the test also checks stale transports.
  vi.stubGlobal('fetch', vi.fn((_url, init) => new Promise<Response>((resolve) => {
    requests.push({ resolve, signal: init.signal });
  })));
  container = document.createElement('div');
  document.body.append(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('MiniCalendarStrip request lifetimes', () => {
  it('keeps A → B → A pending until the new A response, ignoring B arriving late', async () => {
    await render(); await tick(); await respond(0);
    expect(container.textContent).toContain('Placed: 2.0h');
    await render({ estimatedHours: 3 }); await tick();
    expectPending();
    await render(); await tick();
    expectPending();
    expect(requests[1].signal.aborted).toBe(true);
    await respond(1, placement(3));
    expectPending();
    await respond(2);
    expect(container.textContent).toContain('Placed: 2.0h');
  });

  it('preserves frozen blocks, but reopening live mode starts a fresh pending request', async () => {
    await render(); await tick(); await respond(0);
    const frozen = [{ start: '2026-12-01T01:00:00Z', end: '2026-12-01T02:00:00Z' }];
    await render({ frozenBlocks: frozen });
    expect(container.textContent).toContain('Placed: 1.0h');
    expect(container.querySelectorAll('[title^="Proposed slot:"]')).toHaveLength(1);
    await render(); await tick();
    expectPending();
    await respond(1);
    expect(container.textContent).toContain('Placed: 2.0h');
  });

  it('refreshes when another open proposal reserves a slot for the same person', async () => {
    const reserved = {
      id: 'reserved-t2-v1-1', memberId: 'bob', title: 'Reserved', kind: 'work_block', taskId: 't2',
      start: '2026-11-30T01:00:00Z', end: '2026-11-30T03:00:00Z',
    };
    await render(); await tick(); await respond(0);
    await render({ reservedEvents: [reserved] }); await tick();
    expectPending();
    expect(requests).toHaveLength(2);
    await render({ reservedEvents: [{ ...reserved }] }); await tick();
    expect(requests).toHaveLength(2);
  });

  it('does not refetch on an identical calendar poll', async () => {
    await render(); await tick(); await respond(0);
    await render({ calendarEvents: [] }); await tick();
    expect(requests).toHaveLength(1);
    expect(container.textContent).toContain('Placed: 2.0h');
  });
});

describe('MiniCalendarStrip recovery controls', () => {
  it.each([{ error: { message: 'outage' } }, { error: '' }, { message: [] }, null])('keeps Retry usable for malformed HTTP error %j', async (data) => {
    await render(); await tick(); await respond(0);
    await render({ estimatedHours: 3 }); await tick();
    await respond(1, data, 503);
    expect(container.textContent).toContain('HTTP 503');
    expect(container.textContent).not.toContain('Placed:');
    const button = container.querySelector('button')!;
    expect(button.textContent).toBe('Retry calendar preview');
    await act(async () => button.click());
    expectPending();
    await tick();
    expect(requests).toHaveLength(3);
    await respond(2, placement(3));
    expect(container.querySelector('[role="alert"]')).toBeNull();
    expect(container.textContent).toContain('Placed: 3.0h');
  });

  it('rejects HTTP 200 hours without corresponding blocks', async () => {
    await render(); await tick();
    await respond(0, { blocks: [], scheduledHours: 2, unscheduledHours: 0 });
    expect(container.textContent).toContain('invalid preview');
    expect(container.textContent).not.toContain('Placed:');
    expect(container.querySelector('button')?.textContent).toBe('Retry calendar preview');
  });
});
