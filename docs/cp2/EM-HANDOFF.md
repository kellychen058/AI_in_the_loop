# EM 的 CP2 交接

## 合併收尾（2026-11-29）

M1 #35、M2 #36 已合併，個人兩個實質程式 PR 已完成。#31、#38 兩個不同 PR 的正式實質 approval 已具備，#41、#42 亦已覆審。實際 steward 紀錄及後續已寫入本 PR 的 DECISIONS.md。

最新 main 的產品源碼組合已驗證：194 passed／12 live-only skipped、typecheck/build、代理瀏覽器通過。EJ 單元測試到件後，WS1 組合共 38 passed，EM 分支已交 Kelly。共同 WS1 PR、真人活動證據與最終 group ZIP 尚待團隊完成；以下較早段落的待辦保留歷史，不代表全都仍未做。

## 後續更新（2026-11-29）

以下原交接表與候選條目保留初次交付狀態。最新狀態請先讀本節與 CONTRIBUTIONS.md 的最新交接區。

- M1 已修 A→B→A／live-mode request identity，140 passed / 12 skipped，typecheck/build／代理瀏覽器通過，等待 Kelly 覆審。
- M2 已修 malformed HTTP error、成功 payload 工時與區塊一致性，新增真正點擊 Retry 的元件測試；162 passed / 12 skipped，typecheck/build／七類瀏覽器故障恢復通過，等待 Simon 覆核。
- K2 已正式 approval 且合併；D1 已開 PR #38，EM 已補實質審查。#38／#40 的作者回覆仍需接續。
- ZIP checker 已要求 evidence folder 有實際子檔、拒絕任意深度的 data/db.json；五項合成 ZIP regression 全通過。
- WS1 lifecycle tests 已推 `em/ws1-sync-capacity-tests`／`16a2148`，未修 main 時三項失敗，與 Kelly 修正及 Simon API tests 整合後共 29 passed。
- 本 PR 已將 EM 的實際 steward 回溯紀錄加入根目錄 DECISIONS.md，待隊友審查／合併；原文「未寫入」只描述首次交付。
- 第 23 組來源已核對 #39 的本組保存副本，仍缺對方原件／姓名／SHA；資料缺口與活動未驗證部分不自行補寫。
- CONTRIBUTORS.md 已含 EM，更新的是團隊新分工，不重複加人。

## 首次交付紀錄（歷史保留）

整理日期：2026-11-29，Asia/Taipei。帳號：**elvisdragonmao**。
本檔是 Codex 依 GitHub 與本次執行結果整理的交接草稿，供 EM 本人核對、定稿。
不代認真人理解、歷史參與時間或四人共同活動。

## 交付給 Kelly 的程式與審查

| 工作 | 成果 | 驗證／狀態 |
| --- | --- | --- |
| M1：共享預約更新後重算預覽 | [PR #35](https://github.com/kellychen058/AI_in_the_loop/pull/35)，`dfefef0731b0fe790045982c398b0293b5197458` | 131 passed / 12 skipped；typecheck、build、雙分頁瀏覽器通過；Draft，Kelly reviewer |
| M2：預覽錯誤、重試與容量文字 | [PR #36](https://github.com/kellychen058/AI_in_the_loop/pull/36)，`ed9c6c5` | 139 passed / 12 skipped；typecheck、build、四種故障與恢復、雙分頁通過；Draft，Simon reviewer |
| K2 審查 | [實質 COMMENT](https://github.com/kellychen058/AI_in_the_loop/pull/31#pullrequestreview-6101271444) | 獨立 worktree 的 18 個相關測試及 build 通過；另做實際瀏覽器驗證，見下方；不是本人 approval |
| D1 審查 | 待 Simon 開 PR | 本次尚無該 PR，不以審 main 的舊文件冒充已審 D1 |
| 四人證據 | [CONTRIBUTIONS.md](CONTRIBUTIONS.md)、[GitHub API 快照](github-evidence.json) | 附每個候選程式 PR、review 連結、缺口與 contributor graph 連結 |
| fresh clone 驗證 | [MAIN-VERIFICATION.md](MAIN-VERIFICATION.md) | 目前 main 基準通過；不是最終 merge day 之後的驗證 |
| 最終 ZIP 檢查 | [check-cp2-zip.py](../../scripts/check-cp2-zip.py) | 已備妥並驗證工具；目前未取得 Group11_CP2.zip，尚未檢查真正交件 |

## M1／M2 合併順序

1. EM 本人閱讀兩份 diff 和 PR 說明，確認 AI 產出的內容與採用理由，定稿後轉 Ready。
2. Kelly 審查 M1，作者回答／修改後再核准與合併。
3. M1 merge 後，將 M2 的 base 從 `em/cp2-m1-calendar-refresh` 改成 `main`，核對差異只剩 M2；若團隊 squash M1，需 rebase／處理 ancestry，不能把 M1 再算一遍。
4. Simon 審查 M2，確認 E1 更新後的 workload 卡片與本 strip「僅代表日曆空檔」說明一致；依回覆覆審、合併。
5. 最終 main 重跑全部測試、typecheck、build，以及 `PREVIEW_RECOVERY=1 node scripts/verify-calendar-preview.cjs`。

兩份 PR 都有程式與對應測試，是不同問題的修正；目前未合併，不能先填已滿足兩個 merged code PR。

## K2 瀏覽器驗證補充

受測 SHA `554c2bd5dad4e39f672bf3dd8b7711d2583e27f0`，獨立 worktree build／start。
Codex 使用 Chromium、Asia/Taipei，本地 mock/fallback，沒有真實模型或外部日曆。

- 以 API 準備 Alice 提案、Bob 拒絕的專用測試資料；這段不是宣稱真人按過。
- Alice 頁面先顯示 Bob 的 `LOCKED · DECLINED`。
- 透過 UI 改選 David：顯示 Awaiting，仍鎖定。
- 送出前改回 Bob：仍顯示 Declined。
- 再選 David 並透過 UI 送出：資料庫確認沒有本任務 calendar event，Bob 的拒絕仍存在。
- 第二頁切 David，按 Sign & Unlock Calendar：此後才有 David 的 booking，Bob 的拒絕仍存在。
- 結果 PASS。這是代理瀏覽器操作，不是兩位真人或 EM 已親自理解的證明。

## D1 到件時的實質審查項目

- 將 PR 的受測 commit、實際測試執行與案例 fixture 對齊，不只審排版。
- `CLAUDE.md`、`docs/PROMPT_CARD.md` 的命令、provider／fallback 宣稱與實際程式一致。
- 至少 10 個案例，有典型與邊界輸入及結果；同一失敗輸入有修正前／後與再測紀錄。
- 分清改 prompt 和 deterministic parser/filter；不能把 injection 過濾寫成純 prompt 改善。
- 12 個 opt-in live tests 的 skip 是未測，不能列成功。真實模型結果要有日期、精確模型、commit、命令與原始／處理後輸出。
- 審查後留下具體問題、作者回覆與覆審連結；本人的 approval 另行完成。

## DECISIONS／steward 候選紀錄（本人定稿後交 Kelly）

以下是本次工作可核對的事實，不是已完成的人類決策條目；**沒有代寫進 DECISIONS.md**。

- 日期：2026-11-29，本次紀錄日，不回填歷史活動日期。
- M1 選擇：以選定成員的 occupancy 內容作為 invalidation，並讓取消的 callback 不得發布結果。原因：輪詢產生新 array，但內容通常相同；單靠 abort 無法約束不理會取消的 transport。替代考量：每次輪詢都 refetch，會增加請求並閃動。PR #35。
- M2 選擇：用 alert + retry 表示預覽失敗，隱藏舊成功；把空檔與容量分開說明，沿用現有 workload 預算。原因：API 失敗不能繼續暗示成功；排得下不代表可承接更多工時。替代考量：保留上次成功畫面，但容易誤認仍有效。PR #36。
- 人類決策主導人／EM 本人保留或修改原因：待 EM 本人確認，不能由 commit 作者自動推定。
- K2 steward 工作：代理協助核對 diff、獨立重跑 18 項測試及瀏覽器流程，已留下實質 COMMENT；後續作者回覆、EM 本人 approval、合併與交接時間待補。不要把這段先填成已完成 CP2 approval。
- 交接：M1 → Kelly；M2 → Simon；K2 → Kelly 回覆、EM 本人覆審；最終紀錄 → Kelly 彙整。

規範依據：[AI-usage-guildline.md](../../AI-usage-guildline.md) 要求本人定稿與獨立真人理解；[CLAUDE.md](../../CLAUDE.md) 寫明 PR descriptions／DECISIONS entries are written/personalized by humans。

## 新版 WS1 共同活動

[PR #33 的現行 worksheet](https://github.com/kellychen058/AI_in_the_loop/blob/docs/cp2-walking-skeleton-plan/Walking_skeleton_發現與分工草稿.md) 新題目是 sync_failed 仍占工作容量。
EM 在四人活動中負責接受任務／同步失敗／恢復後的整合測試，並核對 Simon 的 route 測試。
活動前已確認環境能安裝、測試與建置；活動中的實作、非作者說明、共同串接與反思尚未執行，不提前填完成。

## 最終交件前仍須完成

- M1／M2 本人定稿、獨立 review 與 merge；E1、K1 等隊友工作完成並整合。
- K2 與 D1 兩次本人 approval 及實質討論；實際 steward 結果寫入 DECISIONS。
- 取得第 23 組原始測試紀錄，確認第二場獨立外部操作；#26 可作第 07 組來源。
- 四人 WS1 → 四人 merge day，填實際參與者、時段、commit、結果與未完成項目。
- merge day 後 fresh clone 最終 main，再與另一位真人完成主流程。
- Kelly 提供真正 Group11_CP2.zip 後，執行 ZIP checker，再讀解壓檔案與索引、核對最終 SHA；由 Kelly 上傳 E3 並保存成功證明。
