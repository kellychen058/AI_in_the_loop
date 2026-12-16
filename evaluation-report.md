# CP2 Interim Evaluation Report

Group 11 · 2026-11-29 · AI-in-the-Loop Planner

The prototype lets an assigner turn meeting notes into editable task drafts, check workload, and negotiate terms with an assignee. The app places calendar blocks after both sides confirm the same proposal. This report updates the [original evaluation plan](evaluation-plan.md) with the evidence available at CP2.

## External user testing

| Session | Observed behavior | Evidence limits |
| --- | --- | --- |
| Group 23, Nov 23 | Our lab worksheet records that the visiting group operated the assignment, accept/decline, and calendar flow in fallback mode. It records questions about signing, unlocking, and finding the weekly calendar during the peer exchange. | Our team kept the worksheet. We lack the visiting group's original record, individual participant names, tested revision, and step-by-step outcomes. [Worksheet and session record](user-testing/session-2026-11-23-group23.md) (merged in [#39](https://github.com/kellychen058/AI_in_the_loop/pull/39)) |
| Group 07, Nov 24 | On `6db7cc7` in fallback mode, testers extracted drafts, proposed an assignment, declined it, reassigned it, and confirmed the new proposal. They saw the resulting blocks in the calendar and could distinguish generated drafts from human proposals. A 10-hour task was still recommended for David with 5 hours available. The calendar preview said it fit, David inherited Bob's Declined label, and Bob's earlier suggestion stayed visible. | The testers reported their sequence and examples. They recorded neither task time nor a comparison with their existing tools. [Tester report](https://github.com/kellychen058/AI_in_the_loop/issues/26) |

On `main` (through `c102171`), the incorrect Declined label was merged in [#31](https://github.com/kellychen058/AI_in_the_loop/pull/31), capacity and rejection filtering in [#32](https://github.com/kellychen058/AI_in_the_loop/pull/32), stale-suggestion invalidation in [#41](https://github.com/kellychen058/AI_in_the_loop/pull/41), live calendar preview refresh and open-slot vs. workload-capacity messaging/recovery in [#35](https://github.com/kellychen058/AI_in_the_loop/pull/35) and [#36](https://github.com/kellychen058/AI_in_the_loop/pull/36), and retaining `sync_failed` tasks in workload math in [#43](https://github.com/kellychen058/AI_in_the_loop/pull/43). We have no follow-up session with external users on these merged fixes. The original named-assignee and dependency cues also need follow-up.

## Technical checks

- **Negotiation and scheduling.** On the pre-merge baseline `3011403`, an agent-operated two-tab Chromium run recorded a 2-hour proposal, a 3-hour counterproposal, a locked calendar while terms were pending, and blocks written after confirmation, with each transition logged in the ledger. That baseline ran 9 test files (126 passed / 12 live-model skipped), typecheck and build; it predates the CP2 fixes and used local mock/fallback data, without external calendars. After all CP2 code PRs merged (`c102171`), the offline test suite (`npm test`: 18/18 test files, 211 passed / 12 opt-in live-LLM skipped), `npm run typecheck`, and `npm run build` pass, alongside follow-up agent Chromium checks of cross-tab updates, A→B→A preview requests, and preview recovery on `7103c55` (recorded in [`DECISIONS.md`](DECISIONS.md)). All of these were local prototype tests.
- **AI behavior.** The offline suite covers 13 cases including bilingual input, overload, prior rejection, and unusual notes. Two logged failure cycles fixed injection handling and moved deadlines in code. The system prompt stayed the same. [Prompt card](docs/PROMPT_CARD.md)
- **Real model replies.** The D1 run sent each app-built request to a fresh Claude Code session under the `haiku` alias, then replayed the saved replies through the app parser. The run did not save the resolved model ID. The replay records 12 passing checks: 10 cases with a saved model reply and 2 cases handled by pre-LLM guards before any model call. These are replay assertions, not 12 live provider HTTP calls. They automatically check source grounding, AI attribution, forbidden text, empty or non-empty output, excluded assignees, and no fallback. Task counts, hours, roles, deadlines, and the chosen assignee come from manual inspection of the saved replies. This is one recorded run. Live provider HTTP, authentication, rate limits, and repeatability across models are still untested. [D1 results](docs/prompt-suite-results.md)

## Progress against the original targets

| Target | CP2 finding |
| --- | --- |
| Detect at least 80% of known scheduling conflicts | Unmeasured. Group 07 recorded a concrete capacity failure. We lack labeled conflict cases and counts of misses and false alerts. |
| Reach an agreed schedule at least 25% faster | Unmeasured. Group 07's report shows its testers completed the flow step by step. Group 23's worksheet shows only that a live session took place, without per-step outcomes. We have no timed baseline or matched task runs. |
| Make zero unapproved schedule changes | The observed two-tab run kept the calendar locked while the proposal was pending. We have no broader evidence covering all reschedule and sync-failure paths or external calendars. |

For the planned pilot, give the same teams comparable tasks in their existing tools and in the prototype. Label conflicts in advance, time each run from the start to agreement, and compare proposal and confirmation records against calendar writes. The prototype's [evaluation export](src/lib/evaluation.ts) provides audit events and counts. The pilot still needs external conflict labels and timings for both workflows.

The WS1 regression run on pre-fix `d5054c0` failed all 3 lifecycle tests: an accepted 8-hour task disappeared from capacity after sync failed, leaving 30 hours available instead of 22. With Kelly's `c173fa0` fix, the first integration run passed 29 workload tests across 3 files; adding EJ's cases raised that total to 38. The four-member integration was merged in [PR #43](https://github.com/kellychen058/AI_in_the_loop/pull/43). These historical counts summarize the removed raw logs; see the [process record](docs/process/cp2/walking-skeleton.md) for commits and the asynchronous collaboration disclosure.
