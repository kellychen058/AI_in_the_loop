# Decisions Log

## Team Roster (Member ↔ GitHub Handle)

Reference mapping aligned with [CONTRIBUTORS.md](CONTRIBUTORS.md) so historical names and GitHub handles resolve unambiguously:

| Team member | GitHub handle | Primary CP2 role / steward scope |
| --- | --- | --- |
| Kelly | `kellychen058` | K2 (`#31`), K1 (`#41`), WS1 integration (`#43`), design rationale (`#39`), reviewer (`#32`, `#34`, `#35`) |
| EJ（陳奕潔） | `ejejej19` | Initial code steward (`2026-09-21`), Wave 1 workload (`#21`), E1 (`#32`), WS1 unit tests (`#43`), merge plan (`#34`), reviewer (`#17`, `#23`, `#24`) |
| Simon | `SimonLiu423` | Wave 0–2 implementation (`#17`–`#20`, `#22`–`#25`), D1 AI evidence (`#38`), evaluation report (`#42`), WS1 route tests (`#43`), reviewer (`#33`, `#36`, `#37`, `#41`, `#43`) |
| EM | `elvisdragonmao` | M1 (`#35`), M2 (`#36`), contribution evidence & ZIP checker (`#37`), WS1 lifecycle tests (`#43`), reviewer (`#31`, `#38`, `#41`, `#42`) |

## 2026-12-16 — Meeting capacity when events overlap

Kelly (`kellychen058`) identified counting the same hour twice as a logic error and chose to count elapsed time once. A member with a 30-hour budget and meetings from 10:00–12:00 and 11:00–13:00 has 27 hours left. Summing both durations gives 26 hours and incorrectly flags a 27-hour task.

Use the union of that member’s meeting intervals inside the workload window. Keep both calendar entries intact. Whether the member can attend both meetings is a separate question. A task that fits the weekly budget may still lack a usable calendar slot.

Codex drafted this record from Kelly’s decision and ran the [regression tests](tests/workload.test.ts). The comparison uses synthetic inputs.

## 2026-09-21 — Initial code steward

**What:** 陳奕潔（EJ, `ejejej19`） is the initial code steward for the team. **Why:** volunteered

## 2026-10-23 — Initial interaction design: meeting → task → calendar tool

**What:** Build a tool that combines "meeting outcomes → tasks → assignment → confirmation → calendar" in one flow.

- **Inputs:** Meeting notes or discussion messages; member calendars (busy/free only is enough); existing tasks with deadlines and remaining estimated hours; self-reported weekly available hours; estimated hours for new tasks (from the assigner or assignee, AI may suggest a reference value); task dependencies; confirmation results; previously rejected options and reasons.
- **Outputs:** Task drafts, each linked to its source discussion; suggested assignee and deadline with reasoning; workload check flagging overloaded members; confirmation status per task; work blocks written to the calendar (or a task list); per-member sync success/failure; an auditable log of decisions, changes, and rejections.
- **Workload conflict:** Available hours before deadline = reported work hours − scheduled meeting hours − remaining estimated hours of existing tasks in that period. Conflict if new task hours > available hours; "near capacity" if less than 20% remains after the new task.
- **Flow:** Assigner pastes meeting notes → system drafts tasks; assigner corrects them and adds estimates → system suggests assignees and deadlines based on workload → assigner submits → assignees accept, propose a new deadline, or decline with a reason (all logged) → any change triggers a workload re-check and a new pending version → once assigner and assignee confirm the same version, work blocks are written to the calendar; failures are clearly flagged with retry. Later reschedules list affected tasks/members and go through the same re-check and confirmation.
- **First-version scope:** Extract tasks from text meeting notes; check workload per the definition above; assign tasks and get assignee confirmation; sync with one calendar service (Google Calendar or Outlook, TBD).

**Why:** Post-meeting task assignment is often scattered across tools, with assignees and deadlines chosen without workload data or explicit confirmation. Keeping humans as final decision-makers, with AI providing suggestions and checks plus a full decision log, reduces overload and scheduling conflicts.

## 2026-11-29（補記 / Retrospective）— Phase 2 Architectural & Product Decisions

**Recorded:** 2026-11-29 (retrospective; not backdated to Wave 0–2). During Wave 0–2 (`2026-11-23`, PRs `#17`–`#25`, planned in [Issue #16](https://github.com/kellychen058/AI_in_the_loop/issues/16)) and CP2 week (`#33`, `#40` → `#43`), several core technical and scope choices landed without contemporaneous `DECISIONS.md` entries (flagged in Group 07 Finding 6 and Group 23 Finding 2 / [Issue #28](https://github.com/kellychen058/AI_in_the_loop/issues/28)). They are documented retrospectively here with exact PR evidence; where original Wave 0–2 PRs did not record an individual decision lead, PR authors/reviewers and Issue `#16` are cited rather than fabricated.

| Decision | Chosen Option | Rejected Alternative | Rationale & Trade-off | PR / Reference |
| --- | --- | --- | --- | --- |
| **Wave 0–2 flow & Living Handshake UI redesign** | Unify task editing, version diffs, two-party signature state, capacity check, and calendar preview into one contract workspace (`DeskWorkspace`, `TaskContract`, `HandshakeStrip`, `MiniCalendarStrip`). | Keep separate forms and disconnected pages for task creation, negotiation, and schedule checking (initial Wave 2 layout in `#22`). | Assigner and assignee need to inspect the exact same terms, workload budget, and calendar impact before signing; consolidating into a single contract view makes negotiation diffs and unlock levers immediately legible (trade-off: denser component state in `TaskContract.tsx`, requiring explicit stale-response guards added in `#32`/`#41`). | [Issue #16](https://github.com/kellychen058/AI_in_the_loop/issues/16), `#17`–`#25` (UI redesign `#25` `6db7cc7`; authored by `SimonLiu423`) |
| **Local file-backed JSON store (`data/db.json`)** | Persist app state in a local JSON file with atomic serialized writes (`src/lib/store.ts`) plus `/api/demo/reset` seed data. | Set up an external database (PostgreSQL / SQLite server / cloud DB) with migrations and credentials. | Guarantees zero-setup `npm install && npm run dev` demos for graders and deterministic isolated temp-DB runs in Vitest (trade-off: single-node prototype storage, not multi-tenant production concurrency; demo DB file is excluded from CP2 submission ZIPs via `#37`). | [Issue #16](https://github.com/kellychen058/AI_in_the_loop/issues/16), `#17` (`22d17cc`; authored by `SimonLiu423`, reviewed by `ejejej19`) |
| **Built-in calendar view + `.ics` export** | Provide a built-in weekly calendar (`/calendar`), deterministic work-block scheduler, idempotent sync adapter with simulated `sync_failed` retry, and `.ics` export. | Integrate live Google Calendar or Outlook OAuth in CP2. | Avoids OAuth app-verification, token expiry, and credential friction during local grading and two-tab demos while keeping the real confirmation-before-booking and `sync_failed` retry contract intact (trade-off: live third-party calendar write-back remains unverified in CP2). | [Issue #16](https://github.com/kellychen058/AI_in_the_loop/issues/16), `#18` (`0a3523f`), `#23` (`0699961`; reviewed by `ejejej19`) |
| **In-app persona switcher + `/api/state` polling** | Switch between seeded team personas (`PersonaContext.tsx`) with periodic `/api/state` polling across browser tabs, paired with server-side PM/participant workflow guards. | Build full user authentication/sessions and WebSocket push infrastructure. | Lets a single reviewer or two teammates test assigner/assignee handshakes in two browser tabs immediately with zero login overhead while enforcing PM-only assignment/reschedule rules on API routes (trade-off: persona switching is a prototype convenience, not production auth). | [Issue #16](https://github.com/kellychen058/AI_in_the_loop/issues/16), `#17` (`22d17cc`), `#24` (`70e86a2`; reviewed by `ejejej19`) |
| **Multi-provider LLM client with zero-key fallback** | Support OpenAI and Anthropic when API keys are set (`src/lib/ai/client.ts`), and explicitly fall back to deterministic heuristic extraction/suggestion with visible UI fallback banners and source labels when keys are absent; supplement with recorded live-reply replay tests. | Require live API keys for all runs or hide fallback mode behind generic output. | Ensures `npm test` and zero-key local demos never crash while keeping AI provenance transparent to users (trade-off: default offline runs do not prove live LLM quality; live provider HTTP tests stay opt-in and skipped without keys). | [Issue #16](https://github.com/kellychen058/AI_in_the_loop/issues/16), `#20` (`c47e020`), `#38` (`6b3e3f9`, D1 by `SimonLiu423`, reviewed by `elvisdragonmao`) |
| **WS1 walking-skeleton scope change (`#40` → `#43`)** | Pivot WS1 from retry-sync actor authorization (`#40`, closed unmerged at `cc49197`) to fixing the `sync_failed` committed-capacity bug (`#43`, keeping confirmed tasks whose calendar sync failed in committed workload calculations without double-counting after retry). | Ship partial request-shape actor checks in `#40` without companion service-layer authorization checks or full 403 coverage. | Keeping `#40` would have shipped incomplete 403 claims without service enforcement and conflicted with the team's permission-scope boundary; pivoting to the real `sync_failed` workload bug let all four teammates (`kellychen058`, `ejejej19`, `elvisdragonmao`, `SimonLiu423`) integrate real logic plus unit, temp-DB lifecycle, and API route tests cleanly via `--no-ff`. Retry-sync actor authorization remains documented deferred work. | `#33` (`e4f0fe2`), `#40` (closed unmerged), `#43` (`643ea68`; integrated by `kellychen058` with commits from all 4 members, reviewed by `SimonLiu423`) |

## 2026-11-29（補記 / Retrospective）— User-Testing-Driven Product & Process Decisions

**Recorded:** 2026-11-29 (synthesizing external sessions from `2026-11-24` and `2026-11-23`; details in [design-rationale.md](design-rationale.md)). **Sources:**

- **Group 07 external user testing (`2026-11-24`, `main` `6db7cc7`):** [user-testing/session-2026-11-24-group07.md](user-testing/session-2026-11-24-group07.md), [Issue #26](https://github.com/kellychen058/AI_in_the_loop/issues/26) ([saved text](user-testing/sources/issue-26.md)). Four external testers ran the two-tab assigner → reject → reassign → confirm → calendar flow locally in mock/fallback mode.
- **Group 23 peer-review lab (`2026-11-23`):** [user-testing/session-2026-11-23-group23.md](user-testing/session-2026-11-23-group23.md), [user-testing/sources/Group11_Week12_Lab.md](user-testing/sources/Group11_Week12_Lab.md).

### Product decisions driven by Group 07 findings

| Track / ID | Decision | Chosen Option | Rejected Alternative | Rationale (Group 07 Evidence) | Owner & PR |
| --- | --- | --- | --- | --- | --- |
| **K2** | Scope assignee rejection badge to the declining assignee and clearly distinguish pending confirmation (`Awaiting`) from confirmed state | In `HandshakeStrip.tsx`, evaluate `isRejected` only when `task.status === 'rejected' && assigneeId === proposal.assigneeId`, so selecting a replacement assignee displays `Awaiting` (pending confirmation, calendar still locked) while switching back to the original declining assignee preserves `Declined`. | Reuse a single task-wide `rejected` / generic status pill across assignees, or erase prior rejection history on reassignment. | Group 07 Finding 1 observed that after Bob declined, switching the dropdown to David showed `David Wang · Declined` even though David had never declined; scoping the status per assignee fixes the false label without losing Bob's audit trail or unlocking calendar booking before David confirms. | Kelly (`kellychen058`), [#31](https://github.com/kellychen058/AI_in_the_loop/pull/31) (merged `d5054c0`; reviewed by `elvisdragonmao`) |
| **E1** | Exclude overloaded and rejection-guarded candidates from reassignment unlock levers & discard stale workload responses | Add `pickReassignmentAlternative` (`src/lib/reassignment.ts`) to exclude the current assignee, `conflict` (overloaded) members, and active `getBlockingRejections` members, ranking `ok` before `near_capacity` (and falling back to hours/deadline adjustment when none fit); in `TaskContract.tsx`, clear/ignore stale workload responses while a new fetch after edits is pending or fails. | Keep showing all teammates with warning text, or continue recommending candidates from cached pre-edit workload data while the updated request is in flight or errors. | Group 07 Finding 1 saw a 10h task recommend David despite David having only 5.0h free (`-5.0h deficit`). Filtering out infeasible candidates and guarding against stale capacity data aligns unlock levers with `workload.ts`. | EJ (`ejejej19`), [#32](https://github.com/kellychen058/AI_in_the_loop/pull/32) (merged `5cfbaa1`; reviewed by `kellychen058`, `elvisdragonmao`) |
| **K1** | Clear/invalidate stale AI suggestions on task edits, rejections, or failures | In `TaskContract.tsx`, invalidate the displayed AI suggestion box whenever estimated hours, deadline, assignee, or rejection state changes (or a request fails), and reject out-of-order suggestion responses so users explicitly request a fresh suggestion for the current terms. | Leave outdated AI suggestions visible after edits/rejections, or auto-fire LLM suggestion requests on every field edit. | Group 07 Finding 2 observed that after Bob declined, the AI box still read `AI suggests Bob Lin …`. Invalidating stale suggestions prevents misleading recommendations without causing unnecessary LLM calls on every keystroke. | Kelly (`kellychen058`), [#41](https://github.com/kellychen058/AI_in_the_loop/pull/41) (merged `25afe1c`; reviewed by `SimonLiu423`, `elvisdragonmao`) |
| **M1 & M2** | Refresh shared calendar previews across tabs with distinct request lifetimes & explicit error/capacity recovery | `M1` (`#35`): refresh `MiniCalendarStrip` previews when shared calendar state changes across tabs and tag each preview request with a distinct request ID so stale out-of-order responses (e.g., `2h → 3h → 2h`) cannot overwrite newer state. `M2` (`#36`): handle HTTP errors and malformed payloads with explicit error UI + Retry recovery, and separate free-slot placement wording from overall deadline capacity so an overloaded assignee is not presented as trouble-free. | Require manual page reloads to see cross-tab bookings, silently stick on stale previews on failure, or display `"fits cleanly"` without clarifying that slot placement does not override a workload deficit. | Group 07 Finding 1 reported seeing `Over capacity` and `fits cleanly` simultaneously on the same screen; M1/M2 keep previews live, resilient to network/payload failures, and consistent with workload limits. | EM (`elvisdragonmao`), [#35](https://github.com/kellychen058/AI_in_the_loop/pull/35) (`a1d5b97`, reviewed by `kellychen058`) & [#36](https://github.com/kellychen058/AI_in_the_loop/pull/36) (`f53ee0b`, reviewed by `SimonLiu423`) |

**Unresolved Group 07 items honestly deferred beyond CP2:** Showing explicit mention of meeting-note-named assignees inside the AI suggestion rationale, clarifying selected vs. selectable state on dependency chips, and requiring an explicit override reason if a PM manually forces assignment to an overloaded member remain open follow-up items (documented in [design-rationale.md](design-rationale.md) and [user-testing/session-2026-11-24-group07.md](user-testing/session-2026-11-24-group07.md)). Automated tests and agent browser checks verify the fixes above, but do not substitute for a fresh post-fix external user test.

### Process & collaboration decisions from Group 23 peer-review lab (and honest session limits)

- **Process decisions triggered:** Group 23's Week 12 findings directly drove our CP2 collaboration and evidence plan: rebalancing substantive code PRs and reviews across all four members ([Issue #27](https://github.com/kellychen058/AI_in_the_loop/issues/27), `#31`–`#43`), recording retrospective Phase 2 architectural decisions and steward handoffs honestly without backdating ([Issue #28](https://github.com/kellychen058/AI_in_the_loop/issues/28), this log), separating code-based prompt-injection filtering from prompt changes and adding recorded live-reply replay evidence ([Issue #29](https://github.com/kellychen058/AI_in_the_loop/issues/29), `#38`), and tightening `.github/pull_request_template.md` and `AI-usage-guildline.md` (`#30`).
- **Honest limits as a UI usability session:** While the preserved worksheet ([Group11_Week12_Lab.md](user-testing/sources/Group11_Week12_Lab.md)) notes that Group 23 operated the prototype live in mock/fallback mode and asked about sign/unlock wording and the weekly calendar entry point, the original external Google Docs artifact, individual participant names, tested commit SHA, and step-by-step task logs/timings were not saved. Consequently, we treat Group 23 primarily as process/collaboration evidence rather than quantitative UI usability validation, and defer unprompted comprehension testing of signing/unlocking and calendar navigation to Phase 3.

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

### Kelly 後續結案（2026-11-29）

上方「進行中」表格保留為審查當時的歷史快照。後續三筆由 Kelly（`kellychen058`）提出 Request changes 的 PR 均已完成作者修正、覆審、正式 approve 並合併至 `main`：

- **E1 [#32](https://github.com/kellychen058/AI_in_the_loop/pull/32)：** EJ 補上改工時後等待／失敗不沿用舊容量資料的修正與元件測試（`c6777a1`），Kelly 覆審通過並 approve，合併於 `5cfbaa1`。
- **M1 [#35](https://github.com/kellychen058/AI_in_the_loop/pull/35)：** EM 修正各請求輪次獨立 ID（`db9b3b1`）並完成 `jsdom` 設定對齊（`3e54550`），Kelly 覆審確認 `2h → 3h → 2h` 案例通過並 approve，合併於 `a1d5b97`。
- **merge plan [#34](https://github.com/kellychen058/AI_in_the_loop/pull/34)：** EJ 依新版 WS1（`sync_failed` 容量）更新檔案清單、合併順序與整合後驗證結果（`75f6f0c`），Kelly 覆審、approve 並合併於 `c102171`。
- **貢獻證據 [#37](https://github.com/kellychen058/AI_in_the_loop/pull/37)：** EM 補修正同名檔案冒充資料夾與 `data/db.json` 檢查（`5dd82e6`），依更新分工由 Simon 覆審並 approve，合併於 `a9ba780`。

## 2026-11-29 — EM code-steward review and handoffs (retrospective record)

**Recorded:** 2026-11-29, after the reviews; not backdated to implementation. **Steward:** EM (`elvisdragonmao`). Codex assisted diff/document inspection, tests and review-text preparation. Existing formal approvals were submitted through EM's account; automated checks below are not represented as EM's manual browser work.

| PR / reviewed revision | What was checked or found | Review / disposition / handoff |
| --- | --- | --- |
| #31 / `554c2bd` | Rejection display must belong to the original assignee. Changing Bob → David → Bob must preserve Bob's decline; David's booking must wait for acceptance. Agent ran 18 tests and a two-page browser flow. | [Substantive approval](https://github.com/kellychen058/AI_in_the_loop/pull/31#pullrequestreview-6102221930), with earlier test comments; Kelly merged #31 to `d5054c0`. Keep this scenario in final validation. |
| #38 / `2118c88` | Distinguished recorded model-reply replay from actual provider HTTP; code filters from prompt changes. Agent reran 47 tests / 12 live-only skips. Found replay does not assert every hour/date/count listed in the result table; precise model version is not independently verified. | [Substantive approval and suggestions](https://github.com/kellychen058/AI_in_the_loop/pull/38#pullrequestreview-6102221706). Simon should add assertions or narrow the claims, and answer model-version limitations. Duplicate approval is one review, not another contribution. |
| #32 / `675956f` | Candidate filtering correctly excludes conflict/rejection-guarded members for valid inputs; six pure-function tests pass. UI may still reuse stale workload while the updated request waits/fails. | [Review](https://github.com/kellychen058/AI_in_the_loop/pull/32#pullrequestreview-6102221895). EJ owns correction; Kelly's Request changes remains unresolved. EM's earlier approval does not override it. |
| #34 / `f68aa6f` | Merge dependencies are reasonable, but plan still names old actor-validation WS1 and an incomplete PR/file list. Pre-session plan must precede integration; results follow later. | [Review](https://github.com/kellychen058/AI_in_the_loop/pull/34#pullrequestreview-6102221765). EJ updates; Kelly re-reviews. |
| #40 / `cc49197` | Request-shape checks reject missing/blank actor input, but service at this SHA has no participant authorization and cannot return the claimed 403. This is the old WS1 scope. | [Review](https://github.com/kellychen058/AI_in_the_loop/pull/40#pullrequestreview-6102221680). EJ must clarify standalone scope or supply the real service/tests; do not treat it as completed new WS1. No permission code was changed by EM. |

**New WS1 cross-review:** EM read Simon's `143821d` workload-route tests: only storage is mocked; real workload computation returns exact 8h committed / 22h free / -2h deficit, cross-checked with direct computation and exclusion boundaries. In a separate checkout with Kelly's `c173fa0`, Simon's tests plus EM's `16a2148` real sync-failure lifecycle tests and existing workload tests passed 29/29. [Handoff discussion](https://github.com/kellychen058/AI_in_the_loop/pull/33). This is agent integration evidence, not a claim that a four-person session happened.

**EM-authored change handoff:** M1 #35 (`db9b3b1`) → Kelly for re-review of distinct request lifetimes; M2 #36 (`08c3e16`) → Simon for recovery/malformed-payload re-review, then rebase/base update after M1 merges. EM does not approve these own PRs. Contribution evidence / ZIP checker #37 → Simon, retaining Kelly's original issues for response. Final session times, human explanations and final merged SHA remain for the actual participants/integration steward to record.

### EM follow-up — reviews closed and integration (2026-11-29)

- D1 #38: `f30b7d0` narrowed replay claims and recorded the missing resolved model ID; EM [approved the correction](https://github.com/kellychen058/AI_in_the_loop/pull/38#pullrequestreview-6102553580). PR #38 is merged. Earlier unresolved suggestions above describe the earlier revision.
- K1 #41: EM checked `725b885`, 146 passed / 12 live-only skipped, typecheck/build PASS, and [approved](https://github.com/kellychen058/AI_in_the_loop/pull/41#pullrequestreview-6102555317). E1 #32 then K1 #41 are now merged; the base dependency was respected.
- Evaluation #42: the author corrected source version, replay limits and Group 23 completion wording at `63288df`; EM [approved the follow-up](https://github.com/kellychen058/AI_in_the_loop/pull/42#pullrequestreview-6102665921). PR #42 is now merged. The review also asked the author to make human-finalization checkboxes consistent with the remaining draft wording; it did not certify human participation.
- M1 #35: Kelly approved `db9b3b1`. Main's jsdom setup was reconciled with no product logic change; after 172 passed / 12 skipped, typecheck/build and Chromium regression PASS, #35 merged to `a1d5b97a150f27321b1fdfb46036f6096f5a86aa`. The browser harness also waits for its asynchronous response observer before counting requests; a harness timing race was fixed without changing product logic.
- M2 #36: Simon approved `08c3e16`; #35 merged first, #36 base became main and the team merged it as `f53ee0b250b04610ae5d2140421f30b341b0c694`. EM independently verified the combined code: 194 passed / 12 skipped, typecheck/build, Chromium cross-tab, A→B→A and seven recovery modes PASS. The checked combined source tree equals main `7103c55` for src/tests/scripts/package configuration.
- New WS1: EJ's `0b72063` unit tests were also read and included in the isolated Kelly/EJ/EM/Simon check. Three test files now pass 38 cases. EM's `16a2148` branch and test explanation are delivered; Kelly still owns the shared integration PR. No common session is inferred from these separate branch checks.

These are dated factual handoffs and agent-executed verification. They do not replace actual four-person session records, human explanations, final group ZIP inspection or E3 submission evidence. The original entries are retained as history.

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
| #33 schedule and WS1 worksheet | Kelly → Simon, EM | The CP2 schedule (removed after completion) and [walking skeleton record](docs/process/cp2/walking-skeleton.md). Linked merged WS1 result PR #43. |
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

## 2026-11-29 — EJ (`ejejej19`) code-steward review summary（2026-11-29 補記 / Retrospective）

**Recorded:** 2026-11-29 (retrospective summary compiling EJ's earlier substantive PR reviews from the dated GitHub API snapshot (removed after CP2; original evidence remains in PR #37) together with 2026-11-29 merge-day stewardship; not backdated). **Steward:** EJ / 陳奕潔 (`ejejej19`), initial code steward (`2026-09-21`) and CP2 merge-day steward (`#34`).

| PR / merge commit | What EJ verified & raised | Disposition |
| --- | --- | --- |
| [#17](https://github.com/kellychen058/AI_in_the_loop/pull/17) (`22d17cc`) | Ran `npm ci`, `npm test` (7/7), `tsc --noEmit`, and `npm run build` locally with zero env vars; exercised `/api/state`, `/api/demo/reset`, and all 4 routes. Raised 3 concrete points: (1) `.github/pull_request_template.md` missed required course fields (later fixed in `#30`), (2) PR description omitted AI tool/model/instruction/human-edit attribution and human `Led by`, (3) requested human explanation of atomic serialized writes in `store.ts` and Carol's ~6h free seed math in `seed.ts`. | [Substantive approval](https://github.com/kellychen058/AI_in_the_loop/pull/17#pullrequestreview-6016779009) |
| [#23](https://github.com/kellychen058/AI_in_the_loop/pull/23) (`0699961`) | Ran 109 tests, typecheck, and build locally; verified clean merge compatibility with `#24`; inspected `/calendar` as Carol (span strips, deadline markers, consolidated shared meetings, attendance coloring). Caught an edge case: confirmed tasks that are rescheduled (`pending_assignee`) vanish from the span strip while their legacy work blocks remain on the calendar, and suggested keeping a dashed span until re-confirmed. | [Substantive approval](https://github.com/kellychen058/AI_in_the_loop/pull/23#pullrequestreview-6021229612); merged by `ejejej19` |
| [#24](https://github.com/kellychen058/AI_in_the_loop/pull/24) (`70e86a2`) | Ran 93 tests, typecheck, and build locally; verified non-PM redirect to `/inbox` and Carol's check-in. Caught 3 concrete issues: (1) deleting a declined previously-confirmed task leaves orphaned `calendarEventIds` work blocks on the calendar, (2) `409 HAS_DEPENDENTS` delete failures need visible UI explanation, (3) `types.ts` + seed changes alter Carol's initial Inbox count right after Reset. | [Substantive approval](https://github.com/kellychen058/AI_in_the_loop/pull/24#pullrequestreview-6021236916); merged by `ejejej19` |
| [#39](https://github.com/kellychen058/AI_in_the_loop/pull/39) (`af6ded9`) & [#34](https://github.com/kellychen058/AI_in_the_loop/pull/34) (`c102171`) | CP2 merge-day stewardship: merged Kelly's design & user-testing evidence package (`#39`, `af6ded9`) and authored/updated the merge dependency plan, conflict resolution log, and post-integration verification record (`#34`, merged `c102171` after Kelly's re-review). | Merged (`af6ded9`, `c102171`) |

**Honest note on non-substantive review:** EJ's approval on [#30](https://github.com/kellychen058/AI_in_the_loop/pull/30#pullrequestreview-6051036383) (PR template & AI guideline update) had an empty review body and is therefore **not** counted toward EJ's substantive review tally; EJ's three substantive approvals (`#17`, `#23`, `#24`) satisfy the CP2 steward review requirement independently.

## 2026-12-16 — Phase 3 decisions (recorded by EJ)

**Recorded:** 2026-12-16. Drafted with Claude from the merged PRs. Codex checked the retry and acceptance rules against the implementation. See [PR #55](https://github.com/kellychen058/AI_in_the_loop/pull/55) for review history.

| Decision | What we chose | Why | Rejected / trade-off |
| --- | --- | --- | --- |
| Anthropic requests ([#47](https://github.com/kellychen058/AI_in_the_loop/pull/47)) | Stop sending `temperature`; live tests fail if the app falls back | `claude-haiku-5-5` returned HTTP 400, and the old tests still passed on the fallback | Replies may vary more between runs |
| Repo cleanup and tooling ([#49](https://github.com/kellychen058/AI_in_the_loop/pull/49)) | pnpm, Prettier, ESLint and a CI check; remove CP2 raw output | Make the app and course evidence easier to find | CI does not run tests; the ZIP checker was removed |
| Overdue tasks ([#50](https://github.com/kellychen058/AI_in_the_loop/pull/50)) | Tasks past their deadline no longer use capacity | They blocked capacity forever; matches our 2026-10-23 definition | Overdue but unfinished work counts as 0h, because we have no "completed" status |
| Slot conflicts ([#51](https://github.com/kellychen058/AI_in_the_loop/pull/51)) | New proposals avoid other open proposals; if slots must be shared, the first signature gets them | Two proposals could be booked into the same slot | Not chosen: moving signed blocks silently, or letting an unsigned proposal block all other work |
| Partial placement ([#51](https://github.com/kellychen058/AI_in_the_loop/pull/51)) | The responder (assignee or assigner, depending on the proposal) can accept a partial booking. The ledger records the shortfall. Zero-fit proposals are rejected. | The final choice stays with a person | Not chosen: refusing every partial fit |
| Calendar retry ([#51](https://github.com/kellychen058/AI_in_the_loop/pull/51), EM) | Discard a retry result if the proposal changed meanwhile | An unsigned version could become `confirmed` | Refresh to check the current status. Retry only if it is still `sync_failed`. |

**Live model check:** With `claude-haiku-5-5`, 13 tests passed on 2026-11-30 (`25cd686`) and 13 passed with 13 skipped on 2026-12-16 (`af95791`). See [prompt results](docs/prompt-suite-results.md) §2(c).

**Still open:** Should an increase in available hours caused by a task becoming overdue allow a previously declined assignment to be proposed again without an override reason? The current guard allows this if available hours exceed the recorded rejection snapshot.

## 2026-12-24（補記 / Retrospective）— Team sign-in and shared planner (#57)

**Recorded:** 2026-12-24, for work merged 2026-12-16 as `823e76b`; not backdated. Claude Opus 5.6 drafted this and the three entries below from GitHub PRs, reviews, commits and repo files.

**What:** Production uses GitHub sign-in for one private team per installation. The admin adds usernames, and access follows the numeric GitHub ID. The server checks identity, task ownership and whose turn it is to sign. PostgreSQL stores the workspace and revocable sessions. Development keeps the local persona demo. See [PR #57](https://github.com/kellychen058/AI_in_the_loop/pull/57) (Simon, `78f3ddc`) and [docs/team.md](docs/team.md).

**Why:** In the demo, anyone could switch personas and sign for a teammate. A hosted team needs each approval tied to the person who made it.

**Trade-offs stated in the PR and docs:**

- Everyone on the team can read all workspace data.
- The workspace is one locked JSONB row. This keeps each update atomic and is intended for a small team.
- Removing a member revokes their sessions but keeps their tasks and history. Pending work can still need their response.
- Live GitHub OAuth and public HTTPS were not verified, and no server was deployed.

**Also closed:** `retry-sync` now returns 403 unless the actor is a task participant (`src/lib/calendar/adapter.ts`). This was the work deferred from `#40`.

**Known gaps at merge:** EM's [review](https://github.com/kellychen058/AI_in_the_loop/pull/57#pullrequestreview-6375281808) found two removed-member cases: rescheduling could submit the removed assignee, and Team Capacity still showed removed members as available. EM [approved](https://github.com/kellychen058/AI_in_the_loop/pull/57#pullrequestreview-6375339005) with both left for follow-up, now `#61` and `#62`.

**AI involvement:** Codex (GPT-6.3 Astra) implemented and tested the app, deployment setup and documentation.

## 2026-12-24（補記 / Retrospective）— Phase 3 changes and recorded feedback

The feedback recorded in this repo is the Week 12 peer review (Group 07 and Group 23, 2026-11-23 and 2026-11-24), which predates CP2 submission. The product fixes it led to are in the 2026-11-29 entries above. One Phase 3 change matches a request that was still open after CP2:

| Recorded feedback | Phase 3 change | Still open |
| --- | --- | --- |
| Live-provider tests were skipped. [Issue #29](https://github.com/kellychen058/AI_in_the_loop/issues/29) asks for a dated run against a real provider. | [#47](https://github.com/kellychen058/AI_in_the_loop/pull/47) fixed the Anthropic request and made live tests fail on fallback. [#48](https://github.com/kellychen058/AI_in_the_loop/pull/48) recorded the 2026-11-30 and 2026-12-16 runs with `claude-haiku-5-5`. Neither PR cites #29; the match is made here. | #29 is still open. Model replies were not saved in the 2026-12-16 run. OpenAI and Gemini were not run live. |

Other Phase 3 fixes had different sources: `#50` and `#51` came from a repo review, `#56` from the poster evaluation, and `#61` and `#62` from EM's review of `#57`.

## 2026-12-24（補記 / Retrospective）— Phase 3 code-steward records

**Recorded:** 2026-12-24, for reviews dated 2026-12-16 to 2026-12-22. AI involvement is listed only where a source states it.

### EM (`elvisdragonmao`)

EM's account approved and merged all eight PRs below. For `#54`, `#55` and `#56`, the reviews say Codex performed the review and checks and submitted the approval on EM's behalf, at EM's explicit request.

| PR | What was raised | Outcome |
| --- | --- | --- |
| [#48](https://github.com/kellychen058/AI_in_the_loop/pull/48) | The live-run command could use the mock provider or a different model ([review](https://github.com/kellychen058/AI_in_the_loop/pull/48#pullrequestreview-6371823624)) | EM pinned the provider and model in `d9af0a7`, then [approved](https://github.com/kellychen058/AI_in_the_loop/pull/48#pullrequestreview-6371846253) |
| [#50](https://github.com/kellychen058/AI_in_the_loop/pull/50) | Checked the deadline boundary and that `sync_failed` tasks stay reserved until their deadline; 41 tests passed | [Approved](https://github.com/kellychen058/AI_in_the_loop/pull/50#pullrequestreview-6371823594), no changes requested |
| [#51](https://github.com/kellychen058/AI_in_the_loop/pull/51) | A calendar retry during a reschedule could mark an unsigned version `confirmed` ([review](https://github.com/kellychen058/AI_in_the_loop/pull/51#pullrequestreview-6371823596)) | EM added the guard and regression tests in `c6a33f6`, then [approved](https://github.com/kellychen058/AI_in_the_loop/pull/51#pullrequestreview-6371863073) |
| [#54](https://github.com/kellychen058/AI_in_the_loop/pull/54) (Codex) | Matched the README's test count to the CI run on `ead3038`; asked to keep counts tied to that commit ([review](https://github.com/kellychen058/AI_in_the_loop/pull/54#pullrequestreview-6374608447)) | [Approved](https://github.com/kellychen058/AI_in_the_loop/pull/54#pullrequestreview-6374644614), no changes requested |
| [#55](https://github.com/kellychen058/AI_in_the_loop/pull/55) (Codex) | The retry and partial-booking rows did not fully match the code ([review](https://github.com/kellychen058/AI_in_the_loop/pull/55#pullrequestreview-6374608464)) | Corrected in `98298b7`, then [approved](https://github.com/kellychen058/AI_in_the_loop/pull/55#pullrequestreview-6374647542) |
| [#56](https://github.com/kellychen058/AI_in_the_loop/pull/56) (Codex) | Checked the 27h and 27.5h boundaries and clipped meetings; 256 tests passed ([review](https://github.com/kellychen058/AI_in_the_loop/pull/56#pullrequestreview-6374608422)) | [Approved](https://github.com/kellychen058/AI_in_the_loop/pull/56#pullrequestreview-6374649631), no code changes requested |
| [#57](https://github.com/kellychen058/AI_in_the_loop/pull/57) | Two removed-member gaps (see the entry above) | [Approved](https://github.com/kellychen058/AI_in_the_loop/pull/57#pullrequestreview-6375339005) with both left for follow-up |
| [#58](https://github.com/kellychen058/AI_in_the_loop/pull/58) | Checked member names, screenshots and the evidence CSV; did not replay the external harness ([review](https://github.com/kellychen058/AI_in_the_loop/pull/58#pullrequestreview-6375249584)) | EM switched to web fonts in `04b3b61`; the [approval](https://github.com/kellychen058/AI_in_the_loop/pull/58#pullrequestreview-6375331803) has no text |

### EJ (`ejejej19`)

EJ's account approved and merged all three. Each review says Claude ran the checks, not EJ by hand.

| PR | What was raised | Outcome |
| --- | --- | --- |
| [#47](https://github.com/kellychen058/AI_in_the_loop/pull/47) | Record the live run; replies may vary without `temperature: 0`; a test comment wrongly said Vitest loads `.env.local` | [Approved](https://github.com/kellychen058/AI_in_the_loop/pull/47#pullrequestreview-6366612131). `#48` recorded the live runs and fixed the comment |
| [#49](https://github.com/kellychen058/AI_in_the_loop/pull/49) | The PR template dropped the AI instruction and check-executor fields; CI ran no tests; the ZIP secret check was removed | [Approved](https://github.com/kellychen058/AI_in_the_loop/pull/49#pullrequestreview-6367492329). `#57` later added `pnpm test` to CI. The template fields and ZIP check are not restored on `main` |
| [#53](https://github.com/kellychen058/AI_in_the_loop/pull/53) | The README predated `#48`, `#50` and `#51` | [Approved](https://github.com/kellychen058/AI_in_the_loop/pull/53#pullrequestreview-6373068132). EJ updated it in `#54` |

### Kelly (`kellychen058`)

[#61](https://github.com/kellychen058/AI_in_the_loop/pull/61), `df45dab`: the [review](https://github.com/kellychen058/AI_in_the_loop/pull/61#pullrequestreview-6456186741) confirms the dropdown, workload preview and request use the same validated assignee. It asks for a test that starts on "Choose a teammate" and selects Bob, the first eligible teammate, because the current test picks David. The review says Kelly personally reviewed the findings, and Codex assisted and ran the checks. The requested test was added in `f09636e`. **State when this was written (2026-12-24):** open, waiting for Kelly's re-review. **Update (2026-12-25):** Kelly [approved](https://github.com/kellychen058/AI_in_the_loop/pull/61#pullrequestreview-6504736557) `f09636e`, noting the new test addresses the review comment, and merged it (`d4c00a3`).

### Simon (`SimonLiu423`)

[#62](https://github.com/kellychen058/AI_in_the_loop/pull/62), `243b2d1`: the [review](https://github.com/kellychen058/AI_in_the_loop/pull/62#pullrequestreview-6458894325) requested changes because Team Capacity counted overlapping meetings twice (4h instead of 2h). It also corrected the PR's description of a skipped test. Claude Opus 5.6 wrote the review and posted it on Simon's behalf; a Claude subagent did the underlying check. Kelly addressed both points (`251c9fd` and the PR description) and [asked for another look](https://github.com/kellychen058/AI_in_the_loop/pull/62#issuecomment-7956589369). The approval on 2026-12-24 was also written by Claude Opus 5.6 and posted on Simon's behalf after agent-run tests. The PR was then merged.

## 2026-12-24 — Post-demo fixes for removed members (#61, #62)

Both follow up EM's review of `#57`. `#62` was merged on 2026-12-24. `#61` was still open when this was written. **Update:** `#61` was merged on 2026-12-25, after the CP3 submission.

| PR | Bug | Fix |
| --- | --- | --- |
| [#61](https://github.com/kellychen058/AI_in_the_loop/pull/61) (EM, `df45dab`, `f09636e`) | After the assignee was removed, Reschedule showed another teammate but submitted the removed member's ID, which the server rejected | An ineligible assignee becomes "Choose a teammate", and Submit Replacement stays disabled until an eligible person is chosen |
| [#62](https://github.com/kellychen058/AI_in_the_loop/pull/62) (Kelly, `243b2d1`, `251c9fd`) | A removed member with no events still appeared as Healthy with 40h free | Removed members appear last as Inactive with no free hours, and stay clickable so past bookings can be inspected. `251c9fd` reuses the overlap merge from `#56`, so overlapping meetings count once |

**Not covered:** no browser walkthrough of GitHub team mode was done for either PR. `/api/workload` still returns removed members; the task UI filters them out and the server rejects assigning to them.

**AI involvement:** Claude wrote the code and tests in both PRs. Opus 5.5 wrote the first commits during the in-person team session; Opus 5.6 co-authored `251c9fd` and `f09636e` after review. The commits are authored as EM and Kelly.
