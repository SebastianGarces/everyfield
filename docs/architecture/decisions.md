# Architecture decisions

These owner and coordinator rulings govern the current build. Later rulings override earlier mechanisms. [Everyfield patterns](patterns.md) records the current implementation defaults; requirements and acceptance cases define product behavior.

## D59, 2026-10-19: one actor per request

Resolve the verified session, account, selected owner and seat once per server request and share that context across its callers. Domain reads accept it; writes confirm current authority when changing data. C13 refines read checks; D70 refines write checks.

## D65, 2026-10-19: one app-wide authentication path

Every server mount uses the shared cached session and viewer lookup and one shared web database pool, keeping a separate role only where a distinct login requires it.

## D66, 2026-10-19: code quality is part of review

Every verifier review includes a Code quality section with concrete simplifications and a verdict. Working code that adds needless layers, duplicates patterns or keeps dead code still requires changes.

## D67, 2026-10-19: People uses page numbers

People lists, cards and pipeline columns use page numbers with filters in the URL, superseding cursors (D50 and the cursor parts of D46/D47). A page past the end shows the last page or an empty state, never an error.

## D68, 2026-10-19: one fast pipeline move

One pipeline move is one server action and one transaction, returns only the changed columns and updates optimistically. Target: under 300 ms of server time on a production build.

## D69, 2026-10-19: bounded write work

Every simple write sends a fixed small statement count and returns only changed data. The shared statement census (tests/integration/writes/limits.json, bin/dev census) holds the budgets; see patterns.md, Performance and Verification.

## D70, 2026-10-19: shared write and audit patterns

Follow [Everyfield patterns](patterns.md): authority in the write, one append-only audit record with permitted changed fields, request keys only for repeatable actions, conflict checks where concurrent edits require them, and recoverable jobs for side effects. Audit, privacy, safe retries and recoverable consequences remain required; a deviation needs a product reason in the PR.

## 2026-10-19: performance budget and optimistic UI

Every simple read or write completes in under one second end to end on a production build; reports and analytics may take longer when their PR says so. A review judges only the slowness a PR adds: slowness main already has, measured the same way, is recorded with its owning task and does not count against the PR.

## D72, 2026-10-19: plan and schema grow with features

Later packages design and migrate their own tables when their features are built and tested; no speculative whole-app schema. Keep authentication, early-access data and the migration ledger. D111 governs production migrations.

## D74, 2026-10-20: preview slots

Builders and verifiers get preview slots first. No agent stops a preview that belongs to another workspace.

## D75, 2026-10-20: S1 plan review

Sebastian approved the S1 plan review. A case is an acceptance gate for a package only when that package or one of its dependencies owns every operation the case calls; the package context plan check enforces this, and the case-action baseline is empty. WP-016, WP-021, WP-052 and WP-060 are retired into WP-017, WP-020, WP-051 and WP-059. Tables on main are not a contract: S1 briefs say so, and the schema reference is labelled as the current schema on main. The internal Evry steps evry.claimEffect, evry.appendAudit and evry.recordEffectResult are no longer catalog operations; an executed effect writes its audit record with the change. Their former authority rule, "required owning domain consequence or bounded operator protocol", now applies to evry.executeProposal. This keeps every gate provable when its package closes and keeps requirements free of mechanisms.

## C13, 2026-10-21: live access inside every tenant read

A read that returns tenant data checks the live session, seat, role and lifecycle inside the same statement, with no extra statement, because the actor resolved at the start of a request may have lost access since. access.liveRead in packages/domain/src/access/session.ts is that check as one condition; a stream or worker repeats it in every statement it runs.

## D77, 2026-10-21: Evry model spending during development (G-SPEND, Q1)

Sebastian approved paid model use for Evry during development: "in regards to G-SPEND we are prob looking at $40/mo tops during development... We are likely to use GPT luna". Evry uses OpenAI gpt-6-luna through the AI SDK, the exact id the OpenAI models list returned on 2026-10-21. A deployment selects it only when its server environment sets EVRY_MODEL=gpt-6-luna and OPENAI_API_KEY (amended by D107: production and any unrecognized deployment kind also need a verified provider record). Each database keeps a monthly spend counter. Before the provider sees a paid model call, the call reserves its worst-case cost in one statement, which refuses it when the month would pass EVRY_MONTHLY_CAP_USD (default 20 USD). The worst case counts one input token for each UTF-8 byte of the request, which no byte-level tokenizer exceeds, plus the call's output limit, at the long-context price when the bound passes 272,000 tokens. The call then settles to its reported usage. A call that never reports usage keeps the whole reservation, and deleting conversations never lowers the counter. The shared development database and production together therefore stay within 40 USD. Automated tests and CI use only the scripted model and make no paid calls. A different model or a higher limit needs Sebastian's approval again.

## D78, 2026-10-22: migrations apply by name and new ones take a timestamp

Migrations apply by name in name order, and a new one is named by its UTC creation time (YYYYMMDDHHMMSS_name). An applied migration whose bytes changed is refused. After merging main, regenerate a migration only when both sides changed the same table.

## C88, 2026-10-22: one-statement path or established path

A native write declares which way it runs (#230). It runs as one statement with no BEGIN or COMMIT ("single") only when every check it makes is on rows its final statement locks again, or on a database constraint. Every other write runs on the established path: BEGIN, the write gate, its locked reads, the write and COMMIT. That includes any write that depends on another row's value (a time zone, a setting, a parent's state), a count or limit, or uniqueness without a constraint, because a statement's snapshot predates its locks and a lock refreshes only the rows it locks. Every write is established unless it declares "single", and a write never returns from established to single. The write path type in packages/domain/src/operations/writes.ts holds the rule, and the Performance section of [Everyfield patterns](patterns.md) gives each path's statement budget.

## D81, 2026-10-23: timing sets run on a quiet local database (OPS-52)

Retired with evf v1.

## 2026-10-23: Everyfield brand spelling (OPS-44, WP-103)

Sebastian said: "Go with the lead's suggestions, and also change the Wiki seed through the Wiki approval route." The brand spelling is "Everyfield". OPS-44 changes documentation and workflow copy, including the early-access mail acceptance fixtures. WP-103 changes app copy and email and notification text (R2). Wiki F6 changes the published Wiki seed through its approval route.

Keep the legacy spelling permanently in the DB default and migrations (R1), stored phase-history reasons (R3), frozen reference files (R4) and the recorded kickoff quote (R6). These include docs/schema/target.json, docs/acceptance/intelligence.json, docs/product/methodology-intelligence.md's quoted declaration reason, docs/reference/ outside the Wiki seed, and docs/plan/release-gates.json. The generated docs/schema/schema-diagram.html is rendered on demand and not committed. Lowercase identifiers, paths, URLs, domains, buckets and storage keys stay unchanged. The production EMAIL_FROM display name and social preview caches stay with Sebastian.

Sebastian chose "Exemption, start soon (recommended)" on 2026-10-23. Only WP-103 may declare the copy-only overlap exemption, linked to this ruling. It owns the narrowest directories for the selected copy files, excluding apps/web/README.md and bin/wiki, and adds no prerequisites or future dependents. It changes text only: no logic, schema, route or file moves. Every other plan and merge check stays in force. An open PR that changes the same files as WP-103 needs a new review after WP-103 merges under the evf ship fresh-gate rule. The exemption avoids adding a copy change to future packages' prerequisite chains; it does not carry their reviews across overlapping changes.

## D82, 2026-10-27: independent review is by session, seat and model (OPS-56)

A review is independent of its author: a different Claude session with no shared context does it. Claude does the building and reviewing; evf.toml sets each role's model and effort.

## D90, 2026-11-10: relationship invitations keep their proof out of server functions, like seat invitations (D54 clarification, T-207, people/peo-29)

A relationship invitation's proof travels only in the JSON body of a POST route handler, never in an address or a server-function argument, as with seat invitations (D54). tests/unit/organizations/invitation-proof.test.mts holds this.

## D91, 2026-11-10: the migrations meta folder keeps only the baseline snapshot, the journal and current.json (D78 amendment, T-208, packages/pac-5)

packages/db/migrations/meta holds only _journal.json, 0005_snapshot.json (the baseline) and current.json (Kit's diff base). Older schema states stay in git history.

## D92, 2026-11-14: assessments and the language judge may use gpt-6-luna under D77's counter (ruling D-1487, T-380)

Sebastian approved the spend for Plant Intelligence assessments under G-SPEND on 2026-11-14: "Approve under D77's counter". Assessments (WP-042, WP-043) and the graded language judge (PI-036) may use OpenAI gpt-6-luna, the model Evry chat uses, on local, development and preview environments. They charge the same monthly model_spend counter as Evry chat and stop at the same EVRY_MONTHLY_CAP_USD (default 20 USD per database): there is no separate assessment limit. Every paid call reserves its worst case before the provider sees it and settles to its reported usage, as D77 says (packages/evry/src/runtime/spend.ts). The assessment job mounts the paid drafter (packages/evry/src/runtime/assessment-model.ts) only when the server environment sets EVRY_MODEL=gpt-6-luna and OPENAI_API_KEY and leaves EVRY_SCRIPTED_MODEL unset; EVRY_SCRIPTED_MODEL=1 keeps the scripted drafter on every environment, and automated tests and CI make no paid call. Production runs no assessment. The evaluation (tests/integration/intelligence/assessment-eval.test.mts) uses the paid drafter and judge only with ASSESSMENT_EVAL_REAL_MODEL=1, on the shared development database. Running assessments in production, a different model or a higher limit needs Sebastian's approval again.

Note, 2026-11-23 (T-558, D-2415): EVRY_SCRIPTED_MODEL is now read only by the app's composition root, apps/web/src/server/models.ts. It mounts the paid drafter from packages/evry/src/runtime/assessment-model.ts, or loads the scripted drafter from the dev-only package packages/evry-scripted, and the paid assessment selector no longer reads the flag. The approval above and what each environment gets are unchanged.

## D93, 2026-11-15: formal checks cover permissions and billing only, in TLA+ with TLC (rulings D-1576, D-1577, T-398)

Sebastian picked on 2026-11-15, from Jonah's list of lessons from poteto's talks: "Start formal checks for permissions and billing". Formal verification is spent only where a bug costs the most: permissions and billing, not every subsystem. The checks use TLA+ models checked by TLC, from the pinned TLA+ tools release whose checksum tools/formal/formal.ts verifies, run by the one command bin/dev formal; no Lean proofs and no second tool. Each subsystem gets its own project-local skill, made with .agents/skills/create-formal-verification-skill/SKILL.md, holding the model's scope, its properties, a map from each model action and property to the code and ids it models, and a conformance test that runs the model's outcome table against the real operations on Postgres. .agents/skills/maintain-formal-verification/SKILL.md keeps each model current when a change touches a mapped path. The model check, the map check and the conformance test run in required CI. Everyfield had no billing code on 2026-11-15, so only permissions has a model (.agents/skills/formal-permissions/, formal/permissions/); billing gets its own skill once its code exists. A weakness a model finds is filed as its own task and named by task id only in committed text.

## D94, 2026-11-15: lint rules enforce the code rules, and existing code sits in a baseline that only shrinks (frontend refactor rules 1, 2, 3, 4, 6, 7 and 12)

Lint rules state the code rules (scripts/lint/everyfield-plugin.mjs, scripts/lint/check-comments.mjs); existing violations sit in scripts/lint/baseline/ and only shrink; a legitimate exception is a survivor in scripts/lint/survivors/ that waits for Sebastian. A merge conflict in a baseline file: keep the branch's side and run node scripts/lint/baseline.mjs --shrink.

## D95, 2026-11-15: each feature owns one folder and lint enforces the imports between features and layers (frontend refactor rule 13)

Each feature owns apps/web/src/features/<feature>/ and lint enforces the imports between features and layers (everyfield/feature-boundaries, scripts/lint/check-boundaries.mjs). Exceptions live in scripts/lint/boundaries/_layout.json and wait for Sebastian. The rule checks no feature cycles yet.

## D96, 2026-11-15: one mechanism each for client state, the address, client reads and page events (frontend refactor rules 1, 2 and 12)

One mechanism each: zustand stores per component instance, apps/web/src/components/location.ts for the address, apps/web/src/components/read.tsx for client reads, and one module-load owner per page event. Lint holds each (zustand-shape, no-raw-history, no-global-listeners, read-loader).

## D97, 2026-11-15: the shared mechanisms take over what the area slices kept by hand (frontend refactor rules 2, 6 and 12)

The shared mechanisms (location store, one-time link values, the page-event registry in save/leave.ts and the read cache) cover what the frontend refactor's area slices kept by hand, so those survivors are removed at their call sites. Next.js reports no moment when a restored page is showing, so a screen that needs it keeps its survivor (D100).

## D98, 2026-11-18: the survivors the frontend refactor kept on purpose are approved (T-428, frontend refactor rules 2 and 12)

Sebastian approved on 2026-11-18 the effects, listeners and timers that the frontend refactor pull requests #823, #835, #838, #843, #846, #848 and #849 kept on purpose (leftover R-27): "T-428: sounds good. you may keep them". Rule 2 bans React.useEffect and rule 12 bans timer quick fixes, with a listed reason for each survivor (D94, D96); each one below was reviewed by a second agent that tried to remove it with the D96 and D97 mechanisms and could not. They stay, each with its entry and reason in scripts/lint/survivors/; each is named below as module.function, the file name followed by the function its survivor entry names: (1) fresh.Fresh in apps/web/src/features/tasks/fresh.tsx, the Tasks page's sync with Next's back/forward cache, which stays until T-429 (R-28) picks its alternative; (2) client.ArticleSession in apps/web/src/features/wiki/client.tsx, one Wiki view per arrival, since no event covers every arrival; (3) MyResidencyScreen.useOpenedNotice in apps/web/src/features/residency/MyResidencyScreen.tsx, the residency mark-on-open, for the same reason; (4) receipt-watch.schedule in apps/web/src/features/people/import-export/receipt-watch.ts, the import job poll, a timer that is the product behavior; (5) in apps/web/src/components/frame/PageScroll.tsx, PageScroll.install (its two permanent listeners) and PageScroll.glideToFragment and PageScroll.step (the anchor glide's frame loop); the hold-scoped scroll listener, PageScroll.pageShown, was approved too but has since been deleted with the #fragment hold (QF-C-25, #1258), so a new hold listener needs a fresh approval; (6) the packages/ui foundations in packages/ui/src/foundations/: minute-clock.subscribeMinute (the minute clock), debounce.run (the debouncer), evry-life.start, evry-life.off, evry-life.tick and evry-life.wake (the Evry bot animation loop and its page inputs), and observe.observeScroll and observe.observeSize; (7) PinnedRail.PinnedRail in apps/web/src/marketing/rail/PinnedRail.tsx, the drag-to-scroll carousel's clickable-host entry; (8) in apps/web/src/features/evry/review/ReviewCard.store.ts, ReviewCard.lapseLater (the approval countdown) and ReviewCard.readAgainLater (the outcome poll, which stays until T-414 replaces it with a server push, as its entry says); (9) in apps/web/src/marketing/playback.ts, playback.install (the one permanent visibilitychange listener), playback.start (the autoplay step) and playback.runFrames (the scenes' frame loop), and in apps/web/src/marketing/home/journey-fx.tsx, journey-fx.arrive (the bot's mood timing), and journey-fx.walk and journey-fx.frame (the path walk's frame loop). The church editor's leave guard (R-03, R-23) is temporary and is not approved here, nor are the temporary survivors R-17 to R-23 that later entries remove. A survivor entry this ruling does not name, such as packages/ui foundations browser.ts and form-reset.ts and apps/web/src/components/motion/*, is not covered by this approval. A new survivor entry, or a larger count on an existing one, still waits for Sebastian through the workflow-gates owner class, as D94 says.

## D99, 2026-11-20: the nightly release-flag lister reads production flag rollout state through one read-only role (T-532, narrows AGENTS guard 1)

Sebastian chose "Approve the read-only route" (evf D-1821): "The stale list reflects real rollouts; the role can read three columns of one view and nothing else." Only bin/flag stale may read production, through the NOLOGIN role everyfield_flag_reader, which selects the flag_rollout view and nothing else, in one READ ONLY transaction, with the URL held as the repository secret FLAG_READER_DATABASE_URL. Every other bin/flag command refuses that target. Sebastian creates the login and the secret (docs/runbooks/release.md, "Production flag reader"). This narrows AGENTS guard 1 for this one read and nothing more; no seat, agent or test connects to production.

## D100, 2026-11-18: the Tasks page keeps its effect that refreshes a page restored by Back (ruling on R-28, T-429, frontend refactor rule 2)

Sebastian ruled on 2026-11-18 that the Tasks page keeps its one effect in apps/web/src/features/tasks/fresh.tsx (EFF-TSK-07), recorded as a survivor in scripts/lint/survivors/apps-web-features-tasks.json; this settles the alternative D98 left open for fresh.Fresh. Back or Forward can restore a Tasks page from Next.js's router cache that was read before a follow-up outcome was saved elsewhere; the effect refreshes such a page. Three options were weighed: (a) invalidate the page in the outcome actions, which reverses ruling D-827 (T-234) and takes the save from 7 statements back to 14; (b) keep the effect; (c) read the Tasks list on the client through the read cache, which rewrites the page. (b) was chosen because it keeps the save's cost and the page as they are, and no mechanism can replace the effect while Next.js reports no moment when a restored page is showing (D97's paragraph on the location store). Revisit once Next.js reports when a restored page is showing, or once the Tasks list moves to the client read cache.

## D101, 2026-11-23: staff can never override the Messages block on a person marked as a child (D-2402, T-488, later slice of T-485)

Asked on 2026-11-23 (evf D-2402) "May staff ever override the Messages block and email a person marked as a child?", Nora (PM) chose never, keeping the line Sebastian approved on 2026-11-18: "Staff can't override the block. If a person is wrongly marked as a child, the fix is to unmark them, which already works (T-485 criteria 5 and 6). An override would let a church email a real child, which is what the block exists to stop." No Owner or Admin can override the Messages block (NTF-016) on any send, schedule or person: there is no override control, setting, per-person allowance or confirm step. A person wrongly marked as a child is fixed by marking them as an adult in Adult or child. The parent or guardian routing (D-2337, D-2338) is unchanged.

## D102, 2026-11-23: Messages never holds or leaves out a person only because their Adult or child is not recorded (D-2408, T-489, later slice of T-485)

Asked on 2026-11-23 (evf D-2408) "Should Messages hold or leave out people whose Adult or child is not recorded?", Jonah, as Sebastian's delegate, chose to keep sending: "keep sending; record the ruling docs-only like D101. Matches Nora's T-485 non-goal (don't block people whose Adult or child is not recorded); a hold would stall nearly every send since imports never set it. Whether to add a review flag goes to Nora as a separate task if she wants it." A Messages send or schedule (NTF-016) never holds, refuses or leaves out a person only because their Adult or child is not recorded. The child block applies only to people marked as a child, recorded on the Person or from a birth date (D101). The reason: imports and ordinary adds never set Adult or child, so a hold would stall nearly every send, and T-485 made not blocking these people a non-goal. A review flag for people whose Adult or child is not recorded is not part of this ruling; it would be a separate task.

## D103, 2026-11-25: ending a connection sends its notice only to the church plant; AF-020's counterparty notice conflicts with that (D-2608, T-636)

Asked on 2026-11-25 (evf D-2608) "AF-020: should the organization get a notice when a church ends the link?", the owner chose to keep the plant notice and fix the dialog: "Keep the plant-only notice per REQ-IDN-021 and NTF-009 (the written requirements win over the case). Fix the End dialog now so it no longer says the organization gets a notice; Evry's sentence is corrected with T-644's re-record. Record AF-020's counterparty notice as conflicting with those clauses rather than adding a new notice." AF-020's words "scoped counterparty notice" stay as written in docs/acceptance/identity-access.json and its test asserts the plant notice for every end, by either side. The End dialog promises a notice only where the other side is a church plant. Evry's review note ("They are told the connection ended") keeps its words until T-644.

## D104, 2026-11-25: a venue's capacity is at least 1; TARGET-MTG-003's capacity 0 conflicts with that (D-2656, T-637)

Asked on 2026-11-25 (evf D-2656) "TARGET-MTG-003: may a venue have capacity 0, or must it be at least 1?", the owner chose "Keep the clause: 0 is refused": REQ-MTG-003 (capacity 1 or more when supplied) wins over the case, as in D103. The case's capacity 0 with the venue accepted stays as written in docs/acceptance/meetings-follow-up.json, and its test asserts that 0 is refused with nothing stored, that 1 and an empty capacity are accepted, and every other expected result.

## D105, 2026-11-25: Church Documents may start from the commitment card, the sign-in sheet and the budget worksheet; REQ-DOC-022's refusal conflicts with that (D-2693, T-639)

Asked on 2026-11-25 (evf D-2693) "CASE-DOC-022 refuses a Church Document from the commitment card, but the app allows it. What stands?", Jonah, as Sebastian's delegate, chose "card": "Keep the shipped Church Documents from the commitment card, sign-in sheet and budget (WP-036, PR 413, owner-approved templates). Prove the refusal with the response card, agenda and first-year budget as the case now does." REQ-DOC-022's words "Fixed-layout, budget and email templates are refused" stay as written; they hold for every template outside the Church Documents list.

## D106, 2026-11-25: there is no plant-owned Wiki; a church's entitled Wiki reading is a linked source's published text (D-2694, T-639)

Asked on 2026-11-25 (evf D-2694) "WIKI52-003 says a church still reads its own plant Wiki text. The product has none. What should it prove?", Jonah, as Sebastian's delegate, chose "linked": "Accept a linked church's published text as P1. v3 has no plant Wiki and nothing writes one; keep the edit-refused and own-document asserts. No new plant Wiki read." REQ-KNOW-077 and REQ-KNOW-137 keep their words.

## D107, 2026-11-25: production reaches an AI provider only with a verified provider record (D-2728, D-2729, D-2731, T-656)

Asked on 2026-11-25 (evf D-2728) how the provider privacy rule in security.md is enforced, Nora (PM) chose the deployment: "go with deploy. No real church uses production Evry before alpha, and alpha opens only when the plan is done, so keeping production Evry chat off costs planters nothing today. Plant fails open on one wrong mark, and manual can't prove AI44-003 to 005, which every Partially case needs before alpha." Production Evry turns on only from an explicit provider verified setting, never because a model and key are present. Production stays off until Sebastian says in his own words that provider settings are verified. The evidence (D-2729) is a dated, redacted operator record in the deployment's environment, AI_PROVIDER_RECORD, checked each time a model is picked, with no migration. It is JSON with the date verified (not after today), program sharing off, zero data retention verified, the region, the cache and one model, endpoint and SDK for each path the operator verified, with no account, project or key identifiers; docs/runbooks/production-identity.md gives the fields. The chat path and the Wiki embedding path are each named exactly or stay off. A missing, malformed, incomplete or future record, and a record for another path, is not verified. An unrecognized deployment kind fails closed like production; local, development and preview deployments need no record. While the gate is closed, the Evry panel says Evry isn't available yet, new conversations, messages and retries are refused before anything is saved, a queued turn ends with no model call and no trace, a search answers by words and owed passages stay owed. Reading past conversations and deciding prepared reviews still work. This amends D77's production selection. AI44-001 alone is excepted to WP-058 (D-2731).

## D108, 2026-11-25: Evry tracing needs an explicit HTTPS base URL and keeps the text the model saw (D-2738, T-640)

Asked on 2026-11-25 (evf D-2738) "CASE-OPS-003: Evry tracing differs from REQ-OPS-003. Which rule holds?", the owner chose "url": "Require an explicit HTTPS LANGFUSE_BASE_URL (loopback excepted), no embedded credentials/query/hash, no implicit cloud fallback; keep prompt text in Evry traces per the earlier C64 ruling." REQ-OPS-003 and REQ-EVR-019 keep their words; their exclusion of model prompts does not cover the text of an Evry turn in a trace.

## D109, 2026-11-27: a free Discovery account asks Evry at most EVRY_DISCOVERY_DAILY_QUESTIONS questions a day (D-3098, D-3099, D-3100, T-710)

Sebastian, 2026-11-27: "I agree with the daily question limit and then we measure". Nora set 30 a day, resetting daily, with no monthly cap. The limit is one server setting, EVRY_DISCOVERY_DAILY_QUESTIONS (default 30, D-3098); a value that is not a whole number of 0 or more keeps 30. The day starts at 00:00 in the account's personal time zone, or 00:00 UTC when it has none, by the database clock (D-3099). A question is one planter message Evry accepts in a conversation of an open Discovery account (account context, Discovery profile not converted); a retry of the same message, a repeated request key and a message refused for any reason do not count (D-3100). Each question reserves its count in evry_question_day in one conditional statement before its turn is queued, so concurrent questions never pass the limit, and a submit refused afterwards gives the count back. A question over the limit, and a new conversation started at the limit, are refused with question_limit before anything is saved: no turn, no model call and no spend. The planter sees Maya's copy, "You've reached today's Evry questions. They'll be back tomorrow. Everything else in Discovery stays open." Reading earlier conversations and the rest of Discovery are unaffected. Church, sending church and network conversations are never limited or counted. D77's monthly cap EVRY_MONTHLY_CAP_USD and its reserve-and-settle charge are unchanged; use per account and day, with the estimated cost from that charge, is measured with the query in docs/runbooks/evry-discovery-usage.md.

## D111, 2026-11-30: production migrations are a manual owner step, never part of a deploy, and a read-only ledger check fails a deploy whose migrations production lacks (T-784, T-731, replaces D-1630's "automatically on deploy")

On 2026-11-30 Sebastian chose, through Jonah, that deploys stay migration-free. Production migrations are a manual owner step: a Neon snapshot branch of production first, then corepack pnpm db:migrate as the owner role from the main checkout (docs/runbooks/release.md, "Production migration ledger"). No deploy, build, workflow, CI job, seat or agent migrates production (INV-deploy in tests/workflow/migration-guards.test.mjs). packages/db/scripts/migration-ledger.ts fails a deploy, and the nightly, while production lacks a migration file, through the read-only repository secret MIGRATION_LEDGER_DATABASE_URL, which Sebastian creates. Because a migration reaches production while the code before it still serves, every migration works with the code before and after it. As with D99, this narrows AGENTS guard 1 for this one read and nothing more.

## D112, 2026-11-30: Up next replaces the one-time phase checklist offer (T-736)

The ask (Nora's default, Nov 30, 2026): "Up next replaces the one-time 'Checklists for …' offer; full Phase checklists stay addable." The four phase offer operations (read, accept, answer and decline) are removed from the catalog, the app and Evry, and REQ-TSK-010 now describes Up next with three operations: read Up next, answer a step, and dismiss the phase-ready card. These operation rules from the baseline catalog no longer hold and are kept here as history only: "Actual transition anchor from server, selected task set+answer+durable receipt atomic; no client forged date or partial claimed template list." "Unique actual transition answer+selected tasks anchored to stored actual transition local date commit together; no client-selected false anchor, decline no tasks, no partial claim/cookie-only recovery." "Visible information for plant_member: transition id, actual transition local date, current phase, answer state, available versioned template rows, offer revision, previous recorded answer." "one durable answer+exact created task ids or rollback". The checklist rule still holds for Up next's Add and every checklist import. The phase transition offer answer columns stay until a later contract migration, since a contract migration lands alone.

## D113, 2026-12-05: an invitation link or code never proves the invitee's address (T-914, T-918, REQ-IDN-017, REQ-IDN-030)

Asked in T-914 whether an invitation link counts as proof of the invitee's address, so a new invitee could skip the separate confirmation email (OB-17 second half). Nora answered on Dec 5, 2026, following Sebastian's "Invite-only for alpha, no open sign-up": "no. An invitation link or code doesn't prove the invitee owns the email address, because a code can be forwarded." Every new account confirms its email before setup or any grant, including one made from an invitation or an early-access code. Someone already signed in, or who signs in with an existing confirmed account, accepts an invitation without confirming again. A seat invitation accepted with its link or code may be claimed by an account with a different email than the one invited, and the sender's invitation list shows the name and email of whoever joined (T-918 Done 7). The address-matched offer without a code and residency invitations still require the invited address. REQ-IDN-017, REQ-IDN-030 and the seat invitation acceptance rule say so; T-918 built the behavior and T-914 pins it with tests.
