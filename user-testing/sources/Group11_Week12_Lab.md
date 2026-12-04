# Group 11 — Week 12 Lab: Cross-Team Review

|                                                                |                                                                                                                       |
| -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Our group                                                      | Group 11                                                                                                              |
| Members present                                                | 陳奕潔、陳宥臻、劉力瑋、毛宥鈞                                                                                        |
| The team we reviewed                                           | Group 23                                                                                                              |
| The team that reviewed us                                      | Group 23                                                                                                              |
| Our status card today (Track A or B, and where it breaks if B) | Track A：現場由對方操作本組原型，展示任務分派、拒絕／接受與行事曆流程；使用 mock／fallback 模式，未驗證真實模型表現。 |

---

## Part 1: The review we wrote

**傳送狀態：**已將本組的 Part 1 review 提供給第 23 組。

|                                   |                                                                                                    |
| --------------------------------- | -------------------------------------------------------------------------------------------------- |
| Team reviewed                     | Group 23                                                                                           |
| Their status card said            | 依現場說明採 Track B：已建立專案骨架與部分模組，完整流程尚未串接完成；未記錄到獨立的 status card。 |
| Track we followed (A, B, or both) | Track B                                                                                            |
| Round 1 reviewers                 | 陳奕潔、陳宥臻、劉力瑋、毛宥鈞（全組共同 review 一輪）。                                           |
| Round 2 reviewers                 | 不適用；當天全組共同 review 一輪，未另分第二輪。                                                   |

**Findings** (at least three). Severity: _blocks the main task_ / _will confuse users or reviewers_ / _polish_.

| # | Where (screen, file, PR #) | What we saw (evidence) | Our suggestion (specific) | Severity |
| --- | --- | --- | --- | --- |
| 1 | README／現場展示 | 對方表示完整流程尚未串接完成；現場展示示意動畫、模組測試與局部串接紀錄，未能實際完成從輸入專案到產生交接文件的主要任務。 | 用固定範例串起「輸入專案路徑 → 產生交接文件 → 人工標記驗證結果」，並在 README 提供可重現指令與預期輸出。 | blocks the main task |
| 2 | 開發流程圖／整合計畫 | 已有各模組負責人與輸入輸出，但展示內容未明確列出剩餘串接工作的完成日期及驗收條件。 | 建立整合 issue，列出剩餘步驟、負責人及日期，並以範例成功產生及更新交接文件作為驗收案例。 | will confuse users or reviewers |
| 3 | [AI 分析草稿 PR #15](https://github.com/x85432/AI-Intro/pull/15)／人工驗證流程 | PR 已揭露 AI 漏判、多餘輸出與 API 失敗行為；流程圖也規劃人工驗證，但現場未展示如何修正錯誤分析或從服務失敗中恢復。 | 補上排除錯誤項目、補入遺漏假設及失敗後重試的操作案例，記錄使用者訊息與操作結果。 | will confuse users or reviewers |
| 4 | [共用介面 PR #13](https://github.com/x85432/AI-Intro/pull/13) 的 AI involvement 段落 | 11/23 review 時已合併的 PR 仍保留人工驗證段落的括號及修改內容待填文字，無法確認真人實際修改了哪些 AI 產出。 | 補寫人工檢查及修改內容與原因；沒有修改時明寫「未修改」，並移除待填文字。 | will confuse users or reviewers |

**One genuine strength** (specific enough that they know what to keep doing):

> 對方先以共用資料格式、函式介面、假資料與一致性測試支援四人平行開發；AI 分析 PR 也具體揭露漏判、多餘輸出及金鑰錯誤／逾時的結果，而非只報告測試通過。這讓 reviewer 能理解目前實作邊界，是值得保留的做法。

**Track B only**

| Step | What happened |
| --- | --- |
| B1 Furthest point it runs to; the first README step that failed or was missing | 對方展示 README、流程示意動畫與模組架構，並說明完整系統尚未串接完成。預期流程是從終端機輸入專案路徑，依序讀取與過濾檔案、找出可疑資料假設、使用 LLM 產生分析草稿，再輸出交接文件。本次未實際依 README 執行，因此無法確認最遠能跑到哪一步，也未定位第一個失敗或缺漏的 README 步驟。不過，PR 已記錄偵測模組的 14 個測試、AI 分析模組的 25 個測試通過，以及局部串接的執行結果。這些是作者提供的證據，並非我們現場重跑的結果。 |
| B2 PR #13 (merged) and PR #15 (open): what we found with the checklist | **已合併的 [PR #13](https://github.com/x85432/AI-Intro/pull/13)** 建立共用資料格式、函式介面、假資料與介面一致性測試，讓四位成員能平行開發。說明記載 Claude 協助產生骨架程式、計畫、流程圖與 PR 說明，作者也在現場表示已通過 4 個測試。不過，PR 的人工驗證段落仍保留括號及「修改了什麼」的待填文字，因此真人實際修改的內容不夠明確。**互評當時尚未合併的 [PR #15](https://github.com/x85432/AI-Intro/pull/15)** 實作 AI 分析與草稿模組，使用程式檔案及偵測提示產生待確認的假設清單。說明交代 Claude 協助開發哪些檔案、系統執行時改用 Gemini，並明確填寫生成後未再修改；驗證部分列出 25 個離線測試通過、實際執行時的漏判與多餘輸出，以及金鑰錯誤或網路逾時時不寫出結果的行為。兩份 PR 均能讓我們理解改動目的與 AI 的參與，其中 #15 的驗證結果與限制較具體，#13 則應補完人工檢查與修改紀錄。本次未逐行核對程式差異或重跑測試，上述結果屬作者提供的證據。 |
| B3 Is there a small plan to get it running, with an owner and a date? | 有具體的模組分工：Cactex 負責檔案讀取與敏感檔案過濾；Daniel 負責規則偵測及評估用標準答案；bonginn 負責 LLM 分析與評估；x85432 負責交接文件輸出及人工驗證結果的記錄功能。流程圖列出各模組的輸入與輸出，並以共用介面及假資料支援獨立開發。對方提到當晚會討論最小可執行版本，但展示內容未明確列出各整合步驟的完成日期及完整流程跑通的驗收條件。建議將現有分工整理成整合 issue，補上各步驟期限與可實際執行的驗收案例。 |
| B4 What is meant to happen when the AI is wrong or unavailable? | 對方規劃將 AI 找出的程式假設整理成交接文件，由接收工程師逐項對照真實環境，填寫驗證結果與證據；若假設不符合環境，開發者需處理未解決項目，所有項目驗證完成後才完成交接。評估方面，他們建立含已知假設的範例專案，將 AI 輸出與標準答案比對，檢查漏判、錯判及程式行號是否對應正確。PR 已揭露 AI 漏掉部分預期問題並產生多餘分析，例如未找出逐筆資料處理與批次處理之間的差異。對於錯誤 API 金鑰或網路逾時，作者記載會回傳錯誤且不寫出結果。不過，人工標記與修正流程尚未在現場實際操作，也未確認服務失敗時使用者看到的訊息、重試方式或手動替代流程。 |

---

## Part 2: The review we received, and what we will do

**回饋來源：**第 23 組透過 Google Docs 提供，以下依收到的三項 findings 摘要。數字為 reviewer 當時的統計，不代表本組已獨立重算，也不將程式碼行數視為唯一貢獻標準。

| # | Where | What we saw (reviewer evidence) | Suggestion | Severity |
| --- | --- | --- | --- | --- |
| 1 | GitHub contributor graph／11/22 起的 main commit history（排除 merge commits） | Reviewer 回報 SimonLiu423 新增約 18,900 行（排除 lockfile 約 15,500 行，其中 TS/CSS 約 14,900 行）、ejejej19 約 650 行、kellychen058 僅有 merge commits，第四位成員未出現在 contributor 列表。 | CP2 前讓其他成員各自負責實質程式功能／修正並開 PR，由其他隊友做實質審查。須依 CP2 個人最低要求，每人至少兩個 substantive-code merged PR，而非只完成一個模組就視為達標。 | will confuse users or reviewers |
| 2 | DECISIONS.md | Reviewer 看到遠端僅有 9/21、10/23 兩筆，缺少 Next.js、多供應者 LLM 與 fallback、PM-only 指派及 UI 改版等重要決策。 | 逐項補 What、Why、Alternative rejected、實際 Led by 與對應 PR；回溯補記需標明補記日期，不能假稱當時已留有紀錄。 | will confuse users or reviewers |
| 3 | tests/prompt-suite.test.ts／docs/PROMPT_CARD.md | 預設測試採離線模式；卡片的 83 passed／12 skipped 不包含真實模型案例。注入案例的修復使用程式碼過濾，不能直接當成 prompt 修改或真實模型可靠性的證據。 | 對至少一個真實模型執行測試，記錄日期、模型、commit 與結果；比較修復前後輸出，分開說明 prompt 修改與程式過濾，揭露未測項目。 | will confuse users or reviewers |

**Issues we created:**

| Finding (short) | GitHub issue link | Label | Owner | Target date | Or: not doing, because… |
| --- | --- | --- | --- | --- | --- |
| 實質程式貢獻與 steward 證據不足 | [#27](https://github.com/kellychen058/AI_in_the_loop/issues/27) | enhancement | kellychen058（追蹤窗口；實際程式工作與 review 由各成員本人分擔） | 2026-11-28 | 採取改善；不可用拆空 PR、文件 PR 或改作者來代替實質貢獻。 |
| Phase 2 決策及交接紀錄缺漏 | [#28](https://github.com/kellychen058/AI_in_the_loop/issues/28) | documentation | kellychen058（追蹤窗口；原決策者確認理由與 Led by） | 2026-11-28 | 採取改善；誠實補記，附 PR 證據，不倒填日期。 |
| 真實模型與修復類型的評估證據不足 | [#29](https://github.com/kellychen058/AI_in_the_loop/issues/29) | enhancement | kellychen058（追蹤窗口；由真人設定金鑰並執行 live 測試） | 2026-11-28 | 採取改善；live run 是針對回饋的行動，不宣稱課程另訂了至少一個模型的硬門檻。 |

**Track B teams:** link to the issue “Main task runs end to end”:

> 不適用：本組為 Track A，無須建立 Track B 專用的「Main task runs end to end」issue。

**PR template:** link to the merged pull request that adds `.github/pull_request_template.md`:

> 原模板由 [PR #17](https://github.com/kellychen058/AI_in_the_loop/pull/17) 加入；本次依 Lab12 隨附模板更新的 [PR #30](https://github.com/kellychen058/AI_in_the_loop/pull/30) 已由 ejejej19 Approve，並於 2026-11-25 10:44（台灣時間）合併。更新包含 AI 指令、人工修改、風險及 reviewer 證據欄位。

---

## Part 3: Guidelines from evidence

三條新規則已透過 [PR #30](https://github.com/kellychen058/AI_in_the_loop/pull/30) 更新 `AI-usage-guildline.md`，並合併至 main。

**Our three numbers** (last two weeks, as reviewed on 11/23): PRs mostly AI-generated: **9** · PRs someone else could explain: **9** · PRs that say what the AI did: **9**

| # | Old rule (Week 3 wording) | New rule (checkable from a PR) | Evidence that made us change it |
| --- | --- | --- | --- |
| 1 | “Team members will review and test generated code before merging and write PR descriptions and decision records themselves.” | 合併前由真人完成 PR 說明，列出 AI 產出的範圍、真人保留或修改的內容及原因；若沒有修改也須明寫。移除所有待填欄位，涉及決策時填寫實際確認者並連結決策紀錄；回溯補記標示補記日期，並以清單追蹤各成員實質程式 PR 與 steward 交接，文件 PR 不算實質程式貢獻。 | 本組已合併的 [PR #22](https://github.com/kellychen058/AI_in_the_loop/pull/22) 與 [PR #25](https://github.com/kellychen058/AI_in_the_loop/pull/25) 仍保留「請真人修改說明」與負責人待確認文字，顯示僅有原則性規定不足以從 PR 確認真人完成了哪些工作；收到的 findings 也指出實質程式貢獻集中及重要決策未記錄。 |
| 2 | “Evidence required before a merge decision: passes the existing test suite, passes the PR review checklist, and can be explained by someone other than whoever generated it.” | PR 須提供測試指令、通過／跳過結果與受測 commit；影響使用者流程時，至少附一個操作案例的預期與實際結果。非作者 reviewer 在審查留言中簡述主要行為及自己實際檢查的項目，區分作者回報、AI 執行與本人驗證，不能只用 Approve 或模型評分代替。 | 本組 [PR #18](https://github.com/kellychen058/AI_in_the_loop/pull/18) 的審查紀錄有 Approve，但無文字說明 reviewer 理解或檢查了什麼；[PR #25](https://github.com/kellychen058/AI_in_the_loop/pull/25) 列出模型給分，這不足以證明其他隊友能解釋改動。互評時也出現詢問簽署／解鎖意義及週曆入口的情況，顯示測試通過與使用者理解需分別驗證。 |
| 3 | “Our prompt engineering log will record prompts and models used for AI contributions included in the repo, noting what we kept or changed and why.” | PR 的 AI assistance 段落須列工具／模型、指令摘要或規格連結、產出檔案及真人後續處理。若修改產品內的 prompt 或解析規則，須附相同案例的修改前後結果與已知限制，明確區分 mock 測試與真實模型執行；不適用時註明原因。 | 對方 [PR #14](https://github.com/x85432/AI-Intro/pull/14) 具體記錄人工移除 AI 多加且不符合共用格式的欄位；[PR #15](https://github.com/x85432/AI-Intro/pull/15) 區分開發用 Claude 與產品執行用 Gemini，並揭露漏判、多餘輸出及 API 失敗行為。這些資訊比只列工具名稱更能協助 reviewer 判斷 AI 的貢獻與限制；本組收到的 findings 更指出 live 測試被跳過，且注入修復是程式過濾，不應混稱為 prompt 調整。 |

Link to the commit or PR with the updated guidelines:

> [PR #30：Week 12 PR template and evidence-based AI guidelines](https://github.com/kellychen058/AI_in_the_loop/pull/30)，commit [9d4274e](https://github.com/kellychen058/AI_in_the_loop/commit/9d4274e)。已於 2026-11-25 合併。

**Evaluation plan, two sentences:** what we will change for Phase 3, given what the reviewers saw or could not see.

> Phase 3 將請非開發者在不受提示下完成分派、拒絕或接受及查看排程，記錄完成率、猶豫位置與求助次數，並據此改善角色切換、簽署／解鎖及週曆說明。另以同一組典型與失敗案例分別評估 mock／fallback 與至少一個真實模型，記錄日期、模型、輸入及修復前後輸出，區分 prompt 修改與程式過濾，並在評估報告揭露漏判、未測項目及恢復流程。
