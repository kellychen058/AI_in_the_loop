# CP2 設計理由與使用者測試回應

整理：Kelly；Codex／代理協助對照既有資料，2026-11-29（Asia/Taipei）。本文件是現有設計及回饋的整理，不代表今天重新進行使用者測試，也不以程式作者推定歷史決策主導人。

對應合併版本：main `c102171`（2026-11-29 20:02，全部 CP2 程式、WS1、評估與證據 PR 已合併）。最終交件打包 SHA 將於最終潤飾 PR 合併後記於 `repository.txt` 與交件 README，避免文件為寫入自己的 commit SHA 而循環更新。

## 1 產品與核心流程

產品將「會議紀錄 → 可編輯任務草稿 → 容量檢查與指派 → 雙方確認 → 行事曆與決策紀錄」接成一條流程。目標是讓指派者與承接者看見同一份條件，能修改、拒絕及協商，再安排工作。AI 提供草稿和建議，人決定是否採用。

初始需求與互動理由記在 [2026-10-23 DECISIONS](DECISIONS.md)；實作方案記在 [issue #16](https://github.com/kellychen058/AI_in_the_loop/issues/16)。本文件補充它們如何對應實際回饋；不宣稱 CP1 的效率或衝突偵測目標已由本次資料證實。

## 2 主要互動選擇與取捨

| 選擇 | 設計目的與依據 | 替代方案與取捨 |
| --- | --- | --- |
| AI 草稿附來源句、產出模式與可編輯欄位 | 使用者能對照原文，分辨 heuristic／AI 建議和送出的 human-owned 提案。第 07 組確認可辨識、修改和刪除草稿 | 直接把抽取結果變成已指派任務會省操作，但缺少更正與確認機會；此取捨是本次整理，不代表保存了當年的方案表決 |
| 同一版本必須經指派者與承接者確認 | 工時、期限或人選變動後重新協商，避免舊同意被沿用；初始 DECISIONS 已定義。第 07 組完成拒絕、改派、簽署後排程 | 單方指派即排程較快，但無法表達承接者的拒絕或反提案 |
| 容量數字與日曆預覽分別呈現 | `workload.ts` 計算可承接的工時預算；scheduler 找工作日空檔。兩者回答不同問題，不能用「排得下」暗示「未超載」 | 只顯示成功預覽會隱藏容量不足；第 07 組實際遇到同頁超載又 fits cleanly，促成 E1／M2 的修正安排 |
| 保留拒絕原因與條件，但標示要對應人選 | 拒絕歷史協助避免重複提出同條件；新候選人不應承受上一人的 Declined 標籤。第 07 組回饋對應 K2 | 每次換人都清掉歷史會遺失協商脈絡；沿用整個任務 rejected 又會誤標新的人 |
| 舊 AI 建議需隨條件失效 | 使用者改工時、期限、人選或收到拒絕後，舊建議不再代表目前條件。第 07 組看見 Bob 拒絕後仍建議 Bob，對應 K1（#41） | 保留舊建議而不標過期容易讓使用者誤用；自動重新呼叫模型會增加請求，本輪（K1 #41）採先使舊建議失效、需重新取得 |
| 同步失敗保留確認狀態並提供恢復 | 已確認的工作承諾不應因外部同步失敗消失。現有 adapter 有 retry；WS1（#43）已修正 sync_failed 工時漏算 | 把同步失敗視為沒有工作會錯估可用容量。WS1 是程式檢查發現，並非宣稱外部使用者已測出 |
| 本地共享狀態、persona 切換、內建行事曆及 `.ics` | #16 記錄這是降低示範環境與外部整合負擔的選擇；兩分頁可以測雙方流程 | 真實登入與 Google／Outlook 串接較接近部署環境，但本次未驗證；persona 是原型角色切換，不能當成正式身份驗證 |
| 模型不可用時清楚標示 fallback | #16 規劃離線可跑；第 07 組看到無模型提示、錯誤輸入回饋與來源標籤 | 隱藏 fallback 會讓人把規則結果當成真實模型表現。預設離線測試不能證明 live provider 品質 |

## 3 兩場外部測試與設計回應

完整來源與缺項在 [user-testing/README.md](user-testing/README.md)。第 23 組資料為本組保留的 Lab worksheet，尚缺對方原始 Google Docs 連結及精確操作資訊；第 07 組資料為對方自行發表的 issue。兩者的證據詳細程度不同，不能把缺的資料補成已知。

| 場次 | 可追溯的操作／發現 | 回應與目前狀態 |
| --- | --- | --- |
| 11/23，第 23 組 | 本組 worksheet 記載對方現場操作分派、拒絕／接受及行事曆，mock／fallback；另記互評時有人詢問簽署／解鎖意義及週曆入口，未記詢問者。收到的三項主要 findings 是貢獻、決策與 AI 證據不足 | 保留明確確認與 AI 來源標示；規劃用無提示操作測試檢查簽署與導航是否好懂，尚無新一輪真人結果。協作／證據問題分別追蹤 #27、#28、#29，不能把它們當作已完成 UI 改善 |
| 11/24，第 07 組，main `6db7cc7` | 10h Payment API 任務卻推薦只有 5h 容量的 David；預覽仍顯示 fits cleanly；Bob 拒絕後 David 被標 Declined；AI 框仍建議 Bob。可完成整條協商與排程流程，但 dependency chips、指定人名與建議間的關係不清楚 | E1 #32（候選容量與等待／失敗防護）、K2 #31（人選拒絕標示）、K1 #41（舊 AI 建議失效）、M1 #35（跨分頁日曆預覽刷新）與 M2 #36（區分空檔與容量、預覽失敗重試）均已合併至 main。dependency chips、原文指定人名提示與超載 override 仍是未處理的後續項目，未混稱已修 |

## 4 整合狀態、已有驗證與尚未驗證

截至 `main` `c102171`（2026-11-29），所有本輪 CP2 程式、WS1、評估與證據 PR 均已合併；舊題目 `#40`（retry 操作人權限驗證）已改由 `#43` 取代並**未合併關閉**（分支保留作歷史紀錄，權限驗證列為 Phase 3 待辦）。

| 交付項／PR | 合併 commit | 實際狀態與驗證重點 |
| --- | --- | --- |
| K2 [#31](https://github.com/kellychen058/AI_in_the_loop/pull/31)（Kelly） | `d5054c0` | 已合併；EM 審查並 approve（`554c2bd`）。代理瀏覽器驗證 Bob Declined → David Awaiting → Bob Declined，David 接受前無新 booking，接受後寫入且保留 Bob 歷史 |
| Design [#39](https://github.com/kellychen058/AI_in_the_loop/pull/39)（Kelly） | `af6ded9` | 已合併；整理設計理由、第 23 組本組保存 worksheet 與第 07 組 issue 來源，以及 Kelly steward 紀錄 |
| D1 [#38](https://github.com/kellychen058/AI_in_the_loop/pull/38)（Simon） | `6b3e3f9` | 已合併；EM 覆審並 approve（`f30b7d0`）。提供 13 案例 prompt suite 與記錄回覆 replay 測試（12/12 invariants pass），並明確區分 replay 與直接向 provider 發送 HTTP 請求的限制 |
| E1 [#32](https://github.com/kellychen058/AI_in_the_loop/pull/32)（ejejej19） | `5cfbaa1` | 已合併；針對 Kelly Request changes 修正改工時後等待／失敗沿用舊容量推薦（`c6777a1`），經 Kelly 覆審 approve |
| K1 [#41](https://github.com/kellychen058/AI_in_the_loop/pull/41)（Kelly） | `25afe1c` | 已合併；依 E1 → K1 順序整合（`725b885`），獲 Simon 與 EM 實質審查 approve；驗證舊 AI 建議失效與亂序回應阻擋 |
| M1 [#35](https://github.com/kellychen058/AI_in_the_loop/pull/35)（EM） | `a1d5b97` | 已合併；修正 2h → 3h → 2h 請求輪次重用問題（`db9b3b1`）與 main jsdom 版本一致，獲 Kelly approve，代理雙分頁與 A→B→A 驗證通過 |
| M2 [#36](https://github.com/kellychen058/AI_in_the_loop/pull/36)（EM） | `f53ee0b` | 已合併；在 M1 合併後重指 base 至 main，獲 Simon approve（`08c3e16`）；代理驗證七種預覽異常與 Retry 恢復及空檔／容量提示 |
| Eval [#42](https://github.com/kellychen058/AI_in_the_loop/pull/42)（Simon） | `7103c55` | 已合併；獲 EM 覆審 approve（`63288df`），如實區分第 07 組／第 23 組證據界線並將 80%／25% 量化目標標示為 Unmeasured |
| Contributions [#37](https://github.com/kellychen058/AI_in_the_loop/pull/37)（EM） | `a9ba780` | 已合併；獲 Simon approve（`5dd82e6`），包含 `CONTRIBUTORS.md`、`docs/cp2/CONTRIBUTIONS.md`、ZIP 檢查腳本 `scripts/check-cp2-zip.py` 與 steward 紀錄 |
| WS1 [#43](https://github.com/kellychen058/AI_in_the_loop/pull/43)（四人共同） | `643ea68` | 已合併；以 `--no-ff` 保留 Kelly（`c173fa0`）、EJ（`0b72063`）、EM（`16a2148`）、Simon（`143821d`）四筆 commit（`dd4d9d1`），Simon approve 並合併；38 項容量與失敗恢復測試全過 |
| WS1 plan [#33](https://github.com/kellychen058/AI_in_the_loop/pull/33)（Kelly） | `e4f0fe2` | 已合併；CP2 時序分工與 WS1 操作稿已連結實作結果 PR #43 |
| Merge plan [#34](https://github.com/kellychen058/AI_in_the_loop/pull/34)（ejejej19） | `c102171` | 已合併；在 `DECISIONS.md` 記錄實際合併順序、四處衝突處理、整合驗證結果與 Simon steward 交接 |
| 舊題目 [#40](https://github.com/kellychen058/AI_in_the_loop/pull/40)（ejejej19） | 未合併關閉 | 原 retry 操作人權限驗證範圍已由 `#33`／`#43` 取代，保留分支作歷史紀錄，避免出貨缺配套檢查的半成品 |

- **整合後 `main` 自動化驗證（`e4f0fe2`／`c102171` 相同程式碼樹）：** `npm test` **18/18 test files passed（211 passed / 12 skipped / 0 failed）**、`npm run typecheck`（`tsc --noEmit`）通過、`npm run build`（`next build`）通過；EM 於 `7103c55` 以代理瀏覽器驗證跨分頁、A→B→A 與七種日曆預覽恢復（`e4f0fe2`／`c102171` 僅增補 `#37` 證據文件、`#43` 容量引擎修正與測試及 `#33`／`#34` 文件，未更動 UI 元件）。
- **尚未驗證與證據界線：** 上述瀏覽器與整合測試屬代理執行證據，並非修正後新一輪組外真人使用者測試；12 項 `RUN_LIVE_LLM_TESTS=1` 直接對外部 provider 發送 HTTP 請求的測試因無 API key 維持 skipped；Google／Outlook 外部日曆與正式身分驗證未實作；目前沒有修正後的外部真人完成率、耗時或衝突率量測數據。

## 5 最終核對與交件索引

- 完整合併順序、衝突處理、各成員 code steward 紀錄與整合後測試輸出詳見 [DECISIONS.md](DECISIONS.md) 與 [docs/cp2/CONTRIBUTIONS.md](docs/cp2/CONTRIBUTIONS.md)。
- 外部測試原始資料與缺項說明（包含第 23 組尚缺原 Google Docs 連結與精確操作資訊）見 [user-testing/README.md](user-testing/README.md)；中期評估與未量測項目見 [evaluation-report.md](evaluation-report.md)。
- 最終交件打包來源 SHA、受測程式 SHA 與 GitHub repo URL 統一記錄於 `repository.txt` 與交件 README（由最終打包步驟寫入並經 `scripts/check-cp2-zip.py` 結構檢查）。
