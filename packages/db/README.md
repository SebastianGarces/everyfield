# Development database

Neon project `everyfield-v3`: `main` is production; `development` is the shared, disposable branch every agent and
local preview uses.

Build a worktree's `apps/web/.env.local` from the ignored `<main checkout>/.env.v3.local` (the main checkout's root, not
a worktree), with file mode `600`. The migration and reset commands load it; an exported `DATABASE_URL` wins, so unset
stale shell values first. `src/development.ts` holds the only allowlist of development hosts; never add the production
host to it.

`corepack pnpm db:migrate` is the only runner, including the registered backfills in
`packages/domain/scripts/migrate.ts`. Never rename or reuse a recorded backfill name. Change the schema only through
`corepack pnpm --filter @everyfield/db generate` (`--custom`, then `--normalize`), never raw `drizzle-kit`. Write GRANTs,
triggers, functions, extensions and deferred foreign keys with `--custom`, review them and update `supplemental.json`
by hand alongside the migration, never from a live database. After you include main, regenerate a branch migration only
when both sides changed the same table: take main's `current.json`, remove the branch migration, resolve `tables.ts` and
generate again.

## Lock order

Discovery conversion, first-seat acceptance and relationship ending share the account row as their arbiter:

1. Lock the subject account first, including an organization ending a Discovery relationship.
2. Discovery operations lock the account's Discovery profile next, then affiliation rows in UUID order.
3. Resident invitation operations lock the source Person before its invitation, as Person retirement and removal do.
   Acceptance first locks the addressed account.
4. Resident acceptance looks up an existing affiliation with `FOR UPDATE NOWAIT` after locking the invitation;
   contention rolls back and returns `temporary` before any effect.
5. Ordinary acceptance checks proof before locking conflicting seat and affiliation rows under the account lock. Seat
   removal locks the target account before the seat. Invitation and seat administration take the `workspace-seats`
   advisory lock before row locks.
6. Settings plant writes and workspace deletion or cancellation take the same `workspace-seats` lock before the account
   and plant roots, and lock an existing root before looking for a witness.

Recheck lifecycle, proof, seat and relationship revisions under the locks. Never retry a deadlock instead of following
this order. Extend this list when a producer adds shared locks.
