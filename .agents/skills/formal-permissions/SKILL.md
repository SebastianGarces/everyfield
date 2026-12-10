---
name: formal-permissions
description: "Apply when you change or review workspace permissions (roles, seats, sessions, invitations, live access checks) or the TLA+ model in formal/permissions/. How the model, its TLC check, its map, its conformance test and its trace replay fit, and how to show each property can fail."
---

# Formal permissions

Made with `.agents/skills/create-formal-verification-skill/SKILL.md` (T-398, ruling D93). Keep it current with
`.agents/skills/maintain-formal-verification/SKILL.md` whenever a diff touches a path in `map.json`.

Billing is not covered: Everyfield has no billing code yet. It gets its own `formal-billing` skill once it exists.

## What the model covers

- **Roles** `owner | admin | member` (`packages/contracts/src/common/values.ts`).
- **Seats in two workspaces**, `w1` and `w2`, each with its founding Owner (`o1`, `o2`). `x` starts as an Admin of
  `w1` and `y` with no seat; invitations seat either in either workspace. An account holds one live seat at a time
  (`seat_uq_0`) and up to two over a run, so a removed account can join again.
- **Sessions that end**: each account has up to two sessions; any may end, and a removal ends every session of the
  removed account (`revoke_removed_seat_sessions`).
- **Seat actions** `appointAdmin`, `demote`, `changeOrdinaryRole` and `remove` (`seats.ts` `mutation`, behind
  `writeAsAdministrator`), checked against the actor's live seat when the action commits. Revisions rise with each
  change, bounded at 3.
- **Invitations**: create (`invite`, which revokes an older pending invitation to the same address), revoke (`change`), expiry after 30 days (`current`) and accept (`accept`, by any seatless account holding the code).
- **Reads and writes that resolve the actor first and run their statement later**: `Resolve` records the actor's
  session, seat, role and revision (`RequestActor.resolve`); any steps may follow; `Run` runs the statement, which
  checks live access itself (`liveRead`, `writeAuthority`; C13, D70). Kinds: `read` (any seat), `adminRead`
  (Owner or Admin, such as the invitation list) and `write` (Owner or Admin when resolved, then the same seat, role and
  revision when it runs). The writes that check access in their final statement through `writeAuthority` are People's
  single-statement writes, which need an Owner or Admin (`seated` in `packages/domain/src/people/core.ts`); the replay
  found the model had let a Member resolve one.

Not modeled: lifecycle witnesses (deletion holds), `pending_domain` accounts, organization kinds, residency links and
affiliations, idempotent replays, resend, lock waits (seat actions are atomic, as their locks make them), and the
~130 callers of the access helpers. `tests/integration/access/tenancy.test.mts` keeps covering every domain read.

## Properties

TLC checks each one on every run (`MCPermissions.cfg`); `map.json` names the code and ids.

| | Property | Kind | Says |
|---|---|---|---|
| a | `OneLiveOwner` | invariant | A workspace never has more than one live owner |
| a | `OwnerSeatFixed` | action | No step changes or removes an owner seat |
| a | `NoInvitationGrantsOwner` | invariant | No invitation names owner, and every owner seat is a founding seat |
| b | `OnlyAdministratorsChangeSeats` | action | A seat changes only by a seat action of a live Owner or Admin seat in its workspace, on a live session |
| b | `NoActionOnEndedSeat` | action | An ended seat never changes, and no seat action targets one |
| c | `TenantAccessNeedsSeat` | action | A read or write in workspace A succeeds only for an actor with a live seat in A |
| d | `StatementSeesLiveAccess` | action | A statement that succeeds ran while its session and seat were live and its role still granted it |
| d | `NoChangeWithoutAccess` | action | Tenant data changes only by a write whose access held when it ran |
| e | `InvitationAcceptedOnce` | action | An accepted invitation never changes again |
| e | `AcceptOnlyPending` | action | Acceptance only from pending: never after expiry or revocation |
| e | `OneSeatPerAcceptance` | invariant | Each accepted invitation made exactly one seat, for the account that accepted it, in its workspace |
| | `TypeOK`, `OneLiveSeatPerAccount` | invariant | Shapes, and `seat_uq_0` |

## Run it

`map.json` names every action, rule and property with its code, ids, generated files and tests.

```sh
bin/dev formal            # TLC on every model, outcomes.json, traces.json and the map check; exits 1 on any failure
bin/dev formal --write    # the same, and rewrites outcomes.json and traces.json after a deliberate model change
```

`tests/workflow/formal.test.ts` proves in CI that two model edits (a read that trusts its resolved session; an Admin
acting on the Owner seat) each fail their property. Change the model alone and `bin/dev formal` reports `outcomes.json`
stale; change the code alone and a conformance row fails.

## Conformance test and trace replay

`tests/integration/access/formal-permissions.test.mts` runs each `outcomes.json` row against the real operations, one
step at a time; `tests/integration/access/formal-replay.test.mts` replays TLC's whole behaviors from `traces.json` and
compares code and model after every step. Their reads and writes are `readLeadPlanter` (read, any seat),
`invitations.list` (admin read) and `people.createPerson` through `withPeopleWrite` (write). CI runs both in the domain
census. Run them from `packages/domain` on a
throwaway Postgres (`bin/dev pg run -- ...`):

```sh
npx tsx --conditions=react-server --test ../../tests/integration/access/formal-permissions.test.mts
npx tsx --conditions=react-server --test ../../tests/integration/access/formal-replay.test.mts
```

Replay behaviors from a fresh seed, outside the repository; a failure prints the seed:

```sh
bin/dev formal --traces /tmp/permissions-traces [--seed <n>]
cd packages/domain && FORMAL_TRACES=/tmp/permissions-traces \
  npx tsx --conditions=react-server --test ../../tests/integration/access/formal-replay.test.mts
```

To show the replay can fail, make one of these edits, replay, then revert:

1. In `liveRead` (`packages/domain/src/access/session.ts`), read the account from the request's seat instead of
   `live_session(...)`: the replay fails at the first `Run` after the resolving session ended.
2. In the model's `SeatAction`, replace the `sessions' = IF op = "remove" ...` expression with `sessions' = sessions` and
   `bin/dev formal --write`: TLC still passes, and the replay fails at the removal step.

## Nightly

The Nightly workflow's `formal` job (`scripts/nightly-formal.ts`) replays a fresh random seed each night; a disagreement
fails with the seed, the commit and the commands that reproduce it, and fail-forward files it. The repository, its
Actions logs and artifacts are public and a disagreement can be a real weakness, so the replay's own output stays in
`$RUNNER_TEMP/nightly-formal/replay.log`, never printed or uploaded (D-1588). To reproduce a filed seed, check out its
commit and replay that seed as above (or `node scripts/nightly-formal.ts --seed <seed>` on a throwaway database), then
follow `.agents/skills/maintain-formal-verification/SKILL.md` ("A filed nightly seed").
