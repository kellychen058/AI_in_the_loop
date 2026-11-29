# Group 11 Walking skeleton：WS1 活動操作稿（容量漏算修正）

更新：2026-11-29。依 CP2 guidance 第 9–12 頁整理，非老師原版 worksheet。背景、分工及預期結果已填；活動時間、實際成果、個人描述和反思由四人當場填。

**題目已更新：同步失敗的已確認任務，仍應占用工作容量。** 取代前版的 retry 操作人權限驗證。本次不修改登入、操作權限或 actor 驗證；仍沿用 WS1 代號，對應原改善清單的 E2，不重複開另一項 E2。

**已推送的個人工作（2026-11-29 核對）：** Kelly 邏輯 `kelly/ws1-sync-capacity`／`c173fa0`；Simon API 測試 `simon/ws1-workload-route-tests`／`143821d`。兩者共同起點為 main `3011403`。ej 容量單元測試與 EM 流程測試尚未看到遠端提交；此處只記程式交付，不代表四人共同活動、審查或整合已完成。已交付部分不用重寫；實際在活動前或活動中完成，依真實時段填第 7 節。

**上線直接照 [第 5 節](#session) 做。** 查分工看 [第 4 節](#roles)，驗收看 [第 6 節](#checks)，當場記錄看 [第 7 節](#record)。

| 現場角色 | 負責人 | 要做什麼 |
| --- | --- | --- |
| 主持／計時／主要 steward | Simon | 帶大家走步驟，確認非作者說明，主持實質 review |
| 共享畫面／整合 | Kelly | 展示 app，接入各人的 branch，執行整合檢查 |
| 共同紀錄 | EM | 記時間、版本、結果；四人提供自己的句子與反思 |
| 接口與案例核對 | ejejej19 | 確認容量數字、測試資料及預期，協助操作 |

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

| 已知發現 | 依據 | 要改善什麼 |
| --- | --- | --- |
| 容量只計入 confirmed 和 pending_assignee | `src/lib/workload.ts` 的 `COMMITTED_STATUSES` | 納入仍有已承諾工作的 sync_failed |
| 同步失敗可能讓已確認工時從容量中消失 | 先前固定資料盤點已重現 8h 變 0h；活動時重新驗證當次版本 | 同樣的任務、負責人、工時與期限，只改同步結果，不應釋放容量 |
| 重試恢復後要避免重複計算 | calculateMemberWorkload 依 tasks 計工時，而日曆中還有 work_block | 恢復 confirmed 後仍只計一次任務工時 |
| 計算有期限、負責人和排除自身的條件 | workload filter 使用 deadline、member、excludeTaskId | 修正狀態時保留這些既有規則 |

這是活動前的程式檢查與既有測試觀察；當次結果仍填第 7 節。不是「取消同步就取消工作」：人已同意的工作仍須保留容量。

<a id="contract"></a>

## 3 動手前先同意的規則與測試資料

| 情況 | 預期 |
| --- | --- |
| 一筆 8h 任務，狀態 confirmed | 計入 8h existingTaskHours |
| 同一筆任務，其他條件不變，狀態 sync_failed | 仍計入 8h，不變成 0h |
| 合法重試成功，回到 confirmed | 仍計入 8h，不變成 16h |
| 同步再次失敗 | 仍計入 8h，不逐次增加或減少 |
| 查詢帶 excludeTaskId 指向這筆任務 | 排除自身，維持既有行為 |
| 不同負責人、期限在查詢範圍外 | 維持既有排除條件 |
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

| 成員 | 指令 |
| --- | --- |
| Kelly | `git switch -c kelly/ws1-sync-capacity` |
| ejejej19 | `git switch -c ejejej19/ws1-workload-tests` |
| EM | `git switch -c em/ws1-sync-capacity-tests` |
| Simon | `git switch -c simon/ws1-workload-route-tests` |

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

## 6 驗收表：預期先填，實際結果當場記

| 案例 | 操作／資料 | 預期 | 實際結果、執行者、證據 |
| --- | --- | --- | --- |
| A 同步失敗仍占容量 | 固定 30h 成員、8h sync_failed 任務、無會議 | existingTaskHours 8、availableHours 22 |  |
| B 下一個任務仍可能超載 | 沿用 A，檢查新任務 24h | remainingAfterTask -2、status conflict |  |
| C 真實狀態轉移 | 臨時 DB 正常提案、接受，讓本地日曆模擬失敗 | pending 與 sync_failed 均占原任務工時；不能用手改 status 代替這個整合案例 |  |
| D 失敗後恢復 | 關閉故障、用既有合法角色重試，回 confirmed | 工時仍只計 8h；正常排程恢復，沒有多算成 16h |  |
| E 重試仍失敗 | 保持模擬故障再次重試 | 保留 sync_failed，工時不消失也不累加 |  |
| F 排除自己 | 查詢帶該任務 excludeTaskId | 維持原行為，不把自己重複加回去 |  |
| G 邊界維持 | 查不同成員、不同期限；保留其他狀態測試 | 未改動原本的篩選規則 |  |
| H API 回傳一致 | POST /api/workload，fixture 含 A 的任務，固定時間 | HTTP 回傳的 8h／22h 與真實容量函式一致，不 mock 計算結果 |  |
| I 瀏覽器整條流程 | 建立 8h 任務，開頁首 Demo Lab 的 Simulate Calendar Outage，再接受；查另一份任務的容量；關閉故障後合法 Retry | 確認失敗時已承諾工時仍計入；恢復後不重複計入。記實際數字，不硬套固定 fixture 的 22h |  |

單元／整合測試用獨立臨時資料庫與固定時間；瀏覽器使用專用 demo，避免重設別人的資料。本次不驗證真實 LLM 或 Google／Outlook。單元、API、流程與真人操作結果分開記。

整合後完整檢查：

```bash
npm test
npm run typecheck
npm run build
```

| 驗證紀錄 | 當場填 |
| --- | --- |
| 受測 branch／commit |  |
| 指令、pass／fail／skip 與執行者 |  |
| 修正前失敗、修正後通過證據 |  |
| 瀏覽器實際操作與結果 |  |
| 假資料／mock／暫時替代的位置 |  |
| 未測與未完成部分 |  |

<a id="record"></a>

## 7 四人共同填寫區

### 活動基本資料

| 項目 | 當場填 |
| --- | --- |
| 實際日期、起訖時間 |  |
| 各人參與時段 | Kelly：　；ejejej19：　；Simon：　；EM： |
| 同地點／通話方式與共享畫面者 |  |
| 開始時實際 branch／commit |  |
| 本次最後選定的改善（若與草稿不同） |  |
| 現場重現的問題與結果 |  |

### 一句話描述與個人工作

| 成員 | 我用一句話描述產品 | 這場實際修改／測試與 commit | 說明哪段非自己撰寫的程式 | AI 協助及我如何檢查／修改 |
| --- | --- | --- | --- | --- |
| Kelly（kellychen058） |  |  |  |  |
| ejejej19 |  |  |  |  |
| Simon（SimonLiu423） |  |  |  |  |
| EM（elvisdragonmao） |  |  |  |  |

**共同同意的產品描述：**

**實際交接／串接卡在哪裡，誰如何處理：**

### 審查與合併

| 項目 | 當場填 |
| --- | --- |
| 成果 PR 與作者 |  |
| 實際 code steward；誰核對 steward 自己的貢獻 |  |
| 共同看畫面審查的參與者 |  |
| 實質問題／建議與 review 連結 |  |
| 作者如何回答／修改及連結 |  |
| Approval 的人、時間、連結 |  |
| Merge 的人、時間、commit |  |
| 未完成或尚待合併項目 |  |

### 個人反思

| 成員 | 哪件事順利 | 哪裡卡住或不好合作 | 覺得誰較少有機會參與／如何改善 |
| --- | --- | --- | --- |
| Kelly |  |  |  |
| ejejej19 |  |  |  |
| Simon |  |  |  |
| EM |  |  |  |

**四人同意的下一步與負責人：**

## 8 成果 PR 草稿

實作完成後依實際 diff 修改，不直接把預期貼成已完成。

> **預計標題：** fix(workload): keep sync-failed tasks in committed capacity
>
> **問題與預計改動：** 任務已同意但日曆同步失敗時，workload 目前漏算 sync_failed 的工時。這次預計保留這些已承諾工作，避免其他任務以為有額外空間；恢復同步後也只計一次。
>
> **範圍：** 容量計算及回歸測試，不改操作權限、API 輸出格式、任務確認與同步機制。
>
> **實際改動／各人貢獻：** ［完成後填］
>
> **AI 協助與本人處理：** ［各作者填實際情況］
>
> **驗證：** ［commit、執行者、指令結果、案例 A–I 與未測部分］
>
> **活動紀錄：** 本 worksheet 連結與實際日期。

Reviewer 核對 sync_failed 與 confirmed 是否保留相同工時、excludeTaskId 是否仍有效，以及恢復同步是否沒有重複計算。

## 9 完成後交接

- 四人補活動紀錄、成果 merged PR、實質 review、作者回覆和驗證證據。
- 本次 WS1 已承接原改善清單 E2，不再另列 Kelly 額外做一次 E2；權限驗證舊題目另列未認領。
- 每人兩個程式 PR、兩次有實質留言的 approval、steward 紀錄仍另外核對；共同 PR 不自動替四人各算一個個人 PR。
- 決策與 steward 結論交 Kelly。ej 的 merge plan #34 已收到 Request changes，需改成這次 workload／測試檔案及新分支，再交 Kelly 覆審；本文件更新不改他的分支。
- 完成 merge day 後把材料放入 CP2 collaboration/，或在交件 README 指向 repo 文件。

參考：[CP2 時序與分工](CP2_時序與分工.md)。
