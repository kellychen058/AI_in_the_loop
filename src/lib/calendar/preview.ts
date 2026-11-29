import type { CalendarEvent } from '@/lib/types';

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
