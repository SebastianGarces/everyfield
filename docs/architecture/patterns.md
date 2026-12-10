# Everyfield patterns

The coordinator owns these defaults, adopted on 2026-10-19. [Architecture decisions](decisions.md) records the owner rulings and their reasons. Requirements and acceptance cases define product outcomes. A deviation from these mechanisms needs a product reason in the PR. Lint rules, the statement census and the type checks enforce most mechanisms and name the paved path in their messages; this file keeps what they cannot check.

## Performance

Every simple read or write finishes in under one second end to end on a production build. Reports and analytics may take longer and must say so in their PR. A simple write request sends at most six statements, independent of data size: one statement on the one-statement path, or BEGIN, the write gate, its locked reads, the write and COMMIT on the established path (C88). A page read sends a fixed number of statements however much data it shows. Batch with set-based statements, never a statement inside a row loop.

## Request authentication and reads

One cached statement per request reads the session, its user and the viewer (D59). The proxy checks cookie presence only; domain code receives the verified viewer and never resolves the session again. Prefer one short transaction per page render, set-based queries and page numbers. Do not reread whole projections to answer a write.

A read that returns tenant data puts the live access check (access.liveRead) in its own statement, and a stream or worker repeats it in every statement it runs (C13).

## Writes and concurrency

Put tenant and active-seat authority in the write statement; zero changed rows means refused or not found. Add a revision column only where people really edit the same record concurrently. Writes for one account queue on the write gate by design.

## Audit

Write one append-only audit row per write, in the same statement as the change. Activity and history read this audit record; no per-module ledgers, result tables or history tables. The [audit contract](audit.md) limits fields and excludes private care. Personal settings audit records changed field names only, never their values.

## Safe retries

Use a request key only for actions a double submit or lost reply can repeat, such as forms and invitations. Simple idempotent updates need none.

## Side effects

Insert one job row with the change for mail and notifications; a worker sends it. Use a dependency graph only when a feature actually chains effects.

## Interface behavior

Update the screen optimistically, then confirm or roll back with a clear message. Update what changed after an action instead of calling router.refresh. Prefetch on intent, not viewport visibility. Effects, timers and wide component state are lint errors (D94); the lint messages give the alternative.

Work repeated once a minute while a condition holds calls foundations.useEveryMinute(on, act), and everyfield/no-discarded-store refuses a React.useSyncExternalStore call whose snapshot is thrown away.

The packages/ui primitives carry what a call site would otherwise patch around: extend the primitive, never override it at the call site. Prose takes size md for an article, sm for a narrow panel and excerpt for a quoted part. everyfield/no-global-listeners cannot follow a host passed as a parameter, returned from a call or kept in a property; flag such a spelling in review.

## Client state

Remove state before storing it: submit status goes to React.useActionState or React.useTransition, fields stay uncontrolled, server data comes from the server, URL state lives in the address, and unrelated values split into components. What remains over four state hooks goes in a per-instance zustand store (apps/web/src/components/store.ts). A store's init and port are captured once: pass changing values to actions, or remount with key. A read-cache patch must be idempotent and keyed by id, because the value that arrives may already hold the write.

## Feature flags

Declare a flag once in packages/domain/src/flags/registry.ts; a release flag defaults off and a kill flag defaults on. Read flags on the server only and branch where the page is built; never send a value the client could change. A flagged feature's tests turn its flag on with tests/support/flags.mts and assert both states. Remove a flag by deleting its registry entry, the branch no longer taken and that path's tests. Operate flags with bin/flag (bin/flag help); turning a release flag on for everyone needs an approved evf flip, and production is reachable only as D99 allows. docs/runbooks/kill-switches.md lists what each switch stops.

## Code layout

A feature's code lives in apps/web/src/features/<feature>/; lint enforces the boundaries (D95). Code several features share moves down into apps/web/src/components or a package.

## Migrations

Every migration works with both the code before it and the code after it, because production migrates by hand (D111) while older code still serves. A schema change goes in four steps, each its own change: expand, backfill, switch the code behind a flag, then contract once no deployed code reads the old shape. pnpm migrations:safety refuses an unsafe statement and its message gives the reason; a contract step lands alone. An index on an existing table goes in its own marked migration, judged by the size of the table it locks.

Data changes go through backfill() registered in packages/domain/scripts/migrate.ts, in bounded batches by key, never one statement over a whole table. CI migrates empty tables, so prove a backfill on real-shaped rows: migrate to the migration before it, insert rows, then migrate to head (tests/integration/wiki/search-migration.test.mts).

## Verification

Test the exact behavior a user sees under test-standard. The statement census (tests/integration/writes/limits.json, run by bin/dev census and the evf census check) fails over-budget writes and pages, unbudgeted writes and N+1 shapes; commit the tightened file it writes. A retry budget is an upper bound, because its count depends on which racing write lands first. Reviews judge code quality against these patterns and the principles, and verify the performance budget, optimistic behavior and unnecessary requests.
