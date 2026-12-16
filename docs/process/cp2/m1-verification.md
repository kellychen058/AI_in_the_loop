# M1 — Calendar preview refresh verification

> CP2 歷史紀錄（2026-11-29）。以下分支順序、指令與結果屬當時版本；目前開發方式請見根目錄 README。一次性輸出已濃縮至 evaluation-report，原檔可由 Git 歷史查閱。

Date: 2026-11-29 (Asia/Taipei). Executor: Codex on EM's workstation. This is agent-executed evidence, not a claim of personal human review or a two-person session.

## Change

`MiniCalendarStrip` recomputes live placement when the selected member's calendar occupancy changes. Stable comparison ignores identical polling snapshots, event ordering, event titles and unrelated members. Cancellation prevents a late response or error from an obsolete request from committing, even if transport ignores abort. Results belong to their request inputs, so a previous placement is hidden while replacement inputs debounce or load. Frozen proposal blocks remain frozen.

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

Run the browser script against a disposable local demo. It creates test tasks and one confirmed booking, leaves them available for inspection, and does not reset existing data. `PREVIEW_TEST_URL` can select another localhost port.

## Observed

- Vitest: 10 files passed; 131 passed, 12 skipped. Skips are opt-in live-model tests.
- TypeScript: passed.
- Production build: passed (Next.js 15.5.29, installed from the lockfile).
- Five focused tests cover occupancy add/remove/move/reassign, unchanged polling, debounce cancellation, old success after newer success and obsolete errors.
- Chromium with Asia/Taipei timezone, two pages in one context: Alice previews a 2h draft; Bob accepts another 2h task using **Sign & Unlock Calendar**. Alice sees Bob's new booking, sends a new preview request, and receives different blocks with no overlaps. Two more state polls produce no duplicate preview request. Alice and Bob retain independent personas. PASS.

## Limits and handoff

- No product prompt/parser changes, live model calls or external calendar provider.
- This does not certify the CP2-required human two-person flow or four-person merge day.
- API-error explanation/retry and separating free slots from workload capacity are M2, to be implemented after M1 merges. Existing partial-placement behavior remains.
- Reviewer: Kelly (`kellychen058`); responsible author: EM (`elvisdragonmao`).
- PR description is an AI-prepared draft for the author to finalize under the repo's AI guidelines. The tested source is the commit adding this document and script; its exact SHA is recorded in the PR draft.

## Review follow-up: request identity and portable browser runner

The original content-only key failed both real-component regressions: A → B → A and live → frozen → live (2 failed / 1 passed). Each input or live-mode transition now increments a distinct request ID before a render commits. Results belong to that ID, not just matching input values. The same tests now pass (3/3), including a late aborted B response and an identical calendar poll. `jsdom@26.1.0` is a dev dependency for these committed React DOM tests, not a browser-inspection install.

Browser prerequisites (outside the project; no Playwright project dependency):

```sh
command -v playwright
playwright --version
# If Playwright is missing, use a separate shared runner:
npm install --prefix /tmp/cp2-browser-runner playwright@1.63.0
/tmp/cp2-browser-runner/node_modules/.bin/playwright install chromium
# Start the app on a disposable local DB first. Then:
PREVIEW_PLAYWRIGHT_MODULE=/tmp/cp2-browser-runner/node_modules/playwright \
  node scripts/verify-calendar-preview.cjs
```

If a global `playwright` is already installed, run `playwright install chromium` if its browser is missing, then the original command works. The runner accepts `PREVIEW_CHROMIUM_EXECUTABLE` for an existing Chromium binary. Tested here with global Playwright 1.63.0 and its bundled Chromium. The script now also holds both replacement API responses in a real A → B → A flow and requires pending state, no old placement summary/blocks, then success only after the newest response.

Follow-up verification: full Vitest 140 passed / 12 live-only skipped; typecheck and production build PASS. Browser on port 3094 PASS (cross-tab refresh, stable polls, and held-response A → B → A). These are Codex-executed checks. Original verification above is retained as historical evidence, not the latest test count.
