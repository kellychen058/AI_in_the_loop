# Group 11 Walking skeleton：WS1 活動步驟與填寫稿

更新：2026-11-29。依 CP2 guidance 第 9–12 頁整理，非老師原版 worksheet。背景、分工、接口與驗收方法已填；實際時間、執行結果、個人描述與反思留給四人活動時填。

**本次題目 WS1：重試行事曆同步時，檢查操作人是否為這個任務的參與者。** 這是獨立的小改善，不再綁 E1；本文件發布代表準備完成，活動與實作尚待進行。

## 1 先看：什麼可以先做，什麼一起做

- **K2、E1、K1、M1、M2、D1 和報告都可以依各自相依順序先做，不用等 walking skeleton。** 一般 PR 完成必要審查後可先合併。
- E1 已開 [PR #32](https://github.com/kellychen058/AI_in_the_loop/pull/32)，由 Kelly 審查；K2 [PR #31](https://github.com/kellychen058/AI_in_the_loop/pull/31) 由 EM 審查。WS1 不改這兩筆的分工。
- 約四人共同時段完成 WS1：看既有流程、確認規則、各自實作、共同串接、現場審查與反思。不要事先由一人把 WS1 全做完，再把當天讀程式寫成共同開發。
- **必要順序是 walking skeleton → merge day → 提交。** 不是所有第一輪、第二輪都必須排在 walking skeleton 後。
- WS1 主改 API 與 calendar service，和 E1／K1 的 `TaskContract.tsx`、M1／M2 的 `MiniCalendarStrip.tsx` 分開。四人共同成果開一個 WS1 PR，不為人數拆成四個 PR。
- 原先討論的「E1 容量資料過期」另列 Kelly 候補，不是 E1 #32 必須等待的活動工作。若發現它影響 E1 是否可合併，由實際 reviewer 提出問題並判斷。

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

## 3 開始前先約定規則與接口

以下是本次預定規則，四人先核對後實作：

| 情況 | 預期處理 |
| --- | --- |
| Body 不是有效 JSON／物件，或 actorId 缺少、不是字串、空白 | 400；不呼叫同步、不寫資料 |
| actorId 不在 members 中 | 400；不呼叫同步、不寫資料 |
| taskId 不存在（使用格式有效的 actor） | 404 |
| 成員存在，但不是該任務的指派人或目前負責人 | 403；不呼叫同步、不寫資料，也不回傳完整任務內容 |
| 合法參與者，但任務不是 sync_failed | 409，不重新同步 |
| 合法參與者、sync_failed、adapter 成功 | 同步既有已確認提案的 blocks；回到 confirmed，記錄實際操作人 |
| 合法參與者、sync_failed、adapter 仍失敗 | 503，保留 sync_failed 和可重試資訊，記錄實際操作人 |

- 指派人沿用 `getAssignerId(task)`；目前負責人用 `task.currentProposal.assigneeId`。與既有 inbox 的任務參與者概念一致。
- Route 做請求格式檢查；service 仍須自行檢查 actor，避免直接呼叫 service 時繞過驗證。不能只把按鈕藏起來。
- Kelly 與 ejejej19 先約定錯誤結構，盡量沿用 `{ ok: false, status, error, task? }`。`RetrySyncResult` 需要容納新增的 400／403。
- 檢查應在同步或資料寫入前完成。未授權請求不能新增日曆事件、改任務狀態或把假的 actor 記進成功／失敗日誌。
- 正常流程仍使用已確認提案，不產生新提案、不重新分派、不變更原本確認紀錄。
- 同步的併發交易與完整登入驗證不在這次範圍；若發現其他問題，另記後續事項。

## 4 四人分工與交接

主要實作交 Kelly；其他人各自完成一段小工作。這些是預計分工，實際做了什麼要填第 7 節。

| 成員 | 本次工作 | 收到什麼 → 交出什麼 | 預計檔案 | 由誰說明／核對 |
| --- | --- | --- | --- | --- |
| Kelly | Service 驗證：actor 必填、存在且是任務參與者；更新結果型別 | taskId、actorId、db → 明確錯誤或合法同步結果 | `src/lib/calendar/adapter.ts`，沿用 `taskRoles.ts` 的 helper | Simon 說明與審查 |
| ejejej19 | API 請求驗證與錯誤回傳 | POST body／taskId → 正確 service 呼叫或 400；正確傳回 403／409／503 | `src/app/api/tasks/[id]/retry-sync/route.ts` | EM 說明，Simon 審查 |
| EM | Service 回歸測試，更新正常案例的 actor | 固定任務、成員、fake adapter → 合法／不合法 actor 與零副作用斷言 | `tests/calendar.test.ts` | ejejej19 說明，Simon 審查 |
| Simon | Route 測試、串接驗證；當次主要 steward | Request 與 service 結果 → HTTP 回應和呼叫斷言、整合結果 | 建議 `tests/retry-sync-route.test.ts` | EM 核對 Simon 的測試；Kelly 可協助 |

**交接順序：** Kelly 先寫下 service 的輸入／錯誤型別，讓 ejejej19 和測試作者可以先用一致的介面工作 → 串接 route 與 service → 跑兩組測試 → 一起操作 app。

**成果 PR：** 建議由 Kelly 開一個 WS1 PR，保留各人的實際 commit。Simon 審查其他人的改動，EM 另外核對 Simon 的測試；不由任何人獨自認可自己的修改。

## 5 約 75 分鐘照這個順序做

開始前可先讀文件、安裝環境、準備案例。每人從共同選定的最新 main commit 開自己的 WS1 工作分支；主整合分支建議 `kelly/ws1-retry-actor`。不要從 E1 分支開始，也不要把未保存的本地修改帶進來。

| 時段 | 要做什麼 | 留下什麼 |
| --- | --- | --- |
| 0–10 分鐘 | 各寫一句產品描述，讀給大家聽，再同意共同描述 | 第 7 節個人句子與共同版本 |
| 10–20 分鐘 | 共享畫面走主流程與 Retry；重現非法 actor 問題；確認規則和分工 | 基準 commit、重現結果、接口 |
| 20–40 分鐘 | 各自／結對實作第 4 節工作，遇到問題當場確認 | 實際修改、commit、AI 協助 |
| 40–50 分鐘 | 接起 service、route、測試；每段由非作者解釋，再跑第 6 節案例 | 測試與操作結果、接點問題 |
| 50–65 分鐘 | 一起看成果 PR，steward 留實質問題／建議，作者回答／修改，確認後合併 | PR、review、作者回覆與 merge 連結 |
| 65–70 分鐘 | 討論順利、卡住、誰較少有機會參與 | 個人與共同反思 |
| 70–75 分鐘 | 核對紀錄，把剩餘工作交接到 CP2 清單 | 已完成、未完成、後續負責人 |

四人同地點或同一通話共享畫面；實作段可以各自工作。做不完就記錄實際進度，不把預期寫成通過。如果 WS1 在活動前已被修好，當場改選另一個仍存在的小改善並更新紀錄。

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
