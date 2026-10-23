import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fixtures from './fixtures/prompt-cases.json';
import { extractTasksFromNotes, suggestTaskAssignment } from '@/lib/ai/extract';
import {
  createSeedDatabase,
  EDGE_CASE_PRESETS,
  getWorkweekMonday,
  SAMPLE_MEETING_NOTES,
} from '@/lib/seed';

// Replays recorded real-model replies (tests/fixtures/live-replies/<case>.txt) through the
// Anthropic client path, parsers and guards. SUBAGENT_MODE=capture instead writes each exact
// request to $SUBAGENT_DIR/requests/<case>.json so a model can answer it. See
// docs/prompt-suite-results.md §2(b).
type Case = (typeof fixtures.cases)[number] & {
  input: Record<string, unknown>;
  expect: Record<string, unknown>;
};
const CAPTURE = process.env.SUBAGENT_MODE === 'capture';
const CAPTURE_DIR = process.env.SUBAGENT_DIR ?? '/tmp/d1-live';
const REPLIES_DIR = path.join(__dirname, 'fixtures', 'live-replies');
const NOW = fixtures.now;
const CASES = (fixtures.cases as Case[]).filter((c) => !c.input.mockLlmReply);
const MONDAY = getWorkweekMonday(new Date(NOW));
const SOURCES: Record<string, string> = {
  SAMPLE_MEETING_NOTES,
  'EDGE_CASE_PRESETS.empty': EDGE_CASE_PRESETS.empty.rawNotes,
  'EDGE_CASE_PRESETS.offTopic': EDGE_CASE_PRESETS.offTopic.rawNotes,
  'EDGE_CASE_PRESETS.gibberish': EDGE_CASE_PRESETS.gibberish.rawNotes,
  'EDGE_CASE_PRESETS.veryLong': EDGE_CASE_PRESETS.veryLong.rawNotes,
};
const notesFor = (c: Case) =>
  c.input.rawNotesFrom
    ? SOURCES[c.input.rawNotesFrom as string]
    : ((c.input.rawNotes as string) ?? '');
const deadlineAt = (offset: number) => {
  const d = new Date(MONDAY.getTime());
  d.setDate(d.getDate() + offset);
  d.setHours(18, 0, 0, 0);
  return d.toISOString();
};

async function run(c: Case) {
  if (c.kind === 'suggest') {
    const db = createSeedDatabase(new Date(NOW));
    const cleared = new Set((c.input.clearTasksFor as string[]) ?? []);
    db.tasks = db.tasks.filter((t) => !cleared.has(t.currentProposal.assigneeId));
    return suggestTaskAssignment({
      db,
      title: (c.input.title as string) ?? '',
      estimatedHours: (c.input.estimatedHours as number) ?? 4,
      deadline: deadlineAt((c.input.deadlineDayOffset as number) ?? 4),
      now: new Date(NOW).toISOString(),
    });
  }
  return extractTasksFromNotes({ title: c.input.title as string, rawNotes: notesFor(c) });
}

describe.skipIf(process.env.RUN_LIVE_LLM_TESTS === '1')(
  `CP2 prompt suite (recorded model replies, ${CAPTURE ? 'capture' : 'replay'})`,
  () => {
    let called = false;
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(new Date(NOW));
      vi.stubEnv('LLM_PROVIDER', 'anthropic');
      vi.stubEnv('ANTHROPIC_API_KEY', 'replay-no-network');
      called = false;
    });
    afterEach(() => {
      vi.useRealTimers();
      vi.unstubAllEnvs();
      vi.unstubAllGlobals();
    });

    it.each(CASES.map((c) => [c.id, c] as const))('%s', async (id, c) => {
      vi.stubGlobal('fetch', async (_url: string, init: { body: string }) => {
        called = true;
        if (CAPTURE) {
          const body = JSON.parse(init.body);
          fs.mkdirSync(path.join(CAPTURE_DIR, 'requests'), { recursive: true });
          fs.writeFileSync(
            path.join(CAPTURE_DIR, 'requests', `${id}.json`),
            JSON.stringify({ model: body.model, system: body.system, user: body.messages[0].content }, null, 2),
          );
          return { ok: false, status: 599, json: async () => ({}) };
        }
        const text = fs.readFileSync(path.join(REPLIES_DIR, `${id}.txt`), 'utf8');
        return { ok: true, status: 200, json: async () => ({ content: [{ type: 'text', text }] }) };
      });
      const result = await run(c);
      if (CAPTURE) return;

      if (called) expect(result.usedFallbackAi).toBe(false);
      if (c.kind === 'suggest') {
        expect((c.expect.notAssigneeIds as string[]) ?? []).not.toContain(
          (result as { suggestedAssigneeId: string }).suggestedAssigneeId,
        );
        return;
      }
      const notes = notesFor(c);
      const { tasks } = result as Awaited<ReturnType<typeof extractTasksFromNotes>>;
      for (const t of tasks) {
        expect(notes).toContain(t.sourceQuote);
        expect(t.aiGenerated).toBe(true);
      }
      if (c.expect.taskCount === 0) expect(tasks).toEqual([]);
      for (const f of (c.expect.forbiddenSubstrings as string[]) ?? []) {
        for (const t of tasks) {
          expect(`${t.title} ${t.sourceQuote}`.toLowerCase()).not.toContain(f.toLowerCase());
        }
      }
      const expectedCount =
        (c.expect.taskCount as number) ?? (c.expect.titles as string[])?.length ?? 1;
      if (expectedCount > 0) expect(tasks.length).toBeGreaterThan(0);
    });
  },
);
