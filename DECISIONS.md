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

**Session:** __:__–__:__, remote call with one shared screen. Attendees: Kelly (kellychen058), ejejej19, Simon (SimonLiu423), EM (____).

**Goal:** Clean `main`: every open PR merged or closed, conflicts resolved, two-person main flow runs end to end.

**Merge order**

| # | PR | Author | Reviewer | Files touched | Expected conflict | Conflict owner |
|---|---|---|---|---|---|---|
| 1 | #__ E1 reassignment filter | ejejej19 | Kelly | `src/lib/reassignment.ts` (new), `TaskContract.tsx` (`bestFitAlternative` block, Switch button), `tests/reassignment.test.ts` | None expected, first in | ejejej19 |
| 2 | #__ K2 decline badge after reassign | Kelly | EM | `HandshakeStrip.tsx` | None expected | Kelly |
| 3 | #__ M1 calendar preview refresh | EM | Kelly | `MiniCalendarStrip.tsx` | None expected | EM |
| 4 | #__ D1 AI docs and prompt tests | Simon | EM | `CLAUDE.md`, `docs/PROMPT_CARD.md`, `tests/fixtures/prompt-cases.json`, prompt tests | Docs only. Rebase if `CLAUDE.md` changed elsewhere | Simon |
| 5 | #__ K1 clear stale AI suggestion | Kelly | Simon | `TaskContract.tsx` (suggestion state, `askAi`) | Same file as E1. Different blocks, but check imports and `useMemo` deps near `alternativePick` | Kelly, with ejejej19 |
| 6 | #__ M2 preview error handling | EM | Simon | `MiniCalendarStrip.tsx`, capacity hint text | Builds on M1. Hint wording must match E1 capacity definition (capacity = `availableHours`, not free calendar slots) | EM, with ejejej19 |
| 7 | #__ DECISIONS / steward records | Kelly | ____ | `DECISIONS.md` | Same file as this plan. Keep both sections | Kelly |

Order rule: E1 before K1, M1 before M2 (same component). Independent PRs go first.

**After every merge:** `npm test`, `npm run typecheck`, `npm run build`, then one pass of the two-person main flow. If a check fails, stop and fix before the next merge. If an AI tool suggests a conflict resolution, someone explains it out loud before it is kept.

**Other open PRs / branches:** ____ (merge, or close with reason)

**Session record** (filled in during the session)
- Actual order and conflicts hit: ____
- How each conflict was resolved and who explained it: ____
- What we learned: ____

**Fresh-clone check** (someone other than the steward: EM)
- Clean clone of `main` at commit `______`, followed README
- `npm test`: __ passed / __ skipped / __ failed; `npm run typecheck`: ____; `npm run build`: ____
- Two-person main flow (paste notes → generate tasks → assign → accept/decline/counter → both confirm → calendar and log): ____
- Left over → issues #__, #__