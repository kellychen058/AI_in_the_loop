# Fresh clone 的 main 基準驗證

日期：2026-11-29，Asia/Taipei。執行者：Codex。
受測 main：`30114032e27788e3a710fed44fa08f4b2617f351`。
從 GitHub 新 clone 到獨立資料夾，沒有複用原 checkout 的 node_modules、.next 或 data。

| 檢查 | 實際結果 |
| --- | --- |
| `npm ci`（README 的 npm install 對應 lockfile 安裝） | PASS |
| `npm test` | 9 files passed；126 passed / 12 live-model skipped |
| `npm run typecheck` | PASS |
| `npm run build` | PASS |
| `npm run start -- --port 3092` | 啟動成功 |
| 雙分頁主流程 | 代理操作 PASS，詳下 |

## 代理瀏覽器主流程

全域 Playwright CLI，Chromium，兩個分頁共用本地資料、各自 sessionStorage persona。

1. Alice 在 UI 貼上 `Bob will review CP2 onboarding copy (2h, due Friday).`，Extract Drafts 產生 2h 草稿，標示 heuristic fallback，期限 2026-12-04。
2. Alice 選 Bob、送 v2；另一分頁切 Bob，看到 v2、Calendar locked。
3. Bob 按 Counter Terms，改 3h，附說明，再送 Counter v3；Alice 分頁收到 v3 與新工時，仍鎖定。
4. Alice 按 Sign & Unlock Calendar，v3 確認，寫入兩個工作區塊。
5. `/calendar` 顯示該任務的 span 與工作區塊；`/decisions` 顯示 Proposed → Counter-proposed → Confirmed → Calendar synced，保留各 actor 與 v2/v3。
6. 任務 id：`task-c66717c3-8361-432a-8ff6-4be34fc8221e`，位於本次專用 demo DB，未提交到 Git。

拒絕／改派另在 K2 的精確受測分支驗證，見 EM-HANDOFF。以上不宣稱有兩位真人參與。
favicon.ico 的 404 不影響主流程；未新增無關修正。

## 邊界

此 main 尚不含 M1、M2、E1、K1 等待整合的變更，**不是最終 merge day 後的驗證**。
所有 provider 測試均為本地 mock/fallback 或 mocked provider；12 個 live tests 沒有執行。
沒有使用真實外部日曆、正式帳號或 API keys。沒有建立／讀取／改寫憑證檔。

交件檢查工具在 `scripts/check-cp2-zip.py`；尚未取得真正最終 ZIP。

[Ledger 畫面截圖](main-ledger.png) 為上述專用 demo 的代理操作後畫面。
