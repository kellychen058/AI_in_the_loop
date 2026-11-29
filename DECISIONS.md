# Decisions Log

## 2026-09-21 — Initial code steward
**What:** 陳奕潔 is the initial code steward for the team.
**Why:** volunteered

## 2026-10-23 — Initial interaction design: meeting → task → calendar tool
**What:** Build a tool that combines "meeting outcomes → tasks → assignment → confirmation → calendar" in one flow.
- **Inputs:** Meeting notes or discussion messages; member calendars (busy/free only is enough); existing tasks with deadlines and remaining estimated hours; self-reported weekly available hours; estimated hours for new tasks (from the assigner or assignee, AI may suggest a reference value); task dependencies; confirmation results; previously rejected options and reasons.
- **Outputs:** Task drafts, each linked to its source discussion; suggested assignee and deadline with reasoning; workload check flagging overloaded members; confirmation status per task; work blocks written to the calendar (or a task list); per-member sync success/failure; an auditable log of decisions, changes, and rejections.
- **Workload conflict:** Available hours before deadline = reported work hours − scheduled meeting hours − remaining estimated hours of existing tasks in that period. Conflict if new task hours > available hours; "near capacity" if less than 20% remains after the new task.
- **Flow:** Assigner pastes meeting notes → system drafts tasks; assigner corrects them and adds estimates → system suggests assignees and deadlines based on workload → assigner submits → assignees accept, propose a new deadline, or decline with a reason (all logged) → any change triggers a workload re-check and a new pending version → once assigner and assignee confirm the same version, work blocks are written to the calendar; failures are clearly flagged with retry. Later reschedules list affected tasks/members and go through the same re-check and confirmation.
- **First-version scope:** Extract tasks from text meeting notes; check workload per the definition above; assign tasks and get assignee confirmation; sync with one calendar service (Google Calendar or Outlook, TBD).

**Why:** Post-meeting task assignment is often scattered across tools, with assignees and deadlines chosen without workload data or explicit confirmation. Keeping humans as final decision-makers, with AI providing suggestions and checks plus a full decision log, reduces overload and scheduling conflicts.

## 2026-11-29 — Kelly：CP2 steward 審查與交接（進行中）

**記錄日期：** 2026-11-29，Asia/Taipei；以下 review 也均發生在此日期，不回填成舊 PR 合併前的工作。

**負責窗口：** Kelly（kellychen058），依 CP2 分工審查 E1、M1、merge plan，並核對 EM 的貢獻證據。

**What：** 在合併前核對改動、驗證結果與交件證據，提出具體問題並交回作者處理。此段由 Codex 依公開 review 整理為草稿，程式測試與瀏覽器檢查由 Codex 執行；不代認 Kelly 已親自操作或完成人類最終核准。

| PR／受審版本 | 已執行的審查與發現 | 留言／目前決定 | 接續負責人 |
| --- | --- | --- | --- |
| E1 #32，`675956f` | 核對容量與拒絕條件篩選；既有測試 132 passed／12 skipped，typecheck、build 通過。另以掛載元件案例發現：改工時後等待或 API 失敗仍可沿用舊容量推薦，3 個案例為 1 passed／2 failed | [Request changes](https://github.com/kellychen058/AI_in_the_loop/pull/32#pullrequestreview-6099567312)：容量結果需對應目前條件，補等待／失敗／恢復驗證；不擴大到 K1 | ejejej19 修正與回覆 → Kelly 覆審 |
| merge plan #34，`f68aa6f` | 核對合併依賴與現行 WS1，發現仍列舊權限題目，K2／D1 檔案範圍與事前／事後紀錄亦需更新；本項為文件檢查 | [Request changes](https://github.com/kellychen058/AI_in_the_loop/pull/34#pullrequestreview-6099613767)：改為 sync_failed 容量題目，更新清單及 PR 說明 | ejejej19 更新 → Kelly 覆審 |
| M1 #35，`dfefef0` | 核對事件內容判斷、取消後回應防護及 frozen blocks；131 passed／12 skipped，typecheck、build、代理雙分頁驗證通過。原瀏覽器腳本依賴全域 Playwright，本機需另外準備套件才能重跑 | [COMMENT](https://github.com/kellychen058/AI_in_the_loop/pull/35#pullrequestreview-6101396642)：請補 Playwright／Chromium 安裝及受測版本；後續發現輸入切回問題，已改 Request changes（見下文） | EM 回覆／調整 → Kelly 覆核 |
| 貢獻證據 #37，`fa04cd5` | 核對未合併 PR、空白 approval 和基準 main 的分類；合成 ZIP 的完整／缺報告／排除環境檔案例符合預期，另發現 demo DB 路徑仍會通過 | [COMMENT](https://github.com/kellychen058/AI_in_the_loop/pull/37#pullrequestreview-6101396700)：更新 D1 到件狀態、第 23 組來源及 demo DB 檢查／說明 | EM 更新 → Kelly 覆核 |

**Why：** 綠色測試或按下 Approve 本身不足以說明目前條件下的行為與證據是否一致。E1 需要驗證動態輸入，M1 需要可重現的跨分頁操作；文件也必須分清計畫、當時快照和最終結果。

**Alternative considered：** 只依作者回報的通過數量判定完成，會漏掉未涵蓋的動態案例與重現環境差異，因此保留問題、作者處理及覆審的交接紀錄。

**目前狀態與未完成項目：** 本次核對四筆 PR 的 head 未變，上述問題尚待作者回覆／更新；最新為三筆 Request changes、一筆 COMMENT，均不計作已完成 APPROVED。M1 後續已由 Codex 用 Chromium 獨立重現 2h → 3h → 2h、最新回應仍等待時舊成功預覽重新出現，改送 [Request changes](https://github.com/kellychen058/AI_in_the_loop/pull/35#pullrequestreview-6101552119)，交 EM 修正請求輪次的有效性並補元件回歸；此結果更新先前未發現阻擋問題的結論，一般雙分頁案例的通過結果仍保留。#37 另已用合成 ZIP 重現同名一般檔案可冒充三個證據資料夾的結構檢查漏洞，[補充留言](https://github.com/kellychen058/AI_in_the_loop/pull/37#issuecomment-7251186465) 請 EM 修正。後續依實際結果補作者回覆、覆審、approval 與 merge commit。

**範圍：** K2 #31 的作者回覆屬 Kelly 開發交接，不當成 Kelly 審查他人的成果；WS1、merge day 與最終合併尚未完成。此紀錄不替代每人兩次實質 approval，也不把代理檢查當作本人理解確認。

## 2026-11-29 — EM code-steward review and handoffs (retrospective record)

**Recorded:** 2026-11-29, after the reviews; not backdated to implementation.
**Steward:** EM (`elvisdragonmao`). Codex assisted diff/document inspection, tests and
review-text preparation. Existing formal approvals were submitted through EM's
account; automated checks below are not represented as EM's manual browser work.

| PR / reviewed revision | What was checked or found | Review / disposition / handoff |
| --- | --- | --- |
| #31 / `554c2bd` | Rejection display must belong to the original assignee. Changing Bob → David → Bob must preserve Bob's decline; David's booking must wait for acceptance. Agent ran 18 tests and a two-page browser flow. | [Substantive approval](https://github.com/kellychen058/AI_in_the_loop/pull/31#pullrequestreview-6102221930), with earlier test comments; Kelly merged #31 to `d5054c0`. Keep this scenario in final validation. |
| #38 / `2118c88` | Distinguished recorded model-reply replay from actual provider HTTP; code filters from prompt changes. Agent reran 47 tests / 12 live-only skips. Found replay does not assert every hour/date/count listed in the result table; precise model version is not independently verified. | [Substantive approval and suggestions](https://github.com/kellychen058/AI_in_the_loop/pull/38#pullrequestreview-6102221706). Simon should add assertions or narrow the claims, and answer model-version limitations. Duplicate approval is one review, not another contribution. |
| #32 / `675956f` | Candidate filtering correctly excludes conflict/rejection-guarded members for valid inputs; six pure-function tests pass. UI may still reuse stale workload while the updated request waits/fails. | [Review](https://github.com/kellychen058/AI_in_the_loop/pull/32#pullrequestreview-6102221895). EJ owns correction; Kelly's Request changes remains unresolved. EM's earlier approval does not override it. |
| #34 / `f68aa6f` | Merge dependencies are reasonable, but plan still names old actor-validation WS1 and an incomplete PR/file list. Pre-session plan must precede integration; results follow later. | [Review](https://github.com/kellychen058/AI_in_the_loop/pull/34#pullrequestreview-6102221765). EJ updates; Kelly re-reviews. |
| #40 / `cc49197` | Request-shape checks reject missing/blank actor input, but service at this SHA has no participant authorization and cannot return the claimed 403. This is the old WS1 scope. | [Review](https://github.com/kellychen058/AI_in_the_loop/pull/40#pullrequestreview-6102221680). EJ must clarify standalone scope or supply the real service/tests; do not treat it as completed new WS1. No permission code was changed by EM. |

**New WS1 cross-review:** EM read Simon's `143821d` workload-route tests: only
storage is mocked; real workload computation returns exact 8h committed / 22h free /
-2h deficit, cross-checked with direct computation and exclusion boundaries. In a
separate checkout with Kelly's `c173fa0`, Simon's tests plus EM's `16a2148`
real sync-failure lifecycle tests and existing workload tests passed 29/29.
[Handoff discussion](https://github.com/kellychen058/AI_in_the_loop/pull/33).
This is agent integration evidence, not a claim that a four-person session happened.

**EM-authored change handoff:** M1 #35 (`db9b3b1`) → Kelly for re-review of distinct
request lifetimes; M2 #36 (`08c3e16`) → Simon for recovery/malformed-payload re-review,
then rebase/base update after M1 merges. EM does not approve these own PRs.
Contribution evidence / ZIP checker #37 → Simon, retaining Kelly's original issues
for response. Final session times, human explanations and final merged SHA remain
for the actual participants/integration steward to record.

### EM follow-up — reviews closed and integration (2026-11-29)

- D1 #38: `f30b7d0` narrowed replay claims and recorded the missing resolved model ID;
  EM [approved the correction](https://github.com/kellychen058/AI_in_the_loop/pull/38#pullrequestreview-6102553580).
  PR #38 is merged. Earlier unresolved suggestions above describe the earlier revision.
- K1 #41: EM checked `725b885`, 146 passed / 12 live-only skipped, typecheck/build PASS,
  and [approved](https://github.com/kellychen058/AI_in_the_loop/pull/41#pullrequestreview-6102555317).
  E1 #32 then K1 #41 are now merged; the base dependency was respected.
- Evaluation #42: the author corrected source version, replay limits and Group 23
  completion wording at `63288df`; EM [approved the follow-up](https://github.com/kellychen058/AI_in_the_loop/pull/42#pullrequestreview-6102665921).
  PR #42 is now merged. The review also asked the author to make human-finalization
  checkboxes consistent with the remaining draft wording; it did not certify human participation.
- M1 #35: Kelly approved `db9b3b1`. Main's jsdom setup was reconciled with no product
  logic change; after 172 passed / 12 skipped, typecheck/build and Chromium regression
  PASS, #35 merged to `a1d5b97a150f27321b1fdfb46036f6096f5a86aa`.
  The browser harness also waits for its asynchronous response observer before
  counting requests; a harness timing race was fixed without changing product logic.
- M2 #36: Simon approved `08c3e16`; #35 merged first, #36 base became main and the
  team merged it as `f53ee0b250b04610ae5d2140421f30b341b0c694`.
  EM independently verified the combined code: 194 passed / 12 skipped, typecheck/build,
  Chromium cross-tab, A→B→A and seven recovery modes PASS. The checked combined
  source tree equals main `7103c55` for src/tests/scripts/package configuration.
- New WS1: EJ's `0b72063` unit tests were also read and included in the isolated
  Kelly/EJ/EM/Simon check. Three test files now pass 38 cases. EM's `16a2148`
  branch and test explanation are delivered; Kelly still owns the shared integration
  PR. No common session is inferred from these separate branch checks.

These are dated factual handoffs and agent-executed verification. They do not
replace actual four-person session records, human explanations, final group ZIP
inspection or E3 submission evidence. The original entries are retained as history.

## 2026-11-29 — Merge Day plan and actual integration record (steward: ejejej19)
**Status:** Pre-session draft written 2026-11-29 ~01:50 (updated 02:10, 02:30, and after #31 merged). Actual merge-day outcomes recorded below on 2026-11-29 ~19:55 Asia/Taipei after all CP2 code, WS1, and evidence PRs merged to `main` (`e4f0fe2`).

(updated 02:10) Filled in #31 (K2), #32 (E1), #33 (schedule + worksheet), #34 (this plan); added the walking skeleton result PR from #33. K1, M1, M2, D1 not opened yet.

(updated 02:30) At that point WS1 was scoped to retry-sync actor validation and planned independently of E1.

(updated 2026-11-29 after #31 merged) The [current worksheet in #33](https://github.com/kellychen058/AI_in_the_loop/pull/33) supersedes the actor-validation scope. WS1 now keeps an already confirmed task in workload calculations when its calendar sync fails. The table reflects the open PRs and the known dependency order at this update.

**Planned participants:** Kelly (`kellychen058`), EJ (`ejejej19`), Simon (`SimonLiu423`), and EM (`elvisdragonmao`).

**Goal:** Integrate verified CP2 changes into a clean `main` that supports the two-person flow end to end.

**Planning snapshot:** K2 [#31](https://github.com/kellychen058/AI_in_the_loop/pull/31) was already on `main` at `d5054c0` when this plan was updated. It changed `src/components/HandshakeStrip.tsx`, `tests/handshake-strip.test.ts`, `tests/workflow.test.ts`, and `vitest.config.ts`.

| PR or deliverable | Author → reviewer | Scope and dependency |
| --- | --- | --- |
| WS1 walking skeleton ([#43](https://github.com/kellychen058/AI_in_the_loop/pull/43)) | Kelly integrates (with EJ, EM, Simon commits) → Simon stewards, EM cross-checked EJ & Simon tests | `src/lib/workload.ts`, `tests/workload.test.ts`, `tests/workload-route.test.ts`, `tests/workload-sync-failure.test.ts`. Integrated on `kelly/ws1-sync-capacity` via `--no-ff` preserving all four teammates' commits. |
| #33 schedule and WS1 worksheet | Kelly → Simon, EM | Two root Markdown files (`CP2_時序與分工.md`, `Walking_skeleton_發現與分工草稿.md`). Linked merged WS1 result PR #43. |
| #32 E1 reassignment filter | EJ → Kelly | `TaskContract.tsx`, `reassignment.ts`, and focused tests. Kelly rechecked the stale-workload fix (`c6777a1`) and approved. |
| #41 K1 stale AI suggestion | Kelly → Simon, EM | `TaskContract.tsx`, suggestion tests, and verification notes. Merged after #32 with base retargeted to `main`. |
| #35 M1 live calendar preview | EM → Kelly | `MiniCalendarStrip.tsx`, preview helper, tests, and verification. Kelly rechecked 2h → 3h → 2h (`db9b3b1`) and approved. |
| #36 M2 preview recovery | EM → Simon | Preview failure/retry and capacity messaging, tests, and verification. Merged after #35 with base retargeted to `main`. |
| #38 D1 AI evidence | Simon → EM | `CLAUDE.md`, `docs/PROMPT_CARD.md`, `docs/prompt-suite-results.md`, `tests/prompt-suite-replay.test.ts`, and saved replies in `tests/fixtures/live-replies/`. Clarified replay assertions vs. saved-reply inspection in `f30b7d0`. |
| #42 Evaluation report | Simon → EM | `evaluation-report.md`. Updated D1 citation to `f30b7d0`, narrowed completion claim to Group 07 (`63288df`), and kept 80%/25% targets honestly marked Unmeasured. |
| #39 design evidence and #37 collaboration evidence | Kelly → EJ, EM → Simon | External session records, evidence snapshots, ZIP checker (`scripts/check-cp2-zip.py`), `CONTRIBUTORS.md`, and steward entries in `DECISIONS.md`. |
| #34 final merge record | EJ → Kelly | Final merge order, conflicts resolved, verification results, and preserved steward entries in `DECISIONS.md`. |

**Other open PRs / branches:**
- [#40](https://github.com/kellychen058/AI_in_the_loop/pull/40) (`ej/ws1-retry-route`, commit `cc49197`): **closed without merging** on 2026-11-29 (branch kept as historical record). It targeted the earlier retry-sync actor-authorization topic superseded by #33/#43; retry authorization remains deferred follow-up work rather than shipping partial 403 handling without companion service checks or route tests.

**Actual integration record (2026-11-29, Asia/Taipei):**
- **Time, format, and participants:** 2026-11-29 ~17:16–19:55 Asia/Taipei, asynchronous team coordination across GitHub PRs and shared chat with all four members participating (`kellychen058`, `ejejej19`, `SimonLiu423`, `elvisdragonmao`) — not an in-person synchronous room session.
- **Actual merge order on `main` (respecting `#32 → #41` and `#35 → #36`):**
  1. `#31` (Kelly, K2) → `d5054c0` (17:16, merged by `kellychen058`)
  2. `#39` (Kelly, design & user-testing evidence) → `af6ded9` (18:53, merged by `ejejej19`)
  3. `#38` (Simon, D1 AI evidence) → `6b3e3f9` (19:02, merged by `SimonLiu423`)
  4. `#32` (EJ, E1 reassignment filter) → `5cfbaa1` (19:22, merged by `SimonLiu423`)
  5. `#41` (Kelly, K1 stale AI suggestions) → `25afe1c` (19:25, merged by `SimonLiu423`)
  6. `#35` (EM, M1 live calendar preview) → `a1d5b97` (19:31, merged by `elvisdragonmao`)
  7. `#36` (EM, M2 preview recovery) → `f53ee0b` (19:32, merged by `SimonLiu423`)
  8. `#42` (Simon, evaluation report) → `7103c55` (19:32, merged by `SimonLiu423`)
  9. `#37` (EM, 4-member evidence & ZIP checker) → `a9ba780` (19:34, merged by `elvisdragonmao`)
  10. `#43` (WS1 4-member integrated sync-failed capacity fix) → `643ea68` (19:50, merged by `SimonLiu423`)
  11. `#33` (Kelly, CP2 schedule & WS1 worksheet, linked to `#43`) → `e4f0fe2` (19:52, merged by `SimonLiu423`)
  12. `#34` (this final merge record) → merged last.
- **Conflicts hit and how each was resolved:**
  1. **#41 stacked on #32 (`src/components/TaskContract.tsx`):** Resolved on `kelly/cp2-k1-stale-suggestions` (`725b885`) by combining E1's stale-workload guard with K1's suggestion-invalidation logic; verified 146 passed / 12 skipped, typecheck, and build before #32 and #41 merged.
  2. **#35 vs. `main` after #32/#41 (`package.json`, `package-lock.json`):** Both sides added `jsdom` (`"^26.1.0"` on #35 vs. exact `"26.1.0"` on `main`). Resolved in `3e54550` by keeping `main`'s exact `"26.1.0"` pin and syncing `package-lock.json` (`npm install --package-lock-only` + `npm ci`); verified 172 passed / 12 skipped, typecheck, and build before merge.
  3. **#37 vs. `main` after #39 (`DECISIONS.md`):** Resolved in `a9ba780` by preserving both Kelly's #39 steward record and EM's #37 steward record + follow-up.
  4. **#34 vs. `main` after #39 and #37 (`DECISIONS.md`):** Resolved in this commit by keeping Kelly's #39 and EM's #37 records intact alongside EJ's merge plan/outcomes and Simon's steward handoff.
- **What we learned:** Stacking dependent UI PRs (#32 → #41, #35 → #36) and coordinating multiple docs PRs touching `DECISIONS.md` (#39, #37, #34) works reliably when merge order is explicit, conflicts are verified with full test/build runs before merging, and reviews are submitted as formal `APPROVE` states rather than `COMMENT` only.

**Post-integration verification check (`main` at `e4f0fe2`, identical code tree to #34 merge):**
- `npm test`: **18/18 test files passed** — **211 passed / 12 skipped (opt-in live LLM) / 0 failed**
- `npm run typecheck`: **passed** (`tsc --noEmit`)
- `npm run build`: **passed** (`next build`, 7/7 static pages generated)
- **Browser / two-person flow:** EM independently verified Chromium cross-tab, A→B→A, and seven calendar recovery modes on `7103c55` (recorded in EM's follow-up above; `e4f0fe2` adds the `#37` docs/ZIP checker, `#43` workload fix + 38 deterministic WS1 tests, and `#33` worksheet docs without changing UI components). Live LLM provider HTTP tests (12 skipped) and external Google/Outlook calendar sync remain unverified without API keys.
- **Deferred follow-up:** Retry-sync actor/participant authorization (#40 closed without merging; left as future work).

## 2026-11-29 — Simon’s steward handoff and walking-skeleton reflection

Review records below are tied to the exact commits reviewed by Simon (`SimonLiu423`):

- [#33](https://github.com/kellychen058/AI_in_the_loop/pull/33), `44ca9ff`: Simon approved the updated WS1 worksheet and asked for the actual collaboration format and final repository links to be recorded; later linked merged WS1 PR #43 before #33 merged (`e4f0fe2`).
- [#41](https://github.com/kellychen058/AI_in_the_loop/pull/41), `42ec0f9`: Simon reviewed and approved invalidating stale AI suggestions and blocking out-of-order responses; after E1's follow-up was merged in (`725b885`), EM independently verified and approved the combined head (146 passed / 12 skipped, typecheck, build) before merge (`25afe1c`).
- [#36](https://github.com/kellychen058/AI_in_the_loop/pull/36), `08c3e16`: Simon initially raised when to show the capacity hint and asked for Retry recovery verification on `ed9c6c5`, then re-reviewed and approved `08c3e16` ([review](https://github.com/kellychen058/AI_in_the_loop/pull/36#pullrequestreview-6102464055), 30/30 calendar tests and typecheck passed) before merge (`f53ee0b`).
- [#37](https://github.com/kellychen058/AI_in_the_loop/pull/37), `5dd82e6`: Simon reviewed and approved the updated ZIP checker (evidence directory child checks, `data/db.json` rejection), separated snapshots, `CONTRIBUTORS.md`, and `DECISIONS.md` ([review](https://github.com/kellychen058/AI_in_the_loop/pull/37#pullrequestreview-6102464776), 5/5 `test-cp2-zip.py` passed).
- [#43](https://github.com/kellychen058/AI_in_the_loop/pull/43), `dd4d9d1`: Simon reviewed and approved the integrated four-member WS1 PR combining Kelly's `src/lib/workload.ts` fix (`c173fa0`), EJ's unit tests (`0b72063`), EM's temp-DB lifecycle tests (`16a2148`), and Simon's route tests (`143821d`) (211 passed / 12 skipped, typecheck, build) and merged it (`643ea68`).

**Walking-skeleton reflection:** The original [walking-skeleton PR #17](https://github.com/kellychen058/AI_in_the_loop/pull/17) was authored and merged by Simon (with EJ reviewing and exercising starter routes), which created an overly single-author baseline on `main`. To correct that in CP2, the team split the WS1 follow-up (`sync_failed` capacity retention) across all four members on separate branches (`kelly/ws1-sync-capacity`, `ejejej19/ws1-workload-tests`, `em/ws1-sync-capacity-tests`, `simon/ws1-workload-route-tests`), preserved every member's commit via `--no-ff` in [#43](https://github.com/kellychen058/AI_in_the_loop/pull/43), and distributed individual code PRs and cross-reviews so all four teammates reached two merged code PRs and two substantive approvals each.
