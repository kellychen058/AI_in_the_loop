# AI-in-the-Loop Planner

A collaborative prototype for **Meeting Notes → Task Assignment → Two-Party Confirmation → Calendar Sync**, keeping humans as the final decision-makers while AI assists with task drafting, workload conflict visibility, and rejection memory.

## Quick Start (3 Steps — Zero API Keys Required)

> **Zero-key out-of-the-box demo:** Both the web app and the Vitest suite run locally with **no environment variables or API keys configured** (deterministic mock fallback mode). Per [`AI-usage-guildline.md`](./AI-usage-guildline.md), API keys and `.env.local` are handled exclusively by humans and are never committed.

1. **Install dependencies**
   ```bash
   npm install
   ```
2. **Start the development server**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000). A local JSON database (`data/db.json`, gitignored) is automatically seeded for the active Mon–Fri workweek.
3. **Run tests, typecheck & production build check**
   ```bash
   npm test            # 18/18 test files: 211 passed, 12 opt-in live-LLM skipped
   npm run typecheck   # tsc --noEmit
   npm run build       # Next.js production build
   ```

### Optional: Connecting a Live LLM Provider

Copy `.env.example` to `.env.local` manually and supply a provider key (`openai`, `gemini`, or `anthropic`). Leave `LLM_PROVIDER=mock` (or omit `.env.local`) to run in deterministic offline mode.

## Demo Flow & Zero-Login Persona Switcher

Use the **Acting as** dropdown in the top navigation bar to switch personas instantly without logging in (persisted in `localStorage` on load so you can keep two tabs on different personas for two-person testing, while shared tasks, meetings, and calendar state stay in sync across tabs via `/api/state`):

- **Alice Chen (PM, 35h/wk):** Assigner pasting meeting notes, checking team capacity, and proposing tasks.
- **Bob Lin (Designer, 30h/wk):** Light load with plenty of open capacity for design tasks.
- **Carol Wu (Engineer, 30h/wk):** Heavy meetings (12h) + confirmed tasks (12h) leaving **~6h free** this week, plus a historical rejection for a 10h Payment API task due to overload.
- **David Wang (Engineer, 25h/wk):** Moderate load (~17h free) — a viable engineering alternative to Carol, with a confirmed task depending on Carol's OAuth2 task.

Click **Reset Demo Data** in the header at any time to restore `data/db.json` to the clean seeded state (`POST /api/demo/reset`).

## The 4 Screens

| Route | Screen | Purpose |
|---|---|---|
| `/` | **Assigner Workspace** | Paste meeting notes, review/edit AI-drafted tasks with source quotes, inspect live workload conflict math, and submit proposals with rejection guards. |
| `/inbox` | **Assignee Inbox & Negotiation** | Persona-aware queue for accepting, counter-proposing, or declining tasks with version locks, rescheduling confirmed tasks, and retrying calendar sync failures. |
| `/calendar` | **Shared Team Calendar** | Mon–Fri 09:00–18:00 grid of meetings and confirmed task work blocks, capacity sidebar, `.ics` export, and toggleable sync failure simulation. |
| `/decisions` | **Decisions & Rejection Audit Log** | Structured rejection memory table, filterable chronological audit trail, and evaluation JSON export. |

## Project Structure

- `src/lib/types.ts` — Canonical shared TypeScript contracts across all tracks
- `src/lib/store.ts` — Cross-platform atomic JSON store (`data/db.json`) with per-path write queue
- `src/lib/seed.ts` — Workweek-anchored seed data, sample meeting notes, and edge-case presets
- `src/lib/workload.ts`, `src/lib/ai/extract.ts`, `src/lib/workflow.ts`, `src/lib/calendar/*` — Core domain services for workload math, AI extraction/suggestion, two-party negotiation workflow, and calendar scheduling
- `src/context/PersonaContext.tsx` & `src/components/AppHeader.tsx` — Shared persona state and navigation shell
- `tests/` — Vitest unit, integration, and prompt-suite test suites (18 test files)

## CP2 Deliverables Index

| # | CP2 Deliverable | Repository Path / PR Reference |
|---|---|---|
| 1 | Working prototype | [`src/`](./src/), [`package.json`](./package.json), [`next.config.ts`](./next.config.ts) (runs locally with zero API keys; see Quick Start above) |
| 2 | Design rationale | [`design-rationale.md`](./design-rationale.md) |
| 3 | User testing evidence | [`user-testing/`](./user-testing/) ([`README.md`](./user-testing/README.md), [`session-2026-11-23-group23.md`](./user-testing/session-2026-11-23-group23.md), [`session-2026-11-24-group07.md`](./user-testing/session-2026-11-24-group07.md), [Issue #26](https://github.com/kellychen058/AI_in_the_loop/issues/26)) |
| 4 | Prompt test suite & results | [`tests/prompt-suite.test.ts`](./tests/prompt-suite.test.ts), [`tests/prompt-suite-replay.test.ts`](./tests/prompt-suite-replay.test.ts), [`tests/fixtures/prompt-cases.json`](./tests/fixtures/prompt-cases.json), [`tests/fixtures/live-replies/`](./tests/fixtures/live-replies/), [`docs/prompt-suite-results.md`](./docs/prompt-suite-results.md) |
| 5 | AI instructions & prompt card | [`CLAUDE.md`](./CLAUDE.md), [`docs/PROMPT_CARD.md`](./docs/PROMPT_CARD.md) |
| 6 | AI usage guideline | [`AI-usage-guildline.md`](./AI-usage-guildline.md) |
| 7 | Evaluation report | [`evaluation-report.md`](./evaluation-report.md) (updates [`evaluation-plan.md`](./evaluation-plan.md)) |
| 8 | Contributions & review evidence | [`CONTRIBUTORS.md`](./CONTRIBUTORS.md), [`docs/cp2/CONTRIBUTIONS.md`](./docs/cp2/CONTRIBUTIONS.md) (with GitHub API snapshots in [`docs/cp2/`](./docs/cp2/)) |
| 9 | Decision & steward log | [`DECISIONS.md`](./DECISIONS.md) |
| 10 | Walking skeleton & merge-day log | Initial walking skeleton [PR #17](https://github.com/kellychen058/AI_in_the_loop/pull/17), 4-member WS1 follow-up [PR #43](https://github.com/kellychen058/AI_in_the_loop/pull/43), [`Walking_skeleton_發現與分工草稿.md`](./Walking_skeleton_發現與分工草稿.md), and the merge-day integration record in [`DECISIONS.md`](./DECISIONS.md) |

## Submission Archive (`Group11_CP2.zip`) Layout

The submission package structure is validated by [`scripts/check-cp2-zip.py`](./scripts/check-cp2-zip.py) (`python3 scripts/check-cp2-zip.py /path/to/Group11_CP2.zip`):

- **Required files:** `README.md`, `repository.txt`, `design-rationale.md`, `evaluation-report.md`, `CLAUDE.md`, `PROMPT_CARD.md`, `AI-usage-guildline.md`, and `DECISIONS.md`.
- **Required directories:** `prototype/` (containing `package.json` and the prototype source), plus evidence folders `user-testing/`, `prompt-tests/`, and `collaboration/` (each containing non-empty evidence files).
- **Excluded paths:** `node_modules/`, `.next/`, `.git/`, `.DS_Store`, `.env*` (except `.env.example`), `data/db.json`, symlinks, and absolute/parent-traversal paths are rejected before extraction.
- **Final commit tracking:** `repository.txt` inside the submitted ZIP records the repository URL and final merged `main` commit SHA after all CP2 PRs land, so this `README.md` does not go stale on merge.
