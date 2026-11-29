# Durable execution

Ordinary asynchronous work is durable, bounded and authenticated. Missed wake-ups or process restarts do not lose owed work. Storage, scheduling, deployment and worker ownership follow [Everyfield patterns](patterns.md).

## Claims and outcomes

A source change and its required local consequences, audit, history and owed external work succeed or fail together. Recoverable work carries only the identifiers and bounded progress needed to resume. It cannot copy authority or private-care metadata. Execution applies current eligible facts and grants.

Only the current authorized worker may advance or complete a work item. Work ownership expires within a bounded interval and can be recovered. Replaced, cancelled or expired workers cannot publish even if they return valid output. Cancellation and deletion use the exact current request, source state and authoritative deadline.

Inspection truthfully distinguishes pending, active, waiting to retry, awaiting reconciliation, successful, failed, cancelled and superseded work. Internal state names are implementation choices. Only known retryable failures retry within the allowed budget. Unknown provider acceptance remains unknown until actual evidence resolves it; worker loss cannot authorize a duplicate effect. Operator recovery rechecks subject, permissions and lifecycle, records reason and evidence, and resumes safe work or leaves it unknown.

Only a configured machine credential may invoke the periodic executor. Missing/empty credentials fail closed; arbitrary caller-supplied kinds/subjects are refused. Manual execution requires fresh restricted operator authority. Preview/test triggers and transports are isolated from production. Invocation limits, bounded work ownership, batch sizes, concurrency and total retry budgets must fit the measured deployment. The assessment-specific call and usage bounds are in [assessment](assessment.md).

## Closed kinds and uniqueness

The inventory below defines ordinary work and the logical identity that must not execute twice. These identities describe product outcomes, not required key encodings, tables or database constraints. A scan must preserve owed tail work rather than dropping records beyond a page. Only kinds that a worker claims are listed, and the `job` table's kind check allows exactly these.

| Kind | Worker | Work and duplicate-prevention outcome |
|---|---|---|
| mail | The mail worker; the scheduled runner sends church invitation mail | Dispatch or reconcile one immutable reviewed mail intent. Preserve the original provider correlation and actual outcome across retries. |
| notification | The notification worker, in the scheduled runner | Send each meeting's announcement and its 7, 3 and 1 day reminders once per slot. Meeting writes queue one job per slot and supersede a moved meeting's old slots; the worker reads the meeting's plan when the job is due and writes a planned slot's notices and email to its current recipients. A passed, suppressed or stale slot sends nothing, and a sent slot is never queued again. Approving or ending a plant's connection, and changing what the plant shares, queue one job for the affiliation per occurrence, keyed by the revision that write produced; the worker tells the plant's current Owners and Admins, never the organization (D-795), while the occurrence still holds: an approval or sharing change while the connection is active, an end while it is ended (D-796). |
| digest | The digest worker, after digest planning | Cover each owed recipient/category interval once in its confirmed zone. Advance coverage only when owed mail is saved; empty catch-up sends nothing. |
| object_cleanup | The object cleanup worker | Finish or reconcile upload cleanup without deleting bytes concurrently finalized for authorized use. |
| lifecycle_purge | The purge worker, on the cleanup login | Complete the exact eligible deletion request once its cancellation deadline passes. Interrupted cleanup stays hidden until coherent completion. |
| assistant_turn | The Evry turn worker | Resume the initiating account's authorized turn. Reconnect cannot approve or execute new effects. |
| people_import | The People import worker | Write the reviewed People CSV rows from the frozen plan and saved upload. Each row's Person identity is fixed, so a resumed or repeated run never creates it twice; a failing row fails alone. |
| evry_effect | The Evry effect worker | Run one approved Evry proposal revision once through its owning domain write, under the approver's live authority and before the review expires. A retry with the same effect key returns the saved receipt. |
| feedback_publication | The feedback publication worker, in the scheduled runner | Publish one feedback as one public issue from the closed serializer, then queue its operator email. The intent, frozen payload and repository are saved before the call; a lost reply is reconciled by its reference in that saved repository before any new create, and a failed or ambiguous search holds it for triage. |
| assessment | The Plant Intelligence assessment worker, in the scheduled runner after its demand step | Assess one plant for one demand (a changed input or reference, seven days, an Owner's or Admin's request, or a follow-up). Capture the snapshot as a pending run before any model call, count every provider dispatch before it is sent, defer a busy provider to its retry instant within the run's deadline, and publish only under the current claim with unchanged inputs and reference activation; otherwise supersede the run and queue a follow-up. A reclaimed job resumes the same run and budget. |
| wiki_embedding | The Wiki embedding worker, in the scheduled runner | Embed one organization version that was published (T-552) with the active release's embedding profile, outside the publish transaction. A replaced, hidden or unpublished version, an unconfigured provider or another profile ends the job without a provider call. The estimate is checked against the run cap before the call, the day's publish spend defers the job to the next UTC day, and every reported token is added to `embedding_spend` before the passages are stored. A provider failure retries under the queue's attempts. |

The scheduled runner runs each worker in its own step, so one step that fails leaves the others to run in the same tick, and its response reports each step's status.

Nothing writes launch milestones yet (D-762), so their Settings category stays hidden. The reference generation and document render kinds were dropped because no worker claimed them (D-530); a kind returns with the worker that runs it.

Authenticated mail callbacks retain and apply actual provider delivery evidence. Duplicate or out-of-order events never resend mail or rewind facts. Dispatch and reconciliation stay correlated with the original reviewed mail and its known outcome. Restricted backup, witness sync, copy expiry and restore are outside ordinary job dispatch and ordinary application secrets.

## Build and measured-load gates

During the build, prove recovery after interruption, duplicate prevention, bounded retries, complete scan-tail handling, stale-worker refusal and unknown-outcome reconciliation. Measure invocation duration and rate against required timing before enabling production schedules. Vendor selection or a free allowance proves no capacity, price or spending approval.

Per-tenant fairness, reserved security/cancellation slots and per-kind alert tuning belong to G-LOAD, the measured-load gate. It closes only after representative backlog/burst measurements identify starvation, lag and saturation, and after the selected scheduling/alert changes prove recovery across every affected kind and the scan tail. The [2026-11-29 measurement](../runbooks/load-measurement-2026-11-29.md) found that oldest-first claiming left one church's work waiting behind another church's backlog, in proportion to that backlog: 12 to 13 minutes for mail and 10 for file cleanup. Each worker's run now takes turns between tenants: a claim prefers the tenant with the fewest claims so far in that run, then the oldest due job. With N tenants holding due work of a kind, a tenant waits for its own queue times N over the kind's claims per tick, not for another tenant's backlog; the measured steady church waited at most one tick for every kind. The bound holds while no more tenants have due work of a kind than its claims per tick. Claim limits, leases, budgets and retries are unchanged, and no reserved slots, per-kind lag thresholds or alerts were set; the operator command in [background jobs](../runbooks/background-jobs.md) lists failed, interrupted and unknown work and recovers it. Production schedules stay off until Sebastian turns them on as configuration. This gate grants no additional deployment or spending authority.

Before customer data, [recovery](recovery.md) requires the restricted backup host, encrypted daily copies, current witness synchronization, key recovery and coherent restore evidence. Those jobs are not build kickoff prerequisites.

EXEC-001 through EXEC-012 and relevant schema/assessment/mail/file cases require future real claim-loss, late-worker, callback, crash, current-source and unknown-provider proof. Documentation checks establish only the inventory and schema alignment.
