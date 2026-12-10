# Tasks, recurrence and the obligation persistence kernel

This is the target for TSK-001–016. Owner/Admin administer tasks; a Member acts only on a task currently assigned to their actual account, including its named checklist/outcome operations. Read access, own-duty write, general edit/assignment and team-leader authority are separate. Use [current role policy](identity-access.md#req-idn-029), [Person reference registration](people.md#req-ppl-024) and [follow-up outcome contracts](meetings-follow-up.md#req-mtg-021).

Task states are `not_started`, `in_progress`, manual `blocked`, `complete`, and `no_longer_needed`; soft deletion is separate. Actionable excludes complete/no_longer_needed/deleted. Parent tasks and checklist rows have separate counts. Prerequisite blocking is advisory and differs from manual blocked. Current completion is human duty evidence, not automatic actual contact, commitment, training or readiness. Each accepted change uses a durable recorded outcome, unchanged reviewed state, attributable domain status history and shared audit with required effects/source revision in the transaction. External reminders dispatch from durable intent and report their actual outcome.


## Shared domain contracts


<a id="req-tsk-017"></a>

### REQ-TSK-017 — Smallest WP-024 kernel before finalize

WP-024 owns generated-obligation behavior shared with meeting finalization. A tenant, origin kind, originating meeting, Person and obligation kind identify one obligation, with at most one active managed task. Meeting-evaluation tasks use meeting and kind without requiring a Person. Source identity is protected and an unowned duty is explicit. Current task/obligation state, status history, audit, recorded outcome and required reminders agree. A no_longer_needed obligation survives task edits or soft deletion and cannot regenerate; source correction may supersede applicability while preserving history. WP-022 finalization and its required obligations/tasks succeed or fail together, with WP-024 as a direct prerequisite. WP-023 owns typed outcomes, contact evidence, eligible ownership and handoff. Closure proves uniqueness, retry and failure behavior with the actual WP-022 consumer. Internal APIs, connection sharing and storage layout remain implementation choices.

**Named cases:** TARGET-TSK-017.


<a id="req-tsk-018"></a>

### REQ-TSK-018 — Time types and deterministic DST resolution

Use distinct LocalDate, entered LocalDateTime +IANA zone+selected offset and resolved UTC Instant. A date-only task remains due throughout its stored church-local day and becomes overdue at next local-day start, even on 23/25 hour DST days. A timed deadline compares resolved Instant; undated stays undated/Unknown. Entered gap time refuses save and asks for a valid choice; entered fold displays both offsets and requires occurrence selection. Automatic recurring wall schedules use resolver version 1: earlier occurrence on fold, shift forward by the actual gap duration on gap, once per logical period/recipient regardless of retry. All-day due notice engineering default 09:00 church-local on due day; overdue notice 09:00 next local day. A timed due notice is at deadline and overdue notice 24 elapsed hours later; reminders do not redefine deadline state. Meeting 7/3/1 offsets are civil days retaining local wall clock, with the same automatic resolver and disclosed labels. Future timezone change previews boundary/recurrence/reminder changes, commits preference+replanning intent under unchanged reviewed state, preserves all stored LocalDate values/past instants/one-time future appointment instants, and does not resend delivered logical slots. Personal private-care weeks use confirmed author timezone separately; changing church zone never rekeys them. Runtime clock/asOf is injected/frozen and independent of host timezone; expiry/deletion uses elapsed UTC Instants.

**Named cases:** TARGET-TSK-018, B03-001, B03-002, B03-003, B03-004, B03-005, B03-006, B03-007, B03-008, B03-009, B03-010, B03-011, B03-012, B03-013, B03-014, B03-015, B03-016, B03-017, B03-018, B03-036, B03-037.


## Feature requirements

| Feature | Requirement | Target disposition | Owning packages |
|---|---|---|---|
| TSK-001 | [REQ-TSK-001](#req-tsk-001) | retained | WP-024 |
| TSK-002 | [REQ-TSK-002](#req-tsk-002) | retained | WP-025 |
| TSK-003 | [REQ-TSK-003](#req-tsk-003) | retained | WP-025 |
| TSK-004 | [REQ-TSK-004](#req-tsk-004) | retained | WP-023 |
| TSK-005 | [REQ-TSK-005](#req-tsk-005) | retained | WP-025 |
| TSK-006 | [REQ-TSK-006](#req-tsk-006) | retained | WP-025 |
| TSK-007 | [REQ-TSK-007](#req-tsk-007) | retained | WP-025 |
| TSK-008 | [REQ-TSK-008](#req-tsk-008) | retained | WP-025 |
| TSK-009 | [REQ-TSK-009](#req-tsk-009) | retained | WP-026 |
| TSK-010 | [REQ-TSK-010](#req-tsk-010) | retained | WP-026 |
| TSK-011 | [REQ-TSK-011](#req-tsk-011) | retained | WP-023 |
| TSK-012 | [REQ-TSK-012](#req-tsk-012) | retained | WP-023 |
| TSK-013 | [REQ-TSK-013](#req-tsk-013) | retained | WP-023 |
| TSK-014 | [REQ-TSK-014](#req-tsk-014) | retained | WP-024 |
| TSK-015 | [REQ-TSK-015](#req-tsk-015) | retained | WP-024 |
| TSK-016 | [REQ-TSK-016](#req-tsk-016) | retained | WP-026 |


<a id="req-tsk-001"></a>

### TSK-001 — Task queues, filters and pagination

**REQ-TSK-001.** Preserve My/All/Assignments, title search, closed status/priority/category/relation filters and sorting by due, priority, status, title or creation time. Pages default to 50 and allow at most 100 rows with deterministic ordering and null due dates last. Counts use the same authorized query scope, counting top-level tasks separately from checklist subtasks. The Team filter applies to My/All, not the independent Assignments contact-coverage view; foreign or unavailable teams reveal no names or rows. Filter changes preserve sibling filters and reset pagination. Concurrent deletion either permits coherent continuation or an explicit reset, without silent skips, duplicates or leaks. Pagination representation follows Everyfield patterns.

**Target operations:** `tasks.list`, `tasks.count`, `tasks.followUpCoverage`.

**Acceptance:** AC-TSK-001--TSK-001. **Named cases:** TARGET-TSK-001.

**TARGET-TSK-001 fixture:** 51 equal-key tasks, null due, deleted cursor, 2 sub tasks, My/All team filter and Assignments, foreign team. **Expected:** Stable complete paging/counts, separate child units and truthful filter/Assignments semantics.


<a id="req-tsk-002"></a>

### TSK-002 — Atomic task create/edit/delete

**REQ-TSK-002.** Full/quick task retains trimmed nonempty bounded title, safe description, state/priority/category, optional LocalDate/time, current same plant assignee, person/meeting/team relation, parent, recurrence and prerequisites. Reject facility relation and malformed/mismatched relation pair; explicit null clears. Generated obligation/evaluation relation/source identity is protected from ordinary edit. Validate current task, graph, series and related subjects; concurrent edits must preserve their invariants; edit+status+prerequisites/history and recorded outcome/intent commit all or none, with no failed response after hidden title change. Soft-delete parent+children coherently; generated obligation/history persists. Parent deletion reviews consequences and cancels live reminders without erasing already performed evidence.

**Target operations:** `tasks.create`, `tasks.edit`, `tasks.delete`.

**Acceptance:** AC-TSK-002--TSK-002. **Named cases:** TARGET-TSK-002.

**TARGET-TSK-002 fixture:** Whitespace title, invalid date/foreign assignee/facility, failing prerequisite edit, protected generated relation change, parent delete with children. **Expected:** Valid coherent task or zero effects; no partial edit/orphan compensation and protected obligation/history cannot be bypassed.


<a id="req-tsk-003"></a>

### TSK-003 — Completion, reopen and own-duty outcomes

**REQ-TSK-003.** Recheck actual assignee/current authority at execution; Member completes/reopens only own duty, Owner/Admin any current same plant task. Completion records effective completion Instant/actor, status history and required successor/outcome effects atomically. Same intent retry returns original recorded outcome and no duplicate event. Reopen clears current completion projection but retains prior history and recomputes current metrics/contact evidence where affected; it does not forge past success or unsend delivery. Recurring older occurrence reopen fails if another open successor exists and names it. Parent completion remains explicit human judgment. Person linked administrative completion never implies contact.

**Target operations:** `tasks.complete`, `tasks.reopen`, `tasks.changeStatus`.

**Acceptance:** AC-TSK-003--TSK-003. **Named cases:** TARGET-TSK-003.

**TARGET-TSK-003 fixture:** Assignee changed after preview, Member other duty, double complete/lost response, reopen older recurrence with open successor and person administrative task. **Expected:** Current own-duty and one completion result; history survives reopen, successor conflict named and no invented contact.


<a id="req-tsk-004"></a>

### TSK-004 — No longer needed without success credit

**REQ-TSK-004.** Retain no_longer_needed as closure distinct from complete. It suppresses open/overdue/due notices and actionable follow-up warnings but earns no successful task/48 h/contact credit. Generated immutable obligation records waiver permanently; edit/soft delete/replay/legacy fallback cannot regenerate waived task. Explicit reopen/correction with current state changes current state while preserving waiver history and one active obligation task. No bulk complete implicitly converts waiver into success.

**Target operations:** `tasks.waive`.

**Acceptance:** AC-TSK-004--TSK-004. **Named cases:** TARGET-TSK-004.

**TARGET-TSK-004 fixture:** Waive generated task then edit/delete/reconcile; counts/notifications/metric; explicit reopen and bulk complete mixed states. **Expected:** Waiver remains closed without credit/regeneration, explicit history/correction only changes current state.


<a id="req-tsk-005"></a>

### TSK-005 — One-level checklist subtasks

**REQ-TSK-005.** One parent level only: deny nesting/self parent/cycles and turning task with children into child. New child inherits the parent assignee when omitted. Owner/Admin may explicitly choose a currently valid same-plant assignee or null; a Member may create only under their own currently assigned parent and inherits their own assignment, with no other-account or null override. Tick/untick/reopen uses the actual child assignee for Member own-duty. Child tasks have no deadline, recurrence, obligation, completion automation or contact hook; inert template definitions create real child Tasks, with no separately persisted checkbox completion state. Subsequent parent edit previews intended child assignment changes rather than silently moving others. Child tick/untick has own completion history/current own-duty policy; parent never auto completes. Parent delete soft deletes children with history. Recurrent successor copy resets every checklist item, clears child due dates and completion facts, and copies no contact/outcome hooks.

**Target operations:** `tasks.listSubtasks`, `tasks.createSubtask`, `tasks.setSubtaskCompletion`, `tasks.removeSubtask`.

**Acceptance:** AC-TSK-005--TSK-005. **Named cases:** TARGET-TSK-005.

**TARGET-TSK-005 fixture:** Child nesting/self/cycle, implicit versus explicit assignee, tick last child, parent delete and recurring reset checklist. **Expected:** Exactly one level, scoped independent tick and no automatic parent/contact effect; successor has fresh unchecked children.


<a id="req-tsk-006"></a>

### TSK-006 — Advisory prerequisite DAG

**REQ-TSK-006.** Top-level same-tenant tasks have unique prerequisite relationships. Deny self, foreign and deleted candidates. Cycles are forbidden, including when concurrent opposite relationships are proposed. Show derived blocked badge for unfinished actionable prerequisite, distinct from manual blocked status; Complete, no_longer_needed, or an existing prerequisite soft-deleted after the edge was saved releases derived blocking. Deletion supplies no successful-completion/48-hour/contact credit and preserves the predecessor and edge history. Badge is advisory and does not prevent explicit allowed completion. Current/history edge correction is audited and retry-safe; no generalized project work flow engine.

**Target operations:** `tasks.replacePrerequisites`, `tasks.listPrerequisites`, `tasks.prerequisiteCandidates`.

**Acceptance:** AC-TSK-006--TSK-006. **Named cases:** TARGET-TSK-006.

**TARGET-TSK-006 fixture:** A→B→C→A, concurrent A→B/B→A, waived versus open prerequisite, delete an existing predecessor after saving its edge, manual blocked and foreign edge. **Expected:** DAG/integrity enforced atomically; waived or soft-deleted existing predecessor unblocks the dependent without success/contact credit or history loss. Advisory badge differs from status or a hard completion gate.


<a id="req-tsk-007"></a>

### TSK-007 — Atomic recurrence and single open occurrence

**REQ-TSK-007.** Daily/weekly/biweekly/monthly/quarterly/yearly rules retain interval and inclusive end LocalDate, series ID/source version and optional local time. Completion creates exactly one successor by one interval from current due LocalDate, or completion LocalDate when undated, clamping month/year end. Late completion intentionally may produce already overdue successor; no skip-ahead/backfill service calendar. Completion+successor+all reset checklist items/history/reminder intent commit atomically, with unique one open series and predecessor→successor identity as arbiters. Retry converges; failure does not require user reopen/recomplete. Stop recurrence preserves history; older reopen refuses open-successor collision. Zone edit previews future wall recurrence and resolver applies once; inherited due LocalDate remains explicit.

**Target operations:** `tasks.configureRecurrence`, `tasks.completeOccurrence`, `tasks.findOpenOccurrence`.

**Acceptance:** AC-TSK-007--TSK-007. **Named cases:** TARGET-TSK-007.

**TARGET-TSK-007 fixture:** January 31 monthly, leap February/yearly, end date equal/after, late completion, 2 concurrent complete, fail child copy and older reopen. **Expected:** Correct clamp/inclusive boundary, one atomic fresh successor or rollback; late overdue is visible and history/single open invariant remain.


<a id="req-tsk-008"></a>

### TSK-008 — Bounded bulk completion and reschedule

**REQ-TSK-008.** Accept at most 100 deduplicated IDs with frozen reviewed selection and unchanged state of each reviewed row. Prevalidate shared request/date/policy, then run bounded independent task changes for completion/recurrence or reschedule/reminder intent, returning exact success/noop/missing/deleted/foreign/closed/unauthorized/stale/conflict outcomes and remaining IDs. No generic failure hides committed rows. Own-duty bulk complete rechecks assignee per row; admin reschedule cannot invent due dates on unselected tasks. Replay intent resumes only unsettled rows, completed recurrence cannot duplicate and one bad row does not claim whole batch success.

**Target operations:** `tasks.bulkComplete`, `tasks.bulkReschedule`.

**Acceptance:** AC-TSK-008--TSK-008. **Named cases:** TARGET-TSK-008.

**TARGET-TSK-008 fixture:** 100 IDs including duplicates/missing/foreign/waived/reassigned; fail after 3 commits and lost response; invalid date. **Expected:** Exact per row receipt and resumable pending work, no replayed recurrence or hidden partial success; invalid shared input writes zero.


<a id="req-tsk-009"></a>

### TSK-009 — Versioned task template preview/import

**REQ-TSK-009.** Keep canonical phase/category template keys, descriptions, priorities and relative LocalDate offsets through immutable versioned reference. Preview exact selected count and normalized safe markdown; import ordinary top-level tasks assigned current importer unless explicit reviewed eligible assignee. Reviewed operation ID makes transport retry idempotent; a step already live in the plant's tasks is skipped, so a new import adds only missing steps. Existing task text/dates never change from reference update. Reject stale version/invalid keys whole import; no source-row count substitute for reference content fidelity.

**Lost connection on Add.** When an Admin has a checklist preview open and the network drops before they click Add, clicking Add shows "We did not hear back from the server. Try again; it will not save twice." and adds no tasks. When they are back online and click Add again, the tasks are added once. The failed attempt leaves no duplicate set.

**Discovery starter steps.** The Phase 0 checklist `discernment-and-preparation` is also a Discovery planter's starter list (REQ-IDN-016). Before there is a church, /tasks shows its six steps, each with its title, description and whether it is done, and the planter checks them off; nothing else in Tasks opens. When the planter starts a church, each step becomes an ordinary task of that church through the same task insert and status-history writers: assigned to the planter, with no due date, and complete with its completion time and the planter in its history when it was checked off. They are then edited, reopened and completed like any other task. The church's Phase checklists can still offer the Phase 0 checklist.

**Suggested steps on Wiki articles.** Each checklist item is a suggested step on one Everyfield Source Wiki article of its phase; the step list in `docs/reference/wiki/steps.json` holds each step's title, description, one-line reason and optional subtasks, and the checklists only reference steps (D-3162). An Owner or Admin reading the article adds one step, or ticks several and adds them together, assigned to themselves or another current member of the church plant: each becomes an ordinary undated top-level task with the step's subtasks underneath. A task remembers its step until it is deleted. A step whose task is open or done shows "In your tasks" or "Done" with a link and cannot be added again, whoever holds it; checklist imports, Up next and Discovery conversion record the step too, and skip steps already in the tasks (D-3163). Checklist imports keep their relative due dates (D-3164). Members, sending church and network seats and Discovery planters see the steps without a way to add them. The task panel names the article a step task came from.

**Organization step lists.** A church plant reading a sending church's or network's version of an article sees that organization's list ([Wiki](knowledge-documents.md#suggested-tasks-on-articles)) and adds from it the same way. A task added from it keeps the organization's wording and remembers the organization; a reworded task shares its Everyfield step, so a step added from either list shows "In your tasks" on both and is never added twice. Up next reads the list of the church plant's preferred source for the article, falling through its Wiki source order to the first source with a copy; one person's Source choice or personal default never changes it. When the organization drops a step or hides its copy, or the church plant leaves it or stops sharing Wiki, the plant stops seeing that list and every task it already added stays as it is; its task panel line no longer links to a version the plant cannot read. The organization never adds tasks to a church plant's list or sets due dates.

**Target operations:** `tasks.listTemplates`, `tasks.previewTemplate`, `tasks.importTemplate`, `tasks.addSteps`, `tasks.readStepStates`, `tasks.readStepOrigin`.

**Acceptance:** AC-TSK-009--TSK-009. **Named cases:** TARGET-TSK-009.

**TARGET-TSK-009 fixture:** Canonical selected keys/offsets, lost response/retry versus new intent, stale version, source plain multiline text. **Expected:** Exact reviewed task set once per intent, deliberate repeat possible, content/date/version truthful and existing work unchanged.


<a id="req-tsk-010"></a>

### TSK-010 — Up next: suggested steps released by phase and real signals

**REQ-TSK-010.** Owners and Admins see an "Up next" list on the Overview home: suggested Wiki steps of the phase the church plant is in, released a few at a time as real things happen. A release puts at most 3 new steps into Up next in any 7 days, across every cause together, in article order (steps.json order within the phase); the rest wait for later weeks. A phase move, back or forward, is the one exception: it fills Up next to 3 open steps of the new phase at once, whatever earlier releases that week used, and Up next never shows steps of a phase ahead of the current one. A step is released at phase entry by default, or when its `release` cause in `docs/reference/wiki/steps.json` holds: Launch Sunday set for the first time, the first Vision Meeting finalized, another step finished (its task completed) or marked Not for us, or a sign of the current phase showing Met. Changing the Launch Sunday date later, or finalizing a second Vision Meeting, releases nothing new. Launch-week steps (Post the final week reminder, Rest the day before launch and every step of the six Launch Sunday-day checklists: setup and teardown, signage and parking, greeters and ushers, children's ministry, worship team, assimilation) are released only once Launch Sunday is 7 days or fewer away in church-local days, and never while no Launch Sunday is set; the list and the window live in `packages/domain/src/tasks/upnext.ts`. Up next releases only the current phase's steps, never earlier phases'. Nothing in Up next is dated, overdue or behind; no task is created and no phase moves on their own. Catch up: phases a church plant never worked in Everyfield (below the phase declared at onboarding, or passed over by a forward move) are earlier phases; their steps never enter Up next or Tasks on their own. Owners and Admins of such a plant get an optional Catch up list of those steps grouped by phase, where they mark steps Already done or Not for us (with Undo), or add them as undated tasks, one at a time or in bulk; an answered or added step leaves Catch up and never appears in Up next.

**Answers.** Add makes the step an ordinary undated task assigned to whoever clicked, with the step's subtasks, and the step leaves Up next for every Owner and Admin; the same request key never adds twice. Not for us, and a step already in the plant's tasks (open, done, or added and later deleted), never shows in Up next again at any phase. Later hides the step until 14 days pass or the plant moves to another phase, whichever comes first; it returns without counting as new. Meanwhile "N saved for later" at the bottom of Up next opens the saved steps, each with its title, reason and source line ("From … · Suggested by … · Read the article") and an Add button. Later and Not for us can be undone from the toast. Add can be undone too: its "Added to your tasks." toast offers Undo and View. Undo removes the task Add made, with its subtasks, and puts the step back where it was (in Up next, or in saved for later if it was added from there), with no new release and no notice; it can then be answered again. A task changed since Add (edited, started, completed, waived, a subtask ticked, reassigned or deleted from Tasks) stays as it is, the step stays out of Up next, and the toast says so. A step task deleted from Tasks still never returns to Up next. Members, sending church and network seats and Discovery planters see no Up next, and the commands refuse them with nothing changed.

**Sources.** Each step links its article on the church plant's preferred Wiki source for that article, falling through to the next source in the plant's Wiki source order that has a published copy, then Everyfield. One person's Source dropdown choice or personal default never changes Up next. When that source is a sending church or network version with its own list, Up next draws that article's steps from the organization's published list instead: a reworded step shows the organization's wording under the same step identity, a step the organization removed is never released, and a step it added is released at the article's phase after Everyfield's steps of that article, under the same weekly limit with Add, Later and Not for us. A step already in the plant's tasks in either wording never shows again. When the plant stops sharing Wiki with the organization, leaves it, or the organization hides its copy or publishes without a step, Up next falls through to the next source and drops what that source no longer lists; tasks already added stay as they are.

**When releases run.** A phase move releases the new phase's first steps in the same transaction, so they show on the Overview home right after the move, with a one-time line naming the new phase. Setting Launch Sunday the first time, finalizing the first Vision Meeting, completing a task a waiting step depends on and choosing Not for us release in their own transaction. A sweep in the scheduled jobs looks at every plant once a day, which releases the weekly rest and steps that wait on a phase sign. The scheduled jobs send each release, within about 15 minutes, one in-app notice to each current Owner and Admin that opens Up next, and the next planter digest carries one line about the new steps (see [notifications](communications-notifications.md)).

**Phase looks ready.** When every sign for the current phase shows Met, Up next shows one card saying the phase looks ready, with a link to the Journey page; the phase moves only when someone moves it there. Dismissing the card hides it for every Owner and Admin until the daily sweep sees one of the phase's signs not Met. Post-Launch has no card.

**Findings order Up next.** A step in `docs/reference/wiki/steps.json` can name the Plant Intelligence lenses it helps, using only the eight lens keys (`vision`, `ownership`, `critical_mass`, `cohesion`, `prayer`, `generosity`, `leadership`, `training`); `bin/wiki check-steps` refuses any other key. Up next reads the church plant's latest complete Plant Intelligence result that assessed its current phase. A release takes the waiting steps that name a lens marked Attention first, then those for a Watch lens, then the rest in article order, still within 3 new steps in any 7 days; a step that names several weak lenses ranks by its weakest. The list shows the current phase's unhandled steps the same way (Attention, Watch, then the rest as before), followed by open steps of earlier phases. A brought-forward step shows one line naming its lens and why it came up now, linking to that lens in the plant's Plant Intelligence view; it never reads as a score, a grade, "behind", "required" or a count of what is missing. With no complete result for the current phase (none yet, or only one for another phase), Up next keeps article order; a newer pending or failed run never replaces the complete one. A new result changes the next release and the list, and releases nothing by itself: the weekly limit, steps waiting on another step, a milestone or a sign, Later, Not for us and steps already in the tasks behave as above. The notice and the digest line name no lens or finding, and Members, sending church and network seats and Discovery planters see nothing new. Reading and releasing use the persisted result only and make no model call.

**Replaces the phase offer.** There is no one-time "Checklists for …" offer after a phase move, in Tasks or through Evry. Phase checklists can still be added in full from Tasks, and steps already in the tasks are skipped (REQ-TSK-009).

**Catch up.** A church plant that starts in Everyfield partway through its journey is not handed earlier work. Its earlier phases are every phase below the phase declared at onboarding, plus every phase passed over by a forward move (1 to 4 passes over 2 and 3), less any phase it later worked in. Their steps never enter Up next, and nothing creates tasks for them, so nothing from them is dated or overdue. Up next opens with a "Starting partway through?" card naming the plant's current phase (for example "Phase 5, Launch Sunday"), with Open Catch up and Not now. Not now, Close Catch up on the list itself, or the first step marked Already done, set aside or added in Catch up hides the card for good for every Owner and Admin; a "Catch up on earlier phases" link then stays at the bottom of Up next. Not now and Close Catch up write nothing else. The Catch up page (`/overview/catch-up`) lists the earlier phases' steps grouped by phase in phase order, each with its reason, its article on the plant's preferred source and an Add button; a phase with no steps left is hidden, and with none left at all it says "You're all caught up. Nothing left from earlier phases." Steps are ticked one by one or with "Select all in {Phase}", and the bar then marks them Already done or sets them aside as Not for us in one go, both with Undo, or adds them to the tasks. Already done creates no task and does not change the phase. An answered or added step leaves Catch up and is never released into Up next, even if the plant later moves into its phase; a set-aside step can still be added from its article. Added steps are ordinary undated tasks with their subtasks, assigned to whoever clicked. A plant that started at its first phase and never skipped one has no card, no link and no Catch up page. Members cannot open it, and every Catch up command refuses them with nothing changed.

**Target operations:** `tasks.readUpNext`, `tasks.answerUpNext`, `tasks.dismissPhaseReady`, `tasks.readCatchUp`, `tasks.answerCatchUp`, `tasks.dismissCatchUp`.

**Acceptance:** AC-TSK-010--TSK-010. **Named cases:** TARGET-TSK-010.

**TARGET-TSK-010 fixture:** A plant with more than 3 releasable steps in its phase, a first and a changed Launch Sunday, a first and a second finalized Vision Meeting, a completed prerequisite task, a sign turning Met, Later, Not for us, Add twice and a Member. **Expected:** At most 3 new steps a week, each cause releases only its own steps once, answers hold across phases, one task per Add, and the Member changes nothing.


<a id="req-tsk-011"></a>

### TSK-011 — Generated Vision/evaluation tasks

**REQ-TSK-011.** Use REQ-TSK-017 and REQ-MTG-020/021 for first-Vision obligation and managed-evaluation task production. Capture exact origin/Person/key and resolved 48 hstart; due LocalDate +2 separate. Manual follow-ups and distinct same-day meetings keep distinct identities. Missing eligible assignee is visible Needs owner. Protected source and persistent waiver prevent edit/delete/replay regeneration. Completion metric and contact freshness remain separate, correction history retained.

**Target operations:** `tasks.ensureObligation`, `tasks.ensureManagedTask`, `followups.readObligations`.

**Acceptance:** AC-TSK-011--TSK-011. **Named cases:** TARGET-TSK-011, ROLE43-008, ROLE43-015.

**TARGET-TSK-011 fixture:** Zero Vision evaluation, prior only team attendance, two same-day Vision origins, no lead title, waiver edit/delete and 48 h DST boundary. **Expected:** Required origin work exists coherently with correct unique identity/ownership and separate metrics.


<a id="req-tsk-012"></a>

### TSK-012 — Eligible follow-up assignment and uncovered contacts

**REQ-TSK-012.** Eligible owner is actual account linked live same plant committed stage Person(core_group/launch_team/leader) with current seat; shared email/unlinked contact cannot own. Current demotion/access loss resolves stale assignee Needs owner even if stored ID remains. Assignment validates current eligibility at execution, derived labels from stored Person not client name. Manual create+assign may remain undated and has distinct manual origin; no invented due date or 48 h lineage invented. Assignment view shows actionable open tasks, grouped current owners, uncovered contact coverage without claiming urgent task when no explicit duty exists. No lead title-based authorization.

**Target operations:** `tasks.followUpCoverage`, `tasks.assignFollowUp`, `tasks.createFollowUp`.

**Acceptance:** AC-TSK-012--TSK-012. **Named cases:** TARGET-TSK-012, ROLE43-008, ROLE43-015.

**TARGET-TSK-012 fixture:** Linked committed versus demoted/unlinked/shared mailbox; current seat removed; uncovered no-task contact and manual undated create. **Expected:** Only actual currently eligible owner assigned, stale Needs owner visible and no due/urgency/metric facts fabricated.


<a id="req-tsk-013"></a>

### TSK-013 — Explicit demotion/seat-removal handoff

**REQ-TSK-013.** Preview exact actionable parent follow-ups owned by departing/demoted account and currently eligible recipient. Review selection/revisions, then move bounded≤100 tasks in one all-or-nothing change with history/reminder intent/receipt; larger selection uses durable named chunks and moved/remaining IDs under one intent. Decline writes nothing and all unresolved duties remain visible Needs owner. Foreign/ineligible recipient, stale selection or protected Owner exception refuses before chunk effects. Closed/waived/deleted tasks never reopen. Account/Person and former duty history remain.

**Target operations:** `tasks.planHandoff`, `tasks.executeHandoff`.

**Acceptance:** AC-TSK-013--TSK-013. **Named cases:** TARGET-TSK-013.

**TARGET-TSK-013 fixture:** Demotion with open/complete/waived tasks, decline, recipient loses eligibility after preview, 101 task chunk response loss. **Expected:** Exact reviewed open handoff or no write, durable moved/remaining results and retry without duplicate/reopened closed work.


<a id="req-tsk-014"></a>

### TSK-014 — Versioned due and overdue reminder producer

**REQ-TSK-014.** Schedule due notice and defined overdue notice from REQ-TSK-018; skip settled/deleted/unassigned/undated tasks. Unique logical task/revision/type/recipient delivery intent and notified occurrences avoid resend after retry/zone edit. Status/delete/reassign/reschedule cancels and version-replans pending intents atomically with task. Dispatch rechecks current task state/assignee/version/tenant/consent/suppression and deadline; stale queued notice cannot send to old owner. Failure has durable retry/reconcile outcome, no accepted/delivered claim from mere intent.

**Target operations:** `notifications.syncTaskReminders`, `notifications.cancelTaskReminders`.

**Acceptance:** AC-TSK-014--TSK-014. **Named cases:** TARGET-TSK-014.

**TARGET-TSK-014 fixture:** Date-only DST due, timed deadline, undated/unassigned, change assignee before claim, settle after queue and zone edit delivered slot. **Expected:** Correct local deadline/reminder and current recipient only; no terminal/old-owner duplicate and transport reported honestly.


<a id="req-tsk-015"></a>

### TSK-015 — Attributable status history across every writer

**REQ-TSK-015.** All status writers(native/Evry/bulk/generated evaluation/recurrence/correction) append previous/new state, effective Instant, recorded Instant, actual actor or identified system cause, the known outcome in the same all-or-nothing change. Preserve initial creation state and close/reopen/waiver lineage. No-op retry creates no fake history. Read history requires current owned task scope, retains soft-deleted receipt as allowed and never renders anonymous source trigger rows as full actor evidence. Shared audit is not universal public browser/export or retention exemption.

**Target operations:** `tasks.statusHistory`.

**Acceptance:** AC-TSK-015--TSK-015. **Named cases:** TARGET-TSK-015.

**TARGET-TSK-015 fixture:** User/bulk/system managed completion, no-op retry, corrected outcome, reopen, foreign history request. **Expected:** Every real transition attributable once and current state agrees; no fake anonymous history or cross-tenant read.


<a id="req-tsk-016"></a>

### TSK-016 — Safe Markdown descriptions and previews

**REQ-TSK-016.** Create/edit/template paths normalize bounded≤50000 character description with explicit empty clear. Preserve plain-text paragraphs/newlines/meaning and safe markdown; raw HTML and script are kept as inert literal text and shown as plain text, never rendered as HTML; links with dangerous URL schemes are reduced to their label, so dangerous URL schemes are removed. Preview snippet derives from same canonical text as full render and contains no executable markup. Use shared client-safe contract types without importing database runtime into UI. Description content is data, never agent/tool instructions.

**Target operations:** `tasks.normalizeDescription`, `tasks.previewDescription`.

**Acceptance:** AC-TSK-016--TSK-016. **Named cases:** TARGET-TSK-016.

**TARGET-TSK-016 fixture:** Multiline plaintext, java script link/script HTML, empty clear, long text cap and matching full/preview. **Expected:** Meaningful safe text renders consistently, malicious content cannot execute or grant tool authority and empty clear works.


## Consumer closure and proof

[Build progress](../build-progress.json) records implementation milestones as of 2026-10-22 at PR #235, except WP-017–039, WP-071 and WP-072, which T-290 refreshed on 2026-11-13; evf v2's task records are still the live state. Execute the named future cases through real domain requests, disposable PostgreSQL constraints/races/fault injection and native/reviewed-Evry browser paths where surfaced. Prove current authorization again at execution; no test/source count or file presence is runtime proof. Include registered Person references, assessment freshness, exact partial/committed receipts, correction limits and failure outcomes at each owning consumer closure. Domain adapter files are owned by their specific feature packages; shared Evry runtime/catalog/review UI has one integration owner.
