# 外部測試：第 07 組（2026-11-24）

整理日期：2026-11-29。來源：[對方 issue #26](https://github.com/kellychen058/AI_in_the_loop/issues/26)，[擷取正文](sources/issue-26.md)。以下是對方回報，並非本次重新觀察。

| 項目 | 紀錄 |
| --- | --- |
| 參與者 | 第一輪林彥宇、蔡凱旭；第二輪周廷威、蔡尚融 |
| 版本／環境 | main `6db7cc7`；照 README 本機啟動、兩分頁、未設定 API key，mock 模式 |
| 完整任務 | Alice 貼 3 行紀錄→產生 2 草稿→AI 建議 Bob→送 v2→Bob 拒絕→Alice 改派 David 送 v3→David 簽署→calendar 出現工作區塊 |
| 具體案例 | 10h Payment API 串接，期限 11/26；David 可用 5h，卻仍被推薦並顯示可完整排入 |
| 成功觀察 | 主流程跑通；可以分辨 AI／fallback、人類提案、來源句，也能修正或刪除草稿 |
| 失敗／困惑 | 超載與 fits cleanly 並存；David 被誤標 Declined；Bob 拒絕後 AI 建議未失效；原文指定人名和建議未解釋；dependencies chip 狀態不明 |
| 邊界操作 | 空白有錯誤提示；食譜不產生任務；注入句被忽略；中英混合可擷取工時與星期 |
| 未測 | 超長截斷、少於 15 字、真實 LLM 錯誤格式、拒絕 override；未保存耗時／量化完成率 |

回應：E1 #32、K2 #31、K1、M2 #36 分別處理容量推薦、錯誤拒絕標示、舊 AI 建議與空檔文字。各 PR 尚待整合與覆驗；原文人名提示、dependency chips、超載指派理由仍保留為未完成問題。代理回歸結果不替代修正後組外真人測試。
