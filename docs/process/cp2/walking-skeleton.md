# Group 11 Walking skeleton：WS1 活動操作稿（容量漏算修正）

> CP2 歷史紀錄（2026-11-29）。以下分支順序、指令與結果屬當時版本；目前開發方式請見根目錄 README。一次性輸出已濃縮至 evaluation-report，原檔可由 Git 歷史查閱。

更新：2026-11-29（整合收尾更新）。依 CP2 guidance 第 9–12 頁整理，非老師原版 worksheet。第 1–5 節保留事前契約與執行操作稿；實際執行方式、commit、驗證結果與流程反思已依可核對之 Git／PR 紀錄補記於第 6–7 節。

**題目已更新：同步失敗的已確認任務，仍應占用工作容量。** 取代前版的 retry 操作人權限驗證。本次不修改登入、操作權限或 actor 驗證；仍沿用 WS1 代號，對應原改善清單的 E2，不重複開另一項 E2。

**實際交付與整合結果（2026-11-29 核對）：** 四人已於 2026-11-29 透過獨立分支非同步完成實作並由 Kelly 以 `--no-ff` 整合為單一 PR [#43](https://github.com/kellychen058/AI_in_the_loop/pull/43)（整合 commit `dd4d9d1`，19:43 +0800），經 Simon 審查 approve 並合併至 `main` `643ea68`（19:50 +0800）：Kelly `c173fa0`（`src/lib/workload.ts`）、Simon `143821d`（`tests/workload-route.test.ts`）、EM `16a2148`（`tests/workload-sync-failure.test.ts`）、ejejej19 `0b72063`（`tests/workload.test.ts`）。**說明：本次係 2026-11-29 非同步分支協作與整合，未舉辦四人同室或同步通話共享畫面會議；相關現場欄位均如實標記 N/A，詳見第 6–7 節。**

**查事前分工看 [第 4 節](#roles)，驗收結果看 [第 6 節](#checks)，實際紀錄與反思看 [第 7 節](#record)。**

| 現場角色                 | 負責人   | 要做什麼                                      |
| ------------------------ | -------- | --------------------------------------------- |
| 主持／計時／主要 steward | Simon    | 帶大家走步驟，確認非作者說明，主持實質 review |
| 共享畫面／整合           | Kelly    | 展示 app，接入各人的 branch，執行整合檢查     |
| 共同紀錄                 | EM       | 記時間、版本、結果；四人提供自己的句子與反思  |
| 接口與案例核對           | ejejej19 | 確認容量數字、測試資料及預期，協助操作        |

這些現場角色不取代各人的實作。實作段各自工作，EM 可先簡記後補；共同紀錄由 EM 整併，避免同時修改同一檔。

## 1 先看：新題目和其他工作的關係

- 一般 K2、E1、K1、M1、M2、D1 和報告可以依相依關係先做，不用等 WS1。必要順序仍是 walking skeleton → merge day → 提交。
- E1 #32 的容量資料過期由 ejejej19 修正、Kelly 覆審；那是「畫面沿用舊回應」，本題是「容量計算漏算任務」，兩者不同。
- K1 處理 AI 建議失效；M1／M2 處理日曆預覽。WS1 只改 `src/lib/workload.ts` 及容量相關測試，原則上不與這些元件改動衝突。
- 原先的操作人權限驗證留作未認領的後續工作，不納入這場活動。舊 `ej/ws1-retry-route` 已推 commit `cc49197` 並開 [PR #40](https://github.com/kellychen058/AI_in_the_loop/pull/40)，保留，不刪除，也不搬成新題目成果。ej 本次仍負責容量單元測試；請先核對新版分工，避免繼續依舊題目等待 Kelly 修改 retry service。
- 新題目用下面的新 branch 名稱。不要把舊 `ws1-retry-*` 分支合進新活動成果。
- 可以用 AI 協助一般容量邏輯與測試，須依團隊指南記錄採用範圍、本人如何理解和驗證。金鑰、憑證與權限相關程式仍維持既有真人處理規則。
- 約好的共同活動裡實際完成一個小改善、串接與審查；本文件準備好不代表活動已完成。

## 2 現有流程與問題

系統已有：任務草稿 → 容量檢查 → 指派與對方確認 → 日曆同步 → 歷史紀錄。當對方已接受但日曆同步失敗，任務會處於 `sync_failed`，之後可以重試。

**這次追蹤的四格：任務已確認 → 同步成功／失敗 → 重新計算剩餘容量 → 為下一個任務檢查是否超載。**

| 已知發現                                 | 依據                                                             | 要改善什麼                                                 |
| ---------------------------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------- |
| 容量只計入 confirmed 和 pending_assignee | `src/lib/workload.ts` 的 `COMMITTED_STATUSES`                    | 納入仍有已承諾工作的 sync_failed                           |
| 同步失敗可能讓已確認工時從容量中消失     | 先前固定資料盤點已重現 8h 變 0h；活動時重新驗證當次版本          | 同樣的任務、負責人、工時與期限，只改同步結果，不應釋放容量 |
| 重試恢復後要避免重複計算                 | calculateMemberWorkload 依 tasks 計工時，而日曆中還有 work_block | 恢復 confirmed 後仍只計一次任務工時                        |
| 計算有期限、負責人和排除自身的條件       | workload filter 使用 deadline、member、excludeTaskId             | 修正狀態時保留這些既有規則                                 |

這是活動前的程式檢查與既有測試觀察；當次結果仍填第 7 節。不是「取消同步就取消工作」：人已同意的工作仍須保留容量。

<a id="contract"></a>

## 3 動手前先同意的規則與測試資料

| 情況                                         | 預期                                         |
| -------------------------------------------- | -------------------------------------------- |
| 一筆 8h 任務，狀態 confirmed                 | 計入 8h existingTaskHours                    |
| 同一筆任務，其他條件不變，狀態 sync_failed   | 仍計入 8h，不變成 0h                         |
| 合法重試成功，回到 confirmed                 | 仍計入 8h，不變成 16h                        |
| 同步再次失敗                                 | 仍計入 8h，不逐次增加或減少                  |
| 查詢帶 excludeTaskId 指向這筆任務            | 排除自身，維持既有行為                       |
| 不同負責人、期限在查詢範圍外                 | 維持既有排除條件                             |
| draft／rejected／counter_proposed 等其他狀態 | 本次不重新定義；沿用原行為並記下其他已知限制 |

**固定數字案例：** 明確設定一位週工時 30h、工作日 09:00–18:00 的成員；查詢完整週一 09:00 至週五 18:00，無會議，只有一筆屬於該成員且期限不晚於查詢期限的 8h 任務。existingTaskHours 應為 8、availableHours 應為 22；若新任務需 24h，remainingAfterTask 應為 -2、status 應為 conflict。同步成功／失敗都不應讓 24h 任務變成可承接。

**接口不改：** 沿用 `calculateMemberWorkload`、`checkAllMembersWorkload` 和 `/api/workload` 的現有輸入輸出。不新增 API、不改權限、不改共享 types 或資料格式。

**固定時間：** 單元／整合測試使用本地時間 `new Date(2026, 10, 30, 9)` 至 `new Date(2026, 11, 4, 18)`。能傳 `now` 就明確傳入；route 測試若依賴系統時間，固定並在測試後恢復。瀏覽器示範使用實際尚未到期的工作日，不硬套固定數字。

<a id="roles"></a>

## 4 四人各完成一個可交接部分

四人共同確認接口、整合與審查。測試負責人要實際撰寫案例和斷言，不是只跑既有指令。這是預計分工，實際完成內容填第 7 節。

| 成員 | 工作與預計檔案 | 收到什麼 → 交出什麼 | 完成條件／非作者核對 |
| --- | --- | --- | --- |
| Kelly | 修正 `src/lib/workload.ts` 的計入狀態及相應說明 | 任務、成員、期限 → 正確的已占用與可用工時 | sync_failed 保留工時，其他篩選不變；由 ejejej19 解釋、Simon 審查 |
| ejejej19 | 擴充 `tests/workload.test.ts` 的容量單元測試 | 固定 30h／8h 資料與各種狀態 → 精確數字斷言 | 涵蓋失敗、恢復、excludeTaskId、不同人／期限；由 EM 解釋、Simon 審查 |
| EM | 新增 `tests/workload-sync-failure.test.ts`，串接既有正常接受／同步失敗／重試流程與容量查詢 | 臨時 DB、合法任務操作、日曆故障 → 真實狀態轉移下的容量結果 | 驗證 pending → sync_failed → confirmed 一路保留工時，重試不重複算；由 Kelly 解釋、Simon 審查 |
| Simon | 新增 `tests/workload-route.test.ts`，測 `/api/workload` 回傳容量；主持整合 review | 固定時間／DB fixture、POST body → HTTP 回應的實際容量數字 | 執行真實 workload 計算，不 mock 計算結果；可 mock readDb；由 EM 核對測試 |

EM 的整合測試可使用既有 workflow、LocalCalendarAdapter 與 retry API 的公開函式，傳合法角色，**不修改或重新測試權限規則**。用獨立臨時 DB 開關模擬故障，測完清理。

**各人的工作卡：**

1. Kelly：讀現有 filter → 只修改本題狀態條件／說明 → 向另外三人解釋計算邊界 → 交 commit。
2. ejejej19：建立最小固定資料 → 先寫期望 8h 的失敗案例 → 補排除條件與恢復案例 → 保存修正前／後結果。
3. EM：用既有建立、提案、接受流程產生 sync_failed → 在每個狀態計算容量 → 關閉故障後合法重試 → 驗證容量和事件結果。
4. Simon：對現有 route 發測試 Request → 使用 fixture 的 readDb 與真實 workload 函式 → 斷言 status、existingTaskHours、availableHours、excludeTaskId 行為 → 交 EM 核對。

四人各改上表自己的檔案；要修改別人的檔案時先交接，不自行同時編輯。成果建議 Kelly 開一個共同 PR，保留各人的實際 commit；Simon 審他人改動，EM 核對 Simon 的測試。

<a id="session"></a>

## 5 上線照這個順序操作（約 75 分鐘，必要時延長）

### 步驟 0｜事前裝好環境，上線核對版本

可用乾淨 checkout，或在 repo 外新建專用 clone。下列指令只在沒有 `ws1-capacity-session` 同名資料夾時使用；已有資料夾就換名稱，不覆蓋。

```bash
git clone https://github.com/kellychen058/AI_in_the_loop.git ws1-capacity-session
cd ws1-capacity-session
git switch main
git pull --ff-only
npm ci
git rev-parse HEAD
```

上線後 Kelly 分享選定的 main 完整 SHA，其他三人比對。不同時先 fetch，在乾淨專用 clone 使用 `git switch --detach` 加上共同 SHA 切到同一版本，再開分支。不要從舊 retry 分支或 E1 分支開始。

EM 記開始時間、四人參與、共享畫面者及基準 SHA。這次不需要模型金鑰或外部日曆帳號。

### 步驟 1｜0–10 分鐘：一句話與共同流程

Simon 請四人各自寫一句「產品替誰解決什麼問題」，Kelly → ejejej19 → EM → Simon 依序讀，再同意共同版本。EM 填第 7 節。接著讀出本次四格流程：已確認任務 → 同步結果 → 容量計算 → 下一個任務檢查。

**完成條件：** 四個人的句子、共同描述、選定流程都有記錄，不預填個人感想。

### 步驟 2｜10–20 分鐘：一起重現，先定義接口

1. Kelly 在專用 clone 執行 `npm run dev`，開啟終端顯示的本地網址並共享畫面，帶大家看現有任務確認、日曆與容量入口。其餘人看同一畫面；不假設每人各自的 localhost 會共用資料庫。
2. ejejej19 用第 3 節固定案例，先寫出 sync_failed 仍應占 8h 的測試，跑在修正前版本；預期目前會失敗，記實際數字。若已通過，確認是否別人已修好，避免重做。
3. 四人確認規則：本次只修 sync_failed 的容量漏算，不改權限、不改其他協商狀態、不重算日曆排程。
4. Kelly 說明既有函式輸入輸出；EM 和 Simon 確認 fixture、時間、失敗模式與各自斷言。

**非原作者解釋安排：** ejejej19 說明 Kelly 的 filter；EM 說明 ejejej19 的單元測試；Kelly 說明 EM 的流程測試；EM 說明 Simon 的 route 測試。若說明者實際是該段作者，現場交換，不只是讀函式名稱。

### 步驟 3｜20–40 分鐘：各自實作一段

每人只執行自己的開分支指令：

| 成員     | 指令                                           |
| -------- | ---------------------------------------------- |
| Kelly    | `git switch -c kelly/ws1-sync-capacity`        |
| ejejej19 | `git switch -c ejejej19/ws1-workload-tests`    |
| EM       | `git switch -c em/ws1-sync-capacity-tests`     |
| Simon    | `git switch -c simon/ws1-workload-route-tests` |

分支若已存在，先確認是不是自己的本次工作，不刪除重建。照第 4 節各自實作；AI 可協助容量邏輯與測試，每人須理解採用的內容，記錄工具、修改與檢查。卡住約 5 分鐘就說明輸入／輸出問題，當場討論；假資料或暫時替代實作要記清楚。

每人完成後檢查 diff，只 stage 自己的檔案，以自己的帳號 commit、push 分支，貼 branch、commit 和測試結果。測試在修正尚未接入時可能失敗，記原因；不要提前填最終通過。

### 步驟 4｜40–50 分鐘：共享畫面串接

Kelly 的邏輯改動先 commit，確認工作目錄無未保存修改。在 `kelly/ws1-sync-capacity` 上，一條一條執行下列命令；來源分支須先由本人推送。

```bash
git fetch origin
git merge --no-ff --no-edit origin/ejejej19/ws1-workload-tests
git merge --no-ff --no-edit origin/em/ws1-sync-capacity-tests
git merge --no-ff --no-edit origin/simon/ws1-workload-route-tests
```

每次接入前，由上一步約定的非作者解釋 diff。遇到衝突就停，由涉及的作者一起處理並說明原因，不直接整檔覆蓋。

接完先跑：

```bash
npx vitest run tests/workload.test.ts tests/workload-sync-failure.test.ts tests/workload-route.test.ts
npm run typecheck
```

再跑全部 `npm test`。先停止同一份 checkout 的 dev server，再跑 `npm run build`，避免同時寫入 `.next`；build 通過後執行 `npm run start`，操作這份整合後的版本。依第 6 節做瀏覽器流程：失敗前、失敗後、恢復後查另一份任務的容量，記實際結果。時間不夠就延長或記未完成，不跳過失敗。

### 步驟 5｜50–65 分鐘：一起開成果 PR、審查、合併

1. Kelly push 整合分支，開 **base main、compare kelly/ws1-sync-capacity** 的一個 PR，依第 8 節填實際改動和證據。
2. Simon 看 workload 邏輯、ejejej19 與 EM 的測試，留下具體問題、疑慮或建議。EM 核對 Simon 的測試，確認沒有只 mock 掉真正要驗證的計算。
3. 實際作者回答／修改；新增 commit 後重跑受影響檢查，reviewer 再核對。確認後 Simon approve，Kelly 可 merge。
4. 有未解問題就保留 PR 並寫清楚，不把它填成完成。若 main 更新或發生衝突，處理後重新驗證。

EM 填 PR、review、作者回覆、approval 和 merge 連結／時間。作者請求 review 的留言不算 reviewer 的審查。

### 步驟 6｜65–75 分鐘：反思與紀錄

四人依序說順利、卡住、誰較少有機會參與及改善方法。EM 記第 7 節；四人核對自己的實際 commit、非作者說明與 AI 協助內容。EM 把紀錄交 Kelly 存回 worksheet；若其他人已更新文件，先整併，不覆蓋。

Simon 確認剩餘事項與負責人，再回到 CP2 清單安排 merge day。活動時間、成果與未完成點都依實際情況填，不用把每格補成成功。

<a id="checks"></a>

## 6 驗收表：預期與實際驗證結果

| 案例 | 操作／資料 | 預期 | 實際結果、執行者、證據 |
| --- | --- | --- | --- |
| A 同步失敗仍占容量 | 固定 30h 成員、8h sync_failed 任務、無會議 | existingTaskHours 8、availableHours 22 | **PASS**（代理執行單元／整合／API 測試）：`tests/workload.test.ts`（`0b72063`）、`tests/workload-sync-failure.test.ts`（`16a2148`）、`tests/workload-route.test.ts`（`143821d`）均驗證 `existingTaskHours: 8`、`availableHours: 22` |
| B 下一個任務仍可能超載 | 沿用 A，檢查新任務 24h | remainingAfterTask -2、status conflict | **PASS**（代理執行測試）：上述三檔測試均驗證 `remainingAfterTask: -2`、`status: 'conflict'`；修正前 `d5054c0` 錯誤回傳 `6 / 'ok'`（見 [WS1 測試摘要](../../../evaluation-report.md#technical-checks)） |
| C 真實狀態轉移 | 臨時 DB 正常提案、接受，讓本地日曆模擬失敗 | pending 與 sync_failed 均占原任務工時；不能用手改 status 代替這個整合案例 | **PASS**（代理執行測試）：`tests/workload-sync-failure.test.ts`（`16a2148`）以臨時 DB 跑 `createDraftTask → proposeTask → respondToProposal`（開 `simulateCalendarFailure`），驗證 `pending_assignee` 與 `sync_failed` 均計 8h、0 筆日曆事件 |
| D 失敗後恢復 | 關閉故障、用既有合法角色重試，回 confirmed | 工時仍只計 8h；正常排程恢復，沒有多算成 16h | **PASS**（代理執行測試）：`tests/workload-sync-failure.test.ts`（`16a2148`）重試恢復 `confirmed` 後寫入 2 筆 work_block（共 8h），容量仍計 8h，且再次重試回 409 不重複寫入；`tests/workload.test.ts`（`0b72063`）另驗帶 `work_block` 不重複計工時 |
| E 重試仍失敗 | 保持模擬故障再次重試 | 保留 sync_failed，工時不消失也不累加 | **PASS**（代理執行測試）：`tests/workload-sync-failure.test.ts`（`16a2148`）故障下重試回 `ok: false`、仍維持 8h／0 事件；`tests/workload.test.ts`（`0b72063`）覆蓋多次失敗不掉工時也不累加 |
| F 排除自己 | 查詢帶該任務 excludeTaskId | 維持原行為，不把自己重複加回去 | **PASS**（代理執行測試）：三份測試檔均驗證傳入 `excludeTaskId` 時回傳 `existingTaskHours: 0`、`availableHours: 30`、`status: 'ok'` |
| G 邊界維持 | 查不同成員、不同期限；保留其他狀態測試 | 未改動原本的篩選規則 | **PASS**（代理執行測試）：`tests/workload.test.ts`、`tests/workload-sync-failure.test.ts`、`tests/workload-route.test.ts` 覆蓋其他成員（`david`）、超出查詢期限與 `draft`／`rejected`／`counter_proposed` 非承諾狀態均不誤計 |
| H API 回傳一致 | POST /api/workload，fixture 含 A 的任務，固定時間 | HTTP 回傳的 8h／22h 與真實容量函式一致，不 mock 計算結果 | **PASS**（代理執行測試）：`tests/workload-route.test.ts`（`143821d`，5/5 tests）僅 mock `readDb` 並固定時間至 `2026-11-30 09:00`，驗證 HTTP 200 回傳與直接呼叫 `calculateMemberWorkload` 完全相等 |
| I 瀏覽器整條流程 | 建立 8h 任務，開頁首 Demo Lab 的 Simulate Calendar Outage，再接受；查另一份任務的容量；關閉故障後合法 Retry | 確認失敗時已承諾工時仍計入；恢復後不重複計入。記實際數字，不硬套固定 fixture 的 22h | **N/A（未單獨執行瀏覽器重測）** — 本次 WS1 以非同步分支串接完成，未另開瀏覽器執行此 UI 步驟；`#43` 僅修改 `src/lib/workload.ts` 與測試，未改前端元件（跨分頁與七種日曆預覽恢復另由 EM 於 `7103c55` 代理驗證，見 `DECISIONS.md`） |

單元／整合測試用獨立臨時資料庫與固定時間；本次不驗證真實 LLM 或 Google／Outlook。單元、API、流程與真人操作結果分開記。

整合後完整檢查：

```bash
npm test
npm run typecheck
npm run build
```

| 驗證紀錄 | 實際紀錄（2026-11-29） |
| --- | --- |
| 受測 branch／commit | 整合分支 `kelly/ws1-sync-capacity`（`dd4d9d1`）→ PR [#43](https://github.com/kellychen058/AI_in_the_loop/pull/43) 合併至 `main` `643ea68`（19:50 +0800）；整合後整體 `main` 於 `e4f0fe2`／`c102171` 維持相同程式碼樹 |
| 指令、pass／fail／skip 與執行者 | 代理執行：`npx vitest run tests/workload.test.ts tests/workload-sync-failure.test.ts tests/workload-route.test.ts` → **3 files / 38 passed**（30 + 3 + 5）；`npm test` → **18/18 test files passed（211 passed / 12 skipped opt-in live LLM / 0 failed）**；`npm run typecheck`（`tsc --noEmit`）→ **PASS**；`npm run build`（`next build`，7/7 static pages）→ **PASS** |
| 修正前失敗、修正後通過證據 | 修正前（`main` `d5054c0`）：`tests/workload-sync-failure.test.ts` **3/3 failed**（[WS1 測試摘要](../../../evaluation-report.md#technical-checks)，8h `sync_failed` 任務被算成 `existingTaskHours: 0, availableHours: 30, remainingAfterTask: 6, status: 'ok'`）。合入 Kelly `c173fa0` 後三檔初測 **29/29 passed**（[WS1 測試摘要](../../../evaluation-report.md#technical-checks)）；合入 EJ `0b72063` 後 **38/38 passed** |
| 瀏覽器實際操作與結果 | N/A（未單獨執行 WS1 瀏覽器案例 I；未更動 UI 元件，既有雙分頁與預覽恢復代理驗證記於 `DECISIONS.md`） |
| 假資料／mock／暫時替代的位置 | `tests/workload-route.test.ts` 僅 mock `@/lib/store` 的 `readDb` 並用 `vi.useFakeTimers()` 固定系統時間，核心計算執行真實 `calculateMemberWorkload`；`tests/workload-sync-failure.test.ts` 用獨立臨時 DB 與 `simulateCalendarFailure` 開關並在 `afterEach` 清除 |
| 未測與未完成部分 | 未舉辦四人現場同步會議／共享畫面；未另執行案例 I 瀏覽器手動操作；12 項 `RUN_LIVE_LLM_TESTS=1` 因無 API key 維持 skipped；舊題目 retry 操作人權限驗證（PR #40）未合併關閉，留待 Phase 3 |

<a id="record"></a>

## 7 實際執行紀錄與流程反思

> **誠實揭露（2026-11-29）：** 原始 Wave 0 walking skeleton（PR [#17](https://github.com/kellychen058/AI_in_the_loop/pull/17)，2026-11-23）係由 Simon 單獨撰寫與合併（ejejej19 審查並本地執行路由）。為於 CP2 補齊跨四人協作切片，團隊於 2026-11-29 改採「共同契約＋四人各自獨立分支＋`--no-ff` 保留全部 commit 整合為 PR [#43](https://github.com/kellychen058/AI_in_the_loop/pull/43)」的**非同步方式**完成 WS1，**並未實際舉辦四人同室或同步通話共享畫面會議**。下表僅記錄可核對之 Git／PR／審查事實，未舉行的現場活動欄位明確標為 `N/A（未舉辦現場同步會議）`。

### 活動基本資料

| 項目 | 實際紀錄 |
| --- | --- |
| 實際日期、起訖時間 | 2026-11-29 16:00–19:50 Asia/Taipei（非同步分支開發與整合，未舉辦同步會議；commit 時間：`c173fa0` 16:00 → `143821d` 16:35 → `16a2148` 17:38 → `0b72063` 18:17 → `--no-ff` 整合 `dd4d9d1` 19:43 → PR #43 合併 `643ea68` 19:50） |
| 各人參與時段 | N/A（未舉辦現場同步時段；四人於 2026-11-29 各自非同步推送分支並整合） |
| 同地點／通話方式與共享畫面者 | N/A（未舉辦同室或同步通話共享畫面；透過 GitHub PR 與共享文字溝通協調） |
| 開始時實際 branch／commit | 共同起點 `main` `3011403`（Kelly `c173fa0`、Simon `143821d`）；Kelly 於整合時先自 `origin/main`（`a9ba780`）merge（`23a4ac5`），再依序 `--no-ff` 併入 `0b72063`、`16a2148`、`143821d` 至 `dd4d9d1` |
| 本次最後選定的改善（若與草稿不同） | 與新版草稿一致：修正 `src/lib/workload.ts` 的 `COMMITTED_STATUSES` 納入 `sync_failed` 並補齊單元／真實流程／API 測試（舊權限題目 PR #40 未合併關閉） |
| 現場重現的問題與結果 | 無現場同步重現；於修正前 `main` `d5054c0` 以 `tests/workload-sync-failure.test.ts` 重現 3/3 失敗（8h 變 0h，見 [WS1 測試摘要](../../../evaluation-report.md#technical-checks)），合入 `c173fa0` 後轉綠（38/38 passed） |

### 個人實際交付與跨成員核對

| 成員 | 現場一句話描述產品 | 這場實際修改／測試與 commit | 實際跨成員核對／審查紀錄 | AI 協助與驗證方式 |
| --- | --- | --- | --- | --- |
| Kelly（kellychen058） | N/A（未舉辦現場同步活動） | `kelly/ws1-sync-capacity`：`c173fa0`（`src/lib/workload.ts` 加入 `sync_failed`）；並以 `--no-ff` 執行 `23a4ac5` → `ce00d5b` → `aad9efe` → `dd4d9d1` 整合四人分支並開 PR [#43](https://github.com/kellychen058/AI_in_the_loop/pull/43) | 核對整合後四檔 diff 無衝突、確認保留四人 commit 歷史 | Codex／代理協助程式碼編輯、整合指令與測試驗證 |
| ejejej19 | N/A（未舉辦現場同步活動） | `ejejej19/ws1-workload-tests`：`0b72063`（`tests/workload.test.ts` 新增 9 項 WS1 單元測試，+350/-3 行，涵蓋 baseline、`sync_failed`、`work_block` 恢復、重複失敗、`excludeTaskId`、邊界與非承諾狀態） | 依共同 30h／8h／24h 契約撰寫單元斷言，核對 Kelly `COMMITTED_STATUSES` 邊界 | 代理協助撰寫與執行 Vitest 單元測試 |
| Simon（SimonLiu423） | N/A（未舉辦現場同步活動） | `simon/ws1-workload-route-tests`：`143821d`（`tests/workload-route.test.ts` 新增 5 項 `POST /api/workload` 測試，+256 行） | 擔任 PR [#43](https://github.com/kellychen058/AI_in_the_loop/pull/43) 主要 reviewer／steward，審查 `dd4d9d1` 全部四份改動並 approve 合併（`643ea68`，詳見 `DECISIONS.md`） | 代理協助撰寫 route 測試與執行整合 suite（211 passed / 12 skipped、typecheck、build） |
| EM（elvisdragonmao） | N/A（未舉辦現場同步活動） | `em/ws1-sync-capacity-tests`：`16a2148`（`tests/workload-sync-failure.test.ts` 新增 3 項臨時 DB 真實接受／失敗／重試整合測試，+97 行） | 於獨立 checkout 交叉閱讀並驗證 Simon `143821d`（確認只 mock `readDb` 而跑真實計算）與 EJ `0b72063`（38/38 passed），並保存 [WS1 測試摘要](../../../evaluation-report.md#technical-checks)／[WS1 測試摘要](../../../evaluation-report.md#technical-checks)（詳見 `DECISIONS.md`） | Codex 協助撰寫臨時 DB 測試與獨立 checkout 交叉驗證 |

**共同同意的產品描述：** 未舉辦現場同步一句話練習；團隊沿用 [DECISIONS.md](../../../DECISIONS.md) 2026-10-23 定義之產品核心範圍（會議紀錄 → 可編輯任務草稿 → 容量檢查與指派 → 雙方確認 → 行事曆同步與決策紀錄）。

**實際交接／串接卡在哪裡，誰如何處理：** 早期舊題目分支 `ej/ws1-retry-route`（PR [#40](https://github.com/kellychen058/AI_in_the_loop/pull/40)，`cc49197`）針對已取代的 retry 操作人權限驗證且缺少 service 層檢查，EM 審查指出問題後，團隊決議將 `#40` 未合併關閉而不混入 WS1。改採新版 `sync_failed` 容量契約後，四人各自只編輯互不重疊的四個檔案（`src/lib/workload.ts`、`tests/workload.test.ts`、`tests/workload-sync-failure.test.ts`、`tests/workload-route.test.ts`），Kelly 執行四次 `--no-ff` 合併（`dd4d9d1`）全程零衝突。

### 審查與合併

| 項目 | 實際紀錄 |
| --- | --- |
| 成果 PR 與作者 | [PR #43](https://github.com/kellychen058/AI_in_the_loop/pull/43) `fix(workload): keep sync-failed tasks in committed capacity`；由 Kelly（`kellychen058`）自整合分支 `kelly/ws1-sync-capacity`（`dd4d9d1`）開啟，包含四人獨立 commit |
| 實際 code steward；誰核對 steward 自己的貢獻 | Simon（`SimonLiu423`）擔任 PR #43 審查與合併 steward；EM（`elvisdragonmao`）另於獨立 checkout 交叉閱讀並驗證 Simon 的 `143821d` 與 EJ 的 `0b72063`（記於 `DECISIONS.md`） |
| 共同看畫面審查的參與者 | N/A（未舉辦同步共享畫面審查；採非同步 GitHub PR 審查與獨立 checkout 驗證） |
| 實質問題／建議與 review 連結 | 事前於 [#33](https://github.com/kellychen058/AI_in_the_loop/pull/33) 確認共同契約、於 [#40](https://github.com/kellychen058/AI_in_the_loop/pull/40) 排除舊範圍；[#43](https://github.com/kellychen058/AI_in_the_loop/pull/43) 審查核對 `dd4d9d1` 四人 commit、`sync_failed`／`excludeTaskId`／恢復不重算與全套測試（見 `DECISIONS.md` Simon steward 紀錄） |
| 作者如何回答／修改及連結 | Kelly 以 `--no-ff` 保留四人 commit 並整合最新 `main`（`23a4ac5` → `dd4d9d1`），確認 211 passed / 12 skipped、typecheck 與 build 通過 |
| Approval 的人、時間、連結 | Simon（`SimonLiu423`），2026-11-29 19:50 +0800，[PR #43](https://github.com/kellychen058/AI_in_the_loop/pull/43) |
| Merge 的人、時間、commit | Simon（`SimonLiu423`），2026-11-29 19:50:42 +0800，merge commit `643ea68`（`643ea685c51b764a437c03c76f5d55496083dfff`） |
| 未完成或尚待合併項目 | WS1 程式與測試已全數合併；未完成項目僅為未舉辦現場同步會議與未單獨執行瀏覽器案例 I；舊 retry 權限驗證（#40）列為 Phase 3 待辦 |

### 流程反思（Process Reflection）

> 因未舉辦四人現場同步反思會議，下方個人現場填寫格如實標記 N/A，不補造口頭發言；改於緊接其後記錄可追溯之團隊流程反思。

| 成員     | 哪件事順利                                    | 哪裡卡住或不好合作 | 覺得誰較少有機會參與／如何改善 |
| -------- | --------------------------------------------- | ------------------ | ------------------------------ |
| Kelly    | N/A（未舉辦現場同步反思，見下方團隊流程反思） | N/A                | N/A                            |
| ejejej19 | N/A（未舉辦現場同步反思，見下方團隊流程反思） | N/A                | N/A                            |
| Simon    | N/A（未舉辦現場同步反思，見下方團隊流程反思） | N/A                | N/A                            |
| EM       | N/A（未舉辦現場同步反思，見下方團隊流程反思） | N/A                | N/A                            |

**團隊流程反思（對照 `#17` 與 `#43`）：**

- **做得好的地方：**
  1. **共同契約先於實作：** 先約定固定數值案例（30h／8h／24h）與本地時間視窗，讓 EM 得以在修正前 `d5054c0` 明確重現 3/3 紅燈失敗（`sync_failed` 漏算 8h），並在合入 Kelly 的 `c173fa0` 後轉為 38/38 綠燈通過。
  2. **`--no-ff` 保留四人歷史且零衝突：** 將邏輯、單元測試、臨時 DB 流程測試與 API route 測試分配到四個獨立檔案，透過 `--no-ff` 合併保留全部四位成員的原始 commit（`c173fa0`、`0b72063`、`16a2148`、`143821d`）於單一共同 PR `#43`。
  3. **維持範圍紀律：** 發現舊題目 `#40` 缺少對應 service 權限檢查後直接未合併關閉，避免將半成品混入最終提交。
- **Phase 3 應改進之處：**
  1. **提早安排四人同步會議：** 原始 `#17` 過度集中單一作者，而 `#43` 則是在截止日當天以非同步方式完成；Phase 3 應在 peer-review lab 前即預留至少一場 60–75 分鐘同步共同時段，實際共享畫面完成串接、非作者口頭解說與現場反思。
  2. **補齊端對端瀏覽器實測：** 針對整合後切片（如案例 I 的故障模擬與恢復），應留出時間由真人操作瀏覽器驗證完整畫面回饋，而不僅止於自動化 API／DB 測試。

**Phase 3 下一步與負責人：** 整體團隊於 Phase 3 啟動前排定同步共同時段；retry 操作人權限驗證（原 `#40` 延後項目）列為待認領安全改進項，須由人類審查權限規則並補齊負向測試後再合併。

## 8 成果 PR 實際紀錄（原草稿已由 PR #43 實現）

本節原為事前 PR 草稿；實際成果已於 2026-11-29 合併為 [PR #43](https://github.com/kellychen058/AI_in_the_loop/pull/43)（merge commit `643ea68`，整合自 `dd4d9d1`）：

- **實際標題：** `fix(workload): keep sync-failed tasks in committed capacity`
- **實際改動／各人 commit（`--no-ff` 保留）：** Kelly `c173fa0`（`src/lib/workload.ts`）、ejejej19 `0b72063`（`tests/workload.test.ts`）、EM `16a2148`（`tests/workload-sync-failure.test.ts`）、Simon `143821d`（`tests/workload-route.test.ts`）。
- **實際驗證：** 修正前 `ws1-before.log` 3/3 failed → 整合後 3 檔 38/38 passed；全套 `npm test` 18/18 files（211 passed / 12 skipped）、`npm run typecheck` PASS、`npm run build` PASS；案例 I 瀏覽器手動操作未單獨執行。

## 9 完成後交接（2026-11-29 收尾狀態）

- PR [#43](https://github.com/kellychen058/AI_in_the_loop/pull/43)（WS1 成果，`643ea68`）、[#33](https://github.com/kellychen058/AI_in_the_loop/pull/33)（本操作稿與時序，`e4f0fe2`）與 [#34](https://github.com/kellychen058/AI_in_the_loop/pull/34)（merge day 紀錄，`c102171`）均已合併至 `main`。
- 本次 WS1 已承接原改善清單 E2；舊權限驗證題目 [#40](https://github.com/kellychen058/AI_in_the_loop/pull/40) 已未合併關閉並留作 Phase 3 未認領後續工作。
- 四人個人程式 PR、實質 approval 與 steward 紀錄已彙整於 [DECISIONS.md](../../../DECISIONS.md) 與 [貢獻紀錄](../contributions.md)；共同 PR `#43` 不重複拆計為四人各自獨立 PR。
- 交件時將本文件與相關紀錄納入 `Group11_CP2.zip`（由 `scripts/check-cp2-zip.py` 執行結構檢查）。

參考：[DECISIONS.md](../../../DECISIONS.md)。
