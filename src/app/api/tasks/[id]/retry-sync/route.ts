import { NextResponse } from 'next/server';
import { retryTaskSync } from '@/lib/calendar/adapter';

export const dynamic = 'force-dynamic';

function invalidInput(message: string) {
  return NextResponse.json({ code: 'INVALID_INPUT', error: message }, { status: 400 });
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  // WS1: validate the request before the service runs, so a bad request never syncs or writes.
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return invalidInput('Request body must be valid JSON.');
  }
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return invalidInput('Request body must be a JSON object.');
  }
  const { actorId } = body as { actorId?: unknown };
  if (typeof actorId !== 'string' || actorId.trim() === '') {
    return invalidInput('actorId is required and must be a non-empty string.');
  }

  try {
    const result = await retryTaskSync({ taskId: id, actorId });
    if (!result.ok) {
      // 403: the actor is not part of this task, so do not send the task back.
      const payload =
        // `as number` keeps this compiling before the service type adds 403 (WS1 service change).
        (result.status as number) === 403 || !result.task
          ? { error: result.error }
          : { error: result.error, task: result.task };
      return NextResponse.json(payload, { status: result.status });
    }
    return NextResponse.json({ task: result.task }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to retry calendar sync.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
