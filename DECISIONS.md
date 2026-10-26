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

(updated 02:30) #33 changed the walking skeleton topic to WS1 (retry-sync actor validation), no longer built on E1. Row 4 and the K1 / M2 conflict notes now follow WS1; the 02:10 "skeleton PR branches from main after #32" note is superseded.

**Session:** __:__–__:__, remote call with one shared screen. Attendees: Kelly (kellychen058), ejejej19, Simon (SimonLiu423), EM (elvisdragonmao).

**Goal:** Clean `main`: every open PR merged or closed, conflicts resolved, two-person main flow runs end to end.

**Merge order**

| # | PR | Author | Reviewer | Files touched | Expected conflict | Conflict owner |
|---|---|---|---|---|---|---|
| 1 | #32 E1 reassignment filter | ejejej19 | Kelly | `src/lib/reassignment.ts` (new), `TaskContract.tsx` (`bestFitAlternative` block, Switch button), `tests/reassignment.test.ts` | None expected, first in | ejejej19 |
| 2 | #31 K2 decline badge after reassign | Kelly | EM | `HandshakeStrip.tsx` | None expected | Kelly |
| 3 | #33 CP2 schedule + walking skeleton worksheet | Kelly | ejejej19 | Two new docs at repo root | Docs only | Kelly |
| 4 | #__ WS1 walking skeleton: validate actors before retrying task sync (updated 02:30) | Kelly opens; Kelly, ejejej19, EM, Simon commit | Simon (session steward); EM checks Simon's tests | `src/lib/calendar/adapter.ts`, `src/app/api/tasks/[id]/retry-sync/route.ts`, `tests/calendar.test.ts`, `tests/retry-sync-route.test.ts` (new) | No overlap with other PRs. Normally merged during the WS1 session; listed in case it is still open | Kelly |
| 5 | #__ M1 calendar preview refresh | EM | Kelly | `MiniCalendarStrip.tsx` | None expected | EM |
| 6 | #__ D1 AI docs and prompt tests | Simon | EM | `CLAUDE.md`, `docs/PROMPT_CARD.md`, `tests/fixtures/prompt-cases.json`, prompt tests | Docs only. Rebase if `CLAUDE.md` changed elsewhere | Simon |
| 7 | #__ K1 clear stale AI suggestion | Kelly | Simon | `TaskContract.tsx` (suggestion state, `askAi`) | Same file as #32 (workload / `alternativePick` area). Rebase on `main` after #32 is in (updated 02:30) | Kelly, with ejejej19 |
| 8 | #__ M2 preview error handling | EM | Simon | `MiniCalendarStrip.tsx`, capacity hint text | Builds on M1. Wording must match the E1 capacity definition (capacity = `availableHours`, not free calendar slots) (updated 02:30) | EM, with ejejej19 |
| 9 | #34 this plan + DECISIONS / steward records | ejejej19, Kelly | Kelly / ____ | `DECISIONS.md` | Same file. Keep both sections | Kelly |

Order rule: #32 E1 before K1, M1 before M2 (same component). WS1 is independent of both chains (updated 02:30). Independent PRs go first.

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