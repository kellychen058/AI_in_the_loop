# Decisions Log

## 2026-09-21 — Initial code steward
**What:** 陳奕潔 is the initial code steward for the team.
**Why:** volunteered

## 2026-10-23 — Initial interaction design: meeting → task → calendar tool
**What:** Build a tool that combines "meeting outcomes → tasks → assignment → confirmation → calendar" in one flow.
- **Inputs:** Meeting notes or discussion messages; member calendars (busy/free only is enough); existing tasks with deadlines and remaining estimated hours; self-reported weekly available hours; estimated hours for new tasks (from the assigner or assignee, AI may suggest a reference value); task dependencies; confirmation results; previously rejected options and reasons.
- **Outputs:** Task drafts, each linked to its source discussion; suggested assignee and deadline with reasoning; workload check flagging overloaded members; confirmation status per task; work blocks written to the calendar (or a task list); per-member sync success/failure; an auditable log of decisions, changes, and rejections.
- **Workload conflict:** Available hours before deadline = reported work hours − scheduled meeting hours − remaining estimated hours of existing tasks in that period. Conflict if new task hours > available hours; "near capacity" if less than 20% remains after the new task.
- **Flow:** Assigner pastes meeting notes → system drafts tasks; assigner corrects them and adds estimates → system suggests assignees and deadlines based on workload → assigner submits → assignees accept, propose a new deadline, or decline with a reason (all logged) → any change triggers a workload re-check and a new pending version → once assigner and assignee confirm the same version, work blocks are written to the calendar; failures are clearly flagged with retry. Later reschedules list affected tasks/members and go through the same re-check and confirmation.
- **First-version scope:** Extract tasks from text meeting notes; check workload per the definition above; assign tasks and get assignee confirmation; sync with one calendar service (Google Calendar or Outlook, TBD).

**Why:** Post-meeting task assignment is often scattered across tools, with assignees and deadlines chosen without workload data or explicit confirmation. Keeping humans as final decision-makers, with AI providing suggestions and checks plus a full decision log, reduces overload and scheduling conflicts.

## 2026-11-29 — Merge Day plan (steward: ejejej19)
**Status:** Draft written 2026-11-29 ~01:50, before the session. At this time most PRs below (K1, K2, M1, M2, D1, DECISIONS) were not opened yet, so PR numbers, files touched and expected conflicts are planned, not confirmed. The plan will be updated once those PRs are open; any change after this draft is marked "(updated HH:MM)".

(updated 02:10) Filled in #31 (K2), #32 (E1), #33 (schedule + worksheet), #34 (this plan); added the walking skeleton result PR from #33. K1, M1, M2, D1 not opened yet.

(updated 02:30) At that point WS1 was scoped to retry-sync actor validation and planned independently of E1.

(updated 2026-11-29 after #31 merged) The [current worksheet in #33](https://github.com/kellychen058/AI_in_the_loop/pull/33) supersedes the actor-validation scope. WS1 now keeps an already confirmed task in workload calculations when its calendar sync fails. The table reflects the open PRs and the known dependency order at this update. Codex prepared the update for the steward to verify.

**Planned participants:** Kelly (`kellychen058`), EJ (`ejejej19`), Simon (`SimonLiu423`), and EM (`elvisdragonmao`). Record the actual time, format, and attendance below.

**Goal:** Integrate verified CP2 changes into a clean `main` that supports the two-person flow end to end.

**Planning snapshot:** K2 [#31](https://github.com/kellychen058/AI_in_the_loop/pull/31) was already on `main` at `d5054c0` when this plan was updated. It changed `src/components/HandshakeStrip.tsx`, `tests/handshake-strip.test.ts`, `tests/workflow.test.ts`, and `vitest.config.ts`.

| PR or deliverable | Author → reviewer | Scope and dependency |
| --- | --- | --- |
| WS1 walking skeleton | Kelly integrates → Simon stewards, EM covers Simon's test | `src/lib/workload.ts`, `tests/workload.test.ts`, `tests/workload-route.test.ts`, `tests/workload-sync-failure.test.ts`. Check the four contributions in the worksheet, integrate on `kelly/ws1-sync-capacity`, and open the result PR against `main`. |
| #33 schedule and WS1 worksheet | Kelly → EJ | Two root Markdown files. Fill the actual worksheet after the session and link the result PR. |
| #32 E1 reassignment filter | EJ → Kelly | `TaskContract.tsx`, `reassignment.ts`, and focused tests. Kelly rechecks the fix for old recommendations while workload is pending or fails. |
| #41 K1 stale AI suggestion | Kelly → Simon | `TaskContract.tsx`, suggestion tests, and verification notes. Includes E1's follow-up. Merge #32 first, then retarget to `main` and verify only K1 changes remain. |
| #35 M1 live calendar preview | EM → Kelly | `MiniCalendarStrip.tsx`, preview helper, tests, and verification. Recheck returning to the same inputs after an intervening request. |
| #36 M2 preview recovery | EM → Simon | Preview failure/retry and capacity messaging, tests, and verification. Merge #35 first, then retarget to `main` and recheck the stacked diff. |
| #38 D1 AI evidence | Simon → EM | `CLAUDE.md`, `docs/PROMPT_CARD.md`, `docs/prompt-suite-results.md`, `tests/prompt-suite-replay.test.ts`, and saved replies in `tests/fixtures/live-replies/`. The existing case fixture and product prompt are unchanged. |
| Evaluation report | Simon → teammate | `evaluation-report.md`. Confirm source links, measurement gaps, and provider limits. |
| #39 design evidence and #37 collaboration evidence | Kelly → EJ, EM → Simon | Keep the external session records, evidence snapshots, and each steward entry. Both PRs can touch `DECISIONS.md`. |
| #34 final merge record | EJ → Kelly | Integrate the actual order and final verification. Preserve other steward entries in `DECISIONS.md`. |

Merge the WS1 result during its own session. During merge day, respect #32 → #41 and #35 → #36. D1 and the evaluation report can land independently. [#40](https://github.com/kellychen058/AI_in_the_loop/pull/40) remains a separate retry-route PR for EJ to scope. The current WS1 result links to the workload change.

**After every merge:** `npm test`, `npm run typecheck`, `npm run build`, then one pass of the two-person main flow. If a check fails, stop and fix before the next merge. If an AI tool suggests a conflict resolution, someone explains it out loud before it is kept.

**Other open PRs / branches:** ____ (merge, or close with reason)

**Session record** (filled in during the session)
- Actual time, format, and participants: ____
- Actual order and conflicts hit: ____
- How each conflict was resolved and who explained it: ____
- What we learned: ____

**Fresh-clone check** (someone other than the steward: EM)
- Clean clone of `main` at commit `______`, followed README
- `npm test`: __ passed / __ skipped / __ failed; `npm run typecheck`: ____; `npm run build`: ____
- Two-person main flow (paste notes → generate tasks → assign → accept/decline/counter → both confirm → calendar and log): ____
- Left over → issues #__, #__

## 2026-11-29 — Simon’s steward handoff and walking-skeleton reflection

Retrospective draft prepared with Codex. Review records are tied to the versions under review. Simon should confirm the wording before merge.

- [#33](https://github.com/kellychen058/AI_in_the_loop/pull/33), `44ca9ff`: Simon approved the updated worksheet and asked for the actual collaboration format and final repository links to be recorded.
- [#36](https://github.com/kellychen058/AI_in_the_loop/pull/36), `ed9c6c5`: Simon’s approval and separate review raised when to show the capacity hint and asked for evidence that Retry fetches again and clears the alert. EM was to integrate this after M1. The later head `08c3e16` needs a fresh review.
- [#41](https://github.com/kellychen058/AI_in_the_loop/pull/41), `42ec0f9`: Simon approved invalidating old suggestions and blocking stale responses. After the E1 fix, Simon’s branch update `e04199b` brought the workload and AI suggestion guards together. Codex ran 146 passing tests with 12 live-provider skips, typecheck, and build. Another teammate can independently review the combined head.

The original [walking-skeleton PR #17](https://github.com/kellychen058/AI_in_the_loop/pull/17) was authored and merged by Simon. EJ reviewed it and exercised the starter routes. For the WS1 follow-up, the worksheet assigns the workload change, unit tests, route tests, and lifecycle tests to different people and calls for cross-review of the integrated result. Record what each person actually did and learned in the worksheet after the session.
