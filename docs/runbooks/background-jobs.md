# Background jobs: failures, recovery and the load run

This page is for an operator of the development database or a disposable one. The commands refuse any other database,
and none of them turns on a production schedule. Production schedules stay off until Sebastian turns them on as
configuration (release gate G-LOAD, [execution](../architecture/execution.md)).

## See the jobs that need you

```sh
node --conditions=react-server ops/maintenance/jobs.mts list [--kind <kind>] [--church <id>] [--schema <name>]
```

It reads `DATABASE_URL_UNPOOLED` or `DATABASE_URL` and prints one JSON line per job, newest first, at most 100:

- `church` is the church's or organization's name (`null` for an account's own work, such as feedback), and
  `church_id` its id.
- `kind` is one of the job kinds in [execution](../architecture/execution.md).
- `state` is `interrupted` (its worker died holding the lease, and the lease has run out), `retry_wait` (a known
  retryable failure, waiting for `next_attempt_at`), `reconcile` (the provider's outcome is unknown) or `failed`.
- `code` is the fixed failure code, such as `provider_refused`, `lease_expired`, `lost` or `interrupted`.
- `attempts` and `max_attempts` say how much of the retry budget is used.

On the shared development database, run it with the main checkout's env file:
`node --conditions=react-server --env-file=<main checkout>/apps/web/.env.local ops/maintenance/jobs.mts list`. Do not
print the file. On a scratch database, `bin/dev pg run -- node --conditions=react-server ops/maintenance/jobs.mts list`.
`--schema` reads one test schema, such as a load run kept with `--keep`.

## Recover a job

```sh
node --conditions=react-server ops/maintenance/jobs.mts recover --job <id> --reason "<why>" [--schema <name>]
```

- **Interrupted:** the command runs the executor's own lease recovery. The job goes to `retry_wait` and runs again after
  its backoff, or to `reconcile` when its worker had already handed the call to a provider. Every scheduled tick also
  does this by itself, so an interrupted job usually shows as `retry_wait` with `lease_expired` by the time you look.
- **Failed:** the job gets one more attempt now. Its worker rechecks the subject, permissions and lifecycle before any
  effect, so a mail to a removed recipient or a deleted church still sends nothing. Fix the cause first, for example the
  provider refusal, or the next attempt fails the same way.
- **Refused, `outcome_unknown`:** the job is in `reconcile`, or failed after its worker handed the call to a provider. Its
  outcome stays unknown until provider evidence settles it. Mail reconciles by itself within 24 hours of the first
  dispatch; a feedback issue is searched before it is created again.
- **Refused, `retry_in_evry`:** an Evry turn or effect. The person retries it in Evry, which rechecks their authority.
- **Refused, `not_recoverable`:** the job is waiting, running or finished. Nothing to do.

The command prints one JSON line with the job, its church, the state before and after and your reason. Keep that line
with the incident. Exit status 1 means it refused.

## The load run

The load run seeds three churches, two networks and three closing churches in a throwaway schema with work of every job
kind, including one church's backlog and another's burst, and then drives the real scheduled runner (`scheduledJobs`,
the `/api/cron/jobs` path) one simulated minute at a time. Providers are fakes: mail, GitHub, storage, embeddings and the
Evry and assessment models make no paid call. Midway it kills workers, fails mail and runs the commands above.

```sh
bin/dev pg up
bin/dev pg run -- sh -c 'cd packages/domain && npx tsx --conditions=react-server ../../tests/integration/jobs/load/run.mts'
```

Options: `--shape test` for the small shape the test uses, `--keep` to leave the schema (and its login roles, until
`bin/dev pg down`) for `jobs.mts list --schema`. It runs in about a minute. `tests/integration/jobs/load.test.mts` runs
the small shape and fails if a church waits behind another church's work, if a recovered job's effect happens twice, or
if the operator commands stop finding the failures. The measured results are in [load measurement 2026-11-29](load-measurement-2026-11-29.md).

## Cadence and compute cost

Neon suspends a database after 5 minutes without a query and bills compute only while it is awake. Anything that queries
Postgres more often than that keeps it awake around the clock. From 2026-11-19 to 2026-12-03, an every-minute
`/api/cron/jobs` kept production at 1 CU all day (about 24 CU-hours, or $2.50, a day). The bounds and the dated cause
are in [the cost envelope](../plan/cost-envelope.json).

- `/api/cron/jobs` runs every 15 minutes (`*/15 * * * *` in `apps/web/vercel.json`). Queued mail and scheduled sends can
  go out up to about 15 minutes late. Each tick starts work for up to 60 seconds (`START_MS`, inside the route's
  300-second `maxDuration`) with the same per-tick limits as before (`apps/web/src/server/jobs/scheduled.ts`): 20 a
  tick for each mail pass, Messages batch, notice and digest, 25 for the Up next sweep, and fewer for the heavy kinds.
  At four ticks an hour that drains about 80 mails an hour per pass, well above pre-launch volume. A burst larger than
  one tick's limit waits for later ticks, and nothing is dropped. AC:EXEC-003 and CASE-OPS-001 pin these limits. If
  volume outgrows them, raise them together with those cases rather than tightening the schedule.
- The `pg` pool closes idle connections after 10 seconds (`idleTimeoutMillis` in `packages/db/src/client.ts`), well
  inside the 5-minute suspend window.
- No cron, background job, keepalive or `SELECT 1` pinger may query Postgres more often than every 5 minutes, and no
  pool may hold an idle connection that long. A schedule more often than every 15 minutes for `/api/cron/jobs`, a longer
  pool idle timeout, or a new poller needs an explicit cost review by Sebastian first. QA's `bin/qa drive` is the one
  exception, on QA previews only.
