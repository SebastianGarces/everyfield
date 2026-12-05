# Launch preparation, guests and debrief

LCH-001–010 preserve Launch as one plant-owned aggregate and journal, with ordinary Tasks for preparation and real People links for guests. LCH-011 recurring post-launch services/worship/volunteer scheduling is excluded. Native UI and Evry share current scoped commands; every durable Evry effect needs exact review. Owner/Admin share routine launch administration; a CRM lead title is not authority. No launch action silently moves phase, sends mail, creates follow-up or imports Vision Meeting side effects.

## Schedule and readiness

LCH-001 sets/moves/postpones/recommits the canonical planned local date with expected launch revision and attributed reason. Validate real YYYY-MM-DD date and note ≤2,000 characters. Planning/scheduled/postponed/completed reflect actual saved state; postponement clears the active target date only through deliberate operation and retains former dates. Identical replay/no-op returns prior receipt without another journal event. A changed planned date never rewrites a task's assignee/date/status.

LCH-002/010 journal saves before/after dates/status, event kind, actual actor and occurrence time; actor deletion retains minimal legitimate attribution without private identity payload. LCH-008 workspace/dashboard countdown uses one church-local date calculation, handles no date/postponed/elapsed/completed and distinguishes planned versus actual occurrence. Zero attendance is recorded zero; absent is unknown. Load failure is unavailable, not no launch.

LCH-012 lets an Owner or Admin set, change or clear one launch-team goal, a whole number from 1 to 10,000 on the launch row (D-3466), revision-checked, idempotent and in Launch history; a Member only sees it. The Launch plan shows it beside the count of live People in the Launch team stage (D-3465). With none recorded it stays missing: no 30, Playbook or sending-church default. It changes no person, stage, milestone, task or phase. Evry reads it (D-3467) and, for an Owner or Admin, prepares a review card that sets, changes or clears it only when approved, using only a number the user gave (D-3473).

LCH-003/009 seeds missing fixed readiness items idempotently by `(plant,launch,template_key)` plus `(milestone,task_template_key)`. The nine Playbook milestones expand to 23 ordinary undated `launch_prep` Tasks; Tasks owns later edits/assignment/due/status. First schedule and bounded nine/23 initialization share one all-or-nothing change with history, audit and the recorded outcome. Preserve source descriptions and authoritative wording in the reference inventory. Repair incomplete seeding creates only items missing due to incomplete initialization under current scope/source version; retained seed identity/receipt and deleted-link/task tombstones distinguish deliberate user deletion, which repair never resurrects. It cannot reset/delete existing tasks or mark readiness complete.

| Fixed template key | Milestone / number of initial Tasks |
|---|---|
| operations.equipment_on_site | Set-up equipment on site / 3 |
| operations.setup_training | Set-up and tear-down training held / 3 |
| operations.worship_center | Worship Center secured and rehearsed in / 2 |
| launch_team.prayer_and_fasting | Prayer and fasting underway / 2 |
| launch_team.pre_launch_services | Three pre-launch services held / 3 |
| launch_team.ministry_training | Ministry training 90–100% complete / 3 |
| promotion.plan | Promotion plan chosen / 2 |
| promotion.implemented | Promotion plan implemented / 3 |
| promotion.partner_churches | Partner churches announcing the launch / 2 |

LCH-004 manually completes or reopens a milestone with current authority, unchanged reviewed state and same-transaction recorded outcome and history. Open linked tasks are allowed. The linked-task digest refuses only a stale reviewed view, not incomplete work. A deleted/reopened/reassigned task immediately affects derived progress; progress is not a cached authoritative completion counter. LCH-005 completes/reopens linked Tasks using normal task subject/assignee/administration predicates, not a launch bypass. Already completed history remains attributable and source changes do not create automatic demotion. Evidence-governed guest/debrief criteria below cannot be overridden by a manual checkbox.

The actual prelaunch practice source is Meetings type `pre_launch_practice`, with three distinct valid held/completed nonfuture occurrences and correction/void history. A team rehearsal, duplicated meeting ID, canceled/future practice, or ordinary Vision Meeting is not that evidence. Preparation task completion alone does not prove three services occurred. Practice may use ordinary agenda/location/guests; it creates no Vision kit/number/card/evaluation/follow-up/training credit. The source rubric/Playbook and evidence owners remain distinct.

## Actual Launch and named guests

LCH-006 opens once the church-local date reaches the planned Launch Sunday (a launch held earlier moves its planned date first) and records actual nonfuture Launch local date, aggregate attendance/decisions and optional bounded outcome text independently from planned date. Counts are nullable integers 0–1,000,000, outcome text ≤10,000 characters. Neither an elapsed target date nor milestone/task completion fabricates actual occurrence/outcome. LCH-007 corrects saved actual facts with unchanged reviewed state, before/after provenance and no-op/replay semantics; original record remains in history. Correction updates material evidence revision in the same all-or-nothing change and never silently demotes an advanced phase.

In Launch attendance, choose an existing same-plant Person or enter the real supplied display name to create and link the guest atomically with `launch_guest`. Single supplied name is valid; phone/email optional; no fabricated surname/account. Offer ordinary duplicate selection and explicit merge elsewhere; never merge by name or claim identities from aggregate count. Relation and Person references register with normal merge/retirement/unmerge integrity. Correction/void of a relation is history, not destructive loss of Person history. Aggregate headcount can include people not named individually; named roster need not equal headcount.

## Formal debrief and criterion evidence

The questionnaire has versioned drafts/submission/correction history and six areas: actual date/attendance, what went well, what to change, welcoming/children/worship/logistics, guest follow-up plan and operational support needed from sending churches/networks. It reuses canonical actual Launch fields rather than a competing copy.

The guest area asks once: **Was there anyone that visited as a guest and has not been entered by name into our People CRM?** No asks nothing more. Yes asks how many, a positive integer within count bounds. There is no Finish guest entry action/receipt, extra attestation, waiver, placeholder Person, inferred zero or roster subtraction. Valid deliberate submission completes debrief even if guests remain unentered; incomplete stays draft. No arbitrary prose minimum, per-topic status grid or numerical quota.

| Latest valid submitted/current corrected answer | `guest_data_entered` | `debrief_done` |
|---|---|---|
| No | Met, with dated author-reported no remaining unnamed guests | Met |
| Yes and positive count | Not met, with reported count remaining | Met |
| Unanswered or provisional draft only | Unknown | Draft does not complete |

A later incomplete draft does not replace previous valid submitted evidence. Correction retains form version, original answers, actor, submission/correction time and current valid receipt. Current criterion/milestone displays derive from that same producer without a second manual signal. Debrief follow-up plan is a plan, not actual contact. There are no automatic next-step task/contact/email/support dispatches. Explicit proposed Tasks are separate exact-reviewed normal Tasks commands and receipts; a compound Evry review must display every required durable effect rather than hide it behind submit.

## Reviewed operational summary

Keep a separate short human-written editable summary draft. Plant administrator previews/reviews exact outgoing text and explicitly publishes a version. Questionnaire save/submission never publishes; raw reflections/support notes or Guest DTOs are not automatically copied. Individual guest information is excluded by the human publication contract; no promised model redaction/name detector. Published correction is another reviewed version/history with unchanged reviewed state.

Organization reads disclose only the whole published revision under current exact-organization `shared_findings` health/results plus every contributing source category in a frozen domain-owned provenance union. Native Launch/debrief evidence binds to the Meetings sharing category; actual People/Tasks/Ministry contributors add their respective categories. The union is declared by explicit structured source references in the reviewed summary, never inferred from prose/model. Manually written Launch-only summary has Meetings as baseline. Unknown lineage/category mapping denies organization publication/read until corrected; a misleading summary cannot gain permission by claiming an empty source list. No new sharing menu/toggle is introduced.

A direct deliberately published human summary is visible immediately to its currently eligible recipients. It is not a PI/organization/location model assessment and does not use their human-opened-or-72-hour release gate. Conversely, summary publication does not open unreleased model results. Questionnaire supplies bounded current submission/missing-guest evidence to PI; raw narrative/guest identities/private care do not become model/organization input. Revocation/ending one affiliation denies that organization and leaves independent valid ones intact; no organization writer gains plant authority.

## Post-launch measurement and proof

Phase-six post-launch 48-hour guest follow-up is **Unknown/unmeasured** where no approved post-launch origin supplies actual obligations/contact/elapsed-time evidence. Retain authoritative rubric wording, identify missing inputs and never substitute prelaunch Vision follow-up performance, a named guest roster or submitted follow-up plan as measurement. No recurring services origin or phase-six exit criterion is invented.

WP-045 supplies base workspace/evidence display; WP-046 owns actual Launch guest/debrief/summary integration; WP-047 consumes actual published-summary DTO under scoped sharing and therefore requires WP-046. WP-011/015 provide People identity/reference integrity, ordinary Tasks provides explicit next steps and WP-075/076 adapt operational reads/reviewed writes. LCH seed source is versioned reference data, not a practice-event producer. Named LAUNCH46-001–023 and LCH semantic fixtures exercise once-only seed repair, live-task race, actual versus target date, single-name guest/duplicate selection, guest/debrief truth table, incomplete later draft, correction/no-op, reviewed summary isolation, two independent affiliations and phase-six Unknown. All SQL/browser/runtime proof remains future; nothing has been implemented or sent.
