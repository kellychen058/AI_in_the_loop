# M2 — Preview errors, retry and capacity wording

> CP2 歷史紀錄（2026-11-29）。以下分支順序、指令與結果屬當時版本；目前開發方式請見根目錄 README。一次性輸出已濃縮至 evaluation-report，原檔可由 Git 歷史查閱。

Date: 2026-11-29, Asia/Taipei. Executor: Codex. Based on M1 PR #35. The current plan in PR #33 explicitly permits early dependent development if integration is handled; this branch targets M1 and must merge after it.

## Behavior

- HTTP errors, network failure and malformed success payloads show an alert and **Retry calendar preview**. Previous results are hidden immediately on new inputs or retry, including during the debounce. Errors are scoped to current inputs; obsolete requests cannot publish results or errors after cancellation.
- Missing/invalid deadlines and non-positive estimates show an input hint and no preview success. Frozen proposal/confirmed blocks retain their existing role.
- `fits cleanly` becomes `calendar slots found`. The strip explains that calendar slots alone do not establish workload capacity, using the existing definition: prorated work hours minus meetings minus committed task hours. The workload budget/cards remain the source of capacity decisions; no duplicate capacity formula or stale E1 data is introduced into this component.
- Product prompts, assignment eligibility and proposal confirmation are unchanged.

## Evidence and reproduction

```sh
npm test
npm run typecheck
npm run build
npm run start -- --port 3091
# Another terminal, using the globally installed playwright package:
PREVIEW_RECOVERY=1 node scripts/verify-calendar-preview.cjs
```

Use a disposable local demo; the browser script creates tasks and a booking.

- Vitest: 10 files passed, **139 passed / 12 skipped** (live-model cases skipped).
- TypeScript and production build passed.
- Eight additional payload-validation cases accept full/partial/zero placement and reject missing fields, negative/non-finite hours and invalid/reversed dates.
- Two-tab M1 scenario passes again.
- Browser route fault injection: JSON HTTP 503, HTML HTTP 502, JSON `{}` HTTP 200, and network abort each show the preview alert. No stale `Placed:` summary or proposed blocks remain. Retrying each after removing its fault recovers with the current hours. Clearing hours shows the input hint with no retry or blocks.
- Browser asserts capacity explanation is visible and `fits cleanly` is absent.

These are agent-executed local/offline checks. There were no live-model calls, external calendar writes, two-person human sessions or four-person activities. E1 integration and the final merged commit still require final verification.

Reviewer: Simon (`SimonLiu423`). Author: EM (`elvisdragonmao`). Author finalization of the AI-prepared PR description and independent human approval remain pending.

## Review follow-up (2026-11-29)

Integrated M1's distinct request IDs. Malformed error `message`/`error` fields (objects, arrays, null, blank strings) now produce a non-empty status-based string; React cannot receive an object as an alert child, and Retry stays available. Success payloads require scheduled hours to match the sum of block durations to the scheduler's two-decimal rounding, and total hours to match the current request.

The capacity note is now short neutral information shown only with an available uncommitted placement. It is not an overload warning. It stays independent of E1's in-flight workload results rather than making this component consume stale budget data or duplicate capacity calculations. The authoritative workload budget stays above.

Retry IS exercised: eight committed React DOM component tests now include four malformed-error cases that click Retry, assert a NEW fetch and pending state, and resolve success with the CURRENT 3h estimate. Alert and stale blocks must clear. The earlier browser runner already covered Retry; it now additionally covers nested-object/empty-string errors and hours-without-blocks success payloads.

Current checks: full Vitest **162 passed / 12 live-only skipped**, typecheck and production build PASS. Chromium on port 3095: cross-tab refresh, held A → B → A, and seven failure modes (JSON HTTP, HTML HTTP, malformed success, network, object error, empty error, inconsistent block hours), each followed by Retry, all PASS. Executor: Codex; no manual-human or live-provider claim.
