# CP2 四人貢獻證據

## 合併收尾更新（2026-11-29）

- EM 的 #35、#36 現均已合併，兩個實質程式 merged PR 已有 GitHub 證據。#35 在 Kelly approve 後整合；#36 在 Simon approve、M1 已合併且 base 改 main 後整合。
- #31、#38 兩個不同 PR 均有 EM 正式 approval 與實質內容；#41／#42 亦已覆審並合併。重複 approval 不再算一次。
- 本 PR #37 已獲 Simon approve，保留 Kelly／EM 兩份 steward 紀錄並解決 main 更新造成的衝突；已審查的 ZIP guards 行為未改。
- 合併後產品組合：194 passed／12 live-only skipped，typecheck/build、Chromium cross-tab、A→B→A、七類 Retry recovery 通過。
- WS1 四人分支獨立組合已增為 38 passed；EM 測試已交付，shared PR／實際共同活動仍由團隊紀錄。
- 下方狀態與 JSON 依各自時間保留歷史；本節及 PR merge 紀錄為後續依據。真正 Group11_CP2.zip 尚未收到，不把 EM 包當成最終提交。

## 最新交接狀態（2026-11-29 後續核對）

原 `github-evidence.json` 與下方表格保留首次抓取時的歷史狀態，不能當成現在的未完成清單。另附 [後續遠端快照](github-current-2026-11-29.json)，有獨立抓取時間；本文件修正本身不可能出現在提交前的遠端快照中。

- #31 已合併；EM 的 approval 已有實質補記。#38／#40 也已補記，#38 的作者回覆與 #40 的範圍／service 問題仍待處理。重複 approval 不重複計數。
- M1 #35 已推 request-ID 修正 `db9b3b1`，等待 Kelly 覆審；M2 #36 已推 `08c3e16`，等待 Simon 覆核，仍須先合併 M1。兩者尚不能算已合併程式 PR。
- D1 #38 已開，EM 已讀文件、prompt 證據及測試並補實質 review；不再列成尚無 PR。
- 第 23 組本組保存 worksheet 已於 #39 提供；有現場操作記載，但對方原 Google Docs、個別姓名、受測 SHA 仍缺，不能一概寫未找到來源或假稱完整。
- 新 WS1：EM 整合測試 `16a2148` 已推分支，與 Kelly `c173fa0`、Simon `143821d` 在獨立 checkout 共 29 tests passed；共同活動紀錄仍由實際參與者填。
- 本次 steward 回溯紀錄已新增至本 PR 的 DECISIONS.md；不是還只存在候選草稿，也不是已合併 main。

## 首次快照（歷史保留）

核對時間：2026-11-29T11:46:31+08:00。來源為 GitHub API 的公開 PR、files、reviews、inline comments 與 contributors；完整快照見 [github-evidence.json](github-evidence.json)。這是當時狀態，合併前必須重新整理。

判定方式：含 `src/` TypeScript／TSX／CSS 實質改動的已合併 PR 列為程式 PR 候選，最後由真人確認內容；僅文件、設定不列。approval 要有非空白本文或同次 inline comment；COMMENTED、CHANGES_REQUESTED、作者自己留言均不列入 approval。文字存在不自動證明真人理解。

| 成員 | 已合併程式 PR | 程式 PR 待辦 | 有文字的 APPROVED 候選 | 狀態 |
| --- | --- | --- | --- | --- |
| kellychen058 | 0 | [#31](https://github.com/kellychen058/AI_in_the_loop/pull/31) | 0 | 程式 0/2；有內容 approval 0/2（待真人核對） |
| ejejej19 | [#21](https://github.com/kellychen058/AI_in_the_loop/pull/21) | [#32](https://github.com/kellychen058/AI_in_the_loop/pull/32) | [#24 review](https://github.com/kellychen058/AI_in_the_loop/pull/24#pullrequestreview-6021236916), [#23 review](https://github.com/kellychen058/AI_in_the_loop/pull/23#pullrequestreview-6021229612), [#17 review](https://github.com/kellychen058/AI_in_the_loop/pull/17#pullrequestreview-6016779009) | 程式 1/2；有內容 approval 3/2（待真人核對） |
| SimonLiu423 | [#25](https://github.com/kellychen058/AI_in_the_loop/pull/25), [#24](https://github.com/kellychen058/AI_in_the_loop/pull/24), [#23](https://github.com/kellychen058/AI_in_the_loop/pull/23), [#22](https://github.com/kellychen058/AI_in_the_loop/pull/22), [#20](https://github.com/kellychen058/AI_in_the_loop/pull/20), [#19](https://github.com/kellychen058/AI_in_the_loop/pull/19), [#18](https://github.com/kellychen058/AI_in_the_loop/pull/18), [#17](https://github.com/kellychen058/AI_in_the_loop/pull/17) | — | 0 | 程式 8/2；有內容 approval 0/2（待真人核對） |
| elvisdragonmao | 0 | [#36](https://github.com/kellychen058/AI_in_the_loop/pull/36), [#35](https://github.com/kellychen058/AI_in_the_loop/pull/35) | 0 | 程式 0/2；有內容 approval 0/2（待真人核對） |

## Review 與 steward 可追溯連結

- **kellychen058 / #34 / CHANGES_REQUESTED**：[review](https://github.com/kellychen058/AI_in_the_loop/pull/34#pullrequestreview-6099613767)。E1 → K1、M1 → M2 的相依順序，以及由非 steward 的 EM 做 fresh-clone 驗證，安排是合理的。活動結果先留白也正確。 這次先請同步更新 WS1：我剛把 #33 的題目改成「同步失敗的已確認任務仍應占用工作容量」，所以這份計畫的題目、分支和檔案清單需要一起更新，不再做
- **kellychen058 / #32 / CHANGES_REQUESTED**：[review](https://github.com/kellychen058/AI_in_the_loop/pull/32#pullrequestreview-6099567312)。這次先請補一個動態改工時的情境，補完再確認 approval。 篩選邏輯有沿用 `getBlockingRejections`，同一份有效容量資料下，超載／仍受拒絕限制的人會排除，`ok` 也會排在 `near_capacity` 前面，這部分符合 E1 的方向。 審查版本：`675956f9289
- **elvisdragonmao / #31 / COMMENTED**：[review](https://github.com/kellychen058/AI_in_the_loop/pull/31#pullrequestreview-6101271444)。EM 審查（Codex 協助執行；不是本人已親自操作的聲明） 受測 commit：`554c2bd5dad4e39f672bf3dd8b7711d2583e27f0`。我在獨立 worktree 重跑 `npm test -- --run tests/handshake-strip.test.ts 
- **ejejej19 / #24 / APPROVED**：[review](https://github.com/kellychen058/AI_in_the_loop/pull/24#pullrequestreview-6021236916)。Ran it locally: tests (93), typecheck and build pass. Non-PMs are redirected to /inbox, and the check-in shows up in Carol's Inbox. Three points: Dele
- **ejejej19 / #23 / APPROVED**：[review](https://github.com/kellychen058/AI_in_the_loop/pull/23#pullrequestreview-6021229612)。Ran it locally: tests (109), typecheck and build all pass, and it merges cleanly with #24. Checked the calendar as Carol: the span strip and the deadl
- **SimonLiu423 / #17 / COMMENTED**：[review](https://github.com/kellychen058/AI_in_the_loop/pull/17#pullrequestreview-6016766237)。
- **SimonLiu423 / #17 / COMMENTED**：[review](https://github.com/kellychen058/AI_in_the_loop/pull/17#pullrequestreview-6016766762)。
- **ejejej19 / #17 / APPROVED**：[review](https://github.com/kellychen058/AI_in_the_loop/pull/17#pullrequestreview-6016779009)。Ran it locally: npm ci, npm test (7/7), tsc --noEmit and npm run build all pass with zero env vars; /api/state, /api/demo/reset and all 4 routes work.

## 首次快照當時的缺口（不代表現在狀態）

- Kelly 的 #18–#22、#25 等歷史空白 approval 不當作有內容的 review；本次 #32／#34 的 CHANGES_REQUESTED 有實質內容，但不算 APPROVED。
- EM 的 K2 #31 是 Codex 協助的 COMMENT，附獨立 worktree 18 個測試結果與建議；不是本人已完成 approval，後續需作者回覆及 EM 本人理解確認。
- M1 #35、M2 #36 是實質程式 PR，但目前 Draft／未合併，不能算已達兩個 merged PR。M2 疊在 M1 上，應先合併 M1，再更新 M2 base 並覆驗。
- 截止本快照未找到 D1 PR；待 Simon 開 PR 後由 EM 核對文件、prompt 與測試證據。
- main 的 DECISIONS.md 目前僅兩筆原紀錄，不能以 PR 作者或 reviewer 推定歷史 steward／決策領導。待本人定稿的 EM 紀錄見 [EM-HANDOFF.md](EM-HANDOFF.md)。

## Contributor graph

- [GitHub contributor graph](https://github.com/kellychen058/AI_in_the_loop/graphs/contributors)：依預設分支統計，未合併分支尚不反映在圖中。
- API contributors 是 commit 統計，不等於個人程式 PR 或 review 數；快照保留原計數，未重新歸屬他人的歷史工作。

## 首次查找外部資料的紀錄（後續已由 #39 補來源）

- [第 07 組 Week 12 回饋 issue #26](https://github.com/kellychen058/AI_in_the_loop/issues/26)：記載 2026-11-24、main `6db7cc7`、四位組外操作成員、兩輪觀察、mock/fallback 模式與實際流程。可供 Kelly 整理一場外部測試及設計回應。
- 本次查完 repo 全部 issue／PR 與目前計畫，沒有找到第 23 組的原始操作紀錄；這是本次搜尋範圍內未取得，不表示該活動不存在。請提供原始 worksheet／連結／日期／參與者與版本後再確認第二場；不可把 #26 的兩輪自動當成兩場獨立測試。
- #33 的 WS1 worksheet 是活動計畫，實際時間與結果仍留白，不能算成已完成活動。
