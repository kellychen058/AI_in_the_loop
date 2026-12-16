# Host a private team

One installation serves one team. Everyone on the team can see all meeting notes, drafts, decisions and calendars. Each person can propose their own tasks. Only the other participant can accept the current terms. The role describes someone's work for assignment suggestions. Only the configured admin manages access.

![Sign in with GitHub](team-sign-in.png)

## Configure the host

1. Choose a DNS name such as `planner.example.org` and point it at a server with Docker Engine and Compose v2.
2. [Register a dedicated GitHub OAuth app](https://github.com/settings/applications/new). Use your public HTTPS URL for the homepage and append `/api/auth/callback` for the authorization callback. The app requests no repository scopes. See [GitHub's OAuth flow](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps).
3. Create a private environment file outside the checkout with permissions `0600`. The examples below use `/etc/handshake/team.env`. Populate these values.

| Variable | Value |
| --- | --- |
| `TEAM_DOMAIN` | Public hostname only, such as `planner.example.org` |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | From the OAuth app |
| `GITHUB_ADMIN_ID` | Numeric `id` of the initial admin from [GitHub's user API](https://docs.github.com/en/rest/users/users#get-a-user). Check with `gh api user --jq .id` while signed in as that user. |
| `POSTGRES_PASSWORD` | Unique random password for the new database volume |
| `TZ` | Defaults to `Asia/Taipei`. Use one timezone for the whole team. |

The default extraction mode runs locally. To enable a paid provider, set `LLM_PROVIDER` and its key after reviewing [what gets shared](../README.md#environment-variables-and-live-ai).

## Start with HTTPS

With an existing HTTPS reverse proxy, forward the chosen hostname to `http://127.0.0.1:3100`. Preserve the browser's Origin header. Disable caching and avoid logging callback query strings. Set `APP_PORT` if the port is already in use.

```sh
docker compose --env-file /etc/handshake/team.env up -d --build
```

On a dedicated host with public ports 80 and 443 available, use the bundled Caddy profile for automatic HTTPS.

```sh
docker compose --env-file /etc/handshake/team.env --profile https up -d --build
```

Compose sets the public origin and the database connection at runtime. The database has no host port. The first sign-in initializes a blank workspace and creates the admin only when the verified GitHub ID matches. Demo records stay separate.

## Add teammates

![Admin controls for team access](team-access.png)

1. Sign in as the configured admin. Open **Team**, enter a GitHub username, choose a role and click **Add member**. The app resolves the username to a numeric GitHub ID. Share the workspace URL directly.
2. Have a second person sign in, propose a manual task and verify that only the intended recipient can accept. Check the booked time in **Week**.
3. **Remove** revokes all sessions for that account. Tasks and history remain. Resolve pending work before removing a participant, since an outstanding proposal can still require their response. Re-adding the same account restores access. Sessions expire after seven days.

## Operations

The PostgreSQL volume stores the workspace in one JSONB row. A transaction locks it for each update. This keeps the existing workflow atomic per update for a small team. Clients poll the full workspace every three seconds.

Keep regular private backups outside the checkout. This example excludes sessions so a restore requires fresh sign-in.

```sh
umask 077
docker compose --env-file /etc/handshake/team.env exec -T db pg_dump -U handshake -Fc --exclude-table-data=sessions handshake > "$HOME/handshake-$(date +%Y%m%d-%H%M%S).dump"
```

Restore with `pg_restore` into an empty database before starting the app. Keep the Compose project name stable across upgrades to reuse the same volume. Rebuild with the same start command. Removing volumes deletes the stored workspace.

CI runs the database integration test with simulated GitHub replies. To run it locally, point `PGHOST`, `PGDATABASE`, `PGUSER` and any required connection settings at a disposable PostgreSQL instance with permission to create databases. Run `RUN_TEAM_DB_TESTS=1 pnpm test tests/team.test.ts`. The test creates and drops a uniquely named database.
