# Group 11 CP2 分工與交件清單

**PR 狀態與文件版本：** 11/29 17:16 後依團隊新分工更新。#33 已 Ready，舊版已有 Simon／EM approval；本次分工調整請 ej 核對。#31 已合併，其他 PR 仍依下列狀態交接。活動結果留白不代表完成。

**文件入口：以 [PR #33 分支上的本文件](https://github.com/kellychen058/AI_in_the_loop/blob/docs/cp2-walking-skeleton-plan/CP2_時序與分工.md) 和同分支 WS1 worksheet 為準；舊聊天截圖／舊題目稿不作為現行分工。**

**截止：11/29（日）當天結束前，交一份 `Group11_CP2.zip` 到 E3。** 建議 22:30 前上傳，預留漏件與上傳失敗的處理時間。報告可以用 Markdown，老師沒有規定一定要 PDF。

我們已有可操作的原型。**一般開發、審查與報告可以現在先做，不用等 walking skeleton。** 另約四人共同時段做獨立的 WS1 小改善，再於提交前完成 merge day。老師要求的先後是 **walking skeleton → merge day → 提交**。

分工原則：先讓每個人達到個人最低要求；不要求 PR 數完全相同。額外改善由 Kelly 優先認領，其他人先完成自己的必做項目。所有改善不必都放進 walking skeleton。

## 1 每個人最後都要有什麼

老師會查 GitHub 和交件內容，每人都需要：

- **2 個已合併、包含實質程式碼的 PR。** 只改文件或設定不算這一項。
- **2 次有實質留言的 PR approval。** 留具體問題、疑慮或建議，不能只寫「LGTM」。
- **至少一次 code steward 工作，記在 `DECISIONS.md`。** Steward 就是負責審查和確認改動可以整合的人；寫清楚誰負責哪些 PR、做了什麼、交接給誰。

### 最新狀態（2026-11-29 17:16 後更新）

目前 main 是 `d5054c04a3828502dba03783f751748c8a2e979a`（#31 merge），不是最終交件版本。#33 仍未合併，文件請先讀本分支。Kelly 已有一個本輪 merged code PR。

| 項目 | 已有紀錄 | 下一步／負責人 |
| --- | --- | --- |
| K2 #31 | EM 實質 COMMENT、Kelly 回覆、EM approval；已合併 | 不再重複等待 review；保留最後主流程驗證 |
| E1 #32 | Kelly Request changes，head `675956f` 尚未修正；EM 的新 LGTM 不解除問題 | ej 修等待／失敗沿用舊容量 → Kelly 覆審 |
| K1 #41 | `42ec0f9` 已實作，Simon 已實質 approve；目前 base 是 E1 | E1 合併後 Kelly 改 base 為 main、核對差異及重測，再合併；不可合入 E1 分支 |
| M1 #35 | Kelly Request changes，head `dfefef0` 尚未修正 | EM 修 2h → 3h → 2h 舊預覽 → Kelly 覆審 |
| M2 #36 | Simon approve 並補實質留言，待作者回覆；base 是 M1 | EM 處理問題；#35 合併後改 main、重測，由 Simon 覆核 |
| 文件 #33 | Simon 舊版實質 approve、EM LGTM；本次有新分工更新 | ej 核對新版，及早合併，讓 main 有共同入口 |
| merge plan #34 | Kelly Request changes，head `f68aa6f` 尚未修正 | ej 更新題目／清單 → Kelly 覆審；事前計畫與事後結果分開提交 |
| 貢獻資料 #37 | Kelly 已提出 ZIP checker 等問題，尚未修正 | EM 修正 → 新分工交 Simon 審查；原問題仍需回覆 |
| D1 #38 | EM 已 approve，但目前只有 LGTM | EM 補實質審查，Simon 回覆後整合 |
| 設計／來源 #39 | Kelly 整理；原先無 review | 依新分工改交 ej 審查；最終版本另更新 |
| 舊題目 #40 | retry 操作人驗證，EM LGTM | ej 確認保留為獨立後續修正或關閉；不能只改標題當新版 WS1 |
| 評估報告 | 尚未看到遠端交付 | **新分工改由 Simon** 寫，請隊友實質審查 |

老師原文要求「2 approvals as code steward, each with at least one real comment」。本組另要求本人理解並寫出具體核對、疑問或建議；這是團隊執行規則，不宣稱老師要求每筆必須本人手動跑測試。代理測試可作證據，但不代替本人理解，也不能只貼通過數字就當實質審查。先前 COMMENT 與後續 approval 一起保留，不必在 approval 內重貼整份結果。

## 2 每個人的待辦（依團隊最新分工）

### Kelly（kellychen058）

- [x] K2 #31 回覆、取得 EM approval 並合併；merge `d5054c0`。
- [ ] M1 #35 待 EM 修正後，覆測 2h → 3h → 2h、留言，符合條件才 approve。
- [ ] E1 #32 待 ej 修正後，覆測等待／失敗／恢復的容量推薦，留言，符合條件才 approve。優先用 #35、#32 完成兩次實質 approval。
- [ ] #34 更新後覆審；不因另一人的 LGTM 忽略已提出的問題。
- [ ] K1 #41 已實作且 Simon 已 approve；等 E1 合併，再改 base、核對 K2 的 JSX 設定、重測和合併，不增加新功能。
- [ ] 更新 #39 設計理由、兩場來源與 Kelly steward 紀錄，交 **ej 審查**；第 23 組缺失資訊保留待確認。
- [ ] WS1 的 workload 改動已推 `c173fa0`；等三人的測試交付後整合一個成果 PR。
- [ ] 最後擷取 contributor graph、彙整材料、打包 `Group11_CP2.zip` 並上傳 E3。版本未到齊前只準備目錄。

### ejejej19

- [ ] 優先修正 #32 的舊容量推薦，補測試並回覆 Kelly。
- [ ] 更新 #34：新版 WS1、#31 完整檔案、D1 實際範圍、最新 PR 編號；事前 merge plan 先定稿，活動後另補結果。
- [ ] 審查新版 #33 及 #39，留實質內容；#39 改由你接手 review，評估報告改交 Simon。
- [ ] #40 是舊權限題目，保留為獨立工作或關閉，不能改名替代新版 WS1。新版仍負責 `tests/workload.test.ts`，分支 `ejejej19/ws1-workload-tests`。
- [ ] 主持 merge day，記錄實際順序／衝突／結果；整理既有 #17／#23／#24 review 及自己的 steward 紀錄。

### EM（elvisdragonmao）

- [ ] 優先修 #35：結果須區分各次請求，A → B → A 等待時不可復活舊結果；補元件回歸與可重現的瀏覽器環境說明，交 Kelly。
- [ ] 回覆 #36 的 Simon／Copilot 問題；#35 合併後把 #36 base 改 main、重測，再交 Simon 覆核。
- [x] #31 已正式 approve；先前兩則實質 COMMENT 一起作為 review 證據。
- [ ] #38 雖已 approve，仍需具體核對文件、prompt 與測試；#40 的 LGTM 不自動替代第二次實質審查。
- [ ] 修 #37：更新狀態、證據資料夾必須有內容、排除本地 demo DB；核對 CONTRIBUTORS 已有本人資料，不重複新增。交 **Simon** 審查。
- [ ] 新版 WS1 負責 `tests/workload-sync-failure.test.ts`；核對 Simon API 測試。尚未看到遠端交付不代表本人沒有進行。
- [ ] 補自己的 steward 紀錄；最後 fresh clone 驗證並解壓檢查 ZIP、核對貢獻證據。

### Simon（SimonLiu423）

- [ ] #38 已有 EM approval，但需實質內容，回覆問題後整合。
- [ ] **撰寫 evaluation-report.md**：兩場外部來源、prompt suite、代理瀏覽器結果、修正前後差異；未測耗時／衝突率、provider HTTP、修正後真人重測等依實際情況列出。請一位非作者審查。
- [ ] #37 待 EM 修正後實質審查；Kelly 原來提出的問題仍需核對。
- [ ] 保留 #33／#36／#41 的實質 review，新增自己 steward 紀錄；K1 改 base 或有新改動後核對整合差異。
- [ ] WS1 API 測試 `143821d` 已推；交 EM 核對，擔任共同成果主要 reviewer，不能獨自認可自己的測試。
- [ ] walking skeleton 反思依實際參與記錄；#17 由誰開 PR／merge 可由 GitHub 核對，但不能僅據此推定當時只有一人開發。

## 3 按這個順序做

### A. 一般工作可並行

| 階段 | Kelly | ej | EM | Simon |
| --- | --- | --- | --- | --- |
| 現在 | #31 已合併；更新 #33／#39、準備交件目錄 | 修 #32／#34；審 #33／#39 | 修 #35／#37；補 #38 審查 | 寫評估報告；回覆 #38 |
| 作者修好後 | 覆審 #35、#32、#34 | 回覆 review | 回覆 review、更新 #36 | 審 #37、覆核 #36 |
| 相依項整合 | #32 合併後整合 #41 | 維護 merge plan | #35 合併後整合 #36 | 核對 K1／M2 更新 |
| 最後 | 打包、graph、上傳 | 主持整合及補實際紀錄 | fresh clone、ZIP 檢查 | 核對報告與 AI 材料 |

必要相依為 **#32 → #41、#35 → #36**。其他 Ready 且實質 review 完成的項目可先整合，不用整隊等單一 PR。#33 是大家的執行入口，宜及早定稿，不因它是文件就延到最後。

可用順序：#31（已合併）→ 已完成審查的 #33／#38 → #32 → #41，以及 #35 → #36；報告、#39、#37 依完成時間整合。新版 WS1 成果 PR 到齊後加入清單。**#40 不自動放入新版 WS1 合併序列。#34 的事前計畫要在整合活動前採用，事後結果再補，不能全部留到最後才有計畫。**

### B. 約好時間一起做的 walking skeleton：WS1

先讀 [WS1 活動文件](Walking_skeleton_發現與分工草稿.md)，約四人共享畫面的時段，預估約 75 分鐘。**更新題目：同步失敗的已確認任務，仍應占用工作容量。** 取代前版操作人權限驗證，WS1 代號保留。

它主改 `src/lib/workload.ts` 與容量相關測試，不改權限或 API 格式，也不改 K1／M1／M2 的元件。四人共同追蹤「已確認任務 → 同步結果 → 容量計算 → 下一個任務檢查」。可以依團隊規則用 AI 協助一般容量程式與測試，各人仍須理解、驗證和記錄。

| 成員 | WS1 活動中的工作 | 輸出／交接 |
| --- | --- | --- |
| Kelly | workload 計入 sync_failed 工時及成果 PR | ejejej19 解釋、其他人測試，Simon 審查 |
| ejejej19 | 容量單元測試與排除條件 | EM 解釋、Simon 審查 |
| EM | 接受任務、同步失敗、恢復後的容量整合測試 | Kelly 解釋、Simon 審查；另核對 Simon 的測試 |
| Simon | workload API 回傳數字測試、共同串接、主要 steward | EM 核對其測試；留下對他人實作的實質 review |

**舊工作處理：** `ej/ws1-retry-route` 已新增 commit `cc49197` 並開 [PR #40](https://github.com/kellychen058/AI_in_the_loop/pull/40)，仍是舊權限題目，保留、不刪除；它不替代本次 ej 的容量單元測試，也不混入新版 WS1 成果。新題目請使用 worksheet 指定的 `ws1-sync-capacity`／workload 測試分支，不把舊題目改動混進來。若有人本地已做，先保存並告知隊友。ej 請同步更新 #34 的 WS1 題目、檔案與衝突預估。

**活動前可以準備環境與讀程式；活動中一起看流程、實作 WS1、由非作者說明、串接與審查，再填反思。** Worksheet 已填預計步驟與驗收，實際時間／結果留白。共同成果開一個 PR，保留各人的 commit，不為人數拆成四個 PR。

### C. 最終整合與版本紀錄

每次合併跑適當驗證；最後 main 跑 `npm test`、`npm run typecheck`、`npm run build` 並確認雙人主流程。EM 在新資料夾 clone 核對。交件 README 分別記錄「最後受測程式 SHA」和「實際打包來源 SHA」；若兩者不同，說明中間是否只有文件變動。避免要求文件內寫入它自己的 commit SHA。

個人最低要求：Kelly 以 #31＋#41，ej 以既有 #21＋#32，EM 以 #35＋#36；Simon 已有足夠程式 PR。共同 WS1 PR 不自動替四人各算一個個人 PR。

## 4 PR 怎麼交接

**作者：** 填 PR 模板 → 貼測試指令、結果、受測 commit → 說明 AI 參與與自己的處理 → 通知指定 reviewer → 回答問題並修正。

**Reviewer：** 看 diff、理解改動 → 檢查相關測試／操作 → 留具體問題或建議 → 等作者回答或修正 → 確認後 approve → 再 merge。

留言例子：「全部候選人都超載時，是否仍會推薦剩餘容量最多的人？請補這個案例。」只寫「測試通過」不足以說清楚你檢查了什麼。

- 可以非同步完成，不必同時在線。Approve 和 merge 可以是同一人。
- 完成後把 review 連結交給 Kelly，記入 steward 紀錄。
- 文件 PR 的審查也要有內容；老師的 approval 最低要求未另限受審 PR 必須含程式碼。
- 舊空白 approval 可補記實際做過的內容；本次以新的完整審查補齊證據。

## 5 每人補一份簡短紀錄給 Kelly

不用每人寫一份完整報告，各自提供三項即可：

1. **我做的程式：** PR 連結、負責部分、怎麼驗證。
2. **我審查的改動：** review 連結、提出什麼問題、最後怎麼處理。這就是 steward 紀錄的主要材料。
3. **我主導的決策：** 選了什麼、原因、沒選什麼方案、對應 PR、實際日期。現在補記的歷史決策另標補記日期。

### Walking skeleton 紀錄

這次新活動使用 [WS1 共同 worksheet](Walking_skeleton_發現與分工草稿.md)，按第 3 節另約四人時段，在 merge day 前完成；不阻擋一般開發。四人當場補時間、實際分工、串接結果、審查與反思，最後附成果 merged PR。

若另外整理以前 #17 的活動，保留當時原始筆記與實際日期；不要把今天的計畫或成果填成當時做過的內容。共同 worksheet 由四人核對，Kelly 彙整交件。

### 兩場外部使用者測試

Kelly 已在 [PR #39](https://github.com/kellychen058/AI_in_the_loop/pull/39) 整理設計發現與來源，ej 審查本 PR，EM 可核對新增來源，Simon 引用到評估報告。先核對第 23 組 Week 12 紀錄與[第 07 組操作回饋](https://github.com/kellychen058/AI_in_the_loop/issues/26)，確認是兩場獨立的組外真人操作。

每場記下：日期、參與者、版本、任務、觀察到的問題、設計回應。資料不足時補做測試；不需要四位組員都到場，但要有實際使用者操作。

## 6 最後再一起完成 merge day

**老師要求四人共同進行，可遠端通話共享畫面，guidance 預估約 60 分鐘。** 這是在 walking skeleton 之後的另一場共同活動；一般開發、審查與文件可先各自完成。

1. **事前，ejejej19：** 在 `DECISIONS.md` 寫好剩餘 PR、合併順序、預期衝突與負責人。
2. **四人共同：** 逐一合併剩餘 PR，每次跑測試和 app；一起處理衝突，確認沒有未處理的 open PR。之前合併的項目不用重做。
3. **整合後，EM：** 在新資料夾 clone main，照 README 安裝，執行 `npm test`、`npm run typecheck`、`npm run build`，並與另一位成員操作雙人主流程。
4. **最後，ejejej19：** 把最終 commit、測試與操作結果、未解問題寫到 merge plan 下方。

雙人主流程：**貼會議紀錄 → 產生任務 → 指派 → 接受／拒絕／協商 → 雙方確認 → 查看行事曆與紀錄。**

若完全約不到四人，先完成其他工作，並詢問 TA／老師是否接受替代安排。未獲確認前，不把各自整合寫成已完成四人 session。

## 7 最後交給 Kelly 的材料

| 材料 | 誰整理 | 要有什麼 |
| --- | --- | --- |
| 原型與 README | 各作者寫程式，Kelly 收整，EM 驗證 | 原始碼、啟動方式、最終 commit；雙人主流程可用 |
| 設計理由與使用者測試 | Kelly，EM 協助找紀錄 | 設計原因、至少兩場外部測試發現與設計回應 |
| 評估報告 | Simon | 實際測試與結果、已知問題、未測項目 |
| AI 文件與測試 | Simon | CLAUDE.md、prompt card、AI guidelines、10+ 案例與結果、失敗修正循環 |
| 決策與 steward 紀錄 | 每人提供，Kelly 彙整 | DECISIONS.md 的重大決策、負責人、PR 與審查連結 |
| Walking skeleton 材料 | 每人補充，Kelly 彙整 | worksheet／活動紀錄、四人分工與反思、merged PR |
| Merge day 材料 | ejejej19，EM 提供結果 | DECISIONS.md 內的事前計畫、活動與最終驗證結果 |
| 四人貢獻證據 | EM | 每人兩個程式 PR、兩次 approval＋留言、steward 紀錄、contributor graph |

## 8 ZIP 打包與最後檢查

建議結構如下，檔名不用完全照抄。原型內已有的文件與測試不必重複放，在 README 指出位置即可。

```text
Group11_CP2.zip
├── README.md                 # 交付物索引、啟動方式、最終 commit
├── repository.txt            # GitHub repo 連結
├── prototype/                # 程式、必要設定範例與測試
├── design-rationale.md
├── user-testing/             # 至少兩場外部測試紀錄
├── evaluation-report.md
├── CLAUDE.md
├── PROMPT_CARD.md
├── AI-usage-guildline.md
├── prompt-tests/             # 案例、結果、失敗修正循環
├── DECISIONS.md              # 決策、steward、merge day
└── collaboration/            # skeleton 材料、貢獻表、graph
```

- [ ] 每人兩個程式 PR 已合併，兩次 approval 有實質留言，steward 有紀錄。
- [ ] 文件與程式對應同一最終版本，未測與未完成部分明列。
- [ ] 十項交付物齊全，repo 連結另放純文字檔。
- [ ] 不含 `node_modules`、`.next`、API keys、`.env.local` 或無關私人資料。
- [ ] EM 解壓檢查檔案、連結與漏件。
- [ ] Kelly 上傳 E3「CP2」，確認成功並保存提交紀錄。

依據：課程 CP2 rubric 與 `CP2-guidance.pdf` 第 8–14 頁。最低門檻是核對起點，實際評分仍會看作品、審查與協作品質。

## 9 本次核對：要求與目前缺口（2026-11-29）

這是查詢當下可見證據，非最終得分保證；新 PR 或個人尚未提交的材料完成後更新。

| 老師要求 | 目前狀態／下一步 |
| --- | --- |
| 每人 2 個已合併實質程式 PR | 可確認 Simon 8、ejejej19 1、Kelly 1、EM 0；K2 #31 已合併，K1／E1／M1／M2 待整合。依各自已排工作完成即可，不必增加無關功能 |
| 每人 2 次有實質留言的 approval | ejejej19 的 #17／#23／#24 已有內容；其他人的新審查依表補齊。Kelly 的 E1 review 是 Request changes，不能算 approval；舊空白 approval 不直接列為合格 |
| 每人至少一次 steward 紀錄 | 遠端 main 目前只記初始 steward；每人補實際 PR、問題、作者回覆和交接，不能只寫預定人選 |
| 雙人可用原型 | 已有原型與既有外部操作回饋；最終版本仍需 fresh clone 與雙人主流程驗證 |
| 設計理由＋至少兩場組外真人測試 | 第 23 組 Week 12 紀錄和第 07 組 #26 可作兩場來源；整理日期、參與者、版本、任務、發現及設計回應，缺項再補 |
| 中期評估報告 | main 有 evaluation-plan.md，不等於完成 evaluation-report；需整理實際結果、失敗與未測部分 |
| AI 文件、指南、10+ 案例與至少一次失敗修正重跑 | 已有 CLAUDE、prompt card、13 案例、指南與修正紀錄；D1 #38 有 EM LGTM approval，仍需實質 review；區分 mock／live、程式過濾／prompt 修改 |
| Phase 1／2 重大決策 | main 的 DECISIONS 仍只有兩筆；#34 只補 merge plan，不取代架構、AI、UI 決策和 steward 記錄 |
| Walking skeleton 與 merge day | #33 是準備文件，不是完成證據；#17 的名稱本身也不能證明四人活動。實際活動、merged PR、反思、事前 merge plan 與最終結果仍需核對 |
| ZIP 與 contributor graph | 最後統一版本、附 graph 截圖或連結及純文字 repo URL，再交 E3 |

**區分硬性要求與本組安排：** E1／K1／M1／M2、WS1 題目、reviewer 配對和 worktree 數量都是本組安排，不是老師指定功能。一般開發可非同步，不要求所有改動都屬於 walking skeleton。

**時程文字需留意：** 課程網頁寫應在 11/23 peer review 前留時間完成團隊活動；CP2 guidance 第 6、9、13 頁則列 walking skeleton 在 merge day 前、merge day 在提交前。兩份文字並不完全一致，現在整理或補做的活動須保留實際日期，不能保證晚做必定不影響評分。原訂提交期限為 11/29 日終；如另有課程公告，以實際公告為準。
