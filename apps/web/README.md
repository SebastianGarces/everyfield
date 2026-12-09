# Everyfield web app

The Next.js app for Everyfield: the marketing and legal pages, the sign-in and account pages, and the signed-in
product (People, Meetings, Tasks, Communication, Documents, Ministries, Settings, the Wiki and the rest). Features
live in `src/features/<feature>/`; the files under `src/app/` only re-export their routes. The product frame (nav,
account menu, notification bell) is `src/features/shell/`.

Use Node 24 and the pnpm version in the root `package.json`. Run commands from the repository root: install with
`corepack pnpm install`, then `corepack pnpm dev` or `corepack pnpm build`.

## Environment

Next loads `apps/web/.env.local`; values already set in the shell take precedence. Keep values out of Git, logs and
chat. This list names every variable `src/` reads, never a value.

The server refuses to start when any of the seven `IDENTITY_*` settings below is unset, empty or malformed. It logs one
`settings_missing` line naming the unset or empty keys and one `settings_malformed` line naming the malformed ones,
never a value. To recover, set or correct the named keys and start it again
(`docs/runbooks/production-identity.md`).

- `IDENTITY_DATABASE_URL`: the app's Postgres connection, for product reads and writes and the job runner's pool.
- `IDENTITY_AUTH_DATABASE_URL`: the separate Postgres connection the sign-in layer uses.
- `IDENTITY_ORIGIN`: the app's public origin, a URL with its scheme, used to build links in mail and invitations.
- `IDENTITY_SECRET`: the session signing secret, at least 32 characters.
- `IDENTITY_MAIL_KEY`: 64 lowercase hex characters; encrypts stored mail payloads.
- `IDENTITY_ADDRESS_KEY`: 64 lowercase hex characters; keys the hash that matches email addresses.
- `IDENTITY_MAIL_FROM`: the sender address for product mail, a bare address with no display name.
- `RESEND_API_KEY`: Resend send permission. Without it, mail outside production is only captured. Outside production every mail, sent or captured, is also recorded in the database and listed at `/api/dev/outbox`.
- `RESEND_WEBHOOK_SECRET`: verifies Resend delivery webhooks at `/api/webhooks/resend`.
- `NOTIFICATION_OPT_OUT_KEYS`: the key ring that seals email opt-out and unsubscribe links.
- `CRON_SECRET`: the bearer secret both scheduled routes require, `/api/cron/access-retention` and `/api/cron/jobs`
  (see Scheduled routes). Set it in the Vercel Production environment: Vercel runs cron there only, not on previews
  (`docs/runbooks/qa-preview.md`).
- `EVERYFIELD_SIGNUP`: unset (the default in every environment) keeps sign-up invite-only, so a new account needs an
  invitation code. `open` reopens sign-up without a code.
- `EVERYFIELD_STAFF_EMAILS`: comma-separated email addresses of the Everyfield staff accounts that may open
  `/early-access` and create early-access invitation codes. An account counts only once its email is confirmed.
- `PLATFORM_PROOF_SECRET`: outside production only, turns on proof mode for a request sending it in `x-platform-proof`.

Set by the platform, read but never configured here: `VERCEL`, `VERCEL_ENV`, `NODE_ENV`, `NEXT_RUNTIME`, `PGOPTIONS`.

## Database

Local work, tests and previews use the shared development database only. It may be wiped and reseeded, so run the repo
seed and preview scripts freely. Never point a test, check or preview at the production database.

## Scheduled routes

`apps/web/vercel.json` schedules two routes. Vercel calls each with `Authorization: Bearer <CRON_SECRET>`, and both
refuse a missing or wrong secret.

- `/api/cron/access-retention`, daily at 05:00 UTC: deletes early access requests older than twelve calendar months,
  clears request IPs older than thirty days and deletes limiter attempts older than 24 hours. A missing secret or a
  database failure returns HTTP 503. Rerunning it is safe.
- `/api/cron/jobs`, every 15 minutes (`*/15 * * * *`): runs due background jobs (task reminders, digests, queued
  invitation mail) and closes lost ones (`src/server/jobs/scheduled.ts`). Queued mail can go out up to about 15 minutes
  late. Do not schedule it more often without a cost review (`docs/runbooks/background-jobs.md`).

## Checks

```sh
corepack pnpm --filter @everyfield/web typecheck      # tsc, which GitHub CI runs on every PR (T-216)
corepack pnpm --filter @everyfield/web typecheck:bun  # bun check, the shadow the GitHub nightly runs until T-53
corepack pnpm --filter @everyfield/web lint
corepack pnpm --filter @everyfield/web test:unit
corepack pnpm test:logs
```

## Per-task local previews

Each worktree runs one preview through `bin/dev stack` and the managed Portless CLI from the `portless-preview` skill.
The upstream npm Portless package does not include `preview` commands; check `portless preview --help` before
starting. From a fresh task worktree:

```sh
corepack pnpm install --frozen-lockfile
bin/dev stack up
bin/dev stack status
bin/dev stack check
bin/dev stack down
```

The commands select the current worktree, including when run from another directory. `--project /absolute/worktree`
selects a different worktree explicitly. Each worktree gets one preview, its own dependencies, and a loopback-only app
port behind a unique Portless URL. Repeating up reuses the preview; repeating down is safe. Down stops only that
worktree's preview and preserves its source and branch. Portless leases expire after one hour; use
`portless preview renew ID --ttl 7200` for a longer review.

Live edits use development mode. For proof tied to a clean commit, run `bin/dev stack up --mode production` and then
`bin/dev stack check`. Production mode builds a disposable local snapshot, not a deployment, and refuses a dirty
worktree. Status prints the preview ID, URL, mode and commit as JSON. Check also asserts readiness, the current commit,
and HTTP 200 at the preview URL; it does not prove application acceptance, so open the URL and exercise the behavior.
Use `portless preview logs ID` to investigate a failed start. The configuration lives in `scripts/preview.json`, and
the commands call no paid providers.

Portless uses HTTPS by default. Trust its CA before browser review, in the browser and in Node. The `portless-preview`
skill describes the CA setup and a disposable HTTP test supervisor. Never shut down another agent's supervisor.

Preview startup runs no database creation, migration, seed, email or provider setup. Marketing pages render without
provider credentials: `bin/dev stack up` and verify-preview's `preview.mjs` give a preview throwaway values for any
`IDENTITY_*` setting its env lacks, with the database on an unreachable port, so it boots and sign-in stays off. For product work, supply the shared development database's settings in the shell or this
worktree's ignored `apps/web/.env.local`; production snapshots do not copy ignored env files. Never copy production
settings into a preview or print secrets. Portless isolates processes and dependencies, not the shared database.
