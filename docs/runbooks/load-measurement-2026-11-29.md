# Background job load measurement, 2026-11-29 (T-715, G-LOAD)

A measured run of the background job executor under representative work from several churches at once. It ran on a
throwaway database with fake providers. No production database, paid provider or customer data was used. The numbers
are one shape's measurements on one machine. They are not a capacity promise, and they set no slot count or lag limit.

## How it ran

- **Command:** `tests/integration/jobs/load/run.mts`, as in [background jobs](background-jobs.md). It drives the real
  scheduled runner (`scheduledJobs`, the `/api/cron/jobs` path) with fake mail, GitHub, storage and embedding providers,
  the scripted Evry model and the scripted assessment drafter.
- **Ticks:** one tick is one simulated minute, the interval `apps/web/vercel.json` names for `/api/cron/jobs`. The
  database clock and the process clock are frozen at the tick's minute while it runs. A lag of 0 means the job finished
  in the first tick after it was due; a lag of 5 means five minutes later.
- **Runs:** with the change, three runs of the report shape; before the change, two runs of the same harness against
  the base executor (`fc9d8da7d`). Lags were identical across runs, except where jobs tie on their due time: which of
  the three purges waits a tick, assessment lag by one tick, and which church's effect the harness interrupts.

## Workload

| Church | Work |
|---|---|
| Backlog Church (A) | Queued 10 minutes before the first tick: 200 notice mails, 24 meetings (24 announcement jobs and their notice mail), 40 file cleanups, 4 imports of 12 rows, 24 feedback reports, 4 digest recipients, 2 Evry effects and 2 Evry turns; one more turn at tick 3 |
| Burst Church (B) | At tick 0: 5 mails, 2 meetings, 2 file cleanups, 1 import, 2 feedback reports, 1 digest, 1 turn, 1 effect. At tick 3, a burst: 60 mails, 8 meetings, 12 file cleanups, 2 imports, 8 feedback reports, 6 turns and 4 effects |
| Steady Church (C) | At tick 0: 5 mails, 2 meetings, 2 file cleanups, 1 import, 2 feedback reports, 1 digest, 1 turn, 1 effect; one turn at tick 3 |
| Networks N1, N2 | N1: 32 wiki revisions queued 10 minutes early. N2: 2 at tick 0 and 12 at tick 3 |
| Closing D1–D3 | Three church deletions requested 30 days earlier, all due at tick 0 |

Assessments are not seeded: the runner's own demand step schedules them for the 30-adult churches as their records
change. Failures and interruptions, the same in every run:

- Mail to one address of C is refused permanently; mail to one address of B is refused as retryable until its four
  attempts are used.
- Before tick 0, a worker claims one job each of notification, people import, wiki embedding, file cleanup and Evry
  effect and dies.
- At tick 3 the GitHub fake creates an issue and the worker dies before saving it; at tick 4 the mail fake accepts a
  message and the worker dies before saving it. Each of those ticks is left hanging, as a killed function would be, and
  later ticks run on.
- Before tick 5, and again when the retrying mail has failed, the run calls `ops/maintenance/jobs.mts list` and
  `recover` as an operator would.

## Bounds in force

None of these changed. They are the base executor's.

| Kind | Claims per tick | Lease | Other bound |
|---|---|---|---|
| mail, each mail pass | 20 | 300 s | unknown outcomes reconciled within 24 h of first dispatch |
| notification, digest | 20 | 300 s | |
| feedback publication, wiki embedding | 10 | 300 s | |
| object cleanup, people import | 4 | 300 s | |
| Evry turn | 4 | 240 s | claimed only within 60 s of being due |
| Evry effect | 4 | 60 s | claimed only within 60 s of being due |
| lifecycle purge, assessment | 2 | 300 s | |

Every tick also has a 60 s budget. Retries back off 5, 10 and 20 minutes, with four attempts unless a kind sets fewer.
Lease recovery and lost-turn closing take 100 jobs per call, and stale mail expiry 500.

## Finding: one church's backlog held another church's work

Before the change, every claim took the oldest due job of its kind, whatever its church. A church's new work therefore
waited until every older job of another church was claimed. Lag in ticks, median / max:

| Kind | A before | A after | B before | B after | C before | C after | N2 before | N2 after |
|---|---|---|---|---|---|---|---|---|
| mail | 7 / 13 | 11 / 17 | 12 / 14 | 5 / 8 | **12 / 13** | 0 / 1 | | |
| object cleanup | 4 / 9 | 8 / 13 | 9 / 10 | 2 / 5 | **9–10 / 10** | 0 / 1 | | |
| feedback publication | 1 / 2 | 1 / 2 | 1 / 2 | 1 / 1 | **2 / 2** | 0 / 0 | | |
| notification | 0 / 1 | 0 / 1 | 0 / 1 | 0 / 0 | 1 / 1 | 0 / 0 | | |
| people import | 0 / 0 | 0 / 1 | 0 / 1 | 0 / 0 | 0 / 0 | 0 / 0 | | |
| wiki embedding | | | | | | | 1 / 4 | 1 / 2 |
| digest, Evry effect | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 | | |

- **Starvation found.** Steady Church, with 9 mails and 2 files, waited 12 to 13 minutes for mail and 10 minutes for
  file cleanup behind Backlog Church's 228 mails and 40 files. That wait grows with the other church's backlog divided by
  the kind's claims per tick (228 / 20 and 40 / 4), so it has no bound of its own.
- **Turns.** At tick 3, eight turns were due within one minute and a tick runs four. Before the change, Burst Church's
  six earlier turns took the slots, and one turn each of Backlog and Steady Church ended `interrupted`. After it, A and C
  ran theirs and four of B's own burst ended `interrupted`.
- **Not starved before either:** digest (20 a tick covered all 6), Evry effects, imports and purges stayed within their
  claims per tick. Assessment has at most one live job per church, so no church can queue ahead of another.

## The change

Each worker's run now takes turns between churches (`claimInTurn` in `packages/domain/src/jobs/queue.ts`). A claim
prefers the church with the fewest claims so far in this run, and the oldest due job among those. Mail's due and
unknown-outcome claims share one set of turns per pass. It applies to every claim of the job table: notification,
digest, object cleanup, lifecycle purge, Evry turn and effect, people import, feedback publication, wiki embedding and
every mail pass. Assessment keeps its own claim, as one job per church cannot queue behind another. No claim limit,
lease, budget or retry changed, and each claim is still one statement.

**Measured bound after the change:** with N churches holding due work of one kind, each gets a claim before any church
gets a second, so a church waits at most about its own queue ahead of it times N, divided by the kind's claims per tick,
plus one tick. Another church's backlog or burst no longer adds to it. In the run, Steady Church waited at most one tick
for every kind, Burst Church's 61 burst mails drained in 8 ticks while sharing 20 a tick with Backlog Church, and Backlog
Church's own tail took longer (mail 17 ticks instead of 13), because it now shares the ticks. The whole backlog finished
in the same tick as before: mail at tick 17, object cleanup at tick 13. Throughput did not change, only the order.

**Where the bound stops holding:** when more churches have due work of one kind than that kind's claims per tick (more
than 4 for cleanup, imports, turns and effects, more than 2 for purges). Then a tick serves the churches with the oldest
due job first, and a church whose work is newer can wait behind the others until they drain. This run did not measure
that case. Turns over four per minute with no page open still end `interrupted`; the page normally runs a turn, and this
path is recovery.

## Saturation and its limiters

Ticks in which a kind's claims reached its per-tick limit, after the change. Before it they were the same, except
assessment (9 ticks):

| Kind | Saturated ticks |
|---|---|
| mail | 0–2, 5–16 |
| object cleanup | 0–13 |
| assessment | 10 or 11 of the first 18 ticks, as the demand step schedules a change run after each church's records change |
| wiki embedding | 0, 1, 2, 4 |
| feedback publication | 0, 1 |
| Evry turn | 0, 3, 4 |
| notification, lifecycle purge, people import | 0 |
| Evry effect | 3 |
| digest | none |

- **Limiter:** every saturated tick stopped at its claim limit. None reached the 60 s budget, because the fake providers
  answer at once and the clock does not move inside a tick. This run measures order and claim limits, not provider
  latency. The budget's behavior is proved in EXEC-004 (`tests/integration/jobs/execution-cases.test.mts`).
- **Scan tails:** each saturated tick left the rest of its kind owed, and every tail finished in a later tick: 228 mails
  over 17 ticks and 40 files over 14, for every church. `INV-scan` in `tests/integration/jobs/queue.test.mts` proves a
  checkpointed scan keeps its tail beyond page and retry limits, and EXEC-006 a digest past 100 lines; both pass with the
  change.

## Failure, interruption and recovery

| Kind | What happened | Recovered | Effect count |
|---|---|---|---|
| notification | worker died after its claim | lease recovery, then ran at tick 10 | 36 notices for 36 announcements |
| people import | worker died after its claim | ran at tick 10 | 96 people for 8 imports of 12 rows |
| wiki embedding | worker died after its claim | ran at tick 10 | 46 passages for 46 revisions |
| object cleanup | worker died after its claim | ran at tick 10 | 56 objects deleted, each once |
| Evry effect | worker died after its claim | closed as `lost`; the person retried it in Evry | 8 effects for 8 proposals |
| feedback publication | GitHub created the issue, the worker died | found the issue by its reference at tick 13 | 36 issues for 36 reports |
| mail | the provider accepted, the worker died | reconciled with the same idempotency key at tick 14 | 314 deliveries for 314 accepted mails, no provider id twice |
| mail | refused permanently (C), retries used up (B) | listed as `failed`, `provider_refused`; `recover` gave one more attempt after the refusal was fixed | each sent once |

Every late worker was refused: the dropped claims could not finish, the stale GitHub reply saved nothing, and the stale
mail reply changed no mail. `tests/integration/jobs/load.test.mts` asserts each effect count, not only the job state.

The operator's `list` before tick 5 showed the dead workers' jobs as `interrupted` with their church, kind and attempts,
and the lost effect as `failed`, `lost`, under its church. `recover` sent the notification back to `retry_wait` and
refused the effect with `retry_in_evry`. The second `list` showed both failed mails with `provider_refused`, one at 4 of
4 attempts and one at 1 of 4; `recover` set each `ready` and each sent once.

## What this does not cover

- Scheduled Messages sends claim mail rows, not jobs, oldest first across churches. They were not measured here.
- More churches with due work of one kind than its claims per tick, as above.
- Real provider latency, production hardware and the production database.
- Alerts: no alert threshold or per-kind lag limit was set. `jobs.mts list` is the operator's view.

Production schedules stay off. This change turns on no cron, changes no `vercel.json` or deployment setting and grants
no spending or deployment authority.
