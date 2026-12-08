# CP2：EM 交接材料索引

2026-11-29。新增更新請先讀 CONTRIBUTIONS.md 的最新狀態；原 JSON 為歷史快照，github-current-2026-11-29.json 為後續抓取。

這份材料是 EM 負責部分的工作包，不是全組最終 Group11_CP2.zip。

- [EM-HANDOFF.md](EM-HANDOFF.md)：程式 PR、審查、候選決策／steward 事實、接續工作與未完成事項。
- [CONTRIBUTIONS.md](CONTRIBUTIONS.md)：四人 merged code PR、實質 approval、review 與 contributor graph。
- [github-evidence.json](github-evidence.json)：標明抓取時間、main SHA 與完整候選證據的公開 API 快照。
- [MAIN-VERIFICATION.md](MAIN-VERIFICATION.md)：fresh clone main 的測試、啟動與雙分頁協商流程；不是最終整合驗證。
- [m1-browser-result.json](m1-browser-result.json)、[m2-browser-result.json](m2-browser-result.json)、[k2-browser-result.json](k2-browser-result.json)：本次代理瀏覽器的原始結果。
- [main-build.log](main-build.log)、[m2-build.log](m2-build.log)：正式建置輸出。
- [main-ledger.png](main-ledger.png)：fresh clone 主流程完成後的紀錄畫面。
- [ZIP checker](../../scripts/check-cp2-zip.py)：收到 Kelly 的真正交件 ZIP 後執行。

## 原型程式與重現

原型在同一 repo 的根目錄。M1 在 PR #35；M2 在 PR #36，base 為 M1，應按順序整合。
對應分支各有 docs/M1-VERIFICATION.md 或 docs/M2-VERIFICATION.md、測試及瀏覽器重跑腳本。

```sh
npm ci
npm test
npm run typecheck
npm run build
npm run start -- --port 3091
# 另開 terminal；M2 分支，需已有全域 playwright：
PREVIEW_RECOVERY=1 node scripts/verify-calendar-preview.cjs
```

## 真正交件 ZIP 到件後

```sh
python3 scripts/check-cp2-zip.py /path/to/Group11_CP2.zip
```

工具會讀 CRC、檢查預期材料及排除檔案，再解壓到新的暫存資料夾，顯示位置供閱讀。
若團隊採用別的檔名／資料夾，依交件 README 調整 required paths，再逐份核對；不能只憑工具 PASS 當作內容完整。
工具已用三份合成 ZIP 驗證：結構齊全通過、缺 evaluation-report 被擋、含 .env.local 被擋。
合成 ZIP 只驗證工具，不當成真正交件或完成紀錄。

還要人工閱讀：十項交付物索引、最終 commit 一致、兩場獨立外部真人操作、prompt 案例與實際結果、
四人活動、每人程式 PR／approval／steward、內部與外部連結。最後 Kelly 上傳 E3 並留成功證明。

## 資料與規範界線

未讀寫 API keys 或憑證檔；不打包 node_modules、.next、.env.local 或本地 demo DB。
所有測試明確標出代理執行與 live-model skips。既有 PR 說明已由本人在對話確認並轉 Ready；本輪修正與 steward 補記已揭露 AI 協助，
仍依獨立 reviewer 覆審及實際協作紀錄判定整合狀態，不用代理結果代認真人活動。

ZIP checker 後續回歸：`python3 scripts/test-cp2-zip.py`，五項測試通過，包含同名一般檔案、空資料夾及任意深度 demo DB 都不得在解壓前通過。

- [FOLLOWUP-VERIFICATION.md](FOLLOWUP-VERIFICATION.md)：本輪修正的受測 commit、乾淨 clone、回歸結果與尚待整合項目。
