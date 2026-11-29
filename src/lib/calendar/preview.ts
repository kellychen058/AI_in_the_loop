import type { CalendarEvent, ScheduleBlocksResult } from '@/lib/types';

/** A successful HTTP response can still contain an unusable preview. */
export function isSchedulePreview(value: unknown, requestedHours?: number): value is ScheduleBlocksResult {
  if (!value || typeof value !== 'object') return false;
  const result = value as ScheduleBlocksResult;
  const validShape = Number.isFinite(result.scheduledHours) && result.scheduledHours >= 0 &&
    Number.isFinite(result.unscheduledHours) && result.unscheduledHours >= 0 &&
    Array.isArray(result.blocks) && result.blocks.every((block) =>
      block && typeof block.start === 'string' && typeof block.end === 'string' &&
      Number.isFinite(Date.parse(block.start)) && Number.isFinite(Date.parse(block.end)) &&
      Date.parse(block.end) > Date.parse(block.start));
  if (!validShape) return false;
  const duration = result.blocks.reduce((sum, block) =>
    sum + (Date.parse(block.end) - Date.parse(block.start)) / 3_600_000, 0);
  // The scheduler reports two-decimal hours; tolerate only that rounding.
  if (Math.abs(result.scheduledHours - Math.round(duration * 100) / 100) > 0.000001) return false;
  return requestedHours === undefined ||
    Math.abs(result.scheduledHours + result.unscheduledHours - requestedHours) <= 0.010001;
}

export function previewErrorMessage(data: unknown, status: number): string {
  if (data && typeof data === 'object') {
    const fields = data as Record<string, unknown>;
    for (const field of [fields.message, fields.error]) {
      if (typeof field === 'string' && field.trim()) return field.trim();
    }
  }
  return `Calendar preview failed (HTTP ${status}). Please retry.`;
}

/** Compare scheduling inputs, not array identity: /api/state polls return fresh arrays. */
export function calendarPreviewRevision(events: CalendarEvent[], memberId: string): string {
  return JSON.stringify(events
    .filter((event) => event.memberId === memberId)
    .map(({ id, start, end, taskId }) => [id, start, end, taskId ?? null])
    .sort((a, b) => String(a[0]).localeCompare(String(b[0]))));
}

/** Own one debounced request. Cancellation also guards transports that ignore AbortSignal. */
export function scheduleCalendarPreview<T>(
  request: (signal: AbortSignal) => Promise<T>,
  onResult: (result: T) => void,
  onError: (error: unknown) => void,
  delay = 200,
): () => void {
  const controller = new AbortController();
  const timer = setTimeout(async () => {
    try {
      const result = await request(controller.signal);
      if (!controller.signal.aborted) onResult(result);
    } catch (error) {
      if (!controller.signal.aborted) onError(error);
    }
  }, delay);
  return () => {
    controller.abort();
    clearTimeout(timer);
  };
}
