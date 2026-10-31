# Group 11 Walking skeleton：WS1 活動步驟與填寫稿

更新：2026-11-29。依 CP2 guidance 第 9–12 頁整理，非老師原版 worksheet。背景、分工、接口與驗收方法已填；實際時間、執行結果、個人描述與反思留給四人活動時填。

**本次題目 WS1：重試行事曆同步時，檢查操作人是否為這個任務的參與者。** 這是獨立的小改善，不再綁 E1；本文件發布代表準備完成，活動與實作尚待進行。

**上線後直接從 [第 5 節：逐步操作](#session) 開始。** [第 3 節](#contract) 是共同約定，[第 4 節](#roles) 是各人的工作卡，[第 6 節](#checks) 是驗收表，[第 7 節](#record) 是當場紀錄。先不用把整份讀完。

| 現場角色 | 預設由誰做 | 要負責什麼 |
| --- | --- | --- |
| 流程主持／計時／主要 steward | Simon | 帶大家走第 5 節，確認每段有人說明，主持實質 review |
| 共享畫面／整合操作 | Kelly | 示範 app、接入各人的 branch、執行整合檢查；別人解釋時可切換共享畫面 |
| 共同紀錄 | EM | 開一份共享筆記或 worksheet，記時間、版本與實際結果；每人提供自己的句子和反思 |
| 接口核對／協助示範 | ejejej19 | 確認 API 與 service 接口一致，核對預期 HTTP 狀態，協助操作流程 |

現場角色不取代四人的實作工作。實作段各自寫自己那一份；EM 可先簡記，討論段再補齊。只有紀錄者整併共同表格，避免四人同時改同一檔造成衝突。

## 1 先看：什麼可以先做，什麼一起做

- **K2、E1、K1、M1、M2、D1 和報告都可以依各自相依順序先做，不用等 walking skeleton。** 一般 PR 完成必要審查後可先合併。
- E1 已開 [PR #32](https://github.com/kellychen058/AI_in_the_loop/pull/32)，由 Kelly 審查；K2 [PR #31](https://github.com/kellychen058/AI_in_the_loop/pull/31) 由 EM 審查。WS1 不改這兩筆的分工。
- 約四人共同時段完成 WS1：看既有流程、確認規則、各自實作、共同串接、現場審查與反思。不要事先由一人把 WS1 全做完，再把當天讀程式寫成共同開發。
- **必要順序是 walking skeleton → merge day → 提交。** 不是所有第一輪、第二輪都必須排在 walking skeleton 後。
- WS1 主改 API 與 calendar service，和 E1／K1 的 `TaskContract.tsx`、M1／M2 的 `MiniCalendarStrip.tsx` 分開。四人共同成果開一個 WS1 PR，不為人數拆成四個 PR。
- E1 #32 現已收到容量資料過期的修改要求，由 ejejej19 修正、Kelly 覆審；不是 WS1 工作，也不再交 Kelly 重複實作。K1 的 AI 建議失效仍是另一項工作。

## 2 系統現有成果與這次發現

### 系統已有什麼

程式已有會議文字產生任務、工時／期限編輯、容量檢查、送出提案、接受／拒絕／協商、確認後的本地行事曆排程及歷史紀錄。同步失敗時，任務變成 `sync_failed`，畫面有 Retry 操作。

先共同追蹤既有流程：**任務輸入 → 容量與提案 → 對方確認 → 行事曆同步 → 歷史紀錄**。

這次修正的最短路徑：**Retry 請求 → 檢查操作人與任務 → 同步已確認時段 → 回傳結果與記錄**。

### 已知發現

| 發現 | 依據 | WS1 要做什麼 |
| --- | --- | --- |
| Retry API 沒有要求有效操作人 | `src/app/api/tasks/[id]/retry-sync/route.ts` 將無效／缺少的 actor 轉成 undefined，再呼叫 service | 缺少、空白或錯誤型別的 actorId 回傳清楚的輸入錯誤 |
| Service 會接受不存在或無關的 actorId | `src/lib/calendar/adapter.ts` 的 `retryTaskSync` 沒檢查會員／參與者；缺 actor 時以負責人代填 | 在呼叫 calendar adapter 或改資料之前，確認 actor 存在且屬於這個任務 |
| 既有正常測試依賴缺 actor 的自動代填 | `tests/calendar.test.ts` 目前部分 retry 呼叫未傳 actorId | 正常案例改成明確傳合法操作人；另加缺 actor 被拒絕的案例 |
| 前端已傳操作人 | `TaskContract.tsx` 的 retry 呼叫帶 `actorId: currentUserId` | 原則上不需改前端；確認既有合法操作仍可用 |

事前程式盤點已用臨時資料庫重現：`actorId: 'not-a-member'` 的 retry 可回傳成功。這是舊行為的自動化觀察，不是本次活動或修正已完成。活動開始時在所選 commit 再重現一次並填結果。

本次修的是 demo 操作人驗證，**不是新增登入或驗證真人身分**：目前 actorId 仍由請求提供。不要把這個修正描述成完整認證系統。

**本組 AI 使用邊界：** `AI-usage-guildline.md` 第 1 節寫 permission-related code/settings 由真人處理、不由 AI 存取或修改。WS1 涉及這個範圍，因此功能實作與權限測試由各成員本人完成；本文件提供活動安排，不能當作已滿足真人實作與審查。

<a id="contract"></a>

## 3 開始前先約定規則與接口

以下是本次預定規則，四人先核對後實作：

| 情況 | 預期處理 |
| --- | --- |
| Body 不是有效 JSON／物件，或 actorId 缺少、不是字串、空白 | 400；不呼叫同步、不寫資料 |
| actorId 不在 members 中 | 400；不呼叫同步、不寫資料 |
| taskId 不存在（使用格式有效的 actor） | 404；本稿約定先查 task 再查成員 |
| 成員存在，但不是該任務的指派人或目前負責人 | 403；不呼叫同步、不寫資料，也不回傳完整任務內容 |
| 合法參與者，但任務不是 sync_failed | 409，不重新同步 |
| 合法參與者、sync_failed、adapter 成功 | 同步既有已確認提案的 blocks；回到 confirmed，記錄實際操作人 |
| 合法參與者、sync_failed、adapter 仍失敗 | 503，保留 sync_failed 和可重試資訊，記錄實際操作人 |

- 指派人沿用 `getAssignerId(task)`；目前負責人用 `task.currentProposal.assigneeId`。與既有 inbox 的任務參與者概念一致。
- Route 做請求格式檢查；service 仍須自行檢查 actor，避免直接呼叫 service 時繞過驗證。不能只把按鈕藏起來。
- 驗證順序先約定為：actor 格式 → task 是否存在 → actor 是否為成員 → 是否參與者 → task 是否 sync_failed → 同步。單一錯誤的案例也各自測，不只測組合錯誤。
- Kelly 與 ejejej19 先約定錯誤結構，盡量沿用 `{ ok: false, status, error, task? }`。`RetrySyncResult` 需要容納新增的 400／403。
- 檢查應在同步或資料寫入前完成。未授權請求不能新增日曆事件、改任務狀態或把假的 actor 記進成功／失敗日誌。
- 正常流程仍使用已確認提案，不產生新提案、不重新分派、不變更原本確認紀錄。
- 同步的併發交易與完整登入驗證不在這次範圍；若發現其他問題，另記後續事項。

<a id="roles"></a>

## 4 四人分工與交接

**四人各自完成一個可交接的部分：Kelly 負責服務邏輯、ejejej19 負責 API、EM 負責服務測試、Simon 負責 API 測試。四人共同確認接口、整合與審查。** 測試負責人需要實際撰寫案例與斷言，不是只執行別人寫好的測試。以下是預計分工，實際完成內容填第 7 節。

| 成員 | 本次工作 | 收到什麼 → 交出什麼 | 預計檔案 | 由誰說明／核對 |
| --- | --- | --- | --- | --- |
| Kelly | Service 驗證：actor 必填、存在且是任務參與者；更新結果型別 | taskId、actorId、db → 明確錯誤或合法同步結果 | `src/lib/calendar/adapter.ts`，沿用 `taskRoles.ts` 的 helper | Simon 說明與審查 |
| ejejej19 | API 請求驗證與錯誤回傳 | POST body／taskId → 正確 service 呼叫或 400；正確傳回 403／409／503 | `src/app/api/tasks/[id]/retry-sync/route.ts` | EM 說明，Simon 審查 |
| EM | Service 回歸測試，更新正常案例的 actor | 固定任務、成員、fake adapter → 合法／不合法 actor 與零副作用斷言 | `tests/calendar.test.ts` | ejejej19 說明，Simon 審查 |
| Simon | Route 測試、串接驗證；當次主要 steward | Request 與 service 結果 → HTTP 回應和呼叫斷言、整合結果 | 建議 `tests/retry-sync-route.test.ts` | EM 核對 Simon 的測試；Kelly 可協助 |

**交接順序：** Kelly 先寫下 service 的輸入／錯誤型別，讓 ejejej19 和測試作者可以先用一致的介面工作 → 串接 route 與 service → 跑兩組測試 → 一起操作 app。

**成果 PR：** 建議由 Kelly 開一個 WS1 PR，保留各人的實際 commit。Simon 審查其他人的改動，EM 另外核對 Simon 的測試；不由任何人獨自認可自己的修改。

### 每人的完成條件

| 成員 | 開始後依序做 | 交接前要拿得出來 |
| --- | --- | --- |
| Kelly | 讀 `retryTaskSync` → 加 actor 格式／存在／參與者檢查 → 擴充錯誤型別 → 確保檢查在同步及寫入之前 | service diff；向 ejejej19 說明輸入和回傳結構；對應 commit |
| ejejej19 | 讀 POST handler → 擋 malformed JSON／非物件／無效 actorId → 呼叫 service → 正確回傳 status 和 error | route diff；與 Simon 約定 Request 及 service mock 格式；對應 commit |
| EM | 讀現有 calendar 測試 → 補缺 actor／假成員／無關成員 → 斷言沒有呼叫 adapter、資料不變 → 保留合法成功與失敗恢復案例 | 實際新增的測試；修正前失敗紀錄；修正後再跑結果；對應 commit |
| Simon | 建立 route 測試檔 → 以 Request 測無效輸入 → mock service 測成功及錯誤映射 → 驗證拒絕輸入不會呼叫 service | 實際新增的測試；失敗／通過結果；對應 commit；交 EM 核對 |

**檔案邊界：** EM 編輯 `tests/calendar.test.ts`，Simon 新增 `tests/retry-sync-route.test.ts`；Kelly 和 ejejej19 分別改 service、route。若需要改別人的檔案，先說明交接，不要兩人各自改同一段。

<a id="session"></a>

## 5 上線後逐步操作（約 75 分鐘，必要時延長）

### 步驟 0｜上線前準備環境；上線後核對版本

**每個人先做：** 可以用自己乾淨的 checkout，或在 repo 外的工作目錄新建一份專用 clone，避免干擾正在做的 K1／M1 等工作。以下只在沒有 `ws1-session` 同名資料夾時執行；若已存在，另選新資料夾名稱，不要覆蓋。

```bash
git clone https://github.com/kellychen058/AI_in_the_loop.git ws1-session
cd ws1-session
git switch main
git pull --ff-only
npm ci
git rev-parse HEAD
```

不用建立模型金鑰或外部行事曆帳號。本次先用專案的 mock／本地日曆模式。

**上線時 Kelly：** 分享畫面，貼出準備使用的 main 完整 commit SHA。**其他三人：** 比對自己的 `git rev-parse HEAD`。若不同，先 `git fetch origin`，在這份乾淨的專用 clone 用 `git switch --detach` 加上 Kelly 貼的完整 SHA 切到同一版本，再開工作分支；不要自行猜一個較舊版本。

**EM 記錄：** 實際開始時間、四人是否都在、共享畫面者、共同基準 SHA。老師要求的共同活動現在開始；安裝環境不當作四人協作成果。

### 步驟 1｜0–10 分鐘：每人寫一句，再確認共同流程

1. Simon 請四人各自先寫一句「這個產品替誰解決什麼問題」，先不要互抄。
2. Kelly → ejejej19 → EM → Simon 依序讀自己的句子，各約 30 秒。
3. 四人討論出共同版本。EM 將四句與共同版本記在第 7 節。
4. Simon 讀出這次要走的四格：**Retry 請求 → 檢查操作人與任務 → 同步已確認時段 → 回傳結果與紀錄**。

**到下一步前要有：** 四個人的句子、共同產品描述、選定流程。不是只確認「今天要修 API」。

### 步驟 2｜10–20 分鐘：看既有流程、重現問題、約定接口

**Kelly 操作 app，其他三人一起看：** 在專用 clone 跑 `npm run dev`，用未來工作日的期限建立一個小任務，由 Alice 指派 Bob。開啟頁首 **Demo Lab → Simulate Calendar Outage**，讓 Bob 接受，觀察 `sync_failed`。這是既有流程示範，尚未證明 WS1 的非法操作問題。

**EM 與 Simon 示範問題：** 用第 6 節 B 的臨時資料庫案例，對 `sync_failed` 任務以 `not-a-member` 呼叫 service，先寫出「應拒絕且不能呼叫 adapter」的斷言再跑。記下修正前是否失敗與實際結果；不要在共享 demo 上直接用非法 actor 同步任務。

**ejejej19 帶接口確認：** 讀第 3 節規則，Kelly 確認 service 參數／錯誤結構，EM 和 Simon 確認測試怎麼呼叫。明訂多個錯誤同時存在時的判斷順序：actor 格式 → task 是否存在 → 成員是否存在 → 是否參與者 → task 狀態 → 同步。

**四人解釋接點：** 說明者先確認自己不是該段原作者；若是，就交換。不要只讀函式名稱，要說它收到什麼、改什麼、交出什麼。

| 預定說明者 | 說明哪一段 |
| --- | --- |
| EM | API 收到的 body 怎麼交給 service |
| Simon | Service 怎麼判斷可以同步，何時會寫資料 |
| ejejej19 | Service 測試如何證明拒絕操作沒有副作用 |
| Kelly | Route 測試能證明什麼、不能取代哪一段整合驗證 |

**到下一步前要有：** 當次問題重現結果、接口與錯誤順序共識。若問題已修好，暫停此題，更新 worksheet 後改選下一個仍存在的小改善。

### 步驟 3｜20–40 分鐘：四人各做一段

在步驟 0 的同一基準上，各自執行自己那一列的指令：

| 成員 | 開分支指令 | 做哪一份 |
| --- | --- | --- |
| Kelly | `git switch -c kelly/ws1-retry-actor` | service 與結果型別 |
| ejejej19 | `git switch -c ejejej19/ws1-retry-route` | API handler |
| EM | `git switch -c em/ws1-service-tests` | service 測試 |
| Simon | `git switch -c simon/ws1-route-tests` | route 測試 |

若分支已存在，先核對是否為這次活動的工作，不要刪掉重建。新 branch 指令只執行一次。

各自照第 4 節工作卡實作。**本次 WS1 涉及操作人權限驗證，依團隊自己的規則，由真人撰寫及檢查功能與相關權限測試，不交給 AI 代寫這些程式。** 記錄實際工具與處理；課程一般允許 AI，仍需遵守本組已訂的邊界。卡住超過約 5 分鐘就說出「卡在哪個輸入／輸出」，一起確認；若用暫時替代實作，寫下位置和未驗證部分。

**每人完成後：** 檢查 diff，只 stage 自己的檔案，用自己的帳號 commit、push 該分支，貼 branch、commit、實際執行的測試結果。不要修改 Git 作者來替別人建立貢獻。

EM 與 Simon 的測試在功能尚未接入前可能失敗；記錄原因，不能把尚未整合造成的失敗說成最終通過。ejejej19 的 route 若暫時需要新版 service 型別，先和 Kelly 確認，整合後再完成型別檢查。

**到下一步前要有：** 四段可交接的修改，或每段清楚的未完成點；不用硬把進度全部寫成完成。

### 步驟 4｜40–50 分鐘：共同串接，其他人先解釋再接入

**Kelly 共享整合畫面。** 先確認自己的 service 改動已 commit、`git status --short` 沒有未保存的工作，再 fetch。以下只在 Kelly 的 `kelly/ws1-retry-actor` 分支執行，且來源分支已由本人推上去：

```bash
git fetch origin
git merge --no-ff --no-edit origin/ejejej19/ws1-retry-route
git merge --no-ff --no-edit origin/em/ws1-service-tests
git merge --no-ff --no-edit origin/simon/ws1-route-tests
```

**一條一條執行，不要整塊一次貼完。** 每次接入前，按步驟 2 的說明表讓非作者解釋 diff。遇到衝突先停，由涉及的作者一起處理；解釋解法後才採用，不直接用整檔 ours／theirs 覆蓋別人的工作。

接完先跑：

```bash
npx vitest run tests/calendar.test.ts tests/retry-sync-route.test.ts
npm run typecheck
```

再跑第 6 節的完整驗收與 `npm test`、`npm run build`。如果超過預估時間，延長或如實記未完成項目，不能為了準時省略失敗處理。

**完整畫面驗收：** 重新啟動 app 以確認跑的是整合版本；沿用或重新建立步驟 2 的失敗情境，先觀察 outage 開啟時重試仍失敗，再關閉 outage，由合法參與者按 **Retry Calendar Sync**，確認狀態、日曆和 audit。API 拒絕非法 actor 的結果另外用測試確認，不能只用 UI 成功操作代替。

**EM 記錄：** 受測 commit、指令結果、測試／操作的執行者、哪個接點出問題、誰怎麼解決。

### 步驟 5｜50–65 分鐘：開一個成果 PR，一起審查

1. Kelly push 整合分支，用 GitHub 建立 **base: main、compare: kelly/ws1-retry-actor** 的一個 PR。不是把四段分別往 main 合併。依第 8 節填實際改動和驗證結果。
2. Simon 共享或一起看 Files changed，核對 service、route、EM 的測試，留下實際問題、疑慮或建議，不能預先貼「已確認沒問題」。
3. EM 檢查 Simon 的測試，說明案例與斷言是否真的覆蓋 route 行為；疑問留下紀錄。主要 steward 自己寫的部分也要有人核對。
4. 實際作者回答或修改；有新 commit 就重跑受影響檢查，reviewer 再核對。Simon 確認後 approve，Kelly 可負責 merge；approve 與 merge 不必是同一人。
5. 沒完成必要檢查或還有未解問題，保留 PR 並寫明狀態，先不要 merge。若 main 在活動中更新，處理差異後重新驗證再合併。

**EM 記錄：** PR、實質 review、作者回覆、approval 與 merge 連結／時間。不要把作者請求 review 的留言當成 reviewer 的審查。

### 步驟 6｜65–75 分鐘：反思、補紀錄、交接

1. Kelly → ejejej19 → EM → Simon 各回答：哪件事順利？哪裡卡住？誰較少有機會參與，下次怎麼改善？EM 記在第 7 節，不預填感想。
2. 四人核對自己實際寫的部分、commit、說明的非作者部分及 AI 協助紀錄。
3. EM 把當場記錄交 Kelly；Kelly 將紀錄存回 worksheet，附成果 PR 連結。若文件已在另一個分支更新，先合併紀錄，不直接覆蓋別人的補充。
4. Simon 確認剩餘問題有負責人。四人再回到 [CP2 時序與分工](CP2_時序與分工.md)，於提交前完成 merge day。

**這場結束時要找得到：** 四人實際分工、共同流程、串接與驗收結果、成果 PR／review、個人反思，以及未完成事項。活動完成與程式完成分開記，不以文件欄位填滿代替實際操作。

<a id="checks"></a>

## 6 驗收表：預期已填，結果當場填

固定測試資料：Alice 為指派人、Bob 為目前負責人、Carol 為存在但無關的成員；任務已確認但處於 `sync_failed`，有已確認的 proposedBlocks。使用獨立臨時資料庫與 fake adapter，不改共享 demo 的既有資料。

| 案例 | 操作 | 預期結果 | 實際結果、執行者、證據 |
| --- | --- | --- | --- |
| A 無效輸入 | 送 malformed JSON、null、缺 actor、數字 actor、空白字串 | 400，route 不呼叫 service；直接測 service 缺 actor 也不能同步 |  |
| B 不存在的成員 | actorId = not-a-member | 400；adapter 未呼叫；任務、事件、auditLog 不變 |  |
| C 無關成員 | Carol 重試 Alice／Bob 的任務 | 403；無副作用，不回傳完整任務 |  |
| D 指派人重試 | Alice 重試，adapter 成功 | 成功，任務 confirmed，日曆事件與提案對應；audit actor 為 Alice |  |
| E 負責人重試 | 重新建立 sync_failed fixture，Bob 重試 | 成功；audit actor 為 Bob，不是自動代填別人 |  |
| F 仍同步失敗 | 合法 actor，adapter 拋出 outage | 503，保留 sync_failed，錯誤及 actor 正確；恢復後可再試 |  |
| G 非失敗任務 | 合法 actor 重試 confirmed 任務 | 409，不呼叫 adapter，不新增事件 |  |
| H 找不到任務 | 合法 actor、未知 taskId | 404，無同步或寫入 |  |
| I 接回完整畫面 | 在獨立 demo 送提案並接受，模擬同步失敗；恢復同步後由參與者按 Retry | 失敗狀態可恢復，日曆與紀錄更新；不重新走一輪提案確認 |  |

Route 測試可 mock service 以驗證輸入與狀態映射，但 service 測試必須真的執行驗證邏輯。至少有一個案例在修正前失敗、修正後通過；不能只改測試期望掩蓋舊行為。

整合後跑：

```bash
npm test
npm run typecheck
npm run build
```

| 驗證紀錄 | 當場填 |
| --- | --- |
| 實際受測 branch／commit |  |
| 指令、pass／fail／skip 數量、執行者 |  |
| 修正前失敗與修正後通過的證據 |  |
| 瀏覽器實際操作結果與操作人 |  |
| 固定資料／mock／替代實作使用在哪裡 |  |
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

## 8 成果 PR 內容草稿

這是 WS1 實作完成後使用的草稿，依實際 diff 刪改；不是上傳本文件的 docs PR。以下尚未填結果。

> **預計標題：** fix(calendar): validate actors before retrying task sync
>
> **問題與預計改動：** 重試同步目前可接受不存在的 actor，缺 actor 時還會以負責人代填。這次預計在 API 和 service 驗證操作人，只有任務指派人或目前負責人可以重試；不合法請求在同步與寫入前就回傳錯誤。
>
> **範圍：** 沿用 demo persona，不新增登入。保留同步失敗、重試恢復與既有確認流程。
>
> **實際改動／各人貢獻：** ［完成後填］
>
> **AI 協助與本人處理：** ［各作者依實際情況填］
>
> **驗證：** ［commit、執行者、指令結果、案例 A–I 結果與未測部分］
>
> **活動紀錄：** 本 worksheet 連結與實際活動日期。

Reviewer 優先檢查 service 是否也擋直接呼叫、錯誤請求是否零副作用，以及兩種合法參與者能否恢復同步。實際 review 留言由 reviewer 看完後撰寫。

## 9 完成後交接

- 四人補完本表，附成果 merged PR、實質 review、作者回覆和驗證證據。
- WS1 完成後回到各自 CP2 工作；不影響 E1 #32 的獨立審查，也不替 K1／M1／M2 宣稱完成。
- 每人兩個程式 PR、兩次有實質留言的 approval 與 steward 紀錄另核對；一個共同 PR 不自動替四人各算一個個人 PR。
- 實際 steward 與決策結論交 Kelly，之後依實況整理到 DECISIONS；本文件 PR 不修改 `DECISIONS.md`。
- 最後完成 merge day，再把活動紀錄放入 CP2 的 `collaboration/`，或在交件 README 指向對應檔案。

參考：[CP2 分工表](CP2_時序與分工.md)；課程 CP2 guidance 第 8–12 頁。
