# Kelly：設計與 steward 交接

整理日期：2026-11-29，Codex 協助整理。這份是可核對的事實與候選紀錄；不是代替本人確認，也不是已完成四人活動。

## 本次可交付

- [設計理由](../../design-rationale.md)：既有互動選擇、來源、取捨及實際回饋對照。
- [兩場外部來源](../../user-testing/README.md)：補入原本只在 Kelly 本機的第 23 組 worksheet；第 07 組以對方 issue 為依據。缺項已保留。
- K2 #31：EM 已有實質 COMMENT 與正式 approval，Kelly 先前已回覆；11/29 17:16 合併，merge commit `d5054c04a3828502dba03783f751748c8a2e979a`。
- K1 #41：已完成實作，Simon 已 approve。依最新團隊安排保留 E1 → K1；E1 合併後更新 base 為 main、確認 diff 與 K2 的 JSX 設定、重跑測試，再合併。現在仍不可合入 E1 分支。
- WS1：按 #33 現行 worksheet 留在共同時段；不把事前閱讀或這次文件整理當成活動完成。

## 已整理進 DECISIONS 的審查事實

本次 E1、merge plan、M1 與貢獻文件的審查已整理至 [DECISIONS.md](../../DECISIONS.md) 的「2026-11-29 — Kelly：CP2 steward 審查與交接（進行中）」。它保留目前 review 狀態，不先標成 approval／merge 完成。

| 工作 | 實際發現／處理 | 交接與完成限制 |
| --- | --- | --- |
| E1 #32，Kelly 審查，Codex 執行測試 | 同一份容量資料的候選篩選合理；改工時後等待／失敗會沿用舊容量推薦。[Request changes](https://github.com/kellychen058/AI_in_the_loop/pull/32#pullrequestreview-6099567312) | ej 修正→Kelly 覆審；尚非 approval |
| merge plan #34，Kelly 審查 | WS1 舊權限題目、K2／D1 檔案清單及事前／事後紀錄需更新。[Request changes](https://github.com/kellychen058/AI_in_the_loop/pull/34#pullrequestreview-6099613767) | ej 更新→Kelly 覆審；尚非 approval |
| K2 #31，EM 審查 | EM 提供 18 測試和代理瀏覽器流程，未發現阻擋問題；Bob 歷史保留，新人接受前不排程 | Kelly 已回覆，EM 已正式 approve，#31 已合併；代理操作的執行歸屬不變 |

- M1 #35：[實質 COMMENT](https://github.com/kellychen058/AI_in_the_loop/pull/35#pullrequestreview-6101396642)。獨立 worktree 的 131 passed／12 skipped、typecheck、build、雙分頁驗證通過。未發現阻擋性程式問題；請 EM 補全域 Playwright／Chromium 安裝與受測版本，原腳本在 Kelly 環境缺套件而無法直接執行。驗證由 Codex 執行，非本人手動操作。
- 貢獻文件 #37：[實質 COMMENT](https://github.com/kellychen058/AI_in_the_loop/pull/37#pullrequestreview-6101396700)。核對程式 PR／approval 分類、基準 main 與最終驗證區別，重跑三個 ZIP 結構案例。請 EM 更新 D1 #38 已到件、參照本 PR 的第 23 組來源，並補 demo DB 排除或人工核對說明。
- K2 #31：[作者回覆](https://github.com/kellychen058/AI_in_the_loop/pull/31#issuecomment-7250662590)，保留 Bob→David→Bob 和確認前不排程的操作項目，請 EM 完成審查後 approval。

後續覆查：M1 已重現 2h → 3h → 2h、最新請求等待時沿用舊成功預覽，已改送 [Request changes](https://github.com/kellychen058/AI_in_the_loop/pull/35#pullrequestreview-6101552119)，更新前次未發現阻擋問題的結論；EM 修正後 Kelly 再審。#37 另補 [同名檔案冒充證據資料夾的實測結果](https://github.com/kellychen058/AI_in_the_loop/pull/37#issuecomment-7251186465)。均由 Codex 驗證，未接手作者實作。

每筆最後需附實際作者回覆、最終 review 狀態、merge commit 和交接；Request changes／Comment 不計作 APPROVED。

## 歷史重大決策的資料入口

[issue #16](https://github.com/kellychen058/AI_in_the_loop/issues/16) 已記錄 Next.js／JSON store、內建行事曆及 `.ics`、persona 與輪詢、多 provider 與 fallback、確定性容量公式、確認後寫入及 retry、重排版本、拒絕記憶等方案與理由。

整理進 DECISIONS 時，保留原始證據日期並標本次補記日期；請實際參與者補 Led by、確認採用理由與替代方案。不能僅由 Simon 開多數 PR 推定每項決策均由 Simon 主導，也不能把 #16 的計畫當成所有協作步驟已完成。

ej 的 #34 正在補 DECISIONS 的 merge plan；本 PR 只新增獨立的 Kelly steward 紀錄段落。合併時保留兩段，若在檔案末尾產生衝突，按日期與標題保留各自內容，不以整份覆蓋。歷史重大決策仍等實際參與者確認。原本 Kelly 工作目錄的未提交 DECISIONS 草稿未納入此 PR。

## 17:16 後的交接更新

- #39 依團隊新分工交 ejejej19 審查，EM 仍可核對來源；評估報告改由 Simon 撰寫。缺少的第 23 組原件、姓名與 SHA 保持未確認，不影響先送審。
- #32／#34／#35／#37 尚無新修正；Kelly 保留原審查結論，等作者更新才覆審。新分工將 #37 最終 approval 交 Simon，Kelly 已提出的問題仍需處理。
- Kelly 優先完成 #35 與 #32 的實質 approval；如尚未修好，不先勾完成。#34 修好後另覆審。
- 最終打包使用 Group11_CP2.zip；contributor graph 由 Kelly 擷取，EM 核對四人證據並 fresh clone、解壓檢查。最終版本與報告尚未到齊，現在只準備交件目錄。
