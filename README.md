# AI-in-the-Loop Planner — Living Handshake

Living Handshake helps small product teams turn meeting notes into task assignments that both people agree to. A PM reviews AI-assisted drafts, checks teammates' workload, and proposes an assignment. The assignee can accept, counter, or decline. Calendar work blocks are written only after both sides agree to the same proposal version; the Ledger records the decisions and prior rejections.

This is a local course prototype for PMs, designers, and engineers. It includes four demo personas and a local calendar. You can run the complete workflow without an API key or external calendar account.

## Requirements

- **Git** and internet access for cloning and installing dependencies.
- **[Node.js 24](https://nodejs.org/en/download)** is the recommended runtime and is used in CI. `package.json` permits Node.js 22 or newer; use 22.13 or newer if installing pnpm through npm. Check with `node --version`.
- **npm**, supplied with Node.js, is used only to install pnpm if needed. Check with `npm --version`.
- **pnpm 12.29.0**, pinned in `package.json`. This repository uses `pnpm-lock.yaml`; use pnpm for project commands.
- A modern browser, a writable project directory, and an available local port (3000 by default).

The fresh-clone checks below were run on Ubuntu 24.04 (x86-64), and an earlier revision was checked on macOS / Apple Silicon. GitHub Actions also checks installation, formatting, lint and types on Ubuntu / Node.js 24. The full setup has not been verified on Windows; WSL is the closest match to the shell commands here. The application needs a persistent Node.js server and writable disk; it is not a static-site deployment.

## Run from a fresh clone

If pnpm is not installed, install the pinned version once:

```bash
npm install --global pnpm@12.29.0
pnpm --version
```

The version should be `12.29.0`. If the global install reports a permissions error, use a user-owned Node.js installation or the [pnpm installation instructions](https://pnpm.io/installation).

```bash
git clone https://github.com/kellychen058/AI_in_the_loop.git
cd AI_in_the_loop
pnpm install --frozen-lockfile
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). Leave the terminal running. No `.env.local`, API key, login, database installation, or migration is needed for this demo. The first state request creates `data/db.json` with seed data for the current workweek. Stop the server with Ctrl+C.

For a production-mode local run, stop the development server first:

```bash
pnpm build
pnpm start
```

If port 3000 is busy, use `pnpm dev --port 3001` or `pnpm start --port 3001` and open that port instead. Use the same hostname and port in both demo tabs.

## Walk through the two-person workflow

The header shows **Alice**, **Bob**, **Carol**, and **David** buttons. Clicking a name changes the acting persona without logging in. Alice is the PM who proposes work; Bob is a designer, and Carol and David are engineers. This switcher is a demo feature, not authentication.

1. Open two tabs at the same app URL. In tab A, click **Alice**. In tab B, click **Bob**. Each tab keeps its own selection in session storage; a newly opened tab may initially copy the last selected persona, so select both explicitly. Tasks and calendar data are shared through the server and refresh about every three seconds.
2. In Alice's **Desk**, click **Paste Meeting Notes / + New Task**. Enter a meeting title and paste this note:

   ```text
   Bob will review the onboarding copy (2h, due next Friday).
   ```

3. Click **Extract Drafts**. With no provider configured, the task is labeled **Heuristic fallback draft**; the extraction response also carries an offline-mode warning. Extraction creates a draft, not a confirmed assignment. You can also use **Load Sample Meeting Notes (ZH/EN)** to explore a larger example.
4. Select the new draft. Review its title, description, verbatim source quote, hours and deadline. Click the **Bob Lin** card under **Assignee Capacity & Rejection Memory**, keep the estimate at **2 hours**, and choose a future weekday deadline with enough capacity. On a narrow screen, selecting a queue item opens its detail view.
5. Inspect the workload budget and calendar preview. An open calendar slot does not by itself mean the person has enough workload capacity. Click **Submit Proposal to Bob**. The proposal is now waiting for Bob; the handshake shows the calendar is locked. Pending ghost blocks in Week are previews, not confirmed bookings.
6. In Bob's tab, select the proposal under **Needs You**. Click **Sign & Unlock Calendar (v…)** to accept. Alternatively, use **Counter Terms** to change the hours or deadline and send a counterproposal; Alice must then sign that new version. **Decline** records a reason and returns the task to Alice for revision or reassignment.
7. After acceptance, both signature slots should be signed and the task should show **Booked**, unless calendar outage simulation is enabled. Open **Week**, select the week containing the placed work blocks if needed, and inspect the confirmed work blocks. Open **Ledger** to see the proposal, response and sync events. A successful booking can still be partial if the agreed terms do not fit enough slots; inspect the placed/unplaced hours.

For a one-browser presentation, **Duet Mode** shows two persona panes side by side. Two separate tabs are the clearer way to verify independent persona selection and cross-tab updates.

### Try a sync failure

Open **Demo Lab** (the flask icon on mobile) and turn on the calendar outage switch. Accept a new proposal: the agreement remains recorded, but calendar writing fails and the task becomes `sync_failed`. Turn the outage off, select the task, and click **Retry Calendar Sync**. The task should become booked without duplicate blocks. These are local simulated failures; no external calendar service is contacted.

## Environment variables and live AI

All application variables are optional for the offline demo. They are read on the server in [src/lib/ai/client.ts](src/lib/ai/client.ts). Provider names and model defaults below describe this checkout's configuration, not a guarantee of future provider availability.

| Variable             | Purpose                                             | Required when / default                                                    |
| -------------------- | --------------------------------------------------- | -------------------------------------------------------------------------- |
| `LLM_PROVIDER`       | Selects `mock`, `openai`, `gemini`, or `anthropic`. | Optional; defaults to `mock`. A key alone does not select a live provider. |
| `OPENAI_API_KEY`     | Credential for OpenAI requests.                     | Required only when selecting `openai`.                                     |
| `GEMINI_API_KEY`     | Credential for Gemini requests.                     | Required only when selecting `gemini`.                                     |
| `ANTHROPIC_API_KEY`  | Credential for Anthropic requests.                  | Required only when selecting `anthropic`.                                  |
| `OPENAI_MODEL`       | Overrides the OpenAI model.                         | Optional; code default is `gpt-4o-mini`.                                   |
| `GEMINI_MODEL`       | Overrides the Gemini model.                         | Optional; code default is `gemini-2.5-flash`.                              |
| `ANTHROPIC_MODEL`    | Overrides the Anthropic model.                      | Optional; code default is `claude-haiku-5-5`.                              |
| `RUN_LIVE_LLM_TESTS` | Enables opt-in provider tests when set to `1`.      | Optional, tests only; leave unset for offline verification.                |

To enable a live provider, manually copy `.env.example` to `.env.local`, set `LLM_PROVIDER` to the chosen provider, and fill in its corresponding key variable. Leave the other keys empty. Restart the app after changing the file. Next.js loads `.env.local`; shell environment variables can also supply the values. Keep keys server-side: do not add a `NEXT_PUBLIC_` prefix, put them in meeting notes, or commit them. This README lists credential names only and contains no actual keys.

Live mode sends meeting notes and relevant task/team/rejection context to the selected provider and can incur provider charges. Use sample or consented data. The offline path needs network access only for initial dependency installation.

### Failure and fallback behavior

- Missing configuration, an unknown provider, or a missing selected-provider key uses deterministic heuristics and returns a warning. A successful extraction with `usedFallbackAi: true` is not evidence that a live model worked.
- Provider HTTP/network errors, a 15-second request timeout, or an unusable reply also trigger fallback. The UI reports the warning; the app remains usable.
- Empty or non-actionable input can produce zero drafts without calling a provider. Notes longer than 15,000 characters are truncated with a warning. Extracted items without a verbatim source quote, or whose quote looks like an embedded instruction, are dropped.
- Heuristics and live models can misread people, hours, dependencies and deadlines. Review every draft. If there is no useful draft, open the intake panel's **Manual Task** option and enter one yourself.
- AI drafts and suggests. Deterministic code calculates capacity, applies rejection checks, versions proposals, and places blocks. Humans choose the assignee and confirm the terms; AI output alone does not confirm a task or write calendar blocks.

## Verify the checkout

Run these commands from the project root after installing dependencies:

```bash
pnpm format:check
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

The verified application revision below has **19 passing test files, 231 passing tests and 12 skipped opt-in live-model cases**. A skip here is expected and does not demonstrate live-provider compatibility. The recorded-reply suite replays saved model output; it is distinct from a live HTTP call. Tests use isolated temporary data or mocks and do not require the demo database.

GitHub Actions runs installation, format, lint and type checks on PRs and pushes to `main`. It does not run the test suite or production build; run both locally before merging. `pnpm format` applies the project's formatting rules and `pnpm lint:fix` applies available lint fixes.

### Optional live-provider tests

Vitest does **not** automatically load `.env.local` in this repository. A human must supply the provider variables to the test process. After configuring that file, a POSIX-shell example using Node's [environment-file support](https://nodejs.org/api/cli.html#--env-fileconfig) is:

```bash
RUN_LIVE_LLM_TESTS=1 node --env-file=.env.local ./node_modules/vitest/vitest.mjs run tests/prompt-suite.test.ts
```

In Windows PowerShell, set the variable on its own line and remove it afterwards:

```powershell
$env:RUN_LIVE_LLM_TESTS="1"
node --env-file=.env.local node_modules/vitest/vitest.mjs run tests/prompt-suite.test.ts
Remove-Item Env:RUN_LIVE_LLM_TESTS
```

A variable already set in the shell overrides the one in `.env.local`. If a new key is rejected with HTTP 401, check for an old key in the shell first.

The file must select a live provider and contain the matching credential. This command contacts the provider and may incur charges. Record the tested Git SHA, date, provider/model and actual results if using it as evaluation evidence. Live calls were not part of the fresh-clone verification below; earlier live Anthropic runs are recorded in the [prompt results](docs/prompt-suite-results.md), section 2(c).

## Data, reset and time

All demo personas share **one** JSON database, `data/db.json`, relative to the project root. [store.ts](src/lib/store.ts) creates it on first access, serializes writes within the running process, and writes through a temporary file and rename. The database, temporary writes and local environment files are gitignored. Restarting the server keeps existing data; a fresh clone starts without it.

To reset, open **Demo Lab → Reset Demo Data**. This replaces the shared database with a clean seeded workweek, including seeded tasks and Carol's historical Payment API rejection. Everyone using that server sees the reset; export or back up work first if needed. If the database is corrupt, stop the server, move `data/db.json` somewhere safe, then restart and open the app to create a fresh one.

Seed dates follow the server's current workweek. Existing data does not automatically roll forward each week; reset before a new demo. Date pickers create deadlines at **18:00 in the browser's local timezone**; seed dates, inferred deadlines and scheduling use the server's local timezone. The calendar uses weekday work slots from 09:00 to 18:00. Use the same timezone for the server and demo browsers (the verified run uses Asia/Taipei); differing timezones can change displayed dates. The **Export .ics** button downloads a calendar file; it is not a live subscription or two-way sync.

## Troubleshooting

| Symptom | What to check or do |
| --- | --- |
| `pnpm` is missing or the version is wrong | Install pnpm 12.29.0 as shown above; confirm the selected Node.js installation and `pnpm --version`. |
| Frozen-lockfile install fails | Confirm you are at the intended Git revision with matching `package.json` and `pnpm-lock.yaml`. Retry with network access; do not regenerate the lockfile just to bypass the check. |
| Browser cannot connect | Keep `pnpm dev` or `pnpm start` running and use its printed port. `pnpm start` requires a successful `pnpm build` first. |
| Changes do not appear in another tab | Wait about three seconds or use **Demo Lab → Sync now**. Both tabs must use the same server URL. Check the server terminal if the state request fails. |
| Both tabs show the same person | Click Alice in the first tab and Bob in the second. New tabs can inherit the last persona, but each tab retains its own explicit choice. |
| Calendar is empty or dates look old | Check the week selector and task deadline. Reset old demo data through Demo Lab to reseed the current workweek. |
| A proposal cannot be submitted | Review required fields, assignee, deadline, dependencies and the displayed rejection guard. A guard may require changed terms or an explicit override reason. |
| "… has no free time for this before the deadline" or "This proposal has no time left to book" | No work block fits before the deadline, or the deadline has passed. Choose a later deadline. |
| "These work blocks now overlap another booking" | Another task took those slots first. Send a counter-proposal to get new slots; the same hours and deadline are fine if enough time is left. |
| Calendar stays locked | The other party must sign the current proposal version. A counterproposal needs the original assigner to respond. |
| Agreement succeeded but sync failed | Turn off Demo Lab's outage simulation and retry calendar sync on the task. |
| A configured provider still produces heuristic drafts | Check `LLM_PROVIDER`, its matching key variable and the UI warning. Restart after changing `.env.local`; a supplied key does not guarantee provider/model access. |
| State loading fails or the server cannot write | Check directory write permissions and the server terminal. For malformed demo JSON, follow the backup-and-reseed procedure above. |

## Architecture and routes

The app uses Next.js App Router, React, TypeScript and Tailwind. There is no separate backend process.

| Route        | UI / purpose                                                                             |
| ------------ | ---------------------------------------------------------------------------------------- |
| `/`          | **Desk**: PM meeting intake, task editor, assignee responses and negotiation.            |
| `/inbox`     | The same persona-aware **Desk** workspace.                                               |
| `/calendar`  | **Week**: meetings, pending previews, confirmed work blocks, capacity and `.ics` export. |
| `/decisions` | **Ledger**: audit trail, prior rejections and evaluation JSON export.                    |

| Area                                      | Start reading here                                                                                   |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Shared data contracts                     | [src/lib/types.ts](src/lib/types.ts)                                                                 |
| Local persistence and demo fixtures       | [src/lib/store.ts](src/lib/store.ts), [src/lib/seed.ts](src/lib/seed.ts)                             |
| Provider requests, prompts and extraction | [src/lib/ai/](src/lib/ai/), [prompt card](docs/PROMPT_CARD.md)                                       |
| Capacity and rejection rules              | [src/lib/workload.ts](src/lib/workload.ts), [src/lib/rejectionGuard.ts](src/lib/rejectionGuard.ts)   |
| Task state transitions                    | [src/lib/workflow.ts](src/lib/workflow.ts), [src/lib/taskRoles.ts](src/lib/taskRoles.ts)             |
| Scheduling and local calendar adapter     | [src/lib/calendar/](src/lib/calendar/)                                                               |
| API endpoints                             | [src/app/api/](src/app/api/)                                                                         |
| UI and persona polling                    | [src/components/](src/components/), [src/context/PersonaContext.tsx](src/context/PersonaContext.tsx) |
| Regression and prompt tests               | [tests/](tests/), [recorded prompt results](docs/prompt-suite-results.md)                            |

## Known limits

- Personas and actor IDs are for demonstrations. There is no login, verified identity, tenant isolation, or production authorization boundary. Run on a trusted local machine using sample data.
- Calendar synchronization currently uses `LocalCalendarAdapter` and the JSON database. Google Calendar, Nextcloud and other external providers are not implemented.
- Capacity and placement use simplified weekday work slots and local time. Holidays, leave, complex recurrence and cross-timezone planning are not modeled. Calendar slots and workload capacity are different checks; inspect both and any partial-booking warning.
- File persistence is for one local Node.js process. The write queue does not coordinate multiple server processes; ephemeral/serverless disk and horizontally scaled deployments are not supported by this storage design.
- The evaluation has not established the original conflict-detection or time-saving targets. Historical browser checks, saved model replies and unit tests do not replace external user testing or current live-provider checks.

## Verified demo revision and handoff evidence

Application baseline: **[`ead303892b5f064020a6ca340cf7d5f87be545ca`](https://github.com/kellychen058/AI_in_the_loop/commit/ead303892b5f064020a6ca340cf7d5f87be545ca)** (`main` after the capacity and scheduling fixes in PRs #50 and #51). It is a reproducible demo baseline, not a claim that the team's final CP3 submission has been approved. There is no final demo release tag yet. Record the final merged `main` SHA before submission.

To record the version you are running:

```bash
git rev-parse HEAD
```

To replay the application baseline in a separate clean clone, after cloning and before installing dependencies:

```bash
git fetch origin ead303892b5f064020a6ca340cf7d5f87be545ca
git switch --detach ead303892b5f064020a6ca340cf7d5f87be545ca
pnpm install --frozen-lockfile
```

Fresh-clone verification on **2026-12-16**: Ubuntu 24.04.5 / x86-64, Node.js 22.23.5, npm 10.9.9, pnpm 12.29.0, Asia/Taipei, no copied `.env.local`, database, `node_modules` or `.next`. All checks and the browser walkthrough were agent-executed, not an external user session.

| Fresh-clone check | Result |
| --- | --- |
| Frozen-lockfile install, format, lint, typecheck | Passed. |
| Offline tests | 19 files passed; 231 passed / 12 live-model cases skipped. |
| Development server | Started successfully; first browser visit seeded a new database. |
| Production build and server | `pnpm build` and `pnpm start` passed; `/`, `/inbox`, `/calendar`, `/decisions` and `/api/state` returned HTTP 200. |
| Two-tab workflow | Alice proposed 2h, Bob countered with 3h, Alice received v3 while retaining her own persona; calendar stayed locked until she signed. |
| Sync recovery and history | Simulated failure retained the agreement; retry after disabling the outage created one 3h block without duplicates. Week showed the task and Ledger showed proposed → counter-proposed → confirmed → failed sync → successful sync. |
| Reset | Demo Lab reset removed the walkthrough task and restored seed data. |

The same walkthrough was also agent-run earlier at [`483d904`](https://github.com/kellychen058/AI_in_the_loop/commit/483d904a4cede590cd9bce9c5bebd4383c3c6eb6) on macOS 26.6.2 / arm64 with Node.js 26.8.2. That revision predates the fixes in #50 and #51, so do not use it for the demo. Node.js 24 / Ubuntu installation and static checks for the application baseline passed in [CI](https://github.com/kellychen058/AI_in_the_loop/actions/runs/49804730486).

A missing `favicon.ico` returns 404 in the development browser; it did not block the walkthrough. This walkthrough did not include a live-provider request, external calendar connection, full Windows setup or cross-timezone run.

## Project decisions and evaluation

Start with [DECISIONS.md](DECISIONS.md) for design tradeoffs, ownership and review decisions, and [CLAUDE.md](CLAUDE.md) for development conventions and AI-agent boundaries.

- [Design rationale](design-rationale.md), [evaluation report](evaluation-report.md) and [original evaluation plan](evaluation-plan.md) explain the current evidence and unmeasured targets. These documents retain their CP2 dates; no final Phase 3 evaluation is claimed here.
- [AI usage guideline](AI-usage-guildline.md), [prompt card](docs/PROMPT_CARD.md), [prompt results](docs/prompt-suite-results.md) and [user-testing records](user-testing/) distinguish heuristics, recorded replies, live models and human observations.
- [Contributors](CONTRIBUTORS.md), [contribution record](docs/process/contributions.md) and [walking skeleton record](docs/process/cp2/walking-skeleton.md) preserve the collaboration history. Historical verification notes live in `docs/process/cp2/`.

The prototype, this handoff README and DECISIONS are reviewed directly in the GitHub repository for CP3. The README no longer serves as a CP2 submission archive or ZIP layout checklist.
