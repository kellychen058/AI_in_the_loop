# Group 11 CP2 分工與交件清單

**截止：11/29（日）當天結束前，交一份 `Group11_CP2.zip` 到 E3。** 建議 22:30 前上傳，預留漏件與上傳失敗的處理時間。報告可以用 Markdown，老師沒有規定一定要 PDF。

我們已有可操作的原型。這份安排先完成 walking skeleton 共同活動，再各自處理剩餘修正、審查與報告，最後共同 merge day。**一般開發可以非同步；walking skeleton 與 merge day 需要四人共同進行。**

分工原則：先讓每個人達到個人最低要求；不要求 PR 數完全相同。額外改善由 Kelly 優先認領，其他人先完成自己的必做項目。所有改善不必都放進 walking skeleton。

## 1 每個人最後都要有什麼

老師會查 GitHub 和交件內容，每人都需要：

- **2 個已合併、包含實質程式碼的 PR。** 只改文件或設定不算這一項。
- **2 次有實質留言的 PR approval。** 留具體問題、疑慮或建議，不能只寫「LGTM」。
- **至少一次 code steward 工作，記在 `DECISIONS.md`。** Steward 就是負責審查和確認改動可以整合的人；寫清楚誰負責哪些 PR、做了什麼、交接給誰。

2026-11-29 核對：Kelly 的 K2 #31 已開 PR、尚未合併；ejejej19 已有 #21，且 E1 已推 branch；EM（elvisdragonmao）先安排 M1、M2；Simon 的既有程式 PR 數已足夠。新的 branch／PR 隨時補連結，避免重做。已開 PR 或有 commit 不等於已達「merged PR」門檻。

## 2 每個人的待辦

代號只是方便討論，不是真正的 GitHub PR 編號。每個程式 PR 都包含修正、對應測試與操作結果，不把同一項修正拆成兩個 PR 湊數。

### Kelly（kellychen058）

- [ ] **K2：修正換負責人後的拒絕標示，已開 [PR #31](https://github.com/kellychen058/AI_in_the_loop/pull/31)，待審查與合併。** Bob 拒絕後改選 David，畫面不能顯示 David 已拒絕；保留 Bob 的歷史拒絕，新提案仍須確認才能排程。主要看 `HandshakeStrip.tsx`。完成後請 **EM 審查**。
- [ ] **K1：清除過期 AI 建議。** 工時、期限、負責人改變或對方拒絕後，舊建議應清除或標為過期；較晚回來的舊請求不能覆蓋新條件。主要看 `TaskContract.tsx`。**等 E1 合併後再做**，完成後請 **Simon 審查**。
- [ ] **審查 E1 的他人實作、M1。** 留實質留言，確認作者回覆或修正後 approve。Walking skeleton 中自己修改的部分由 Simon 或其他非作者審查；自己對自己的檢查不當作他人 review。
- [ ] **寫 `design-rationale.md`（設計理由）。** 說明主要互動設計、原因、考慮過的替代方案，以及至少兩場外部測試帶來的發現與調整。
- [ ] 彙整大家提供的決策與 steward 紀錄到 `DECISIONS.md`；最後打包、上傳 E3。

### ejejej19

- [ ] **E1：不要推薦超載或仍受拒絕條件限制的人。** 已有 [分支與實作](https://github.com/kellychen058/AI_in_the_loop/tree/fix/e1-recommendation-filter)（查詢時 commit `675956f`），不要重做。Walking skeleton 先一起讀懂，再補容量資料過期的小改善；活動後完成剩餘修正、PR 與合併。Kelly 審他人實作，Simon 主持共同活動的實質審查，避免有人只審自己的修改。
- [ ] **和 EM 約定容量提示。**「日曆有空檔」不等於「這個人還有工作容量」，兩種訊息不能互相矛盾。
- [ ] **寫 `evaluation-report.md`（評估報告）。** 整理大家實際測了什麼、結果、修正前後差異，以及未完成／未測部分；不必聲稱原本的效率與準確度目標已達成。
- [ ] **事前寫 merge plan。** 在 `DECISIONS.md` 列出剩餘 PR、合併順序、可能衝突與負責人；擔任最後 merge day 的整合負責人。
- [ ] 整理既有 #17、#23、#24 的實質審查連結，補上實際 steward 工作紀錄。

### Simon（SimonLiu423）

- [ ] **D1：整理 AI 文件與測試證據，開一個 PR，請 EM 審查。** 包括 `CLAUDE.md`、`docs/PROMPT_CARD.md`、至少 10 個典型／邊界案例、執行結果，以及一次「找到失敗 → 修正 → 再測」的紀錄。
- [ ] 分清「沒有接真實模型的 mock／fallback 測試」與「實際呼叫模型的測試」，以及「修改 prompt」與「加程式過濾」。若補真實模型測試，記下日期、模型、commit 與結果；未測就明寫。
- [ ] 確認新版 `AI-usage-guildline.md` 已納入交件；#30 已更新，不必重寫一份。
- [ ] **審查 K1、M2。** 各留具體問題或建議，確認作者回覆與修正後 approve。
- [ ] 提供自己主導的架構、AI、UI 決策理由及這次 steward 紀錄，交給 Kelly。

### EM（elvisdragonmao）

- [ ] 提供新的 branch／PR，確認提交能對應本人；帳號已確認。
- [ ] **M1：讓行事曆預覽跟上其他人的更新。** 另一人新增／修改預約後，預覽要重新計算；舊回應不能覆蓋新資料。主要看 `MiniCalendarStrip.tsx`，驗證雙分頁操作。完成後請 **Kelly 審查**。
- [ ] **M2：補預覽失敗時的處理。** API 失敗要有錯誤提示和恢復方式，不能把舊結果繼續顯示為成功；配合 E1 的容量定義調整誤導提示。**等 M1 合併後再做**，完成後請 **Simon 審查**。
- [ ] **審查 K2、D1。** D1 要核對文件、prompt 與測試證據是否一致，不只是看排版。
- [ ] 整理四人的程式 PR、approval 留言、steward 紀錄連結，以及 contributor graph 截圖或連結。
- [ ] 最後在新資料夾重新 clone main，照 README 啟動並驗證；交件前解壓 ZIP 檢查漏件。

## 3 按這個順序做

### 先做 walking skeleton 共同活動

**先一起讀 [Walking skeleton 活動文件](Walking_skeleton_發現與分工草稿.md)，約同一時段共享畫面，約 75 分鐘。** 客觀背景、分工、接口和驗收案例已填；一句話描述、實際活動時間、測試結果與反思當場填。

這次選定：**沿著已有 E1 流程，補上「工時／期限變更後，舊容量資料不能繼續推薦人選」。** 原 E1 已在 branch，不重新算成四人的新成果。先重現；若開始時問題已修好，當場選下一小段並更新 worksheet。

| 活動中的工作 | Kelly | ejejej19 | Simon | EM |
| --- | --- | --- | --- | --- |
| 看流程、確認問題 | 說明容量資料如何交給畫面 | 說明既有 E1 篩選與接口 | 準備重現案例、核對流程 | 核對等待／失敗／無人適合的差別 |
| 各自實作後一起串接 | TaskContract 請求狀態與有效結果接線 | 容量資料有效性判斷 | 過期回應／失敗／恢復測試與整合 | 推薦區狀態提示與選人／重試元件 |
| 共同審查與反思 | 核對 Simon 的測試及他人實作 | 整理成果 PR、回答審查 | 建議擔任當次 steward；實際人選當場記錄 | 解釋非自己撰寫的接點，操作驗收 |

**Walking skeleton 已完成的工作，後面的 E1 只做剩餘部分。** 這場活動不能只開分工會；需實際動手、串接、審查及留下結果。四人共同 PR 不自動替每人各算一個個人程式 PR。

### 再接一般開發、審查與交件

下表第一輪與第二輪，同一列可各自並行，不需要額外開會。自己的 PR 開好就通知 reviewer，不用等其他三人全部寫完。最後 merge day 另需四人共同進行。

| 順序 | Kelly | ejejej19 | Simon | EM |
| --- | --- | --- | --- | --- |
| 第一輪剩餘工作 | K2 #31 已開；回覆審查，有需要再修 | E1 活動後收尾、開／更新 PR，不重做已完成部分 | 整理 D1 | 做 M1 |
| 第一輪審查 | 審 E1 他人改動、M1 | 回覆 E1；寫評估報告 | 完成活動審查；回覆 D1、整理 AI 證據 | 依序審 K2、D1 |
| 第二輪 | E1 合併後做 K1；寫設計理由 | 整理結果；先寫 merge plan | K1、M2 就緒後依序審查 | M1 合併後做 M2；整理貢獻表 |
| 最後整合：merge day | 回覆審查、整理文件；參與共同整合 | 主持 merge day | 確認修正與 AI 文件；參與共同整合 | 回覆審查；參與共同整合，之後重新 clone 驗證 |
| 打包提交 | 打包、上傳 E3 | 核對評估報告 | 核對 AI 材料 | 解壓檢查、核對貢獻證據 |

**相依順序：E1（含活動中選定的改善）→ K1；M1 → M2。** E1 和 K1 會碰到同一元件，先整合前一項再接續。文件與既有紀錄可在等待時整理；review 問題盡快回覆。

**最低要求與額外工作：** Kelly 先完成 K2＋K1；ejejej19 以既有 #21＋E1 為目標；EM 完成 M1＋M2；Simon 不必為數量再新增功能，但仍參與本次活動、審查與文件。額外 E2（同步失敗容量漏算）等先交 Kelly 候補，必做與審查完成後再認領。每項依實際 merged PR、內容與 review 核對，不以任務代號直接算達標。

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

這次新活動使用 [共同 worksheet](Walking_skeleton_發現與分工草稿.md)，按第 3 節安排在第一輪剩餘工作之前。活動前客觀發現已填，四人當場補時間、實際分工、串接結果、審查與反思，最後附成果 merged PR。

若另外整理以前 #17 的活動，保留當時原始筆記與實際日期；不要把今天的計畫或成果填成當時做過的內容。共同 worksheet 由四人核對，Kelly 彙整交件。

### 兩場外部使用者測試

Kelly 整理設計發現，EM 協助找原始紀錄，ejejej19 將結果放進評估報告。先核對第 23 組 Week 12 紀錄與[第 07 組操作回饋](https://github.com/kellychen058/AI_in_the_loop/issues/26)，確認是兩場獨立的組外真人操作。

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
