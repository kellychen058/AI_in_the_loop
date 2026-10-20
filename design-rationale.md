# CP2 設計理由與使用者測試回應

整理：Kelly；Codex 協助對照既有資料，2026-11-29（Asia/Taipei）。本文件是現有設計及回饋的整理，不代表今天重新進行使用者測試，也不以程式作者推定歷史決策主導人。

目前已合併版本：main `d5054c04a3828502dba03783f751748c8a2e979a`（11/29 17:16，K2 #31 已合併）。這是中途整合版本，不是最終交件版本。最終驗證的程式 SHA 與打包來源 SHA 將記在交件 README，避免文件為寫入自己的 commit SHA 而無限更新。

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
| 舊 AI 建議需隨條件失效 | 使用者改工時、期限、人選或收到拒絕後，舊建議不再代表目前條件。第 07 組看見 Bob 拒絕後仍建議 Bob，對應 K1 | 保留舊建議而不標過期容易讓使用者誤用；自動重新呼叫模型會增加請求，本輪計畫先使舊建議失效，需重新取得 |
| 同步失敗保留確認狀態並提供恢復 | 已確認的工作承諾不應因外部同步失敗消失。現有 adapter 有 retry；WS1 計畫修正 sync_failed 工時漏算 | 把同步失敗視為沒有工作會錯估可用容量。WS1 是程式檢查發現，並非宣稱外部使用者已測出 |
| 本地共享狀態、persona 切換、內建行事曆及 `.ics` | #16 記錄這是降低示範環境與外部整合負擔的選擇；兩分頁可以測雙方流程 | 真實登入與 Google／Outlook 串接較接近部署環境，但本次未驗證；persona 是原型角色切換，不能當成正式身份驗證 |
| 模型不可用時清楚標示 fallback | #16 規劃離線可跑；第 07 組看到無模型提示、錯誤輸入回饋與來源標籤 | 隱藏 fallback 會讓人把規則結果當成真實模型表現。預設離線測試不能證明 live provider 品質 |

## 3 兩場外部測試與設計回應

完整來源與缺項在 [user-testing/README.md](user-testing/README.md)。第 23 組資料為本組保留的 Lab worksheet，尚缺對方原始 Google Docs 連結及精確操作資訊；第 07 組資料為對方自行發表的 issue。兩者的證據詳細程度不同，不能把缺的資料補成已知。

| 場次 | 可追溯的操作／發現 | 回應與目前狀態 |
| --- | --- | --- |
| 11/23，第 23 組 | 本組 worksheet 記載對方現場操作分派、拒絕／接受及行事曆，mock／fallback；另記互評時有人詢問簽署／解鎖意義及週曆入口，未記詢問者。收到的三項主要 findings 是貢獻、決策與 AI 證據不足 | 保留明確確認與 AI 來源標示；規劃用無提示操作測試檢查簽署與導航是否好懂，尚無新一輪真人結果。協作／證據問題分別追蹤 #27、#28、#29，不能把它們當作已完成 UI 改善 |
| 11/24，第 07 組，main `6db7cc7` | 10h Payment API 任務卻推薦只有 5h 容量的 David；預覽仍顯示 fits cleanly；Bob 拒絕後 David 被標 Declined；AI 框仍建議 Bob。可完成整條協商與排程流程，但 dependency chips、指定人名與建議間的關係不清楚 | E1 #32 處理候選容量；K2 #31 修正人選拒絕標示；K1 #41 已實作並獲 Simon approve，待 E1 整合後更新 base、重測再合併；M2 #36 區分空檔與容量。dependency chips、原文指定人名提示與超載 override 仍是待處理項目，未混稱已修 |

## 4 已有驗證與尚未驗證

- K2 #31：已於 11/29 17:16 合併；EM 在精確 commit `554c2bd` 的 [review](https://github.com/kellychen058/AI_in_the_loop/pull/31#pullrequestreview-6101295274) 回報代理瀏覽器驗證：Bob Declined → David Awaiting → 改回 Bob Declined；David 接受前無新 booking，接受後才寫入，Bob 歷史保留。這是作者／reviewer 提供的代理證據，不是新的外部真人測試。
- K1 [#41](https://github.com/kellychen058/AI_in_the_loop/pull/41)：實作已推 `42ec0f9`；[Simon 實質審查與 approval](https://github.com/kellychen058/AI_in_the_loop/pull/41#pullrequestreview-6102182758)。Codex 在 E1 基底上執行 145 passed／12 skipped、typecheck、build 及 Chromium 情境通過；尚未驗證最終 main 的組合，不把它當作修正後外部真人測試。
- E1 #32：Kelly 的 [審查](https://github.com/kellychen058/AI_in_the_loop/pull/32#pullrequestreview-6099567312) 找到改工時後等待／失敗仍顯示舊容量推薦；現為 Request changes，不能寫成修正完成。
- M1 #35、M2 #36：EM 已提供測試及瀏覽器證據。M1 交 Kelly、M2 交 Simon 審查；未合併前不算最終產品已改善。
- D1 #38：Simon 已提交 prompt suite 結果及記錄回覆的 replay 測試；EM 已 approve，但目前留言只有 LGTM，仍需補具體核對內容。記錄模型回覆的 replay 和直接向 provider 發送 HTTP 請求不同；本文件不替 D1 認證模型版本或 live 可靠性。
- WS1、最終雙人驗證與 merge day 尚需實際進行。最終整合後要重跑主流程；目前沒有可用的修正後外部真人完成率、耗時或滿意度數據。

## 5 交件前核對

1. 更新本文件的已合併修正與未完成項目；交件 README 記錄最終受測程式 SHA、打包來源 SHA 與驗證結果。
2. 核對第 23 組資料，補可取得的原始回饋、外部參與者及版本；若不足以支撐第二場測試，實際補做並另記日期。
3. 將經實際決策者確認的理由和 steward 結果併入 DECISIONS；參考 [Kelly 交接](docs/cp2/KELLY-HANDOFF.md)。
4. 原型來源與限制、兩場紀錄、評估報告要一致；不把代理測試當成組外真人操作。
