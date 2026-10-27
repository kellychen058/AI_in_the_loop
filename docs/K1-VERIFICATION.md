# K1：過期 AI 建議與晚回應驗證

日期：2026-11-29，Asia/Taipei。執行者：Codex。這是代理執行的元件與瀏覽器檢查，不是 Kelly 本人手動測試或外部使用者測試。

## 範圍與相依關係

K1 分支：`kelly/cp2-k1-stale-suggestions`，由 E1 #32 的 `675956f92894f17676191e870b3317b718258cb8` 切出。E1 尚待作者修正，因此 K1 可先審查自己的差異，不能先合併進 E1 分支或 main。E1 整合後，將更新接入 K1、核對與 main 的差異並重跑驗證，再合併 K1。

本次只修改 `TaskContract` 的 AI suggestion 狀態與請求生命週期，沒有改容量候選篩選、後端權限、prompt 或模型解析。`jsdom` 為開發測試依賴，讓實際元件在 Vitest 中掛載；JSX automatic 設定與 K2 #31 相同，合併時保留一次即可。

## 行為

- 工時、期限、人選、標題、說明等條件改變，舊建議清除；改回原值不讓舊結果重新出現。
- 同一任務的服務端資料或拒絕紀錄改變，也使舊建議與進行中的請求失效。內容相同的輪詢不失效。
- 取消請求之外，回應還要符合本輪請求及目前條件；舊成功／錯誤不能套用人選或期限，也不能清掉新請求的 loading。
- 最新有效建議仍依既有操作帶入人選和期限；說明對應套用後的條件，不因自己的帶入動作立即消失。
- 當次網路錯誤顯示可重試訊息，解除 busy；卸載元件時取消待處理請求。

## 指令與觀察結果

```bash
npm ci
npm test -- tests/task-contract-suggestion.test.ts
npm test
npm run typecheck
npm run build
```

| 驗證 | 結果 |
| --- | --- |
| 修改前最初 12 個新元件案例 | 11 failed／1 passed，另有 2 個未捕捉的網路 rejection；不把這份輸出當成乾淨測試通過 |
| 修改後元件案例 | 13 passed，包含後加的 A→B→A 多請求倒序回傳案例 |
| 最終全部測試 | 11 files passed；145 passed／12 opt-in live-model skipped |
| Typecheck／build／diff check | PASS |
| 代理 Chromium，Asia/Taipei | 下列操作 PASS；無 page errors |

元件測試掛載真實 `TaskContract`、模擬 fetch；只替換 MiniCalendarStrip，以隔離它自己的請求。延遲的 mock 刻意忽略 AbortSignal，驗證防護不僅依賴取消網路。它不驗證真實模型建議品質。

## 瀏覽器可重做步驟

在一次性本地 demo 啟動 build 後的 app，建立 Alice 指派 Bob 的 2h 草稿、期限選未來工作日。測試過程攔截 `/api/tasks/suggest`，提供可辨識的固定建議，無真實模型呼叫。

1. 取得建議 David 的成功回應：人選帶入 David，建議說明保持可見。
2. 將工時改為 10h：舊建議消失。
3. 再要求建議，延遲這次回應；改成 12h：舊請求失效，可再次要求建議。
4. 讓新請求成功後才釋放舊回應：新說明仍保留，舊說明不出現。瀏覽器會取消舊請求；忽略取消仍不可覆蓋的路徑由元件測試驗證。
5. 手動改選另一個人：最新建議也清除。

實際瀏覽器結果使用本地專用資料，不重設其他人的資料。完整原始 log、腳本及 before／after 輸出保留在 Kelly 工作區的 `CP2_K1_verification/`；本 PR 不提交本地資料庫或環境檔。

## 交接

Simon 審查 K1：重點看不同請求輪次、條件變動、服務端拒絕，以及有效建議帶入後仍可見。Kelly 回覆／修正。受測程式對應提交本文件的 commit（完整 SHA 記在 PR）；最終 main 的整合驗證另做。

E1 的「舊 workload 結果仍被推薦」仍由 ej 在 #32 處理。本次通過不代表該問題已修好。沒有宣稱 WS1、merge day 或最終交件已完成。
