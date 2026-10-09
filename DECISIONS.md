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

## 2026-11-29 — EM code-steward review and handoffs (retrospective record)

**Recorded:** 2026-11-29, after the reviews; not backdated to implementation.
**Steward:** EM (`elvisdragonmao`). Codex assisted diff/document inspection, tests and
review-text preparation. Existing formal approvals were submitted through EM's
account; automated checks below are not represented as EM's manual browser work.

| PR / reviewed revision | What was checked or found | Review / disposition / handoff |
| --- | --- | --- |
| #31 / `554c2bd` | Rejection display must belong to the original assignee. Changing Bob → David → Bob must preserve Bob's decline; David's booking must wait for acceptance. Agent ran 18 tests and a two-page browser flow. | [Substantive approval](https://github.com/kellychen058/AI_in_the_loop/pull/31#pullrequestreview-6102221930), with earlier test comments; Kelly merged #31 to `d5054c0`. Keep this scenario in final validation. |
| #38 / `2118c88` | Distinguished recorded model-reply replay from actual provider HTTP; code filters from prompt changes. Agent reran 47 tests / 12 live-only skips. Found replay does not assert every hour/date/count listed in the result table; precise model version is not independently verified. | [Substantive approval and suggestions](https://github.com/kellychen058/AI_in_the_loop/pull/38#pullrequestreview-6102221706). Simon should add assertions or narrow the claims, and answer model-version limitations. Duplicate approval is one review, not another contribution. |
| #32 / `675956f` | Candidate filtering correctly excludes conflict/rejection-guarded members for valid inputs; six pure-function tests pass. UI may still reuse stale workload while the updated request waits/fails. | [Review](https://github.com/kellychen058/AI_in_the_loop/pull/32#pullrequestreview-6102221895). EJ owns correction; Kelly's Request changes remains unresolved. EM's earlier approval does not override it. |
| #34 / `f68aa6f` | Merge dependencies are reasonable, but plan still names old actor-validation WS1 and an incomplete PR/file list. Pre-session plan must precede integration; results follow later. | [Review](https://github.com/kellychen058/AI_in_the_loop/pull/34#pullrequestreview-6102221765). EJ updates; Kelly re-reviews. |
| #40 / `cc49197` | Request-shape checks reject missing/blank actor input, but service at this SHA has no participant authorization and cannot return the claimed 403. This is the old WS1 scope. | [Review](https://github.com/kellychen058/AI_in_the_loop/pull/40#pullrequestreview-6102221680). EJ must clarify standalone scope or supply the real service/tests; do not treat it as completed new WS1. No permission code was changed by EM. |

**New WS1 cross-review:** EM read Simon's `143821d` workload-route tests: only
storage is mocked; real workload computation returns exact 8h committed / 22h free /
-2h deficit, cross-checked with direct computation and exclusion boundaries. In a
separate checkout with Kelly's `c173fa0`, Simon's tests plus EM's `16a2148`
real sync-failure lifecycle tests and existing workload tests passed 29/29.
[Handoff discussion](https://github.com/kellychen058/AI_in_the_loop/pull/33).
This is agent integration evidence, not a claim that a four-person session happened.

**EM-authored change handoff:** M1 #35 (`db9b3b1`) → Kelly for re-review of distinct
request lifetimes; M2 #36 (`08c3e16`) → Simon for recovery/malformed-payload re-review,
then rebase/base update after M1 merges. EM does not approve these own PRs.
Contribution evidence / ZIP checker #37 → Simon, retaining Kelly's original issues
for response. Final session times, human explanations and final merged SHA remain
for the actual participants/integration steward to record.
