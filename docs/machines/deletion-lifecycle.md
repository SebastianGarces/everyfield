# Deletion lifecycle machine

Generated from `packages/contracts/src/machines/deletion-lifecycle.ts` by `node tools/ci/machines.ts --write`.
`node tools/ci/machines.ts --check` fails when this page differs from the table, and when the writer census below
finds a write of the column that does not carry the machine's guard.

- Column: `lifecycle_witness.state`
- States: `pending_deletion`, `purging`, `purged`, `cancelled`
- Subjects the guards tell apart: `account`, `dueAccount`, `uncleanedAccount`, `plant`, `duePlant`, `uncleanedPlant`, `organization`, `dueOrganization`, `uncleanedOrganization`
- Guards that describe the moment, not the subject: `beforeDeadline`, `cleaned`
- Refusal for every move the chart does not show: `deadline_passed`
- `unavailable` instead for `account.requestDeletion`
- `unavailable` instead for `churches.requestWorkspaceDeletion`
- `unavailable` instead for `churches.cancelWorkspaceDeletion` from `purging`, `purged`
- `unavailable` instead for `organizations.requestDeletion`
- `unavailable` instead for `organizations.cancelDeletion` from `purging`, `purged`

- `copy` is a witness inside a restore target. The proof restores every live witness once and requests deletion of a restored account, church and organization that have no witness.
- A request from a closed account, church or organization is refused by the write gate (`unavailable`) before the witness check.

```mermaid
stateDiagram-v2
  [*] --> pending_deletion: account.requestDeletion when account / churches.requestWorkspaceDeletion when plant / organizations.requestDeletion when organization / maintenance.restoreWithCurrentManifest when copy
  [*] --> cancelled: maintenance.restoreWithCurrentManifest when copy
  [*] --> purging: maintenance.restoreWithCurrentManifest when copy
  cancelled --> pending_deletion: account.requestDeletion when account / churches.requestWorkspaceDeletion when plant / organizations.requestDeletion when organization
  pending_deletion --> cancelled: account.cancelDeletion when account and beforeDeadline / churches.cancelWorkspaceDeletion when plant and beforeDeadline / organizations.cancelDeletion when organization and beforeDeadline
  pending_deletion --> purging: lifecycle.purge unless beforeDeadline
  purging --> purging: lifecycle.purge unless beforeDeadline / maintenance.restoreWithCurrentManifest when copy
  purging --> purged: lifecycle.purge when cleaned, unless beforeDeadline via settings_purge_subject / maintenance.restoreWithCurrentManifest when copy
  note right of cancelled : stays on account.cancelDeletion when account
  note right of cancelled : stays on churches.cancelWorkspaceDeletion when plant
  note right of cancelled : stays on organizations.cancelDeletion when organization
  note right of purged : stays on lifecycle.purge
```

## Refused moves

| Subject | Event | From | To | Refusal |
|---|---|---|---|---|
| `account` | `account.requestDeletion` | pending_deletion | pending_deletion | `unavailable` |
| `account` | `account.requestDeletion` | purging | pending_deletion | `unavailable` |
| `account` | `account.requestDeletion` | purged | pending_deletion | `unavailable` |
| `account` | `account.cancelDeletion` | purging | purging | `deadline_passed` |
| `account` | `account.cancelDeletion` | purged | purged | `deadline_passed` |
| `account` | `lifecycle.purge` | pending_deletion | pending_deletion | `deadline_passed` |
| `account` | `lifecycle.purge` | purging | purging | `deadline_passed` |
| `account` | `lifecycle.purge` | cancelled | cancelled | `deadline_passed` |
| `dueAccount` | `account.requestDeletion` | pending_deletion | pending_deletion | `unavailable` |
| `dueAccount` | `account.requestDeletion` | purging | pending_deletion | `unavailable` |
| `dueAccount` | `account.requestDeletion` | purged | pending_deletion | `unavailable` |
| `dueAccount` | `account.cancelDeletion` | pending_deletion | pending_deletion | `deadline_passed` |
| `dueAccount` | `account.cancelDeletion` | purging | purging | `deadline_passed` |
| `dueAccount` | `account.cancelDeletion` | purged | purged | `deadline_passed` |
| `dueAccount` | `lifecycle.purge` | cancelled | cancelled | `deadline_passed` |
| `uncleanedAccount` | `account.requestDeletion` | pending_deletion | pending_deletion | `unavailable` |
| `uncleanedAccount` | `account.requestDeletion` | purging | pending_deletion | `unavailable` |
| `uncleanedAccount` | `account.requestDeletion` | purged | pending_deletion | `unavailable` |
| `uncleanedAccount` | `account.cancelDeletion` | pending_deletion | pending_deletion | `deadline_passed` |
| `uncleanedAccount` | `account.cancelDeletion` | purging | purging | `deadline_passed` |
| `uncleanedAccount` | `account.cancelDeletion` | purged | purged | `deadline_passed` |
| `uncleanedAccount` | `lifecycle.purge` | cancelled | cancelled | `deadline_passed` |
| `plant` | `churches.requestWorkspaceDeletion` | pending_deletion | pending_deletion | `unavailable` |
| `plant` | `churches.requestWorkspaceDeletion` | purging | pending_deletion | `unavailable` |
| `plant` | `churches.requestWorkspaceDeletion` | purged | pending_deletion | `unavailable` |
| `plant` | `churches.cancelWorkspaceDeletion` | purging | purging | `unavailable` |
| `plant` | `churches.cancelWorkspaceDeletion` | purged | purged | `unavailable` |
| `plant` | `lifecycle.purge` | pending_deletion | pending_deletion | `deadline_passed` |
| `plant` | `lifecycle.purge` | purging | purging | `deadline_passed` |
| `plant` | `lifecycle.purge` | cancelled | cancelled | `deadline_passed` |
| `duePlant` | `churches.requestWorkspaceDeletion` | pending_deletion | pending_deletion | `unavailable` |
| `duePlant` | `churches.requestWorkspaceDeletion` | purging | pending_deletion | `unavailable` |
| `duePlant` | `churches.requestWorkspaceDeletion` | purged | pending_deletion | `unavailable` |
| `duePlant` | `churches.cancelWorkspaceDeletion` | pending_deletion | pending_deletion | `deadline_passed` |
| `duePlant` | `churches.cancelWorkspaceDeletion` | purging | purging | `unavailable` |
| `duePlant` | `churches.cancelWorkspaceDeletion` | purged | purged | `unavailable` |
| `duePlant` | `lifecycle.purge` | cancelled | cancelled | `deadline_passed` |
| `uncleanedPlant` | `churches.requestWorkspaceDeletion` | pending_deletion | pending_deletion | `unavailable` |
| `uncleanedPlant` | `churches.requestWorkspaceDeletion` | purging | pending_deletion | `unavailable` |
| `uncleanedPlant` | `churches.requestWorkspaceDeletion` | purged | pending_deletion | `unavailable` |
| `uncleanedPlant` | `churches.cancelWorkspaceDeletion` | pending_deletion | pending_deletion | `deadline_passed` |
| `uncleanedPlant` | `churches.cancelWorkspaceDeletion` | purging | purging | `unavailable` |
| `uncleanedPlant` | `churches.cancelWorkspaceDeletion` | purged | purged | `unavailable` |
| `uncleanedPlant` | `lifecycle.purge` | cancelled | cancelled | `deadline_passed` |
| `organization` | `organizations.requestDeletion` | pending_deletion | pending_deletion | `unavailable` |
| `organization` | `organizations.requestDeletion` | purging | pending_deletion | `unavailable` |
| `organization` | `organizations.requestDeletion` | purged | pending_deletion | `unavailable` |
| `organization` | `organizations.cancelDeletion` | purging | purging | `unavailable` |
| `organization` | `organizations.cancelDeletion` | purged | purged | `unavailable` |
| `organization` | `lifecycle.purge` | pending_deletion | pending_deletion | `deadline_passed` |
| `organization` | `lifecycle.purge` | purging | purging | `deadline_passed` |
| `organization` | `lifecycle.purge` | cancelled | cancelled | `deadline_passed` |
| `dueOrganization` | `organizations.requestDeletion` | pending_deletion | pending_deletion | `unavailable` |
| `dueOrganization` | `organizations.requestDeletion` | purging | pending_deletion | `unavailable` |
| `dueOrganization` | `organizations.requestDeletion` | purged | pending_deletion | `unavailable` |
| `dueOrganization` | `organizations.cancelDeletion` | pending_deletion | pending_deletion | `deadline_passed` |
| `dueOrganization` | `organizations.cancelDeletion` | purging | purging | `unavailable` |
| `dueOrganization` | `organizations.cancelDeletion` | purged | purged | `unavailable` |
| `dueOrganization` | `lifecycle.purge` | cancelled | cancelled | `deadline_passed` |
| `uncleanedOrganization` | `organizations.requestDeletion` | pending_deletion | pending_deletion | `unavailable` |
| `uncleanedOrganization` | `organizations.requestDeletion` | purging | pending_deletion | `unavailable` |
| `uncleanedOrganization` | `organizations.requestDeletion` | purged | pending_deletion | `unavailable` |
| `uncleanedOrganization` | `organizations.cancelDeletion` | pending_deletion | pending_deletion | `deadline_passed` |
| `uncleanedOrganization` | `organizations.cancelDeletion` | purging | purging | `unavailable` |
| `uncleanedOrganization` | `organizations.cancelDeletion` | purged | purged | `unavailable` |
| `uncleanedOrganization` | `lifecycle.purge` | cancelled | cancelled | `deadline_passed` |

## Writers of the column

| File | Statement | Guard |
|---|---|---|
| `ops/maintenance/restore.mts` | insert | entry-state filter |
| `ops/maintenance/restore.mts` | update | from-state filter |
| `packages/db/migrations/0011_settings_privileges.sql` | update | locked purging in settings_purge_subject |
| `packages/domain/src/settings/deletion.ts` | drizzle | from-state filter |
| `packages/domain/src/settings/deletion.ts` | drizzle | initial state |

The census is a static scan of git-tracked product code and SQL files under apps, packages, ops, scripts and
tools. It reads SQL literals (with an optional schema prefix), SET fragments in a file that also holds a dynamic
`SET ${…}` on the table, Drizzle `update`/`insert`/`onConflictDoUpdate` calls (a table or query held in a
`const` of the same file is followed), and `.sql` files. A statement ends at its `;` or at the parenthesis
that closes its CTE, so a guard elsewhere in the same SQL text does not count. A guarded UPDATE filters on
`state = ANY(${fromStates(deletionMachine, …)})` inside its own statement, or a Drizzle update on
`inArray(<table>.state, fromStates(deletionMachine, …))` in its `where` (alone or inside `and`). When
the guard names its event or target as a string literal, or the write sets the state as a literal, the event
must have a move to that state and the two targets must agree. A guarded INSERT writes an initial state as a
literal; in a Drizzle object literal that is the last property that names the column, after any spread. An
insert that updates the column on conflict is unguarded. An INSERT that copies rows without a column list is
guarded when its own statement filters on `state = ANY(${entryStates(deletionMachine, …)})`. An UPDATE in
a `.sql` file is guarded only inside a function that an edge names with `sql`, after a
`SELECT * INTO … FROM <table> WHERE … FOR UPDATE; IF NOT FOUND THEN RAISE` whose required states are exactly
that edge's from-states, only when it writes that edge's target as a literal, and only when its `WHERE` is
`id = <the id the lock read>`. A column name or statement start built at runtime, or a Drizzle object that is
not a literal, counts as an unguarded writer.

It cannot see: a SET fragment passed in from another file; SQL text assembled from variables that hold no
literal naming the table; a table or query handed through a parameter, a `let` or another file; whether an
event or target passed as a variable fits the write (only literal ones are checked); statements sent outside
this repository; or writes made by hand in a database session. Only a database trigger generated from this
table would refuse those.

It is strict where it cannot tell: any other write in a `.sql` file counts as unguarded (a data backfill
needs its own edge and function), and so does a bare
`state = …` fragment of any table in a file that also holds a dynamic `UPDATE lifecycle_witness SET ${…}`.

## Proof

`tests/integration/settings/deletion-machine.test.mts` walks every edge and every refused move against Postgres through the public operations and
reads each state back from the row. Run it with `EVF_MACHINE_COVERAGE=<file>` set, then attach this chart and
the report below to a change that touches this machine:

```sh
node tools/ci/machines.ts coverage <file>
```
