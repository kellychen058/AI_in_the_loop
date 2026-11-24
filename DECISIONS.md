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
