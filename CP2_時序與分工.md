# Group 11 CP2 分工與交件清單

**PR 狀態與文件版本：** #33 目前為 Draft（尚未正式送審），本分支仍是現行規劃。題目與步驟已備妥；活動結果留白不阻擋文件送審，實際活動後再補紀錄。

**文件入口：以 [PR #33 分支上的本文件](https://github.com/kellychen058/AI_in_the_loop/blob/docs/cp2-walking-skeleton-plan/CP2_時序與分工.md) 和同分支 WS1 worksheet 為準；舊聊天截圖／舊題目稿不作為現行分工。**

**截止：11/29（日）當天結束前，交一份 `Group11_CP2.zip` 到 E3。** 建議 22:30 前上傳，預留漏件與上傳失敗的處理時間。報告可以用 Markdown，老師沒有規定一定要 PDF。

我們已有可操作的原型。**一般開發、審查與報告可以現在先做，不用等 walking skeleton。** 另約四人共同時段做獨立的 WS1 小改善，再於提交前完成 merge day。老師要求的先後是 **walking skeleton → merge day → 提交**。

分工原則：先讓每個人達到個人最低要求；不要求 PR 數完全相同。額外改善由 Kelly 優先認領，其他人先完成自己的必做項目。所有改善不必都放進 walking skeleton。

## 1 每個人最後都要有什麼

老師會查 GitHub 和交件內容，每人都需要：

- **2 個已合併、包含實質程式碼的 PR。** 只改文件或設定不算這一項。
- **2 次有實質留言的 PR approval。** 留具體問題、疑慮或建議，不能只寫「LGTM」。
- **至少一次 code steward 工作，記在 `DECISIONS.md`。** Steward 就是負責審查和確認改動可以整合的人；寫清楚誰負責哪些 PR、做了什麼、交接給誰。

2026-11-29 更新：K2 #31 已有 EM 的實質 COMMENT 與驗證，Kelly 已回覆，待 EM approval／merge；E1 #32 和 merge plan #34 仍待 ej 修正。EM 已開 M1 #35、M2 #36、貢獻文件 #37，Simon 已開 D1 #38；不要重做。Kelly 已在 #35 補查出輸入切回的舊預覽問題，改為 Request changes；#37 已留 COMMENT 與 ZIP 結構問題，等作者修正／回覆後覆核。已開 PR、有 commit 或 COMMENT 不等於 merged PR／APPROVED。


### 最新遠端進度核對（2026-11-29）

**main 仍為 `3011403`，尚無本文件與 WS1 操作稿；兩份文件新增於尚未合併的 #33。工作說明看 #33 分支，WS1 程式起點看大家約定的 main SHA，兩者用途不同。**

| 成員 | 一般 CP2 工作 | 新版 WS1 |
| --- | --- | --- |
| Kelly | K2 #31 已回覆、待 EM approval；K1 等 E1；文件 #33／#39 待審；#32／#34／#35 待作者修正後覆審，#37 待回覆 | `kelly/ws1-sync-capacity` 已推 `c173fa0`，只改 workload 狀態與說明；既有 126 passed／12 skipped，typecheck／build 通過；四人測試與共同整合未完成 |
| ejejej19 | E1 #32、merge plan #34 仍未更新；尚未看到 evaluation-report 的遠端交付 | #40 做的是舊 retry 權限題目；尚未看到新版 `ejejej19/ws1-workload-tests`，需先確認題目再接續 |
| EM | M1 #35 待修；M2 #36 等 M1 及問題處理；貢獻文件 #37 待更新；K2 待 approval，D1 #38／設計資料 #39 待審 | 交接文件已明列新版 sync_failed 題目；尚未看到 `em/ws1-sync-capacity-tests` 推送 |
| Simon | D1 #38 已送審；M2 #36 已 approve 並補實質留言，待作者回覆；K1 尚未到件 | 已推 `simon/ws1-workload-route-tests`，commit `143821d`，新增 `tests/workload-route.test.ts`，對上新版分工；待 EM 核對及共同整合驗證 |

沒有遠端提交只代表尚未交付，不代表本人尚未做。#31–#40 目前都未合併；四人活動、最終 main 驗證與 ZIP 仍需另核對。

### 任務、reviewer 與下一步核對（2026-11-29）

核對包含 PR 本文 review、一般留言與行內回覆。以下是分工責任，不以 GitHub 的 Reviewers 欄位是否仍顯示名字判定有無審查；提交 review 後，待請求名單可能已清空。

| 任務／PR | 作者／負責人 | 原定 reviewer | 目前審查與作者回覆 | 現在輪到誰 |
| --- | --- | --- | --- | --- |
| K2 #31 | Kelly | EM | EM 已留兩則 COMMENT；Kelly 已回覆；尚無 approval | EM 完成本人核對與最後審查 |
| E1 #32 | ejejej19 | Kelly | Kelly Request changes；未見作者回覆／新 commit | ej 修正、回覆，再交 Kelly 覆審 |
| CP2 文件 #33 | Kelly | ejejej19 | Draft，無 review／留言；目前 GitHub 亦無待處理 review request | Kelly 將準備好的文件轉 Ready，ej 核對題目、分工和步驟；Kelly 回應後再完成 approval／merge |
| merge plan #34 | ejejej19 | Kelly | Kelly Request changes；作者既有說明不等於已回覆新問題，head 未更新 | ej 更新舊 WS1 題目與清單，再交 Kelly |
| M1 #35 | EM | Kelly | Kelly Request changes；未見作者回覆／新 commit | EM 修正輸入切回的舊預覽、補驗證，再交 Kelly |
| M2 #36 | EM | Simon | Simon 已 approve 並補實質 COMMENT；未見 EM 回覆。另有 Copilot 疑慮待核對 | EM 處理／回答，Simon 覆核；#35 合併後調整 base 再驗證 |
| 貢獻證據 #37 | EM | Kelly | Kelly 已 COMMENT 並補 ZIP 結構問題；未見作者回覆／新 commit | EM 更新，再交 Kelly 覆核 |
| D1 #38 | Simon | EM | 已請求 EM review；無 review／留言 | EM 審查，Simon 回覆或修正 |
| 設計理由／steward #39 | Kelly | EM | Draft，已請求 EM review；無 review／留言 | EM 核對來源與紀錄，Kelly 回覆及定稿 |
| K1（尚無 PR） | Kelly | Simon | 等 E1；目前沒有可供 Simon 審查的成果 | E1 整合後 Kelly 實作，再交 Simon |

**其他待辦仍按原負責人：** evaluation-report 由 ej 整理（尚未看到遠端交付）；最終 fresh clone、ZIP 檢查由 EM；打包與上傳由 Kelly；merge day 由 ej 主持、四人參與；WS1 由 Simon 主持審查、EM 核對 Simon 的測試。#40 是舊題目，不新增為本輪必審任務，先對齊範圍。

**核對結果：** 已發生的審查配對符合分工，目前主要缺口是作者未回覆／修正、#33／#38／#39 尚未審，以及新版 WS1 的 ej 單元測試、EM 流程測試尚未交付；Simon API 測試已推，待整合，不需要為此重分原本的工作。

## 2 每個人的待辦

代號只是方便討論，不是真正的 GitHub PR 編號。每個程式 PR 都包含修正、對應測試與操作結果，不把同一項修正拆成兩個 PR 湊數。

### Kelly（kellychen058）

- [ ] **K2：修正換負責人後的拒絕標示，已開 [PR #31](https://github.com/kellychen058/AI_in_the_loop/pull/31)，已有 EM 審查 COMMENT、Kelly 回覆，待 EM approval 與合併。** Bob 拒絕後改選 David，畫面不能顯示 David 已拒絕；保留 Bob 的歷史拒絕，新提案仍須確認才能排程。主要看 `HandshakeStrip.tsx`。完成後請 **EM 審查**。
- [ ] **K1：清除過期 AI 建議。** 工時、期限、負責人改變或對方拒絕後，舊建議應清除或標為過期；較晚回來的舊請求不能覆蓋新條件。主要看 `TaskContract.tsx`。**等 E1 合併後再做**，完成後請 **Simon 審查**。
- [ ] **審查 E1 #32、M1 #35；另核對 merge plan #34、EM 貢獻文件 #37。** #35 已改 Request changes、#37 已留 COMMENT，待作者修正／回覆與覆核；#32／#34 仍是 Request changes。留實質留言，確認作者回覆或修正後 approve。E1 由 ejejej19 實作，與共同活動 WS1 分開。
- [ ] **設計理由與外部測試已整理為 [PR #39](https://github.com/kellychen058/AI_in_the_loop/pull/39) 草稿，交 EM 核對來源。** 包含 `design-rationale.md`、兩場紀錄與來源副本、Kelly 審查交接；第 23 組的原件連結、外部姓名與 SHA 仍缺，不把草稿當作全部完成。
- [ ] **共同活動 WS1：** 負責 workload 納入 sync_failed 工時及整合 PR；細節看第 3 節，留在約好的共同活動時段完成。
- [ ] 彙整大家提供的決策與 steward 紀錄到 `DECISIONS.md`；最後打包、上傳 E3。

### ejejej19

- [ ] **E1：不要推薦超載或仍受拒絕條件限制的人。** 已開 [PR #32](https://github.com/kellychen058/AI_in_the_loop/pull/32)，由 **Kelly 審查**。目前為 **Request changes**：改工時後等待／失敗時仍可能推薦只有舊容量的人；由 ejejej19 回覆並修正，Kelly 再覆審，通過後合併。不用等 walking skeleton；E1 不包含 WS1。這次 Request changes 不算 approval。
- [ ] **共同活動 WS1：** 負責容量單元測試（失敗、恢復、排除自己與期限邊界），不重做 E1。
- [ ] **和 EM 約定容量提示。**「日曆有空檔」不等於「這個人還有工作容量」，兩種訊息不能互相矛盾。
- [ ] **寫 `evaluation-report.md`（評估報告）。** 整理大家實際測了什麼、結果、修正前後差異，以及未完成／未測部分；不必聲稱原本的效率與準確度目標已達成。
- [ ] **事前寫 merge plan。** 已開 [PR #34](https://github.com/kellychen058/AI_in_the_loop/pull/34)，Kelly 已提交 Request changes；先依 review 更新 WS1 題目、分支與檔案，再交 Kelly 覆審。活動前更新剩餘 PR、順序、衝突與負責人，並確保計畫已寫入團隊採用的 DECISIONS。擔任最後 merge day 的整合負責人；活動後另補實際結果。
- [ ] **核對文件 PR #33。** ejejej19 核對目前分工與活動步驟，其他成員確認自己的部分；有問題在 PR 留言。文件準備好後由 Kelly 將 Draft 改為 Ready，再由 ejejej19 實質審查、作者回覆，確認後 approval／merge。Ready 只表示可審查，不表示活動已完成；現在可以先讀分支上的文件開始工作。
- [ ] 整理既有 #17、#23、#24 的實質審查連結，補上實際 steward 工作紀錄。

### Simon（SimonLiu423）

- [ ] **D1：已開 [PR #38](https://github.com/kellychen058/AI_in_the_loop/pull/38)，請 EM 審查。** 包括 `CLAUDE.md`、`docs/PROMPT_CARD.md`、至少 10 個典型／邊界案例、執行結果，以及一次「找到失敗 → 修正 → 再測」的紀錄。
- [ ] 分清「沒有接真實模型的 mock／fallback 測試」與「實際呼叫模型的測試」，以及「修改 prompt」與「加程式過濾」。若補真實模型測試，記下日期、模型、commit 與結果；未測就明寫。
- [ ] 確認新版 `AI-usage-guildline.md` 已納入交件；#30 已更新，不必重寫一份。
- [ ] **共同活動 WS1：** 負責 workload API 測試、串接驗證與當次主要 steward；自己寫的測試交 EM 核對。
- [ ] **審查 K1、M2 [#36](https://github.com/kellychen058/AI_in_the_loop/pull/36)。** Simon 已送出 APPROVED，並於 11/29 12:43（台灣時間）補 [實質 COMMENT](https://github.com/kellychen058/AI_in_the_loop/pull/36#pullrequestreview-6101438693)，提出容量提示顯示時機與 Retry 驗證問題；不再列為只有空白 approval。兩筆 review 應一併保留，EM 仍需回覆。Copilot 另提出錯誤訊息格式與預覽工時／區塊一致性兩項疑慮，由 EM／Simon 核對、處理，不把機器 review 當成 Simon 的審查。#36 疊在 #35 上，須等 #35 合併後改 base 為 main、覆驗再合併。
- [ ] 提供自己主導的架構、AI、UI 決策理由及這次 steward 紀錄，交給 Kelly。

### EM（elvisdragonmao）

- [x] 已提供 M1 #35、M2 #36、貢獻文件 #37，作者帳號 elvisdragonmao；此項只表示已交 PR，不表示合併或個人門檻已完成。
- [ ] **M1：讓行事曆預覽跟上其他人的更新，[PR #35](https://github.com/kellychen058/AI_in_the_loop/pull/35)。** Kelly 已改 Request changes：2h → 3h → 2h、最新請求等待時會重現舊成功預覽，請修正請求輪次有效性並補元件回歸；另外補 Playwright／Chromium 重現準備說明。一般雙分頁驗證通過，不代表此新情境通過。另一人新增／修改預約後，預覽要重新計算；舊回應不能覆蓋新資料。主要看 `MiniCalendarStrip.tsx`，驗證雙分頁操作。完成後請 **Kelly 審查**。
- [ ] **M2：補預覽失敗時的處理，[PR #36](https://github.com/kellychen058/AI_in_the_loop/pull/36)。** 已先做在 M1 分支上，不必重做。API 失敗要有錯誤提示和恢復方式，不能把舊結果繼續顯示為成功；配合 E1 的容量定義調整誤導提示。**先合併 M1，再把 M2 base 改為 main、確認差異與測試**，由 **Simon 審查**。
- [ ] **共同活動 WS1：** 負責正常確認、同步失敗及重試恢復的容量整合測試，另核對 Simon 的 API 測試。
- [ ] **審查 K2 #31、D1 #38。** K2 已留 COMMENT 且 Kelly 已回覆，請接續完成本人審查與 approval。D1 要核對文件、prompt 與測試證據是否一致，不只是看排版。
- [ ] 貢獻證據已開 [PR #37](https://github.com/kellychen058/AI_in_the_loop/pull/37)，依 Kelly review 更新 PR 狀態、第 23 組資料來源、demo DB 檢查及同名檔案冒充證據資料夾的問題，再交 Kelly 覆核；後續合併／approval 要更新快照。
- [ ] 最後在新資料夾重新 clone main，照 README 啟動並驗證；交件前解壓 ZIP 檢查漏件。

## 3 按這個順序做

**兩條線可以並行：一般開發照第一輪、第二輪走；共同活動另約四人時間做 WS1。兩條線最後在 merge day 匯合。**

### A. 現在就能做的一般工作

同一列可各自並行，不需要額外開會。自己的 PR 開好就通知 reviewer，不用等其他三人全部完成，也不用等 WS1。一般 PR 完成必要審查後可先合併。

| 順序 | Kelly | ejejej19 | Simon | EM |
| --- | --- | --- | --- | --- |
| 第一輪 | K2 #31 已回覆；等 #32／#34 修正後覆審 | 修正 E1 #32 與計畫 #34；核對文件 #33 | D1 #38 已送 EM，回覆審查 | 回覆 M1 #35、文件 #37；完成 K2 #31 審查 |
| 第一輪審查與文件 | #35／#37 已留言，待覆核；#39 設計與測試來源已送核對 | 寫評估報告、整理既有 review 證據 | 回覆 D1；M2 #36 已補留言，核對作者回覆與疑慮 | 審 D1 #38；更新貢獻表 #37 |
| 第二輪 | E1 合併後做 K1，交 Simon | 更新評估結果與 merge plan | 審 K1；#35 合併後覆核 #36 | #35 合併後更新 #36 base、覆驗，交 Simon |

**相依順序只有一般開發需要的 E1 → K1、M1 → M2。** 這是為了減少同元件衝突，不是老師要求所有程式必須依這個順序開發。若要提早開發相依工作，須自行處理後續整合；本表建議先合併前一項再接續。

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

### C. 兩條線完成後，整合與提交

| 階段 | Kelly | ejejej19 | Simon | EM |
| --- | --- | --- | --- | --- |
| Merge day 前 | 整理文件、回覆審查 | 將最終 merge plan 寫入 DECISIONS | 核對 AI 材料及審查結果 | 核對貢獻表、未完成審查 |
| Merge day：四人共同 | 參與整合與驗證 | 主持按計畫整合、記錄結果 | 檢查修正與衝突處理 | 參與整合；之後 fresh clone 驗證 |
| 打包提交 | 打包、上傳 E3 | 核對評估報告 | 核對 AI 材料 | 解壓檢查、核對貢獻證據 |

**個人最低要求仍以實際證據核對：** Kelly 以 K2＋K1、ejejej19 以既有 #21＋E1、EM 以 M1＋M2 為優先；Simon 已有足夠程式 PR，完成審查與文件即可，並參與 WS1。共同 WS1 PR 不自動替四人各算一個個人 PR。

**避免重複認領：** 原改善清單的 E2 同步失敗容量漏算，現在就是 WS1，不再另列 Kelly 額外工作。舊 R1 權限驗證退回未認領後續事項。**容量資料過期仍由 E1 #32 的 ejejej19 修正；K1 只處理 AI 建議過期。** 其他改善等最低要求與交件材料完成再考慮，不必修完全部清單。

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

Kelly 已在 [PR #39](https://github.com/kellychen058/AI_in_the_loop/pull/39) 整理設計發現與來源，EM 核對新增來源，ejejej19 可引用到評估報告。先核對第 23 組 Week 12 紀錄與[第 07 組操作回饋](https://github.com/kellychen058/AI_in_the_loop/issues/26)，確認是兩場獨立的組外真人操作。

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
| 評估報告 | ejejej19 | 實際測試與結果、已知問題、未測項目 |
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
| 每人 2 個已合併實質程式 PR | 可確認 Simon 8、ejejej19 1、Kelly 0、EM 0；K2／E1／M1／M2 都尚未合併。依各自已排工作完成即可，不必增加無關功能 |
| 每人 2 次有實質留言的 approval | ejejej19 的 #17／#23／#24 已有內容；其他人的新審查依表補齊。Kelly 的 E1 review 是 Request changes，不能算 approval；舊空白 approval 不直接列為合格 |
| 每人至少一次 steward 紀錄 | 遠端 main 目前只記初始 steward；每人補實際 PR、問題、作者回覆和交接，不能只寫預定人選 |
| 雙人可用原型 | 已有原型與既有外部操作回饋；最終版本仍需 fresh clone 與雙人主流程驗證 |
| 設計理由＋至少兩場組外真人測試 | 第 23 組 Week 12 紀錄和第 07 組 #26 可作兩場來源；整理日期、參與者、版本、任務、發現及設計回應，缺項再補 |
| 中期評估報告 | main 有 evaluation-plan.md，不等於完成 evaluation-report；需整理實際結果、失敗與未測部分 |
| AI 文件、指南、10+ 案例與至少一次失敗修正重跑 | 已有 CLAUDE、prompt card、13 案例、指南與修正紀錄；D1 #38 已交 EM 審查，區分 mock／live、程式過濾／prompt 修改 |
| Phase 1／2 重大決策 | main 的 DECISIONS 仍只有兩筆；#34 只補 merge plan，不取代架構、AI、UI 決策和 steward 記錄 |
| Walking skeleton 與 merge day | #33 是準備文件，不是完成證據；#17 的名稱本身也不能證明四人活動。實際活動、merged PR、反思、事前 merge plan 與最終結果仍需核對 |
| ZIP 與 contributor graph | 最後統一版本、附 graph 截圖或連結及純文字 repo URL，再交 E3 |

**區分硬性要求與本組安排：** E1／K1／M1／M2、WS1 題目、reviewer 配對和 worktree 數量都是本組安排，不是老師指定功能。一般開發可非同步，不要求所有改動都屬於 walking skeleton。

**時程文字需留意：** 課程網頁寫應在 11/23 peer review 前留時間完成團隊活動；CP2 guidance 第 6、9、13 頁則列 walking skeleton 在 merge day 前、merge day 在提交前。兩份文字並不完全一致，現在整理或補做的活動須保留實際日期，不能保證晚做必定不影響評分。原訂提交期限為 11/29 日終；如另有課程公告，以實際公告為準。
