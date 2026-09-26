# M1 — Calendar preview refresh verification

Date: 2026-11-29 (Asia/Taipei). Executor: Codex on EM's workstation.
This is agent-executed evidence, not a claim of personal human review or a two-person session.

## Change

`MiniCalendarStrip` recomputes live placement when the selected member's calendar
occupancy changes. Stable comparison ignores identical polling snapshots, event
ordering, event titles and unrelated members. Cancellation prevents a late response
or error from an obsolete request from committing, even if transport ignores abort.
Results belong to their request inputs, so a previous placement is hidden while
replacement inputs debounce or load. Frozen proposal blocks remain frozen.

## Reproduce

```sh
npm ci
npm test
npm run typecheck
npm run build
npm run start -- --port 3091
# In another terminal; uses the existing globally installed playwright package:
node scripts/verify-calendar-preview.cjs
```

Run the browser script against a disposable local demo. It creates test tasks and
one confirmed booking, leaves them available for inspection, and does not reset
existing data. `PREVIEW_TEST_URL` can select another localhost port.

## Observed

- Vitest: 10 files passed; 131 passed, 12 skipped. Skips are opt-in live-model tests.
- TypeScript: passed.
- Production build: passed (Next.js 15.5.29, installed from the lockfile).
- Five focused tests cover occupancy add/remove/move/reassign, unchanged polling,
  debounce cancellation, old success after newer success and obsolete errors.
- Chromium with Asia/Taipei timezone, two pages in one context: Alice previews a
  2h draft; Bob accepts another 2h task using **Sign & Unlock Calendar**. Alice
  sees Bob's new booking, sends a new preview request, and receives different
  blocks with no overlaps. Two more state polls produce no duplicate preview
  request. Alice and Bob retain independent personas. PASS.

## Limits and handoff

- No product prompt/parser changes, live model calls or external calendar provider.
- This does not certify the CP2-required human two-person flow or four-person merge day.
- API-error explanation/retry and separating free slots from workload capacity are
  M2, to be implemented after M1 merges. Existing partial-placement behavior remains.
- Reviewer: Kelly (`kellychen058`); responsible author: EM (`elvisdragonmao`).
- PR description is an AI-prepared draft for the author to finalize under the repo's
  AI guidelines. The tested source is the commit adding this document and script;
  its exact SHA is recorded in the PR draft.
