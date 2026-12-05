# AI-in-the-Loop Planner

A collaborative prototype for **Meeting Notes → Task Assignment → Two-Party Confirmation → Calendar Sync**, keeping humans as the final decision-makers while AI assists with task drafting, workload conflict visibility, and rejection memory.

## Development

Use Node.js 22 or newer and the pnpm version pinned in `package.json`.

```bash
pnpm install --frozen-lockfile
pnpm dev
```

Open [localhost:3000](http://localhost:3000). The app creates a local demo database at `data/db.json`. No API key is required: without one, task extraction uses deterministic heuristics.

```bash
pnpm format        # apply the repository's Prettier rules
pnpm format:check  # check formatting without changing files
pnpm lint         # Next.js, React Hooks and TypeScript lint rules
pnpm typecheck
pnpm test         # existing offline suite; live model cases are opt-in
pnpm build
```

Pull requests and pushes to `main` run format, lint and type checks in GitHub Actions. Tests and builds can be run locally; CI does not require API keys.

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
| --- | --- | --- |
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
- `tests/` — Vitest unit, integration, and prompt-suite test suites

## Course documents

| # | CP2 Deliverable | Repository Path / PR Reference |
| --- | --- | --- |
| 1 | Working prototype | [`src/`](src), [`package.json`](package.json), [`next.config.ts`](next.config.ts) (runs locally with zero API keys; see Development above) |
| 2 | Design rationale | [`design-rationale.md`](design-rationale.md) |
| 3 | User testing evidence | [`user-testing/`](user-testing) ([`README.md`](user-testing/README.md), [`session-2026-11-23-group23.md`](user-testing/session-2026-11-23-group23.md), [`session-2026-11-24-group07.md`](user-testing/session-2026-11-24-group07.md), [Issue #26](https://github.com/kellychen058/AI_in_the_loop/issues/26)) |
| 4 | Prompt test suite & results | [`tests/prompt-suite.test.ts`](tests/prompt-suite.test.ts), [`tests/prompt-suite-replay.test.ts`](tests/prompt-suite-replay.test.ts), [`tests/fixtures/prompt-cases.json`](tests/fixtures/prompt-cases.json), [`tests/fixtures/live-replies/`](tests/fixtures/live-replies), [`docs/prompt-suite-results.md`](docs/prompt-suite-results.md) |
| 5 | AI instructions & prompt card | [`CLAUDE.md`](CLAUDE.md), [`docs/PROMPT_CARD.md`](docs/PROMPT_CARD.md) |
| 6 | AI usage guideline | [`AI-usage-guildline.md`](AI-usage-guildline.md) |
| 7 | Evaluation report | [`evaluation-report.md`](evaluation-report.md) (updates [`evaluation-plan.md`](evaluation-plan.md)) |
| 8 | Contributions & review evidence | [`CONTRIBUTORS.md`](CONTRIBUTORS.md), [Contribution record](docs/process/contributions.md) |
| 9 | Decision & steward log | [`DECISIONS.md`](DECISIONS.md) |
| 10 | Walking skeleton & merge-day log | Initial walking skeleton [PR #17](https://github.com/kellychen058/AI_in_the_loop/pull/17), 4-member WS1 follow-up [PR #43](https://github.com/kellychen058/AI_in_the_loop/pull/43), [Walking skeleton record](docs/process/cp2/walking-skeleton.md), and the merge-day integration record in [`DECISIONS.md`](DECISIONS.md) |

## Collaboration records

[Contributions](docs/process/contributions.md) indexes the CP2 work by member. The [walking skeleton record](docs/process/cp2/walking-skeleton.md) and dated verification notes in `docs/process/cp2/` preserve the development process. They describe historical checks, not current pass counts. Merged PRs and [DECISIONS.md](DECISIONS.md) retain the review and steward history.
