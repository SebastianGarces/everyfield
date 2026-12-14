# Signed-in shell and daily work · 14 December 2026

**People loses 307.7 px of hierarchy before the first filter.** The HTML puts a stage summary beside a green interview prompt. The app starts with the directory. The filter card moves from y = 526 to y = 218.3. Compare `shots/list-light-pair.png` (HTML left). This repeats through the signed-in shell even though the canvas itself matches. The earlier pure-white QA result did not reproduce on a448cef921650fe8d58ef44a0ff26e45384383a4.

## Shell first

In headed Google Chrome both canvases compute to `#F2F4F7` in light and `#0F1115` in dark. Both cards use `#FAFBFC` / `#161A1F` and both raised nav surfaces use `#FFFFFF` / `#1C2026`. Both have square corners, including the reference “pill” (`--corner-card`, `--corner-control`, `--corner-pill` all 0px). Both use shadows to draw edges. For example, the light nav has a 1px 4% ink outline, 1px down / 2px blur at 4%, and 2px down / 6px blur / −3px spread at 7%. The middle rail has a real container at x = 22, 64px wide. Its four reference items become three. Moving Messages into Main stretches the top bar and removes an entire rail slot.

People search in both builds is 320 × 44, x = 135, 0px radius, raised fill, no physical border, a single 1px shadow at 13% (`#161E2E` on light, white on dark). That produces about 1.30:1 against white and 1.50:1 against dark raised fill. The faint edge is shared. See list and global-search for rest and focus. There is no basis in this render for changing every square corner to a rounded one or claiming that all the card shadows disappeared. T-1037 owns shared controls and surfaces. T-1038 owns shell placement and toolbars. T-1040 owns screen content and Evry. Preserve permissions, real counts and labels. Visual comparisons grant no new permissions or copy changes.

Desktop has one fixed icon rail. `packages/ui/src/shell/AppShell.tsx` renders `RailGroup` and `RailTip`. The label expands on hover or focus. The prototype's `toggleCollapse` has no control or matching collapsed style. See rail, hover, member-rail, admin-rail, active and launch-hover (Meetings in Main). The small-screen menu is a different responsive component. Menu, bell, Guide, feedback, Settings, Search and Evry are shown separately below. Search on People focuses the field. Guide opens an article panel. Later in Up next produces the Undo toast. The toast capture caught concurrent save success in light and refusal in dark. Toast-next shows success in both. These are throwaway data only.

**Search.** The HTML draws a magnifier titled Search (⌘K) before the bell at line 2017. It defines no cross-module results view there. ProductFrame.tsx supplies `onSearch` for Wiki and the People search routes. AppShell.tsx omits the button otherwise. The cluster shrinks by 50 px including the gap. The bell remains fixed for Owner. Member has an additional 17.4 px offset from the account width. Tasks has a title field and Messages a subject or body query. Those two shortcuts need only focus wiring in T-1038. Elsewhere without a page search target, defer the control and its dependent width. A picker inside a separate dialog is insufficient. Settings and Person Evry rows describe the underlying header DOM, obscured in whole or part by overlays. The unscored phone boards also show a desktop shell around the illustrations. Compare that shell only on call-board and phone-call. Door check-in runs outside the frame. Preserve the existing scope of search.

## Router and reachability

Read the page.tsx exports in apps/web/src/app/(product), the frame layout, `ProductFrame` and destination features. Paths below are inside (frame) except where noted. The inventory uses seed persona keys. Owner and Admin manage a church. Member gets a restricted read view and assigned work. Organization, Discovery, resident, signup and triage captures trace the shell or Home boundary only. B covers their destination pages plus Launch, feedback, documents, Wiki, intelligence and organizational work. C covers authentication, settings internals, errors and public meeting RSVP including preview. In-app design routes are specimens.

|Path|Export and entry|Access and branches|HTML hash or absence|
|---|---|---|---|
|/home|identity `HomePage`, after sign-in outside frame|`landingFor` accepts a safe nonrecursive return, routes completed plants to Overview, organization to network, Discovery to my-discovery, triage to feedback/triage, incomplete or pending setup to onboarding and invited to invitation/offer subject to before-setup links|No Home drawing. Score resulting A destinations only|
|/overview|overview `OverviewPage`, logo or Overview|Owner/Admin first week, setup gaps, Up next and phase metrics, Member welcome|overview, First week and Live|
|/overview/catch-up|overview `CatchUpPage`, Up next earlier phases link when offered or direct|church manager, empty or grouped by skipped phase, select one or a phase, complete, decline, undo or add to Tasks|no design screen|
|/people|people `PeoplePage`, Main, URL filters including removable tag, pages|church seats, edits restricted. List, Cards, Pipeline and empty directory|people, no Cards drawing|
|/people/import|import-export `ImportPage`, Import CSV|managers, upload, invalid header, duplicate choices, invalid row review, server progress and completion|people/import shows Review only|
|/people/duplicates|corrections `DuplicatesPage`, count link when pairs exist or direct, Review on queue|managers, pending, dismissed, compare, reverse survivor, confirmation and dismissal|people/duplicates shows comparison|
|`/people/[personId]`|people `PersonPage`, person name or card|Profile and Communication when allowed. Member capture has no tab strip. Ask Evry opens context. More actions opens edit, record correction, adult or child and retirement dialogs. Owner or Admin can restore from the retired profile|people/maria-santos, one composite profile|
|/meetings|meetings `MeetingsPage`, Main|church seats, list, date, type, status, places and planning|meetings|
|`/meetings/[meetingId]`|meetings `MeetingPage`, Next or meeting row|Guests and Results, RSVP filters, actions for managers|meetings/vision-12|
|`/meetings/[meetingId]/check-in`|meetings `CheckInPage`, Start check-in outside frame|meeting staff, name search, Here, undo, walk-in, finish preview and final roster|mobile contains a phone illustration only|
|/me/check-in|intelligence `CheckInPage`, account menu weekly link|personal record, week, corrections and older history|me/check-in|
|/communication|communication `CommunicationPage`, Messages|managers, Messages, Templates, Your address, compose and delivery, Member boundary|communication|
|/notifications|notifications `NotificationsPage`, bell then See all|own feed, All, Unread, categories, read one, shown or all, preferences|notifications, separate from popover|
|/tasks|tasks `TasksPage`, Main|Mine, All for managers, filters, detail, steps, selection, checklists|tasks|
|/tasks/follow-ups|followups `FollowUpsPage`, Tasks then Follow-ups|coverage queue, ownership, handoff|no design screen|
|`/follow-ups/[taskId]`|followups `FollowUpCallPage`, open assigned contact from queue|authorized task viewer, phone and email actions, four outcomes, save and closed history|mobile contains a phone illustration only|
|/ministries|teams `TeamsPage`, Main|teams or organization chart, manager templates and creation|ministries, chart button only|
|`/ministries/[teamId]`|teams `TeamPage`, Worship tile|Roles, Responsibilities, People, Training, History, staffing, edit, remove and retire actions|ministries/worship, Roles composition only|

## Reading the interaction captures

- **Shell variants.** Owner and admin have seven main links and three middle rail links. Member loses Messages and Plant Intelligence, keeps Launch and Documents and gets an advisory banner. Admin-menu retains seats and the private check-in link. Member-menu drops both. The HTML switcher assumes two workspaces. A single-workspace account cannot establish a missing switcher. The two organization types expose Church plants, Pipeline and Sent for review. Compare network, sending, network-member and network-director. Discovery starts with Home, Wiki and Documents. Resident adds My residency. These are role-specific menus, not proposed additions to the Owner drawing.
- **Overview.** Home-return lands on People, invite is the Member return to Tasks, and home-recursive falls back to Overview. Home-invite is the ended-resident persona returning to Discovery. Home-empty has zero people and a shorter Next steps list. Hope-overview shows phase two without the first-week panel. Steps opens the suggested-work Evry context. Catch-up, catch-later and catch-empty show the empty response at three phases.
- **People.** Search matches two records for Kim. Zero uses an unmatched string. Filtered keeps the Stage menu open with Prospect selected and two results. More-people and page-two show the 24-item pager on 85 records. Pipeline-menu and move open card controls. Mapping is the rejected CSV header. Review-send is import progress, then import-done reports two added. Other-pairs shows the populated queue. Pair-confirm stops at the merge prompt. Pair-reverse keeps the other person. Dismissed-hope shows Restore. Profile uses Mia, maria uses the same name as the design. Communication is the second Person tab, separate from Messages. Person-evry shows “Using the person on this page”.
- **Meetings.** The orientation has three pending guests. Yes and No are empty. Results exposes finalization. Door is outside the product frame, door-search isolates James, walk-in opens the extra guest form and finish shows the zero-attendance confirmation. The phone board does not define desktop geometry. Personal check-in is a private four-question form with a correction inset and paged history, not a guest list.
- **Messages and notifications.** Compose starts at Who. Groups opens recipients. Draft opens Write. Phone switches the preview and send-review reaches review without sending. Sent shows delivery and follow-up controls. Sunday is a subject search for Welcome (Launch Sunday is a placeholder). Category opens the feed filter. Unread shows the caught-up state. The initial QA feed was empty. The supplemental run below exercises reads.
- **Tasks.** Selected opens the bulk bar, bulk-date opens rescheduling. Task-detail expands status, steps, dependencies and repeat controls. Follow-ups is a distinct ownership queue. Needs, without and owned change the cohort. Call-contact, call-tried, call-done and call-close expose the four outcomes, with separate completion controls where applicable.
- **Ministries.** Org exposes SVG and PDF export. Template opens team setup. The initial Worship team has no leader or roles. Role opens the blank/template chooser. Training opens program and service recording actions. History shows the creation event. Team-meeting starts planning in context. Team-archive stops at confirmation.

### Populated fixtures and observed transitions

The second pass ran this branch at 9f7d45091 on a new local QA seed. Only the report differed from the first build. All new records were disposable. The status of the data matters when reading these comparisons.

- **Shell and feed.** Bell-full and member-bell-full each show four reminders. Bell-read keeps the rows after Mark all read and drops their dots. Feed-full and member-feed-full start with eight reminders divided among Today, Yesterday and Earlier. Feed-unread selects Unread. Opening a meeting and returning leaves seven unread in read-one. Shown filters to six Tasks due. Shown-read clears those six. Mixed still has one unread meeting. All-read clears it. The disabled zero-count action in the original captures is expected.
- **Catch-up.** Riverside with a skipped phase history exposes grouped steps in flow-pending. Partial selects one, whole selects all in Discovery. Catch-already records Already done for the group. Catch-not declines one. Restore-already and restore-not use the respective Undo actions. Catch-add adds a step and shows View. The second run starts one step shorter because the first addition persists.
- **People.** Tagged opens a real Sunday tag through the tag query parameter. The chip says Selected and tag-cleared removes it. Applying a tag from a chooser is a separate gap. Csv-check uses three existing contacts, one incomplete email and one new contact. Csv-bulk opens Choose for all. Csv-later applies Add, review later to the group. Csv-new changes the first to Add new. Csv-invalid isolates the email problem and csv-all shows all five. Add, review later routes duplicates to later review. It cannot merge within the upload.
- **Attendance.** Pending shows the RSVP filter for QA vision meeting. Here marks James at QA orientation, undone taps again, finish-here previews one arrival and finalized locks that roster with a correction link back to the meeting. The scratch fixture was reset between finalizations.
- **Tasks.** Phone-call and phone-result use a phone and email. No message or call was sent. The original email-only record explains why only Email appeared. Flow-saved records Contacted, Just now and Mark the follow-up done. Closed reopens the completed record. These last two states use James in light and Leo in dark to avoid completing the same record twice. D-4129 leaves the phone illustrations unscored.
- **Ministries.** Team-full and member-team-full have a leader and seven of eight assignments filled. Both grids have two columns. Add member replaces Add role in the manager header when a vacancy exists. Member-add and role-fill show the two routes to staffing. Fill-search and fill-chosen find and select Tom. Role-actions, edit-sound and retire-sound cover the vacancy. Filled-actions and remove-singer show Maria’s occupied role. Staff-people, staff-responsibilities, staff-training and staff-history show the remaining tabs. No appointment, removal or retirement was submitted.

**Person actions.** See `dialogs4.jpg` and the six person-record through person-restore entries. On a fresh disposable seed, Mia Hall had no editable assessments, interview or commitment card. With no birth date or classification, More actions offered Record adult or child. Recording Adult with an as-of date and reason exposed Correct adult or child. Retirement showed no open follow-ups. After submitting a reason, reopening the same URL showed a retired notice above the tabs with Restore person. The restore confirmation explains what stays retired. The HTML has component examples for Retire and a menu item, with no matching dialogs or retired profile. The directory filter named retired is a separate capture.

**Task filters.** In tasks, selected, member-tasks and invite, the 796 px bar starts at x 125. The 280 px search starts at x 131. Two lines replace one, adding 54 px to the bar. The 1 px search shadow and square corners match. The chip button supplies the same 14 px side padding and 8 px gap inside the app wrapper. Bulk-visible isolates selection actions after scrolling the HTML filter bar out of frame.

**Ministry cards.** In both roles the status sits above the title on both sides. CSS order places the app icon row first. For Worship the app badge starts at y 420.2 and title at 480.2 for Owner, 482.5 and 542.5 for Member. The badge aligns to the top of a 44 px row instead of the middle of a 48 px row. Compare Worship and Hospitality by name. Kids is below the HTML fold. Staffing, status color and leader names depend on the fixture. On the individual team the status moves from beside the name to the description line. The app H1 includes the icon, so Title text measures the name separately. See `details4.jpg` and the pair sheets `all40.jpg` through `all42.jpg`, reviewed in both themes.

## Capture and scoring

Evidence paths are relative to `~/dev/everyfield_v3/.notes/design-audit-2026-12-14/audit-a/`. In each inventory row the state is the file stem. Append `-light-app.png` or `-dark-app.png` under shots/. A match also has html, pair and diff in place of app. Single captures and diffs are 1440 × 900. Pairs are 2880 × 900. The corresponding JSON files record measured boxes, computed styles and visible text. `plan.json` records actions and roles. @people, @meetings, @ministries and @follow resolve to Mia Hall, QA orientation, Worship and James Okafor. Maria and vision-detail are closer seed matches. Hope supplies 85 people, a second page, duplicate pairs and a later phase. Clean CSV review uses two synthetic rows. Dismissals leave one pair then none. No outbound sends. Counts, dates, avatar animation and fixtures differ.

Used bin/app up with the local QA seed and bin/dev browser run with scripted headed Chrome at device scale 1. Opened file URLs through the HTML hash router and used its preview buttons, segmented controls and `setTheme`. Weekly check-in required opening Overview before changing the hash because a direct file load accesses CI_WEEKS before initialization. Matched screen pairs start at scroll zero except for the separate bulk detail below. Used the better-interface suite for hierarchy, target edges, type, spacing and labels. No installed Impeccable skill was found. The file settled the visual questions without Mobbin. I reviewed the paired contact sheets side by side in both themes, checked the resulting states and cross-checked the measurements. Phone illustrations are supplied beside desktop evidence without a score.

**Structural pixel score.** Run `python3 score.py` in the evidence directory with Pillow and `NumPy`. Absolute RGB differences multiplied by six and clipped at 255 form the unmasked diff. For scoring only, neutralize the reference as described below. Split the images into 10 × 10 tiles from the top left. Compare mean RGB (largest channel difference ≤3) and contrast (difference in maximum within-channel range ≤24). A tile must pass both. Score = 100 × passing / included tiles, rounded to two decimals. Small tiles keep thin lines and misplaced controls visible while reducing sensitivity to individual glyphs. Names, long rows and seed density still affect the result. A five-level fill change can fail an entire flat panel, especially Evry history. This is a strict structural baseline, not a percentage of features finished.

Tile centers determine inclusion. Exclude the scrollbar from x = 1425. Page scores start with 12,780 tiles left of the scrollbar cutoff. On page and shell pairs marked Header Search → not built yet, omit the 30 tile centers in [968.7, 1018.7) × [22, 82), the extra width of the HTML action cluster. This leaves 12,750 page tiles and preserves the bell, account and Member offset. Tasks and Messages keep the slot in page scores. Overlay and bulk scores keep their original bounds since they measure the foreground only. Shell scores use the first 100px across the top and left plus the tip extension to x = 170 at y = 315–460. Overlay scores isolate the open control and its immediate edges. See `score.py` for region bounds and `scores.json` for per-state pixel replacements, passing tiles and total tiles. Deferred areas include the interview recommendation, bulk selectors, pace badge, clearance status, period and coach share, member access request, onboarding preview, assigned-by-me scope, causal claim and column mapping. Existing data gaps remain in scope. N/A means no corresponding desktop drawing for the interaction, role or destination. A static label without a corresponding view is insufficient. Owner and Member are the only HTML roles. For the empty plant, First week is the HTML's shared empty view. A sampled state is a visible workflow or layout, independent of arbitrary field contents. No simulated backend failures or permissions. An empty fixture beside a populated drawing is context only. The state index points to its populated replacement.

**Reference-only exclusions.** In headed Chrome, `scope.mjs` repeated each scored page, overlay and bulk view with a 15 px scrollbar gutter to match the originals. For each stem and theme, `scope/*-before.png` and its companion PNG show the same DOM before and after hiding the prototype dock and deferred elements at zero opacity. This keeps the surrounding layout fixed. The sidecar JSON lists their bounds. On the original HTML image, replace only pixels that changed between those renders within those bounds plus 8 px for edges or 32 px for dock and recommendation shadows. The offer suffix uses [662,421,727,444) shifted down 76 px for Member. Shell regions do not intersect these elements. After the Search exclusion, every app tile in the comparison region remains eligible, including Commitment, Retired, the applied tag and Sign out. The raw evidence and diffs stay intact. I inspected both themes again in `review2-0.png` through `review2-4.png`, with the additional HTML render between the originals where applicable. Small animation or rasterization differences within those bounds can affect the score.

**People filters.** Stage stays at x 467. Source moves left 157.5 px because Tag no longer sits between them, even with a tag applied. Each Stage icon remains 16 × 16 at x 481. Neither Source chip has an icon. Compare the outer chip paint and inner button spacing together. Both use 14 px side padding, an 8 px gap and matching inset edges. The tag shadow’s fractional sRGB channels round to the same 8-bit color and alpha. Fully transparent shadow layers have no visible effect. See `filter-review.png` and the individual pairs.

**Core group.** The stage count stays in scope. The change and benchmark beneath it in `design/everyfield-ui.html:2819` have no matching stage target. `packages/contracts/src/intelligence/facts.ts:9` defines a target of 30 and `packages/domain/src/intelligence/facts.ts:306–317` counts adults with active commitments. That population differs from the core_group stage. The replay hides only the benchmark row within that statistic.

**Bell detail.** The 20 populated app captures in `badge3.png` cover 11 states. Only saved dark and team-full light have a count in just one theme. The static dot against a zero-unread app is a fixture difference. Where populated, the 18 px counter covers more of the bell than the 8 px dot. Both use the same amber and a 2 px ring. The HTML ring stays white in dark mode while the app matches its raised surface. T-1038 covers the treatment regardless of count.

**Directory body.** See `light3.png` and `dark3.png` for the first rows in tagged, list, home-return, more-people, page-two and member order. The table compares visible slots from the top, including partial rows. Coordinates come from the corresponding `-html.json` and `-app.json` even where the prototype dock overlaps content. The tagged first row shows Maria Santos and an email on both sides. The HTML also shows an inviter and a household on other records. The app uses contact details or a fallback. Different addresses, name widths and stage choices reflect the seed. Both stage chips already have a 6 px dot, 26 px height, 10 px side padding and 6 px gap. Their line heights differ. Both avatars measure 32 px with 12 px semibold initials. The HTML varies their colors by record. The app uses neutral tones. The name box compares a block with the inline link bounds. Both names retain a 20.3 px line height. Cell padding stays at 14 px. The missing 2 px margin above the secondary line and tighter leading explain the shorter rows, with another pixel lost on the sole tagged result.

**Comparison boundaries.** Each image pair places HTML on the left. Contact sheets `pairs0` through `pairs8` were inspected in both themes. Nonmatching empty states retain their original pairs for context, with only comparable controls measured. Reminder and assignment numbers are visual slots in reading order. Compare their geometry and styling, not the particular person, reminder category or time. A 50% radius and a computed `3.35544e+07px` both yield circles on the square avatars and dots, so these are equivalent. The title, button and tip measurements include fractional pixels. A change to an icon’s box is independent of its parent. The HTML replay hides the unsupported offer badge and suffix, mapping step and inline Merge buttons. Existing training results and the missing summary data still count.

**Task selection detail.** Selected is the page at the top. The prototype bar starts at document y 1090.6. Bulk-visible is a separate component comparison. The HTML scrolls to its maximum 358 while the shorter app stays at zero. Both bars start at x 125 and span 796 px. See `aligned-light.png` and `aligned-dark.png` for the crops, HTML above app. Shift app pixels down 236 px to align y 496.2 with 732.6, then compare tile centers inside [125,730,921,790) with Reassign hidden on the HTML side. The full diff keeps the raw viewports. Inset rows use each bar’s own origin. The unavailable bulk operation is distinct from an individual task edit.

**Fix ownership.** T-1037 covers shared surfaces and controls, T-1038 the frame and navigation, T-1040 daily screens and Evry. The implementation loop in the covering tasks is “Reach at least 90% pixel fidelity to the matching design/everyfield-ui.html screen at 1440 wide for functionality that already exists; keep iterating (fix, screenshot, diff, look) until met or until the remaining gap is only 'not built yet' design elements.” D-4122 keeps this report a baseline.

## History and attribution

|When and change|Evidence and scope|
|---|---|
|2026-10-18 37733bc59 #83 and a8bc6f622 #99, 2026-10-20 e7fa0046c #171|`AppShell` and shared controls precede November. Blame on HTML line 40 dates neutral gray to #171, which also set square corners. product.css line 52 traces the body variable to 3417da535 #104 on Oct 18. No reproducer or proven PR for white paint in the recording.|
|2026-10-19 37313a5c7 #124, Oct 21 a8b59f329 #198, Oct 30 f3a8d274b #352|#124 explicitly shipped three views, a five-column workflow, URL filters and a record-oriented Person for WP-011. No statistics strip in that first list. CSV and corrections shipped separately. The pair count link came later in ed9350516 on Nov 12, PR unknown. Zero pending hides it.|
|2026-10-24 958505d21 #285, Oct 25 46c2caf17 #296, Oct 23 fe8677e5b #276|#285 inserts MESSAGES between MEETINGS and TASKS in main. Composition, recipient history and notification preferences shipped as separate work. The placement is explicit. Its rationale beyond feature access is unknown.|
|2026-10-24 fbc39837d #278, Oct 29 46e677ff3 #340, Oct 30 64fd84221 #356, Oct 31 de7d95e44 #398|Teams shipped roster, appointments and chart. Meetings shipped venues, invitations and RSVP. Those workflows explain the added actions. No documented decision to drop the prototype summary grids was found.|
|2026-10-22 e6b13b95f #246, Oct 28 45c1fbd24 #341, Oct 31 8746ecc8a #384, Nov 2 030611269 #431|Task core, follow-up outcomes and phase templates have separate entry points. The resulting tabs and queue are functional scope differences. Pixel intent unknown.|
|2026-10-31 606afd00e #406, Nov 2 f513defde #432, Nov 3 ca78760c0 #450|Evry conversations and runs, then personal signals and correction history. A fresh session starts without the illustrated chat. The extra history controls serve corrections. Exact panel inset origin unknown.|
|2026-11-14 ba4c98ea4, Dec 1 07fc89018, Dec 2 8012a16bf, PR numbers unknown|WP-048 made Overview the landing page with four numbers, launch and recent changes. D112 and the December commits put real suggested steps and catch-up ahead of metrics.|
|2026-11-15 85a2f32b3 #823 and 6ad28e74d #835, Nov 18 97d40001c #952, Nov 19 d2c4ee3cd PR unknown|#823 changed theme scoping, #835 moved state and added scroll margins, #952 changed the narrow menu. Sonner and Vaul replaced toast and phone sheet plumbing. This supports interaction changes. The People layout and Messages placement predate these changes. The evidence does not establish a November-wide removal of surfaces.|
|2026-10-21 a8b59f329 #198, Oct 23 fe8677e5b #276, Oct 24 fbc39837d #278|The CSV review, notification controls and team roster shipped in separate feature builds. These commits establish the workflow origins. They do not document a reason for each fractional inset. 3b1cabf2a on Dec 10 explicitly added ministry document links, PR unknown.|
|2026-10-21 3b90ea9a7 #189 and 2026-12-10 3c990cd37 #1647|Task core included title search. #1647 removed the header fallback that previously showed an unavailable toast, limiting `onSearch` to working destinations. The commit explains the removal. It does not explain why existing Tasks and Messages fields were left disconnected.|

Dates and PR numbers come from git log, blame and the merged commit subjects and bodies. Unknown means no reliable PR number or design rationale in the inspected history.

## State and score index

Headed Chrome captured 269 states in two themes. 58 desktop comparisons yielded 116 scores. 0 reached 90%. The table records 7,438 drift rows, 204 wiring gaps and 385 deferred rows across repeated states.

|State / file stem|Route|QA seat|Control or destination|HTML and region|Light|Dark|
|---|---|---|---|---|---:|---:|
| rail | /people | owner | Open | #/people · shell | 84.81% below | 84.9% below |
| hover | /people | owner | Hover Launch | #/people · shell | 82.44% below | 82.7% below |
| active | /launch | owner | Open | #/launch · shell | 83.0% below | 83.48% below |
| menu | /people | owner | Daniel Reyes account menu | #/people · overlay | 32.86% below | 43.03% below |
| bell | /people | owner | Notifications | #/people · fixture differs, see bell-full | N/A | N/A |
| evry | /people | owner | Ask Evry | #/people · overlay | 18.04% below | 22.79% below |
| guide | /people | owner | Guide | #/people · overlay | 7.27% below | 10.55% below |
| feedback | /people | owner | Send feedback | #/people · overlay | 21.59% below | 29.75% below |
| settings | /people | owner | Settings | #/settings · overlay | 64.34% below | 67.3% below |
| global-search | /people | owner | Top Search → field focus | no design screen · state absent | N/A | N/A |
| admin | /people | admin | Open | no design screen · role or destination | N/A | N/A |
| member | /people | member | Open | #/people · page | 60.25% below | 58.97% below |
| network | /home | network | Open → /network | no design screen · role or destination | N/A | N/A |
| sending | /home | sending | Open → /network | no design screen · role or destination | N/A | N/A |
| discovery | /home | discovery | Open → /my-discovery | no design screen · role or destination | N/A | N/A |
| resident | /home | resident | Open → /my-discovery | no design screen · role or destination | N/A | N/A |
| overview | /overview | owner | Open | #/overview · page · first week | 46.92% below | 47.2% below |
| steps | /overview | owner | Ask Evry about | no design screen · state absent | N/A | N/A |
| catch-up | /overview/catch-up | owner | Open | no design screen · no desktop route | N/A | N/A |
| home | /home | owner | Open → /overview | #/overview · page · first week | 46.9% below | 47.17% below |
| home-return | `/home?returnTo=/people` | owner | Open → /people | #/people · page | 60.27% below | 59.33% below |
| member-overview | /overview | member | Open | #/overview · page · first week | 47.25% below | 47.04% below |
| list | /people | owner | Open | #/people · page | 60.26% below | 59.31% below |
| cards | /people | owner | Cards | no design screen · state absent | N/A | N/A |
| pipeline | /people | owner | Pipeline | #/people · page | 41.12% below | 40.01% below |
| filter | /people | owner | Stage | no design screen · state absent | N/A | N/A |
| search | /people | owner | input → Kim | no design screen · state absent | N/A | N/A |
| zero | /people | owner | input → zzzzz | no design screen · state absent | N/A | N/A |
| add | /people | owner | Add person | no design screen · state absent | N/A | N/A |
| export | /people | owner | Export CSV | no design screen · state absent | N/A | N/A |
| upload | /people/import | owner | Open | no design screen · state absent | N/A | N/A |
| mapping | /people/import | owner | CSV with invalid header | no design screen · state absent | N/A | N/A |
| duplicates | /people/duplicates | owner | Open | no design screen · state absent | N/A | N/A |
| dismissed | /people/duplicates | owner | Dismissed | no design screen · state absent | N/A | N/A |
| profile | `/people/[personId]` | owner | Open | #/people/maria-santos · page | 54.04% below | 55.31% below |
| person-messages | `/people/[personId]` | owner | Communication | no design screen · state absent | N/A | N/A |
| person-evry | `/people/[personId]` | owner | Ask Evry | #/people/maria-santos · overlay | 17.8% below | 23.54% below |
| stage | `/people/[personId]` | owner | Change stage | no design screen · state absent | N/A | N/A |
| person-menu | `/people/[personId]` | owner | More actions | no design screen · state absent | N/A | N/A |
| person-record | `/people/[personId]` | owner | More actions → Edit a record | no design screen · state absent | N/A | N/A |
| person-classify | `/people/[personId]` | owner | More actions → Record adult or child | no design screen · state absent | N/A | N/A |
| person-correct | `/people/[personId]` | owner | More actions → Correct adult or child | no design screen · state absent | N/A | N/A |
| person-retire | `/people/[personId]` | owner | More actions → Retire person | no design screen · state absent | N/A | N/A |
| person-retired | `/people/[personId]` | owner | Retired → Mia Hall | no design screen · state absent | N/A | N/A |
| person-restore | `/people/[personId]` | owner | Retired profile → Restore person | no design screen · state absent | N/A | N/A |
| edit | `/people/[personId]` | owner | Edit profile | no design screen · state absent | N/A | N/A |
| contact | `/people/[personId]` | owner | Record contact | no design screen · state absent | N/A | N/A |
| commitment | `/people/[personId]` | owner | Record commitment | no design screen · state absent | N/A | N/A |
| interview | `/people/[personId]` | owner | Record an interview | no design screen · state absent | N/A | N/A |
| four | `/people/[personId]` | owner | Record the 4 C’s | no design screen · state absent | N/A | N/A |
| follow-add | `/people/[personId]` | owner | Add follow-up | no design screen · state absent | N/A | N/A |
| tag | `/people/[personId]` | owner | Add tag | no design screen · state absent | N/A | N/A |
| skill | `/people/[personId]` | owner | Add a skill | no design screen · state absent | N/A | N/A |
| household | `/people/[personId]` | owner | Start a household | no design screen · state absent | N/A | N/A |
| meetings | /meetings | owner | Open | #/meetings · page | 69.56% below | 69.81% below |
| upcoming | /meetings | owner | Upcoming | #/meetings · page | 69.52% below | 69.84% below |
| past | /meetings | owner | Past | no design screen · state absent | N/A | N/A |
| held | /meetings | owner | Held | no design screen · state absent | N/A | N/A |
| vision | /meetings | owner | Vision | #/meetings · page | 69.56% below | 69.78% below |
| orientation | /meetings | owner | Orientation | no design screen · state absent | N/A | N/A |
| team-type | /meetings | owner | Team | no design screen · state absent | N/A | N/A |
| practice | /meetings | owner | Practice | no design screen · state absent | N/A | N/A |
| meeting-status | /meetings | owner | Status | no design screen · state absent | N/A | N/A |
| places | /meetings | owner | Places | no design screen · state absent | N/A | N/A |
| plan | /meetings | owner | Plan a meeting | no design screen · state absent | N/A | N/A |
| meeting | `/meetings/[meetingId]` | owner | Open | #/meetings/vision-12 · page | 51.04% below | 50.42% below |
| results | `/meetings/[meetingId]` | owner | Results | no design screen · state absent | N/A | N/A |
| pending | `/meetings/[meetingId]` | owner | QA vision meeting → Pending | no design screen · state absent | N/A | N/A |
| yes | `/meetings/[meetingId]` | owner | Yes | no design screen · state absent | N/A | N/A |
| no | `/meetings/[meetingId]` | owner | No | no design screen · state absent | N/A | N/A |
| guest | `/meetings/[meetingId]` | owner | Actions for James | no design screen · state absent | N/A | N/A |
| meeting-menu | `/meetings/[meetingId]` | owner | More actions | no design screen · state absent | N/A | N/A |
| edit-meeting | `/meetings/[meetingId]` | owner | Edit | no design screen · state absent | N/A | N/A |
| status | `/meetings/[meetingId]` | owner | Status | no design screen · state absent | N/A | N/A |
| door | `/meetings/[meetingId]/check-in` | owner | Open | no design screen · no desktop route | N/A | N/A |
| personal | /me/check-in | owner | Open | #/me/check-in · page | 78.58% below | 80.09% below |
| correct | /me/check-in | owner | Correct the week | #/me/check-in · page | 69.93% below | 70.86% below |
| steady | /me/check-in | owner | Steady | #/me/check-in · page | 78.99% below | 80.5% below |
| messages | /communication | owner | Open | #/communication · page | 46.36% below | 46.93% below |
| templates | /communication | owner | Templates | no design screen · state absent | N/A | N/A |
| address | /communication | owner | Your address | no design screen · state absent | N/A | N/A |
| sunday | /communication | owner | Subject or message → Welcome | no design screen · state absent | N/A | N/A |
| compose | /communication | owner | New message | no design screen · state absent | N/A | N/A |
| sent | /communication | owner | QA delivery | no design screen · state absent | N/A | N/A |
| draft | /communication | owner | Welcome to Harvest | no design screen · state absent | N/A | N/A |
| channel | /communication | owner | Any recorded channel | no design screen · state absent | N/A | N/A |
| mail-status | /communication | owner | Any status | no design screen · state absent | N/A | N/A |
| notifications | /notifications | owner | Open | #/notifications · fixture differs, see feed-full | N/A | N/A |
| unread | /notifications | owner | Unread | no design screen · state absent | N/A | N/A |
| category | /notifications | owner | Category | no design screen · state absent | N/A | N/A |
| tasks | /tasks | owner | Open | #/tasks · page | 38.23% below | 37.83% below |
| all | /tasks | owner | All | no design screen · state absent | N/A | N/A |
| checklists | /tasks | owner | Phase checklists | no design screen · state absent | N/A | N/A |
| new-task | /tasks | owner | New task | no design screen · state absent | N/A | N/A |
| priority | /tasks | owner | Priority | no design screen · state absent | N/A | N/A |
| sort | /tasks | owner | Sort by | no design screen · state absent | N/A | N/A |
| task-menu | /tasks | owner | More for | no design screen · state absent | N/A | N/A |
| task-detail | /tasks | owner | Confirm the launch | no design screen · state absent | N/A | N/A |
| selected | /tasks | owner | Select sound check | #/tasks · page | 43.14% below | 44.08% below |
| follow-ups | /tasks/follow-ups | owner | Open | no design screen · no desktop route | N/A | N/A |
| handoff | /tasks/follow-ups | owner | Hand off follow-ups | no design screen · no desktop route | N/A | N/A |
| needs | /tasks/follow-ups | owner | Needs owner | no design screen · no desktop route | N/A | N/A |
| owned | /tasks/follow-ups | owner | Owned | no design screen · no desktop route | N/A | N/A |
| without | /tasks/follow-ups | owner | No follow-up | no design screen · no desktop route | N/A | N/A |
| call | `/follow-ups/[taskId]` | owner | Open | no design screen · no desktop route | N/A | N/A |
| ministries | /ministries | owner | Open | #/ministries · page | 45.18% below | 44.05% below |
| org | /ministries | owner | Organization view | no design screen · state absent | N/A | N/A |
| template | /ministries | owner | Set up from templates | no design screen · state absent | N/A | N/A |
| new-team | /ministries | owner | New ministry | no design screen · state absent | N/A | N/A |
| team | `/ministries/[teamId]` | owner | Open | #/ministries/worship · fixture differs, see team-full | N/A | N/A |
| responsibilities | `/ministries/[teamId]` | owner | Responsibilities | no design screen · state absent | N/A | N/A |
| members | `/ministries/[teamId]` | owner | People | no design screen · state absent | N/A | N/A |
| training | `/ministries/[teamId]` | owner | Training | no design screen · state absent | N/A | N/A |
| history | `/ministries/[teamId]` | owner | History | no design screen · state absent | N/A | N/A |
| leader | `/ministries/[teamId]` | owner | Appoint leader | no design screen · state absent | N/A | N/A |
| role | `/ministries/[teamId]` | owner | Add role | no design screen · state absent | N/A | N/A |
| team-menu | `/ministries/[teamId]` | owner | More actions | no design screen · state absent | N/A | N/A |
| team-meeting | `/ministries/[teamId]` | owner | Plan team meeting | no design screen · state absent | N/A | N/A |
| review | /people/import | owner | Choose CSV | #/people/import · fixture differs, see csv-check | N/A | N/A |
| filtered | /people | owner | Stage → Prospect | no design screen · state absent | N/A | N/A |
| source | /people | owner | Source | no design screen · state absent | N/A | N/A |
| age | /people | owner | Adult or child | no design screen · state absent | N/A | N/A |
| commit-filter | /people | owner | Commitment | no design screen · state absent | N/A | N/A |
| retired | /people | owner | Retired | no design screen · state absent | N/A | N/A |
| history-evry | /people | owner | Ask Evry → History | #/people · overlay | 0.3% below | 4.37% below |
| opt-out | /people | owner | Ask Evry → Leave out | no design screen · state absent | N/A | N/A |
| walk-in | `/meetings/[meetingId]/check-in` | owner | Add a walk-in | no design screen · no desktop route | N/A | N/A |
| door-search | `/meetings/[meetingId]/check-in` | owner | input → James | no design screen · no desktop route | N/A | N/A |
| finish | `/meetings/[meetingId]/check-in` | owner | Finish check-in | no design screen · no desktop route | N/A | N/A |
| guest-add | `/meetings/[meetingId]` | owner | Add guest | no design screen · state absent | N/A | N/A |
| agenda | `/meetings/[meetingId]` | owner | Edit agenda | no design screen · state absent | N/A | N/A |
| sections | `/meetings/[meetingId]` | owner | Add sections | no design screen · state absent | N/A | N/A |
| triage | /home | triage | Open → /feedback/triage | no design screen · role or destination | N/A | N/A |
| signup | /home | signup | Open → /onboarding | no design screen · role or destination | N/A | N/A |
| other-pairs | /people/duplicates | `hopeOwner` | Open | no design screen · state absent | N/A | N/A |
| first | /people | `hopeEmpty` | Open | #/people · page | 81.85% below | 82.72% below |
| maria | `/people/[personId]` | owner | Open | #/people/maria-santos · page | 54.61% below | 55.84% below |
| vision-detail | `/meetings/[meetingId]` | owner | Open | #/meetings/vision-12 · page | 47.4% below | 45.83% below |
| launch-hover | /people | owner | Hover Meetings | #/people · shell | 84.12% below | 84.3% below |
| pair | /people/duplicates | `hopeOwner` | Review | #/people/duplicates · page | 53.85% below | 52.53% below |
| toast | /overview | owner | Later: Set | no design screen · state absent | N/A | N/A |
| older | /me/check-in | owner | Older weeks | no design screen · state absent | N/A | N/A |
| call-contact | `/follow-ups/[taskId]` | owner | Contacted | no design screen · no desktop route | N/A | N/A |
| call-tried | `/follow-ups/[taskId]` | owner | Tried, no contact | no design screen · no desktop route | N/A | N/A |
| call-close | `/follow-ups/[taskId]` | owner | No longer needed | no design screen · no desktop route | N/A | N/A |
| warn | /people | owner | Pipeline → How warnings work | no design screen · state absent | N/A | N/A |
| pipeline-menu | /people | owner | Pipeline → Move LP | no design screen · state absent | N/A | N/A |
| review-fix | /people/import | owner | Choose CSV → Need a fix | no design screen · state absent | N/A | N/A |
| review-dup | /people/import | owner | Choose CSV → Duplicates | #/people/import · fixture differs, see csv-check | N/A | N/A |
| task-search | /tasks | owner | input → zzzz | no design screen · state absent | N/A | N/A |
| task-status | /tasks | owner | Status | no design screen · state absent | N/A | N/A |
| task-category | /tasks | owner | Category | no design screen · state absent | N/A | N/A |
| task-due | /tasks | owner | Due | no design screen · state absent | N/A | N/A |
| task-linked | /tasks | owner | Linked to | no design screen · state absent | N/A | N/A |
| task-team | /tasks | owner | Team | no design screen · state absent | N/A | N/A |
| task-edit | /tasks | owner | More for → Edit | no design screen · state absent | N/A | N/A |
| task-delete | /tasks | owner | More for → Delete | no design screen · state absent | N/A | N/A |
| team-edit | `/ministries/[teamId]` | owner | More actions → Edit details | no design screen · state absent | N/A | N/A |
| team-archive | `/ministries/[teamId]` | owner | More actions → Archive ministry | no design screen · state absent | N/A | N/A |
| meeting-delete | `/meetings/[meetingId]` | owner | More actions → Delete meeting | no design screen · state absent | N/A | N/A |
| member-tasks | /tasks | member | Open | #/tasks · page | 54.76% below | 53.48% below |
| member-person | `/people/[personId]` | member | Open | #/people/maria-santos · page | 59.29% below | 59.28% below |
| member-meetings | /meetings | member | Open | #/meetings · page | 57.19% below | 55.77% below |
| member-teams | /ministries | member | Open | #/ministries · page | 43.68% below | 42.39% below |
| hope-overview | /overview | `hopeOwner` | Open | #/overview · page | 45.12% below | 42.82% below |
| network-member | /home | `graceStaff` | Open → /network | no design screen · role or destination | N/A | N/A |
| network-director | /home | `graceDirector` | Open → /network | no design screen · role or destination | N/A | N/A |
| catch-later | /overview/catch-up | `hopeOwner` | Open | no design screen · no desktop route | N/A | N/A |
| saved | /overview | owner | Open | #/overview · page · first week | 46.9% below | 47.12% below |
| call-done | `/follow-ups/[taskId]` | owner | Done without contact | no design screen · no desktop route | N/A | N/A |
| move | /people | owner | Pipeline → Move Mia | no design screen · state absent | N/A | N/A |
| pair-confirm | /people/duplicates | `hopeOwner` | Review → Merge | no design screen · state absent | N/A | N/A |
| pair-dismiss | /people/duplicates | `hopeOwner` | Review → Not a duplicate | no design screen · state absent | N/A | N/A |
| pair-reverse | /people/duplicates | `hopeOwner` | Review → Keep Casey Brooks instead | #/people/duplicates · page | 52.6% below | 51.95% below |
| notices-member | /notifications | member | Open | #/notifications · fixture differs, see member-feed-full | N/A | N/A |
| notices-admin | /notifications | admin | Open | no design screen · role or destination | N/A | N/A |
| notices-`hopeOwner` | /notifications | `hopeOwner` | Open | no design screen · state absent | N/A | N/A |
| notices-`hopeAdmin` | /notifications | `hopeAdmin` | Open | no design screen · role or destination | N/A | N/A |
| groups | /communication | owner | New message → Choose groups | no design screen · state absent | N/A | N/A |
| new-template | /communication | owner | Templates → New template | no design screen · state absent | N/A | N/A |
| use-template | /communication | owner | Templates → Vision meeting invitation | no design screen · state absent | N/A | N/A |
| phone | /communication | owner | Welcome to Harvest → Phone | no design screen · state absent | N/A | N/A |
| send-review | /communication | owner | Welcome to Harvest → Next | no design screen · state absent | N/A | N/A |
| responsibility | `/ministries/[teamId]` | owner | Responsibilities → Responsibility | no design screen · state absent | N/A | N/A |
| program | `/ministries/[teamId]` | owner | Training → Add a program | no design screen · state absent | N/A | N/A |
| serving | `/ministries/[teamId]` | owner | Training → Record attendance | no design screen · state absent | N/A | N/A |
| step | /tasks | owner | Confirm the launch → Add a step | no design screen · state absent | N/A | N/A |
| repeat | /tasks | owner | Confirm the launch → Make it repeat | no design screen · state absent | N/A | N/A |
| prereq | /tasks | owner | Confirm the launch → Add a task | no design screen · state absent | N/A | N/A |
| checklist | /tasks | owner | Phase checklists → Vision Meeting Preparation | no design screen · state absent | N/A | N/A |
| place-add | /meetings | owner | Places → Add | no design screen · state absent | N/A | N/A |
| denied | /communication | member | Open | no design screen · state absent | N/A | N/A |
| member-team | `/ministries/[teamId]` | member | Open | #/ministries/worship · fixture differs, see member-team-full | N/A | N/A |
| member-meeting | `/meetings/[meetingId]` | member | Open | #/meetings/vision-12 · page | 53.0% below | 50.64% below |
| owner-notices | /notifications | riverside | Open | no design screen · role or destination | N/A | N/A |
| home-invite | /home | `endedResident` | Open → /my-discovery | no design screen · role or destination | N/A | N/A |
| overview-admin | /overview | admin | Open | no design screen · role or destination | N/A | N/A |
| admin-menu | /people | admin | Lena | no design screen · role or destination | N/A | N/A |
| member-menu | /people | member | Ruth | #/people · overlay | 24.11% below | 34.75% below |
| admin-rail | /people | admin | Hover Launch | no design screen · role or destination | N/A | N/A |
| member-rail | /people | member | Hover Launch | #/people · shell | 81.1% below | 82.1% below |
| home-empty | /home | `hopeEmpty` | Open → /overview | #/overview · page · first week | 44.45% below | 44.46% below |
| catch-empty | /overview/catch-up | `hopeEmpty` | Open | no design screen · no desktop route | N/A | N/A |
| dismissed-hope | /people/duplicates | `hopeOwner` | Dismissed | no design screen · state absent | N/A | N/A |
| admin-bell | /people | admin | Notifications | no design screen · role or destination | N/A | N/A |
| member-bell | /people | member | Notifications | #/people · fixture differs, see member-bell-full | N/A | N/A |
| member-notifications | /notifications | member | Open | #/notifications · fixture differs, see member-feed-full | N/A | N/A |
| toast-next | /overview | owner | Later: | no design screen · state absent | N/A | N/A |
| invite | `/home?returnTo=/tasks` | member | Open → /tasks | #/tasks · page | 54.76% below | 53.5% below |
| home-recursive | `/home?returnTo=/home` | owner | Open → /overview | #/overview · page · first week | 47.15% below | 47.33% below |
| person-join | `/people/[personId]` | owner | Add to a household | no design screen · state absent | N/A | N/A |
| more-people | /people | `hopeOwner` | Open | #/people · page | 58.18% below | 57.58% below |
| door-board | `/meetings/[meetingId]/check-in` | owner | Open | mobile · phone only | N/A | N/A |
| call-board | `/follow-ups/[taskId]` | owner | Open | mobile · phone only | N/A | N/A |
| bulk-date | /tasks | owner | Select sound check → Reschedule | no design screen · state absent | N/A | N/A |
| review-send | /people/import | `hopeEmpty` | Choose CSV → Import 2 people | no design screen · state absent | N/A | N/A |
| import-done | /people/import | `hopeEmpty` | Choose CSV → Import 2 people | no design screen · state absent | N/A | N/A |
| page-two | /people | `hopeOwner` | Pager 2 | #/people · page | 58.54% below | 57.94% below |
| feed-full | /notifications | owner | All with reminders | #/notifications · page | 70.8% below | 71.01% below |
| bell-full | /people | owner | Notifications with reminders | #/people · overlay | 31.14% below | 37.36% below |
| member-bell-full | /people | member | Notifications with reminders | #/people · overlay | 34.74% below | 38.71% below |
| member-feed-full | /notifications | member | All with reminders | #/notifications · page | 62.89% below | 62.82% below |
| member-team-full | `/ministries/[teamId]` | member | Worship with seven assignments | #/ministries/worship · page | 51.72% below | 53.14% below |
| team-full | `/ministries/[teamId]` | owner | Worship with seven assignments | #/ministries/worship · page | 50.09% below | 52.48% below |
| member-add | `/ministries/[teamId]` | owner | Add member | no design screen · state absent | N/A | N/A |
| role-fill | `/ministries/[teamId]` | owner | Fill Sound | no design screen · state absent | N/A | N/A |
| role-actions | `/ministries/[teamId]` | owner | More for Sound | no design screen · state absent | N/A | N/A |
| tagged | /people | owner | URL tag Sunday | #/people · page | 40.23% below | 39.05% below |
| csv-check | /people/import | owner | Review matching contacts | #/people/import · page | 82.76% below | 83.35% below |
| tag-cleared | /people | owner | Remove tag filter | no design screen · state absent | N/A | N/A |
| partial | /overview/catch-up | riverside | Select first step | no design screen · state absent | N/A | N/A |
| csv-bulk | /people/import | owner | Choose for all | no design screen · state absent | N/A | N/A |
| csv-later | /people/import | owner | Choose for all → Add, review later | no design screen · state absent | N/A | N/A |
| csv-new | /people/import | owner | Add new on first row | no design screen · state absent | N/A | N/A |
| csv-invalid | /people/import | owner | Need a fix | no design screen · state absent | N/A | N/A |
| phone-call | `/follow-ups/[taskId]` | owner | James with phone and email | mobile · phone only | N/A | N/A |
| here | `/meetings/[meetingId]/check-in` | owner | James arrives | no design screen · state absent | N/A | N/A |
| bulk-visible | /tasks | owner | Select Confirm · bar detail | #/tasks · bulk | 49.58% below | 50.0% below |
| phone-result | `/follow-ups/[taskId]` | owner | Contacted with phone | no design screen · state absent | N/A | N/A |
| undone | `/meetings/[meetingId]/check-in` | owner | Undo James | no design screen · state absent | N/A | N/A |
| finish-here | `/meetings/[meetingId]/check-in` | owner | Finish with one guest | no design screen · state absent | N/A | N/A |
| finalized | `/meetings/[meetingId]/check-in` | owner | Finalized orientation | no design screen · state absent | N/A | N/A |
| closed | `/follow-ups/[taskId]` | owner | Reopen completed record | no design screen · state absent | N/A | N/A |
| feed-unread | /notifications | owner | Unread with reminders | no design screen · state absent | N/A | N/A |
| read-one | /notifications | owner | Open one meeting reminder and return | no design screen · state absent | N/A | N/A |
| shown | /notifications | owner | Category → Tasks due | no design screen · state absent | N/A | N/A |
| csv-all | /people/import | owner | All rows | no design screen · state absent | N/A | N/A |
| shown-read | /notifications | owner | Mark shown as read | no design screen · state absent | N/A | N/A |
| mixed | /notifications | owner | Return to All after marking Tasks due | no design screen · state absent | N/A | N/A |
| all-read | /notifications | owner | Mark all read | no design screen · state absent | N/A | N/A |
| whole | /overview/catch-up | riverside | Select all in Discovery | no design screen · state absent | N/A | N/A |
| edit-sound | `/ministries/[teamId]` | owner | Edit role | no design screen · state absent | N/A | N/A |
| catch-already | /overview/catch-up | riverside | Already done | no design screen · state absent | N/A | N/A |
| restore-already | /overview/catch-up | riverside | Undo Already done | no design screen · state absent | N/A | N/A |
| retire-sound | `/ministries/[teamId]` | owner | Retire role | no design screen · state absent | N/A | N/A |
| catch-not | /overview/catch-up | riverside | Not for us | no design screen · state absent | N/A | N/A |
| filled-actions | `/ministries/[teamId]` | owner | More for Vocalist | no design screen · state absent | N/A | N/A |
| restore-not | /overview/catch-up | riverside | Undo Not for us | no design screen · state absent | N/A | N/A |
| staff-people | `/ministries/[teamId]` | owner | People | no design screen · state absent | N/A | N/A |
| catch-add | /overview/catch-up | riverside | Add to tasks | no design screen · state absent | N/A | N/A |
| staff-responsibilities | `/ministries/[teamId]` | owner | Responsibilities | no design screen · state absent | N/A | N/A |
| staff-training | `/ministries/[teamId]` | owner | Training | no design screen · state absent | N/A | N/A |
| staff-history | `/ministries/[teamId]` | owner | History | no design screen · state absent | N/A | N/A |
| remove-singer | `/ministries/[teamId]` | owner | Remove Maria Santos confirmation | no design screen · state absent | N/A | N/A |
| fill-search | `/ministries/[teamId]` | owner | Fill → search Tom | no design screen · state absent | N/A | N/A |
| fill-chosen | `/ministries/[teamId]` | owner | Choose Tom Baker | no design screen · state absent | N/A | N/A |
| flow-saved | `/follow-ups/[taskId]` | owner | Save Contacted and mark done | no design screen · state absent | N/A | N/A |
| flow-pending | /overview/catch-up | riverside | Open skipped phases | no design screen · state absent | N/A | N/A |
| bell-read | /people | owner | Bell after Mark all read | no design screen · state absent | N/A | N/A |

## Findings

Measurements are CSS pixels unless shown otherwise. The People body, populated bell, missing Search, task filter measurements and ministry detail measurements repeat both themes. Other shared differences appear under the light pair when identical in dark. Theme-specific values use their own pair. Static examples beside empty data describe the captured state only. Keep server and role rules. A missing reference has evidence in the index and no invented visual delta.

|State|Element|HTML|App|Evidence|Class|Disposition|
|---|---|---|---|---|---|---|
| rail | Messages position | Communication · third rail slot | Fourth Main link | shots/rail-light-pair.png | drift | T-1038 |
| rail | Rail order | Intelligence before Launch | Launch before Intelligence | shots/rail-light-pair.png | drift | T-1038 |
| rail | Main · x | 344.8 | 296.5 | shots/rail-light-pair.png | drift | T-1038 |
| rail | Main · width | 490.3 | 586.8 | shots/rail-light-pair.png | drift | T-1038 |
| rail | Main · gap | 2px | normal | shots/rail-light-pair.png | drift | T-1038 |
| rail | Rail container · y | 325 | 344.5 | shots/rail-light-pair.png | drift | T-1038 |
| rail | Rail container · height | 222 | 170 | shots/rail-light-pair.png | drift | T-1038 |
| rail | Overview control · x | 352.8 | 304.5 | shots/rail-light-pair.png | drift | T-1038 |
| rail | Overview control · line height | 21.75px | 18px | shots/rail-light-pair.png | drift | T-1038 |
| rail | People control · x | 445.1 | 396.9 | shots/rail-light-pair.png | drift | T-1038 |
| rail | People control · line height | 21.75px | 18px | shots/rail-light-pair.png | drift | T-1038 |
| rail | Meetings control · x | 520.1 | 471.8 | shots/rail-light-pair.png | drift | T-1038 |
| rail | Meetings control · line height | 21.75px | 18px | shots/rail-light-pair.png | drift | T-1038 |
| rail | Tasks control · x | 611.5 | 659.7 | shots/rail-light-pair.png | drift | T-1038 |
| rail | Tasks control · line height | 21.75px | 18px | shots/rail-light-pair.png | drift | T-1038 |
| rail | Ministries control · x | 677.1 | 725.4 | shots/rail-light-pair.png | drift | T-1038 |
| rail | Ministries control · line height | 21.75px | 18px | shots/rail-light-pair.png | drift | T-1038 |
| rail | Wiki control · x | 771.8 | 820 | shots/rail-light-pair.png | drift | T-1038 |
| rail | Wiki control · line height | 21.75px | 18px | shots/rail-light-pair.png | drift | T-1038 |
| rail | Launch control · y | 387 | 354.5 | shots/rail-light-pair.png | drift | T-1038 |
| rail | Plant Intelligence control · y | 335 | 406.5 | shots/rail-light-pair.png | drift | T-1038 |
| rail | Documents control · y | 491 | 458.5 | shots/rail-light-pair.png | drift | T-1038 |
| rail | Notifications control · padding | 1px 6px | 0px | shots/rail-light-pair.png | drift | T-1038 |
| rail | Guide control · padding | 1px 6px | 0px | shots/rail-light-pair.png | drift | T-1038 |
| rail | Send feedback control · padding | 1px 6px | 0px | shots/rail-light-pair.png | drift | T-1038 |
| rail | Launch control icon · y | 398 | 365.5 | shots/rail-light-pair.png | drift | T-1038 |
| rail | Plant Intelligence control icon · y | 346 | 417.5 | shots/rail-light-pair.png | drift | T-1038 |
| rail | Documents control icon · y | 502 | 469.5 | shots/rail-light-pair.png | drift | T-1038 |
| rail | Light mode control · padding | 1px 6px | 0px | shots/rail-light-pair.png | drift | T-1038 |
| rail | Dark mode control · padding | 1px 6px | 0px | shots/rail-light-pair.png | drift | T-1038 |
| rail | Search control · padding | 1px 6px | 0px | shots/rail-light-pair.png | drift | T-1038 |
| hover | Messages position | Communication · third rail slot | Fourth Main link | shots/hover-light-pair.png | drift | T-1038 |
| hover | Rail order | Intelligence before Launch | Launch before Intelligence | shots/hover-light-pair.png | drift | T-1038 |
| hover | Launch tooltip | Second slot | First slot | shots/hover-light-pair.png | drift | T-1038 |
| hover | Main · x | 344.8 | 296.5 | shots/hover-light-pair.png | drift | T-1038 |
| hover | Main · width | 490.3 | 586.8 | shots/hover-light-pair.png | drift | T-1038 |
| hover | Main · gap | 2px | normal | shots/hover-light-pair.png | drift | T-1038 |
| hover | Rail container · y | 325 | 344.5 | shots/hover-light-pair.png | drift | T-1038 |
| hover | Rail container · height | 222 | 170 | shots/hover-light-pair.png | drift | T-1038 |
| hover | Overview control · x | 352.8 | 304.5 | shots/hover-light-pair.png | drift | T-1038 |
| hover | Overview control · line height | 21.75px | 18px | shots/hover-light-pair.png | drift | T-1038 |
| hover | People control · x | 445.1 | 396.9 | shots/hover-light-pair.png | drift | T-1038 |
| hover | People control · line height | 21.75px | 18px | shots/hover-light-pair.png | drift | T-1038 |
| hover | Meetings control · x | 520.1 | 471.8 | shots/hover-light-pair.png | drift | T-1038 |
| hover | Meetings control · line height | 21.75px | 18px | shots/hover-light-pair.png | drift | T-1038 |
| hover | Tasks control · x | 611.5 | 659.7 | shots/hover-light-pair.png | drift | T-1038 |
| hover | Tasks control · line height | 21.75px | 18px | shots/hover-light-pair.png | drift | T-1038 |
| hover | Ministries control · x | 677.1 | 725.4 | shots/hover-light-pair.png | drift | T-1038 |
| hover | Ministries control · line height | 21.75px | 18px | shots/hover-light-pair.png | drift | T-1038 |
| hover | Wiki control · x | 771.8 | 820 | shots/hover-light-pair.png | drift | T-1038 |
| hover | Wiki control · line height | 21.75px | 18px | shots/hover-light-pair.png | drift | T-1038 |
| hover | Launch control · y | 387 | 354.5 | shots/hover-light-pair.png | drift | T-1038 |
| hover | Plant Intelligence control · y | 335 | 406.5 | shots/hover-light-pair.png | drift | T-1038 |
| hover | Documents control · y | 491 | 458.5 | shots/hover-light-pair.png | drift | T-1038 |
| hover | Notifications control · padding | 1px 6px | 0px | shots/hover-light-pair.png | drift | T-1038 |
| hover | Guide control · padding | 1px 6px | 0px | shots/hover-light-pair.png | drift | T-1038 |
| hover | Send feedback control · padding | 1px 6px | 0px | shots/hover-light-pair.png | drift | T-1038 |
| hover | Tip · y | 394.6 | 362.2 | shots/hover-light-pair.png | drift | T-1038 |
| hover | Tip · height | 30.8 | 30.6 | shots/hover-light-pair.png | drift | T-1038 |
| hover | Tip · line height | 18.85px | 18.5714px | shots/hover-light-pair.png | drift | T-1038 |
| hover | Launch control icon · y | 398 | 365.5 | shots/hover-light-pair.png | drift | T-1038 |
| hover | Plant Intelligence control icon · y | 346 | 417.5 | shots/hover-light-pair.png | drift | T-1038 |
| hover | Documents control icon · y | 502 | 469.5 | shots/hover-light-pair.png | drift | T-1038 |
| hover | Light mode control · padding | 1px 6px | 0px | shots/hover-light-pair.png | drift | T-1038 |
| hover | Dark mode control · padding | 1px 6px | 0px | shots/hover-light-pair.png | drift | T-1038 |
| hover | Search control · padding | 1px 6px | 0px | shots/hover-light-pair.png | drift | T-1038 |
| hover | Launch tip · y | 394.6 | 362.2 | shots/hover-light-pair.png | drift | T-1038 |
| hover | Launch tip · height | 30.8 | 30.6 | shots/hover-light-pair.png | drift | T-1038 |
| hover | Launch tip · line height | 18.85px | 18.5714px | shots/hover-light-pair.png | drift | T-1038 |
| active | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/active-light-pair.png | not built yet | Deferred · No page search target for this view |
| active | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/active-light-pair.png | not built yet | Deferred · No page search target for this view |
| active | Top action cluster · x | 968.7 | 1018.7 | shots/active-light-pair.png | not built yet | Deferred · No page search target for this view |
| active | Top action cluster · width | 227.5 | 177.5 | shots/active-light-pair.png | not built yet | Deferred · No page search target for this view |
| active | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/active-dark-pair.png | not built yet | Deferred · No page search target for this view |
| active | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/active-dark-pair.png | not built yet | Deferred · No page search target for this view |
| active | Top action cluster · x | 968.7 | 1018.7 | shots/active-dark-pair.png | not built yet | Deferred · No page search target for this view |
| active | Top action cluster · width | 227.5 | 177.5 | shots/active-dark-pair.png | not built yet | Deferred · No page search target for this view |
| active | Messages position | Communication · third rail slot | Fourth Main link | shots/active-light-pair.png | drift | T-1038 |
| active | Rail order | Intelligence before Launch | Launch before Intelligence | shots/active-light-pair.png | drift | T-1038 |
| active | Launch current marker | Second position | First position | shots/active-light-pair.png | drift | T-1038 |
| active | Main · x | 344.8 | 321.5 | shots/active-light-pair.png | drift | T-1038 |
| active | Main · width | 490.3 | 586.8 | shots/active-light-pair.png | drift | T-1038 |
| active | Main · gap | 2px | normal | shots/active-light-pair.png | drift | T-1038 |
| active | Rail container · y | 325 | 344.5 | shots/active-light-pair.png | drift | T-1038 |
| active | Rail container · height | 222 | 170 | shots/active-light-pair.png | drift | T-1038 |
| active | Overview control · x | 352.8 | 329.5 | shots/active-light-pair.png | drift | T-1038 |
| active | Overview control · line height | 21.75px | 18px | shots/active-light-pair.png | drift | T-1038 |
| active | People control · x | 445.1 | 421.9 | shots/active-light-pair.png | drift | T-1038 |
| active | People control · line height | 21.75px | 18px | shots/active-light-pair.png | drift | T-1038 |
| active | Meetings control · x | 520.1 | 496.8 | shots/active-light-pair.png | drift | T-1038 |
| active | Meetings control · line height | 21.75px | 18px | shots/active-light-pair.png | drift | T-1038 |
| active | Tasks control · x | 611.5 | 684.7 | shots/active-light-pair.png | drift | T-1038 |
| active | Tasks control · line height | 21.75px | 18px | shots/active-light-pair.png | drift | T-1038 |
| active | Ministries control · x | 677.1 | 750.4 | shots/active-light-pair.png | drift | T-1038 |
| active | Ministries control · line height | 21.75px | 18px | shots/active-light-pair.png | drift | T-1038 |
| active | Wiki control · x | 771.8 | 845 | shots/active-light-pair.png | drift | T-1038 |
| active | Wiki control · line height | 21.75px | 18px | shots/active-light-pair.png | drift | T-1038 |
| active | Launch control · y | 387 | 354.5 | shots/active-light-pair.png | drift | T-1038 |
| active | Plant Intelligence control · y | 335 | 406.5 | shots/active-light-pair.png | drift | T-1038 |
| active | Documents control · y | 491 | 458.5 | shots/active-light-pair.png | drift | T-1038 |
| active | Notifications control · padding | 1px 6px | 0px | shots/active-light-pair.png | drift | T-1038 |
| active | Guide control · padding | 1px 6px | 0px | shots/active-light-pair.png | drift | T-1038 |
| active | Send feedback control · padding | 1px 6px | 0px | shots/active-light-pair.png | drift | T-1038 |
| active | Launch control icon · y | 398 | 365.5 | shots/active-light-pair.png | drift | T-1038 |
| active | Plant Intelligence control icon · y | 346 | 417.5 | shots/active-light-pair.png | drift | T-1038 |
| active | Documents control icon · y | 502 | 469.5 | shots/active-light-pair.png | drift | T-1038 |
| active | Light mode control · padding | 1px 6px | 0px | shots/active-light-pair.png | drift | T-1038 |
| active | Dark mode control · padding | 1px 6px | 0px | shots/active-light-pair.png | drift | T-1038 |
| menu | Menu identity | Avatar and address | Name and seat | shots/menu-light-pair.png | drift | T-1038 |
| menu | Account | Weekly check-in above account | Account first | shots/menu-light-pair.png | drift | T-1038 |
| menu | Feedback | No sent item | Sent feedback | shots/menu-light-pair.png | drift | T-1038 |
| menu | Settings | Church settings row | Individual setting destinations | shots/menu-light-pair.png | drift | T-1038 |
| menu | Onboarding preview | Menu entry | Absent | shots/menu-light-pair.png | not built yet | Deferred · Prototype-only replay action |
| menu | Sign-out spacing | After prototype replay row | Immediately after settings group | shots/menu-light-pair.png | drift | T-1038 |
| menu | Check-in shortcut | Visible in preview | Near bottom | shots/menu-light-pair.png | drift | T-1038 |
| menu | Overlay · x | 1114 | 1141 | shots/menu-light-pair.png | drift | T-1038 |
| menu | Overlay · y | 92 | 90 | shots/menu-light-pair.png | drift | T-1038 |
| menu | Overlay · width | 280 | 260 | shots/menu-light-pair.png | drift | T-1038 |
| menu | Overlay · height | 408.4 | 361.3 | shots/menu-light-pair.png | drift | T-1038 |
| menu | Overlay · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/menu-dark-pair.png | drift | T-1038 |
| menu | My weekly check-in · x | 1120 | 1147 | shots/menu-light-pair.png | drift | T-1038 |
| menu | My weekly check-in · y | 291.4 | 356.3 | shots/menu-light-pair.png | drift | T-1038 |
| menu | My weekly check-in · width | 268 | 248 | shots/menu-light-pair.png | drift | T-1038 |
| menu | My weekly check-in icon · x | 1130 | 1157 | shots/menu-light-pair.png | drift | T-1038 |
| menu | My weekly check-in icon · y | 301.9 | 366.3 | shots/menu-light-pair.png | drift | T-1038 |
| menu | My weekly check-in icon · width | 17 | 18 | shots/menu-light-pair.png | drift | T-1038 |
| menu | My weekly check-in icon · height | 17 | 18 | shots/menu-light-pair.png | drift | T-1038 |
| menu | Sign out · x | 1120 | 1147 | shots/menu-light-pair.png | drift | T-1038 |
| menu | Sign out · y | 456.4 | 407.3 | shots/menu-light-pair.png | drift | T-1038 |
| menu | Sign out · width | 268 | 248 | shots/menu-light-pair.png | drift | T-1038 |
| menu | Sign out icon · x | 1130 | 1157 | shots/menu-light-pair.png | drift | T-1038 |
| menu | Sign out icon · y | 466.9 | 417.3 | shots/menu-light-pair.png | drift | T-1038 |
| menu | Sign out icon · width | 17 | 18 | shots/menu-light-pair.png | drift | T-1038 |
| menu | Sign out icon · height | 17 | 18 | shots/menu-light-pair.png | drift | T-1038 |
| menu | Your account · x | 1120 | 1147 | shots/menu-light-pair.png | drift | T-1038 |
| menu | Your account · y | 329.4 | 191.3 | shots/menu-light-pair.png | drift | T-1038 |
| menu | Your account · width | 268 | 248 | shots/menu-light-pair.png | drift | T-1038 |
| menu | Your account icon · x | 1130 | 1157 | shots/menu-light-pair.png | drift | T-1038 |
| menu | Your account icon · y | 339.9 | 201.3 | shots/menu-light-pair.png | drift | T-1038 |
| menu | Your account icon · width | 17 | 18 | shots/menu-light-pair.png | drift | T-1038 |
| menu | Your account icon · height | 17 | 18 | shots/menu-light-pair.png | drift | T-1038 |
| menu | My weekly check-in · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/menu-dark-pair.png | drift | T-1038 |
| menu | Your account · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/menu-dark-pair.png | drift | T-1038 |
| bell | Overlay · x | 703.7 | 691 | shots/bell-light-pair.png | drift | T-1038 |
| bell | Overlay · y | 84 | 82 | shots/bell-light-pair.png | drift | T-1038 |
| bell | Overlay · width | 360 | 380 | shots/bell-light-pair.png | drift | T-1038 |
| bell | Overlay · height | 363.5 | 338.2 | shots/bell-light-pair.png | drift | T-1038 |
| bell | Overlay · padding | 6px | 8px | shots/bell-light-pair.png | drift | T-1038 |
| bell | Overlay · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/bell-dark-pair.png | drift | T-1038 |
| bell | Bell header · x | 709.7 | 699 | shots/bell-light-pair.png | drift | T-1038 |
| bell | Bell header · width | 348 | 364 | shots/bell-light-pair.png | drift | T-1038 |
| bell | Bell header · height | 52 | 42 | shots/bell-light-pair.png | drift | T-1038 |
| bell | Bell header · padding | 10px 10px 8px | 4px 4px 4px 10px | shots/bell-light-pair.png | drift | T-1038 |
| bell | Bell header · gap | normal | 12px | shots/bell-light-pair.png | drift | T-1038 |
| bell | Bell title · x | 719.7 | 709 | shots/bell-light-pair.png | drift | T-1038 |
| bell | Bell title · y | 106.8 | 100.8 | shots/bell-light-pair.png | drift | T-1038 |
| bell | Bell title · width | 86.3 | 83 | shots/bell-light-pair.png | drift | T-1038 |
| bell | Bell title · tracking | normal | -0.28px | shots/bell-light-pair.png | drift | T-1038 |
| bell | Mark all read · x | 945.5 | 956.8 | shots/bell-light-pair.png | drift | T-1038 |
| bell | Mark all read · y | 100 | 94 | shots/bell-light-pair.png | drift | T-1038 |
| bell | Mark all read · line height | 18.85px | 18.5714px | shots/bell-light-pair.png | drift | T-1038 |
| bell | See all notifications · x | 709.7 | 699 | shots/bell-light-pair.png | drift | T-1038 |
| bell | See all notifications · y | 407.5 | 378.2 | shots/bell-light-pair.png | drift | T-1038 |
| bell | See all notifications · width | 348 | 364 | shots/bell-light-pair.png | drift | T-1038 |
| bell | See all notifications · line height | 18.85px | 18.5714px | shots/bell-light-pair.png | drift | T-1038 |
| bell | Bell header · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/bell-dark-pair.png | drift | T-1038 |
| bell | Bell title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/bell-dark-pair.png | drift | T-1038 |
| evry | Scrim | Gray over background | Background stays bright | shots/evry-light-pair.png | drift | T-1040 |
| evry | Header bot | Larger character | Smaller animated mark | shots/evry-light-pair.png | drift | T-1040 |
| evry | Context | Meeting and people pills at top | One page toggle by composer | shots/evry-light-pair.png | drift | T-1040 |
| evry | Transcript | Conversation and review card | Centered new chat illustration | shots/evry-light-pair.png | drift | T-1040 |
| evry | Prompts | Three suggestion pills | Two question buttons | shots/evry-light-pair.png | drift | T-1040 |
| evry | Composer | Square inset field | Full-width bordered focus area | shots/evry-light-pair.png | drift | T-1037 |
| evry | Keyboard hint | Small send icon | Explicit Enter guidance | shots/evry-light-pair.png | drift | T-1040 |
| evry | Header inset | 20px from top | 12px from top | shots/evry-light-pair.png | drift | T-1040 |
| evry | Overlay · x | 845 | 853 | shots/evry-light-pair.png | drift | T-1040 |
| evry | Overlay · y | 20 | 12 | shots/evry-light-pair.png | drift | T-1040 |
| evry | Overlay · height | 860 | 876 | shots/evry-light-pair.png | drift | T-1040 |
| evry | Overlay · fill | rgb(250, 251, 252) | rgb(255, 255, 255) | shots/evry-light-pair.png | drift | T-1040 |
| evry | Overlay · shadow | rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px, rgba(255, 255, 255, 0.85) 0px 0px 0px 1px inset | rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px | shots/evry-light-pair.png | drift | T-1040 |
| evry | Overlay · fill | rgb(22, 26, 31) | rgb(28, 32, 38) | shots/evry-dark-pair.png | drift | T-1040 |
| evry | Overlay · shadow | rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px, rgba(255, 255, 255, 0.05) 0px 0px 0px 1px inset | rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px | shots/evry-dark-pair.png | drift | T-1040 |
| evry | Overlay · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/evry-dark-pair.png | drift | T-1040 |
| evry | Dismiss · x | 1353 | 1355 | shots/evry-light-pair.png | drift | T-1040 |
| evry | Dismiss · y | 43.5 | 32 | shots/evry-light-pair.png | drift | T-1040 |
| evry | Dismiss · padding | 1px 6px | 0px | shots/evry-light-pair.png | drift | T-1040 |
| evry | Dismiss icon · x | 1362 | 1364 | shots/evry-light-pair.png | drift | T-1040 |
| evry | Dismiss icon · y | 52.5 | 41 | shots/evry-light-pair.png | drift | T-1040 |
| guide | Scrim | Dim canvas | Undimmed | shots/guide-light-pair.png | drift | T-1040 |
| guide | Heading | Book tile and expand icon | Text heading with close | shots/guide-light-pair.png | drift | T-1040 |
| guide | Body | Designed steps and callout | Wiki article and table | shots/guide-light-pair.png | drift | T-1040 |
| guide | Footer | Help center and feedback | Open the article | shots/guide-light-pair.png | drift | T-1040 |
| guide | Overlay · x | 845 | 993 | shots/guide-light-pair.png | drift | T-1040 |
| guide | Overlay · y | 20 | 12 | shots/guide-light-pair.png | drift | T-1040 |
| guide | Overlay · width | 560 | 420 | shots/guide-light-pair.png | drift | T-1040 |
| guide | Overlay · height | 860 | 876 | shots/guide-light-pair.png | drift | T-1040 |
| guide | Overlay · fill | rgb(250, 251, 252) | rgb(255, 255, 255) | shots/guide-light-pair.png | drift | T-1040 |
| guide | Overlay · shadow | rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px, rgba(255, 255, 255, 0.85) 0px 0px 0px 1px inset | rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px | shots/guide-light-pair.png | drift | T-1040 |
| guide | Overlay · fill | rgb(22, 26, 31) | rgb(28, 32, 38) | shots/guide-dark-pair.png | drift | T-1040 |
| guide | Overlay · shadow | rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px, rgba(255, 255, 255, 0.05) 0px 0px 0px 1px inset | rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px | shots/guide-dark-pair.png | drift | T-1040 |
| guide | Overlay · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/guide-dark-pair.png | drift | T-1040 |
| guide | Dismiss · x | 1353 | 1355 | shots/guide-light-pair.png | drift | T-1040 |
| guide | Dismiss · y | 43.5 | 32 | shots/guide-light-pair.png | drift | T-1040 |
| guide | Dismiss · padding | 1px 6px | 0px | shots/guide-light-pair.png | drift | T-1040 |
| guide | Dismiss icon · x | 1362 | 1364 | shots/guide-light-pair.png | drift | T-1040 |
| guide | Dismiss icon · y | 52.5 | 41 | shots/guide-light-pair.png | drift | T-1040 |
| feedback | Category | Idea selected | No selected category | shots/feedback-light-pair.png | drift | T-1040 |
| feedback | Textarea | Lower start | Autofocused inset field | shots/feedback-light-pair.png | drift | T-1037 |
| feedback | Disclosure | Attached context | Context plus screenshot notice | shots/feedback-light-pair.png | drift | T-1040 |
| feedback | Overlay · y | 173.9 | 181.2 | shots/feedback-light-pair.png | drift | T-1040 |
| feedback | Overlay · height | 552.2 | 537.7 | shots/feedback-light-pair.png | drift | T-1040 |
| feedback | Overlay · fill | rgb(250, 251, 252) | rgb(255, 255, 255) | shots/feedback-light-pair.png | drift | T-1040 |
| feedback | Overlay · shadow | rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px, rgba(255, 255, 255, 0.85) 0px 0px 0px 1px inset | rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px | shots/feedback-light-pair.png | drift | T-1040 |
| feedback | Overlay · fill | rgb(22, 26, 31) | rgb(28, 32, 38) | shots/feedback-dark-pair.png | drift | T-1040 |
| feedback | Overlay · shadow | rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px, rgba(255, 255, 255, 0.05) 0px 0px 0px 1px inset | rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px | shots/feedback-dark-pair.png | drift | T-1040 |
| feedback | Overlay · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/feedback-dark-pair.png | drift | T-1040 |
| feedback | Dismiss · x | 958.5 | 960.5 | shots/feedback-light-pair.png | drift | T-1040 |
| feedback | Dismiss · y | 199.9 | 207.2 | shots/feedback-light-pair.png | drift | T-1040 |
| feedback | Dismiss · padding | 1px 6px | 0px | shots/feedback-light-pair.png | drift | T-1040 |
| feedback | Dismiss icon · x | 967.5 | 969.5 | shots/feedback-light-pair.png | drift | T-1040 |
| feedback | Dismiss icon · y | 208.9 | 216.2 | shots/feedback-light-pair.png | drift | T-1040 |
| feedback | Send feedback · x | 432.5 | 430.5 | shots/feedback-light-pair.png | drift | T-1040 |
| feedback | Send feedback · y | 199.9 | 207.2 | shots/feedback-light-pair.png | drift | T-1040 |
| feedback | Send feedback · height | 37.7 | 26.4 | shots/feedback-light-pair.png | drift | T-1040 |
| feedback | Send feedback · family | "DM Serif Display" | "DM Serif Text" | shots/feedback-light-pair.png | drift | T-1040 |
| feedback | Send feedback · size | 26px | 22px | shots/feedback-light-pair.png | drift | T-1040 |
| feedback | Send feedback · line height | 37.7px | 26.4px | shots/feedback-light-pair.png | drift | T-1040 |
| feedback | Send feedback · tracking | -0.52px | -0.44px | shots/feedback-light-pair.png | drift | T-1040 |
| feedback | Something broke · x | 432.5 | 430.5 | shots/feedback-light-pair.png | drift | T-1037 |
| feedback | Something broke · y | 302.2 | 294.1 | shots/feedback-light-pair.png | drift | T-1037 |
| feedback | Something broke · width | 134 | 135 | shots/feedback-light-pair.png | drift | T-1037 |
| feedback | Something broke · height | 67.8 | 67.6 | shots/feedback-light-pair.png | drift | T-1037 |
| feedback | Something broke · line height | 18.85px | 18.5714px | shots/feedback-light-pair.png | drift | T-1037 |
| feedback | Something broke icon · x | 444.5 | 442.5 | shots/feedback-light-pair.png | drift | T-1037 |
| feedback | Something broke icon · y | 314.2 | 306.1 | shots/feedback-light-pair.png | drift | T-1037 |
| feedback | Idea · x | 574.5 | 573.5 | shots/feedback-light-pair.png | drift | T-1037 |
| feedback | Idea · y | 302.2 | 294.1 | shots/feedback-light-pair.png | drift | T-1037 |
| feedback | Idea · width | 134 | 135 | shots/feedback-light-pair.png | drift | T-1037 |
| feedback | Idea · height | 67.8 | 67.6 | shots/feedback-light-pair.png | drift | T-1037 |
| feedback | Idea · fill | rgb(255, 255, 255) | rgb(237, 240, 244) | shots/feedback-light-pair.png | drift | T-1037 |
| feedback | Idea · shadow | rgb(24, 29, 25) 0px 0px 0px 1.5px inset, rgba(24, 29, 25, 0.06) 0px 1px 2px 0px, rgba(24, 29, 25, 0.1) 0px 4px 12px -4px | none | shots/feedback-light-pair.png | drift | T-1037 |
| feedback | Idea · ink | rgb(24, 29, 25) | rgb(52, 56, 67) | shots/feedback-light-pair.png | drift | T-1037 |
| feedback | Idea · line height | 18.85px | 18.5714px | shots/feedback-light-pair.png | drift | T-1037 |
| feedback | Idea icon · x | 586.5 | 585.5 | shots/feedback-light-pair.png | drift | T-1037 |
| feedback | Idea icon · y | 314.2 | 306.1 | shots/feedback-light-pair.png | drift | T-1037 |
| feedback | Idea icon · ink | rgb(24, 29, 25) | rgb(77, 83, 97) | shots/feedback-light-pair.png | drift | T-1037 |
| feedback | Question · y | 302.2 | 294.1 | shots/feedback-light-pair.png | drift | T-1037 |
| feedback | Question · width | 134 | 135 | shots/feedback-light-pair.png | drift | T-1037 |
| feedback | Question · height | 67.8 | 67.6 | shots/feedback-light-pair.png | drift | T-1037 |
| feedback | Question · line height | 18.85px | 18.5714px | shots/feedback-light-pair.png | drift | T-1037 |
| feedback | Question icon · y | 314.2 | 306.1 | shots/feedback-light-pair.png | drift | T-1037 |
| feedback | Other · x | 858.5 | 859.5 | shots/feedback-light-pair.png | drift | T-1037 |
| feedback | Other · y | 302.2 | 294.1 | shots/feedback-light-pair.png | drift | T-1037 |
| feedback | Other · width | 134 | 135 | shots/feedback-light-pair.png | drift | T-1037 |
| feedback | Other · height | 67.8 | 67.6 | shots/feedback-light-pair.png | drift | T-1037 |
| feedback | Other · line height | 18.85px | 18.5714px | shots/feedback-light-pair.png | drift | T-1037 |
| feedback | Other icon · x | 870.5 | 871.5 | shots/feedback-light-pair.png | drift | T-1037 |
| feedback | Other icon · y | 314.2 | 306.1 | shots/feedback-light-pair.png | drift | T-1037 |
| feedback | Cancel · x | 825.7 | 817.7 | shots/feedback-light-pair.png | drift | T-1037 |
| feedback | Cancel · y | 668.1 | 648.8 | shots/feedback-light-pair.png | drift | T-1037 |
| feedback | Send · x | 904.7 | 896.7 | shots/feedback-light-pair.png | drift | T-1037 |
| feedback | Send · y | 668.1 | 648.8 | shots/feedback-light-pair.png | drift | T-1037 |
| feedback | Send icon · x | 922.7 | 914.7 | shots/feedback-light-pair.png | drift | T-1037 |
| feedback | Send icon · y | 681.1 | 661.8 | shots/feedback-light-pair.png | drift | T-1037 |
| feedback | Send feedback · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/feedback-dark-pair.png | drift | T-1040 |
| feedback | Idea · fill | rgb(28, 32, 38) | rgb(33, 38, 45) | shots/feedback-dark-pair.png | drift | T-1037 |
| feedback | Idea · shadow | rgb(238, 240, 244) 0px 0px 0px 1.5px inset, rgba(0, 0, 0, 0.4) 0px 1px 2px 0px, rgba(0, 0, 0, 0.45) 0px 4px 12px -4px | none | shots/feedback-dark-pair.png | drift | T-1037 |
| feedback | Idea · ink | rgb(238, 240, 244) | rgb(205, 210, 218) | shots/feedback-dark-pair.png | drift | T-1037 |
| feedback | Idea icon · ink | rgb(238, 240, 244) | rgb(177, 183, 194) | shots/feedback-dark-pair.png | drift | T-1037 |
| settings | Header Search | 44 × 44 at (976.7, 30) before bell | Absent behind overlay | shots/settings-light-pair.png | not built yet | Deferred · No page search target for this view behind overlay |
| settings | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/settings-light-pair.png | not built yet | Deferred · No page search target for this view behind overlay |
| settings | Top action cluster · x | 968.7 | 1018.7 | shots/settings-light-pair.png | not built yet | Deferred · No page search target for this view behind overlay |
| settings | Top action cluster · width | 227.5 | 177.5 | shots/settings-light-pair.png | not built yet | Deferred · No page search target for this view behind overlay |
| settings | Header Search | 44 × 44 at (976.7, 30) before bell | Absent behind overlay | shots/settings-dark-pair.png | not built yet | Deferred · No page search target for this view behind overlay |
| settings | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/settings-dark-pair.png | not built yet | Deferred · No page search target for this view behind overlay |
| settings | Top action cluster · x | 968.7 | 1018.7 | shots/settings-dark-pair.png | not built yet | Deferred · No page search target for this view behind overlay |
| settings | Top action cluster · width | 227.5 | 177.5 | shots/settings-dark-pair.png | not built yet | Deferred · No page search target for this view behind overlay |
| settings | Sidebar | Five destinations | Additional brand and Wiki entries | shots/settings-light-pair.png | drift | T-1040 |
| settings | Header | Close only | Extra icon beside close | shots/settings-light-pair.png | drift | T-1040 |
| settings | Church fields | Location and timezone | Lead planter and expanded address | shots/settings-light-pair.png | drift | T-1040 |
| settings | Overlay · shadow | rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px, rgba(255, 255, 255, 0.85) 0px 0px 0px 1px inset | rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px | shots/settings-light-pair.png | drift | T-1040 |
| settings | Overlay · shadow | rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px, rgba(255, 255, 255, 0.05) 0px 0px 0px 1px inset | rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px | shots/settings-dark-pair.png | drift | T-1040 |
| settings | Overlay · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/settings-dark-pair.png | drift | T-1040 |
| settings | Dismiss · x | 1166.5 | 1170.5 | shots/settings-light-pair.png | drift | T-1040 |
| settings | Dismiss · padding | 1px 6px | 0px | shots/settings-light-pair.png | drift | T-1040 |
| settings | Dismiss icon · x | 1175.5 | 1179.5 | shots/settings-light-pair.png | drift | T-1040 |
| settings | Seats and invitations · y | 207.9 | 251.9 | shots/settings-light-pair.png | drift | T-1040 |
| settings | Seats and invitations icon · y | 219.9 | 263.9 | shots/settings-light-pair.png | drift | T-1040 |
| settings | Notifications · y | 251.9 | 295.9 | shots/settings-light-pair.png | drift | T-1040 |
| settings | Notifications icon · y | 263.9 | 307.9 | shots/settings-light-pair.png | drift | T-1040 |
| settings | Sharing and privacy · y | 295.9 | 339.9 | shots/settings-light-pair.png | drift | T-1040 |
| settings | Sharing and privacy icon · y | 307.9 | 351.9 | shots/settings-light-pair.png | drift | T-1040 |
| settings | Your account · y | 339.9 | 427.9 | shots/settings-light-pair.png | drift | T-1040 |
| settings | Your account icon · y | 351.9 | 439.9 | shots/settings-light-pair.png | drift | T-1040 |
| member | Body 1 · row · y | 728.9 | 407.2 | shots/member-dark-pair.png | drift | T-1040 |
| member | Body 1 · row · height | 70.1 | 67.9 | shots/member-dark-pair.png | drift | T-1040 |
| member | Body 1 · Person cell · width | 282.9 | 477.9 | shots/member-dark-pair.png | drift | T-1040 |
| member | Body 1 · identity group · y | 742.9 | 421.2 | shots/member-dark-pair.png | drift | T-1040 |
| member | Body 1 · identity group · width | 254.9 | 449.9 | shots/member-dark-pair.png | drift | T-1040 |
| member | Body 1 · identity group · height | 41.1 | 38.9 | shots/member-dark-pair.png | drift | T-1040 |
| member | Body 1 · initials · y | 747.4 | 424.6 | shots/member-dark-pair.png | drift | T-1037 |
| member | Body 1 · initials · fill | rgb(27, 41, 55) | rgb(33, 38, 45) | shots/member-dark-pair.png | drift | T-1037 |
| member | Body 1 · initials · ink | rgb(179, 207, 237) | rgb(205, 210, 218) | shots/member-dark-pair.png | drift | T-1037 |
| member | Body 1 · initials · line height | 17.4px | 16px | shots/member-dark-pair.png | drift | T-1037 |
| member | Body 1 · name · y | 742.9 | 422.2 | shots/member-dark-pair.png | drift | T-1037 |
| member | Body 1 · name · height | 20.3 | 18 | shots/member-dark-pair.png | drift | T-1037 |
| member | Body 1 · name · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-dark-pair.png | drift | T-1037 |
| member | Body 1 · name · weight | 500 | 600 | shots/member-dark-pair.png | drift | T-1037 |
| member | Body 1 · secondary line · y | 765.2 | 441.5 | shots/member-dark-pair.png | drift | T-1037 |
| member | Body 1 · secondary line · height | 18.8 | 18.6 | shots/member-dark-pair.png | drift | T-1037 |
| member | Body 1 · secondary line · line height | 18.85px | 18.5714px | shots/member-dark-pair.png | drift | T-1037 |
| member | Body 1 · space above secondary line | 2px | 0px | shots/member-dark-pair.png | drift | T-1040 |
| member | Body 1 · Stage cell · x | 417.9 | 612.9 | shots/member-dark-pair.png | drift | T-1040 |
| member | Body 1 · Stage cell · width | 172.8 | 238.3 | shots/member-dark-pair.png | drift | T-1040 |
| member | Body 1 · stage chip · x | 431.9 | 626.9 | shots/member-dark-pair.png | drift | T-1037 |
| member | Body 1 · stage chip · y | 750.4 | 427.6 | shots/member-dark-pair.png | drift | T-1037 |
| member | Body 1 · stage chip · line height | 17.4px | 16px | shots/member-dark-pair.png | drift | T-1037 |
| member | Body 2 · row · y | 799 | 475.1 | shots/member-dark-pair.png | drift | T-1040 |
| member | Body 2 · row · height | 70.1 | 67.9 | shots/member-dark-pair.png | drift | T-1040 |
| member | Body 2 · Person cell · width | 282.9 | 477.9 | shots/member-dark-pair.png | drift | T-1040 |
| member | Body 2 · identity group · y | 813 | 489.1 | shots/member-dark-pair.png | drift | T-1040 |
| member | Body 2 · identity group · width | 254.9 | 449.9 | shots/member-dark-pair.png | drift | T-1040 |
| member | Body 2 · identity group · height | 41.1 | 38.9 | shots/member-dark-pair.png | drift | T-1040 |
| member | Body 2 · initials · y | 817.6 | 492.5 | shots/member-dark-pair.png | drift | T-1037 |
| member | Body 2 · initials · fill | rgb(54, 36, 26) | rgb(33, 38, 45) | shots/member-dark-pair.png | drift | T-1037 |
| member | Body 2 · initials · ink | rgb(255, 198, 143) | rgb(205, 210, 218) | shots/member-dark-pair.png | drift | T-1037 |
| member | Body 2 · initials · line height | 17.4px | 16px | shots/member-dark-pair.png | drift | T-1037 |
| member | Body 2 · name · y | 813 | 490.1 | shots/member-dark-pair.png | drift | T-1037 |
| member | Body 2 · name · height | 20.3 | 18 | shots/member-dark-pair.png | drift | T-1037 |
| member | Body 2 · name · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-dark-pair.png | drift | T-1037 |
| member | Body 2 · name · weight | 500 | 600 | shots/member-dark-pair.png | drift | T-1037 |
| member | Body 2 · secondary line · y | 835.3 | 509.4 | shots/member-dark-pair.png | drift | T-1037 |
| member | Body 2 · secondary line · height | 18.8 | 18.6 | shots/member-dark-pair.png | drift | T-1037 |
| member | Body 2 · secondary line · line height | 18.85px | 18.5714px | shots/member-dark-pair.png | drift | T-1037 |
| member | Body 2 · space above secondary line | 2px | 0px | shots/member-dark-pair.png | drift | T-1040 |
| member | Body 2 · Stage cell · x | 417.9 | 612.9 | shots/member-dark-pair.png | drift | T-1040 |
| member | Body 2 · Stage cell · width | 172.8 | 238.3 | shots/member-dark-pair.png | drift | T-1040 |
| member | Body 2 · stage chip · x | 431.9 | 626.9 | shots/member-dark-pair.png | drift | T-1037 |
| member | Body 2 · stage chip · y | 820.6 | 495.5 | shots/member-dark-pair.png | drift | T-1037 |
| member | Body 2 · stage chip · line height | 17.4px | 16px | shots/member-dark-pair.png | drift | T-1037 |
| member | Body 3 · row · y | 869.1 | 542.9 | shots/member-dark-pair.png | drift | T-1040 |
| member | Body 3 · row · height | 70.1 | 67.9 | shots/member-dark-pair.png | drift | T-1040 |
| member | Body 3 · Person cell · width | 282.9 | 477.9 | shots/member-dark-pair.png | drift | T-1040 |
| member | Body 3 · identity group · y | 883.1 | 556.9 | shots/member-dark-pair.png | drift | T-1040 |
| member | Body 3 · identity group · width | 254.9 | 449.9 | shots/member-dark-pair.png | drift | T-1040 |
| member | Body 3 · identity group · height | 41.1 | 38.9 | shots/member-dark-pair.png | drift | T-1040 |
| member | Body 3 · initials · y | 887.7 | 560.3 | shots/member-dark-pair.png | drift | T-1037 |
| member | Body 3 · initials · fill | rgb(17, 49, 32) | rgb(33, 38, 45) | shots/member-dark-pair.png | drift | T-1037 |
| member | Body 3 · initials · ink | rgb(178, 247, 205) | rgb(205, 210, 218) | shots/member-dark-pair.png | drift | T-1037 |
| member | Body 3 · initials · line height | 17.4px | 16px | shots/member-dark-pair.png | drift | T-1037 |
| member | Body 3 · name · y | 883.1 | 557.9 | shots/member-dark-pair.png | drift | T-1037 |
| member | Body 3 · name · height | 20.3 | 18 | shots/member-dark-pair.png | drift | T-1037 |
| member | Body 3 · name · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-dark-pair.png | drift | T-1037 |
| member | Body 3 · name · weight | 500 | 600 | shots/member-dark-pair.png | drift | T-1037 |
| member | Body 3 · Stage cell · x | 417.9 | 612.9 | shots/member-dark-pair.png | drift | T-1040 |
| member | Body 3 · Stage cell · width | 172.8 | 238.3 | shots/member-dark-pair.png | drift | T-1040 |
| member | Body 3 · stage chip · x | 431.9 | 626.9 | shots/member-dark-pair.png | drift | T-1037 |
| member | Body 3 · stage chip · y | 890.7 | 563.3 | shots/member-dark-pair.png | drift | T-1037 |
| member | Body 3 · stage chip · line height | 17.4px | 16px | shots/member-dark-pair.png | drift | T-1037 |
| member | Body rows entering viewport | 3 | 8 | shots/member-dark-pair.png | drift | T-1040 |
| member | Adult or child body cell · x | No column | 851.1 | shots/member-dark-pair.png | drift | T-1040 |
| member | Adult or child body cell · width | No column | 201.1 | shots/member-dark-pair.png | drift | T-1040 |
| member | Adult or child body cell · ink | No column | rgb(138, 145, 158) | shots/member-dark-pair.png | drift | T-1040 |
| member | Source body cell · x | No column | 1052.3 | shots/member-dark-pair.png | drift | T-1040 |
| member | Source body cell · width | No column | 123.3 | shots/member-dark-pair.png | drift | T-1040 |
| member | Source body cell · ink | No column | rgb(238, 240, 244) | shots/member-dark-pair.png | drift | T-1040 |
| member | Added body cell · x | No column | 1175.5 | shots/member-dark-pair.png | drift | T-1040 |
| member | Added body cell · width | No column | 194.5 | shots/member-dark-pair.png | drift | T-1040 |
| member | Added body cell · ink | No column | rgb(238, 240, 244) | shots/member-dark-pair.png | drift | T-1040 |
| member | Body 1 · row · y | 728.9 | 407.2 | shots/member-light-pair.png | drift | T-1040 |
| member | Body 1 · row · height | 70.1 | 67.9 | shots/member-light-pair.png | drift | T-1040 |
| member | Body 1 · Person cell · width | 282.9 | 477.9 | shots/member-light-pair.png | drift | T-1040 |
| member | Body 1 · identity group · y | 742.9 | 421.2 | shots/member-light-pair.png | drift | T-1040 |
| member | Body 1 · identity group · width | 254.9 | 449.9 | shots/member-light-pair.png | drift | T-1040 |
| member | Body 1 · identity group · height | 41.1 | 38.9 | shots/member-light-pair.png | drift | T-1040 |
| member | Body 1 · initials · y | 747.4 | 424.6 | shots/member-light-pair.png | drift | T-1037 |
| member | Body 1 · initials · fill | rgb(230, 239, 249) | rgb(237, 240, 244) | shots/member-light-pair.png | drift | T-1037 |
| member | Body 1 · initials · ink | rgb(42, 98, 150) | rgb(52, 56, 67) | shots/member-light-pair.png | drift | T-1037 |
| member | Body 1 · initials · line height | 17.4px | 16px | shots/member-light-pair.png | drift | T-1037 |
| member | Body 1 · name · y | 742.9 | 422.2 | shots/member-light-pair.png | drift | T-1037 |
| member | Body 1 · name · height | 20.3 | 18 | shots/member-light-pair.png | drift | T-1037 |
| member | Body 1 · name · weight | 500 | 600 | shots/member-light-pair.png | drift | T-1037 |
| member | Body 1 · secondary line · y | 765.2 | 441.5 | shots/member-light-pair.png | drift | T-1037 |
| member | Body 1 · secondary line · height | 18.8 | 18.6 | shots/member-light-pair.png | drift | T-1037 |
| member | Body 1 · secondary line · line height | 18.85px | 18.5714px | shots/member-light-pair.png | drift | T-1037 |
| member | Body 1 · space above secondary line | 2px | 0px | shots/member-light-pair.png | drift | T-1040 |
| member | Body 1 · Stage cell · x | 417.9 | 612.9 | shots/member-light-pair.png | drift | T-1040 |
| member | Body 1 · Stage cell · width | 172.8 | 238.3 | shots/member-light-pair.png | drift | T-1040 |
| member | Body 1 · stage chip · x | 431.9 | 626.9 | shots/member-light-pair.png | drift | T-1037 |
| member | Body 1 · stage chip · y | 750.4 | 427.6 | shots/member-light-pair.png | drift | T-1037 |
| member | Body 1 · stage chip · line height | 17.4px | 16px | shots/member-light-pair.png | drift | T-1037 |
| member | Body 2 · row · y | 799 | 475.1 | shots/member-light-pair.png | drift | T-1040 |
| member | Body 2 · row · height | 70.1 | 67.9 | shots/member-light-pair.png | drift | T-1040 |
| member | Body 2 · Person cell · width | 282.9 | 477.9 | shots/member-light-pair.png | drift | T-1040 |
| member | Body 2 · identity group · y | 813 | 489.1 | shots/member-light-pair.png | drift | T-1040 |
| member | Body 2 · identity group · width | 254.9 | 449.9 | shots/member-light-pair.png | drift | T-1040 |
| member | Body 2 · identity group · height | 41.1 | 38.9 | shots/member-light-pair.png | drift | T-1040 |
| member | Body 2 · initials · y | 817.6 | 492.5 | shots/member-light-pair.png | drift | T-1037 |
| member | Body 2 · initials · fill | rgb(255, 235, 214) | rgb(237, 240, 244) | shots/member-light-pair.png | drift | T-1037 |
| member | Body 2 · initials · ink | rgb(154, 74, 12) | rgb(52, 56, 67) | shots/member-light-pair.png | drift | T-1037 |
| member | Body 2 · initials · line height | 17.4px | 16px | shots/member-light-pair.png | drift | T-1037 |
| member | Body 2 · name · y | 813 | 490.1 | shots/member-light-pair.png | drift | T-1037 |
| member | Body 2 · name · height | 20.3 | 18 | shots/member-light-pair.png | drift | T-1037 |
| member | Body 2 · name · weight | 500 | 600 | shots/member-light-pair.png | drift | T-1037 |
| member | Body 2 · secondary line · y | 835.3 | 509.4 | shots/member-light-pair.png | drift | T-1037 |
| member | Body 2 · secondary line · height | 18.8 | 18.6 | shots/member-light-pair.png | drift | T-1037 |
| member | Body 2 · secondary line · line height | 18.85px | 18.5714px | shots/member-light-pair.png | drift | T-1037 |
| member | Body 2 · space above secondary line | 2px | 0px | shots/member-light-pair.png | drift | T-1040 |
| member | Body 2 · Stage cell · x | 417.9 | 612.9 | shots/member-light-pair.png | drift | T-1040 |
| member | Body 2 · Stage cell · width | 172.8 | 238.3 | shots/member-light-pair.png | drift | T-1040 |
| member | Body 2 · stage chip · x | 431.9 | 626.9 | shots/member-light-pair.png | drift | T-1037 |
| member | Body 2 · stage chip · y | 820.6 | 495.5 | shots/member-light-pair.png | drift | T-1037 |
| member | Body 2 · stage chip · line height | 17.4px | 16px | shots/member-light-pair.png | drift | T-1037 |
| member | Body 3 · row · y | 869.1 | 542.9 | shots/member-light-pair.png | drift | T-1040 |
| member | Body 3 · row · height | 70.1 | 67.9 | shots/member-light-pair.png | drift | T-1040 |
| member | Body 3 · Person cell · width | 282.9 | 477.9 | shots/member-light-pair.png | drift | T-1040 |
| member | Body 3 · identity group · y | 883.1 | 556.9 | shots/member-light-pair.png | drift | T-1040 |
| member | Body 3 · identity group · width | 254.9 | 449.9 | shots/member-light-pair.png | drift | T-1040 |
| member | Body 3 · identity group · height | 41.1 | 38.9 | shots/member-light-pair.png | drift | T-1040 |
| member | Body 3 · initials · y | 887.7 | 560.3 | shots/member-light-pair.png | drift | T-1037 |
| member | Body 3 · initials · fill | rgb(202, 251, 220) | rgb(237, 240, 244) | shots/member-light-pair.png | drift | T-1037 |
| member | Body 3 · initials · ink | rgb(11, 92, 56) | rgb(52, 56, 67) | shots/member-light-pair.png | drift | T-1037 |
| member | Body 3 · initials · line height | 17.4px | 16px | shots/member-light-pair.png | drift | T-1037 |
| member | Body 3 · name · y | 883.1 | 557.9 | shots/member-light-pair.png | drift | T-1037 |
| member | Body 3 · name · height | 20.3 | 18 | shots/member-light-pair.png | drift | T-1037 |
| member | Body 3 · name · weight | 500 | 600 | shots/member-light-pair.png | drift | T-1037 |
| member | Body 3 · Stage cell · x | 417.9 | 612.9 | shots/member-light-pair.png | drift | T-1040 |
| member | Body 3 · Stage cell · width | 172.8 | 238.3 | shots/member-light-pair.png | drift | T-1040 |
| member | Body 3 · stage chip · x | 431.9 | 626.9 | shots/member-light-pair.png | drift | T-1037 |
| member | Body 3 · stage chip · y | 890.7 | 563.3 | shots/member-light-pair.png | drift | T-1037 |
| member | Body 3 · stage chip · line height | 17.4px | 16px | shots/member-light-pair.png | drift | T-1037 |
| member | Body rows entering viewport | 3 | 8 | shots/member-light-pair.png | drift | T-1040 |
| member | Adult or child body cell · x | No column | 851.1 | shots/member-light-pair.png | drift | T-1040 |
| member | Adult or child body cell · width | No column | 201.1 | shots/member-light-pair.png | drift | T-1040 |
| member | Adult or child body cell · ink | No column | rgb(102, 108, 120) | shots/member-light-pair.png | drift | T-1040 |
| member | Source body cell · x | No column | 1052.3 | shots/member-light-pair.png | drift | T-1040 |
| member | Source body cell · width | No column | 123.3 | shots/member-light-pair.png | drift | T-1040 |
| member | Source body cell · ink | No column | rgb(24, 29, 25) | shots/member-light-pair.png | drift | T-1040 |
| member | Added body cell · x | No column | 1175.5 | shots/member-light-pair.png | drift | T-1040 |
| member | Added body cell · width | No column | 194.5 | shots/member-light-pair.png | drift | T-1040 |
| member | Added body cell · ink | No column | rgb(24, 29, 25) | shots/member-light-pair.png | drift | T-1040 |
| member | Rail order | Intelligence before Launch | Launch without Intelligence | shots/member-light-pair.png | drift | T-1038 |
| member | Access request | Ask for access button | Absent | shots/member-light-pair.png | not built yet | Deferred · No in-frame seat elevation request action |
| member | Summary card | Four statistics across 848.7px | Absent above filters | shots/member-light-pair.png | drift | T-1037 |
| member | All people | Large total at top left | Only pager shows total | shots/member-light-pair.png | wiring-only | T-1040 · `peopleReader.listPeople` total |
| member | Monthly additions | Green change chip | Missing | shots/member-light-pair.png | wiring-only | T-1040 · `plantPerson` `createdAt` in `listPeople` pages |
| member | Core group | Green headline count | Only in pipeline or filtered list | shots/member-light-pair.png | wiring-only | T-1040 · `listPeople` stages=core_group total |
| member | Core group benchmark | Change of 9 beside a target of 50 | No corresponding stage benchmark | shots/member-light-pair.png | not built yet | Deferred · No target for the core_group stage population |
| member | Following up | Stage total | Only in board | shots/member-light-pair.png | wiring-only | T-1040 · `getPipelineData` groups[].total |
| member | Overdue count | Red submetric | Only individual warnings | shots/member-light-pair.png | wiring-only | T-1040 · `pipelineCard.activeParentDuties` warning |
| member | No contact | 14-day count | No total | shots/member-light-pair.png | wiring-only | T-1040 · `plantFacts.contact` people[].`lastContactedAt` and `recentDays` |
| member | Stage strip | Seven proportional colored runs | Absent | shots/member-light-pair.png | wiring-only | T-1040 · `listPeopleRequest.stages` and `peoplePage.total` for each stage |
| member | Stage legend | Colored dots and totals | Absent | shots/member-light-pair.png | wiring-only | T-1040 · `listPeople` filtered totals |
| member | Ready to talk | Green recommendation with avatars and Plan interviews | No equivalent | shots/member-light-pair.png | not built yet | Deferred · No matching three-visit interview recommendation or batch planner in People |
| member | Directory surface | Second row under summary | First card below title | shots/member-light-pair.png | drift | T-1037 |
| member | Tag filter | Tag shown in filter strip | No chooser to apply one at rest | shots/member-light-pair.png | wiring-only | T-1040 · `personFields.listTags` and `listPeopleRequest.tags` |
| member | Additional filters | Single plus Filter | Individual controls | shots/member-light-pair.png | drift | T-1038 |
| member | Stage Any filter · y | 631 | 309.6 | shots/member-light-pair.png | drift | T-1038 |
| member | Stage filter icon · y | 643 | 321.6 | shots/member-light-pair.png | drift | T-1038 |
| member | Stage filter value · y | 640.9 | 319.5 | shots/member-light-pair.png | drift | T-1038 |
| member | Source Any filter · x | 758.9 | 601.4 | shots/member-light-pair.png | drift | T-1038 |
| member | Source Any filter · y | 631 | 309.6 | shots/member-light-pair.png | drift | T-1038 |
| member | Source filter value · x | 827.1 | 669.6 | shots/member-light-pair.png | drift | T-1038 |
| member | Source filter value · y | 640.9 | 319.5 | shots/member-light-pair.png | drift | T-1038 |
| member | Filter row · y | 629 | 307.6 | shots/member-light-pair.png | drift | T-1038 |
| member | Directory search icon · y | 642 | 320.6 | shots/member-light-pair.png | drift | T-1037 |
| member | View switch container · x | 1128.5 | 1093.4 | shots/member-light-pair.png | drift | T-1038 |
| member | View switch container · y | 630 | 308.6 | shots/member-light-pair.png | drift | T-1038 |
| member | View switch container · width | 185.5 | 276.6 | shots/member-light-pair.png | drift | T-1038 |
| member | List glyph | Three outlined rows | Bulleted list | shots/member-light-pair.png | drift | T-1038 |
| member | Pipeline glyph | Four-square grid | Kanban board | shots/member-light-pair.png | drift | T-1038 |
| member | Cards glyph | No Cards option | Four-square grid | shots/member-light-pair.png | drift | T-1038 |
| member | More filters icon | 16 × 16 plus at [890, 643] | Absent | shots/member-light-pair.png | drift | T-1038 |
| member | Adult or child · Any placement | No dedicated chip | 149.2 × 40 at (720.5, 309.6) | shots/member-light-pair.png | drift | T-1038 |
| member | Retired · Hidden placement | No dedicated chip | 129.7 × 40 at (881.7, 309.6) | shots/member-light-pair.png | drift | T-1038 |
| member | Stage Any filter · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-dark-pair.png | drift | T-1038 |
| member | Stage filter icon · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-dark-pair.png | drift | T-1038 |
| member | Source Any filter · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-dark-pair.png | drift | T-1038 |
| member | Age filter | No dedicated button | Adult or child visible | shots/member-light-pair.png | drift | T-1038 |
| member | View switch | Two choices | Cards between List and Pipeline | shots/member-light-pair.png | drift | T-1038 |
| member | Secondary line options | Email for Maria, inviter for James | Contact detail or fallback | shots/member-light-pair.png | drift | T-1040 |
| member | Last contact column | Date or absent-contact status | Missing | shots/member-light-pair.png | wiring-only | T-1040 · `plantFacts.contact.people`[].`lastContactedAt` |
| member | Vision meetings column | Count plus green dots | Missing | shots/member-light-pair.png | wiring-only | T-1040 · meeting attendance records by person and meeting type |
| member | Ministry column | Team names | Missing | shots/member-light-pair.png | wiring-only | T-1040 · teams `personTeamCounts` and `teamNames` |
| member | Tags column | Colored chips | Missing | shots/member-light-pair.png | wiring-only | T-1040 · `personTagsResult.tags` |
| member | Row affordance | Right chevron | Name link only | shots/member-light-pair.png | drift | T-1040 |
| member | Source column | No dedicated column | Visible | shots/member-light-pair.png | drift | T-1040 |
| member | Added column | No dedicated column | Visible | shots/member-light-pair.png | drift | T-1040 |
| member | Retired filter | Behind extra filters | Dedicated button | shots/member-light-pair.png | drift | T-1038 |
| member | Rail mail icon | Third middle slot | Omitted for Member | shots/member-light-pair.png | drift | T-1038 |
| member | Main · x | 344.8 | 353.5 | shots/member-light-pair.png | drift | T-1038 |
| member | Main · gap | 2px | normal | shots/member-light-pair.png | drift | T-1038 |
| member | Rail container · y | 325 | 364 | shots/member-light-pair.png | drift | T-1038 |
| member | Rail container · height | 222 | 118 | shots/member-light-pair.png | drift | T-1038 |
| member | Overview control · x | 352.8 | 361.5 | shots/member-light-pair.png | drift | T-1038 |
| member | Overview control · line height | 21.75px | 18px | shots/member-light-pair.png | drift | T-1038 |
| member | People control · x | 445.1 | 453.8 | shots/member-light-pair.png | drift | T-1038 |
| member | People control · line height | 21.75px | 18px | shots/member-light-pair.png | drift | T-1038 |
| member | Meetings control · x | 520.1 | 528.8 | shots/member-light-pair.png | drift | T-1038 |
| member | Meetings control · line height | 21.75px | 18px | shots/member-light-pair.png | drift | T-1038 |
| member | Tasks control · x | 611.5 | 620.2 | shots/member-light-pair.png | drift | T-1038 |
| member | Tasks control · line height | 21.75px | 18px | shots/member-light-pair.png | drift | T-1038 |
| member | Ministries control · x | 677.1 | 685.8 | shots/member-light-pair.png | drift | T-1038 |
| member | Ministries control · line height | 21.75px | 18px | shots/member-light-pair.png | drift | T-1038 |
| member | Wiki control · x | 771.8 | 780.5 | shots/member-light-pair.png | drift | T-1038 |
| member | Wiki control · line height | 21.75px | 18px | shots/member-light-pair.png | drift | T-1038 |
| member | Launch control · y | 387 | 374 | shots/member-light-pair.png | drift | T-1038 |
| member | Documents control · y | 491 | 426 | shots/member-light-pair.png | drift | T-1038 |
| member | Notifications control · x | 1026.7 | 1044.1 | shots/member-light-pair.png | drift | T-1038 |
| member | Notifications control · padding | 1px 6px | 0px | shots/member-light-pair.png | drift | T-1038 |
| member | Ask Evry control · x | 1076.7 | 1094.1 | shots/member-light-pair.png | drift | T-1038 |
| member | Guide control · padding | 1px 6px | 0px | shots/member-light-pair.png | drift | T-1038 |
| member | Send feedback control · padding | 1px 6px | 0px | shots/member-light-pair.png | drift | T-1038 |
| member | Page title · y | 184 | 170.3 | shots/member-light-pair.png | drift | T-1038 |
| member | Page title · weight | 500 | 400 | shots/member-light-pair.png | drift | T-1038 |
| member | Search surface · y | 629 | 307.6 | shots/member-light-pair.png | drift | T-1037 |
| member | Search input · y | 639.9 | 307.6 | shots/member-light-pair.png | drift | T-1037 |
| member | Search input · height | 22.3 | 44 | shots/member-light-pair.png | drift | T-1037 |
| member | Search input · padding | 1px 2px | 0px | shots/member-light-pair.png | drift | T-1037 |
| member | List · x | 1132.5 | 1097.4 | shots/member-light-pair.png | drift | T-1037 |
| member | List · y | 634 | 312.6 | shots/member-light-pair.png | drift | T-1037 |
| member | Pipeline · x | 1208.1 | 1264.1 | shots/member-light-pair.png | drift | T-1037 |
| member | Pipeline · y | 634 | 312.6 | shots/member-light-pair.png | drift | T-1037 |
| member | Person · y | 697 | 375.6 | shots/member-light-pair.png | drift | T-1037 |
| member | Person · width | 282.9 | 477.9 | shots/member-light-pair.png | drift | T-1037 |
| member | Person · height | 31.8 | 31.6 | shots/member-light-pair.png | drift | T-1037 |
| member | Person · line height | 18.85px | 18.5714px | shots/member-light-pair.png | drift | T-1037 |
| member | Stage · x | 417.9 | 612.9 | shots/member-light-pair.png | drift | T-1037 |
| member | Stage · y | 697 | 375.6 | shots/member-light-pair.png | drift | T-1037 |
| member | Stage · width | 172.8 | 238.3 | shots/member-light-pair.png | drift | T-1037 |
| member | Stage · height | 31.8 | 31.6 | shots/member-light-pair.png | drift | T-1037 |
| member | Stage · line height | 18.85px | 18.5714px | shots/member-light-pair.png | drift | T-1037 |
| member | Directory card · y | 602 | 280.6 | shots/member-light-pair.png | drift | T-1037 |
| member | Directory card · gap | normal | 24px | shots/member-light-pair.png | drift | T-1037 |
| member | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-dark-pair.png | drift | T-1038 |
| member | Launch control icon · y | 398 | 385 | shots/member-light-pair.png | drift | T-1038 |
| member | Documents control icon · y | 502 | 437 | shots/member-light-pair.png | drift | T-1038 |
| member | Light mode control · padding | 1px 6px | 0px | shots/member-light-pair.png | drift | T-1038 |
| member | Dark mode control · padding | 1px 6px | 0px | shots/member-light-pair.png | drift | T-1038 |
| member | Notifications control icon · x | 1036.7 | 1054.1 | shots/member-light-pair.png | drift | T-1038 |
| member | Search control · x | 976.7 | 994.1 | shots/member-light-pair.png | drift | T-1038 |
| member | Search control · padding | 1px 6px | 0px | shots/member-light-pair.png | drift | T-1038 |
| member | Search control icon · x | 986.7 | 1004.1 | shots/member-light-pair.png | drift | T-1038 |
| member | Account · x | 1206.2 | 1223.6 | shots/member-light-pair.png | drift | T-1038 |
| member | Account · width | 194.8 | 177.4 | shots/member-light-pair.png | drift | T-1038 |
| member | Account avatar · x | 1216.2 | 1233.6 | shots/member-light-pair.png | drift | T-1038 |
| member | Page title · width | 332.9 | 1269 | shots/member-light-pair.png | drift | T-1038 |
| member | List icon · x | 1146.5 | 1111.4 | shots/member-light-pair.png | drift | T-1037 |
| member | List icon · y | 643 | 321.6 | shots/member-light-pair.png | drift | T-1037 |
| member | Pipeline icon · x | 1222.1 | 1278.1 | shots/member-light-pair.png | drift | T-1037 |
| member | Pipeline icon · y | 643 | 321.6 | shots/member-light-pair.png | drift | T-1037 |
| overview | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/overview-light-pair.png | not built yet | Deferred · No page search target for this view |
| overview | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/overview-light-pair.png | not built yet | Deferred · No page search target for this view |
| overview | Top action cluster · x | 968.7 | 1018.7 | shots/overview-light-pair.png | not built yet | Deferred · No page search target for this view |
| overview | Top action cluster · width | 227.5 | 177.5 | shots/overview-light-pair.png | not built yet | Deferred · No page search target for this view |
| overview | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/overview-dark-pair.png | not built yet | Deferred · No page search target for this view |
| overview | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/overview-dark-pair.png | not built yet | Deferred · No page search target for this view |
| overview | Top action cluster · x | 968.7 | 1018.7 | shots/overview-dark-pair.png | not built yet | Deferred · No page search target for this view |
| overview | Top action cluster · width | 227.5 | 177.5 | shots/overview-dark-pair.png | not built yet | Deferred · No page search target for this view |
| overview | Messages position | Communication · third rail slot | Fourth Main link | shots/overview-light-pair.png | drift | T-1038 |
| overview | Rail order | Intelligence before Launch | Launch before Intelligence | shots/overview-light-pair.png | drift | T-1038 |
| overview | Title | Personal greeting | Overview | shots/overview-light-pair.png | drift | T-1038 |
| overview | Subtitle | Church, phase and launch target | Church and phase | shots/overview-light-pair.png | drift | T-1038 |
| overview | Hero | Green welcome gradient | Flat setup surface | shots/overview-light-pair.png | drift | T-1037 |
| overview | Setup grid | Wide checklist next to narrow support cards | Full-width stacked panels | shots/overview-light-pair.png | drift | T-1040 |
| overview | Progress | Fraction in corner | Inline progress or setup guidance | shots/overview-light-pair.png | drift | T-1040 |
| overview | First task | Create church | Starts with people or Member links | shots/overview-light-pair.png | drift | T-1040 |
| overview | Phase choice | Separate checklist item | No separate row | shots/overview-light-pair.png | drift | T-1040 |
| overview | Invite | Final visible setup action | Precedes date or absent when completed | shots/overview-light-pair.png | drift | T-1040 |
| overview | Core group | Top right benchmark | Recruited count below opening content | shots/overview-light-pair.png | drift | T-1040 |
| overview | Plant Intelligence | Second right panel | Lower in flow | shots/overview-light-pair.png | drift | T-1040 |
| overview | Playbook | Separate links in right column | Up next article links or Member welcome | shots/overview-light-pair.png | drift | T-1040 |
| overview | Setup action | Invite is final item | Set date action in final row | shots/overview-light-pair.png | drift | T-1040 |
| overview | Main · x | 344.8 | 321.5 | shots/overview-light-pair.png | drift | T-1038 |
| overview | Main · width | 490.3 | 586.8 | shots/overview-light-pair.png | drift | T-1038 |
| overview | Main · gap | 2px | normal | shots/overview-light-pair.png | drift | T-1038 |
| overview | Rail container · y | 325 | 344.5 | shots/overview-light-pair.png | drift | T-1038 |
| overview | Rail container · height | 222 | 170 | shots/overview-light-pair.png | drift | T-1038 |
| overview | Overview control · x | 352.8 | 329.5 | shots/overview-light-pair.png | drift | T-1038 |
| overview | Overview control · line height | 21.75px | 18px | shots/overview-light-pair.png | drift | T-1038 |
| overview | People control · x | 445.1 | 421.9 | shots/overview-light-pair.png | drift | T-1038 |
| overview | People control · line height | 21.75px | 18px | shots/overview-light-pair.png | drift | T-1038 |
| overview | Meetings control · x | 520.1 | 496.8 | shots/overview-light-pair.png | drift | T-1038 |
| overview | Meetings control · line height | 21.75px | 18px | shots/overview-light-pair.png | drift | T-1038 |
| overview | Tasks control · x | 611.5 | 684.7 | shots/overview-light-pair.png | drift | T-1038 |
| overview | Tasks control · line height | 21.75px | 18px | shots/overview-light-pair.png | drift | T-1038 |
| overview | Ministries control · x | 677.1 | 750.4 | shots/overview-light-pair.png | drift | T-1038 |
| overview | Ministries control · line height | 21.75px | 18px | shots/overview-light-pair.png | drift | T-1038 |
| overview | Wiki control · x | 771.8 | 845 | shots/overview-light-pair.png | drift | T-1038 |
| overview | Wiki control · line height | 21.75px | 18px | shots/overview-light-pair.png | drift | T-1038 |
| overview | Launch control · y | 387 | 354.5 | shots/overview-light-pair.png | drift | T-1038 |
| overview | Plant Intelligence control · y | 335 | 406.5 | shots/overview-light-pair.png | drift | T-1038 |
| overview | Documents control · y | 491 | 458.5 | shots/overview-light-pair.png | drift | T-1038 |
| overview | Notifications control · padding | 1px 6px | 0px | shots/overview-light-pair.png | drift | T-1038 |
| overview | Guide control · padding | 1px 6px | 0px | shots/overview-light-pair.png | drift | T-1038 |
| overview | Send feedback control · padding | 1px 6px | 0px | shots/overview-light-pair.png | drift | T-1038 |
| overview | Page title · weight | 500 | 400 | shots/overview-light-pair.png | drift | T-1038 |
| overview | First content surface · y | 218.3 | 238.3 | shots/overview-light-pair.png | drift | T-1037 |
| overview | First content surface · width | 680.9 | 1293 | shots/overview-light-pair.png | drift | T-1037 |
| overview | First content surface · height | 598.4 | 395.7 | shots/overview-light-pair.png | drift | T-1037 |
| overview | First content surface · fill | rgb(26, 241, 151) | rgb(250, 251, 252) | shots/overview-light-pair.png | drift | T-1037 |
| overview | First content surface · shadow | rgba(3, 119, 72, 0.45) 0px 18px 36px -24px | rgba(255, 255, 255, 0.9) 0px 1px 0px 0px inset, rgba(24, 29, 25, 0.04) 0px 1px 2px 0px, rgba(24, 29, 25, 0.1) 0px 6px 18px -10px | shots/overview-light-pair.png | drift | T-1037 |
| overview | First content surface · padding | 28px 30px | 26px 28px | shots/overview-light-pair.png | drift | T-1037 |
| overview | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/overview-dark-pair.png | drift | T-1038 |
| overview | First content surface · fill | rgb(26, 241, 151) | rgb(22, 26, 31) | shots/overview-dark-pair.png | drift | T-1037 |
| overview | First content surface · shadow | rgba(0, 0, 0, 0.6) 0px 18px 36px -24px | rgba(255, 255, 255, 0.04) 0px 1px 0px 0px inset, rgba(0, 0, 0, 0.35) 0px 1px 2px 0px, rgba(0, 0, 0, 0.6) 0px 8px 20px -12px | shots/overview-dark-pair.png | drift | T-1037 |
| overview | Launch control icon · y | 398 | 365.5 | shots/overview-light-pair.png | drift | T-1038 |
| overview | Plant Intelligence control icon · y | 346 | 417.5 | shots/overview-light-pair.png | drift | T-1038 |
| overview | Documents control icon · y | 502 | 469.5 | shots/overview-light-pair.png | drift | T-1038 |
| overview | Light mode control · padding | 1px 6px | 0px | shots/overview-light-pair.png | drift | T-1038 |
| overview | Dark mode control · padding | 1px 6px | 0px | shots/overview-light-pair.png | drift | T-1038 |
| overview | Page title · width | 585 | 1293 | shots/overview-light-pair.png | drift | T-1038 |
| home | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/home-light-pair.png | not built yet | Deferred · No page search target for this view |
| home | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/home-light-pair.png | not built yet | Deferred · No page search target for this view |
| home | Top action cluster · x | 968.7 | 1018.7 | shots/home-light-pair.png | not built yet | Deferred · No page search target for this view |
| home | Top action cluster · width | 227.5 | 177.5 | shots/home-light-pair.png | not built yet | Deferred · No page search target for this view |
| home | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/home-dark-pair.png | not built yet | Deferred · No page search target for this view |
| home | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/home-dark-pair.png | not built yet | Deferred · No page search target for this view |
| home | Top action cluster · x | 968.7 | 1018.7 | shots/home-dark-pair.png | not built yet | Deferred · No page search target for this view |
| home | Top action cluster · width | 227.5 | 177.5 | shots/home-dark-pair.png | not built yet | Deferred · No page search target for this view |
| home | Messages position | Communication · third rail slot | Fourth Main link | shots/home-light-pair.png | drift | T-1038 |
| home | Rail order | Intelligence before Launch | Launch before Intelligence | shots/home-light-pair.png | drift | T-1038 |
| home | Title | Personal greeting | Overview | shots/home-light-pair.png | drift | T-1038 |
| home | Subtitle | Church, phase and launch target | Church and phase | shots/home-light-pair.png | drift | T-1038 |
| home | Hero | Green welcome gradient | Flat setup surface | shots/home-light-pair.png | drift | T-1037 |
| home | Setup grid | Wide checklist next to narrow support cards | Full-width stacked panels | shots/home-light-pair.png | drift | T-1040 |
| home | Progress | Fraction in corner | Inline progress or setup guidance | shots/home-light-pair.png | drift | T-1040 |
| home | First task | Create church | Starts with people or Member links | shots/home-light-pair.png | drift | T-1040 |
| home | Phase choice | Separate checklist item | No separate row | shots/home-light-pair.png | drift | T-1040 |
| home | Invite | Final visible setup action | Precedes date or absent when completed | shots/home-light-pair.png | drift | T-1040 |
| home | Core group | Top right benchmark | Recruited count below opening content | shots/home-light-pair.png | drift | T-1040 |
| home | Plant Intelligence | Second right panel | Lower in flow | shots/home-light-pair.png | drift | T-1040 |
| home | Playbook | Separate links in right column | Up next article links or Member welcome | shots/home-light-pair.png | drift | T-1040 |
| home | Setup action | Invite is final item | Set date action in final row | shots/home-light-pair.png | drift | T-1040 |
| home | Main · x | 344.8 | 321.5 | shots/home-light-pair.png | drift | T-1038 |
| home | Main · width | 490.3 | 586.8 | shots/home-light-pair.png | drift | T-1038 |
| home | Main · gap | 2px | normal | shots/home-light-pair.png | drift | T-1038 |
| home | Rail container · y | 325 | 344.5 | shots/home-light-pair.png | drift | T-1038 |
| home | Rail container · height | 222 | 170 | shots/home-light-pair.png | drift | T-1038 |
| home | Overview control · x | 352.8 | 329.5 | shots/home-light-pair.png | drift | T-1038 |
| home | Overview control · line height | 21.75px | 18px | shots/home-light-pair.png | drift | T-1038 |
| home | People control · x | 445.1 | 421.9 | shots/home-light-pair.png | drift | T-1038 |
| home | People control · line height | 21.75px | 18px | shots/home-light-pair.png | drift | T-1038 |
| home | Meetings control · x | 520.1 | 496.8 | shots/home-light-pair.png | drift | T-1038 |
| home | Meetings control · line height | 21.75px | 18px | shots/home-light-pair.png | drift | T-1038 |
| home | Tasks control · x | 611.5 | 684.7 | shots/home-light-pair.png | drift | T-1038 |
| home | Tasks control · line height | 21.75px | 18px | shots/home-light-pair.png | drift | T-1038 |
| home | Ministries control · x | 677.1 | 750.4 | shots/home-light-pair.png | drift | T-1038 |
| home | Ministries control · line height | 21.75px | 18px | shots/home-light-pair.png | drift | T-1038 |
| home | Wiki control · x | 771.8 | 845 | shots/home-light-pair.png | drift | T-1038 |
| home | Wiki control · line height | 21.75px | 18px | shots/home-light-pair.png | drift | T-1038 |
| home | Launch control · y | 387 | 354.5 | shots/home-light-pair.png | drift | T-1038 |
| home | Plant Intelligence control · y | 335 | 406.5 | shots/home-light-pair.png | drift | T-1038 |
| home | Documents control · y | 491 | 458.5 | shots/home-light-pair.png | drift | T-1038 |
| home | Notifications control · padding | 1px 6px | 0px | shots/home-light-pair.png | drift | T-1038 |
| home | Guide control · padding | 1px 6px | 0px | shots/home-light-pair.png | drift | T-1038 |
| home | Send feedback control · padding | 1px 6px | 0px | shots/home-light-pair.png | drift | T-1038 |
| home | Page title · weight | 500 | 400 | shots/home-light-pair.png | drift | T-1038 |
| home | First content surface · y | 218.3 | 238.3 | shots/home-light-pair.png | drift | T-1037 |
| home | First content surface · width | 680.9 | 1293 | shots/home-light-pair.png | drift | T-1037 |
| home | First content surface · height | 598.4 | 395.7 | shots/home-light-pair.png | drift | T-1037 |
| home | First content surface · fill | rgb(26, 241, 151) | rgb(250, 251, 252) | shots/home-light-pair.png | drift | T-1037 |
| home | First content surface · shadow | rgba(3, 119, 72, 0.45) 0px 18px 36px -24px | rgba(255, 255, 255, 0.9) 0px 1px 0px 0px inset, rgba(24, 29, 25, 0.04) 0px 1px 2px 0px, rgba(24, 29, 25, 0.1) 0px 6px 18px -10px | shots/home-light-pair.png | drift | T-1037 |
| home | First content surface · padding | 28px 30px | 26px 28px | shots/home-light-pair.png | drift | T-1037 |
| home | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/home-dark-pair.png | drift | T-1038 |
| home | First content surface · fill | rgb(26, 241, 151) | rgb(22, 26, 31) | shots/home-dark-pair.png | drift | T-1037 |
| home | First content surface · shadow | rgba(0, 0, 0, 0.6) 0px 18px 36px -24px | rgba(255, 255, 255, 0.04) 0px 1px 0px 0px inset, rgba(0, 0, 0, 0.35) 0px 1px 2px 0px, rgba(0, 0, 0, 0.6) 0px 8px 20px -12px | shots/home-dark-pair.png | drift | T-1037 |
| home | Launch control icon · y | 398 | 365.5 | shots/home-light-pair.png | drift | T-1038 |
| home | Plant Intelligence control icon · y | 346 | 417.5 | shots/home-light-pair.png | drift | T-1038 |
| home | Documents control icon · y | 502 | 469.5 | shots/home-light-pair.png | drift | T-1038 |
| home | Light mode control · padding | 1px 6px | 0px | shots/home-light-pair.png | drift | T-1038 |
| home | Dark mode control · padding | 1px 6px | 0px | shots/home-light-pair.png | drift | T-1038 |
| home | Page title · width | 585 | 1293 | shots/home-light-pair.png | drift | T-1038 |
| home-return | Body 1 · row · y | 659.9 | 398.9 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 1 · row · height | 70.1 | 67.9 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 1 · Person cell · x | 183 | 135 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 1 · Person cell · width | 271.9 | 410.9 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 1 · identity group · x | 197 | 149 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 1 · identity group · y | 673.9 | 412.9 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 1 · identity group · width | 243.9 | 382.9 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 1 · identity group · height | 41.1 | 38.9 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 1 · initials · x | 197 | 149 | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 1 · initials · y | 678.4 | 416.3 | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 1 · initials · fill | rgb(27, 41, 55) | rgb(33, 38, 45) | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 1 · initials · ink | rgb(179, 207, 237) | rgb(205, 210, 218) | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 1 · initials · line height | 17.4px | 16px | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 1 · name · x | 241 | 193 | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 1 · name · y | 673.9 | 413.9 | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 1 · name · height | 20.3 | 18 | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 1 · name · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 1 · name · weight | 500 | 600 | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 1 · secondary line · x | 241 | 193 | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 1 · secondary line · y | 696.2 | 433.2 | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 1 · secondary line · height | 18.8 | 18.6 | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 1 · secondary line · line height | 18.85px | 18.5714px | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 1 · space above secondary line | 2px | 0px | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 1 · Stage cell · x | 454.9 | 545.9 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 1 · Stage cell · width | 166.1 | 204.9 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 1 · stage chip · x | 468.9 | 559.9 | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 1 · stage chip · y | 681.4 | 419.3 | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 1 · stage chip · line height | 17.4px | 16px | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 2 · row · y | 730 | 466.8 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 2 · row · height | 70.1 | 67.9 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 2 · Person cell · x | 183 | 135 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 2 · Person cell · width | 271.9 | 410.9 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 2 · identity group · x | 197 | 149 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 2 · identity group · y | 744 | 480.8 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 2 · identity group · width | 243.9 | 382.9 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 2 · identity group · height | 41.1 | 38.9 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 2 · initials · x | 197 | 149 | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 2 · initials · y | 748.6 | 484.2 | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 2 · initials · fill | rgb(54, 36, 26) | rgb(33, 38, 45) | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 2 · initials · ink | rgb(255, 198, 143) | rgb(205, 210, 218) | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 2 · initials · line height | 17.4px | 16px | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 2 · name · x | 241 | 193 | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 2 · name · y | 744 | 481.8 | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 2 · name · height | 20.3 | 18 | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 2 · name · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 2 · name · weight | 500 | 600 | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 2 · secondary line · x | 241 | 193 | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 2 · secondary line · y | 766.3 | 501.1 | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 2 · secondary line · height | 18.8 | 18.6 | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 2 · secondary line · line height | 18.85px | 18.5714px | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 2 · space above secondary line | 2px | 0px | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 2 · Stage cell · x | 454.9 | 545.9 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 2 · Stage cell · width | 166.1 | 204.9 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 2 · stage chip · x | 468.9 | 559.9 | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 2 · stage chip · y | 751.6 | 487.2 | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 2 · stage chip · line height | 17.4px | 16px | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 3 · row · y | 800.1 | 534.6 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 3 · row · height | 70.1 | 67.9 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 3 · Person cell · x | 183 | 135 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 3 · Person cell · width | 271.9 | 410.9 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 3 · identity group · x | 197 | 149 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 3 · identity group · y | 814.1 | 548.6 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 3 · identity group · width | 243.9 | 382.9 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 3 · identity group · height | 41.1 | 38.9 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 3 · initials · x | 197 | 149 | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 3 · initials · y | 818.7 | 552 | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 3 · initials · fill | rgb(17, 49, 32) | rgb(33, 38, 45) | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 3 · initials · ink | rgb(178, 247, 205) | rgb(205, 210, 218) | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 3 · initials · line height | 17.4px | 16px | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 3 · name · x | 241 | 193 | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 3 · name · y | 814.1 | 549.6 | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 3 · name · height | 20.3 | 18 | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 3 · name · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 3 · name · weight | 500 | 600 | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 3 · secondary line · x | 241 | 193 | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 3 · secondary line · y | 836.4 | 568.9 | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 3 · secondary line · height | 18.8 | 18.6 | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 3 · secondary line · line height | 18.85px | 18.5714px | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 3 · space above secondary line | 2px | 0px | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 3 · Stage cell · x | 454.9 | 545.9 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 3 · Stage cell · width | 166.1 | 204.9 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 3 · stage chip · x | 468.9 | 559.9 | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 3 · stage chip · y | 821.7 | 555 | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 3 · stage chip · line height | 17.4px | 16px | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 4 · row · y | 870.3 | 602.5 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 4 · row · height | 70.1 | 67.9 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 4 · Person cell · x | 183 | 135 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 4 · Person cell · width | 271.9 | 410.9 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 4 · identity group · x | 197 | 149 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 4 · identity group · y | 884.3 | 616.5 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 4 · identity group · width | 243.9 | 382.9 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 4 · identity group · height | 41.1 | 38.9 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 4 · initials · x | 197 | 149 | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 4 · initials · y | 888.8 | 619.9 | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 4 · initials · fill | rgb(54, 35, 32) | rgb(33, 38, 45) | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 4 · initials · ink | rgb(234, 198, 192) | rgb(205, 210, 218) | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 4 · initials · line height | 17.4px | 16px | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 4 · name · x | 241 | 193 | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 4 · name · y | 884.3 | 617.5 | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 4 · name · height | 20.3 | 18 | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 4 · name · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 4 · name · weight | 500 | 600 | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 4 · Stage cell · x | 454.9 | 545.9 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 4 · Stage cell · width | 166.1 | 204.9 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 4 · stage chip · x | 468.9 | 559.9 | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 4 · stage chip · y | 891.8 | 622.9 | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body 4 · stage chip · line height | 17.4px | 16px | shots/home-return-dark-pair.png | drift | T-1037 |
| home-return | Body rows entering viewport | 4 | 8 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Commitment body cell · x | No column | 750.8 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Commitment body cell · width | No column | 173 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Commitment body cell · ink | No column | rgb(138, 145, 158) | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Adult or child body cell · x | No column | 923.8 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Adult or child body cell · width | No column | 173 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Adult or child body cell · ink | No column | rgb(138, 145, 158) | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Source body cell · x | No column | 1096.7 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Source body cell · width | No column | 106 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Source body cell · ink | No column | rgb(238, 240, 244) | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Added body cell · x | No column | 1202.8 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Added body cell · width | No column | 167.3 | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Added body cell · ink | No column | rgb(238, 240, 244) | shots/home-return-dark-pair.png | drift | T-1040 |
| home-return | Body 1 · row · y | 659.9 | 398.9 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Body 1 · row · height | 70.1 | 67.9 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Body 1 · Person cell · x | 183 | 135 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Body 1 · Person cell · width | 271.9 | 410.9 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Body 1 · identity group · x | 197 | 149 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Body 1 · identity group · y | 673.9 | 412.9 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Body 1 · identity group · width | 243.9 | 382.9 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Body 1 · identity group · height | 41.1 | 38.9 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Body 1 · initials · x | 197 | 149 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 1 · initials · y | 678.4 | 416.3 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 1 · initials · fill | rgb(230, 239, 249) | rgb(237, 240, 244) | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 1 · initials · ink | rgb(42, 98, 150) | rgb(52, 56, 67) | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 1 · initials · line height | 17.4px | 16px | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 1 · name · x | 241 | 193 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 1 · name · y | 673.9 | 413.9 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 1 · name · height | 20.3 | 18 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 1 · name · weight | 500 | 600 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 1 · secondary line · x | 241 | 193 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 1 · secondary line · y | 696.2 | 433.2 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 1 · secondary line · height | 18.8 | 18.6 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 1 · secondary line · line height | 18.85px | 18.5714px | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 1 · space above secondary line | 2px | 0px | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Body 1 · Stage cell · x | 454.9 | 545.9 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Body 1 · Stage cell · width | 166.1 | 204.9 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Body 1 · stage chip · x | 468.9 | 559.9 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 1 · stage chip · y | 681.4 | 419.3 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 1 · stage chip · line height | 17.4px | 16px | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 2 · row · y | 730 | 466.8 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Body 2 · row · height | 70.1 | 67.9 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Body 2 · Person cell · x | 183 | 135 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Body 2 · Person cell · width | 271.9 | 410.9 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Body 2 · identity group · x | 197 | 149 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Body 2 · identity group · y | 744 | 480.8 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Body 2 · identity group · width | 243.9 | 382.9 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Body 2 · identity group · height | 41.1 | 38.9 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Body 2 · initials · x | 197 | 149 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 2 · initials · y | 748.6 | 484.2 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 2 · initials · fill | rgb(255, 235, 214) | rgb(237, 240, 244) | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 2 · initials · ink | rgb(154, 74, 12) | rgb(52, 56, 67) | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 2 · initials · line height | 17.4px | 16px | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 2 · name · x | 241 | 193 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 2 · name · y | 744 | 481.8 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 2 · name · height | 20.3 | 18 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 2 · name · weight | 500 | 600 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 2 · secondary line · x | 241 | 193 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 2 · secondary line · y | 766.3 | 501.1 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 2 · secondary line · height | 18.8 | 18.6 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 2 · secondary line · line height | 18.85px | 18.5714px | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 2 · space above secondary line | 2px | 0px | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Body 2 · Stage cell · x | 454.9 | 545.9 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Body 2 · Stage cell · width | 166.1 | 204.9 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Body 2 · stage chip · x | 468.9 | 559.9 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 2 · stage chip · y | 751.6 | 487.2 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 2 · stage chip · line height | 17.4px | 16px | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 3 · row · y | 800.1 | 534.6 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Body 3 · row · height | 70.1 | 67.9 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Body 3 · Person cell · x | 183 | 135 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Body 3 · Person cell · width | 271.9 | 410.9 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Body 3 · identity group · x | 197 | 149 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Body 3 · identity group · y | 814.1 | 548.6 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Body 3 · identity group · width | 243.9 | 382.9 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Body 3 · identity group · height | 41.1 | 38.9 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Body 3 · initials · x | 197 | 149 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 3 · initials · y | 818.7 | 552 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 3 · initials · fill | rgb(202, 251, 220) | rgb(237, 240, 244) | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 3 · initials · ink | rgb(11, 92, 56) | rgb(52, 56, 67) | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 3 · initials · line height | 17.4px | 16px | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 3 · name · x | 241 | 193 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 3 · name · y | 814.1 | 549.6 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 3 · name · height | 20.3 | 18 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 3 · name · weight | 500 | 600 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 3 · secondary line · x | 241 | 193 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 3 · secondary line · y | 836.4 | 568.9 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 3 · secondary line · height | 18.8 | 18.6 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 3 · secondary line · line height | 18.85px | 18.5714px | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 3 · space above secondary line | 2px | 0px | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Body 3 · Stage cell · x | 454.9 | 545.9 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Body 3 · Stage cell · width | 166.1 | 204.9 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Body 3 · stage chip · x | 468.9 | 559.9 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 3 · stage chip · y | 821.7 | 555 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 3 · stage chip · line height | 17.4px | 16px | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 4 · row · y | 870.3 | 602.5 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Body 4 · row · height | 70.1 | 67.9 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Body 4 · Person cell · x | 183 | 135 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Body 4 · Person cell · width | 271.9 | 410.9 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Body 4 · identity group · x | 197 | 149 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Body 4 · identity group · y | 884.3 | 616.5 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Body 4 · identity group · width | 243.9 | 382.9 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Body 4 · identity group · height | 41.1 | 38.9 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Body 4 · initials · x | 197 | 149 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 4 · initials · y | 888.8 | 619.9 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 4 · initials · fill | rgb(249, 228, 225) | rgb(237, 240, 244) | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 4 · initials · ink | rgb(130, 93, 87) | rgb(52, 56, 67) | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 4 · initials · line height | 17.4px | 16px | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 4 · name · x | 241 | 193 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 4 · name · y | 884.3 | 617.5 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 4 · name · height | 20.3 | 18 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 4 · name · weight | 500 | 600 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 4 · Stage cell · x | 454.9 | 545.9 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Body 4 · Stage cell · width | 166.1 | 204.9 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Body 4 · stage chip · x | 468.9 | 559.9 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 4 · stage chip · y | 891.8 | 622.9 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body 4 · stage chip · line height | 17.4px | 16px | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Body rows entering viewport | 4 | 8 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Commitment body cell · x | No column | 750.8 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Commitment body cell · width | No column | 173 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Commitment body cell · ink | No column | rgb(102, 108, 120) | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Adult or child body cell · x | No column | 923.8 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Adult or child body cell · width | No column | 173 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Adult or child body cell · ink | No column | rgb(102, 108, 120) | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Source body cell · x | No column | 1096.7 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Source body cell · width | No column | 106 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Source body cell · ink | No column | rgb(24, 29, 25) | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Added body cell · x | No column | 1202.8 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Added body cell · width | No column | 167.3 | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Added body cell · ink | No column | rgb(24, 29, 25) | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Messages position | Communication · third rail slot | Fourth Main link | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Rail order | Intelligence before Launch | Launch before Intelligence | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Summary card | Four statistics across 848.7px | Absent above filters | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | All people | Large total at top left | Only pager shows total | shots/home-return-light-pair.png | wiring-only | T-1040 · `peopleReader.listPeople` total |
| home-return | Monthly additions | Green change chip | Missing | shots/home-return-light-pair.png | wiring-only | T-1040 · `plantPerson` `createdAt` in `listPeople` pages |
| home-return | Core group | Green headline count | Only in pipeline or filtered list | shots/home-return-light-pair.png | wiring-only | T-1040 · `listPeople` stages=core_group total |
| home-return | Core group benchmark | Change of 9 beside a target of 50 | No corresponding stage benchmark | shots/home-return-light-pair.png | not built yet | Deferred · No target for the core_group stage population |
| home-return | Following up | Stage total | Only in board | shots/home-return-light-pair.png | wiring-only | T-1040 · `getPipelineData` groups[].total |
| home-return | Overdue count | Red submetric | Only individual warnings | shots/home-return-light-pair.png | wiring-only | T-1040 · `pipelineCard.activeParentDuties` warning |
| home-return | No contact | 14-day count | No total | shots/home-return-light-pair.png | wiring-only | T-1040 · `plantFacts.contact` people[].`lastContactedAt` and `recentDays` |
| home-return | Stage strip | Seven proportional colored runs | Absent | shots/home-return-light-pair.png | wiring-only | T-1040 · `listPeopleRequest.stages` and `peoplePage.total` for each stage |
| home-return | Stage legend | Colored dots and totals | Absent | shots/home-return-light-pair.png | wiring-only | T-1040 · `listPeople` filtered totals |
| home-return | Ready to talk | Green recommendation with avatars and Plan interviews | No equivalent | shots/home-return-light-pair.png | not built yet | Deferred · No matching three-visit interview recommendation or batch planner in People |
| home-return | Directory surface | Second row under summary | First card below title | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Tag filter | Tag shown in filter strip | No chooser to apply one at rest | shots/home-return-light-pair.png | wiring-only | T-1040 · `personFields.listTags` and `listPeopleRequest.tags` |
| home-return | Additional filters | Single plus Filter | Individual controls | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Stage Any filter · y | 555 | 247.3 | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Stage filter icon · y | 567 | 259.3 | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Stage filter value · y | 564.9 | 257.2 | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Source Any filter · x | 758.9 | 601.4 | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Source Any filter · y | 555 | 247.3 | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Source filter value · x | 827.1 | 669.6 | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Source filter value · y | 564.9 | 257.2 | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Filter row · y | 553 | 245.3 | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Filter row · height | 44 | 98 | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Directory search icon · y | 566 | 258.3 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | View switch container · x | 1128.5 | 135 | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | View switch container · y | 554 | 301.3 | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | View switch container · width | 185.5 | 276.6 | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | List glyph | Three outlined rows | Bulleted list | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Pipeline glyph | Four-square grid | Kanban board | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Cards glyph | No Cards option | Four-square grid | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | More filters icon | 16 × 16 plus at [890, 567] | Absent | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Adult or child · Any placement | No dedicated chip | 149.2 × 40 at (720.5, 247.3) | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Commitment · Any placement | No dedicated chip | 148.7 × 40 at (881.7, 247.3) | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Retired · Hidden placement | No dedicated chip | 129.7 × 40 at (1042.3, 247.3) | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Stage Any filter · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/home-return-dark-pair.png | drift | T-1038 |
| home-return | Stage filter icon · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/home-return-dark-pair.png | drift | T-1038 |
| home-return | Source Any filter · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/home-return-dark-pair.png | drift | T-1038 |
| home-return | Age filter | No dedicated button | Adult or child visible | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Commitment filter | No dedicated button | Visible to manager | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | View switch | Two choices | Cards between List and Pipeline | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Download | Icon on toolbar right | Export CSV in header for managers | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Selection | Checkbox column | No row selectors | shots/home-return-light-pair.png | not built yet | Deferred · No People bulk selection workflow |
| home-return | Secondary line options | Email for Maria, inviter for James, household for Ana | Contact detail or fallback | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Last contact column | Date or absent-contact status | Missing | shots/home-return-light-pair.png | wiring-only | T-1040 · `plantFacts.contact.people`[].`lastContactedAt` |
| home-return | Vision meetings column | Count plus green dots | Missing | shots/home-return-light-pair.png | wiring-only | T-1040 · meeting attendance records by person and meeting type |
| home-return | Ministry column | Team names | Missing | shots/home-return-light-pair.png | wiring-only | T-1040 · teams `personTeamCounts` and `teamNames` |
| home-return | Tags column | Colored chips | Missing | shots/home-return-light-pair.png | wiring-only | T-1040 · `personTagsResult.tags` |
| home-return | Row affordance | Right chevron | Name link only | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Source column | No dedicated column | Visible | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Added column | No dedicated column | Visible | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Retired filter | Behind extra filters | Dedicated button | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Adult or child column | Absent | Between Commitment and Source | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Additional column | No commitment column | Commitment between Stage and age | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Main · x | 344.8 | 296.5 | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Main · width | 490.3 | 586.8 | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Main · gap | 2px | normal | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Rail container · y | 325 | 344.5 | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Rail container · height | 222 | 170 | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Overview control · x | 352.8 | 304.5 | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Overview control · line height | 21.75px | 18px | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | People control · x | 445.1 | 396.9 | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | People control · line height | 21.75px | 18px | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Meetings control · x | 520.1 | 471.8 | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Meetings control · line height | 21.75px | 18px | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Tasks control · x | 611.5 | 659.7 | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Tasks control · line height | 21.75px | 18px | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Ministries control · x | 677.1 | 725.4 | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Ministries control · line height | 21.75px | 18px | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Wiki control · x | 771.8 | 820 | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Wiki control · line height | 21.75px | 18px | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Launch control · y | 387 | 354.5 | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Plant Intelligence control · y | 335 | 406.5 | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Documents control · y | 491 | 458.5 | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Notifications control · padding | 1px 6px | 0px | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Guide control · padding | 1px 6px | 0px | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Send feedback control · padding | 1px 6px | 0px | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Page title · weight | 500 | 400 | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Search surface · y | 553 | 245.3 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Search input · y | 563.9 | 245.3 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Search input · height | 22.3 | 44 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Search input · padding | 1px 2px | 0px | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | List · x | 1132.5 | 139 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | List · y | 558 | 305.3 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Pipeline · x | 1208.1 | 305.7 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Pipeline · y | 558 | 305.3 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Person · x | 183 | 135 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Person · y | 621 | 367.3 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Person · width | 271.9 | 410.9 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Person · height | 38.8 | 31.6 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Person · line height | 18.85px | 18.5714px | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Stage · x | 454.9 | 545.9 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Stage · y | 621 | 367.3 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Stage · width | 166.1 | 204.9 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Stage · height | 38.8 | 31.6 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Stage · line height | 18.85px | 18.5714px | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Directory card · y | 526 | 218.3 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Directory card · gap | normal | 24px | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/home-return-dark-pair.png | drift | T-1038 |
| home-return | Launch control icon · y | 398 | 365.5 | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Plant Intelligence control icon · y | 346 | 417.5 | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Documents control icon · y | 502 | 469.5 | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Light mode control · padding | 1px 6px | 0px | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Dark mode control · padding | 1px 6px | 0px | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Search control · padding | 1px 6px | 0px | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Page title · width | 332.9 | 819.8 | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | List icon · x | 1146.5 | 153 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | List icon · y | 567 | 314.3 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Pipeline icon · x | 1222.1 | 319.7 | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Pipeline icon · y | 567 | 314.3 | shots/home-return-light-pair.png | drift | T-1037 |
| member-overview | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/member-overview-light-pair.png | not built yet | Deferred · No page search target for this view |
| member-overview | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/member-overview-light-pair.png | not built yet | Deferred · No page search target for this view |
| member-overview | Top action cluster · x | 968.7 | 1036.1 | shots/member-overview-light-pair.png | not built yet | Deferred · No page search target for this view |
| member-overview | Top action cluster · width | 227.5 | 177.5 | shots/member-overview-light-pair.png | not built yet | Deferred · No page search target for this view |
| member-overview | Action cluster · extra Member offset after Search slot | 1018.7 without Search | 1036.1 | shots/member-overview-light-pair.png | drift | T-1038 |
| member-overview | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/member-overview-dark-pair.png | not built yet | Deferred · No page search target for this view |
| member-overview | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/member-overview-dark-pair.png | not built yet | Deferred · No page search target for this view |
| member-overview | Top action cluster · x | 968.7 | 1036.1 | shots/member-overview-dark-pair.png | not built yet | Deferred · No page search target for this view |
| member-overview | Top action cluster · width | 227.5 | 177.5 | shots/member-overview-dark-pair.png | not built yet | Deferred · No page search target for this view |
| member-overview | Action cluster · extra Member offset after Search slot | 1018.7 without Search | 1036.1 | shots/member-overview-dark-pair.png | drift | T-1038 |
| member-overview | Rail order | Intelligence before Launch | Launch without Intelligence | shots/member-overview-light-pair.png | drift | T-1038 |
| member-overview | Access request | Ask for access button | Absent | shots/member-overview-light-pair.png | not built yet | Deferred · No in-frame seat elevation request action |
| member-overview | Title | Personal greeting | Overview | shots/member-overview-light-pair.png | drift | T-1038 |
| member-overview | Subtitle | Church, phase and launch target | Church and phase | shots/member-overview-light-pair.png | drift | T-1038 |
| member-overview | Hero | Green welcome gradient | Flat setup surface | shots/member-overview-light-pair.png | drift | T-1037 |
| member-overview | Setup grid | Wide checklist next to narrow support cards | Full-width stacked panels | shots/member-overview-light-pair.png | drift | T-1040 |
| member-overview | Progress | Fraction in corner | Inline progress or setup guidance | shots/member-overview-light-pair.png | drift | T-1040 |
| member-overview | First task | Create church | Starts with people or Member links | shots/member-overview-light-pair.png | drift | T-1040 |
| member-overview | Phase choice | Separate checklist item | No separate row | shots/member-overview-light-pair.png | drift | T-1040 |
| member-overview | Invite | Final visible setup action | Precedes date or absent when completed | shots/member-overview-light-pair.png | drift | T-1040 |
| member-overview | Core group | Top right benchmark | Recruited count below opening content | shots/member-overview-light-pair.png | drift | T-1040 |
| member-overview | Plant Intelligence | Second right panel | Lower in flow | shots/member-overview-light-pair.png | drift | T-1040 |
| member-overview | Playbook | Separate links in right column | Up next article links or Member welcome | shots/member-overview-light-pair.png | drift | T-1040 |
| member-overview | Rail mail icon | Third middle slot | Omitted for Member | shots/member-overview-light-pair.png | drift | T-1038 |
| member-overview | Welcome | Setup checklist | Restricted destination links | shots/member-overview-light-pair.png | drift | T-1040 |
| member-overview | Main · x | 344.8 | 378.5 | shots/member-overview-light-pair.png | drift | T-1038 |
| member-overview | Main · gap | 2px | normal | shots/member-overview-light-pair.png | drift | T-1038 |
| member-overview | Rail container · y | 325 | 364 | shots/member-overview-light-pair.png | drift | T-1038 |
| member-overview | Rail container · height | 222 | 118 | shots/member-overview-light-pair.png | drift | T-1038 |
| member-overview | Overview control · x | 352.8 | 386.5 | shots/member-overview-light-pair.png | drift | T-1038 |
| member-overview | Overview control · line height | 21.75px | 18px | shots/member-overview-light-pair.png | drift | T-1038 |
| member-overview | People control · x | 445.1 | 478.8 | shots/member-overview-light-pair.png | drift | T-1038 |
| member-overview | People control · line height | 21.75px | 18px | shots/member-overview-light-pair.png | drift | T-1038 |
| member-overview | Meetings control · x | 520.1 | 553.8 | shots/member-overview-light-pair.png | drift | T-1038 |
| member-overview | Meetings control · line height | 21.75px | 18px | shots/member-overview-light-pair.png | drift | T-1038 |
| member-overview | Tasks control · x | 611.5 | 645.2 | shots/member-overview-light-pair.png | drift | T-1038 |
| member-overview | Tasks control · line height | 21.75px | 18px | shots/member-overview-light-pair.png | drift | T-1038 |
| member-overview | Ministries control · x | 677.1 | 710.8 | shots/member-overview-light-pair.png | drift | T-1038 |
| member-overview | Ministries control · line height | 21.75px | 18px | shots/member-overview-light-pair.png | drift | T-1038 |
| member-overview | Wiki control · x | 771.8 | 805.5 | shots/member-overview-light-pair.png | drift | T-1038 |
| member-overview | Wiki control · line height | 21.75px | 18px | shots/member-overview-light-pair.png | drift | T-1038 |
| member-overview | Launch control · y | 387 | 374 | shots/member-overview-light-pair.png | drift | T-1038 |
| member-overview | Documents control · y | 491 | 426 | shots/member-overview-light-pair.png | drift | T-1038 |
| member-overview | Notifications control · x | 1026.7 | 1044.1 | shots/member-overview-light-pair.png | drift | T-1038 |
| member-overview | Notifications control · padding | 1px 6px | 0px | shots/member-overview-light-pair.png | drift | T-1038 |
| member-overview | Ask Evry control · x | 1076.7 | 1094.1 | shots/member-overview-light-pair.png | drift | T-1038 |
| member-overview | Guide control · padding | 1px 6px | 0px | shots/member-overview-light-pair.png | drift | T-1038 |
| member-overview | Send feedback control · padding | 1px 6px | 0px | shots/member-overview-light-pair.png | drift | T-1038 |
| member-overview | Page title · y | 184 | 170.3 | shots/member-overview-light-pair.png | drift | T-1038 |
| member-overview | Page title · weight | 500 | 400 | shots/member-overview-light-pair.png | drift | T-1038 |
| member-overview | First content surface · y | 294.3 | 300.6 | shots/member-overview-light-pair.png | drift | T-1037 |
| member-overview | First content surface · width | 680.9 | 1293 | shots/member-overview-light-pair.png | drift | T-1037 |
| member-overview | First content surface · height | 598.4 | 453.3 | shots/member-overview-light-pair.png | drift | T-1037 |
| member-overview | First content surface · fill | rgb(26, 241, 151) | rgb(250, 251, 252) | shots/member-overview-light-pair.png | drift | T-1037 |
| member-overview | First content surface · shadow | rgba(3, 119, 72, 0.45) 0px 18px 36px -24px | rgba(255, 255, 255, 0.9) 0px 1px 0px 0px inset, rgba(24, 29, 25, 0.04) 0px 1px 2px 0px, rgba(24, 29, 25, 0.1) 0px 6px 18px -10px | shots/member-overview-light-pair.png | drift | T-1037 |
| member-overview | First content surface · padding | 28px 30px | 26px 28px | shots/member-overview-light-pair.png | drift | T-1037 |
| member-overview | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-overview-dark-pair.png | drift | T-1038 |
| member-overview | First content surface · fill | rgb(26, 241, 151) | rgb(22, 26, 31) | shots/member-overview-dark-pair.png | drift | T-1037 |
| member-overview | First content surface · shadow | rgba(0, 0, 0, 0.6) 0px 18px 36px -24px | rgba(255, 255, 255, 0.04) 0px 1px 0px 0px inset, rgba(0, 0, 0, 0.35) 0px 1px 2px 0px, rgba(0, 0, 0, 0.6) 0px 8px 20px -12px | shots/member-overview-dark-pair.png | drift | T-1037 |
| member-overview | Launch control icon · y | 398 | 385 | shots/member-overview-light-pair.png | drift | T-1038 |
| member-overview | Documents control icon · y | 502 | 437 | shots/member-overview-light-pair.png | drift | T-1038 |
| member-overview | Light mode control · padding | 1px 6px | 0px | shots/member-overview-light-pair.png | drift | T-1038 |
| member-overview | Dark mode control · padding | 1px 6px | 0px | shots/member-overview-light-pair.png | drift | T-1038 |
| member-overview | Notifications control icon · x | 1036.7 | 1054.1 | shots/member-overview-light-pair.png | drift | T-1038 |
| member-overview | Account · x | 1206.2 | 1223.6 | shots/member-overview-light-pair.png | drift | T-1038 |
| member-overview | Account · width | 194.8 | 177.4 | shots/member-overview-light-pair.png | drift | T-1038 |
| member-overview | Account avatar · x | 1216.2 | 1233.6 | shots/member-overview-light-pair.png | drift | T-1038 |
| member-overview | Page title · width | 585 | 1293 | shots/member-overview-light-pair.png | drift | T-1038 |
| list | Body 1 · row · y | 659.9 | 398.9 | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 1 · row · height | 70.1 | 67.9 | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 1 · Person cell · x | 183 | 135 | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 1 · Person cell · width | 271.9 | 410.9 | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 1 · identity group · x | 197 | 149 | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 1 · identity group · y | 673.9 | 412.9 | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 1 · identity group · width | 243.9 | 382.9 | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 1 · identity group · height | 41.1 | 38.9 | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 1 · initials · x | 197 | 149 | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 1 · initials · y | 678.4 | 416.3 | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 1 · initials · fill | rgb(27, 41, 55) | rgb(33, 38, 45) | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 1 · initials · ink | rgb(179, 207, 237) | rgb(205, 210, 218) | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 1 · initials · line height | 17.4px | 16px | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 1 · name · x | 241 | 193 | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 1 · name · y | 673.9 | 413.9 | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 1 · name · height | 20.3 | 18 | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 1 · name · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 1 · name · weight | 500 | 600 | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 1 · secondary line · x | 241 | 193 | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 1 · secondary line · y | 696.2 | 433.2 | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 1 · secondary line · height | 18.8 | 18.6 | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 1 · secondary line · line height | 18.85px | 18.5714px | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 1 · space above secondary line | 2px | 0px | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 1 · Stage cell · x | 454.9 | 545.9 | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 1 · Stage cell · width | 166.1 | 204.9 | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 1 · stage chip · x | 468.9 | 559.9 | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 1 · stage chip · y | 681.4 | 419.3 | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 1 · stage chip · line height | 17.4px | 16px | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 2 · row · y | 730 | 466.8 | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 2 · row · height | 70.1 | 67.9 | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 2 · Person cell · x | 183 | 135 | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 2 · Person cell · width | 271.9 | 410.9 | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 2 · identity group · x | 197 | 149 | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 2 · identity group · y | 744 | 480.8 | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 2 · identity group · width | 243.9 | 382.9 | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 2 · identity group · height | 41.1 | 38.9 | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 2 · initials · x | 197 | 149 | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 2 · initials · y | 748.6 | 484.2 | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 2 · initials · fill | rgb(54, 36, 26) | rgb(33, 38, 45) | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 2 · initials · ink | rgb(255, 198, 143) | rgb(205, 210, 218) | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 2 · initials · line height | 17.4px | 16px | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 2 · name · x | 241 | 193 | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 2 · name · y | 744 | 481.8 | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 2 · name · height | 20.3 | 18 | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 2 · name · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 2 · name · weight | 500 | 600 | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 2 · secondary line · x | 241 | 193 | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 2 · secondary line · y | 766.3 | 501.1 | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 2 · secondary line · height | 18.8 | 18.6 | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 2 · secondary line · line height | 18.85px | 18.5714px | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 2 · space above secondary line | 2px | 0px | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 2 · Stage cell · x | 454.9 | 545.9 | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 2 · Stage cell · width | 166.1 | 204.9 | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 2 · stage chip · x | 468.9 | 559.9 | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 2 · stage chip · y | 751.6 | 487.2 | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 2 · stage chip · line height | 17.4px | 16px | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 3 · row · y | 800.1 | 534.6 | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 3 · row · height | 70.1 | 67.9 | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 3 · Person cell · x | 183 | 135 | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 3 · Person cell · width | 271.9 | 410.9 | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 3 · identity group · x | 197 | 149 | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 3 · identity group · y | 814.1 | 548.6 | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 3 · identity group · width | 243.9 | 382.9 | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 3 · identity group · height | 41.1 | 38.9 | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 3 · initials · x | 197 | 149 | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 3 · initials · y | 818.7 | 552 | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 3 · initials · fill | rgb(17, 49, 32) | rgb(33, 38, 45) | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 3 · initials · ink | rgb(178, 247, 205) | rgb(205, 210, 218) | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 3 · initials · line height | 17.4px | 16px | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 3 · name · x | 241 | 193 | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 3 · name · y | 814.1 | 549.6 | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 3 · name · height | 20.3 | 18 | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 3 · name · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 3 · name · weight | 500 | 600 | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 3 · secondary line · x | 241 | 193 | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 3 · secondary line · y | 836.4 | 568.9 | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 3 · secondary line · height | 18.8 | 18.6 | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 3 · secondary line · line height | 18.85px | 18.5714px | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 3 · space above secondary line | 2px | 0px | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 3 · Stage cell · x | 454.9 | 545.9 | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 3 · Stage cell · width | 166.1 | 204.9 | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 3 · stage chip · x | 468.9 | 559.9 | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 3 · stage chip · y | 821.7 | 555 | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 3 · stage chip · line height | 17.4px | 16px | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 4 · row · y | 870.3 | 602.5 | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 4 · row · height | 70.1 | 67.9 | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 4 · Person cell · x | 183 | 135 | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 4 · Person cell · width | 271.9 | 410.9 | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 4 · identity group · x | 197 | 149 | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 4 · identity group · y | 884.3 | 616.5 | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 4 · identity group · width | 243.9 | 382.9 | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 4 · identity group · height | 41.1 | 38.9 | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 4 · initials · x | 197 | 149 | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 4 · initials · y | 888.8 | 619.9 | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 4 · initials · fill | rgb(54, 35, 32) | rgb(33, 38, 45) | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 4 · initials · ink | rgb(234, 198, 192) | rgb(205, 210, 218) | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 4 · initials · line height | 17.4px | 16px | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 4 · name · x | 241 | 193 | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 4 · name · y | 884.3 | 617.5 | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 4 · name · height | 20.3 | 18 | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 4 · name · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 4 · name · weight | 500 | 600 | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 4 · Stage cell · x | 454.9 | 545.9 | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 4 · Stage cell · width | 166.1 | 204.9 | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 4 · stage chip · x | 468.9 | 559.9 | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 4 · stage chip · y | 891.8 | 622.9 | shots/list-dark-pair.png | drift | T-1037 |
| list | Body 4 · stage chip · line height | 17.4px | 16px | shots/list-dark-pair.png | drift | T-1037 |
| list | Body rows entering viewport | 4 | 8 | shots/list-dark-pair.png | drift | T-1040 |
| list | Commitment body cell · x | No column | 750.8 | shots/list-dark-pair.png | drift | T-1040 |
| list | Commitment body cell · width | No column | 173 | shots/list-dark-pair.png | drift | T-1040 |
| list | Commitment body cell · ink | No column | rgb(138, 145, 158) | shots/list-dark-pair.png | drift | T-1040 |
| list | Adult or child body cell · x | No column | 923.8 | shots/list-dark-pair.png | drift | T-1040 |
| list | Adult or child body cell · width | No column | 173 | shots/list-dark-pair.png | drift | T-1040 |
| list | Adult or child body cell · ink | No column | rgb(138, 145, 158) | shots/list-dark-pair.png | drift | T-1040 |
| list | Source body cell · x | No column | 1096.7 | shots/list-dark-pair.png | drift | T-1040 |
| list | Source body cell · width | No column | 106 | shots/list-dark-pair.png | drift | T-1040 |
| list | Source body cell · ink | No column | rgb(238, 240, 244) | shots/list-dark-pair.png | drift | T-1040 |
| list | Added body cell · x | No column | 1202.8 | shots/list-dark-pair.png | drift | T-1040 |
| list | Added body cell · width | No column | 167.3 | shots/list-dark-pair.png | drift | T-1040 |
| list | Added body cell · ink | No column | rgb(238, 240, 244) | shots/list-dark-pair.png | drift | T-1040 |
| list | Body 1 · row · y | 659.9 | 398.9 | shots/list-light-pair.png | drift | T-1040 |
| list | Body 1 · row · height | 70.1 | 67.9 | shots/list-light-pair.png | drift | T-1040 |
| list | Body 1 · Person cell · x | 183 | 135 | shots/list-light-pair.png | drift | T-1040 |
| list | Body 1 · Person cell · width | 271.9 | 410.9 | shots/list-light-pair.png | drift | T-1040 |
| list | Body 1 · identity group · x | 197 | 149 | shots/list-light-pair.png | drift | T-1040 |
| list | Body 1 · identity group · y | 673.9 | 412.9 | shots/list-light-pair.png | drift | T-1040 |
| list | Body 1 · identity group · width | 243.9 | 382.9 | shots/list-light-pair.png | drift | T-1040 |
| list | Body 1 · identity group · height | 41.1 | 38.9 | shots/list-light-pair.png | drift | T-1040 |
| list | Body 1 · initials · x | 197 | 149 | shots/list-light-pair.png | drift | T-1037 |
| list | Body 1 · initials · y | 678.4 | 416.3 | shots/list-light-pair.png | drift | T-1037 |
| list | Body 1 · initials · fill | rgb(230, 239, 249) | rgb(237, 240, 244) | shots/list-light-pair.png | drift | T-1037 |
| list | Body 1 · initials · ink | rgb(42, 98, 150) | rgb(52, 56, 67) | shots/list-light-pair.png | drift | T-1037 |
| list | Body 1 · initials · line height | 17.4px | 16px | shots/list-light-pair.png | drift | T-1037 |
| list | Body 1 · name · x | 241 | 193 | shots/list-light-pair.png | drift | T-1037 |
| list | Body 1 · name · y | 673.9 | 413.9 | shots/list-light-pair.png | drift | T-1037 |
| list | Body 1 · name · height | 20.3 | 18 | shots/list-light-pair.png | drift | T-1037 |
| list | Body 1 · name · weight | 500 | 600 | shots/list-light-pair.png | drift | T-1037 |
| list | Body 1 · secondary line · x | 241 | 193 | shots/list-light-pair.png | drift | T-1037 |
| list | Body 1 · secondary line · y | 696.2 | 433.2 | shots/list-light-pair.png | drift | T-1037 |
| list | Body 1 · secondary line · height | 18.8 | 18.6 | shots/list-light-pair.png | drift | T-1037 |
| list | Body 1 · secondary line · line height | 18.85px | 18.5714px | shots/list-light-pair.png | drift | T-1037 |
| list | Body 1 · space above secondary line | 2px | 0px | shots/list-light-pair.png | drift | T-1040 |
| list | Body 1 · Stage cell · x | 454.9 | 545.9 | shots/list-light-pair.png | drift | T-1040 |
| list | Body 1 · Stage cell · width | 166.1 | 204.9 | shots/list-light-pair.png | drift | T-1040 |
| list | Body 1 · stage chip · x | 468.9 | 559.9 | shots/list-light-pair.png | drift | T-1037 |
| list | Body 1 · stage chip · y | 681.4 | 419.3 | shots/list-light-pair.png | drift | T-1037 |
| list | Body 1 · stage chip · line height | 17.4px | 16px | shots/list-light-pair.png | drift | T-1037 |
| list | Body 2 · row · y | 730 | 466.8 | shots/list-light-pair.png | drift | T-1040 |
| list | Body 2 · row · height | 70.1 | 67.9 | shots/list-light-pair.png | drift | T-1040 |
| list | Body 2 · Person cell · x | 183 | 135 | shots/list-light-pair.png | drift | T-1040 |
| list | Body 2 · Person cell · width | 271.9 | 410.9 | shots/list-light-pair.png | drift | T-1040 |
| list | Body 2 · identity group · x | 197 | 149 | shots/list-light-pair.png | drift | T-1040 |
| list | Body 2 · identity group · y | 744 | 480.8 | shots/list-light-pair.png | drift | T-1040 |
| list | Body 2 · identity group · width | 243.9 | 382.9 | shots/list-light-pair.png | drift | T-1040 |
| list | Body 2 · identity group · height | 41.1 | 38.9 | shots/list-light-pair.png | drift | T-1040 |
| list | Body 2 · initials · x | 197 | 149 | shots/list-light-pair.png | drift | T-1037 |
| list | Body 2 · initials · y | 748.6 | 484.2 | shots/list-light-pair.png | drift | T-1037 |
| list | Body 2 · initials · fill | rgb(255, 235, 214) | rgb(237, 240, 244) | shots/list-light-pair.png | drift | T-1037 |
| list | Body 2 · initials · ink | rgb(154, 74, 12) | rgb(52, 56, 67) | shots/list-light-pair.png | drift | T-1037 |
| list | Body 2 · initials · line height | 17.4px | 16px | shots/list-light-pair.png | drift | T-1037 |
| list | Body 2 · name · x | 241 | 193 | shots/list-light-pair.png | drift | T-1037 |
| list | Body 2 · name · y | 744 | 481.8 | shots/list-light-pair.png | drift | T-1037 |
| list | Body 2 · name · height | 20.3 | 18 | shots/list-light-pair.png | drift | T-1037 |
| list | Body 2 · name · weight | 500 | 600 | shots/list-light-pair.png | drift | T-1037 |
| list | Body 2 · secondary line · x | 241 | 193 | shots/list-light-pair.png | drift | T-1037 |
| list | Body 2 · secondary line · y | 766.3 | 501.1 | shots/list-light-pair.png | drift | T-1037 |
| list | Body 2 · secondary line · height | 18.8 | 18.6 | shots/list-light-pair.png | drift | T-1037 |
| list | Body 2 · secondary line · line height | 18.85px | 18.5714px | shots/list-light-pair.png | drift | T-1037 |
| list | Body 2 · space above secondary line | 2px | 0px | shots/list-light-pair.png | drift | T-1040 |
| list | Body 2 · Stage cell · x | 454.9 | 545.9 | shots/list-light-pair.png | drift | T-1040 |
| list | Body 2 · Stage cell · width | 166.1 | 204.9 | shots/list-light-pair.png | drift | T-1040 |
| list | Body 2 · stage chip · x | 468.9 | 559.9 | shots/list-light-pair.png | drift | T-1037 |
| list | Body 2 · stage chip · y | 751.6 | 487.2 | shots/list-light-pair.png | drift | T-1037 |
| list | Body 2 · stage chip · line height | 17.4px | 16px | shots/list-light-pair.png | drift | T-1037 |
| list | Body 3 · row · y | 800.1 | 534.6 | shots/list-light-pair.png | drift | T-1040 |
| list | Body 3 · row · height | 70.1 | 67.9 | shots/list-light-pair.png | drift | T-1040 |
| list | Body 3 · Person cell · x | 183 | 135 | shots/list-light-pair.png | drift | T-1040 |
| list | Body 3 · Person cell · width | 271.9 | 410.9 | shots/list-light-pair.png | drift | T-1040 |
| list | Body 3 · identity group · x | 197 | 149 | shots/list-light-pair.png | drift | T-1040 |
| list | Body 3 · identity group · y | 814.1 | 548.6 | shots/list-light-pair.png | drift | T-1040 |
| list | Body 3 · identity group · width | 243.9 | 382.9 | shots/list-light-pair.png | drift | T-1040 |
| list | Body 3 · identity group · height | 41.1 | 38.9 | shots/list-light-pair.png | drift | T-1040 |
| list | Body 3 · initials · x | 197 | 149 | shots/list-light-pair.png | drift | T-1037 |
| list | Body 3 · initials · y | 818.7 | 552 | shots/list-light-pair.png | drift | T-1037 |
| list | Body 3 · initials · fill | rgb(202, 251, 220) | rgb(237, 240, 244) | shots/list-light-pair.png | drift | T-1037 |
| list | Body 3 · initials · ink | rgb(11, 92, 56) | rgb(52, 56, 67) | shots/list-light-pair.png | drift | T-1037 |
| list | Body 3 · initials · line height | 17.4px | 16px | shots/list-light-pair.png | drift | T-1037 |
| list | Body 3 · name · x | 241 | 193 | shots/list-light-pair.png | drift | T-1037 |
| list | Body 3 · name · y | 814.1 | 549.6 | shots/list-light-pair.png | drift | T-1037 |
| list | Body 3 · name · height | 20.3 | 18 | shots/list-light-pair.png | drift | T-1037 |
| list | Body 3 · name · weight | 500 | 600 | shots/list-light-pair.png | drift | T-1037 |
| list | Body 3 · secondary line · x | 241 | 193 | shots/list-light-pair.png | drift | T-1037 |
| list | Body 3 · secondary line · y | 836.4 | 568.9 | shots/list-light-pair.png | drift | T-1037 |
| list | Body 3 · secondary line · height | 18.8 | 18.6 | shots/list-light-pair.png | drift | T-1037 |
| list | Body 3 · secondary line · line height | 18.85px | 18.5714px | shots/list-light-pair.png | drift | T-1037 |
| list | Body 3 · space above secondary line | 2px | 0px | shots/list-light-pair.png | drift | T-1040 |
| list | Body 3 · Stage cell · x | 454.9 | 545.9 | shots/list-light-pair.png | drift | T-1040 |
| list | Body 3 · Stage cell · width | 166.1 | 204.9 | shots/list-light-pair.png | drift | T-1040 |
| list | Body 3 · stage chip · x | 468.9 | 559.9 | shots/list-light-pair.png | drift | T-1037 |
| list | Body 3 · stage chip · y | 821.7 | 555 | shots/list-light-pair.png | drift | T-1037 |
| list | Body 3 · stage chip · line height | 17.4px | 16px | shots/list-light-pair.png | drift | T-1037 |
| list | Body 4 · row · y | 870.3 | 602.5 | shots/list-light-pair.png | drift | T-1040 |
| list | Body 4 · row · height | 70.1 | 67.9 | shots/list-light-pair.png | drift | T-1040 |
| list | Body 4 · Person cell · x | 183 | 135 | shots/list-light-pair.png | drift | T-1040 |
| list | Body 4 · Person cell · width | 271.9 | 410.9 | shots/list-light-pair.png | drift | T-1040 |
| list | Body 4 · identity group · x | 197 | 149 | shots/list-light-pair.png | drift | T-1040 |
| list | Body 4 · identity group · y | 884.3 | 616.5 | shots/list-light-pair.png | drift | T-1040 |
| list | Body 4 · identity group · width | 243.9 | 382.9 | shots/list-light-pair.png | drift | T-1040 |
| list | Body 4 · identity group · height | 41.1 | 38.9 | shots/list-light-pair.png | drift | T-1040 |
| list | Body 4 · initials · x | 197 | 149 | shots/list-light-pair.png | drift | T-1037 |
| list | Body 4 · initials · y | 888.8 | 619.9 | shots/list-light-pair.png | drift | T-1037 |
| list | Body 4 · initials · fill | rgb(249, 228, 225) | rgb(237, 240, 244) | shots/list-light-pair.png | drift | T-1037 |
| list | Body 4 · initials · ink | rgb(130, 93, 87) | rgb(52, 56, 67) | shots/list-light-pair.png | drift | T-1037 |
| list | Body 4 · initials · line height | 17.4px | 16px | shots/list-light-pair.png | drift | T-1037 |
| list | Body 4 · name · x | 241 | 193 | shots/list-light-pair.png | drift | T-1037 |
| list | Body 4 · name · y | 884.3 | 617.5 | shots/list-light-pair.png | drift | T-1037 |
| list | Body 4 · name · height | 20.3 | 18 | shots/list-light-pair.png | drift | T-1037 |
| list | Body 4 · name · weight | 500 | 600 | shots/list-light-pair.png | drift | T-1037 |
| list | Body 4 · Stage cell · x | 454.9 | 545.9 | shots/list-light-pair.png | drift | T-1040 |
| list | Body 4 · Stage cell · width | 166.1 | 204.9 | shots/list-light-pair.png | drift | T-1040 |
| list | Body 4 · stage chip · x | 468.9 | 559.9 | shots/list-light-pair.png | drift | T-1037 |
| list | Body 4 · stage chip · y | 891.8 | 622.9 | shots/list-light-pair.png | drift | T-1037 |
| list | Body 4 · stage chip · line height | 17.4px | 16px | shots/list-light-pair.png | drift | T-1037 |
| list | Body rows entering viewport | 4 | 8 | shots/list-light-pair.png | drift | T-1040 |
| list | Commitment body cell · x | No column | 750.8 | shots/list-light-pair.png | drift | T-1040 |
| list | Commitment body cell · width | No column | 173 | shots/list-light-pair.png | drift | T-1040 |
| list | Commitment body cell · ink | No column | rgb(102, 108, 120) | shots/list-light-pair.png | drift | T-1040 |
| list | Adult or child body cell · x | No column | 923.8 | shots/list-light-pair.png | drift | T-1040 |
| list | Adult or child body cell · width | No column | 173 | shots/list-light-pair.png | drift | T-1040 |
| list | Adult or child body cell · ink | No column | rgb(102, 108, 120) | shots/list-light-pair.png | drift | T-1040 |
| list | Source body cell · x | No column | 1096.7 | shots/list-light-pair.png | drift | T-1040 |
| list | Source body cell · width | No column | 106 | shots/list-light-pair.png | drift | T-1040 |
| list | Source body cell · ink | No column | rgb(24, 29, 25) | shots/list-light-pair.png | drift | T-1040 |
| list | Added body cell · x | No column | 1202.8 | shots/list-light-pair.png | drift | T-1040 |
| list | Added body cell · width | No column | 167.3 | shots/list-light-pair.png | drift | T-1040 |
| list | Added body cell · ink | No column | rgb(24, 29, 25) | shots/list-light-pair.png | drift | T-1040 |
| list | Messages position | Communication · third rail slot | Fourth Main link | shots/list-light-pair.png | drift | T-1038 |
| list | Rail order | Intelligence before Launch | Launch before Intelligence | shots/list-light-pair.png | drift | T-1038 |
| list | Summary card | Four statistics across 848.7px | Absent above filters | shots/list-light-pair.png | drift | T-1037 |
| list | All people | Large total at top left | Only pager shows total | shots/list-light-pair.png | wiring-only | T-1040 · `peopleReader.listPeople` total |
| list | Monthly additions | Green change chip | Missing | shots/list-light-pair.png | wiring-only | T-1040 · `plantPerson` `createdAt` in `listPeople` pages |
| list | Core group | Green headline count | Only in pipeline or filtered list | shots/list-light-pair.png | wiring-only | T-1040 · `listPeople` stages=core_group total |
| list | Core group benchmark | Change of 9 beside a target of 50 | No corresponding stage benchmark | shots/list-light-pair.png | not built yet | Deferred · No target for the core_group stage population |
| list | Following up | Stage total | Only in board | shots/list-light-pair.png | wiring-only | T-1040 · `getPipelineData` groups[].total |
| list | Overdue count | Red submetric | Only individual warnings | shots/list-light-pair.png | wiring-only | T-1040 · `pipelineCard.activeParentDuties` warning |
| list | No contact | 14-day count | No total | shots/list-light-pair.png | wiring-only | T-1040 · `plantFacts.contact` people[].`lastContactedAt` and `recentDays` |
| list | Stage strip | Seven proportional colored runs | Absent | shots/list-light-pair.png | wiring-only | T-1040 · `listPeopleRequest.stages` and `peoplePage.total` for each stage |
| list | Stage legend | Colored dots and totals | Absent | shots/list-light-pair.png | wiring-only | T-1040 · `listPeople` filtered totals |
| list | Ready to talk | Green recommendation with avatars and Plan interviews | No equivalent | shots/list-light-pair.png | not built yet | Deferred · No matching three-visit interview recommendation or batch planner in People |
| list | Directory surface | Second row under summary | First card below title | shots/list-light-pair.png | drift | T-1037 |
| list | Tag filter | Tag shown in filter strip | No chooser to apply one at rest | shots/list-light-pair.png | wiring-only | T-1040 · `personFields.listTags` and `listPeopleRequest.tags` |
| list | Additional filters | Single plus Filter | Individual controls | shots/list-light-pair.png | drift | T-1038 |
| list | Stage Any filter · y | 555 | 247.3 | shots/list-light-pair.png | drift | T-1038 |
| list | Stage filter icon · y | 567 | 259.3 | shots/list-light-pair.png | drift | T-1038 |
| list | Stage filter value · y | 564.9 | 257.2 | shots/list-light-pair.png | drift | T-1038 |
| list | Source Any filter · x | 758.9 | 601.4 | shots/list-light-pair.png | drift | T-1038 |
| list | Source Any filter · y | 555 | 247.3 | shots/list-light-pair.png | drift | T-1038 |
| list | Source filter value · x | 827.1 | 669.6 | shots/list-light-pair.png | drift | T-1038 |
| list | Source filter value · y | 564.9 | 257.2 | shots/list-light-pair.png | drift | T-1038 |
| list | Filter row · y | 553 | 245.3 | shots/list-light-pair.png | drift | T-1038 |
| list | Filter row · height | 44 | 98 | shots/list-light-pair.png | drift | T-1038 |
| list | Directory search icon · y | 566 | 258.3 | shots/list-light-pair.png | drift | T-1037 |
| list | View switch container · x | 1128.5 | 135 | shots/list-light-pair.png | drift | T-1038 |
| list | View switch container · y | 554 | 301.3 | shots/list-light-pair.png | drift | T-1038 |
| list | View switch container · width | 185.5 | 276.6 | shots/list-light-pair.png | drift | T-1038 |
| list | List glyph | Three outlined rows | Bulleted list | shots/list-light-pair.png | drift | T-1038 |
| list | Pipeline glyph | Four-square grid | Kanban board | shots/list-light-pair.png | drift | T-1038 |
| list | Cards glyph | No Cards option | Four-square grid | shots/list-light-pair.png | drift | T-1038 |
| list | More filters icon | 16 × 16 plus at [890, 567] | Absent | shots/list-light-pair.png | drift | T-1038 |
| list | Adult or child · Any placement | No dedicated chip | 149.2 × 40 at (720.5, 247.3) | shots/list-light-pair.png | drift | T-1038 |
| list | Commitment · Any placement | No dedicated chip | 148.7 × 40 at (881.7, 247.3) | shots/list-light-pair.png | drift | T-1038 |
| list | Retired · Hidden placement | No dedicated chip | 129.7 × 40 at (1042.3, 247.3) | shots/list-light-pair.png | drift | T-1038 |
| list | Stage Any filter · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/list-dark-pair.png | drift | T-1038 |
| list | Stage filter icon · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/list-dark-pair.png | drift | T-1038 |
| list | Source Any filter · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/list-dark-pair.png | drift | T-1038 |
| list | Age filter | No dedicated button | Adult or child visible | shots/list-light-pair.png | drift | T-1038 |
| list | Commitment filter | No dedicated button | Visible to manager | shots/list-light-pair.png | drift | T-1038 |
| list | View switch | Two choices | Cards between List and Pipeline | shots/list-light-pair.png | drift | T-1038 |
| list | Download | Icon on toolbar right | Export CSV in header for managers | shots/list-light-pair.png | drift | T-1038 |
| list | Selection | Checkbox column | No row selectors | shots/list-light-pair.png | not built yet | Deferred · No People bulk selection workflow |
| list | Secondary line options | Email for Maria, inviter for James, household for Ana | Contact detail or fallback | shots/list-light-pair.png | drift | T-1040 |
| list | Last contact column | Date or absent-contact status | Missing | shots/list-light-pair.png | wiring-only | T-1040 · `plantFacts.contact.people`[].`lastContactedAt` |
| list | Vision meetings column | Count plus green dots | Missing | shots/list-light-pair.png | wiring-only | T-1040 · meeting attendance records by person and meeting type |
| list | Ministry column | Team names | Missing | shots/list-light-pair.png | wiring-only | T-1040 · teams `personTeamCounts` and `teamNames` |
| list | Tags column | Colored chips | Missing | shots/list-light-pair.png | wiring-only | T-1040 · `personTagsResult.tags` |
| list | Row affordance | Right chevron | Name link only | shots/list-light-pair.png | drift | T-1040 |
| list | Source column | No dedicated column | Visible | shots/list-light-pair.png | drift | T-1040 |
| list | Added column | No dedicated column | Visible | shots/list-light-pair.png | drift | T-1040 |
| list | Retired filter | Behind extra filters | Dedicated button | shots/list-light-pair.png | drift | T-1038 |
| list | Adult or child column | Absent | Between Commitment and Source | shots/list-light-pair.png | drift | T-1040 |
| list | Additional column | No commitment column | Commitment between Stage and age | shots/list-light-pair.png | drift | T-1040 |
| list | Main · x | 344.8 | 296.5 | shots/list-light-pair.png | drift | T-1038 |
| list | Main · width | 490.3 | 586.8 | shots/list-light-pair.png | drift | T-1038 |
| list | Main · gap | 2px | normal | shots/list-light-pair.png | drift | T-1038 |
| list | Rail container · y | 325 | 344.5 | shots/list-light-pair.png | drift | T-1038 |
| list | Rail container · height | 222 | 170 | shots/list-light-pair.png | drift | T-1038 |
| list | Overview control · x | 352.8 | 304.5 | shots/list-light-pair.png | drift | T-1038 |
| list | Overview control · line height | 21.75px | 18px | shots/list-light-pair.png | drift | T-1038 |
| list | People control · x | 445.1 | 396.9 | shots/list-light-pair.png | drift | T-1038 |
| list | People control · line height | 21.75px | 18px | shots/list-light-pair.png | drift | T-1038 |
| list | Meetings control · x | 520.1 | 471.8 | shots/list-light-pair.png | drift | T-1038 |
| list | Meetings control · line height | 21.75px | 18px | shots/list-light-pair.png | drift | T-1038 |
| list | Tasks control · x | 611.5 | 659.7 | shots/list-light-pair.png | drift | T-1038 |
| list | Tasks control · line height | 21.75px | 18px | shots/list-light-pair.png | drift | T-1038 |
| list | Ministries control · x | 677.1 | 725.4 | shots/list-light-pair.png | drift | T-1038 |
| list | Ministries control · line height | 21.75px | 18px | shots/list-light-pair.png | drift | T-1038 |
| list | Wiki control · x | 771.8 | 820 | shots/list-light-pair.png | drift | T-1038 |
| list | Wiki control · line height | 21.75px | 18px | shots/list-light-pair.png | drift | T-1038 |
| list | Launch control · y | 387 | 354.5 | shots/list-light-pair.png | drift | T-1038 |
| list | Plant Intelligence control · y | 335 | 406.5 | shots/list-light-pair.png | drift | T-1038 |
| list | Documents control · y | 491 | 458.5 | shots/list-light-pair.png | drift | T-1038 |
| list | Notifications control · padding | 1px 6px | 0px | shots/list-light-pair.png | drift | T-1038 |
| list | Guide control · padding | 1px 6px | 0px | shots/list-light-pair.png | drift | T-1038 |
| list | Send feedback control · padding | 1px 6px | 0px | shots/list-light-pair.png | drift | T-1038 |
| list | Page title · weight | 500 | 400 | shots/list-light-pair.png | drift | T-1038 |
| list | Search surface · y | 553 | 245.3 | shots/list-light-pair.png | drift | T-1037 |
| list | Search input · y | 563.9 | 245.3 | shots/list-light-pair.png | drift | T-1037 |
| list | Search input · height | 22.3 | 44 | shots/list-light-pair.png | drift | T-1037 |
| list | Search input · padding | 1px 2px | 0px | shots/list-light-pair.png | drift | T-1037 |
| list | List · x | 1132.5 | 139 | shots/list-light-pair.png | drift | T-1037 |
| list | List · y | 558 | 305.3 | shots/list-light-pair.png | drift | T-1037 |
| list | Pipeline · x | 1208.1 | 305.7 | shots/list-light-pair.png | drift | T-1037 |
| list | Pipeline · y | 558 | 305.3 | shots/list-light-pair.png | drift | T-1037 |
| list | Person · x | 183 | 135 | shots/list-light-pair.png | drift | T-1037 |
| list | Person · y | 621 | 367.3 | shots/list-light-pair.png | drift | T-1037 |
| list | Person · width | 271.9 | 410.9 | shots/list-light-pair.png | drift | T-1037 |
| list | Person · height | 38.8 | 31.6 | shots/list-light-pair.png | drift | T-1037 |
| list | Person · line height | 18.85px | 18.5714px | shots/list-light-pair.png | drift | T-1037 |
| list | Stage · x | 454.9 | 545.9 | shots/list-light-pair.png | drift | T-1037 |
| list | Stage · y | 621 | 367.3 | shots/list-light-pair.png | drift | T-1037 |
| list | Stage · width | 166.1 | 204.9 | shots/list-light-pair.png | drift | T-1037 |
| list | Stage · height | 38.8 | 31.6 | shots/list-light-pair.png | drift | T-1037 |
| list | Stage · line height | 18.85px | 18.5714px | shots/list-light-pair.png | drift | T-1037 |
| list | Directory card · y | 526 | 218.3 | shots/list-light-pair.png | drift | T-1037 |
| list | Directory card · gap | normal | 24px | shots/list-light-pair.png | drift | T-1037 |
| list | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/list-dark-pair.png | drift | T-1038 |
| list | Launch control icon · y | 398 | 365.5 | shots/list-light-pair.png | drift | T-1038 |
| list | Plant Intelligence control icon · y | 346 | 417.5 | shots/list-light-pair.png | drift | T-1038 |
| list | Documents control icon · y | 502 | 469.5 | shots/list-light-pair.png | drift | T-1038 |
| list | Light mode control · padding | 1px 6px | 0px | shots/list-light-pair.png | drift | T-1038 |
| list | Dark mode control · padding | 1px 6px | 0px | shots/list-light-pair.png | drift | T-1038 |
| list | Search control · padding | 1px 6px | 0px | shots/list-light-pair.png | drift | T-1038 |
| list | Page title · width | 332.9 | 819.8 | shots/list-light-pair.png | drift | T-1038 |
| list | List icon · x | 1146.5 | 153 | shots/list-light-pair.png | drift | T-1037 |
| list | List icon · y | 567 | 314.3 | shots/list-light-pair.png | drift | T-1037 |
| list | Pipeline icon · x | 1222.1 | 319.7 | shots/list-light-pair.png | drift | T-1037 |
| list | Pipeline icon · y | 567 | 314.3 | shots/list-light-pair.png | drift | T-1037 |
| pipeline | Messages position | Communication · third rail slot | Fourth Main link | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Rail order | Intelligence before Launch | Launch before Intelligence | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Summary card | Four statistics across 848.7px | Absent above filters | shots/pipeline-light-pair.png | drift | T-1037 |
| pipeline | All people | Large total at top left | Only pager shows total | shots/pipeline-light-pair.png | wiring-only | T-1040 · `peopleReader.listPeople` total |
| pipeline | Monthly additions | Green change chip | Missing | shots/pipeline-light-pair.png | wiring-only | T-1040 · `plantPerson` `createdAt` in `listPeople` pages |
| pipeline | Core group | Green headline count | Only in pipeline or filtered list | shots/pipeline-light-pair.png | wiring-only | T-1040 · `listPeople` stages=core_group total |
| pipeline | Core group benchmark | Change of 9 beside a target of 50 | No corresponding stage benchmark | shots/pipeline-light-pair.png | not built yet | Deferred · No target for the core_group stage population |
| pipeline | Following up | Stage total | Only in board | shots/pipeline-light-pair.png | wiring-only | T-1040 · `getPipelineData` groups[].total |
| pipeline | Overdue count | Red submetric | Only individual warnings | shots/pipeline-light-pair.png | wiring-only | T-1040 · `pipelineCard.activeParentDuties` warning |
| pipeline | No contact | 14-day count | No total | shots/pipeline-light-pair.png | wiring-only | T-1040 · `plantFacts.contact` people[].`lastContactedAt` and `recentDays` |
| pipeline | Stage strip | Seven proportional colored runs | Absent | shots/pipeline-light-pair.png | wiring-only | T-1040 · `listPeopleRequest.stages` and `peoplePage.total` for each stage |
| pipeline | Stage legend | Colored dots and totals | Absent | shots/pipeline-light-pair.png | wiring-only | T-1040 · `listPeople` filtered totals |
| pipeline | Ready to talk | Green recommendation with avatars and Plan interviews | No equivalent | shots/pipeline-light-pair.png | not built yet | Deferred · No matching three-visit interview recommendation or batch planner in People |
| pipeline | Directory surface | Second row under summary | First card below title | shots/pipeline-light-pair.png | drift | T-1037 |
| pipeline | Tag filter | Tag shown in filter strip | No chooser to apply one at rest | shots/pipeline-light-pair.png | wiring-only | T-1040 · `personFields.listTags` and `listPeopleRequest.tags` |
| pipeline | Additional filters | Single plus Filter | Individual controls | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Stage Any filter · y | 555 | 247.3 | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Stage filter icon · y | 567 | 259.3 | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Stage filter value · y | 564.9 | 257.2 | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Source Any filter · x | 758.9 | 601.4 | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Source Any filter · y | 555 | 247.3 | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Source filter value · x | 827.1 | 669.6 | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Source filter value · y | 564.9 | 257.2 | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Filter row · y | 553 | 245.3 | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Directory search icon · y | 566 | 258.3 | shots/pipeline-light-pair.png | drift | T-1037 |
| pipeline | View switch container · x | 1128.5 | 1093.4 | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | View switch container · y | 554 | 246.3 | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | View switch container · width | 185.5 | 276.6 | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | List glyph | Three outlined rows | Bulleted list | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Pipeline glyph | Four-square grid | Kanban board | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Cards glyph | No Cards option | Four-square grid | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | More filters icon | 16 × 16 plus at [890, 567] | Absent | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Adult or child · Any placement | No dedicated chip | 149.2 × 40 at (720.5, 247.3) | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Commitment · Any placement | No dedicated chip | 148.7 × 40 at (881.7, 247.3) | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Stage Any filter · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/pipeline-dark-pair.png | drift | T-1038 |
| pipeline | Stage filter icon · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/pipeline-dark-pair.png | drift | T-1038 |
| pipeline | Source Any filter · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/pipeline-dark-pair.png | drift | T-1038 |
| pipeline | Age filter | No dedicated button | Adult or child visible | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Commitment filter | No dedicated button | Visible to manager | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | View switch | Two choices | Cards between List and Pipeline | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Download | Icon on toolbar right | Export CSV in header for managers | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Board | Seven lanes | Five lanes | shots/pipeline-light-pair.png | drift | T-1040 |
| pipeline | Launch team lane | Separate | Grouped into final lane | shots/pipeline-light-pair.png | drift | T-1040 |
| pipeline | Leader lane | Separate | Grouped into final lane | shots/pipeline-light-pair.png | drift | T-1040 |
| pipeline | Card metadata | Contact recency and colored hints | Added date and textual warnings | shots/pipeline-light-pair.png | drift | T-1040 |
| pipeline | Card movement | Compact card | Explicit ellipsis menu | shots/pipeline-light-pair.png | drift | T-1040 |
| pipeline | Lane surface | Stage-specific accents | Uniform gray wells | shots/pipeline-light-pair.png | drift | T-1037 |
| pipeline | Warnings help | Absent | How warnings work above board | shots/pipeline-light-pair.png | drift | T-1040 |
| pipeline | Main · x | 344.8 | 296.5 | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Main · width | 490.3 | 586.8 | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Main · gap | 2px | normal | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Rail container · y | 325 | 344.5 | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Rail container · height | 222 | 170 | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Overview control · x | 352.8 | 304.5 | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Overview control · line height | 21.75px | 18px | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | People control · x | 445.1 | 396.9 | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | People control · line height | 21.75px | 18px | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Meetings control · x | 520.1 | 471.8 | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Meetings control · line height | 21.75px | 18px | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Tasks control · x | 611.5 | 659.7 | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Tasks control · line height | 21.75px | 18px | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Ministries control · x | 677.1 | 725.4 | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Ministries control · line height | 21.75px | 18px | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Wiki control · x | 771.8 | 820 | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Wiki control · line height | 21.75px | 18px | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Launch control · y | 387 | 354.5 | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Plant Intelligence control · y | 335 | 406.5 | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Documents control · y | 491 | 458.5 | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Notifications control · padding | 1px 6px | 0px | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Guide control · padding | 1px 6px | 0px | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Send feedback control · padding | 1px 6px | 0px | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Page title · weight | 500 | 400 | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Search surface · y | 553 | 245.3 | shots/pipeline-light-pair.png | drift | T-1037 |
| pipeline | Search input · y | 563.9 | 245.3 | shots/pipeline-light-pair.png | drift | T-1037 |
| pipeline | Search input · height | 22.3 | 44 | shots/pipeline-light-pair.png | drift | T-1037 |
| pipeline | Search input · padding | 1px 2px | 0px | shots/pipeline-light-pair.png | drift | T-1037 |
| pipeline | List · x | 1132.5 | 1097.4 | shots/pipeline-light-pair.png | drift | T-1037 |
| pipeline | List · y | 558 | 250.3 | shots/pipeline-light-pair.png | drift | T-1037 |
| pipeline | Pipeline · x | 1208.1 | 1264.1 | shots/pipeline-light-pair.png | drift | T-1037 |
| pipeline | Pipeline · y | 558 | 250.3 | shots/pipeline-light-pair.png | drift | T-1037 |
| pipeline | Directory card · y | 526 | 218.3 | shots/pipeline-light-pair.png | drift | T-1037 |
| pipeline | Directory card · gap | normal | 24px | shots/pipeline-light-pair.png | drift | T-1037 |
| pipeline | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/pipeline-dark-pair.png | drift | T-1038 |
| pipeline | Launch control icon · y | 398 | 365.5 | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Plant Intelligence control icon · y | 346 | 417.5 | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Documents control icon · y | 502 | 469.5 | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Light mode control · padding | 1px 6px | 0px | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Dark mode control · padding | 1px 6px | 0px | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Search control · padding | 1px 6px | 0px | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Page title · width | 332.9 | 819.8 | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | List icon · x | 1146.5 | 1111.4 | shots/pipeline-light-pair.png | drift | T-1037 |
| pipeline | List icon · y | 567 | 259.3 | shots/pipeline-light-pair.png | drift | T-1037 |
| pipeline | Pipeline icon · x | 1222.1 | 1278.1 | shots/pipeline-light-pair.png | drift | T-1037 |
| pipeline | Pipeline icon · y | 567 | 259.3 | shots/pipeline-light-pair.png | drift | T-1037 |
| profile | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/profile-light-pair.png | not built yet | Deferred · No page search target for this view |
| profile | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/profile-light-pair.png | not built yet | Deferred · No page search target for this view |
| profile | Top action cluster · x | 968.7 | 1018.7 | shots/profile-light-pair.png | not built yet | Deferred · No page search target for this view |
| profile | Top action cluster · width | 227.5 | 177.5 | shots/profile-light-pair.png | not built yet | Deferred · No page search target for this view |
| profile | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/profile-dark-pair.png | not built yet | Deferred · No page search target for this view |
| profile | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/profile-dark-pair.png | not built yet | Deferred · No page search target for this view |
| profile | Top action cluster · x | 968.7 | 1018.7 | shots/profile-dark-pair.png | not built yet | Deferred · No page search target for this view |
| profile | Top action cluster · width | 227.5 | 177.5 | shots/profile-dark-pair.png | not built yet | Deferred · No page search target for this view |
| profile | Messages position | Communication · third rail slot | Fourth Main link | shots/profile-light-pair.png | drift | T-1038 |
| profile | Rail order | Intelligence before Launch | Launch before Intelligence | shots/profile-light-pair.png | drift | T-1038 |
| profile | Avatar | Colored ring | Neutral circle with photo affordance for managers | shots/profile-light-pair.png | drift | T-1037 |
| profile | Stage | Large chip beside name | Compact status | shots/profile-light-pair.png | drift | T-1037 |
| profile | Subtitle | Household, tag, first visit and inviter | Household where available and added date | shots/profile-light-pair.png | drift | T-1040 |
| profile | Email shortcut | Header envelope | No icon here | shots/profile-light-pair.png | wiring-only | T-1040 · `plantPerson` email when visible |
| profile | Phone shortcut | Header handset | No icon here | shots/profile-light-pair.png | wiring-only | T-1040 · `plantPerson` phone when visible |
| profile | Journey | Horizontal milestones with dates | Activity farther down | shots/profile-light-pair.png | wiring-only | T-1040 · person activity, stage changes, interview and commitment records |
| profile | Pace | On pace marker | Absent | shots/profile-light-pair.png | not built yet | Deferred · No per-person journey pace verdict |
| profile | Summary | Green Evry card | No inline card, launcher separate | shots/profile-light-pair.png | wiring-only | T-1040 · person activity and existing contextual Ask Evry |
| profile | Details | Below recommendation | First right panel | shots/profile-light-pair.png | drift | T-1040 |
| profile | Household | Avatar cluster in Details | Dedicated panel | shots/profile-light-pair.png | drift | T-1040 |
| profile | Background check | Clearance and date | Missing | shots/profile-light-pair.png | not built yet | Deferred · No church person clearance field |
| profile | Tags | Bottom of Details | Separate Add tag control when allowed | shots/profile-light-pair.png | drift | T-1040 |
| profile | Follow-up | Secondary header button | Below commitment | shots/profile-light-pair.png | drift | T-1040 |
| profile | Stage action | Specific next stage | Change stage opens picker | shots/profile-light-pair.png | drift | T-1040 |
| profile | Overflow | No extra header menu | More actions | shots/profile-light-pair.png | drift | T-1040 |
| profile | Profile switch | Single page | Profile and Communication tabs | shots/profile-light-pair.png | drift | T-1040 |
| profile | 4 C’s | Four scored bars beneath journey | First card, empty assessment prompt | shots/profile-light-pair.png | drift | T-1040 |
| profile | Interview | Recommendation and scored rows | Empty recording prompt beside 4 C’s | shots/profile-light-pair.png | drift | T-1040 |
| profile | Commitment | Journey milestone | Full-width record card | shots/profile-light-pair.png | drift | T-1040 |
| profile | Details edit | Pencil within lower card | Pencil near top | shots/profile-light-pair.png | drift | T-1040 |
| profile | Main · x | 344.8 | 321.5 | shots/profile-light-pair.png | drift | T-1038 |
| profile | Main · width | 490.3 | 586.8 | shots/profile-light-pair.png | drift | T-1038 |
| profile | Main · gap | 2px | normal | shots/profile-light-pair.png | drift | T-1038 |
| profile | Rail container · y | 325 | 344.5 | shots/profile-light-pair.png | drift | T-1038 |
| profile | Rail container · height | 222 | 170 | shots/profile-light-pair.png | drift | T-1038 |
| profile | Overview control · x | 352.8 | 329.5 | shots/profile-light-pair.png | drift | T-1038 |
| profile | Overview control · line height | 21.75px | 18px | shots/profile-light-pair.png | drift | T-1038 |
| profile | People control · x | 445.1 | 421.9 | shots/profile-light-pair.png | drift | T-1038 |
| profile | People control · line height | 21.75px | 18px | shots/profile-light-pair.png | drift | T-1038 |
| profile | Meetings control · x | 520.1 | 496.8 | shots/profile-light-pair.png | drift | T-1038 |
| profile | Meetings control · line height | 21.75px | 18px | shots/profile-light-pair.png | drift | T-1038 |
| profile | Tasks control · x | 611.5 | 684.7 | shots/profile-light-pair.png | drift | T-1038 |
| profile | Tasks control · line height | 21.75px | 18px | shots/profile-light-pair.png | drift | T-1038 |
| profile | Ministries control · x | 677.1 | 750.4 | shots/profile-light-pair.png | drift | T-1038 |
| profile | Ministries control · line height | 21.75px | 18px | shots/profile-light-pair.png | drift | T-1038 |
| profile | Wiki control · x | 771.8 | 845 | shots/profile-light-pair.png | drift | T-1038 |
| profile | Wiki control · line height | 21.75px | 18px | shots/profile-light-pair.png | drift | T-1038 |
| profile | Launch control · y | 387 | 354.5 | shots/profile-light-pair.png | drift | T-1038 |
| profile | Plant Intelligence control · y | 335 | 406.5 | shots/profile-light-pair.png | drift | T-1038 |
| profile | Documents control · y | 491 | 458.5 | shots/profile-light-pair.png | drift | T-1038 |
| profile | Notifications control · padding | 1px 6px | 0px | shots/profile-light-pair.png | drift | T-1038 |
| profile | Guide control · padding | 1px 6px | 0px | shots/profile-light-pair.png | drift | T-1038 |
| profile | Send feedback control · padding | 1px 6px | 0px | shots/profile-light-pair.png | drift | T-1038 |
| profile | Page title · y | 148.4 | 154.4 | shots/profile-light-pair.png | drift | T-1038 |
| profile | Page title · weight | 500 | 400 | shots/profile-light-pair.png | drift | T-1038 |
| profile | Breadcrumb chevron · y | 111.1 | 110.1 | shots/profile-light-pair.png | drift | T-1037 |
| profile | Breadcrumb chevron · width | 14 | 16 | shots/profile-light-pair.png | drift | T-1037 |
| profile | Breadcrumb chevron · height | 14 | 16 | shots/profile-light-pair.png | drift | T-1037 |
| profile | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/profile-dark-pair.png | drift | T-1038 |
| profile | Launch control icon · y | 398 | 365.5 | shots/profile-light-pair.png | drift | T-1038 |
| profile | Plant Intelligence control icon · y | 346 | 417.5 | shots/profile-light-pair.png | drift | T-1038 |
| profile | Documents control icon · y | 502 | 469.5 | shots/profile-light-pair.png | drift | T-1038 |
| profile | Light mode control · padding | 1px 6px | 0px | shots/profile-light-pair.png | drift | T-1038 |
| profile | Dark mode control · padding | 1px 6px | 0px | shots/profile-light-pair.png | drift | T-1038 |
| profile | Interview · y | 527.4 | 351 | shots/profile-light-pair.png | drift | T-1040 |
| profile | Interview · width | 202.9 | 73.3 | shots/profile-light-pair.png | drift | T-1040 |
| profile | Interview · height | 26.4 | 21.6 | shots/profile-light-pair.png | drift | T-1040 |
| profile | Interview · size | 22px | 18px | shots/profile-light-pair.png | drift | T-1040 |
| profile | Interview · line height | 26.4px | 21.6px | shots/profile-light-pair.png | drift | T-1040 |
| profile | Interview · tracking | -0.44px | -0.36px | shots/profile-light-pair.png | drift | T-1040 |
| profile | Record commitment · x | 984 | 135 | shots/profile-light-pair.png | drift | T-1037 |
| profile | Record commitment · y | 449.3 | 701.9 | shots/profile-light-pair.png | drift | T-1037 |
| profile | Record commitment · fill | rgb(24, 29, 25) | rgb(237, 240, 244) | shots/profile-light-pair.png | drift | T-1037 |
| profile | Record commitment · shadow | rgba(24, 29, 25, 0.6) 0px 8px 18px -10px | none | shots/profile-light-pair.png | drift | T-1037 |
| profile | Record commitment · ink | rgb(246, 240, 233) | rgb(24, 29, 25) | shots/profile-light-pair.png | drift | T-1037 |
| profile | Record commitment · line height | 18.85px | 18.5714px | shots/profile-light-pair.png | drift | T-1037 |
| profile | Record commitment icon · x | 1130.5 | 147 | shots/profile-light-pair.png | drift | T-1037 |
| profile | Record commitment icon · y | 458.3 | 710.9 | shots/profile-light-pair.png | drift | T-1037 |
| profile | Record commitment icon · ink | rgb(246, 240, 233) | rgb(24, 29, 25) | shots/profile-light-pair.png | drift | T-1037 |
| profile | Interview · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/profile-dark-pair.png | drift | T-1040 |
| profile | Record commitment · fill | rgb(24, 29, 25) | rgb(33, 38, 45) | shots/profile-dark-pair.png | drift | T-1037 |
| profile | Record commitment · ink | rgb(246, 240, 233) | rgb(238, 240, 244) | shots/profile-dark-pair.png | drift | T-1037 |
| profile | Record commitment icon · ink | rgb(246, 240, 233) | rgb(238, 240, 244) | shots/profile-dark-pair.png | drift | T-1037 |
| person-evry | Header Search | 44 × 44 at (976.7, 30) before bell | Absent behind overlay | shots/person-evry-light-pair.png | not built yet | Deferred · No page search target for this view behind overlay |
| person-evry | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/person-evry-light-pair.png | not built yet | Deferred · No page search target for this view behind overlay |
| person-evry | Top action cluster · x | 968.7 | 1018.7 | shots/person-evry-light-pair.png | not built yet | Deferred · No page search target for this view behind overlay |
| person-evry | Top action cluster · width | 227.5 | 177.5 | shots/person-evry-light-pair.png | not built yet | Deferred · No page search target for this view behind overlay |
| person-evry | Header Search | 44 × 44 at (976.7, 30) before bell | Absent behind overlay | shots/person-evry-dark-pair.png | not built yet | Deferred · No page search target for this view behind overlay |
| person-evry | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/person-evry-dark-pair.png | not built yet | Deferred · No page search target for this view behind overlay |
| person-evry | Top action cluster · x | 968.7 | 1018.7 | shots/person-evry-dark-pair.png | not built yet | Deferred · No page search target for this view behind overlay |
| person-evry | Top action cluster · width | 227.5 | 177.5 | shots/person-evry-dark-pair.png | not built yet | Deferred · No page search target for this view behind overlay |
| person-evry | Scrim | Gray over background | Background stays bright | shots/person-evry-light-pair.png | drift | T-1040 |
| person-evry | Header bot | Larger character | Smaller animated mark | shots/person-evry-light-pair.png | drift | T-1040 |
| person-evry | Context | Meeting and people pills at top | One page toggle by composer | shots/person-evry-light-pair.png | drift | T-1040 |
| person-evry | Transcript | Conversation and review card | Centered new chat illustration | shots/person-evry-light-pair.png | drift | T-1040 |
| person-evry | Prompts | Three suggestion pills | Two question buttons | shots/person-evry-light-pair.png | drift | T-1040 |
| person-evry | Composer | Square inset field | Full-width bordered focus area | shots/person-evry-light-pair.png | drift | T-1037 |
| person-evry | Keyboard hint | Small send icon | Explicit Enter guidance | shots/person-evry-light-pair.png | drift | T-1040 |
| person-evry | Header inset | 20px from top | 12px from top | shots/person-evry-light-pair.png | drift | T-1040 |
| person-evry | Person context label | Meeting and People scope | Using the person on this page | shots/person-evry-light-pair.png | drift | T-1040 |
| person-evry | Overlay · x | 845 | 853 | shots/person-evry-light-pair.png | drift | T-1040 |
| person-evry | Overlay · y | 20 | 12 | shots/person-evry-light-pair.png | drift | T-1040 |
| person-evry | Overlay · height | 860 | 876 | shots/person-evry-light-pair.png | drift | T-1040 |
| person-evry | Overlay · fill | rgb(250, 251, 252) | rgb(255, 255, 255) | shots/person-evry-light-pair.png | drift | T-1040 |
| person-evry | Overlay · shadow | rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px, rgba(255, 255, 255, 0.85) 0px 0px 0px 1px inset | rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px | shots/person-evry-light-pair.png | drift | T-1040 |
| person-evry | Overlay · fill | rgb(22, 26, 31) | rgb(28, 32, 38) | shots/person-evry-dark-pair.png | drift | T-1040 |
| person-evry | Overlay · shadow | rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px, rgba(255, 255, 255, 0.05) 0px 0px 0px 1px inset | rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px | shots/person-evry-dark-pair.png | drift | T-1040 |
| person-evry | Overlay · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/person-evry-dark-pair.png | drift | T-1040 |
| person-evry | Dismiss · x | 1353 | 1355 | shots/person-evry-light-pair.png | drift | T-1040 |
| person-evry | Dismiss · y | 43.5 | 32 | shots/person-evry-light-pair.png | drift | T-1040 |
| person-evry | Dismiss · padding | 1px 6px | 0px | shots/person-evry-light-pair.png | drift | T-1040 |
| person-evry | Dismiss icon · x | 1362 | 1364 | shots/person-evry-light-pair.png | drift | T-1040 |
| person-evry | Dismiss icon · y | 52.5 | 41 | shots/person-evry-light-pair.png | drift | T-1040 |
| meetings | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/meetings-light-pair.png | not built yet | Deferred · No page search target for this view |
| meetings | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/meetings-light-pair.png | not built yet | Deferred · No page search target for this view |
| meetings | Top action cluster · x | 968.7 | 1018.7 | shots/meetings-light-pair.png | not built yet | Deferred · No page search target for this view |
| meetings | Top action cluster · width | 227.5 | 177.5 | shots/meetings-light-pair.png | not built yet | Deferred · No page search target for this view |
| meetings | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/meetings-dark-pair.png | not built yet | Deferred · No page search target for this view |
| meetings | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/meetings-dark-pair.png | not built yet | Deferred · No page search target for this view |
| meetings | Top action cluster · x | 968.7 | 1018.7 | shots/meetings-dark-pair.png | not built yet | Deferred · No page search target for this view |
| meetings | Top action cluster · width | 227.5 | 177.5 | shots/meetings-dark-pair.png | not built yet | Deferred · No page search target for this view |
| meetings | Messages position | Communication · third rail slot | Fourth Main link | shots/meetings-light-pair.png | drift | T-1038 |
| meetings | Rail order | Intelligence before Launch | Launch before Intelligence | shots/meetings-light-pair.png | drift | T-1038 |
| meetings | Next meeting | Right third with avatar stack | Full-width first card | shots/meetings-light-pair.png | drift | T-1040 |
| meetings | Responses | Yes and pending by avatars | Progress line with yes fraction | shots/meetings-light-pair.png | drift | T-1040 |
| meetings | Metrics | Four blocks to left of next meeting | Full-width Vision meetings section below Next or omitted for Member | shots/meetings-light-pair.png | drift | T-1040 |
| meetings | Cadence | Average spacing under count | No equivalent under count | shots/meetings-light-pair.png | wiring-only | T-1040 · dates of held vision meetings |
| meetings | Attendance | Large average and trend delta | Table-style summary and trend area | shots/meetings-light-pair.png | drift | T-1040 |
| meetings | First visits | Last 28 days | All held summary | shots/meetings-light-pair.png | drift | T-1040 |
| meetings | Follow-up | 48 h percentage and change | No matching change chip | shots/meetings-light-pair.png | wiring-only | T-1040 · `plantFacts.followUps` `onTime` and measured |
| meetings | Date segments | Upcoming and Past | All and Held also present | shots/meetings-light-pair.png | drift | T-1038 |
| meetings | Type segments | Training | Orientation and Practice | shots/meetings-light-pair.png | drift | T-1038 |
| meetings | Status | No separate dropdown | Status filter | shots/meetings-light-pair.png | drift | T-1038 |
| meetings | Table density | Several rows above fold | Filters and start of table below expanded summary for managers | shots/meetings-light-pair.png | drift | T-1040 |
| meetings | Main · x | 344.8 | 321.5 | shots/meetings-light-pair.png | drift | T-1038 |
| meetings | Main · width | 490.3 | 586.8 | shots/meetings-light-pair.png | drift | T-1038 |
| meetings | Main · gap | 2px | normal | shots/meetings-light-pair.png | drift | T-1038 |
| meetings | Rail container · y | 325 | 344.5 | shots/meetings-light-pair.png | drift | T-1038 |
| meetings | Rail container · height | 222 | 170 | shots/meetings-light-pair.png | drift | T-1038 |
| meetings | Overview control · x | 352.8 | 329.5 | shots/meetings-light-pair.png | drift | T-1038 |
| meetings | Overview control · line height | 21.75px | 18px | shots/meetings-light-pair.png | drift | T-1038 |
| meetings | People control · x | 445.1 | 421.9 | shots/meetings-light-pair.png | drift | T-1038 |
| meetings | People control · line height | 21.75px | 18px | shots/meetings-light-pair.png | drift | T-1038 |
| meetings | Meetings control · x | 520.1 | 496.8 | shots/meetings-light-pair.png | drift | T-1038 |
| meetings | Meetings control · line height | 21.75px | 18px | shots/meetings-light-pair.png | drift | T-1038 |
| meetings | Tasks control · x | 611.5 | 684.7 | shots/meetings-light-pair.png | drift | T-1038 |
| meetings | Tasks control · line height | 21.75px | 18px | shots/meetings-light-pair.png | drift | T-1038 |
| meetings | Ministries control · x | 677.1 | 750.4 | shots/meetings-light-pair.png | drift | T-1038 |
| meetings | Ministries control · line height | 21.75px | 18px | shots/meetings-light-pair.png | drift | T-1038 |
| meetings | Wiki control · x | 771.8 | 845 | shots/meetings-light-pair.png | drift | T-1038 |
| meetings | Wiki control · line height | 21.75px | 18px | shots/meetings-light-pair.png | drift | T-1038 |
| meetings | Launch control · y | 387 | 354.5 | shots/meetings-light-pair.png | drift | T-1038 |
| meetings | Plant Intelligence control · y | 335 | 406.5 | shots/meetings-light-pair.png | drift | T-1038 |
| meetings | Documents control · y | 491 | 458.5 | shots/meetings-light-pair.png | drift | T-1038 |
| meetings | Notifications control · padding | 1px 6px | 0px | shots/meetings-light-pair.png | drift | T-1038 |
| meetings | Guide control · padding | 1px 6px | 0px | shots/meetings-light-pair.png | drift | T-1038 |
| meetings | Send feedback control · padding | 1px 6px | 0px | shots/meetings-light-pair.png | drift | T-1038 |
| meetings | Page title · weight | 500 | 400 | shots/meetings-light-pair.png | drift | T-1038 |
| meetings | Upcoming · x | 885.5 | 657.1 | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | Upcoming · y | 464.6 | 788.6 | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | Upcoming · width | 95.1 | 86.4 | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | Upcoming · height | 34 | 30 | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | Upcoming · ink | rgb(24, 29, 25) | rgb(77, 83, 97) | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | Upcoming · size | 14px | 13px | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | Upcoming · line height | 20.3px | 18.5714px | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | Upcoming · padding | 0px 14px | 0px 12px | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | Past · x | 982.7 | 745.5 | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | Past · y | 464.6 | 788.6 | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | Past · width | 56.3 | 50.3 | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | Past · height | 34 | 30 | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | Past · size | 14px | 13px | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | Past · line height | 20.3px | 18.5714px | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | Past · padding | 0px 14px | 0px 12px | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | Vision · x | 1150.5 | 953.2 | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | Vision · y | 464.6 | 788.6 | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | Vision · width | 68.3 | 61.5 | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | Vision · height | 34 | 30 | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | Vision · size | 14px | 13px | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | Vision · line height | 20.3px | 18.5714px | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | Vision · padding | 0px 14px | 0px 12px | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | Team · x | 1220.8 | 1112.6 | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | Team · y | 464.6 | 788.6 | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | Team · width | 63.4 | 56.8 | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | Team · height | 34 | 30 | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | Team · size | 14px | 13px | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | Team · line height | 20.3px | 18.5714px | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | Team · padding | 0px 14px | 0px 12px | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | All types · x | 1063 | 873.7 | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | All types · y | 464.6 | 788.6 | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | All types · width | 85.5 | 77.5 | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | All types · height | 34 | 30 | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | All types · size | 14px | 13px | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | All types · line height | 20.3px | 18.5714px | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | All types · padding | 0px 14px | 0px 12px | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | When · x | 456.8 | 404.2 | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | When · y | 522.6 | 844.6 | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | When · width | 219.1 | 247.3 | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | When · height | 31.8 | 31.6 | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | When · line height | 18.85px | 18.5714px | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | Where · x | 675.9 | 651.5 | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | Where · y | 522.6 | 844.6 | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | Where · width | 199 | 279.7 | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | Where · height | 31.8 | 31.6 | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | Where · line height | 18.85px | 18.5714px | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | First content surface · width | 848.7 | 1293 | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | First content surface · height | 195.2 | 138.2 | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | First content surface · gap | normal | 16px 32px | shots/meetings-light-pair.png | drift | T-1037 |
| meetings | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/meetings-dark-pair.png | drift | T-1038 |
| meetings | Upcoming · ink | rgb(238, 240, 244) | rgb(177, 183, 194) | shots/meetings-dark-pair.png | drift | T-1037 |
| meetings | Launch control icon · y | 398 | 365.5 | shots/meetings-light-pair.png | drift | T-1038 |
| meetings | Plant Intelligence control icon · y | 346 | 417.5 | shots/meetings-light-pair.png | drift | T-1038 |
| meetings | Documents control icon · y | 502 | 469.5 | shots/meetings-light-pair.png | drift | T-1038 |
| meetings | Light mode control · padding | 1px 6px | 0px | shots/meetings-light-pair.png | drift | T-1038 |
| meetings | Dark mode control · padding | 1px 6px | 0px | shots/meetings-light-pair.png | drift | T-1038 |
| meetings | Page title · width | 317.8 | 985.6 | shots/meetings-light-pair.png | drift | T-1038 |
| meetings | All meetings · y | 460.6 | 784.6 | shots/meetings-light-pair.png | drift | T-1040 |
| meetings | All meetings · width | 730.5 | 461.1 | shots/meetings-light-pair.png | drift | T-1040 |
| meetings | Meeting · y | 522.6 | 844.6 | shots/meetings-light-pair.png | drift | T-1040 |
| meetings | Meeting · width | 321.8 | 269.2 | shots/meetings-light-pair.png | drift | T-1040 |
| meetings | Meeting · height | 31.8 | 31.6 | shots/meetings-light-pair.png | drift | T-1040 |
| meetings | Meeting · line height | 18.85px | 18.5714px | shots/meetings-light-pair.png | drift | T-1040 |
| meetings | Status · x | 1114.3 | 1266.5 | shots/meetings-light-pair.png | drift | T-1040 |
| meetings | Status · y | 522.6 | 784.6 | shots/meetings-light-pair.png | drift | T-1040 |
| meetings | Status · width | 195.2 | 103.5 | shots/meetings-light-pair.png | drift | T-1040 |
| meetings | Status · height | 31.8 | 40 | shots/meetings-light-pair.png | drift | T-1040 |
| meetings | Status · ink | rgb(102, 108, 120) | rgb(24, 29, 25) | shots/meetings-light-pair.png | drift | T-1040 |
| meetings | Status · size | 13px | 14px | shots/meetings-light-pair.png | drift | T-1040 |
| meetings | Status · weight | 400 | 500 | shots/meetings-light-pair.png | drift | T-1040 |
| meetings | Status · line height | 18.85px | 20.3px | shots/meetings-light-pair.png | drift | T-1040 |
| meetings | Status · padding | 0px 14px 12px | 0px 14px | shots/meetings-light-pair.png | drift | T-1040 |
| meetings | Status · gap | normal | 8px | shots/meetings-light-pair.png | drift | T-1040 |
| meetings | All meetings · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/meetings-dark-pair.png | drift | T-1040 |
| meetings | Status · ink | rgb(138, 145, 158) | rgb(238, 240, 244) | shots/meetings-dark-pair.png | drift | T-1040 |
| upcoming | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/upcoming-light-pair.png | not built yet | Deferred · No page search target for this view |
| upcoming | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/upcoming-light-pair.png | not built yet | Deferred · No page search target for this view |
| upcoming | Top action cluster · x | 968.7 | 1018.7 | shots/upcoming-light-pair.png | not built yet | Deferred · No page search target for this view |
| upcoming | Top action cluster · width | 227.5 | 177.5 | shots/upcoming-light-pair.png | not built yet | Deferred · No page search target for this view |
| upcoming | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/upcoming-dark-pair.png | not built yet | Deferred · No page search target for this view |
| upcoming | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/upcoming-dark-pair.png | not built yet | Deferred · No page search target for this view |
| upcoming | Top action cluster · x | 968.7 | 1018.7 | shots/upcoming-dark-pair.png | not built yet | Deferred · No page search target for this view |
| upcoming | Top action cluster · width | 227.5 | 177.5 | shots/upcoming-dark-pair.png | not built yet | Deferred · No page search target for this view |
| upcoming | Messages position | Communication · third rail slot | Fourth Main link | shots/upcoming-light-pair.png | drift | T-1038 |
| upcoming | Rail order | Intelligence before Launch | Launch before Intelligence | shots/upcoming-light-pair.png | drift | T-1038 |
| upcoming | Next meeting | Right third with avatar stack | Full-width first card | shots/upcoming-light-pair.png | drift | T-1040 |
| upcoming | Responses | Yes and pending by avatars | Progress line with yes fraction | shots/upcoming-light-pair.png | drift | T-1040 |
| upcoming | Metrics | Four blocks to left of next meeting | Full-width Vision meetings section below Next or omitted for Member | shots/upcoming-light-pair.png | drift | T-1040 |
| upcoming | Cadence | Average spacing under count | No equivalent under count | shots/upcoming-light-pair.png | wiring-only | T-1040 · dates of held vision meetings |
| upcoming | Attendance | Large average and trend delta | Table-style summary and trend area | shots/upcoming-light-pair.png | drift | T-1040 |
| upcoming | First visits | Last 28 days | All held summary | shots/upcoming-light-pair.png | drift | T-1040 |
| upcoming | Follow-up | 48 h percentage and change | No matching change chip | shots/upcoming-light-pair.png | wiring-only | T-1040 · `plantFacts.followUps` `onTime` and measured |
| upcoming | Date segments | Upcoming and Past | All and Held also present | shots/upcoming-light-pair.png | drift | T-1038 |
| upcoming | Type segments | Training | Orientation and Practice | shots/upcoming-light-pair.png | drift | T-1038 |
| upcoming | Status | No separate dropdown | Status filter | shots/upcoming-light-pair.png | drift | T-1038 |
| upcoming | Table density | Several rows above fold | Filters and start of table below expanded summary for managers | shots/upcoming-light-pair.png | drift | T-1040 |
| upcoming | Main · x | 344.8 | 321.5 | shots/upcoming-light-pair.png | drift | T-1038 |
| upcoming | Main · width | 490.3 | 586.8 | shots/upcoming-light-pair.png | drift | T-1038 |
| upcoming | Main · gap | 2px | normal | shots/upcoming-light-pair.png | drift | T-1038 |
| upcoming | Rail container · y | 325 | 344.5 | shots/upcoming-light-pair.png | drift | T-1038 |
| upcoming | Rail container · height | 222 | 170 | shots/upcoming-light-pair.png | drift | T-1038 |
| upcoming | Overview control · x | 352.8 | 329.5 | shots/upcoming-light-pair.png | drift | T-1038 |
| upcoming | Overview control · line height | 21.75px | 18px | shots/upcoming-light-pair.png | drift | T-1038 |
| upcoming | People control · x | 445.1 | 421.9 | shots/upcoming-light-pair.png | drift | T-1038 |
| upcoming | People control · line height | 21.75px | 18px | shots/upcoming-light-pair.png | drift | T-1038 |
| upcoming | Meetings control · x | 520.1 | 496.8 | shots/upcoming-light-pair.png | drift | T-1038 |
| upcoming | Meetings control · line height | 21.75px | 18px | shots/upcoming-light-pair.png | drift | T-1038 |
| upcoming | Tasks control · x | 611.5 | 684.7 | shots/upcoming-light-pair.png | drift | T-1038 |
| upcoming | Tasks control · line height | 21.75px | 18px | shots/upcoming-light-pair.png | drift | T-1038 |
| upcoming | Ministries control · x | 677.1 | 750.4 | shots/upcoming-light-pair.png | drift | T-1038 |
| upcoming | Ministries control · line height | 21.75px | 18px | shots/upcoming-light-pair.png | drift | T-1038 |
| upcoming | Wiki control · x | 771.8 | 845 | shots/upcoming-light-pair.png | drift | T-1038 |
| upcoming | Wiki control · line height | 21.75px | 18px | shots/upcoming-light-pair.png | drift | T-1038 |
| upcoming | Launch control · y | 387 | 354.5 | shots/upcoming-light-pair.png | drift | T-1038 |
| upcoming | Plant Intelligence control · y | 335 | 406.5 | shots/upcoming-light-pair.png | drift | T-1038 |
| upcoming | Documents control · y | 491 | 458.5 | shots/upcoming-light-pair.png | drift | T-1038 |
| upcoming | Notifications control · padding | 1px 6px | 0px | shots/upcoming-light-pair.png | drift | T-1038 |
| upcoming | Guide control · padding | 1px 6px | 0px | shots/upcoming-light-pair.png | drift | T-1038 |
| upcoming | Send feedback control · padding | 1px 6px | 0px | shots/upcoming-light-pair.png | drift | T-1038 |
| upcoming | Page title · weight | 500 | 400 | shots/upcoming-light-pair.png | drift | T-1038 |
| upcoming | Upcoming · x | 885.5 | 657.1 | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | Upcoming · y | 464.6 | 788.6 | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | Upcoming · width | 95.1 | 86.4 | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | Upcoming · height | 34 | 30 | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | Upcoming · size | 14px | 13px | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | Upcoming · line height | 20.3px | 18.5714px | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | Upcoming · padding | 0px 14px | 0px 12px | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | Past · x | 982.7 | 745.5 | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | Past · y | 464.6 | 788.6 | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | Past · width | 56.3 | 50.3 | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | Past · height | 34 | 30 | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | Past · size | 14px | 13px | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | Past · line height | 20.3px | 18.5714px | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | Past · padding | 0px 14px | 0px 12px | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | Vision · x | 1150.5 | 953.2 | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | Vision · y | 464.6 | 788.6 | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | Vision · width | 68.3 | 61.5 | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | Vision · height | 34 | 30 | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | Vision · size | 14px | 13px | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | Vision · line height | 20.3px | 18.5714px | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | Vision · padding | 0px 14px | 0px 12px | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | Team · x | 1220.8 | 1112.6 | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | Team · y | 464.6 | 788.6 | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | Team · width | 63.4 | 56.8 | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | Team · height | 34 | 30 | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | Team · size | 14px | 13px | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | Team · line height | 20.3px | 18.5714px | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | Team · padding | 0px 14px | 0px 12px | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | All types · x | 1063 | 873.7 | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | All types · y | 464.6 | 788.6 | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | All types · width | 85.5 | 77.5 | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | All types · height | 34 | 30 | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | All types · size | 14px | 13px | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | All types · line height | 20.3px | 18.5714px | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | All types · padding | 0px 14px | 0px 12px | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | When · x | 456.8 | 404.2 | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | When · y | 522.6 | 844.6 | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | When · width | 219.1 | 247.3 | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | When · height | 31.8 | 31.6 | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | When · line height | 18.85px | 18.5714px | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | Where · x | 675.9 | 651.5 | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | Where · y | 522.6 | 844.6 | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | Where · width | 199 | 279.7 | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | Where · height | 31.8 | 31.6 | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | Where · line height | 18.85px | 18.5714px | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | First content surface · width | 848.7 | 1293 | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | First content surface · height | 195.2 | 138.2 | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | First content surface · gap | normal | 16px 32px | shots/upcoming-light-pair.png | drift | T-1037 |
| upcoming | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/upcoming-dark-pair.png | drift | T-1038 |
| upcoming | Launch control icon · y | 398 | 365.5 | shots/upcoming-light-pair.png | drift | T-1038 |
| upcoming | Plant Intelligence control icon · y | 346 | 417.5 | shots/upcoming-light-pair.png | drift | T-1038 |
| upcoming | Documents control icon · y | 502 | 469.5 | shots/upcoming-light-pair.png | drift | T-1038 |
| upcoming | Light mode control · padding | 1px 6px | 0px | shots/upcoming-light-pair.png | drift | T-1038 |
| upcoming | Dark mode control · padding | 1px 6px | 0px | shots/upcoming-light-pair.png | drift | T-1038 |
| upcoming | Page title · width | 317.8 | 985.6 | shots/upcoming-light-pair.png | drift | T-1038 |
| upcoming | All meetings · y | 460.6 | 784.6 | shots/upcoming-light-pair.png | drift | T-1040 |
| upcoming | All meetings · width | 730.5 | 461.1 | shots/upcoming-light-pair.png | drift | T-1040 |
| upcoming | Meeting · y | 522.6 | 844.6 | shots/upcoming-light-pair.png | drift | T-1040 |
| upcoming | Meeting · width | 321.8 | 269.2 | shots/upcoming-light-pair.png | drift | T-1040 |
| upcoming | Meeting · height | 31.8 | 31.6 | shots/upcoming-light-pair.png | drift | T-1040 |
| upcoming | Meeting · line height | 18.85px | 18.5714px | shots/upcoming-light-pair.png | drift | T-1040 |
| upcoming | Status · x | 1114.3 | 1266.5 | shots/upcoming-light-pair.png | drift | T-1040 |
| upcoming | Status · y | 522.6 | 784.6 | shots/upcoming-light-pair.png | drift | T-1040 |
| upcoming | Status · width | 195.2 | 103.5 | shots/upcoming-light-pair.png | drift | T-1040 |
| upcoming | Status · height | 31.8 | 40 | shots/upcoming-light-pair.png | drift | T-1040 |
| upcoming | Status · ink | rgb(102, 108, 120) | rgb(24, 29, 25) | shots/upcoming-light-pair.png | drift | T-1040 |
| upcoming | Status · size | 13px | 14px | shots/upcoming-light-pair.png | drift | T-1040 |
| upcoming | Status · weight | 400 | 500 | shots/upcoming-light-pair.png | drift | T-1040 |
| upcoming | Status · line height | 18.85px | 20.3px | shots/upcoming-light-pair.png | drift | T-1040 |
| upcoming | Status · padding | 0px 14px 12px | 0px 14px | shots/upcoming-light-pair.png | drift | T-1040 |
| upcoming | Status · gap | normal | 8px | shots/upcoming-light-pair.png | drift | T-1040 |
| upcoming | All meetings · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/upcoming-dark-pair.png | drift | T-1040 |
| upcoming | Status · ink | rgb(138, 145, 158) | rgb(238, 240, 244) | shots/upcoming-dark-pair.png | drift | T-1040 |
| vision | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/vision-light-pair.png | not built yet | Deferred · No page search target for this view |
| vision | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/vision-light-pair.png | not built yet | Deferred · No page search target for this view |
| vision | Top action cluster · x | 968.7 | 1018.7 | shots/vision-light-pair.png | not built yet | Deferred · No page search target for this view |
| vision | Top action cluster · width | 227.5 | 177.5 | shots/vision-light-pair.png | not built yet | Deferred · No page search target for this view |
| vision | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/vision-dark-pair.png | not built yet | Deferred · No page search target for this view |
| vision | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/vision-dark-pair.png | not built yet | Deferred · No page search target for this view |
| vision | Top action cluster · x | 968.7 | 1018.7 | shots/vision-dark-pair.png | not built yet | Deferred · No page search target for this view |
| vision | Top action cluster · width | 227.5 | 177.5 | shots/vision-dark-pair.png | not built yet | Deferred · No page search target for this view |
| vision | Messages position | Communication · third rail slot | Fourth Main link | shots/vision-light-pair.png | drift | T-1038 |
| vision | Rail order | Intelligence before Launch | Launch before Intelligence | shots/vision-light-pair.png | drift | T-1038 |
| vision | Next meeting | Right third with avatar stack | Full-width first card | shots/vision-light-pair.png | drift | T-1040 |
| vision | Responses | Yes and pending by avatars | Progress line with yes fraction | shots/vision-light-pair.png | drift | T-1040 |
| vision | Metrics | Four blocks to left of next meeting | Full-width Vision meetings section below Next or omitted for Member | shots/vision-light-pair.png | drift | T-1040 |
| vision | Cadence | Average spacing under count | No equivalent under count | shots/vision-light-pair.png | wiring-only | T-1040 · dates of held vision meetings |
| vision | Attendance | Large average and trend delta | Table-style summary and trend area | shots/vision-light-pair.png | drift | T-1040 |
| vision | First visits | Last 28 days | All held summary | shots/vision-light-pair.png | drift | T-1040 |
| vision | Follow-up | 48 h percentage and change | No matching change chip | shots/vision-light-pair.png | wiring-only | T-1040 · `plantFacts.followUps` `onTime` and measured |
| vision | Date segments | Upcoming and Past | All and Held also present | shots/vision-light-pair.png | drift | T-1038 |
| vision | Type segments | Training | Orientation and Practice | shots/vision-light-pair.png | drift | T-1038 |
| vision | Status | No separate dropdown | Status filter | shots/vision-light-pair.png | drift | T-1038 |
| vision | Table density | Several rows above fold | Filters and start of table below expanded summary for managers | shots/vision-light-pair.png | drift | T-1040 |
| vision | Main · x | 344.8 | 321.5 | shots/vision-light-pair.png | drift | T-1038 |
| vision | Main · width | 490.3 | 586.8 | shots/vision-light-pair.png | drift | T-1038 |
| vision | Main · gap | 2px | normal | shots/vision-light-pair.png | drift | T-1038 |
| vision | Rail container · y | 325 | 344.5 | shots/vision-light-pair.png | drift | T-1038 |
| vision | Rail container · height | 222 | 170 | shots/vision-light-pair.png | drift | T-1038 |
| vision | Overview control · x | 352.8 | 329.5 | shots/vision-light-pair.png | drift | T-1038 |
| vision | Overview control · line height | 21.75px | 18px | shots/vision-light-pair.png | drift | T-1038 |
| vision | People control · x | 445.1 | 421.9 | shots/vision-light-pair.png | drift | T-1038 |
| vision | People control · line height | 21.75px | 18px | shots/vision-light-pair.png | drift | T-1038 |
| vision | Meetings control · x | 520.1 | 496.8 | shots/vision-light-pair.png | drift | T-1038 |
| vision | Meetings control · line height | 21.75px | 18px | shots/vision-light-pair.png | drift | T-1038 |
| vision | Tasks control · x | 611.5 | 684.7 | shots/vision-light-pair.png | drift | T-1038 |
| vision | Tasks control · line height | 21.75px | 18px | shots/vision-light-pair.png | drift | T-1038 |
| vision | Ministries control · x | 677.1 | 750.4 | shots/vision-light-pair.png | drift | T-1038 |
| vision | Ministries control · line height | 21.75px | 18px | shots/vision-light-pair.png | drift | T-1038 |
| vision | Wiki control · x | 771.8 | 845 | shots/vision-light-pair.png | drift | T-1038 |
| vision | Wiki control · line height | 21.75px | 18px | shots/vision-light-pair.png | drift | T-1038 |
| vision | Launch control · y | 387 | 354.5 | shots/vision-light-pair.png | drift | T-1038 |
| vision | Plant Intelligence control · y | 335 | 406.5 | shots/vision-light-pair.png | drift | T-1038 |
| vision | Documents control · y | 491 | 458.5 | shots/vision-light-pair.png | drift | T-1038 |
| vision | Notifications control · padding | 1px 6px | 0px | shots/vision-light-pair.png | drift | T-1038 |
| vision | Guide control · padding | 1px 6px | 0px | shots/vision-light-pair.png | drift | T-1038 |
| vision | Send feedback control · padding | 1px 6px | 0px | shots/vision-light-pair.png | drift | T-1038 |
| vision | Page title · weight | 500 | 400 | shots/vision-light-pair.png | drift | T-1038 |
| vision | Upcoming · x | 885.5 | 657.1 | shots/vision-light-pair.png | drift | T-1037 |
| vision | Upcoming · y | 464.6 | 788.6 | shots/vision-light-pair.png | drift | T-1037 |
| vision | Upcoming · width | 95.1 | 86.4 | shots/vision-light-pair.png | drift | T-1037 |
| vision | Upcoming · height | 34 | 30 | shots/vision-light-pair.png | drift | T-1037 |
| vision | Upcoming · ink | rgb(24, 29, 25) | rgb(77, 83, 97) | shots/vision-light-pair.png | drift | T-1037 |
| vision | Upcoming · size | 14px | 13px | shots/vision-light-pair.png | drift | T-1037 |
| vision | Upcoming · line height | 20.3px | 18.5714px | shots/vision-light-pair.png | drift | T-1037 |
| vision | Upcoming · padding | 0px 14px | 0px 12px | shots/vision-light-pair.png | drift | T-1037 |
| vision | Past · x | 982.7 | 745.5 | shots/vision-light-pair.png | drift | T-1037 |
| vision | Past · y | 464.6 | 788.6 | shots/vision-light-pair.png | drift | T-1037 |
| vision | Past · width | 56.3 | 50.3 | shots/vision-light-pair.png | drift | T-1037 |
| vision | Past · height | 34 | 30 | shots/vision-light-pair.png | drift | T-1037 |
| vision | Past · size | 14px | 13px | shots/vision-light-pair.png | drift | T-1037 |
| vision | Past · line height | 20.3px | 18.5714px | shots/vision-light-pair.png | drift | T-1037 |
| vision | Past · padding | 0px 14px | 0px 12px | shots/vision-light-pair.png | drift | T-1037 |
| vision | Vision · x | 1150.5 | 953.2 | shots/vision-light-pair.png | drift | T-1037 |
| vision | Vision · y | 464.6 | 788.6 | shots/vision-light-pair.png | drift | T-1037 |
| vision | Vision · width | 68.3 | 61.5 | shots/vision-light-pair.png | drift | T-1037 |
| vision | Vision · height | 34 | 30 | shots/vision-light-pair.png | drift | T-1037 |
| vision | Vision · size | 14px | 13px | shots/vision-light-pair.png | drift | T-1037 |
| vision | Vision · line height | 20.3px | 18.5714px | shots/vision-light-pair.png | drift | T-1037 |
| vision | Vision · padding | 0px 14px | 0px 12px | shots/vision-light-pair.png | drift | T-1037 |
| vision | Team · x | 1220.8 | 1112.6 | shots/vision-light-pair.png | drift | T-1037 |
| vision | Team · y | 464.6 | 788.6 | shots/vision-light-pair.png | drift | T-1037 |
| vision | Team · width | 63.4 | 56.8 | shots/vision-light-pair.png | drift | T-1037 |
| vision | Team · height | 34 | 30 | shots/vision-light-pair.png | drift | T-1037 |
| vision | Team · size | 14px | 13px | shots/vision-light-pair.png | drift | T-1037 |
| vision | Team · line height | 20.3px | 18.5714px | shots/vision-light-pair.png | drift | T-1037 |
| vision | Team · padding | 0px 14px | 0px 12px | shots/vision-light-pair.png | drift | T-1037 |
| vision | All types · x | 1063 | 873.7 | shots/vision-light-pair.png | drift | T-1037 |
| vision | All types · y | 464.6 | 788.6 | shots/vision-light-pair.png | drift | T-1037 |
| vision | All types · width | 85.5 | 77.5 | shots/vision-light-pair.png | drift | T-1037 |
| vision | All types · height | 34 | 30 | shots/vision-light-pair.png | drift | T-1037 |
| vision | All types · size | 14px | 13px | shots/vision-light-pair.png | drift | T-1037 |
| vision | All types · line height | 20.3px | 18.5714px | shots/vision-light-pair.png | drift | T-1037 |
| vision | All types · padding | 0px 14px | 0px 12px | shots/vision-light-pair.png | drift | T-1037 |
| vision | When · x | 456.8 | 404.2 | shots/vision-light-pair.png | drift | T-1037 |
| vision | When · y | 522.6 | 844.6 | shots/vision-light-pair.png | drift | T-1037 |
| vision | When · width | 219.1 | 247.3 | shots/vision-light-pair.png | drift | T-1037 |
| vision | When · height | 31.8 | 31.6 | shots/vision-light-pair.png | drift | T-1037 |
| vision | When · line height | 18.85px | 18.5714px | shots/vision-light-pair.png | drift | T-1037 |
| vision | Where · x | 675.9 | 651.5 | shots/vision-light-pair.png | drift | T-1037 |
| vision | Where · y | 522.6 | 844.6 | shots/vision-light-pair.png | drift | T-1037 |
| vision | Where · width | 199 | 279.7 | shots/vision-light-pair.png | drift | T-1037 |
| vision | Where · height | 31.8 | 31.6 | shots/vision-light-pair.png | drift | T-1037 |
| vision | Where · line height | 18.85px | 18.5714px | shots/vision-light-pair.png | drift | T-1037 |
| vision | First content surface · width | 848.7 | 1293 | shots/vision-light-pair.png | drift | T-1037 |
| vision | First content surface · height | 195.2 | 138.2 | shots/vision-light-pair.png | drift | T-1037 |
| vision | First content surface · gap | normal | 16px 32px | shots/vision-light-pair.png | drift | T-1037 |
| vision | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/vision-dark-pair.png | drift | T-1038 |
| vision | Upcoming · ink | rgb(238, 240, 244) | rgb(177, 183, 194) | shots/vision-dark-pair.png | drift | T-1037 |
| vision | Launch control icon · y | 398 | 365.5 | shots/vision-light-pair.png | drift | T-1038 |
| vision | Plant Intelligence control icon · y | 346 | 417.5 | shots/vision-light-pair.png | drift | T-1038 |
| vision | Documents control icon · y | 502 | 469.5 | shots/vision-light-pair.png | drift | T-1038 |
| vision | Light mode control · padding | 1px 6px | 0px | shots/vision-light-pair.png | drift | T-1038 |
| vision | Dark mode control · padding | 1px 6px | 0px | shots/vision-light-pair.png | drift | T-1038 |
| vision | Page title · width | 317.8 | 985.6 | shots/vision-light-pair.png | drift | T-1038 |
| vision | All meetings · y | 460.6 | 784.6 | shots/vision-light-pair.png | drift | T-1040 |
| vision | All meetings · width | 730.5 | 461.1 | shots/vision-light-pair.png | drift | T-1040 |
| vision | Meeting · y | 522.6 | 844.6 | shots/vision-light-pair.png | drift | T-1040 |
| vision | Meeting · width | 321.8 | 269.2 | shots/vision-light-pair.png | drift | T-1040 |
| vision | Meeting · height | 31.8 | 31.6 | shots/vision-light-pair.png | drift | T-1040 |
| vision | Meeting · line height | 18.85px | 18.5714px | shots/vision-light-pair.png | drift | T-1040 |
| vision | Status · x | 1114.3 | 1266.5 | shots/vision-light-pair.png | drift | T-1040 |
| vision | Status · y | 522.6 | 784.6 | shots/vision-light-pair.png | drift | T-1040 |
| vision | Status · width | 195.2 | 103.5 | shots/vision-light-pair.png | drift | T-1040 |
| vision | Status · height | 31.8 | 40 | shots/vision-light-pair.png | drift | T-1040 |
| vision | Status · ink | rgb(102, 108, 120) | rgb(24, 29, 25) | shots/vision-light-pair.png | drift | T-1040 |
| vision | Status · size | 13px | 14px | shots/vision-light-pair.png | drift | T-1040 |
| vision | Status · weight | 400 | 500 | shots/vision-light-pair.png | drift | T-1040 |
| vision | Status · line height | 18.85px | 20.3px | shots/vision-light-pair.png | drift | T-1040 |
| vision | Status · padding | 0px 14px 12px | 0px 14px | shots/vision-light-pair.png | drift | T-1040 |
| vision | Status · gap | normal | 8px | shots/vision-light-pair.png | drift | T-1040 |
| vision | All meetings · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/vision-dark-pair.png | drift | T-1040 |
| vision | Status · ink | rgb(138, 145, 158) | rgb(238, 240, 244) | shots/vision-dark-pair.png | drift | T-1040 |
| meeting | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/meeting-light-pair.png | not built yet | Deferred · No page search target for this view |
| meeting | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/meeting-light-pair.png | not built yet | Deferred · No page search target for this view |
| meeting | Top action cluster · x | 968.7 | 1018.7 | shots/meeting-light-pair.png | not built yet | Deferred · No page search target for this view |
| meeting | Top action cluster · width | 227.5 | 177.5 | shots/meeting-light-pair.png | not built yet | Deferred · No page search target for this view |
| meeting | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/meeting-dark-pair.png | not built yet | Deferred · No page search target for this view |
| meeting | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/meeting-dark-pair.png | not built yet | Deferred · No page search target for this view |
| meeting | Top action cluster · x | 968.7 | 1018.7 | shots/meeting-dark-pair.png | not built yet | Deferred · No page search target for this view |
| meeting | Top action cluster · width | 227.5 | 177.5 | shots/meeting-dark-pair.png | not built yet | Deferred · No page search target for this view |
| meeting | Messages position | Communication · third rail slot | Fourth Main link | shots/meeting-light-pair.png | drift | T-1038 |
| meeting | Rail order | Intelligence before Launch | Launch before Intelligence | shots/meeting-light-pair.png | drift | T-1038 |
| meeting | Heading actions | Primary Start check-in | Send invites emphasized for manager | shots/meeting-light-pair.png | drift | T-1040 |
| meeting | Guest/results switch | No tabs | Guests and Results | shots/meeting-light-pair.png | drift | T-1040 |
| meeting | RSVP surface | Left third | Wide primary card | shots/meeting-light-pair.png | drift | T-1040 |
| meeting | RSVP track | Thick segmented bar | Thin full-width bar | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | First-timer inset | Count and follow-up reminder | Absent | shots/meeting-light-pair.png | wiring-only | T-1040 · meeting guest attendance and first-visit outcomes |
| meeting | Prior meeting | Blue follow-up panel | No opening panel | shots/meeting-light-pair.png | wiring-only | T-1040 · follow-up obligations and due dates by meeting |
| meeting | Agenda | Below RSVP at left | Right column | shots/meeting-light-pair.png | drift | T-1040 |
| meeting | Guest list | Lower right | Below RSVP at left | shots/meeting-light-pair.png | drift | T-1040 |
| meeting | Guest attendance | Visit count | Attendance state | shots/meeting-light-pair.png | drift | T-1040 |
| meeting | Email | No dedicated field | Open status column | shots/meeting-light-pair.png | drift | T-1040 |
| meeting | Notes | No top grid slot | Right column beneath agenda | shots/meeting-light-pair.png | drift | T-1040 |
| meeting | RSVP categories | First-timers filter | No in fourth position | shots/meeting-light-pair.png | drift | T-1040 |
| meeting | Management | Two header actions | Status, edit and ellipsis added | shots/meeting-light-pair.png | drift | T-1040 |
| meeting | Main · x | 344.8 | 321.5 | shots/meeting-light-pair.png | drift | T-1038 |
| meeting | Main · width | 490.3 | 586.8 | shots/meeting-light-pair.png | drift | T-1038 |
| meeting | Main · gap | 2px | normal | shots/meeting-light-pair.png | drift | T-1038 |
| meeting | Rail container · y | 325 | 344.5 | shots/meeting-light-pair.png | drift | T-1038 |
| meeting | Rail container · height | 222 | 170 | shots/meeting-light-pair.png | drift | T-1038 |
| meeting | Overview control · x | 352.8 | 329.5 | shots/meeting-light-pair.png | drift | T-1038 |
| meeting | Overview control · line height | 21.75px | 18px | shots/meeting-light-pair.png | drift | T-1038 |
| meeting | People control · x | 445.1 | 421.9 | shots/meeting-light-pair.png | drift | T-1038 |
| meeting | People control · line height | 21.75px | 18px | shots/meeting-light-pair.png | drift | T-1038 |
| meeting | Meetings control · x | 520.1 | 496.8 | shots/meeting-light-pair.png | drift | T-1038 |
| meeting | Meetings control · line height | 21.75px | 18px | shots/meeting-light-pair.png | drift | T-1038 |
| meeting | Tasks control · x | 611.5 | 684.7 | shots/meeting-light-pair.png | drift | T-1038 |
| meeting | Tasks control · line height | 21.75px | 18px | shots/meeting-light-pair.png | drift | T-1038 |
| meeting | Ministries control · x | 677.1 | 750.4 | shots/meeting-light-pair.png | drift | T-1038 |
| meeting | Ministries control · line height | 21.75px | 18px | shots/meeting-light-pair.png | drift | T-1038 |
| meeting | Wiki control · x | 771.8 | 845 | shots/meeting-light-pair.png | drift | T-1038 |
| meeting | Wiki control · line height | 21.75px | 18px | shots/meeting-light-pair.png | drift | T-1038 |
| meeting | Launch control · y | 387 | 354.5 | shots/meeting-light-pair.png | drift | T-1038 |
| meeting | Plant Intelligence control · y | 335 | 406.5 | shots/meeting-light-pair.png | drift | T-1038 |
| meeting | Documents control · y | 491 | 458.5 | shots/meeting-light-pair.png | drift | T-1038 |
| meeting | Notifications control · padding | 1px 6px | 0px | shots/meeting-light-pair.png | drift | T-1038 |
| meeting | Guide control · padding | 1px 6px | 0px | shots/meeting-light-pair.png | drift | T-1038 |
| meeting | Send feedback control · padding | 1px 6px | 0px | shots/meeting-light-pair.png | drift | T-1038 |
| meeting | Page title · height | 54.6 | 42 | shots/meeting-light-pair.png | drift | T-1038 |
| meeting | Page title · size | 52px | 40px | shots/meeting-light-pair.png | drift | T-1038 |
| meeting | Page title · weight | 500 | 400 | shots/meeting-light-pair.png | drift | T-1038 |
| meeting | Page title · line height | 54.6px | 42px | shots/meeting-light-pair.png | drift | T-1038 |
| meeting | Page title · tracking | -1.04px | -0.8px | shots/meeting-light-pair.png | drift | T-1038 |
| meeting | Breadcrumb chevron · y | 111.1 | 110.1 | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | Breadcrumb chevron · width | 14 | 16 | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | Breadcrumb chevron · height | 14 | 16 | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | Send invites · x | 1076.3 | 792.8 | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | Send invites · y | 178.6 | 166 | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | Send invites · width | 148.1 | 122.1 | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | Send invites · fill | rgb(237, 240, 244) | rgb(24, 29, 25) | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | Send invites · shadow | none | rgba(24, 29, 25, 0.08) 0px 1px 1px 0px, rgba(24, 29, 25, 0.45) 0px 6px 14px -6px | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | Send invites · ink | rgb(24, 29, 25) | rgb(255, 255, 255) | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | Start check-in · x | 1234.4 | 924.9 | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | Start check-in · y | 178.6 | 166 | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | Start check-in · width | 164.6 | 138.6 | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | Start check-in · fill | rgb(24, 29, 25) | rgb(237, 240, 244) | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | Start check-in · shadow | rgba(24, 29, 25, 0.08) 0px 1px 1px 0px, rgba(24, 29, 25, 0.45) 0px 6px 14px -6px | none | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | Start check-in · ink | rgb(255, 255, 255) | rgb(24, 29, 25) | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | Guest · x | 644.6 | 135 | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | Guest · y | 688.3 | 630.3 | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | Guest · width | 236.8 | 206.6 | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | Guest · height | 31.8 | 31.6 | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | Guest · line height | 18.85px | 18.5714px | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | Invited by · x | 881.4 | 341.6 | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | Invited by · y | 688.3 | 630.3 | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | Invited by · width | 158.7 | 145.3 | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | Invited by · height | 31.8 | 31.6 | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | Invited by · line height | 18.85px | 18.5714px | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | RSVP · x | 1129.1 | 486.9 | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | RSVP · y | 688.3 | 630.3 | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | RSVP · width | 150.7 | 131.4 | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | RSVP · height | 31.8 | 31.6 | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | RSVP · line height | 18.85px | 18.5714px | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | First content surface · y | 248.6 | 298 | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | First content surface · width | 404.2 | 953 | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | First content surface · height | 330.7 | 227.3 | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/meeting-dark-pair.png | drift | T-1038 |
| meeting | Send invites · fill | rgb(33, 38, 45) | rgb(238, 240, 244) | shots/meeting-dark-pair.png | drift | T-1037 |
| meeting | Send invites · shadow | none | rgba(0, 0, 0, 0.4) 0px 1px 1px 0px, rgba(0, 0, 0, 0.6) 0px 6px 14px -6px | shots/meeting-dark-pair.png | drift | T-1037 |
| meeting | Send invites · ink | rgb(238, 240, 244) | rgb(17, 19, 24) | shots/meeting-dark-pair.png | drift | T-1037 |
| meeting | Start check-in · fill | rgb(238, 240, 244) | rgb(33, 38, 45) | shots/meeting-dark-pair.png | drift | T-1037 |
| meeting | Start check-in · shadow | rgba(0, 0, 0, 0.4) 0px 1px 1px 0px, rgba(0, 0, 0, 0.6) 0px 6px 14px -6px | none | shots/meeting-dark-pair.png | drift | T-1037 |
| meeting | Start check-in · ink | rgb(17, 19, 24) | rgb(238, 240, 244) | shots/meeting-dark-pair.png | drift | T-1037 |
| meeting | Launch control icon · y | 398 | 365.5 | shots/meeting-light-pair.png | drift | T-1038 |
| meeting | Plant Intelligence control icon · y | 346 | 417.5 | shots/meeting-light-pair.png | drift | T-1038 |
| meeting | Documents control icon · y | 502 | 469.5 | shots/meeting-light-pair.png | drift | T-1038 |
| meeting | Light mode control · padding | 1px 6px | 0px | shots/meeting-light-pair.png | drift | T-1038 |
| meeting | Dark mode control · padding | 1px 6px | 0px | shots/meeting-light-pair.png | drift | T-1038 |
| meeting | Page title · width | 408.8 | 662.8 | shots/meeting-light-pair.png | drift | T-1038 |
| meeting | RSVPs · y | 275.6 | 325 | shots/meeting-light-pair.png | drift | T-1040 |
| meeting | RSVPs · width | 346.2 | 895 | shots/meeting-light-pair.png | drift | T-1040 |
| meeting | Agenda · x | 135 | 1108 | shots/meeting-light-pair.png | drift | T-1040 |
| meeting | Agenda · y | 626.3 | 325 | shots/meeting-light-pair.png | drift | T-1040 |
| meeting | Agenda · width | 381.6 | 212 | shots/meeting-light-pair.png | drift | T-1040 |
| meeting | Guest list · x | 644.6 | 135 | shots/meeting-light-pair.png | drift | T-1040 |
| meeting | Guest list · y | 626.3 | 572.3 | shots/meeting-light-pair.png | drift | T-1040 |
| meeting | Guest list · width | 337.2 | 563.4 | shots/meeting-light-pair.png | drift | T-1040 |
| meeting | All · x | 1001.8 | 718.4 | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | All · y | 630.3 | 576.3 | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | All · width | 65.2 | 65.1 | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | All · height | 34 | 30 | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | All · size | 14px | 13px | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | All · line height | 20.3px | 18.5714px | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | All · padding | 0px 14px | 0px 12px | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | Yes · x | 1069.1 | 785.5 | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | Yes · y | 630.3 | 576.3 | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | Yes · width | 70.9 | 70.6 | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | Yes · height | 34 | 30 | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | Yes · size | 14px | 13px | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | Yes · line height | 20.3px | 18.5714px | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | Yes · padding | 0px 14px | 0px 12px | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | Pending · x | 1142 | 858.1 | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | Pending · y | 630.3 | 576.3 | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | Pending · width | 102 | 99.2 | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | Pending · height | 34 | 30 | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | Pending · size | 14px | 13px | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | Pending · line height | 20.3px | 18.5714px | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | Pending · padding | 0px 14px | 0px 12px | shots/meeting-light-pair.png | drift | T-1037 |
| meeting | RSVPs · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/meeting-dark-pair.png | drift | T-1040 |
| meeting | Agenda · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/meeting-dark-pair.png | drift | T-1040 |
| meeting | Guest list · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/meeting-dark-pair.png | drift | T-1040 |
| personal | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/personal-light-pair.png | not built yet | Deferred · No page search target for this view |
| personal | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/personal-light-pair.png | not built yet | Deferred · No page search target for this view |
| personal | Top action cluster · x | 968.7 | 1010.3 | shots/personal-light-pair.png | not built yet | Deferred · No page search target for this view |
| personal | Top action cluster · width | 227.5 | 185.9 | shots/personal-light-pair.png | not built yet | Deferred · No page search target for this view |
| personal | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/personal-dark-pair.png | not built yet | Deferred · No page search target for this view |
| personal | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/personal-dark-pair.png | not built yet | Deferred · No page search target for this view |
| personal | Top action cluster · x | 968.7 | 1010.3 | shots/personal-dark-pair.png | not built yet | Deferred · No page search target for this view |
| personal | Top action cluster · width | 227.5 | 185.9 | shots/personal-dark-pair.png | not built yet | Deferred · No page search target for this view |
| personal | Messages position | Communication · third rail slot | Fourth Main link | shots/personal-light-pair.png | drift | T-1038 |
| personal | Rail order | Intelligence before Launch | Launch before Intelligence | shots/personal-light-pair.png | drift | T-1038 |
| personal | Badge | Only you inline | Smaller privacy indicator | shots/personal-light-pair.png | drift | T-1037 |
| personal | History | Immediately under privacy | Additional alert-state panel | shots/personal-light-pair.png | drift | T-1040 |
| personal | History matrix | Colored runs beside dates | Narrower, lower matrix | shots/personal-light-pair.png | drift | T-1040 |
| personal | Correction | Pencil at row end | Named correction controls | shots/personal-light-pair.png | drift | T-1040 |
| personal | Footer | Save inside shorter form | Lower action after note | shots/personal-light-pair.png | drift | T-1040 |
| personal | History paging | Single twelve-week group | Older weeks and Newer weeks buttons | shots/personal-light-pair.png | drift | T-1040 |
| personal | Main · x | 344.8 | 317.3 | shots/personal-light-pair.png | drift | T-1038 |
| personal | Main · width | 490.3 | 586.8 | shots/personal-light-pair.png | drift | T-1038 |
| personal | Main · gap | 2px | normal | shots/personal-light-pair.png | drift | T-1038 |
| personal | Rail container · y | 325 | 344.5 | shots/personal-light-pair.png | drift | T-1038 |
| personal | Rail container · height | 222 | 170 | shots/personal-light-pair.png | drift | T-1038 |
| personal | Overview control · x | 352.8 | 325.3 | shots/personal-light-pair.png | drift | T-1038 |
| personal | Overview control · line height | 21.75px | 18px | shots/personal-light-pair.png | drift | T-1038 |
| personal | People control · x | 445.1 | 417.7 | shots/personal-light-pair.png | drift | T-1038 |
| personal | People control · line height | 21.75px | 18px | shots/personal-light-pair.png | drift | T-1038 |
| personal | Meetings control · x | 520.1 | 492.6 | shots/personal-light-pair.png | drift | T-1038 |
| personal | Meetings control · line height | 21.75px | 18px | shots/personal-light-pair.png | drift | T-1038 |
| personal | Tasks control · x | 611.5 | 680.5 | shots/personal-light-pair.png | drift | T-1038 |
| personal | Tasks control · line height | 21.75px | 18px | shots/personal-light-pair.png | drift | T-1038 |
| personal | Ministries control · x | 677.1 | 746.2 | shots/personal-light-pair.png | drift | T-1038 |
| personal | Ministries control · line height | 21.75px | 18px | shots/personal-light-pair.png | drift | T-1038 |
| personal | Wiki control · x | 771.8 | 840.8 | shots/personal-light-pair.png | drift | T-1038 |
| personal | Wiki control · line height | 21.75px | 18px | shots/personal-light-pair.png | drift | T-1038 |
| personal | Launch control · y | 387 | 354.5 | shots/personal-light-pair.png | drift | T-1038 |
| personal | Plant Intelligence control · y | 335 | 406.5 | shots/personal-light-pair.png | drift | T-1038 |
| personal | Documents control · y | 491 | 458.5 | shots/personal-light-pair.png | drift | T-1038 |
| personal | Notifications control · x | 1026.7 | 1018.3 | shots/personal-light-pair.png | drift | T-1038 |
| personal | Notifications control · padding | 1px 6px | 0px | shots/personal-light-pair.png | drift | T-1038 |
| personal | Guide control · padding | 1px 6px | 0px | shots/personal-light-pair.png | drift | T-1038 |
| personal | Send feedback control · padding | 1px 6px | 0px | shots/personal-light-pair.png | drift | T-1038 |
| personal | Page title · weight | 500 | 400 | shots/personal-light-pair.png | drift | T-1038 |
| personal | Steady · y | 366.8 | 366.7 | shots/personal-light-pair.png | drift | T-1037 |
| personal | Steady · fill | rgb(255, 255, 255) | rgb(237, 240, 244) | shots/personal-light-pair.png | drift | T-1037 |
| personal | Steady · shadow | rgb(24, 29, 25) 0px 0px 0px 1.5px inset, rgba(24, 29, 25, 0.06) 0px 1px 2px 0px, rgba(24, 29, 25, 0.1) 0px 4px 12px -4px | none | shots/personal-light-pair.png | drift | T-1037 |
| personal | Steady · ink | rgb(24, 29, 25) | rgb(52, 56, 67) | shots/personal-light-pair.png | drift | T-1037 |
| personal | Steady 2 · y | 448.9 | 448.5 | shots/personal-light-pair.png | drift | T-1037 |
| personal | Steady 2 · fill | rgb(255, 255, 255) | rgb(237, 240, 244) | shots/personal-light-pair.png | drift | T-1037 |
| personal | Steady 2 · shadow | rgb(24, 29, 25) 0px 0px 0px 1.5px inset, rgba(24, 29, 25, 0.06) 0px 1px 2px 0px, rgba(24, 29, 25, 0.1) 0px 4px 12px -4px | none | shots/personal-light-pair.png | drift | T-1037 |
| personal | Steady 2 · ink | rgb(24, 29, 25) | rgb(52, 56, 67) | shots/personal-light-pair.png | drift | T-1037 |
| personal | Steady 3 · y | 530.9 | 530.2 | shots/personal-light-pair.png | drift | T-1037 |
| personal | Steady 4 · y | 612.9 | 612 | shots/personal-light-pair.png | drift | T-1037 |
| personal | Strained · y | 366.8 | 366.7 | shots/personal-light-pair.png | drift | T-1037 |
| personal | Strained 2 · y | 448.9 | 448.5 | shots/personal-light-pair.png | drift | T-1037 |
| personal | Strained 3 · y | 530.9 | 530.2 | shots/personal-light-pair.png | drift | T-1037 |
| personal | Strained 3 · fill | rgb(255, 255, 255) | rgb(237, 240, 244) | shots/personal-light-pair.png | drift | T-1037 |
| personal | Strained 3 · shadow | rgb(24, 29, 25) 0px 0px 0px 1.5px inset, rgba(24, 29, 25, 0.06) 0px 1px 2px 0px, rgba(24, 29, 25, 0.1) 0px 4px 12px -4px | none | shots/personal-light-pair.png | drift | T-1037 |
| personal | Strained 3 · ink | rgb(24, 29, 25) | rgb(52, 56, 67) | shots/personal-light-pair.png | drift | T-1037 |
| personal | Strained 4 · y | 612.9 | 612 | shots/personal-light-pair.png | drift | T-1037 |
| personal | Strained 4 · fill | rgb(255, 255, 255) | rgb(237, 240, 244) | shots/personal-light-pair.png | drift | T-1037 |
| personal | Strained 4 · shadow | rgb(24, 29, 25) 0px 0px 0px 1.5px inset, rgba(24, 29, 25, 0.06) 0px 1px 2px 0px, rgba(24, 29, 25, 0.1) 0px 4px 12px -4px | none | shots/personal-light-pair.png | drift | T-1037 |
| personal | Strained 4 · ink | rgb(24, 29, 25) | rgb(52, 56, 67) | shots/personal-light-pair.png | drift | T-1037 |
| personal | Struggling · y | 366.8 | 366.7 | shots/personal-light-pair.png | drift | T-1037 |
| personal | Struggling 2 · y | 448.9 | 448.5 | shots/personal-light-pair.png | drift | T-1037 |
| personal | Struggling 3 · y | 530.9 | 530.2 | shots/personal-light-pair.png | drift | T-1037 |
| personal | Struggling 4 · y | 612.9 | 612 | shots/personal-light-pair.png | drift | T-1037 |
| personal | First content surface · height | 662 | 687.3 | shots/personal-light-pair.png | drift | T-1037 |
| personal | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/personal-dark-pair.png | drift | T-1038 |
| personal | Steady · fill | rgb(28, 32, 38) | rgb(33, 38, 45) | shots/personal-dark-pair.png | drift | T-1037 |
| personal | Steady · shadow | rgb(238, 240, 244) 0px 0px 0px 1.5px inset, rgba(0, 0, 0, 0.4) 0px 1px 2px 0px, rgba(0, 0, 0, 0.45) 0px 4px 12px -4px | none | shots/personal-dark-pair.png | drift | T-1037 |
| personal | Steady · ink | rgb(238, 240, 244) | rgb(205, 210, 218) | shots/personal-dark-pair.png | drift | T-1037 |
| personal | Steady 2 · fill | rgb(28, 32, 38) | rgb(33, 38, 45) | shots/personal-dark-pair.png | drift | T-1037 |
| personal | Steady 2 · shadow | rgb(238, 240, 244) 0px 0px 0px 1.5px inset, rgba(0, 0, 0, 0.4) 0px 1px 2px 0px, rgba(0, 0, 0, 0.45) 0px 4px 12px -4px | none | shots/personal-dark-pair.png | drift | T-1037 |
| personal | Steady 2 · ink | rgb(238, 240, 244) | rgb(205, 210, 218) | shots/personal-dark-pair.png | drift | T-1037 |
| personal | Strained 3 · fill | rgb(28, 32, 38) | rgb(33, 38, 45) | shots/personal-dark-pair.png | drift | T-1037 |
| personal | Strained 3 · shadow | rgb(238, 240, 244) 0px 0px 0px 1.5px inset, rgba(0, 0, 0, 0.4) 0px 1px 2px 0px, rgba(0, 0, 0, 0.45) 0px 4px 12px -4px | none | shots/personal-dark-pair.png | drift | T-1037 |
| personal | Strained 3 · ink | rgb(238, 240, 244) | rgb(205, 210, 218) | shots/personal-dark-pair.png | drift | T-1037 |
| personal | Strained 4 · fill | rgb(28, 32, 38) | rgb(33, 38, 45) | shots/personal-dark-pair.png | drift | T-1037 |
| personal | Strained 4 · shadow | rgb(238, 240, 244) 0px 0px 0px 1.5px inset, rgba(0, 0, 0, 0.4) 0px 1px 2px 0px, rgba(0, 0, 0, 0.45) 0px 4px 12px -4px | none | shots/personal-dark-pair.png | drift | T-1037 |
| personal | Strained 4 · ink | rgb(238, 240, 244) | rgb(205, 210, 218) | shots/personal-dark-pair.png | drift | T-1037 |
| personal | Launch control icon · y | 398 | 365.5 | shots/personal-light-pair.png | drift | T-1038 |
| personal | Plant Intelligence control icon · y | 346 | 417.5 | shots/personal-light-pair.png | drift | T-1038 |
| personal | Documents control icon · y | 502 | 469.5 | shots/personal-light-pair.png | drift | T-1038 |
| personal | Light mode control · padding | 1px 6px | 0px | shots/personal-light-pair.png | drift | T-1038 |
| personal | Dark mode control · padding | 1px 6px | 0px | shots/personal-light-pair.png | drift | T-1038 |
| personal | Notifications control icon · x | 1036.7 | 1028.3 | shots/personal-light-pair.png | drift | T-1038 |
| personal | Page title · width | 461.9 | 1293 | shots/personal-light-pair.png | drift | T-1038 |
| personal | This week · width | 531.8 | 673.3 | shots/personal-light-pair.png | drift | T-1040 |
| personal | This week · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/personal-dark-pair.png | drift | T-1040 |
| correct | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/correct-light-pair.png | not built yet | Deferred · No page search target for this view |
| correct | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/correct-light-pair.png | not built yet | Deferred · No page search target for this view |
| correct | Top action cluster · x | 968.7 | 1010.3 | shots/correct-light-pair.png | not built yet | Deferred · No page search target for this view |
| correct | Top action cluster · width | 227.5 | 185.9 | shots/correct-light-pair.png | not built yet | Deferred · No page search target for this view |
| correct | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/correct-dark-pair.png | not built yet | Deferred · No page search target for this view |
| correct | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/correct-dark-pair.png | not built yet | Deferred · No page search target for this view |
| correct | Top action cluster · x | 968.7 | 1010.3 | shots/correct-dark-pair.png | not built yet | Deferred · No page search target for this view |
| correct | Top action cluster · width | 227.5 | 185.9 | shots/correct-dark-pair.png | not built yet | Deferred · No page search target for this view |
| correct | Messages position | Communication · third rail slot | Fourth Main link | shots/correct-light-pair.png | drift | T-1038 |
| correct | Rail order | Intelligence before Launch | Launch before Intelligence | shots/correct-light-pair.png | drift | T-1038 |
| correct | Badge | Only you inline | Smaller privacy indicator | shots/correct-light-pair.png | drift | T-1037 |
| correct | History | Immediately under privacy | Additional alert-state panel | shots/correct-light-pair.png | drift | T-1040 |
| correct | History matrix | Colored runs beside dates | Narrower, lower matrix | shots/correct-light-pair.png | drift | T-1040 |
| correct | Correction | Pencil at row end | Named correction controls | shots/correct-light-pair.png | drift | T-1040 |
| correct | Footer | Save inside shorter form | Lower action after note | shots/correct-light-pair.png | drift | T-1040 |
| correct | History paging | Single twelve-week group | Older weeks and Newer weeks buttons | shots/correct-light-pair.png | drift | T-1040 |
| correct | Correction strip | Single-line inset | Return action below explanation | shots/correct-light-pair.png | drift | T-1040 |
| correct | Main · x | 344.8 | 317.3 | shots/correct-light-pair.png | drift | T-1038 |
| correct | Main · width | 490.3 | 586.8 | shots/correct-light-pair.png | drift | T-1038 |
| correct | Main · gap | 2px | normal | shots/correct-light-pair.png | drift | T-1038 |
| correct | Rail container · y | 325 | 344.5 | shots/correct-light-pair.png | drift | T-1038 |
| correct | Rail container · height | 222 | 170 | shots/correct-light-pair.png | drift | T-1038 |
| correct | Overview control · x | 352.8 | 325.3 | shots/correct-light-pair.png | drift | T-1038 |
| correct | Overview control · line height | 21.75px | 18px | shots/correct-light-pair.png | drift | T-1038 |
| correct | People control · x | 445.1 | 417.7 | shots/correct-light-pair.png | drift | T-1038 |
| correct | People control · line height | 21.75px | 18px | shots/correct-light-pair.png | drift | T-1038 |
| correct | Meetings control · x | 520.1 | 492.6 | shots/correct-light-pair.png | drift | T-1038 |
| correct | Meetings control · line height | 21.75px | 18px | shots/correct-light-pair.png | drift | T-1038 |
| correct | Tasks control · x | 611.5 | 680.5 | shots/correct-light-pair.png | drift | T-1038 |
| correct | Tasks control · line height | 21.75px | 18px | shots/correct-light-pair.png | drift | T-1038 |
| correct | Ministries control · x | 677.1 | 746.2 | shots/correct-light-pair.png | drift | T-1038 |
| correct | Ministries control · line height | 21.75px | 18px | shots/correct-light-pair.png | drift | T-1038 |
| correct | Wiki control · x | 771.8 | 840.8 | shots/correct-light-pair.png | drift | T-1038 |
| correct | Wiki control · line height | 21.75px | 18px | shots/correct-light-pair.png | drift | T-1038 |
| correct | Launch control · y | 387 | 354.5 | shots/correct-light-pair.png | drift | T-1038 |
| correct | Plant Intelligence control · y | 335 | 406.5 | shots/correct-light-pair.png | drift | T-1038 |
| correct | Documents control · y | 491 | 458.5 | shots/correct-light-pair.png | drift | T-1038 |
| correct | Notifications control · x | 1026.7 | 1018.3 | shots/correct-light-pair.png | drift | T-1038 |
| correct | Notifications control · padding | 1px 6px | 0px | shots/correct-light-pair.png | drift | T-1038 |
| correct | Guide control · padding | 1px 6px | 0px | shots/correct-light-pair.png | drift | T-1038 |
| correct | Send feedback control · padding | 1px 6px | 0px | shots/correct-light-pair.png | drift | T-1038 |
| correct | Page title · weight | 500 | 400 | shots/correct-light-pair.png | drift | T-1038 |
| correct | Steady · y | 448.8 | 461.3 | shots/correct-light-pair.png | drift | T-1037 |
| correct | Steady 2 · y | 530.9 | 543 | shots/correct-light-pair.png | drift | T-1037 |
| correct | Steady 2 · fill | rgb(255, 255, 255) | rgb(237, 240, 244) | shots/correct-light-pair.png | drift | T-1037 |
| correct | Steady 2 · shadow | rgb(24, 29, 25) 0px 0px 0px 1.5px inset, rgba(24, 29, 25, 0.06) 0px 1px 2px 0px, rgba(24, 29, 25, 0.1) 0px 4px 12px -4px | none | shots/correct-light-pair.png | drift | T-1037 |
| correct | Steady 2 · ink | rgb(24, 29, 25) | rgb(52, 56, 67) | shots/correct-light-pair.png | drift | T-1037 |
| correct | Steady 3 · y | 612.9 | 624.8 | shots/correct-light-pair.png | drift | T-1037 |
| correct | Steady 3 · fill | rgb(237, 240, 244) | rgb(255, 255, 255) | shots/correct-light-pair.png | drift | T-1037 |
| correct | Steady 3 · shadow | none | rgb(24, 29, 25) 0px 0px 0px 1.5px inset, rgba(24, 29, 25, 0.06) 0px 1px 2px 0px, rgba(24, 29, 25, 0.1) 0px 4px 12px -4px | shots/correct-light-pair.png | drift | T-1037 |
| correct | Steady 3 · ink | rgb(52, 56, 67) | rgb(24, 29, 25) | shots/correct-light-pair.png | drift | T-1037 |
| correct | Steady 4 · y | 694.9 | 706.5 | shots/correct-light-pair.png | drift | T-1037 |
| correct | Steady 4 · fill | rgb(255, 255, 255) | rgb(237, 240, 244) | shots/correct-light-pair.png | drift | T-1037 |
| correct | Steady 4 · shadow | rgb(24, 29, 25) 0px 0px 0px 1.5px inset, rgba(24, 29, 25, 0.06) 0px 1px 2px 0px, rgba(24, 29, 25, 0.1) 0px 4px 12px -4px | none | shots/correct-light-pair.png | drift | T-1037 |
| correct | Steady 4 · ink | rgb(24, 29, 25) | rgb(52, 56, 67) | shots/correct-light-pair.png | drift | T-1037 |
| correct | Strained · y | 448.8 | 461.3 | shots/correct-light-pair.png | drift | T-1037 |
| correct | Strained 2 · y | 530.9 | 543 | shots/correct-light-pair.png | drift | T-1037 |
| correct | Strained 2 · fill | rgb(237, 240, 244) | rgb(255, 255, 255) | shots/correct-light-pair.png | drift | T-1037 |
| correct | Strained 2 · shadow | none | rgb(24, 29, 25) 0px 0px 0px 1.5px inset, rgba(24, 29, 25, 0.06) 0px 1px 2px 0px, rgba(24, 29, 25, 0.1) 0px 4px 12px -4px | shots/correct-light-pair.png | drift | T-1037 |
| correct | Strained 2 · ink | rgb(52, 56, 67) | rgb(24, 29, 25) | shots/correct-light-pair.png | drift | T-1037 |
| correct | Strained 3 · y | 612.9 | 624.8 | shots/correct-light-pair.png | drift | T-1037 |
| correct | Strained 3 · fill | rgb(255, 255, 255) | rgb(237, 240, 244) | shots/correct-light-pair.png | drift | T-1037 |
| correct | Strained 3 · shadow | rgb(24, 29, 25) 0px 0px 0px 1.5px inset, rgba(24, 29, 25, 0.06) 0px 1px 2px 0px, rgba(24, 29, 25, 0.1) 0px 4px 12px -4px | none | shots/correct-light-pair.png | drift | T-1037 |
| correct | Strained 3 · ink | rgb(24, 29, 25) | rgb(52, 56, 67) | shots/correct-light-pair.png | drift | T-1037 |
| correct | Strained 4 · y | 694.9 | 706.5 | shots/correct-light-pair.png | drift | T-1037 |
| correct | Strained 4 · fill | rgb(237, 240, 244) | rgb(255, 255, 255) | shots/correct-light-pair.png | drift | T-1037 |
| correct | Strained 4 · shadow | none | rgb(24, 29, 25) 0px 0px 0px 1.5px inset, rgba(24, 29, 25, 0.06) 0px 1px 2px 0px, rgba(24, 29, 25, 0.1) 0px 4px 12px -4px | shots/correct-light-pair.png | drift | T-1037 |
| correct | Strained 4 · ink | rgb(52, 56, 67) | rgb(24, 29, 25) | shots/correct-light-pair.png | drift | T-1037 |
| correct | Struggling · y | 448.8 | 461.3 | shots/correct-light-pair.png | drift | T-1037 |
| correct | Struggling 2 · y | 530.9 | 543 | shots/correct-light-pair.png | drift | T-1037 |
| correct | Struggling 3 · y | 612.9 | 624.8 | shots/correct-light-pair.png | drift | T-1037 |
| correct | Struggling 4 · y | 694.9 | 706.5 | shots/correct-light-pair.png | drift | T-1037 |
| correct | First content surface · height | 744 | 781.8 | shots/correct-light-pair.png | drift | T-1037 |
| correct | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/correct-dark-pair.png | drift | T-1038 |
| correct | Steady 2 · fill | rgb(28, 32, 38) | rgb(33, 38, 45) | shots/correct-dark-pair.png | drift | T-1037 |
| correct | Steady 2 · shadow | rgb(238, 240, 244) 0px 0px 0px 1.5px inset, rgba(0, 0, 0, 0.4) 0px 1px 2px 0px, rgba(0, 0, 0, 0.45) 0px 4px 12px -4px | none | shots/correct-dark-pair.png | drift | T-1037 |
| correct | Steady 2 · ink | rgb(238, 240, 244) | rgb(205, 210, 218) | shots/correct-dark-pair.png | drift | T-1037 |
| correct | Steady 3 · fill | rgb(33, 38, 45) | rgb(28, 32, 38) | shots/correct-dark-pair.png | drift | T-1037 |
| correct | Steady 3 · shadow | none | rgb(238, 240, 244) 0px 0px 0px 1.5px inset, rgba(0, 0, 0, 0.4) 0px 1px 2px 0px, rgba(0, 0, 0, 0.45) 0px 4px 12px -4px | shots/correct-dark-pair.png | drift | T-1037 |
| correct | Steady 3 · ink | rgb(205, 210, 218) | rgb(238, 240, 244) | shots/correct-dark-pair.png | drift | T-1037 |
| correct | Steady 4 · fill | rgb(28, 32, 38) | rgb(33, 38, 45) | shots/correct-dark-pair.png | drift | T-1037 |
| correct | Steady 4 · shadow | rgb(238, 240, 244) 0px 0px 0px 1.5px inset, rgba(0, 0, 0, 0.4) 0px 1px 2px 0px, rgba(0, 0, 0, 0.45) 0px 4px 12px -4px | none | shots/correct-dark-pair.png | drift | T-1037 |
| correct | Steady 4 · ink | rgb(238, 240, 244) | rgb(205, 210, 218) | shots/correct-dark-pair.png | drift | T-1037 |
| correct | Strained 2 · fill | rgb(33, 38, 45) | rgb(28, 32, 38) | shots/correct-dark-pair.png | drift | T-1037 |
| correct | Strained 2 · shadow | none | rgb(238, 240, 244) 0px 0px 0px 1.5px inset, rgba(0, 0, 0, 0.4) 0px 1px 2px 0px, rgba(0, 0, 0, 0.45) 0px 4px 12px -4px | shots/correct-dark-pair.png | drift | T-1037 |
| correct | Strained 2 · ink | rgb(205, 210, 218) | rgb(238, 240, 244) | shots/correct-dark-pair.png | drift | T-1037 |
| correct | Strained 3 · fill | rgb(28, 32, 38) | rgb(33, 38, 45) | shots/correct-dark-pair.png | drift | T-1037 |
| correct | Strained 3 · shadow | rgb(238, 240, 244) 0px 0px 0px 1.5px inset, rgba(0, 0, 0, 0.4) 0px 1px 2px 0px, rgba(0, 0, 0, 0.45) 0px 4px 12px -4px | none | shots/correct-dark-pair.png | drift | T-1037 |
| correct | Strained 3 · ink | rgb(238, 240, 244) | rgb(205, 210, 218) | shots/correct-dark-pair.png | drift | T-1037 |
| correct | Strained 4 · fill | rgb(33, 38, 45) | rgb(28, 32, 38) | shots/correct-dark-pair.png | drift | T-1037 |
| correct | Strained 4 · shadow | none | rgb(238, 240, 244) 0px 0px 0px 1.5px inset, rgba(0, 0, 0, 0.4) 0px 1px 2px 0px, rgba(0, 0, 0, 0.45) 0px 4px 12px -4px | shots/correct-dark-pair.png | drift | T-1037 |
| correct | Strained 4 · ink | rgb(205, 210, 218) | rgb(238, 240, 244) | shots/correct-dark-pair.png | drift | T-1037 |
| correct | Launch control icon · y | 398 | 365.5 | shots/correct-light-pair.png | drift | T-1038 |
| correct | Plant Intelligence control icon · y | 346 | 417.5 | shots/correct-light-pair.png | drift | T-1038 |
| correct | Documents control icon · y | 502 | 469.5 | shots/correct-light-pair.png | drift | T-1038 |
| correct | Light mode control · padding | 1px 6px | 0px | shots/correct-light-pair.png | drift | T-1038 |
| correct | Dark mode control · padding | 1px 6px | 0px | shots/correct-light-pair.png | drift | T-1038 |
| correct | Notifications control icon · x | 1036.7 | 1028.3 | shots/correct-light-pair.png | drift | T-1038 |
| correct | Page title · width | 461.9 | 1293 | shots/correct-light-pair.png | drift | T-1038 |
| correct | Back to this week · x | 656.9 | 173 | shots/correct-light-pair.png | drift | T-1037 |
| correct | Back to this week · y | 293.6 | 314.2 | shots/correct-light-pair.png | drift | T-1037 |
| correct | Back to this week · line height | 18.85px | 18.5714px | shots/correct-light-pair.png | drift | T-1037 |
| steady | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/steady-light-pair.png | not built yet | Deferred · No page search target for this view |
| steady | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/steady-light-pair.png | not built yet | Deferred · No page search target for this view |
| steady | Top action cluster · x | 968.7 | 1010.3 | shots/steady-light-pair.png | not built yet | Deferred · No page search target for this view |
| steady | Top action cluster · width | 227.5 | 185.9 | shots/steady-light-pair.png | not built yet | Deferred · No page search target for this view |
| steady | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/steady-dark-pair.png | not built yet | Deferred · No page search target for this view |
| steady | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/steady-dark-pair.png | not built yet | Deferred · No page search target for this view |
| steady | Top action cluster · x | 968.7 | 1010.3 | shots/steady-dark-pair.png | not built yet | Deferred · No page search target for this view |
| steady | Top action cluster · width | 227.5 | 185.9 | shots/steady-dark-pair.png | not built yet | Deferred · No page search target for this view |
| steady | Messages position | Communication · third rail slot | Fourth Main link | shots/steady-light-pair.png | drift | T-1038 |
| steady | Rail order | Intelligence before Launch | Launch before Intelligence | shots/steady-light-pair.png | drift | T-1038 |
| steady | Badge | Only you inline | Smaller privacy indicator | shots/steady-light-pair.png | drift | T-1037 |
| steady | History | Immediately under privacy | Additional alert-state panel | shots/steady-light-pair.png | drift | T-1040 |
| steady | History matrix | Colored runs beside dates | Narrower, lower matrix | shots/steady-light-pair.png | drift | T-1040 |
| steady | Correction | Pencil at row end | Named correction controls | shots/steady-light-pair.png | drift | T-1040 |
| steady | Footer | Save inside shorter form | Lower action after note | shots/steady-light-pair.png | drift | T-1040 |
| steady | History paging | Single twelve-week group | Older weeks and Newer weeks buttons | shots/steady-light-pair.png | drift | T-1040 |
| steady | Main · x | 344.8 | 317.3 | shots/steady-light-pair.png | drift | T-1038 |
| steady | Main · width | 490.3 | 586.8 | shots/steady-light-pair.png | drift | T-1038 |
| steady | Main · gap | 2px | normal | shots/steady-light-pair.png | drift | T-1038 |
| steady | Rail container · y | 325 | 344.5 | shots/steady-light-pair.png | drift | T-1038 |
| steady | Rail container · height | 222 | 170 | shots/steady-light-pair.png | drift | T-1038 |
| steady | Overview control · x | 352.8 | 325.3 | shots/steady-light-pair.png | drift | T-1038 |
| steady | Overview control · line height | 21.75px | 18px | shots/steady-light-pair.png | drift | T-1038 |
| steady | People control · x | 445.1 | 417.7 | shots/steady-light-pair.png | drift | T-1038 |
| steady | People control · line height | 21.75px | 18px | shots/steady-light-pair.png | drift | T-1038 |
| steady | Meetings control · x | 520.1 | 492.6 | shots/steady-light-pair.png | drift | T-1038 |
| steady | Meetings control · line height | 21.75px | 18px | shots/steady-light-pair.png | drift | T-1038 |
| steady | Tasks control · x | 611.5 | 680.5 | shots/steady-light-pair.png | drift | T-1038 |
| steady | Tasks control · line height | 21.75px | 18px | shots/steady-light-pair.png | drift | T-1038 |
| steady | Ministries control · x | 677.1 | 746.2 | shots/steady-light-pair.png | drift | T-1038 |
| steady | Ministries control · line height | 21.75px | 18px | shots/steady-light-pair.png | drift | T-1038 |
| steady | Wiki control · x | 771.8 | 840.8 | shots/steady-light-pair.png | drift | T-1038 |
| steady | Wiki control · line height | 21.75px | 18px | shots/steady-light-pair.png | drift | T-1038 |
| steady | Launch control · y | 387 | 354.5 | shots/steady-light-pair.png | drift | T-1038 |
| steady | Plant Intelligence control · y | 335 | 406.5 | shots/steady-light-pair.png | drift | T-1038 |
| steady | Documents control · y | 491 | 458.5 | shots/steady-light-pair.png | drift | T-1038 |
| steady | Notifications control · x | 1026.7 | 1018.3 | shots/steady-light-pair.png | drift | T-1038 |
| steady | Notifications control · padding | 1px 6px | 0px | shots/steady-light-pair.png | drift | T-1038 |
| steady | Guide control · padding | 1px 6px | 0px | shots/steady-light-pair.png | drift | T-1038 |
| steady | Send feedback control · padding | 1px 6px | 0px | shots/steady-light-pair.png | drift | T-1038 |
| steady | Page title · weight | 500 | 400 | shots/steady-light-pair.png | drift | T-1038 |
| steady | Steady · y | 366.8 | 366.7 | shots/steady-light-pair.png | drift | T-1037 |
| steady | Steady 2 · y | 448.9 | 448.5 | shots/steady-light-pair.png | drift | T-1037 |
| steady | Steady 2 · fill | rgb(255, 255, 255) | rgb(237, 240, 244) | shots/steady-light-pair.png | drift | T-1037 |
| steady | Steady 2 · shadow | rgb(24, 29, 25) 0px 0px 0px 1.5px inset, rgba(24, 29, 25, 0.06) 0px 1px 2px 0px, rgba(24, 29, 25, 0.1) 0px 4px 12px -4px | none | shots/steady-light-pair.png | drift | T-1037 |
| steady | Steady 2 · ink | rgb(24, 29, 25) | rgb(52, 56, 67) | shots/steady-light-pair.png | drift | T-1037 |
| steady | Steady 3 · y | 530.9 | 530.2 | shots/steady-light-pair.png | drift | T-1037 |
| steady | Steady 4 · y | 612.9 | 612 | shots/steady-light-pair.png | drift | T-1037 |
| steady | Strained · y | 366.8 | 366.7 | shots/steady-light-pair.png | drift | T-1037 |
| steady | Strained 2 · y | 448.9 | 448.5 | shots/steady-light-pair.png | drift | T-1037 |
| steady | Strained 3 · y | 530.9 | 530.2 | shots/steady-light-pair.png | drift | T-1037 |
| steady | Strained 3 · fill | rgb(255, 255, 255) | rgb(237, 240, 244) | shots/steady-light-pair.png | drift | T-1037 |
| steady | Strained 3 · shadow | rgb(24, 29, 25) 0px 0px 0px 1.5px inset, rgba(24, 29, 25, 0.06) 0px 1px 2px 0px, rgba(24, 29, 25, 0.1) 0px 4px 12px -4px | none | shots/steady-light-pair.png | drift | T-1037 |
| steady | Strained 3 · ink | rgb(24, 29, 25) | rgb(52, 56, 67) | shots/steady-light-pair.png | drift | T-1037 |
| steady | Strained 4 · y | 612.9 | 612 | shots/steady-light-pair.png | drift | T-1037 |
| steady | Strained 4 · fill | rgb(255, 255, 255) | rgb(237, 240, 244) | shots/steady-light-pair.png | drift | T-1037 |
| steady | Strained 4 · shadow | rgb(24, 29, 25) 0px 0px 0px 1.5px inset, rgba(24, 29, 25, 0.06) 0px 1px 2px 0px, rgba(24, 29, 25, 0.1) 0px 4px 12px -4px | none | shots/steady-light-pair.png | drift | T-1037 |
| steady | Strained 4 · ink | rgb(24, 29, 25) | rgb(52, 56, 67) | shots/steady-light-pair.png | drift | T-1037 |
| steady | Struggling · y | 366.8 | 366.7 | shots/steady-light-pair.png | drift | T-1037 |
| steady | Struggling 2 · y | 448.9 | 448.5 | shots/steady-light-pair.png | drift | T-1037 |
| steady | Struggling 3 · y | 530.9 | 530.2 | shots/steady-light-pair.png | drift | T-1037 |
| steady | Struggling 4 · y | 612.9 | 612 | shots/steady-light-pair.png | drift | T-1037 |
| steady | First content surface · height | 662 | 687.3 | shots/steady-light-pair.png | drift | T-1037 |
| steady | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/steady-dark-pair.png | drift | T-1038 |
| steady | Steady 2 · fill | rgb(28, 32, 38) | rgb(33, 38, 45) | shots/steady-dark-pair.png | drift | T-1037 |
| steady | Steady 2 · shadow | rgb(238, 240, 244) 0px 0px 0px 1.5px inset, rgba(0, 0, 0, 0.4) 0px 1px 2px 0px, rgba(0, 0, 0, 0.45) 0px 4px 12px -4px | none | shots/steady-dark-pair.png | drift | T-1037 |
| steady | Steady 2 · ink | rgb(238, 240, 244) | rgb(205, 210, 218) | shots/steady-dark-pair.png | drift | T-1037 |
| steady | Strained 3 · fill | rgb(28, 32, 38) | rgb(33, 38, 45) | shots/steady-dark-pair.png | drift | T-1037 |
| steady | Strained 3 · shadow | rgb(238, 240, 244) 0px 0px 0px 1.5px inset, rgba(0, 0, 0, 0.4) 0px 1px 2px 0px, rgba(0, 0, 0, 0.45) 0px 4px 12px -4px | none | shots/steady-dark-pair.png | drift | T-1037 |
| steady | Strained 3 · ink | rgb(238, 240, 244) | rgb(205, 210, 218) | shots/steady-dark-pair.png | drift | T-1037 |
| steady | Strained 4 · fill | rgb(28, 32, 38) | rgb(33, 38, 45) | shots/steady-dark-pair.png | drift | T-1037 |
| steady | Strained 4 · shadow | rgb(238, 240, 244) 0px 0px 0px 1.5px inset, rgba(0, 0, 0, 0.4) 0px 1px 2px 0px, rgba(0, 0, 0, 0.45) 0px 4px 12px -4px | none | shots/steady-dark-pair.png | drift | T-1037 |
| steady | Strained 4 · ink | rgb(238, 240, 244) | rgb(205, 210, 218) | shots/steady-dark-pair.png | drift | T-1037 |
| steady | Launch control icon · y | 398 | 365.5 | shots/steady-light-pair.png | drift | T-1038 |
| steady | Plant Intelligence control icon · y | 346 | 417.5 | shots/steady-light-pair.png | drift | T-1038 |
| steady | Documents control icon · y | 502 | 469.5 | shots/steady-light-pair.png | drift | T-1038 |
| steady | Light mode control · padding | 1px 6px | 0px | shots/steady-light-pair.png | drift | T-1038 |
| steady | Dark mode control · padding | 1px 6px | 0px | shots/steady-light-pair.png | drift | T-1038 |
| steady | Notifications control icon · x | 1036.7 | 1028.3 | shots/steady-light-pair.png | drift | T-1038 |
| steady | Page title · width | 461.9 | 1293 | shots/steady-light-pair.png | drift | T-1038 |
| steady | This week · width | 531.8 | 673.3 | shots/steady-light-pair.png | drift | T-1040 |
| steady | This week · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/steady-dark-pair.png | drift | T-1040 |
| messages | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/messages-light-pair.png | wiring-only | T-1038 · `HistoryPanel` hub query for subject or message |
| messages | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/messages-light-pair.png | wiring-only | T-1038 · `HistoryPanel` hub query for subject or message |
| messages | Top action cluster · x | 968.7 | 1018.7 | shots/messages-light-pair.png | wiring-only | T-1038 · `HistoryPanel` hub query for subject or message |
| messages | Top action cluster · width | 227.5 | 177.5 | shots/messages-light-pair.png | wiring-only | T-1038 · `HistoryPanel` hub query for subject or message |
| messages | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/messages-dark-pair.png | wiring-only | T-1038 · `HistoryPanel` hub query for subject or message |
| messages | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/messages-dark-pair.png | wiring-only | T-1038 · `HistoryPanel` hub query for subject or message |
| messages | Top action cluster · x | 968.7 | 1018.7 | shots/messages-dark-pair.png | wiring-only | T-1038 · `HistoryPanel` hub query for subject or message |
| messages | Top action cluster · width | 227.5 | 177.5 | shots/messages-dark-pair.png | wiring-only | T-1038 · `HistoryPanel` hub query for subject or message |
| messages | Messages position | Communication · third rail slot | Fourth Main link | shots/messages-light-pair.png | drift | T-1038 |
| messages | Rail order | Intelligence before Launch | Launch before Intelligence | shots/messages-light-pair.png | drift | T-1038 |
| messages | Title | Communication | Messages | shots/messages-light-pair.png | drift | T-1038 |
| messages | Templates | Header button | Tab | shots/messages-light-pair.png | drift | T-1040 |
| messages | Compose | Primary envelope action | New message with plus | shots/messages-light-pair.png | drift | T-1037 |
| messages | Address | No tab | Your address | shots/messages-light-pair.png | drift | T-1040 |
| messages | History filters | Message-type segments | Subject, status and channel | shots/messages-light-pair.png | drift | T-1038 |
| messages | Sent | 30-day total | Filtered message count and status tiles | shots/messages-light-pair.png | drift | T-1040 |
| messages | Delivery | Headline percentage | Only inside message | shots/messages-light-pair.png | wiring-only | T-1040 · `deliveryTotalsRequest` per communication |
| messages | Opened | Headline percentage | Only inside message | shots/messages-light-pair.png | wiring-only | T-1040 · `recipientResult` status and delivery totals |
| messages | Bounces | Headline count | No top bounce count | shots/messages-light-pair.png | wiring-only | T-1040 · delivery results by communication |
| messages | Resend | Blue unopened recipients card | Review follow-up inside sent detail | shots/messages-light-pair.png | wiring-only | T-1040 · `recipientHistoryRequest` and opened status |
| messages | Sent table | Wide left column | 340px history list | shots/messages-light-pair.png | drift | T-1040 |
| messages | Delivery bars | Inline multi-color tracks | Absent in list | shots/messages-light-pair.png | wiring-only | T-1040 · communication delivery totals |
| messages | Editor | Inline at right | Choose a message placeholder then separate workflow | shots/messages-light-pair.png | drift | T-1040 |
| messages | Preview | Inline sample | Desktop and Phone tabs in Write | shots/messages-light-pair.png | drift | T-1040 |
| messages | Channel | No channel field in toolbar | Any recorded channel picker | shots/messages-light-pair.png | drift | T-1038 |
| messages | Main · x | 344.8 | 321.5 | shots/messages-light-pair.png | drift | T-1038 |
| messages | Main · width | 490.3 | 586.8 | shots/messages-light-pair.png | drift | T-1038 |
| messages | Main · gap | 2px | normal | shots/messages-light-pair.png | drift | T-1038 |
| messages | Rail container · y | 325 | 344.5 | shots/messages-light-pair.png | drift | T-1038 |
| messages | Rail container · height | 222 | 170 | shots/messages-light-pair.png | drift | T-1038 |
| messages | Overview control · x | 352.8 | 329.5 | shots/messages-light-pair.png | drift | T-1038 |
| messages | Overview control · line height | 21.75px | 18px | shots/messages-light-pair.png | drift | T-1038 |
| messages | People control · x | 445.1 | 421.9 | shots/messages-light-pair.png | drift | T-1038 |
| messages | People control · line height | 21.75px | 18px | shots/messages-light-pair.png | drift | T-1038 |
| messages | Meetings control · x | 520.1 | 496.8 | shots/messages-light-pair.png | drift | T-1038 |
| messages | Meetings control · line height | 21.75px | 18px | shots/messages-light-pair.png | drift | T-1038 |
| messages | Tasks control · x | 611.5 | 684.7 | shots/messages-light-pair.png | drift | T-1038 |
| messages | Tasks control · line height | 21.75px | 18px | shots/messages-light-pair.png | drift | T-1038 |
| messages | Ministries control · x | 677.1 | 750.4 | shots/messages-light-pair.png | drift | T-1038 |
| messages | Ministries control · line height | 21.75px | 18px | shots/messages-light-pair.png | drift | T-1038 |
| messages | Wiki control · x | 771.8 | 845 | shots/messages-light-pair.png | drift | T-1038 |
| messages | Wiki control · line height | 21.75px | 18px | shots/messages-light-pair.png | drift | T-1038 |
| messages | Launch control · y | 387 | 354.5 | shots/messages-light-pair.png | drift | T-1038 |
| messages | Plant Intelligence control · y | 335 | 406.5 | shots/messages-light-pair.png | drift | T-1038 |
| messages | Documents control · y | 491 | 458.5 | shots/messages-light-pair.png | drift | T-1038 |
| messages | Notifications control · padding | 1px 6px | 0px | shots/messages-light-pair.png | drift | T-1038 |
| messages | Guide control · padding | 1px 6px | 0px | shots/messages-light-pair.png | drift | T-1038 |
| messages | Send feedback control · padding | 1px 6px | 0px | shots/messages-light-pair.png | drift | T-1038 |
| messages | Page title · weight | 500 | 400 | shots/messages-light-pair.png | drift | T-1038 |
| messages | Templates · x | 1119.6 | 205.2 | shots/messages-light-pair.png | drift | T-1037 |
| messages | Templates · y | 148.3 | 246.3 | shots/messages-light-pair.png | drift | T-1037 |
| messages | Templates · width | 135 | 96.1 | shots/messages-light-pair.png | drift | T-1037 |
| messages | Templates · height | 44 | 34 | shots/messages-light-pair.png | drift | T-1037 |
| messages | Templates · fill | rgb(237, 240, 244) | rgba(0, 0, 0, 0) | shots/messages-light-pair.png | drift | T-1037 |
| messages | Templates · ink | rgb(24, 29, 25) | rgb(77, 83, 97) | shots/messages-light-pair.png | drift | T-1037 |
| messages | Templates · size | 15px | 14px | shots/messages-light-pair.png | drift | T-1037 |
| messages | Templates · line height | 21.75px | 20.3px | shots/messages-light-pair.png | drift | T-1037 |
| messages | Templates · padding | 0px 18px | 0px 14px | shots/messages-light-pair.png | drift | T-1037 |
| messages | Templates · gap | 8px | 6px | shots/messages-light-pair.png | drift | T-1037 |
| messages | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/messages-dark-pair.png | drift | T-1038 |
| messages | Templates · fill | rgb(33, 38, 45) | rgba(0, 0, 0, 0) | shots/messages-dark-pair.png | drift | T-1037 |
| messages | Templates · ink | rgb(238, 240, 244) | rgb(177, 183, 194) | shots/messages-dark-pair.png | drift | T-1037 |
| messages | Launch control icon · y | 398 | 365.5 | shots/messages-light-pair.png | drift | T-1038 |
| messages | Plant Intelligence control icon · y | 346 | 417.5 | shots/messages-light-pair.png | drift | T-1038 |
| messages | Documents control icon · y | 502 | 469.5 | shots/messages-light-pair.png | drift | T-1038 |
| messages | Light mode control · padding | 1px 6px | 0px | shots/messages-light-pair.png | drift | T-1038 |
| messages | Dark mode control · padding | 1px 6px | 0px | shots/messages-light-pair.png | drift | T-1038 |
| messages | Page title · width | 531.3 | 1109.6 | shots/messages-light-pair.png | drift | T-1038 |
| notifications | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/notifications-light-pair.png | not built yet | Deferred · No page search target for this view |
| notifications | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/notifications-light-pair.png | not built yet | Deferred · No page search target for this view |
| notifications | Top action cluster · x | 968.7 | 1018.7 | shots/notifications-light-pair.png | not built yet | Deferred · No page search target for this view |
| notifications | Top action cluster · width | 227.5 | 177.5 | shots/notifications-light-pair.png | not built yet | Deferred · No page search target for this view |
| notifications | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/notifications-dark-pair.png | not built yet | Deferred · No page search target for this view |
| notifications | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/notifications-dark-pair.png | not built yet | Deferred · No page search target for this view |
| notifications | Top action cluster · x | 968.7 | 1018.7 | shots/notifications-dark-pair.png | not built yet | Deferred · No page search target for this view |
| notifications | Top action cluster · width | 227.5 | 177.5 | shots/notifications-dark-pair.png | not built yet | Deferred · No page search target for this view |
| notifications | Messages position | Communication · third rail slot | Fourth Main link | shots/notifications-light-pair.png | drift | T-1038 |
| notifications | Rail order | Intelligence before Launch | Launch before Intelligence | shots/notifications-light-pair.png | drift | T-1038 |
| notifications | By area | Right summary panel | Unused right column | shots/notifications-light-pair.png | wiring-only | T-1040 · `readFirstPage` category and unread filters with `readMore` |
| notifications | Refresh | Updated just now | No timestamp | shots/notifications-light-pair.png | drift | T-1040 |
| notifications | Filter | All and Unread | Category added | shots/notifications-light-pair.png | drift | T-1038 |
| notifications | Filter caption | No category at rest | All categories shown | shots/notifications-light-pair.png | drift | T-1038 |
| notifications | Main · x | 344.8 | 321.5 | shots/notifications-light-pair.png | drift | T-1038 |
| notifications | Main · width | 490.3 | 586.8 | shots/notifications-light-pair.png | drift | T-1038 |
| notifications | Main · gap | 2px | normal | shots/notifications-light-pair.png | drift | T-1038 |
| notifications | Rail container · y | 325 | 344.5 | shots/notifications-light-pair.png | drift | T-1038 |
| notifications | Rail container · height | 222 | 170 | shots/notifications-light-pair.png | drift | T-1038 |
| notifications | Overview control · x | 352.8 | 329.5 | shots/notifications-light-pair.png | drift | T-1038 |
| notifications | Overview control · line height | 21.75px | 18px | shots/notifications-light-pair.png | drift | T-1038 |
| notifications | People control · x | 445.1 | 421.9 | shots/notifications-light-pair.png | drift | T-1038 |
| notifications | People control · line height | 21.75px | 18px | shots/notifications-light-pair.png | drift | T-1038 |
| notifications | Meetings control · x | 520.1 | 496.8 | shots/notifications-light-pair.png | drift | T-1038 |
| notifications | Meetings control · line height | 21.75px | 18px | shots/notifications-light-pair.png | drift | T-1038 |
| notifications | Tasks control · x | 611.5 | 684.7 | shots/notifications-light-pair.png | drift | T-1038 |
| notifications | Tasks control · line height | 21.75px | 18px | shots/notifications-light-pair.png | drift | T-1038 |
| notifications | Ministries control · x | 677.1 | 750.4 | shots/notifications-light-pair.png | drift | T-1038 |
| notifications | Ministries control · line height | 21.75px | 18px | shots/notifications-light-pair.png | drift | T-1038 |
| notifications | Wiki control · x | 771.8 | 845 | shots/notifications-light-pair.png | drift | T-1038 |
| notifications | Wiki control · line height | 21.75px | 18px | shots/notifications-light-pair.png | drift | T-1038 |
| notifications | Launch control · y | 387 | 354.5 | shots/notifications-light-pair.png | drift | T-1038 |
| notifications | Plant Intelligence control · y | 335 | 406.5 | shots/notifications-light-pair.png | drift | T-1038 |
| notifications | Documents control · y | 491 | 458.5 | shots/notifications-light-pair.png | drift | T-1038 |
| notifications | Notifications control · padding | 1px 6px | 0px | shots/notifications-light-pair.png | drift | T-1038 |
| notifications | Guide control · padding | 1px 6px | 0px | shots/notifications-light-pair.png | drift | T-1038 |
| notifications | Send feedback control · padding | 1px 6px | 0px | shots/notifications-light-pair.png | drift | T-1038 |
| notifications | Page title · weight | 500 | 400 | shots/notifications-light-pair.png | drift | T-1038 |
| notifications | First content surface · width | 973 | 880 | shots/notifications-light-pair.png | drift | T-1037 |
| notifications | First content surface · padding | 20px 18px | 26px 18px | shots/notifications-light-pair.png | drift | T-1037 |
| notifications | First content surface · gap | normal | 8px | shots/notifications-light-pair.png | drift | T-1037 |
| notifications | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/notifications-dark-pair.png | drift | T-1038 |
| notifications | Launch control icon · y | 398 | 365.5 | shots/notifications-light-pair.png | drift | T-1038 |
| notifications | Plant Intelligence control icon · y | 346 | 417.5 | shots/notifications-light-pair.png | drift | T-1038 |
| notifications | Documents control icon · y | 502 | 469.5 | shots/notifications-light-pair.png | drift | T-1038 |
| notifications | Light mode control · padding | 1px 6px | 0px | shots/notifications-light-pair.png | drift | T-1038 |
| notifications | Dark mode control · padding | 1px 6px | 0px | shots/notifications-light-pair.png | drift | T-1038 |
| notifications | Page title · width | 448.7 | 960.3 | shots/notifications-light-pair.png | drift | T-1038 |
| notifications | All · y | 243.3 | 250.3 | shots/notifications-light-pair.png | drift | T-1037 |
| notifications | Unread · y | 243.3 | 250.3 | shots/notifications-light-pair.png | drift | T-1037 |
| notifications | Unread · width | 89.8 | 101.2 | shots/notifications-light-pair.png | drift | T-1037 |
| tasks | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/tasks-light-pair.png | wiring-only | T-1038 · `TasksScreen` title query |
| tasks | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/tasks-light-pair.png | wiring-only | T-1038 · `TasksScreen` title query |
| tasks | Top action cluster · x | 968.7 | 1018.7 | shots/tasks-light-pair.png | wiring-only | T-1038 · `TasksScreen` title query |
| tasks | Top action cluster · width | 227.5 | 177.5 | shots/tasks-light-pair.png | wiring-only | T-1038 · `TasksScreen` title query |
| tasks | Task filter bar · lines | One row | Two rows from Linked to onward | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Task filter bar · y | 239.3 | 245.3 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Task filter bar · height | 46 | 100 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Task filter bar · gap | 12px | 10px | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Task search field · y | 239.3 | 245.3 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Task search field · height | 40 | 44 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Task search icon · y | 250.3 | 258.3 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Task search input · y | 248.2 | 245.3 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Task search input · height | 22.3 | 44 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Task search input · padding | 1px 2px | 0px | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Type → Category · x | 423 | 773.9 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Type → Category · y | 241.3 | 247.3 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Type → Category · width | 93.2 | 121.6 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Type → Category · height | 36 | 40 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Type → Category value · x | 477.3 | 856.6 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Type → Category value · y | 249.2 | 257.2 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Due chip · x | 528.2 | 368.7 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Due chip · y | 241.3 | 299.3 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Due chip · width | 125.4 | 87 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Due chip · height | 36 | 40 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Due value · x | 576.3 | 416.8 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Due value · y | 249.2 | 309.2 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Due value · width | 63.4 | 24.9 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Sort button · y | 242.3 | 302.3 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Sort button · line-height | 18.85px | 18.5714px | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Sort icon · y | 251.3 | 311.3 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Status chip · origin | No separate chip | (421, 247.3) | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Status chip · width | No separate chip | 224 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Status chip · height | No separate chip | 40 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Status chip · fill | No separate chip | rgb(255, 235, 214) | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Priority chip · origin | No separate chip | (655, 247.3) | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Priority chip · width | No separate chip | 108.9 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Priority chip · height | No separate chip | 40 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Priority chip · fill | No separate chip | rgb(255, 255, 255) | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Linked to chip · origin | No separate chip | (131, 299.3) | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Linked to chip · width | No separate chip | 121.5 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Linked to chip · height | No separate chip | 40 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Linked to chip · fill | No separate chip | rgb(255, 255, 255) | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Team chip · origin | No separate chip | (262.5, 299.3) | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Team chip · width | No separate chip | 96.3 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Team chip · height | No separate chip | 40 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Team chip · fill | No separate chip | rgb(255, 255, 255) | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Status reset | Absent | 32 × 32 inside Status | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Status reset glyph | Absent | 16 × 16 cross | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/tasks-dark-pair.png | wiring-only | T-1038 · `TasksScreen` title query |
| tasks | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/tasks-dark-pair.png | wiring-only | T-1038 · `TasksScreen` title query |
| tasks | Top action cluster · x | 968.7 | 1018.7 | shots/tasks-dark-pair.png | wiring-only | T-1038 · `TasksScreen` title query |
| tasks | Top action cluster · width | 227.5 | 177.5 | shots/tasks-dark-pair.png | wiring-only | T-1038 · `TasksScreen` title query |
| tasks | Task filter bar · lines | One row | Two rows from Linked to onward | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Task filter bar · y | 239.3 | 245.3 | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Task filter bar · height | 46 | 100 | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Task filter bar · gap | 12px | 10px | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Task search field · y | 239.3 | 245.3 | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Task search field · height | 40 | 44 | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Task search icon · y | 250.3 | 258.3 | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Task search input · y | 248.2 | 245.3 | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Task search input · height | 22.3 | 44 | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Task search input · padding | 1px 2px | 0px | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Type → Category · x | 423 | 773.9 | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Type → Category · y | 241.3 | 247.3 | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Type → Category · width | 93.2 | 121.6 | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Type → Category · height | 36 | 40 | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Type → Category · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Type → Category value · x | 477.3 | 856.6 | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Type → Category value · y | 249.2 | 257.2 | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Due chip · x | 528.2 | 368.7 | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Due chip · y | 241.3 | 299.3 | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Due chip · width | 125.4 | 87 | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Due chip · height | 36 | 40 | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Due chip · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Due value · x | 576.3 | 416.8 | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Due value · y | 249.2 | 309.2 | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Due value · width | 63.4 | 24.9 | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Sort button · y | 242.3 | 302.3 | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Sort button · line-height | 18.85px | 18.5714px | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Sort icon · y | 251.3 | 311.3 | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Status chip · origin | No separate chip | (421, 247.3) | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Status chip · width | No separate chip | 224 | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Status chip · height | No separate chip | 40 | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Status chip · fill | No separate chip | rgb(54, 36, 26) | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Priority chip · origin | No separate chip | (655, 247.3) | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Priority chip · width | No separate chip | 108.9 | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Priority chip · height | No separate chip | 40 | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Priority chip · fill | No separate chip | rgb(28, 32, 38) | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Linked to chip · origin | No separate chip | (131, 299.3) | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Linked to chip · width | No separate chip | 121.5 | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Linked to chip · height | No separate chip | 40 | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Linked to chip · fill | No separate chip | rgb(28, 32, 38) | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Team chip · origin | No separate chip | (262.5, 299.3) | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Team chip · width | No separate chip | 96.3 | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Team chip · height | No separate chip | 40 | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Team chip · fill | No separate chip | rgb(28, 32, 38) | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Status reset | Absent | 32 × 32 inside Status | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Status reset glyph | Absent | 16 × 16 cross | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Messages position | Communication · third rail slot | Fourth Main link | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Rail order | Intelligence before Launch | Launch before Intelligence | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Scope count | Mine badge | Count outside tab | shots/tasks-light-pair.png | wiring-only | T-1040 · task `topLevelTotal` |
| tasks | Filter type | Type picker | Category and linked entity | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Due | Active week chip | Any default | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Priority | No visible picker | Separate filter | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Status | No visible chip | Highlighted removable status | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Follow-up alert | Warm gradient and handoff | Separate Follow-ups entry | shots/tasks-light-pair.png | wiring-only | T-1040 · follow-up queue and task `byDue.overdue` |
| tasks | Return comparison | Late calls halve returns | No causal statement | shots/tasks-light-pair.png | not built yet | Deferred · No validated attribution model for this claim |
| tasks | Weekly progress | Ring by work type | Counts by status | shots/tasks-light-pair.png | wiring-only | T-1040 · task category, due date and completion state |
| tasks | Assigned by me | Third scope | Absent | shots/tasks-light-pair.png | not built yet | Deferred · No corresponding assignment-origin filter |
| tasks | Phase checklist | Preview and add panel | Header opens checklist chooser | shots/tasks-light-pair.png | drift | T-1040 |
| tasks | Linked filter | No standalone picker | Linked to before Team | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Team filter | No standalone picker | Dedicated Team picker | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Main · x | 344.8 | 321.5 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Main · width | 490.3 | 586.8 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Main · gap | 2px | normal | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Rail container · y | 325 | 344.5 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Rail container · height | 222 | 170 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Overview control · x | 352.8 | 329.5 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Overview control · line height | 21.75px | 18px | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | People control · x | 445.1 | 421.9 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | People control · line height | 21.75px | 18px | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Meetings control · x | 520.1 | 496.8 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Meetings control · line height | 21.75px | 18px | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Tasks control · x | 611.5 | 684.7 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Tasks control · line height | 21.75px | 18px | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Ministries control · x | 677.1 | 750.4 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Ministries control · line height | 21.75px | 18px | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Wiki control · x | 771.8 | 845 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Wiki control · line height | 21.75px | 18px | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Launch control · y | 387 | 354.5 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Plant Intelligence control · y | 335 | 406.5 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Documents control · y | 491 | 458.5 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Notifications control · padding | 1px 6px | 0px | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Guide control · padding | 1px 6px | 0px | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Send feedback control · padding | 1px 6px | 0px | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Page title · weight | 500 | 400 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | First content surface · height | 943.3 | 336.4 | shots/tasks-light-pair.png | drift | T-1037 |
| tasks | First content surface · padding | 20px 18px | 26px 18px | shots/tasks-light-pair.png | drift | T-1037 |
| tasks | First content surface · gap | normal | 8px | shots/tasks-light-pair.png | drift | T-1037 |
| tasks | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/tasks-dark-pair.png | drift | T-1038 |
| tasks | Launch control icon · y | 398 | 365.5 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Plant Intelligence control icon · y | 346 | 417.5 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Documents control icon · y | 502 | 469.5 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Light mode control · padding | 1px 6px | 0px | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Dark mode control · padding | 1px 6px | 0px | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Page title · width | 306 | 704.5 | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Mine · x | 999.1 | 838.5 | shots/tasks-light-pair.png | drift | T-1037 |
| tasks | Mine · width | 78.5 | 59.8 | shots/tasks-light-pair.png | drift | T-1037 |
| tasks | All · x | 1214.4 | 900.3 | shots/tasks-light-pair.png | drift | T-1037 |
| selected | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/selected-light-pair.png | wiring-only | T-1038 · `TasksScreen` title query |
| selected | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/selected-light-pair.png | wiring-only | T-1038 · `TasksScreen` title query |
| selected | Top action cluster · x | 968.7 | 1018.7 | shots/selected-light-pair.png | wiring-only | T-1038 · `TasksScreen` title query |
| selected | Top action cluster · width | 227.5 | 177.5 | shots/selected-light-pair.png | wiring-only | T-1038 · `TasksScreen` title query |
| selected | Task filter bar · lines | One row | Two rows from Linked to onward | shots/selected-light-pair.png | drift | T-1038 |
| selected | Task filter bar · y | 239.3 | 245.3 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Task filter bar · height | 46 | 100 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Task filter bar · gap | 12px | 10px | shots/selected-light-pair.png | drift | T-1038 |
| selected | Task search field · y | 239.3 | 245.3 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Task search field · height | 40 | 44 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Task search icon · y | 250.3 | 258.3 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Task search input · y | 248.2 | 245.3 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Task search input · height | 22.3 | 44 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Task search input · padding | 1px 2px | 0px | shots/selected-light-pair.png | drift | T-1038 |
| selected | Type → Category · x | 423 | 773.9 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Type → Category · y | 241.3 | 247.3 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Type → Category · width | 93.2 | 121.6 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Type → Category · height | 36 | 40 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Type → Category value · x | 477.3 | 856.6 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Type → Category value · y | 249.2 | 257.2 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Due chip · x | 528.2 | 368.7 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Due chip · y | 241.3 | 299.3 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Due chip · width | 125.4 | 87 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Due chip · height | 36 | 40 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Due value · x | 576.3 | 416.8 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Due value · y | 249.2 | 309.2 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Due value · width | 63.4 | 24.9 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Sort button · y | 242.3 | 302.3 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Sort button · line-height | 18.85px | 18.5714px | shots/selected-light-pair.png | drift | T-1038 |
| selected | Sort icon · y | 251.3 | 311.3 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Status chip · origin | No separate chip | (421, 247.3) | shots/selected-light-pair.png | drift | T-1038 |
| selected | Status chip · width | No separate chip | 224 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Status chip · height | No separate chip | 40 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Status chip · fill | No separate chip | rgb(255, 235, 214) | shots/selected-light-pair.png | drift | T-1038 |
| selected | Priority chip · origin | No separate chip | (655, 247.3) | shots/selected-light-pair.png | drift | T-1038 |
| selected | Priority chip · width | No separate chip | 108.9 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Priority chip · height | No separate chip | 40 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Priority chip · fill | No separate chip | rgb(255, 255, 255) | shots/selected-light-pair.png | drift | T-1038 |
| selected | Linked to chip · origin | No separate chip | (131, 299.3) | shots/selected-light-pair.png | drift | T-1038 |
| selected | Linked to chip · width | No separate chip | 121.5 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Linked to chip · height | No separate chip | 40 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Linked to chip · fill | No separate chip | rgb(255, 255, 255) | shots/selected-light-pair.png | drift | T-1038 |
| selected | Team chip · origin | No separate chip | (262.5, 299.3) | shots/selected-light-pair.png | drift | T-1038 |
| selected | Team chip · width | No separate chip | 96.3 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Team chip · height | No separate chip | 40 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Team chip · fill | No separate chip | rgb(255, 255, 255) | shots/selected-light-pair.png | drift | T-1038 |
| selected | Status reset | Absent | 32 × 32 inside Status | shots/selected-light-pair.png | drift | T-1038 |
| selected | Status reset glyph | Absent | 16 × 16 cross | shots/selected-light-pair.png | drift | T-1038 |
| selected | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/selected-dark-pair.png | wiring-only | T-1038 · `TasksScreen` title query |
| selected | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/selected-dark-pair.png | wiring-only | T-1038 · `TasksScreen` title query |
| selected | Top action cluster · x | 968.7 | 1018.7 | shots/selected-dark-pair.png | wiring-only | T-1038 · `TasksScreen` title query |
| selected | Top action cluster · width | 227.5 | 177.5 | shots/selected-dark-pair.png | wiring-only | T-1038 · `TasksScreen` title query |
| selected | Task filter bar · lines | One row | Two rows from Linked to onward | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Task filter bar · y | 239.3 | 245.3 | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Task filter bar · height | 46 | 100 | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Task filter bar · gap | 12px | 10px | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Task search field · y | 239.3 | 245.3 | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Task search field · height | 40 | 44 | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Task search icon · y | 250.3 | 258.3 | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Task search input · y | 248.2 | 245.3 | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Task search input · height | 22.3 | 44 | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Task search input · padding | 1px 2px | 0px | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Type → Category · x | 423 | 773.9 | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Type → Category · y | 241.3 | 247.3 | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Type → Category · width | 93.2 | 121.6 | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Type → Category · height | 36 | 40 | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Type → Category · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Type → Category value · x | 477.3 | 856.6 | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Type → Category value · y | 249.2 | 257.2 | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Due chip · x | 528.2 | 368.7 | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Due chip · y | 241.3 | 299.3 | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Due chip · width | 125.4 | 87 | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Due chip · height | 36 | 40 | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Due chip · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Due value · x | 576.3 | 416.8 | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Due value · y | 249.2 | 309.2 | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Due value · width | 63.4 | 24.9 | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Sort button · y | 242.3 | 302.3 | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Sort button · line-height | 18.85px | 18.5714px | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Sort icon · y | 251.3 | 311.3 | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Status chip · origin | No separate chip | (421, 247.3) | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Status chip · width | No separate chip | 224 | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Status chip · height | No separate chip | 40 | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Status chip · fill | No separate chip | rgb(54, 36, 26) | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Priority chip · origin | No separate chip | (655, 247.3) | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Priority chip · width | No separate chip | 108.9 | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Priority chip · height | No separate chip | 40 | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Priority chip · fill | No separate chip | rgb(28, 32, 38) | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Linked to chip · origin | No separate chip | (131, 299.3) | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Linked to chip · width | No separate chip | 121.5 | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Linked to chip · height | No separate chip | 40 | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Linked to chip · fill | No separate chip | rgb(28, 32, 38) | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Team chip · origin | No separate chip | (262.5, 299.3) | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Team chip · width | No separate chip | 96.3 | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Team chip · height | No separate chip | 40 | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Team chip · fill | No separate chip | rgb(28, 32, 38) | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Status reset | Absent | 32 × 32 inside Status | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Status reset glyph | Absent | 16 × 16 cross | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Messages position | Communication · third rail slot | Fourth Main link | shots/selected-light-pair.png | drift | T-1038 |
| selected | Rail order | Intelligence before Launch | Launch before Intelligence | shots/selected-light-pair.png | drift | T-1038 |
| selected | Scope count | Mine badge | Count outside tab | shots/selected-light-pair.png | wiring-only | T-1040 · task `topLevelTotal` |
| selected | Filter type | Type picker | Category and linked entity | shots/selected-light-pair.png | drift | T-1038 |
| selected | Due | Active week chip | Any default | shots/selected-light-pair.png | drift | T-1038 |
| selected | Priority | No visible picker | Separate filter | shots/selected-light-pair.png | drift | T-1038 |
| selected | Status | No visible chip | Highlighted removable status | shots/selected-light-pair.png | drift | T-1038 |
| selected | Follow-up alert | Warm gradient and handoff | Separate Follow-ups entry | shots/selected-light-pair.png | wiring-only | T-1040 · follow-up queue and task `byDue.overdue` |
| selected | Return comparison | Late calls halve returns | No causal statement | shots/selected-light-pair.png | not built yet | Deferred · No validated attribution model for this claim |
| selected | Weekly progress | Ring by work type | Counts by status | shots/selected-light-pair.png | wiring-only | T-1040 · task category, due date and completion state |
| selected | Assigned by me | Third scope | Absent | shots/selected-light-pair.png | not built yet | Deferred · No corresponding assignment-origin filter |
| selected | Phase checklist | Preview and add panel | Header opens checklist chooser | shots/selected-light-pair.png | drift | T-1040 |
| selected | Linked filter | No standalone picker | Linked to before Team | shots/selected-light-pair.png | drift | T-1038 |
| selected | Team filter | No standalone picker | Dedicated Team picker | shots/selected-light-pair.png | drift | T-1038 |
| selected | Main · x | 344.8 | 321.5 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Main · width | 490.3 | 586.8 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Main · gap | 2px | normal | shots/selected-light-pair.png | drift | T-1038 |
| selected | Rail container · y | 325 | 344.5 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Rail container · height | 222 | 170 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Overview control · x | 352.8 | 329.5 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Overview control · line height | 21.75px | 18px | shots/selected-light-pair.png | drift | T-1038 |
| selected | People control · x | 445.1 | 421.9 | shots/selected-light-pair.png | drift | T-1038 |
| selected | People control · line height | 21.75px | 18px | shots/selected-light-pair.png | drift | T-1038 |
| selected | Meetings control · x | 520.1 | 496.8 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Meetings control · line height | 21.75px | 18px | shots/selected-light-pair.png | drift | T-1038 |
| selected | Tasks control · x | 611.5 | 684.7 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Tasks control · line height | 21.75px | 18px | shots/selected-light-pair.png | drift | T-1038 |
| selected | Ministries control · x | 677.1 | 750.4 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Ministries control · line height | 21.75px | 18px | shots/selected-light-pair.png | drift | T-1038 |
| selected | Wiki control · x | 771.8 | 845 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Wiki control · line height | 21.75px | 18px | shots/selected-light-pair.png | drift | T-1038 |
| selected | Launch control · y | 387 | 354.5 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Plant Intelligence control · y | 335 | 406.5 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Documents control · y | 491 | 458.5 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Notifications control · padding | 1px 6px | 0px | shots/selected-light-pair.png | drift | T-1038 |
| selected | Guide control · padding | 1px 6px | 0px | shots/selected-light-pair.png | drift | T-1038 |
| selected | Send feedback control · padding | 1px 6px | 0px | shots/selected-light-pair.png | drift | T-1038 |
| selected | Page title · weight | 500 | 400 | shots/selected-light-pair.png | drift | T-1038 |
| selected | First content surface · height | 943.3 | 412.4 | shots/selected-light-pair.png | drift | T-1037 |
| selected | First content surface · padding | 20px 18px | 26px 18px | shots/selected-light-pair.png | drift | T-1037 |
| selected | First content surface · gap | normal | 8px | shots/selected-light-pair.png | drift | T-1037 |
| selected | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/selected-dark-pair.png | drift | T-1038 |
| selected | Launch control icon · y | 398 | 365.5 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Plant Intelligence control icon · y | 346 | 417.5 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Documents control icon · y | 502 | 469.5 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Light mode control · padding | 1px 6px | 0px | shots/selected-light-pair.png | drift | T-1038 |
| selected | Dark mode control · padding | 1px 6px | 0px | shots/selected-light-pair.png | drift | T-1038 |
| selected | Page title · width | 306 | 704.5 | shots/selected-light-pair.png | drift | T-1038 |
| selected | Mine · x | 999.1 | 838.5 | shots/selected-light-pair.png | drift | T-1037 |
| selected | Mine · width | 78.5 | 59.8 | shots/selected-light-pair.png | drift | T-1037 |
| selected | All · x | 1214.4 | 900.3 | shots/selected-light-pair.png | drift | T-1037 |
| ministries | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/ministries-light-pair.png | not built yet | Deferred · No page search target for this view |
| ministries | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/ministries-light-pair.png | not built yet | Deferred · No page search target for this view |
| ministries | Top action cluster · x | 968.7 | 1018.7 | shots/ministries-light-pair.png | not built yet | Deferred · No page search target for this view |
| ministries | Top action cluster · width | 227.5 | 177.5 | shots/ministries-light-pair.png | not built yet | Deferred · No page search target for this view |
| ministries | Worship card · x | 368.6 | 106 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Worship card · y | 519.9 | 399.2 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Worship card · width | 242.6 | 245.8 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Worship card · height | 307.5 | 209.7 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Worship card · padding | 20px 22px | 20px | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Worship icon row · x | 391.6 | 127 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Worship icon row · y | 540.9 | 420.2 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Worship icon row · width | 196.6 | 203.8 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Worship icon row · height | 48 | 44 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Worship icon tile · x | 391.6 | 127 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Worship icon tile · y | 540.9 | 420.2 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Worship icon tile · width | 48 | 44 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Worship icon tile · height | 48 | 44 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Worship icon tile · fill | rgb(202, 251, 220) | rgb(237, 240, 244) | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Worship icon tile · ink | rgb(11, 92, 56) | rgb(52, 56, 67) | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Worship glyph · x | 404.6 | 139 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Worship glyph · y | 553.9 | 432.2 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Worship glyph · width | 22 | 20 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Worship glyph · height | 22 | 20 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Worship glyph · ink | rgb(11, 92, 56) | rgb(52, 56, 67) | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Worship status · x | 516.4 | 254.7 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Worship status · y | 553.9 | 420.2 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Worship status · width | 71.8 | 76.1 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Worship status · line-height | 17.4px | 16px | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Worship title box · x | 391.6 | 127 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Worship title box · y | 604.9 | 480.2 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Worship title box · width | 196.6 | 203.8 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Worship title box · height | 21.6 | 26.1 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Worship leader row · x | 391.6 | 127 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Worship leader row · y | 634.5 | 514.3 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Worship leader row · width | 196.6 | 203.8 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Worship title · line-height | 21.6px | 26.1px | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Worship title · tracking | -0.36px | -0.18px | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Worship status alignment | Centered with icon | Top aligned with icon | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Worship status dot | Staffed green | Forming blue in this fixture | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Worship Roles meter | Progress track | Absent from card | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Worship Training meter | Progress track | Absent from card | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Worship serving total | No serving count | Bottom row | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Hospitality card · x | 631.2 | 629.6 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Hospitality card · y | 519.9 | 399.2 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Hospitality card · width | 242.6 | 245.8 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Hospitality card · height | 307.5 | 209.7 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Hospitality card · padding | 20px 22px | 20px | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Hospitality icon row · x | 654.2 | 650.6 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Hospitality icon row · y | 540.9 | 420.2 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Hospitality icon row · width | 196.6 | 203.8 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Hospitality icon row · height | 48 | 44 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Hospitality icon tile · x | 654.2 | 650.6 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Hospitality icon tile · y | 540.9 | 420.2 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Hospitality icon tile · width | 48 | 44 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Hospitality icon tile · height | 48 | 44 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Hospitality icon tile · fill | rgb(230, 239, 249) | rgb(237, 240, 244) | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Hospitality icon tile · ink | rgb(42, 98, 150) | rgb(52, 56, 67) | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Hospitality glyph · x | 667.2 | 662.6 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Hospitality glyph · y | 553.9 | 432.2 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Hospitality glyph · width | 22 | 20 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Hospitality glyph · height | 22 | 20 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Hospitality glyph · ink | rgb(42, 98, 150) | rgb(52, 56, 67) | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Hospitality status · x | 779 | 778.3 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Hospitality status · y | 553.9 | 420.2 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Hospitality status · width | 71.8 | 76.1 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Hospitality status · line-height | 17.4px | 16px | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Hospitality title box · x | 654.2 | 650.6 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Hospitality title box · y | 604.9 | 480.2 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Hospitality title box · width | 196.6 | 203.8 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Hospitality title box · height | 21.6 | 26.1 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Hospitality leader row · x | 654.2 | 650.6 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Hospitality leader row · y | 634.5 | 514.3 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Hospitality leader row · width | 196.6 | 203.8 | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Hospitality title · line-height | 21.6px | 26.1px | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Hospitality title · tracking | -0.36px | -0.18px | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Hospitality status alignment | Centered with icon | Top aligned with icon | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Hospitality status dot | Staffed green | Forming blue in this fixture | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Hospitality Roles meter | Progress track | Absent from card | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Hospitality Training meter | Progress track | Absent from card | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Hospitality serving total | No serving count | Bottom row | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/ministries-dark-pair.png | not built yet | Deferred · No page search target for this view |
| ministries | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/ministries-dark-pair.png | not built yet | Deferred · No page search target for this view |
| ministries | Top action cluster · x | 968.7 | 1018.7 | shots/ministries-dark-pair.png | not built yet | Deferred · No page search target for this view |
| ministries | Top action cluster · width | 227.5 | 177.5 | shots/ministries-dark-pair.png | not built yet | Deferred · No page search target for this view |
| ministries | Worship card · x | 368.6 | 106 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Worship card · y | 519.9 | 399.2 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Worship card · width | 242.6 | 245.8 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Worship card · height | 307.5 | 209.7 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Worship card · padding | 20px 22px | 20px | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Worship icon row · x | 391.6 | 127 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Worship icon row · y | 540.9 | 420.2 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Worship icon row · width | 196.6 | 203.8 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Worship icon row · height | 48 | 44 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Worship icon tile · x | 391.6 | 127 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Worship icon tile · y | 540.9 | 420.2 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Worship icon tile · width | 48 | 44 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Worship icon tile · height | 48 | 44 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Worship icon tile · fill | rgb(17, 49, 32) | rgb(33, 38, 45) | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Worship icon tile · ink | rgb(178, 247, 205) | rgb(205, 210, 218) | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Worship glyph · x | 404.6 | 139 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Worship glyph · y | 553.9 | 432.2 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Worship glyph · width | 22 | 20 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Worship glyph · height | 22 | 20 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Worship glyph · ink | rgb(178, 247, 205) | rgb(205, 210, 218) | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Worship status · x | 516.4 | 254.7 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Worship status · y | 553.9 | 420.2 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Worship status · width | 71.8 | 76.1 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Worship status · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Worship status · line-height | 17.4px | 16px | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Worship title box · x | 391.6 | 127 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Worship title box · y | 604.9 | 480.2 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Worship title box · width | 196.6 | 203.8 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Worship title box · height | 21.6 | 26.1 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Worship leader row · x | 391.6 | 127 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Worship leader row · y | 634.5 | 514.3 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Worship leader row · width | 196.6 | 203.8 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Worship title · line-height | 21.6px | 26.1px | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Worship title · tracking | -0.36px | -0.18px | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Worship status alignment | Centered with icon | Top aligned with icon | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Worship status dot | Staffed green | Forming blue in this fixture | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Worship Roles meter | Progress track | Absent from card | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Worship Training meter | Progress track | Absent from card | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Worship serving total | No serving count | Bottom row | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Hospitality card · x | 631.2 | 629.6 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Hospitality card · y | 519.9 | 399.2 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Hospitality card · width | 242.6 | 245.8 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Hospitality card · height | 307.5 | 209.7 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Hospitality card · padding | 20px 22px | 20px | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Hospitality icon row · x | 654.2 | 650.6 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Hospitality icon row · y | 540.9 | 420.2 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Hospitality icon row · width | 196.6 | 203.8 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Hospitality icon row · height | 48 | 44 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Hospitality icon tile · x | 654.2 | 650.6 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Hospitality icon tile · y | 540.9 | 420.2 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Hospitality icon tile · width | 48 | 44 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Hospitality icon tile · height | 48 | 44 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Hospitality icon tile · fill | rgb(27, 41, 55) | rgb(33, 38, 45) | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Hospitality icon tile · ink | rgb(179, 207, 237) | rgb(205, 210, 218) | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Hospitality glyph · x | 667.2 | 662.6 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Hospitality glyph · y | 553.9 | 432.2 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Hospitality glyph · width | 22 | 20 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Hospitality glyph · height | 22 | 20 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Hospitality glyph · ink | rgb(179, 207, 237) | rgb(205, 210, 218) | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Hospitality status · x | 779 | 778.3 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Hospitality status · y | 553.9 | 420.2 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Hospitality status · width | 71.8 | 76.1 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Hospitality status · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Hospitality status · line-height | 17.4px | 16px | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Hospitality title box · x | 654.2 | 650.6 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Hospitality title box · y | 604.9 | 480.2 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Hospitality title box · width | 196.6 | 203.8 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Hospitality title box · height | 21.6 | 26.1 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Hospitality leader row · x | 654.2 | 650.6 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Hospitality leader row · y | 634.5 | 514.3 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Hospitality leader row · width | 196.6 | 203.8 | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Hospitality title · line-height | 21.6px | 26.1px | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Hospitality title · tracking | -0.36px | -0.18px | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Hospitality status alignment | Centered with icon | Top aligned with icon | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Hospitality status dot | Staffed green | Forming blue in this fixture | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Hospitality Roles meter | Progress track | Absent from card | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Hospitality Training meter | Progress track | Absent from card | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Hospitality serving total | No serving count | Bottom row | shots/ministries-dark-pair.png | drift | T-1040 |
| ministries | Messages position | Communication · third rail slot | Fourth Main link | shots/ministries-light-pair.png | drift | T-1038 |
| ministries | Rail order | Intelligence before Launch | Launch before Intelligence | shots/ministries-light-pair.png | drift | T-1038 |
| ministries | Mode | Teams and Org chart | Ministries and Organization view | shots/ministries-light-pair.png | drift | T-1038 |
| ministries | Roles | Fraction and progress track | Single count without denominator | shots/ministries-light-pair.png | wiring-only | T-1040 · role list and `activeCount` |
| ministries | Health | Three progress rings | Leader and role totals | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Training | Progress per card | Absent from tiles | shots/ministries-light-pair.png | wiring-only | T-1040 · team training program attendance |
| ministries | Leader gaps | Large action panel with candidate names | Shorter leaderless list | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Candidates | Suggested skilled people | No suggestion in panel | shots/ministries-light-pair.png | wiring-only | T-1040 · `personMatch.skills` and `leaderCandidates` |
| ministries | Card footer | Role and training meters | Serving head count | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Create affordance | New ministry only | Set up from templates also visible | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Main · x | 344.8 | 321.5 | shots/ministries-light-pair.png | drift | T-1038 |
| ministries | Main · width | 490.3 | 586.8 | shots/ministries-light-pair.png | drift | T-1038 |
| ministries | Main · gap | 2px | normal | shots/ministries-light-pair.png | drift | T-1038 |
| ministries | Rail container · y | 325 | 344.5 | shots/ministries-light-pair.png | drift | T-1038 |
| ministries | Rail container · height | 222 | 170 | shots/ministries-light-pair.png | drift | T-1038 |
| ministries | Overview control · x | 352.8 | 329.5 | shots/ministries-light-pair.png | drift | T-1038 |
| ministries | Overview control · line height | 21.75px | 18px | shots/ministries-light-pair.png | drift | T-1038 |
| ministries | People control · x | 445.1 | 421.9 | shots/ministries-light-pair.png | drift | T-1038 |
| ministries | People control · line height | 21.75px | 18px | shots/ministries-light-pair.png | drift | T-1038 |
| ministries | Meetings control · x | 520.1 | 496.8 | shots/ministries-light-pair.png | drift | T-1038 |
| ministries | Meetings control · line height | 21.75px | 18px | shots/ministries-light-pair.png | drift | T-1038 |
| ministries | Tasks control · x | 611.5 | 684.7 | shots/ministries-light-pair.png | drift | T-1038 |
| ministries | Tasks control · line height | 21.75px | 18px | shots/ministries-light-pair.png | drift | T-1038 |
| ministries | Ministries control · x | 677.1 | 750.4 | shots/ministries-light-pair.png | drift | T-1038 |
| ministries | Ministries control · line height | 21.75px | 18px | shots/ministries-light-pair.png | drift | T-1038 |
| ministries | Wiki control · x | 771.8 | 845 | shots/ministries-light-pair.png | drift | T-1038 |
| ministries | Wiki control · line height | 21.75px | 18px | shots/ministries-light-pair.png | drift | T-1038 |
| ministries | Launch control · y | 387 | 354.5 | shots/ministries-light-pair.png | drift | T-1038 |
| ministries | Plant Intelligence control · y | 335 | 406.5 | shots/ministries-light-pair.png | drift | T-1038 |
| ministries | Documents control · y | 491 | 458.5 | shots/ministries-light-pair.png | drift | T-1038 |
| ministries | Notifications control · padding | 1px 6px | 0px | shots/ministries-light-pair.png | drift | T-1038 |
| ministries | Guide control · padding | 1px 6px | 0px | shots/ministries-light-pair.png | drift | T-1038 |
| ministries | Send feedback control · padding | 1px 6px | 0px | shots/ministries-light-pair.png | drift | T-1038 |
| ministries | Page title · weight | 500 | 400 | shots/ministries-light-pair.png | drift | T-1038 |
| ministries | First content surface · width | 404.2 | 397.8 | shots/ministries-light-pair.png | drift | T-1037 |
| ministries | First content surface · height | 281.6 | 160.9 | shots/ministries-light-pair.png | drift | T-1037 |
| ministries | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/ministries-dark-pair.png | drift | T-1038 |
| ministries | Launch control icon · y | 398 | 365.5 | shots/ministries-light-pair.png | drift | T-1038 |
| ministries | Plant Intelligence control icon · y | 346 | 417.5 | shots/ministries-light-pair.png | drift | T-1038 |
| ministries | Documents control icon · y | 502 | 469.5 | shots/ministries-light-pair.png | drift | T-1038 |
| ministries | Light mode control · padding | 1px 6px | 0px | shots/ministries-light-pair.png | drift | T-1038 |
| ministries | Dark mode control · padding | 1px 6px | 0px | shots/ministries-light-pair.png | drift | T-1038 |
| ministries | Page title · width | 394.2 | 584 | shots/ministries-light-pair.png | drift | T-1038 |
| team | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/team-light-pair.png | not built yet | Deferred · No page search target for this view |
| team | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/team-light-pair.png | not built yet | Deferred · No page search target for this view |
| team | Top action cluster · x | 968.7 | 1018.7 | shots/team-light-pair.png | not built yet | Deferred · No page search target for this view |
| team | Top action cluster · width | 227.5 | 177.5 | shots/team-light-pair.png | not built yet | Deferred · No page search target for this view |
| team | Team icon tile · y | 142.2 | 138.3 | shots/team-light-pair.png | drift | T-1038 |
| team | Team icon tile · width | 64 | 44 | shots/team-light-pair.png | drift | T-1038 |
| team | Team icon tile · height | 64 | 44 | shots/team-light-pair.png | drift | T-1038 |
| team | Team icon tile · fill | rgb(202, 251, 220) | rgb(237, 240, 244) | shots/team-light-pair.png | drift | T-1038 |
| team | Team icon tile · ink | rgb(11, 92, 56) | rgb(52, 56, 67) | shots/team-light-pair.png | drift | T-1038 |
| team | Team glyph · x | 124 | 118 | shots/team-light-pair.png | drift | T-1038 |
| team | Team glyph · y | 160.2 | 150.3 | shots/team-light-pair.png | drift | T-1038 |
| team | Team glyph · width | 28 | 20 | shots/team-light-pair.png | drift | T-1038 |
| team | Team glyph · height | 28 | 20 | shots/team-light-pair.png | drift | T-1038 |
| team | Team glyph · ink | rgb(11, 92, 56) | rgb(52, 56, 67) | shots/team-light-pair.png | drift | T-1038 |
| team | Title text · x | 186 | 166 | shots/team-light-pair.png | drift | T-1038 |
| team | Title text · y | 138.3 | 139.3 | shots/team-light-pair.png | drift | T-1038 |
| team | Title text · weight | 500 | 400 | shots/team-light-pair.png | drift | T-1038 |
| team | Team status · x | 338.6 | 106 | shots/team-light-pair.png | drift | T-1038 |
| team | Team status · y | 145.3 | 190.3 | shots/team-light-pair.png | drift | T-1038 |
| team | Team status · width | 81.1 | 76.1 | shots/team-light-pair.png | drift | T-1038 |
| team | Team status · height | 28 | 22 | shots/team-light-pair.png | drift | T-1038 |
| team | Team status · size | 13px | 12px | shots/team-light-pair.png | drift | T-1038 |
| team | Team status · line-height | 18.85px | 16px | shots/team-light-pair.png | drift | T-1038 |
| team | Team status row | Beside title | Before description on next line | shots/team-light-pair.png | drift | T-1038 |
| team | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/team-dark-pair.png | not built yet | Deferred · No page search target for this view |
| team | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/team-dark-pair.png | not built yet | Deferred · No page search target for this view |
| team | Top action cluster · x | 968.7 | 1018.7 | shots/team-dark-pair.png | not built yet | Deferred · No page search target for this view |
| team | Top action cluster · width | 227.5 | 177.5 | shots/team-dark-pair.png | not built yet | Deferred · No page search target for this view |
| team | Team icon tile · y | 142.2 | 138.3 | shots/team-dark-pair.png | drift | T-1038 |
| team | Team icon tile · width | 64 | 44 | shots/team-dark-pair.png | drift | T-1038 |
| team | Team icon tile · height | 64 | 44 | shots/team-dark-pair.png | drift | T-1038 |
| team | Team icon tile · fill | rgb(17, 49, 32) | rgb(33, 38, 45) | shots/team-dark-pair.png | drift | T-1038 |
| team | Team icon tile · ink | rgb(178, 247, 205) | rgb(205, 210, 218) | shots/team-dark-pair.png | drift | T-1038 |
| team | Team glyph · x | 124 | 118 | shots/team-dark-pair.png | drift | T-1038 |
| team | Team glyph · y | 160.2 | 150.3 | shots/team-dark-pair.png | drift | T-1038 |
| team | Team glyph · width | 28 | 20 | shots/team-dark-pair.png | drift | T-1038 |
| team | Team glyph · height | 28 | 20 | shots/team-dark-pair.png | drift | T-1038 |
| team | Team glyph · ink | rgb(178, 247, 205) | rgb(205, 210, 218) | shots/team-dark-pair.png | drift | T-1038 |
| team | Title text · x | 186 | 166 | shots/team-dark-pair.png | drift | T-1038 |
| team | Title text · y | 138.3 | 139.3 | shots/team-dark-pair.png | drift | T-1038 |
| team | Title text · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/team-dark-pair.png | drift | T-1038 |
| team | Title text · weight | 500 | 400 | shots/team-dark-pair.png | drift | T-1038 |
| team | Team status · x | 338.6 | 106 | shots/team-dark-pair.png | drift | T-1038 |
| team | Team status · y | 145.3 | 190.3 | shots/team-dark-pair.png | drift | T-1038 |
| team | Team status · width | 81.1 | 76.1 | shots/team-dark-pair.png | drift | T-1038 |
| team | Team status · height | 28 | 22 | shots/team-dark-pair.png | drift | T-1038 |
| team | Team status · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/team-dark-pair.png | drift | T-1038 |
| team | Team status · size | 13px | 12px | shots/team-dark-pair.png | drift | T-1038 |
| team | Team status · line-height | 18.85px | 16px | shots/team-dark-pair.png | drift | T-1038 |
| team | Team status row | Beside title | Before description on next line | shots/team-dark-pair.png | drift | T-1038 |
| team | Messages position | Communication · third rail slot | Fourth Main link | shots/team-light-pair.png | drift | T-1038 |
| team | Rail order | Intelligence before Launch | Launch before Intelligence | shots/team-light-pair.png | drift | T-1038 |
| team | Identity | Large tinted music icon | Smaller neutral mark | shots/team-light-pair.png | drift | T-1037 |
| team | Leader | Inline below title | Separate right panel | shots/team-light-pair.png | drift | T-1040 |
| team | Tabs | Meetings | Right meeting card | shots/team-light-pair.png | drift | T-1040 |
| team | Chart | Tab | Organization card | shots/team-light-pair.png | drift | T-1040 |
| team | People | Integrated role assignments | Separate tab | shots/team-light-pair.png | drift | T-1040 |
| team | History | No tab | Separate tab | shots/team-light-pair.png | drift | T-1040 |
| team | Training | Matrix below roles | Separate Training tab | shots/team-light-pair.png | drift | T-1040 |
| team | Team health | Rings in sidebar | Leader and Meetings panels | shots/team-light-pair.png | drift | T-1040 |
| team | Responsibilities | Sidebar list | Separate tab | shots/team-light-pair.png | drift | T-1040 |
| team | Documents | No upper sidebar link | Dedicated panel | shots/team-light-pair.png | drift | T-1040 |
| team | Ministry glyph | 28px | 20px | shots/team-light-pair.png | drift | T-1037 |
| team | Main · x | 344.8 | 321.5 | shots/team-light-pair.png | drift | T-1038 |
| team | Main · width | 490.3 | 586.8 | shots/team-light-pair.png | drift | T-1038 |
| team | Main · gap | 2px | normal | shots/team-light-pair.png | drift | T-1038 |
| team | Rail container · y | 325 | 344.5 | shots/team-light-pair.png | drift | T-1038 |
| team | Rail container · height | 222 | 170 | shots/team-light-pair.png | drift | T-1038 |
| team | Overview control · x | 352.8 | 329.5 | shots/team-light-pair.png | drift | T-1038 |
| team | Overview control · line height | 21.75px | 18px | shots/team-light-pair.png | drift | T-1038 |
| team | People control · x | 445.1 | 421.9 | shots/team-light-pair.png | drift | T-1038 |
| team | People control · line height | 21.75px | 18px | shots/team-light-pair.png | drift | T-1038 |
| team | Meetings control · x | 520.1 | 496.8 | shots/team-light-pair.png | drift | T-1038 |
| team | Meetings control · line height | 21.75px | 18px | shots/team-light-pair.png | drift | T-1038 |
| team | Tasks control · x | 611.5 | 684.7 | shots/team-light-pair.png | drift | T-1038 |
| team | Tasks control · line height | 21.75px | 18px | shots/team-light-pair.png | drift | T-1038 |
| team | Ministries control · x | 677.1 | 750.4 | shots/team-light-pair.png | drift | T-1038 |
| team | Ministries control · line height | 21.75px | 18px | shots/team-light-pair.png | drift | T-1038 |
| team | Wiki control · x | 771.8 | 845 | shots/team-light-pair.png | drift | T-1038 |
| team | Wiki control · line height | 21.75px | 18px | shots/team-light-pair.png | drift | T-1038 |
| team | Launch control · y | 387 | 354.5 | shots/team-light-pair.png | drift | T-1038 |
| team | Plant Intelligence control · y | 335 | 406.5 | shots/team-light-pair.png | drift | T-1038 |
| team | Documents control · y | 491 | 458.5 | shots/team-light-pair.png | drift | T-1038 |
| team | Notifications control · padding | 1px 6px | 0px | shots/team-light-pair.png | drift | T-1038 |
| team | Guide control · padding | 1px 6px | 0px | shots/team-light-pair.png | drift | T-1038 |
| team | Send feedback control · padding | 1px 6px | 0px | shots/team-light-pair.png | drift | T-1038 |
| team | Page title · x | 186 | 106 | shots/team-light-pair.png | drift | T-1038 |
| team | Page title · height | 42 | 44 | shots/team-light-pair.png | drift | T-1038 |
| team | Page title · weight | 500 | 400 | shots/team-light-pair.png | drift | T-1038 |
| team | Breadcrumb chevron · y | 111.1 | 110.1 | shots/team-light-pair.png | drift | T-1037 |
| team | Breadcrumb chevron · width | 14 | 16 | shots/team-light-pair.png | drift | T-1037 |
| team | Breadcrumb chevron · height | 14 | 16 | shots/team-light-pair.png | drift | T-1037 |
| team | Training · x | 364.9 | 435.4 | shots/team-light-pair.png | drift | T-1037 |
| team | Training · y | 236 | 242.3 | shots/team-light-pair.png | drift | T-1037 |
| team | Training · height | 33.8 | 34 | shots/team-light-pair.png | drift | T-1037 |
| team | First content surface · y | 292.8 | 300.3 | shots/team-light-pair.png | drift | T-1037 |
| team | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/team-dark-pair.png | drift | T-1038 |
| team | Launch control icon · y | 398 | 365.5 | shots/team-light-pair.png | drift | T-1038 |
| team | Plant Intelligence control icon · y | 346 | 417.5 | shots/team-light-pair.png | drift | T-1038 |
| team | Documents control icon · y | 502 | 469.5 | shots/team-light-pair.png | drift | T-1038 |
| team | Light mode control · padding | 1px 6px | 0px | shots/team-light-pair.png | drift | T-1038 |
| team | Dark mode control · padding | 1px 6px | 0px | shots/team-light-pair.png | drift | T-1038 |
| team | Page title · width | 140.6 | 916.4 | shots/team-light-pair.png | drift | T-1038 |
| team | Plan team meeting · x | 1040.8 | 1098.4 | shots/team-light-pair.png | drift | T-1037 |
| team | Plan team meeting · y | 152.2 | 711.8 | shots/team-light-pair.png | drift | T-1037 |
| team | Plan team meeting · width | 193.7 | 162.3 | shots/team-light-pair.png | drift | T-1037 |
| team | Plan team meeting · height | 44 | 34 | shots/team-light-pair.png | drift | T-1037 |
| team | Plan team meeting · size | 15px | 13px | shots/team-light-pair.png | drift | T-1037 |
| team | Plan team meeting · line height | 21.75px | 18.5714px | shots/team-light-pair.png | drift | T-1037 |
| team | Plan team meeting · padding | 0px 18px | 0px 12px | shots/team-light-pair.png | drift | T-1037 |
| team | Plan team meeting icon · x | 1058.8 | 1110.4 | shots/team-light-pair.png | drift | T-1037 |
| team | Plan team meeting icon · y | 165.2 | 720.8 | shots/team-light-pair.png | drift | T-1037 |
| team | Plan team meeting icon · width | 18 | 16 | shots/team-light-pair.png | drift | T-1037 |
| team | Plan team meeting icon · height | 18 | 16 | shots/team-light-pair.png | drift | T-1037 |
| team | Responsibilities · x | 198.9 | 197.3 | shots/team-light-pair.png | drift | T-1037 |
| team | Responsibilities · y | 236 | 242.3 | shots/team-light-pair.png | drift | T-1037 |
| team | Responsibilities · width | 140 | 110.5 | shots/team-light-pair.png | drift | T-1037 |
| team | Responsibilities · height | 33.8 | 34 | shots/team-light-pair.png | drift | T-1037 |
| team | Meetings · x | 446.5 | 989 | shots/team-light-pair.png | drift | T-1037 |
| team | Meetings · y | 236 | 452 | shots/team-light-pair.png | drift | T-1037 |
| team | Meetings · width | 64.8 | 381 | shots/team-light-pair.png | drift | T-1037 |
| team | Meetings · height | 33.8 | 21.6 | shots/team-light-pair.png | drift | T-1037 |
| team | Meetings · ink | rgb(102, 108, 120) | rgb(24, 29, 25) | shots/team-light-pair.png | drift | T-1037 |
| team | Meetings · family | "DM Sans" | "DM Serif Text" | shots/team-light-pair.png | drift | T-1037 |
| team | Meetings · size | 15px | 18px | shots/team-light-pair.png | drift | T-1037 |
| team | Meetings · weight | 500 | 400 | shots/team-light-pair.png | drift | T-1037 |
| team | Meetings · line height | 21.75px | 21.6px | shots/team-light-pair.png | drift | T-1037 |
| team | Meetings · tracking | normal | -0.36px | shots/team-light-pair.png | drift | T-1037 |
| team | Meetings · padding | 0px 0px 12px | 0px | shots/team-light-pair.png | drift | T-1037 |
| team | Meetings · gap | 8px | normal | shots/team-light-pair.png | drift | T-1037 |
| team | Meetings · ink | rgb(138, 145, 158) | rgb(238, 240, 244) | shots/team-dark-pair.png | drift | T-1037 |
| review | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/review-light-pair.png | not built yet | Deferred · No page search target for this view |
| review | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/review-light-pair.png | not built yet | Deferred · No page search target for this view |
| review | Top action cluster · x | 968.7 | 1018.7 | shots/review-light-pair.png | not built yet | Deferred · No page search target for this view |
| review | Top action cluster · width | 227.5 | 177.5 | shots/review-light-pair.png | not built yet | Deferred · No page search target for this view |
| review | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/review-dark-pair.png | not built yet | Deferred · No page search target for this view |
| review | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/review-dark-pair.png | not built yet | Deferred · No page search target for this view |
| review | Top action cluster · x | 968.7 | 1018.7 | shots/review-dark-pair.png | not built yet | Deferred · No page search target for this view |
| review | Top action cluster · width | 227.5 | 177.5 | shots/review-dark-pair.png | not built yet | Deferred · No page search target for this view |
| review | Messages position | Communication · third rail slot | Fourth Main link | shots/review-light-pair.png | drift | T-1038 |
| review | Rail order | Intelligence before Launch | Launch before Intelligence | shots/review-light-pair.png | drift | T-1038 |
| review | File | Name and count | Name and short count line | shots/review-light-pair.png | drift | T-1040 |
| review | Header exit | Cancel | Choose another file | shots/review-light-pair.png | drift | T-1040 |
| review | Stepper | Match columns | Fixed header schema | shots/review-light-pair.png | not built yet | Deferred · No arbitrary column mapping |
| review | Review index | Step three | Step two | shots/review-light-pair.png | drift | T-1040 |
| review | Fourth tile | Empty rows | Rows in file | shots/review-light-pair.png | drift | T-1040 |
| review | Invalid rows | Errors segment | Need a fix | shots/review-light-pair.png | drift | T-1040 |
| review | Step marker corners | Round number markers | Rectangular steps with active fill | shots/review-light-pair.png | drift | T-1037 |
| review | Main · x | 344.8 | 321.5 | shots/review-light-pair.png | drift | T-1038 |
| review | Main · width | 490.3 | 586.8 | shots/review-light-pair.png | drift | T-1038 |
| review | Main · gap | 2px | normal | shots/review-light-pair.png | drift | T-1038 |
| review | Rail container · y | 325 | 344.5 | shots/review-light-pair.png | drift | T-1038 |
| review | Rail container · height | 222 | 170 | shots/review-light-pair.png | drift | T-1038 |
| review | Overview control · x | 352.8 | 329.5 | shots/review-light-pair.png | drift | T-1038 |
| review | Overview control · line height | 21.75px | 18px | shots/review-light-pair.png | drift | T-1038 |
| review | People control · x | 445.1 | 421.9 | shots/review-light-pair.png | drift | T-1038 |
| review | People control · line height | 21.75px | 18px | shots/review-light-pair.png | drift | T-1038 |
| review | Meetings control · x | 520.1 | 496.8 | shots/review-light-pair.png | drift | T-1038 |
| review | Meetings control · line height | 21.75px | 18px | shots/review-light-pair.png | drift | T-1038 |
| review | Tasks control · x | 611.5 | 684.7 | shots/review-light-pair.png | drift | T-1038 |
| review | Tasks control · line height | 21.75px | 18px | shots/review-light-pair.png | drift | T-1038 |
| review | Ministries control · x | 677.1 | 750.4 | shots/review-light-pair.png | drift | T-1038 |
| review | Ministries control · line height | 21.75px | 18px | shots/review-light-pair.png | drift | T-1038 |
| review | Wiki control · x | 771.8 | 845 | shots/review-light-pair.png | drift | T-1038 |
| review | Wiki control · line height | 21.75px | 18px | shots/review-light-pair.png | drift | T-1038 |
| review | Launch control · y | 387 | 354.5 | shots/review-light-pair.png | drift | T-1038 |
| review | Plant Intelligence control · y | 335 | 406.5 | shots/review-light-pair.png | drift | T-1038 |
| review | Documents control · y | 491 | 458.5 | shots/review-light-pair.png | drift | T-1038 |
| review | Notifications control · padding | 1px 6px | 0px | shots/review-light-pair.png | drift | T-1038 |
| review | Guide control · padding | 1px 6px | 0px | shots/review-light-pair.png | drift | T-1038 |
| review | Send feedback control · padding | 1px 6px | 0px | shots/review-light-pair.png | drift | T-1038 |
| review | Page title · weight | 500 | 400 | shots/review-light-pair.png | drift | T-1038 |
| review | Breadcrumb chevron · y | 111.1 | 110.1 | shots/review-light-pair.png | drift | T-1037 |
| review | Breadcrumb chevron · width | 14 | 16 | shots/review-light-pair.png | drift | T-1037 |
| review | Breadcrumb chevron · height | 14 | 16 | shots/review-light-pair.png | drift | T-1037 |
| review | First content surface · y | 316.6 | 318.6 | shots/review-light-pair.png | drift | T-1037 |
| review | First content surface · width | 308.3 | 311.3 | shots/review-light-pair.png | drift | T-1037 |
| review | First content surface · height | 139.1 | 138.9 | shots/review-light-pair.png | drift | T-1037 |
| review | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/review-dark-pair.png | drift | T-1038 |
| review | Launch control icon · y | 398 | 365.5 | shots/review-light-pair.png | drift | T-1038 |
| review | Plant Intelligence control icon · y | 346 | 417.5 | shots/review-light-pair.png | drift | T-1038 |
| review | Documents control icon · y | 502 | 469.5 | shots/review-light-pair.png | drift | T-1038 |
| review | Light mode control · padding | 1px 6px | 0px | shots/review-light-pair.png | drift | T-1038 |
| review | Dark mode control · padding | 1px 6px | 0px | shots/review-light-pair.png | drift | T-1038 |
| review | Page title · width | 314.5 | 952.4 | shots/review-light-pair.png | drift | T-1038 |
| review | Rows to check · y | 502.8 | 504.5 | shots/review-light-pair.png | drift | T-1040 |
| review | Rows to check · width | 951.5 | 916.5 | shots/review-light-pair.png | drift | T-1040 |
| review | Rows to check · height | 26.4 | 31.9 | shots/review-light-pair.png | drift | T-1040 |
| review | Rows to check · line height | 26.4px | 31.9px | shots/review-light-pair.png | drift | T-1040 |
| review | Duplicates · x | 1106.5 | 1071.5 | shots/review-light-pair.png | drift | T-1037 |
| review | Duplicates · y | 506.8 | 508.5 | shots/review-light-pair.png | drift | T-1037 |
| review | Duplicates · width | 110.6 | 115 | shots/review-light-pair.png | drift | T-1037 |
| review | Duplicates · height | 34 | 30 | shots/review-light-pair.png | drift | T-1037 |
| review | Duplicates · ink | rgb(24, 29, 25) | rgb(77, 83, 97) | shots/review-light-pair.png | drift | T-1037 |
| review | Duplicates · size | 14px | 13px | shots/review-light-pair.png | drift | T-1037 |
| review | Duplicates · line height | 20.3px | 18.5714px | shots/review-light-pair.png | drift | T-1037 |
| review | Duplicates · padding | 0px 14px | 0px 12px | shots/review-light-pair.png | drift | T-1037 |
| review | All · x | 1300.8 | 1300.9 | shots/review-light-pair.png | drift | T-1037 |
| review | All · y | 506.8 | 508.5 | shots/review-light-pair.png | drift | T-1037 |
| review | All · width | 65.2 | 65.1 | shots/review-light-pair.png | drift | T-1037 |
| review | All · height | 34 | 30 | shots/review-light-pair.png | drift | T-1037 |
| review | All · ink | rgb(77, 83, 97) | rgb(24, 29, 25) | shots/review-light-pair.png | drift | T-1037 |
| review | All · size | 14px | 13px | shots/review-light-pair.png | drift | T-1037 |
| review | All · line height | 20.3px | 18.5714px | shots/review-light-pair.png | drift | T-1037 |
| review | All · padding | 0px 14px | 0px 12px | shots/review-light-pair.png | drift | T-1037 |
| review | Rows to check · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/review-dark-pair.png | drift | T-1040 |
| review | Duplicates · ink | rgb(238, 240, 244) | rgb(177, 183, 194) | shots/review-dark-pair.png | drift | T-1037 |
| review | All · ink | rgb(177, 183, 194) | rgb(238, 240, 244) | shots/review-dark-pair.png | drift | T-1037 |
| history-evry | Search | No field | Conversation search | shots/history-evry-light-pair.png | drift | T-1040 |
| history-evry | Header inset | 20px from top | 12px from top | shots/history-evry-light-pair.png | drift | T-1040 |
| history-evry | Overlay · x | 845 | 853 | shots/history-evry-light-pair.png | drift | T-1040 |
| history-evry | Overlay · y | 20 | 12 | shots/history-evry-light-pair.png | drift | T-1040 |
| history-evry | Overlay · height | 860 | 876 | shots/history-evry-light-pair.png | drift | T-1040 |
| history-evry | Overlay · fill | rgb(250, 251, 252) | rgb(255, 255, 255) | shots/history-evry-light-pair.png | drift | T-1040 |
| history-evry | Overlay · shadow | rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px, rgba(255, 255, 255, 0.85) 0px 0px 0px 1px inset | rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px | shots/history-evry-light-pair.png | drift | T-1040 |
| history-evry | Overlay · fill | rgb(22, 26, 31) | rgb(28, 32, 38) | shots/history-evry-dark-pair.png | drift | T-1040 |
| history-evry | Overlay · shadow | rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px, rgba(255, 255, 255, 0.05) 0px 0px 0px 1px inset | rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px | shots/history-evry-dark-pair.png | drift | T-1040 |
| history-evry | Overlay · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/history-evry-dark-pair.png | drift | T-1040 |
| history-evry | Dismiss · x | 1353 | 1355 | shots/history-evry-light-pair.png | drift | T-1040 |
| history-evry | Dismiss · y | 43.5 | 32 | shots/history-evry-light-pair.png | drift | T-1040 |
| history-evry | Dismiss · padding | 1px 6px | 0px | shots/history-evry-light-pair.png | drift | T-1040 |
| history-evry | Dismiss icon · x | 1362 | 1364 | shots/history-evry-light-pair.png | drift | T-1040 |
| history-evry | Dismiss icon · y | 52.5 | 41 | shots/history-evry-light-pair.png | drift | T-1040 |
| history-evry | New chat · x | 1281.3 | 1283.3 | shots/history-evry-light-pair.png | drift | T-1037 |
| history-evry | New chat · y | 111.9 | 121.6 | shots/history-evry-light-pair.png | drift | T-1037 |
| history-evry | New chat · line height | 18.85px | 18.5714px | shots/history-evry-light-pair.png | drift | T-1037 |
| history-evry | New chat icon · x | 1293.3 | 1295.3 | shots/history-evry-light-pair.png | drift | T-1037 |
| history-evry | New chat icon · y | 120.9 | 130.6 | shots/history-evry-light-pair.png | drift | T-1037 |
| first | Messages position | Communication · third rail slot | Fourth Main link | shots/first-light-pair.png | drift | T-1038 |
| first | Rail order | Intelligence before Launch | Launch before Intelligence | shots/first-light-pair.png | drift | T-1038 |
| first | Empty illustration | Small gray tile | Larger icon with reduced top space | shots/first-light-pair.png | drift | T-1040 |
| first | Empty footer | Small reassurance beneath buttons | Absent | shots/first-light-pair.png | drift | T-1040 |
| first | Setup CTA group | Centered lower in tall surface | Centered higher in shorter surface | shots/first-light-pair.png | drift | T-1038 |
| first | Main · x | 344.8 | 294.8 | shots/first-light-pair.png | drift | T-1038 |
| first | Main · width | 490.3 | 586.8 | shots/first-light-pair.png | drift | T-1038 |
| first | Main · gap | 2px | normal | shots/first-light-pair.png | drift | T-1038 |
| first | Rail container · y | 325 | 344.5 | shots/first-light-pair.png | drift | T-1038 |
| first | Rail container · height | 222 | 170 | shots/first-light-pair.png | drift | T-1038 |
| first | Overview control · x | 352.8 | 302.8 | shots/first-light-pair.png | drift | T-1038 |
| first | Overview control · line height | 21.75px | 18px | shots/first-light-pair.png | drift | T-1038 |
| first | People control · x | 445.1 | 395.1 | shots/first-light-pair.png | drift | T-1038 |
| first | People control · line height | 21.75px | 18px | shots/first-light-pair.png | drift | T-1038 |
| first | Meetings control · x | 520.1 | 470.1 | shots/first-light-pair.png | drift | T-1038 |
| first | Meetings control · line height | 21.75px | 18px | shots/first-light-pair.png | drift | T-1038 |
| first | Tasks control · x | 611.5 | 658 | shots/first-light-pair.png | drift | T-1038 |
| first | Tasks control · line height | 21.75px | 18px | shots/first-light-pair.png | drift | T-1038 |
| first | Ministries control · x | 677.1 | 723.6 | shots/first-light-pair.png | drift | T-1038 |
| first | Ministries control · line height | 21.75px | 18px | shots/first-light-pair.png | drift | T-1038 |
| first | Wiki control · x | 771.8 | 818.3 | shots/first-light-pair.png | drift | T-1038 |
| first | Wiki control · line height | 21.75px | 18px | shots/first-light-pair.png | drift | T-1038 |
| first | Launch control · y | 387 | 354.5 | shots/first-light-pair.png | drift | T-1038 |
| first | Plant Intelligence control · y | 335 | 406.5 | shots/first-light-pair.png | drift | T-1038 |
| first | Documents control · y | 491 | 458.5 | shots/first-light-pair.png | drift | T-1038 |
| first | Notifications control · x | 1026.7 | 1023.2 | shots/first-light-pair.png | drift | T-1038 |
| first | Notifications control · padding | 1px 6px | 0px | shots/first-light-pair.png | drift | T-1038 |
| first | Ask Evry control · x | 1076.7 | 1073.2 | shots/first-light-pair.png | drift | T-1038 |
| first | Guide control · padding | 1px 6px | 0px | shots/first-light-pair.png | drift | T-1038 |
| first | Send feedback control · padding | 1px 6px | 0px | shots/first-light-pair.png | drift | T-1038 |
| first | Page title · weight | 500 | 400 | shots/first-light-pair.png | drift | T-1038 |
| first | First content surface · height | 458.7 | 376.5 | shots/first-light-pair.png | drift | T-1037 |
| first | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/first-dark-pair.png | drift | T-1038 |
| first | Launch control icon · y | 398 | 365.5 | shots/first-light-pair.png | drift | T-1038 |
| first | Plant Intelligence control icon · y | 346 | 417.5 | shots/first-light-pair.png | drift | T-1038 |
| first | Documents control icon · y | 502 | 469.5 | shots/first-light-pair.png | drift | T-1038 |
| first | Light mode control · padding | 1px 6px | 0px | shots/first-light-pair.png | drift | T-1038 |
| first | Dark mode control · padding | 1px 6px | 0px | shots/first-light-pair.png | drift | T-1038 |
| first | Notifications control icon · x | 1036.7 | 1033.2 | shots/first-light-pair.png | drift | T-1038 |
| first | Search control · x | 976.7 | 973.2 | shots/first-light-pair.png | drift | T-1038 |
| first | Search control · padding | 1px 6px | 0px | shots/first-light-pair.png | drift | T-1038 |
| first | Search control icon · x | 986.7 | 983.2 | shots/first-light-pair.png | drift | T-1038 |
| first | Account · x | 1206.2 | 1202.8 | shots/first-light-pair.png | drift | T-1038 |
| first | Account · width | 194.8 | 198.3 | shots/first-light-pair.png | drift | T-1038 |
| first | Account avatar · x | 1216.2 | 1212.8 | shots/first-light-pair.png | drift | T-1038 |
| first | Page title · width | 332.9 | 971.9 | shots/first-light-pair.png | drift | T-1038 |
| first | No people yet · x | 690 | 701.4 | shots/first-light-pair.png | drift | T-1040 |
| first | No people yet · y | 389.3 | 373.3 | shots/first-light-pair.png | drift | T-1040 |
| first | No people yet · width | 125 | 102.3 | shots/first-light-pair.png | drift | T-1040 |
| first | No people yet · height | 26.4 | 21.6 | shots/first-light-pair.png | drift | T-1040 |
| first | No people yet · size | 22px | 18px | shots/first-light-pair.png | drift | T-1040 |
| first | No people yet · line height | 26.4px | 21.6px | shots/first-light-pair.png | drift | T-1040 |
| first | No people yet · tracking | -0.44px | -0.36px | shots/first-light-pair.png | drift | T-1040 |
| first | Import a spreadsheet · y | 508.6 | 483.8 | shots/first-light-pair.png | drift | T-1040 |
| first | Import a spreadsheet icon · y | 521.6 | 496.8 | shots/first-light-pair.png | drift | T-1040 |
| first | Add a person · y | 508.6 | 483.8 | shots/first-light-pair.png | drift | T-1037 |
| first | Add a person icon · y | 521.6 | 496.8 | shots/first-light-pair.png | drift | T-1037 |
| first | No people yet · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/first-dark-pair.png | drift | T-1040 |
| maria | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/maria-light-pair.png | not built yet | Deferred · No page search target for this view |
| maria | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/maria-light-pair.png | not built yet | Deferred · No page search target for this view |
| maria | Top action cluster · x | 968.7 | 1018.7 | shots/maria-light-pair.png | not built yet | Deferred · No page search target for this view |
| maria | Top action cluster · width | 227.5 | 177.5 | shots/maria-light-pair.png | not built yet | Deferred · No page search target for this view |
| maria | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/maria-dark-pair.png | not built yet | Deferred · No page search target for this view |
| maria | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/maria-dark-pair.png | not built yet | Deferred · No page search target for this view |
| maria | Top action cluster · x | 968.7 | 1018.7 | shots/maria-dark-pair.png | not built yet | Deferred · No page search target for this view |
| maria | Top action cluster · width | 227.5 | 177.5 | shots/maria-dark-pair.png | not built yet | Deferred · No page search target for this view |
| maria | Messages position | Communication · third rail slot | Fourth Main link | shots/maria-light-pair.png | drift | T-1038 |
| maria | Rail order | Intelligence before Launch | Launch before Intelligence | shots/maria-light-pair.png | drift | T-1038 |
| maria | Avatar | Colored ring | Neutral circle with photo affordance for managers | shots/maria-light-pair.png | drift | T-1037 |
| maria | Stage | Large chip beside name | Compact status | shots/maria-light-pair.png | drift | T-1037 |
| maria | Subtitle | Household, tag, first visit and inviter | Household where available and added date | shots/maria-light-pair.png | drift | T-1040 |
| maria | Email shortcut | Header envelope | No icon here | shots/maria-light-pair.png | wiring-only | T-1040 · `plantPerson` email when visible |
| maria | Phone shortcut | Header handset | No icon here | shots/maria-light-pair.png | wiring-only | T-1040 · `plantPerson` phone when visible |
| maria | Journey | Horizontal milestones with dates | Activity farther down | shots/maria-light-pair.png | wiring-only | T-1040 · person activity, stage changes, interview and commitment records |
| maria | Pace | On pace marker | Absent | shots/maria-light-pair.png | not built yet | Deferred · No per-person journey pace verdict |
| maria | Summary | Green Evry card | No inline card, launcher separate | shots/maria-light-pair.png | wiring-only | T-1040 · person activity and existing contextual Ask Evry |
| maria | Details | Below recommendation | First right panel | shots/maria-light-pair.png | drift | T-1040 |
| maria | Household | Avatar cluster in Details | Dedicated panel | shots/maria-light-pair.png | drift | T-1040 |
| maria | Background check | Clearance and date | Missing | shots/maria-light-pair.png | not built yet | Deferred · No church person clearance field |
| maria | Tags | Bottom of Details | Separate Add tag control when allowed | shots/maria-light-pair.png | drift | T-1040 |
| maria | Follow-up | Secondary header button | Below commitment | shots/maria-light-pair.png | drift | T-1040 |
| maria | Stage action | Specific next stage | Change stage opens picker | shots/maria-light-pair.png | drift | T-1040 |
| maria | Overflow | No extra header menu | More actions | shots/maria-light-pair.png | drift | T-1040 |
| maria | Profile switch | Single page | Profile and Communication tabs | shots/maria-light-pair.png | drift | T-1040 |
| maria | 4 C’s | Four scored bars beneath journey | First card, empty assessment prompt | shots/maria-light-pair.png | drift | T-1040 |
| maria | Interview | Recommendation and scored rows | Empty recording prompt beside 4 C’s | shots/maria-light-pair.png | drift | T-1040 |
| maria | Commitment | Journey milestone | Full-width record card | shots/maria-light-pair.png | drift | T-1040 |
| maria | Details edit | Pencil within lower card | Pencil near top | shots/maria-light-pair.png | drift | T-1040 |
| maria | Main · x | 344.8 | 321.5 | shots/maria-light-pair.png | drift | T-1038 |
| maria | Main · width | 490.3 | 586.8 | shots/maria-light-pair.png | drift | T-1038 |
| maria | Main · gap | 2px | normal | shots/maria-light-pair.png | drift | T-1038 |
| maria | Rail container · y | 325 | 344.5 | shots/maria-light-pair.png | drift | T-1038 |
| maria | Rail container · height | 222 | 170 | shots/maria-light-pair.png | drift | T-1038 |
| maria | Overview control · x | 352.8 | 329.5 | shots/maria-light-pair.png | drift | T-1038 |
| maria | Overview control · line height | 21.75px | 18px | shots/maria-light-pair.png | drift | T-1038 |
| maria | People control · x | 445.1 | 421.9 | shots/maria-light-pair.png | drift | T-1038 |
| maria | People control · line height | 21.75px | 18px | shots/maria-light-pair.png | drift | T-1038 |
| maria | Meetings control · x | 520.1 | 496.8 | shots/maria-light-pair.png | drift | T-1038 |
| maria | Meetings control · line height | 21.75px | 18px | shots/maria-light-pair.png | drift | T-1038 |
| maria | Tasks control · x | 611.5 | 684.7 | shots/maria-light-pair.png | drift | T-1038 |
| maria | Tasks control · line height | 21.75px | 18px | shots/maria-light-pair.png | drift | T-1038 |
| maria | Ministries control · x | 677.1 | 750.4 | shots/maria-light-pair.png | drift | T-1038 |
| maria | Ministries control · line height | 21.75px | 18px | shots/maria-light-pair.png | drift | T-1038 |
| maria | Wiki control · x | 771.8 | 845 | shots/maria-light-pair.png | drift | T-1038 |
| maria | Wiki control · line height | 21.75px | 18px | shots/maria-light-pair.png | drift | T-1038 |
| maria | Launch control · y | 387 | 354.5 | shots/maria-light-pair.png | drift | T-1038 |
| maria | Plant Intelligence control · y | 335 | 406.5 | shots/maria-light-pair.png | drift | T-1038 |
| maria | Documents control · y | 491 | 458.5 | shots/maria-light-pair.png | drift | T-1038 |
| maria | Notifications control · padding | 1px 6px | 0px | shots/maria-light-pair.png | drift | T-1038 |
| maria | Guide control · padding | 1px 6px | 0px | shots/maria-light-pair.png | drift | T-1038 |
| maria | Send feedback control · padding | 1px 6px | 0px | shots/maria-light-pair.png | drift | T-1038 |
| maria | Page title · y | 148.4 | 154.4 | shots/maria-light-pair.png | drift | T-1038 |
| maria | Page title · weight | 500 | 400 | shots/maria-light-pair.png | drift | T-1038 |
| maria | Breadcrumb chevron · y | 111.1 | 110.1 | shots/maria-light-pair.png | drift | T-1037 |
| maria | Breadcrumb chevron · width | 14 | 16 | shots/maria-light-pair.png | drift | T-1037 |
| maria | Breadcrumb chevron · height | 14 | 16 | shots/maria-light-pair.png | drift | T-1037 |
| maria | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/maria-dark-pair.png | drift | T-1038 |
| maria | Launch control icon · y | 398 | 365.5 | shots/maria-light-pair.png | drift | T-1038 |
| maria | Plant Intelligence control icon · y | 346 | 417.5 | shots/maria-light-pair.png | drift | T-1038 |
| maria | Documents control icon · y | 502 | 469.5 | shots/maria-light-pair.png | drift | T-1038 |
| maria | Light mode control · padding | 1px 6px | 0px | shots/maria-light-pair.png | drift | T-1038 |
| maria | Dark mode control · padding | 1px 6px | 0px | shots/maria-light-pair.png | drift | T-1038 |
| maria | Interview · y | 527.4 | 351 | shots/maria-light-pair.png | drift | T-1040 |
| maria | Interview · width | 202.9 | 73.3 | shots/maria-light-pair.png | drift | T-1040 |
| maria | Interview · height | 26.4 | 21.6 | shots/maria-light-pair.png | drift | T-1040 |
| maria | Interview · size | 22px | 18px | shots/maria-light-pair.png | drift | T-1040 |
| maria | Interview · line height | 26.4px | 21.6px | shots/maria-light-pair.png | drift | T-1040 |
| maria | Interview · tracking | -0.44px | -0.36px | shots/maria-light-pair.png | drift | T-1040 |
| maria | Record commitment · x | 984 | 135 | shots/maria-light-pair.png | drift | T-1037 |
| maria | Record commitment · y | 449.3 | 701.9 | shots/maria-light-pair.png | drift | T-1037 |
| maria | Record commitment · fill | rgb(24, 29, 25) | rgb(237, 240, 244) | shots/maria-light-pair.png | drift | T-1037 |
| maria | Record commitment · shadow | rgba(24, 29, 25, 0.6) 0px 8px 18px -10px | none | shots/maria-light-pair.png | drift | T-1037 |
| maria | Record commitment · ink | rgb(246, 240, 233) | rgb(24, 29, 25) | shots/maria-light-pair.png | drift | T-1037 |
| maria | Record commitment · line height | 18.85px | 18.5714px | shots/maria-light-pair.png | drift | T-1037 |
| maria | Record commitment icon · x | 1130.5 | 147 | shots/maria-light-pair.png | drift | T-1037 |
| maria | Record commitment icon · y | 458.3 | 710.9 | shots/maria-light-pair.png | drift | T-1037 |
| maria | Record commitment icon · ink | rgb(246, 240, 233) | rgb(24, 29, 25) | shots/maria-light-pair.png | drift | T-1037 |
| maria | Interview · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/maria-dark-pair.png | drift | T-1040 |
| maria | Record commitment · fill | rgb(24, 29, 25) | rgb(33, 38, 45) | shots/maria-dark-pair.png | drift | T-1037 |
| maria | Record commitment · ink | rgb(246, 240, 233) | rgb(238, 240, 244) | shots/maria-dark-pair.png | drift | T-1037 |
| maria | Record commitment icon · ink | rgb(246, 240, 233) | rgb(238, 240, 244) | shots/maria-dark-pair.png | drift | T-1037 |
| vision-detail | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/vision-detail-light-pair.png | not built yet | Deferred · No page search target for this view |
| vision-detail | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/vision-detail-light-pair.png | not built yet | Deferred · No page search target for this view |
| vision-detail | Top action cluster · x | 968.7 | 1018.7 | shots/vision-detail-light-pair.png | not built yet | Deferred · No page search target for this view |
| vision-detail | Top action cluster · width | 227.5 | 177.5 | shots/vision-detail-light-pair.png | not built yet | Deferred · No page search target for this view |
| vision-detail | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/vision-detail-dark-pair.png | not built yet | Deferred · No page search target for this view |
| vision-detail | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/vision-detail-dark-pair.png | not built yet | Deferred · No page search target for this view |
| vision-detail | Top action cluster · x | 968.7 | 1018.7 | shots/vision-detail-dark-pair.png | not built yet | Deferred · No page search target for this view |
| vision-detail | Top action cluster · width | 227.5 | 177.5 | shots/vision-detail-dark-pair.png | not built yet | Deferred · No page search target for this view |
| vision-detail | Messages position | Communication · third rail slot | Fourth Main link | shots/vision-detail-light-pair.png | drift | T-1038 |
| vision-detail | Rail order | Intelligence before Launch | Launch before Intelligence | shots/vision-detail-light-pair.png | drift | T-1038 |
| vision-detail | Heading actions | Primary Start check-in | Send invites emphasized for manager | shots/vision-detail-light-pair.png | drift | T-1040 |
| vision-detail | Guest/results switch | No tabs | Guests and Results | shots/vision-detail-light-pair.png | drift | T-1040 |
| vision-detail | RSVP surface | Left third | Wide primary card | shots/vision-detail-light-pair.png | drift | T-1040 |
| vision-detail | RSVP track | Thick segmented bar | Thin full-width bar | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | First-timer inset | Count and follow-up reminder | Absent | shots/vision-detail-light-pair.png | wiring-only | T-1040 · meeting guest attendance and first-visit outcomes |
| vision-detail | Kit | Middle card with readiness ring | Outside opening grid, Vision-specific Kit.tsx | shots/vision-detail-light-pair.png | drift | T-1040 |
| vision-detail | Prior meeting | Blue follow-up panel | No opening panel | shots/vision-detail-light-pair.png | wiring-only | T-1040 · follow-up obligations and due dates by meeting |
| vision-detail | Agenda | Below RSVP at left | Right column | shots/vision-detail-light-pair.png | drift | T-1040 |
| vision-detail | Guest list | Lower right | Below RSVP at left | shots/vision-detail-light-pair.png | drift | T-1040 |
| vision-detail | Guest attendance | Visit count | Attendance state | shots/vision-detail-light-pair.png | drift | T-1040 |
| vision-detail | Email | No dedicated field | Open status column | shots/vision-detail-light-pair.png | drift | T-1040 |
| vision-detail | Notes | No top grid slot | Right column beneath agenda | shots/vision-detail-light-pair.png | drift | T-1040 |
| vision-detail | RSVP categories | First-timers filter | No in fourth position | shots/vision-detail-light-pair.png | drift | T-1040 |
| vision-detail | Management | Two header actions | Status, edit and ellipsis added | shots/vision-detail-light-pair.png | drift | T-1040 |
| vision-detail | Main · x | 344.8 | 321.5 | shots/vision-detail-light-pair.png | drift | T-1038 |
| vision-detail | Main · width | 490.3 | 586.8 | shots/vision-detail-light-pair.png | drift | T-1038 |
| vision-detail | Main · gap | 2px | normal | shots/vision-detail-light-pair.png | drift | T-1038 |
| vision-detail | Rail container · y | 325 | 344.5 | shots/vision-detail-light-pair.png | drift | T-1038 |
| vision-detail | Rail container · height | 222 | 170 | shots/vision-detail-light-pair.png | drift | T-1038 |
| vision-detail | Overview control · x | 352.8 | 329.5 | shots/vision-detail-light-pair.png | drift | T-1038 |
| vision-detail | Overview control · line height | 21.75px | 18px | shots/vision-detail-light-pair.png | drift | T-1038 |
| vision-detail | People control · x | 445.1 | 421.9 | shots/vision-detail-light-pair.png | drift | T-1038 |
| vision-detail | People control · line height | 21.75px | 18px | shots/vision-detail-light-pair.png | drift | T-1038 |
| vision-detail | Meetings control · x | 520.1 | 496.8 | shots/vision-detail-light-pair.png | drift | T-1038 |
| vision-detail | Meetings control · line height | 21.75px | 18px | shots/vision-detail-light-pair.png | drift | T-1038 |
| vision-detail | Tasks control · x | 611.5 | 684.7 | shots/vision-detail-light-pair.png | drift | T-1038 |
| vision-detail | Tasks control · line height | 21.75px | 18px | shots/vision-detail-light-pair.png | drift | T-1038 |
| vision-detail | Ministries control · x | 677.1 | 750.4 | shots/vision-detail-light-pair.png | drift | T-1038 |
| vision-detail | Ministries control · line height | 21.75px | 18px | shots/vision-detail-light-pair.png | drift | T-1038 |
| vision-detail | Wiki control · x | 771.8 | 845 | shots/vision-detail-light-pair.png | drift | T-1038 |
| vision-detail | Wiki control · line height | 21.75px | 18px | shots/vision-detail-light-pair.png | drift | T-1038 |
| vision-detail | Launch control · y | 387 | 354.5 | shots/vision-detail-light-pair.png | drift | T-1038 |
| vision-detail | Plant Intelligence control · y | 335 | 406.5 | shots/vision-detail-light-pair.png | drift | T-1038 |
| vision-detail | Documents control · y | 491 | 458.5 | shots/vision-detail-light-pair.png | drift | T-1038 |
| vision-detail | Notifications control · padding | 1px 6px | 0px | shots/vision-detail-light-pair.png | drift | T-1038 |
| vision-detail | Guide control · padding | 1px 6px | 0px | shots/vision-detail-light-pair.png | drift | T-1038 |
| vision-detail | Send feedback control · padding | 1px 6px | 0px | shots/vision-detail-light-pair.png | drift | T-1038 |
| vision-detail | Page title · height | 54.6 | 42 | shots/vision-detail-light-pair.png | drift | T-1038 |
| vision-detail | Page title · size | 52px | 40px | shots/vision-detail-light-pair.png | drift | T-1038 |
| vision-detail | Page title · weight | 500 | 400 | shots/vision-detail-light-pair.png | drift | T-1038 |
| vision-detail | Page title · line height | 54.6px | 42px | shots/vision-detail-light-pair.png | drift | T-1038 |
| vision-detail | Page title · tracking | -1.04px | -0.8px | shots/vision-detail-light-pair.png | drift | T-1038 |
| vision-detail | Breadcrumb chevron · y | 111.1 | 110.1 | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | Breadcrumb chevron · width | 14 | 16 | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | Breadcrumb chevron · height | 14 | 16 | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | Send invites · x | 1076.3 | 792.8 | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | Send invites · y | 178.6 | 193.8 | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | Send invites · width | 148.1 | 122.1 | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | Send invites · fill | rgb(237, 240, 244) | rgb(24, 29, 25) | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | Send invites · shadow | none | rgba(24, 29, 25, 0.08) 0px 1px 1px 0px, rgba(24, 29, 25, 0.45) 0px 6px 14px -6px | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | Send invites · ink | rgb(24, 29, 25) | rgb(255, 255, 255) | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | Start check-in · x | 1234.4 | 924.9 | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | Start check-in · y | 178.6 | 193.8 | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | Start check-in · width | 164.6 | 138.6 | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | Start check-in · fill | rgb(24, 29, 25) | rgb(237, 240, 244) | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | Start check-in · shadow | rgba(24, 29, 25, 0.08) 0px 1px 1px 0px, rgba(24, 29, 25, 0.45) 0px 6px 14px -6px | none | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | Start check-in · ink | rgb(255, 255, 255) | rgb(24, 29, 25) | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | Guest · x | 644.6 | 135 | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | Guest · y | 688.3 | 658 | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | Guest · width | 236.8 | 178.1 | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | Guest · height | 31.8 | 31.6 | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | Guest · line height | 18.85px | 18.5714px | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | Invited by · x | 881.4 | 313.1 | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | Invited by · y | 688.3 | 658 | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | Invited by · width | 158.7 | 125.3 | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | Invited by · height | 31.8 | 31.6 | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | Invited by · line height | 18.85px | 18.5714px | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | RSVP · x | 1129.1 | 438.4 | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | RSVP · y | 688.3 | 658 | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | RSVP · width | 150.7 | 113.3 | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | RSVP · height | 31.8 | 31.6 | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | RSVP · line height | 18.85px | 18.5714px | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | First content surface · y | 248.6 | 325.8 | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | First content surface · width | 404.2 | 953 | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | First content surface · height | 330.7 | 227.3 | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/vision-detail-dark-pair.png | drift | T-1038 |
| vision-detail | Send invites · fill | rgb(33, 38, 45) | rgb(238, 240, 244) | shots/vision-detail-dark-pair.png | drift | T-1037 |
| vision-detail | Send invites · shadow | none | rgba(0, 0, 0, 0.4) 0px 1px 1px 0px, rgba(0, 0, 0, 0.6) 0px 6px 14px -6px | shots/vision-detail-dark-pair.png | drift | T-1037 |
| vision-detail | Send invites · ink | rgb(238, 240, 244) | rgb(17, 19, 24) | shots/vision-detail-dark-pair.png | drift | T-1037 |
| vision-detail | Start check-in · fill | rgb(238, 240, 244) | rgb(33, 38, 45) | shots/vision-detail-dark-pair.png | drift | T-1037 |
| vision-detail | Start check-in · shadow | rgba(0, 0, 0, 0.4) 0px 1px 1px 0px, rgba(0, 0, 0, 0.6) 0px 6px 14px -6px | none | shots/vision-detail-dark-pair.png | drift | T-1037 |
| vision-detail | Start check-in · ink | rgb(17, 19, 24) | rgb(238, 240, 244) | shots/vision-detail-dark-pair.png | drift | T-1037 |
| vision-detail | Launch control icon · y | 398 | 365.5 | shots/vision-detail-light-pair.png | drift | T-1038 |
| vision-detail | Plant Intelligence control icon · y | 346 | 417.5 | shots/vision-detail-light-pair.png | drift | T-1038 |
| vision-detail | Documents control icon · y | 502 | 469.5 | shots/vision-detail-light-pair.png | drift | T-1038 |
| vision-detail | Light mode control · padding | 1px 6px | 0px | shots/vision-detail-light-pair.png | drift | T-1038 |
| vision-detail | Dark mode control · padding | 1px 6px | 0px | shots/vision-detail-light-pair.png | drift | T-1038 |
| vision-detail | Page title · width | 408.8 | 662.8 | shots/vision-detail-light-pair.png | drift | T-1038 |
| vision-detail | RSVPs · y | 275.6 | 352.8 | shots/vision-detail-light-pair.png | drift | T-1040 |
| vision-detail | RSVPs · width | 346.2 | 895 | shots/vision-detail-light-pair.png | drift | T-1040 |
| vision-detail | Agenda · x | 135 | 1108 | shots/vision-detail-light-pair.png | drift | T-1040 |
| vision-detail | Agenda · y | 626.3 | 352.8 | shots/vision-detail-light-pair.png | drift | T-1040 |
| vision-detail | Agenda · width | 381.6 | 212 | shots/vision-detail-light-pair.png | drift | T-1040 |
| vision-detail | Guest list · x | 644.6 | 135 | shots/vision-detail-light-pair.png | drift | T-1040 |
| vision-detail | Guest list · y | 626.3 | 600 | shots/vision-detail-light-pair.png | drift | T-1040 |
| vision-detail | Guest list · width | 337.2 | 563.4 | shots/vision-detail-light-pair.png | drift | T-1040 |
| vision-detail | All · x | 1001.8 | 718.4 | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | All · y | 630.3 | 604 | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | All · width | 65.2 | 65.1 | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | All · height | 34 | 30 | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | All · size | 14px | 13px | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | All · line height | 20.3px | 18.5714px | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | All · padding | 0px 14px | 0px 12px | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | Yes · x | 1069.1 | 785.5 | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | Yes · y | 630.3 | 604 | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | Yes · width | 70.9 | 70.6 | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | Yes · height | 34 | 30 | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | Yes · size | 14px | 13px | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | Yes · line height | 20.3px | 18.5714px | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | Yes · padding | 0px 14px | 0px 12px | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | Pending · x | 1142 | 858.1 | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | Pending · y | 630.3 | 604 | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | Pending · width | 102 | 99.2 | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | Pending · height | 34 | 30 | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | Pending · size | 14px | 13px | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | Pending · line height | 20.3px | 18.5714px | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | Pending · padding | 0px 14px | 0px 12px | shots/vision-detail-light-pair.png | drift | T-1037 |
| vision-detail | RSVPs · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/vision-detail-dark-pair.png | drift | T-1040 |
| vision-detail | Agenda · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/vision-detail-dark-pair.png | drift | T-1040 |
| vision-detail | Guest list · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/vision-detail-dark-pair.png | drift | T-1040 |
| launch-hover | Messages position | Communication · third rail slot | Fourth Main link | shots/launch-hover-light-pair.png | drift | T-1038 |
| launch-hover | Rail order | Intelligence before Launch | Launch before Intelligence | shots/launch-hover-light-pair.png | drift | T-1038 |
| launch-hover | Meetings hover | Third of six | Third of seven | shots/launch-hover-light-pair.png | drift | T-1038 |
| launch-hover | Main · x | 344.8 | 296.5 | shots/launch-hover-light-pair.png | drift | T-1038 |
| launch-hover | Main · width | 490.3 | 586.8 | shots/launch-hover-light-pair.png | drift | T-1038 |
| launch-hover | Main · gap | 2px | normal | shots/launch-hover-light-pair.png | drift | T-1038 |
| launch-hover | Rail container · y | 325 | 344.5 | shots/launch-hover-light-pair.png | drift | T-1038 |
| launch-hover | Rail container · height | 222 | 170 | shots/launch-hover-light-pair.png | drift | T-1038 |
| launch-hover | Overview control · x | 352.8 | 304.5 | shots/launch-hover-light-pair.png | drift | T-1038 |
| launch-hover | Overview control · line height | 21.75px | 18px | shots/launch-hover-light-pair.png | drift | T-1038 |
| launch-hover | People control · x | 445.1 | 396.9 | shots/launch-hover-light-pair.png | drift | T-1038 |
| launch-hover | People control · line height | 21.75px | 18px | shots/launch-hover-light-pair.png | drift | T-1038 |
| launch-hover | Meetings control · x | 520.1 | 471.8 | shots/launch-hover-light-pair.png | drift | T-1038 |
| launch-hover | Meetings control · line height | 21.75px | 18px | shots/launch-hover-light-pair.png | drift | T-1038 |
| launch-hover | Tasks control · x | 611.5 | 659.7 | shots/launch-hover-light-pair.png | drift | T-1038 |
| launch-hover | Tasks control · line height | 21.75px | 18px | shots/launch-hover-light-pair.png | drift | T-1038 |
| launch-hover | Ministries control · x | 677.1 | 725.4 | shots/launch-hover-light-pair.png | drift | T-1038 |
| launch-hover | Ministries control · line height | 21.75px | 18px | shots/launch-hover-light-pair.png | drift | T-1038 |
| launch-hover | Wiki control · x | 771.8 | 820 | shots/launch-hover-light-pair.png | drift | T-1038 |
| launch-hover | Wiki control · line height | 21.75px | 18px | shots/launch-hover-light-pair.png | drift | T-1038 |
| launch-hover | Launch control · y | 387 | 354.5 | shots/launch-hover-light-pair.png | drift | T-1038 |
| launch-hover | Plant Intelligence control · y | 335 | 406.5 | shots/launch-hover-light-pair.png | drift | T-1038 |
| launch-hover | Documents control · y | 491 | 458.5 | shots/launch-hover-light-pair.png | drift | T-1038 |
| launch-hover | Notifications control · padding | 1px 6px | 0px | shots/launch-hover-light-pair.png | drift | T-1038 |
| launch-hover | Guide control · padding | 1px 6px | 0px | shots/launch-hover-light-pair.png | drift | T-1038 |
| launch-hover | Send feedback control · padding | 1px 6px | 0px | shots/launch-hover-light-pair.png | drift | T-1038 |
| launch-hover | Launch control icon · y | 398 | 365.5 | shots/launch-hover-light-pair.png | drift | T-1038 |
| launch-hover | Plant Intelligence control icon · y | 346 | 417.5 | shots/launch-hover-light-pair.png | drift | T-1038 |
| launch-hover | Documents control icon · y | 502 | 469.5 | shots/launch-hover-light-pair.png | drift | T-1038 |
| launch-hover | Light mode control · padding | 1px 6px | 0px | shots/launch-hover-light-pair.png | drift | T-1038 |
| launch-hover | Dark mode control · padding | 1px 6px | 0px | shots/launch-hover-light-pair.png | drift | T-1038 |
| launch-hover | Search control · padding | 1px 6px | 0px | shots/launch-hover-light-pair.png | drift | T-1038 |
| pair | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/pair-light-pair.png | not built yet | Deferred · No page search target for this view |
| pair | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/pair-light-pair.png | not built yet | Deferred · No page search target for this view |
| pair | Top action cluster · x | 968.7 | 1043.5 | shots/pair-light-pair.png | not built yet | Deferred · No page search target for this view |
| pair | Top action cluster · width | 227.5 | 177.5 | shots/pair-light-pair.png | not built yet | Deferred · No page search target for this view |
| pair | Action cluster · extra Member offset after Search slot | 1018.7 without Search | 1043.5 | shots/pair-light-pair.png | drift | T-1038 |
| pair | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/pair-dark-pair.png | not built yet | Deferred · No page search target for this view |
| pair | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/pair-dark-pair.png | not built yet | Deferred · No page search target for this view |
| pair | Top action cluster · x | 968.7 | 1043.5 | shots/pair-dark-pair.png | not built yet | Deferred · No page search target for this view |
| pair | Top action cluster · width | 227.5 | 177.5 | shots/pair-dark-pair.png | not built yet | Deferred · No page search target for this view |
| pair | Action cluster · extra Member offset after Search slot | 1018.7 without Search | 1043.5 | shots/pair-dark-pair.png | drift | T-1038 |
| pair | Messages position | Communication · third rail slot | Fourth Main link | shots/pair-light-pair.png | drift | T-1038 |
| pair | Rail order | Intelligence before Launch | Launch before Intelligence | shots/pair-light-pair.png | drift | T-1038 |
| pair | Pair navigation | Position and arrows | Back to queue | shots/pair-light-pair.png | drift | T-1040 |
| pair | Record headings | Directional arrow | Stays and Merges in labels | shots/pair-light-pair.png | drift | T-1040 |
| pair | Survivor | Left retained | Switch survivor control | shots/pair-light-pair.png | drift | T-1040 |
| pair | Fields | Stage selectable | Stage summarized below contact choices | shots/pair-light-pair.png | drift | T-1040 |
| pair | Impact | Per-kind counts | Follow-up summary and conflict guidance | shots/pair-light-pair.png | drift | T-1040 |
| pair | Undo | Inset with example deadline | Lower inset with conditions | shots/pair-light-pair.png | drift | T-1040 |
| pair | Merge | Right aligned full row | Next to Keep both | shots/pair-light-pair.png | drift | T-1040 |
| pair | Dismiss | Not the same person inline | Separate Not a duplicate | shots/pair-light-pair.png | drift | T-1040 |
| pair | Main · x | 344.8 | 333.9 | shots/pair-light-pair.png | drift | T-1038 |
| pair | Main · width | 490.3 | 586.8 | shots/pair-light-pair.png | drift | T-1038 |
| pair | Main · gap | 2px | normal | shots/pair-light-pair.png | drift | T-1038 |
| pair | Rail container · y | 325 | 344.5 | shots/pair-light-pair.png | drift | T-1038 |
| pair | Rail container · height | 222 | 170 | shots/pair-light-pair.png | drift | T-1038 |
| pair | Overview control · x | 352.8 | 341.9 | shots/pair-light-pair.png | drift | T-1038 |
| pair | Overview control · line height | 21.75px | 18px | shots/pair-light-pair.png | drift | T-1038 |
| pair | People control · x | 445.1 | 434.3 | shots/pair-light-pair.png | drift | T-1038 |
| pair | People control · line height | 21.75px | 18px | shots/pair-light-pair.png | drift | T-1038 |
| pair | Meetings control · x | 520.1 | 509.3 | shots/pair-light-pair.png | drift | T-1038 |
| pair | Meetings control · line height | 21.75px | 18px | shots/pair-light-pair.png | drift | T-1038 |
| pair | Tasks control · x | 611.5 | 697.1 | shots/pair-light-pair.png | drift | T-1038 |
| pair | Tasks control · line height | 21.75px | 18px | shots/pair-light-pair.png | drift | T-1038 |
| pair | Ministries control · x | 677.1 | 762.8 | shots/pair-light-pair.png | drift | T-1038 |
| pair | Ministries control · line height | 21.75px | 18px | shots/pair-light-pair.png | drift | T-1038 |
| pair | Wiki control · x | 771.8 | 857.5 | shots/pair-light-pair.png | drift | T-1038 |
| pair | Wiki control · line height | 21.75px | 18px | shots/pair-light-pair.png | drift | T-1038 |
| pair | Launch control · y | 387 | 354.5 | shots/pair-light-pair.png | drift | T-1038 |
| pair | Plant Intelligence control · y | 335 | 406.5 | shots/pair-light-pair.png | drift | T-1038 |
| pair | Documents control · y | 491 | 458.5 | shots/pair-light-pair.png | drift | T-1038 |
| pair | Notifications control · x | 1026.7 | 1051.5 | shots/pair-light-pair.png | drift | T-1038 |
| pair | Notifications control · padding | 1px 6px | 0px | shots/pair-light-pair.png | drift | T-1038 |
| pair | Ask Evry control · x | 1076.7 | 1101.5 | shots/pair-light-pair.png | drift | T-1038 |
| pair | Guide control · padding | 1px 6px | 0px | shots/pair-light-pair.png | drift | T-1038 |
| pair | Send feedback control · padding | 1px 6px | 0px | shots/pair-light-pair.png | drift | T-1038 |
| pair | Page title · height | 54.6 | 42 | shots/pair-light-pair.png | drift | T-1038 |
| pair | Page title · size | 52px | 40px | shots/pair-light-pair.png | drift | T-1038 |
| pair | Page title · weight | 500 | 400 | shots/pair-light-pair.png | drift | T-1038 |
| pair | Page title · line height | 54.6px | 42px | shots/pair-light-pair.png | drift | T-1038 |
| pair | Page title · tracking | -1.04px | -0.8px | shots/pair-light-pair.png | drift | T-1038 |
| pair | Breadcrumb chevron · y | 111.1 | 110.1 | shots/pair-light-pair.png | drift | T-1037 |
| pair | Breadcrumb chevron · width | 14 | 16 | shots/pair-light-pair.png | drift | T-1037 |
| pair | Breadcrumb chevron · height | 14 | 16 | shots/pair-light-pair.png | drift | T-1037 |
| pair | Merge · x | 1251.1 | 1175.4 | shots/pair-light-pair.png | drift | T-1037 |
| pair | Merge · y | 707 | 550.5 | shots/pair-light-pair.png | drift | T-1037 |
| pair | Merge · width | 147.9 | 106 | shots/pair-light-pair.png | drift | T-1037 |
| pair | First content surface · y | 248.6 | 236 | shots/pair-light-pair.png | drift | T-1037 |
| pair | First content surface · height | 560.5 | 651.7 | shots/pair-light-pair.png | drift | T-1037 |
| pair | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/pair-dark-pair.png | drift | T-1038 |
| pair | Launch control icon · y | 398 | 365.5 | shots/pair-light-pair.png | drift | T-1038 |
| pair | Plant Intelligence control icon · y | 346 | 417.5 | shots/pair-light-pair.png | drift | T-1038 |
| pair | Documents control icon · y | 502 | 469.5 | shots/pair-light-pair.png | drift | T-1038 |
| pair | Light mode control · padding | 1px 6px | 0px | shots/pair-light-pair.png | drift | T-1038 |
| pair | Dark mode control · padding | 1px 6px | 0px | shots/pair-light-pair.png | drift | T-1038 |
| pair | Notifications control icon · x | 1036.7 | 1061.5 | shots/pair-light-pair.png | drift | T-1038 |
| pair | Account · x | 1206.2 | 1231 | shots/pair-light-pair.png | drift | T-1038 |
| pair | Account · width | 194.8 | 170 | shots/pair-light-pair.png | drift | T-1038 |
| pair | Account avatar · x | 1216.2 | 1241 | shots/pair-light-pair.png | drift | T-1038 |
| pair | Page title · width | 481.8 | 1293 | shots/pair-light-pair.png | drift | T-1038 |
| review-dup | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/review-dup-light-pair.png | not built yet | Deferred · No page search target for this view |
| review-dup | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/review-dup-light-pair.png | not built yet | Deferred · No page search target for this view |
| review-dup | Top action cluster · x | 968.7 | 1018.7 | shots/review-dup-light-pair.png | not built yet | Deferred · No page search target for this view |
| review-dup | Top action cluster · width | 227.5 | 177.5 | shots/review-dup-light-pair.png | not built yet | Deferred · No page search target for this view |
| review-dup | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/review-dup-dark-pair.png | not built yet | Deferred · No page search target for this view |
| review-dup | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/review-dup-dark-pair.png | not built yet | Deferred · No page search target for this view |
| review-dup | Top action cluster · x | 968.7 | 1018.7 | shots/review-dup-dark-pair.png | not built yet | Deferred · No page search target for this view |
| review-dup | Top action cluster · width | 227.5 | 177.5 | shots/review-dup-dark-pair.png | not built yet | Deferred · No page search target for this view |
| review-dup | Messages position | Communication · third rail slot | Fourth Main link | shots/review-dup-light-pair.png | drift | T-1038 |
| review-dup | Rail order | Intelligence before Launch | Launch before Intelligence | shots/review-dup-light-pair.png | drift | T-1038 |
| review-dup | File | Name and count | Name and short count line | shots/review-dup-light-pair.png | drift | T-1040 |
| review-dup | Header exit | Cancel | Choose another file | shots/review-dup-light-pair.png | drift | T-1040 |
| review-dup | Stepper | Match columns | Fixed header schema | shots/review-dup-light-pair.png | not built yet | Deferred · No arbitrary column mapping |
| review-dup | Review index | Step three | Step two | shots/review-dup-light-pair.png | drift | T-1040 |
| review-dup | Fourth tile | Empty rows | Rows in file | shots/review-dup-light-pair.png | drift | T-1040 |
| review-dup | Invalid rows | Errors segment | Need a fix | shots/review-dup-light-pair.png | drift | T-1040 |
| review-dup | Step marker corners | Round number markers | Rectangular steps with active fill | shots/review-dup-light-pair.png | drift | T-1037 |
| review-dup | Main · x | 344.8 | 321.5 | shots/review-dup-light-pair.png | drift | T-1038 |
| review-dup | Main · width | 490.3 | 586.8 | shots/review-dup-light-pair.png | drift | T-1038 |
| review-dup | Main · gap | 2px | normal | shots/review-dup-light-pair.png | drift | T-1038 |
| review-dup | Rail container · y | 325 | 344.5 | shots/review-dup-light-pair.png | drift | T-1038 |
| review-dup | Rail container · height | 222 | 170 | shots/review-dup-light-pair.png | drift | T-1038 |
| review-dup | Overview control · x | 352.8 | 329.5 | shots/review-dup-light-pair.png | drift | T-1038 |
| review-dup | Overview control · line height | 21.75px | 18px | shots/review-dup-light-pair.png | drift | T-1038 |
| review-dup | People control · x | 445.1 | 421.9 | shots/review-dup-light-pair.png | drift | T-1038 |
| review-dup | People control · line height | 21.75px | 18px | shots/review-dup-light-pair.png | drift | T-1038 |
| review-dup | Meetings control · x | 520.1 | 496.8 | shots/review-dup-light-pair.png | drift | T-1038 |
| review-dup | Meetings control · line height | 21.75px | 18px | shots/review-dup-light-pair.png | drift | T-1038 |
| review-dup | Tasks control · x | 611.5 | 684.7 | shots/review-dup-light-pair.png | drift | T-1038 |
| review-dup | Tasks control · line height | 21.75px | 18px | shots/review-dup-light-pair.png | drift | T-1038 |
| review-dup | Ministries control · x | 677.1 | 750.4 | shots/review-dup-light-pair.png | drift | T-1038 |
| review-dup | Ministries control · line height | 21.75px | 18px | shots/review-dup-light-pair.png | drift | T-1038 |
| review-dup | Wiki control · x | 771.8 | 845 | shots/review-dup-light-pair.png | drift | T-1038 |
| review-dup | Wiki control · line height | 21.75px | 18px | shots/review-dup-light-pair.png | drift | T-1038 |
| review-dup | Launch control · y | 387 | 354.5 | shots/review-dup-light-pair.png | drift | T-1038 |
| review-dup | Plant Intelligence control · y | 335 | 406.5 | shots/review-dup-light-pair.png | drift | T-1038 |
| review-dup | Documents control · y | 491 | 458.5 | shots/review-dup-light-pair.png | drift | T-1038 |
| review-dup | Notifications control · padding | 1px 6px | 0px | shots/review-dup-light-pair.png | drift | T-1038 |
| review-dup | Guide control · padding | 1px 6px | 0px | shots/review-dup-light-pair.png | drift | T-1038 |
| review-dup | Send feedback control · padding | 1px 6px | 0px | shots/review-dup-light-pair.png | drift | T-1038 |
| review-dup | Page title · weight | 500 | 400 | shots/review-dup-light-pair.png | drift | T-1038 |
| review-dup | Breadcrumb chevron · y | 111.1 | 110.1 | shots/review-dup-light-pair.png | drift | T-1037 |
| review-dup | Breadcrumb chevron · width | 14 | 16 | shots/review-dup-light-pair.png | drift | T-1037 |
| review-dup | Breadcrumb chevron · height | 14 | 16 | shots/review-dup-light-pair.png | drift | T-1037 |
| review-dup | First content surface · y | 316.6 | 318.6 | shots/review-dup-light-pair.png | drift | T-1037 |
| review-dup | First content surface · width | 308.3 | 311.3 | shots/review-dup-light-pair.png | drift | T-1037 |
| review-dup | First content surface · height | 139.1 | 138.9 | shots/review-dup-light-pair.png | drift | T-1037 |
| review-dup | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/review-dup-dark-pair.png | drift | T-1038 |
| review-dup | Launch control icon · y | 398 | 365.5 | shots/review-dup-light-pair.png | drift | T-1038 |
| review-dup | Plant Intelligence control icon · y | 346 | 417.5 | shots/review-dup-light-pair.png | drift | T-1038 |
| review-dup | Documents control icon · y | 502 | 469.5 | shots/review-dup-light-pair.png | drift | T-1038 |
| review-dup | Light mode control · padding | 1px 6px | 0px | shots/review-dup-light-pair.png | drift | T-1038 |
| review-dup | Dark mode control · padding | 1px 6px | 0px | shots/review-dup-light-pair.png | drift | T-1038 |
| review-dup | Page title · width | 314.5 | 952.4 | shots/review-dup-light-pair.png | drift | T-1038 |
| review-dup | Rows to check · y | 502.8 | 504.5 | shots/review-dup-light-pair.png | drift | T-1040 |
| review-dup | Rows to check · width | 951.5 | 916.5 | shots/review-dup-light-pair.png | drift | T-1040 |
| review-dup | Rows to check · height | 26.4 | 31.9 | shots/review-dup-light-pair.png | drift | T-1040 |
| review-dup | Rows to check · line height | 26.4px | 31.9px | shots/review-dup-light-pair.png | drift | T-1040 |
| review-dup | Duplicates · x | 1106.5 | 1071.5 | shots/review-dup-light-pair.png | drift | T-1037 |
| review-dup | Duplicates · y | 506.8 | 508.5 | shots/review-dup-light-pair.png | drift | T-1037 |
| review-dup | Duplicates · width | 110.6 | 115 | shots/review-dup-light-pair.png | drift | T-1037 |
| review-dup | Duplicates · height | 34 | 30 | shots/review-dup-light-pair.png | drift | T-1037 |
| review-dup | Duplicates · size | 14px | 13px | shots/review-dup-light-pair.png | drift | T-1037 |
| review-dup | Duplicates · line height | 20.3px | 18.5714px | shots/review-dup-light-pair.png | drift | T-1037 |
| review-dup | Duplicates · padding | 0px 14px | 0px 12px | shots/review-dup-light-pair.png | drift | T-1037 |
| review-dup | All · x | 1300.8 | 1300.9 | shots/review-dup-light-pair.png | drift | T-1037 |
| review-dup | All · y | 506.8 | 508.5 | shots/review-dup-light-pair.png | drift | T-1037 |
| review-dup | All · width | 65.2 | 65.1 | shots/review-dup-light-pair.png | drift | T-1037 |
| review-dup | All · height | 34 | 30 | shots/review-dup-light-pair.png | drift | T-1037 |
| review-dup | All · size | 14px | 13px | shots/review-dup-light-pair.png | drift | T-1037 |
| review-dup | All · line height | 20.3px | 18.5714px | shots/review-dup-light-pair.png | drift | T-1037 |
| review-dup | All · padding | 0px 14px | 0px 12px | shots/review-dup-light-pair.png | drift | T-1037 |
| review-dup | Rows to check · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/review-dup-dark-pair.png | drift | T-1040 |
| member-tasks | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/member-tasks-light-pair.png | wiring-only | T-1038 · `TasksScreen` title query |
| member-tasks | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/member-tasks-light-pair.png | wiring-only | T-1038 · `TasksScreen` title query |
| member-tasks | Top action cluster · x | 968.7 | 1036.1 | shots/member-tasks-light-pair.png | wiring-only | T-1038 · `TasksScreen` title query |
| member-tasks | Top action cluster · width | 227.5 | 177.5 | shots/member-tasks-light-pair.png | wiring-only | T-1038 · `TasksScreen` title query |
| member-tasks | Task filter bar · lines | One row | Two rows from Linked to onward | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Task filter bar · y | 315.3 | 307.6 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Task filter bar · height | 46 | 100 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Task filter bar · gap | 12px | 10px | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Task search field · y | 315.3 | 307.6 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Task search field · height | 40 | 44 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Task search icon · y | 326.3 | 320.6 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Task search input · y | 324.2 | 307.6 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Task search input · height | 22.3 | 44 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Task search input · padding | 1px 2px | 0px | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Type → Category · x | 423 | 773.9 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Type → Category · y | 317.3 | 309.6 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Type → Category · width | 93.2 | 121.6 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Type → Category · height | 36 | 40 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Type → Category value · x | 477.3 | 856.6 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Type → Category value · y | 325.2 | 319.5 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Due chip · x | 528.2 | 368.7 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Due chip · y | 317.3 | 361.6 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Due chip · width | 125.4 | 87 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Due chip · height | 36 | 40 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Due value · x | 576.3 | 416.8 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Due value · y | 325.2 | 371.5 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Due value · width | 63.4 | 24.9 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Sort button · y | 318.3 | 364.6 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Sort button · line-height | 18.85px | 18.5714px | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Sort icon · y | 327.3 | 373.6 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Status chip · origin | No separate chip | (421, 309.6) | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Status chip · width | No separate chip | 224 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Status chip · height | No separate chip | 40 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Status chip · fill | No separate chip | rgb(255, 235, 214) | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Priority chip · origin | No separate chip | (655, 309.6) | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Priority chip · width | No separate chip | 108.9 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Priority chip · height | No separate chip | 40 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Priority chip · fill | No separate chip | rgb(255, 255, 255) | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Linked to chip · origin | No separate chip | (131, 361.6) | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Linked to chip · width | No separate chip | 121.5 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Linked to chip · height | No separate chip | 40 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Linked to chip · fill | No separate chip | rgb(255, 255, 255) | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Team chip · origin | No separate chip | (262.5, 361.6) | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Team chip · width | No separate chip | 96.3 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Team chip · height | No separate chip | 40 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Team chip · fill | No separate chip | rgb(255, 255, 255) | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Status reset | Absent | 32 × 32 inside Status | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Status reset glyph | Absent | 16 × 16 cross | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/member-tasks-dark-pair.png | wiring-only | T-1038 · `TasksScreen` title query |
| member-tasks | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/member-tasks-dark-pair.png | wiring-only | T-1038 · `TasksScreen` title query |
| member-tasks | Top action cluster · x | 968.7 | 1036.1 | shots/member-tasks-dark-pair.png | wiring-only | T-1038 · `TasksScreen` title query |
| member-tasks | Top action cluster · width | 227.5 | 177.5 | shots/member-tasks-dark-pair.png | wiring-only | T-1038 · `TasksScreen` title query |
| member-tasks | Task filter bar · lines | One row | Two rows from Linked to onward | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Task filter bar · y | 315.3 | 307.6 | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Task filter bar · height | 46 | 100 | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Task filter bar · gap | 12px | 10px | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Task search field · y | 315.3 | 307.6 | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Task search field · height | 40 | 44 | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Task search icon · y | 326.3 | 320.6 | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Task search input · y | 324.2 | 307.6 | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Task search input · height | 22.3 | 44 | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Task search input · padding | 1px 2px | 0px | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Type → Category · x | 423 | 773.9 | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Type → Category · y | 317.3 | 309.6 | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Type → Category · width | 93.2 | 121.6 | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Type → Category · height | 36 | 40 | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Type → Category · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Type → Category value · x | 477.3 | 856.6 | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Type → Category value · y | 325.2 | 319.5 | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Due chip · x | 528.2 | 368.7 | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Due chip · y | 317.3 | 361.6 | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Due chip · width | 125.4 | 87 | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Due chip · height | 36 | 40 | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Due chip · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Due value · x | 576.3 | 416.8 | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Due value · y | 325.2 | 371.5 | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Due value · width | 63.4 | 24.9 | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Sort button · y | 318.3 | 364.6 | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Sort button · line-height | 18.85px | 18.5714px | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Sort icon · y | 327.3 | 373.6 | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Status chip · origin | No separate chip | (421, 309.6) | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Status chip · width | No separate chip | 224 | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Status chip · height | No separate chip | 40 | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Status chip · fill | No separate chip | rgb(54, 36, 26) | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Priority chip · origin | No separate chip | (655, 309.6) | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Priority chip · width | No separate chip | 108.9 | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Priority chip · height | No separate chip | 40 | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Priority chip · fill | No separate chip | rgb(28, 32, 38) | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Linked to chip · origin | No separate chip | (131, 361.6) | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Linked to chip · width | No separate chip | 121.5 | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Linked to chip · height | No separate chip | 40 | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Linked to chip · fill | No separate chip | rgb(28, 32, 38) | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Team chip · origin | No separate chip | (262.5, 361.6) | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Team chip · width | No separate chip | 96.3 | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Team chip · height | No separate chip | 40 | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Team chip · fill | No separate chip | rgb(28, 32, 38) | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Status reset | Absent | 32 × 32 inside Status | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Status reset glyph | Absent | 16 × 16 cross | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Rail order | Intelligence before Launch | Launch without Intelligence | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Access request | Ask for access button | Absent | shots/member-tasks-light-pair.png | not built yet | Deferred · No in-frame seat elevation request action |
| member-tasks | Scope count | Mine badge | Count outside tab | shots/member-tasks-light-pair.png | wiring-only | T-1040 · task `topLevelTotal` |
| member-tasks | Filter type | Type picker | Category and linked entity | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Due | Active week chip | Any default | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Priority | No visible picker | Separate filter | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Status | No visible chip | Highlighted removable status | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Follow-up alert | Warm gradient and handoff | Separate Follow-ups entry | shots/member-tasks-light-pair.png | wiring-only | T-1040 · follow-up queue and task `byDue.overdue` |
| member-tasks | Return comparison | Late calls halve returns | No causal statement | shots/member-tasks-light-pair.png | not built yet | Deferred · No validated attribution model for this claim |
| member-tasks | Weekly progress | Ring by work type | Counts by status | shots/member-tasks-light-pair.png | wiring-only | T-1040 · task category, due date and completion state |
| member-tasks | Rail mail icon | Third middle slot | Omitted for Member | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Main · x | 344.8 | 378.5 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Main · gap | 2px | normal | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Rail container · y | 325 | 364 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Rail container · height | 222 | 118 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Overview control · x | 352.8 | 386.5 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Overview control · line height | 21.75px | 18px | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | People control · x | 445.1 | 478.8 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | People control · line height | 21.75px | 18px | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Meetings control · x | 520.1 | 553.8 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Meetings control · line height | 21.75px | 18px | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Tasks control · x | 611.5 | 645.2 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Tasks control · line height | 21.75px | 18px | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Ministries control · x | 677.1 | 710.8 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Ministries control · line height | 21.75px | 18px | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Wiki control · x | 771.8 | 805.5 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Wiki control · line height | 21.75px | 18px | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Launch control · y | 387 | 374 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Documents control · y | 491 | 426 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Notifications control · x | 1026.7 | 1044.1 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Notifications control · padding | 1px 6px | 0px | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Ask Evry control · x | 1076.7 | 1094.1 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Guide control · padding | 1px 6px | 0px | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Send feedback control · padding | 1px 6px | 0px | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Page title · y | 184 | 170.3 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Page title · weight | 500 | 400 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | First content surface · y | 294.3 | 280.6 | shots/member-tasks-light-pair.png | drift | T-1037 |
| member-tasks | First content surface · height | 657.8 | 464.2 | shots/member-tasks-light-pair.png | drift | T-1037 |
| member-tasks | First content surface · padding | 20px 18px | 26px 18px | shots/member-tasks-light-pair.png | drift | T-1037 |
| member-tasks | First content surface · gap | normal | 8px | shots/member-tasks-light-pair.png | drift | T-1037 |
| member-tasks | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-tasks-dark-pair.png | drift | T-1038 |
| member-tasks | Launch control icon · y | 398 | 385 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Documents control icon · y | 502 | 437 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Light mode control · padding | 1px 6px | 0px | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Dark mode control · padding | 1px 6px | 0px | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Notifications control icon · x | 1036.7 | 1054.1 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Account · x | 1206.2 | 1223.6 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Account · width | 194.8 | 177.4 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Account avatar · x | 1216.2 | 1233.6 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Page title · width | 306 | 1030.5 | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Mine · x | 1274.7 | 1164.5 | shots/member-tasks-light-pair.png | drift | T-1037 |
| member-tasks | Mine · y | 230.3 | 215.6 | shots/member-tasks-light-pair.png | drift | T-1037 |
| member-tasks | Mine · width | 74.1 | 59.8 | shots/member-tasks-light-pair.png | drift | T-1037 |
| member-tasks | All · x | 1350.9 | 1226.3 | shots/member-tasks-light-pair.png | drift | T-1037 |
| member-tasks | All · y | 230.3 | 215.6 | shots/member-tasks-light-pair.png | drift | T-1037 |
| member-person | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/member-person-light-pair.png | not built yet | Deferred · No page search target for this view |
| member-person | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/member-person-light-pair.png | not built yet | Deferred · No page search target for this view |
| member-person | Top action cluster · x | 968.7 | 1036.1 | shots/member-person-light-pair.png | not built yet | Deferred · No page search target for this view |
| member-person | Top action cluster · width | 227.5 | 177.5 | shots/member-person-light-pair.png | not built yet | Deferred · No page search target for this view |
| member-person | Action cluster · extra Member offset after Search slot | 1018.7 without Search | 1036.1 | shots/member-person-light-pair.png | drift | T-1038 |
| member-person | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/member-person-dark-pair.png | not built yet | Deferred · No page search target for this view |
| member-person | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/member-person-dark-pair.png | not built yet | Deferred · No page search target for this view |
| member-person | Top action cluster · x | 968.7 | 1036.1 | shots/member-person-dark-pair.png | not built yet | Deferred · No page search target for this view |
| member-person | Top action cluster · width | 227.5 | 177.5 | shots/member-person-dark-pair.png | not built yet | Deferred · No page search target for this view |
| member-person | Action cluster · extra Member offset after Search slot | 1018.7 without Search | 1036.1 | shots/member-person-dark-pair.png | drift | T-1038 |
| member-person | Rail order | Intelligence before Launch | Launch without Intelligence | shots/member-person-light-pair.png | drift | T-1038 |
| member-person | Access request | Ask for access button | Absent | shots/member-person-light-pair.png | not built yet | Deferred · No in-frame seat elevation request action |
| member-person | Stage | Large chip beside name | Compact status | shots/member-person-light-pair.png | drift | T-1037 |
| member-person | Subtitle | Household, tag, first visit and inviter | Household where available and added date | shots/member-person-light-pair.png | drift | T-1040 |
| member-person | Email shortcut | Header envelope | No icon here | shots/member-person-light-pair.png | wiring-only | T-1040 · `plantPerson` email when visible |
| member-person | Phone shortcut | Header handset | No icon here | shots/member-person-light-pair.png | wiring-only | T-1040 · `plantPerson` phone when visible |
| member-person | Journey | Horizontal milestones with dates | Activity farther down | shots/member-person-light-pair.png | wiring-only | T-1040 · person activity, stage changes, interview and commitment records |
| member-person | Pace | On pace marker | Absent | shots/member-person-light-pair.png | not built yet | Deferred · No per-person journey pace verdict |
| member-person | Summary | Green Evry card | No inline card, launcher separate | shots/member-person-light-pair.png | wiring-only | T-1040 · person activity and existing contextual Ask Evry |
| member-person | Details | Below recommendation | First right panel | shots/member-person-light-pair.png | drift | T-1040 |
| member-person | Household | Avatar cluster in Details | Dedicated panel | shots/member-person-light-pair.png | drift | T-1040 |
| member-person | Background check | Clearance and date | Missing | shots/member-person-light-pair.png | not built yet | Deferred · No church person clearance field |
| member-person | Rail mail icon | Third middle slot | Omitted for Member | shots/member-person-light-pair.png | drift | T-1038 |
| member-person | Assessments | 4 C’s and Interview panels | Follow-ups, contact and activity in permitted view | shots/member-person-light-pair.png | drift | T-1040 |
| member-person | Main · x | 344.8 | 378.5 | shots/member-person-light-pair.png | drift | T-1038 |
| member-person | Main · gap | 2px | normal | shots/member-person-light-pair.png | drift | T-1038 |
| member-person | Rail container · y | 325 | 364 | shots/member-person-light-pair.png | drift | T-1038 |
| member-person | Rail container · height | 222 | 118 | shots/member-person-light-pair.png | drift | T-1038 |
| member-person | Overview control · x | 352.8 | 386.5 | shots/member-person-light-pair.png | drift | T-1038 |
| member-person | Overview control · line height | 21.75px | 18px | shots/member-person-light-pair.png | drift | T-1038 |
| member-person | People control · x | 445.1 | 478.8 | shots/member-person-light-pair.png | drift | T-1038 |
| member-person | People control · line height | 21.75px | 18px | shots/member-person-light-pair.png | drift | T-1038 |
| member-person | Meetings control · x | 520.1 | 553.8 | shots/member-person-light-pair.png | drift | T-1038 |
| member-person | Meetings control · line height | 21.75px | 18px | shots/member-person-light-pair.png | drift | T-1038 |
| member-person | Tasks control · x | 611.5 | 645.2 | shots/member-person-light-pair.png | drift | T-1038 |
| member-person | Tasks control · line height | 21.75px | 18px | shots/member-person-light-pair.png | drift | T-1038 |
| member-person | Ministries control · x | 677.1 | 710.8 | shots/member-person-light-pair.png | drift | T-1038 |
| member-person | Ministries control · line height | 21.75px | 18px | shots/member-person-light-pair.png | drift | T-1038 |
| member-person | Wiki control · x | 771.8 | 805.5 | shots/member-person-light-pair.png | drift | T-1038 |
| member-person | Wiki control · line height | 21.75px | 18px | shots/member-person-light-pair.png | drift | T-1038 |
| member-person | Launch control · y | 387 | 374 | shots/member-person-light-pair.png | drift | T-1038 |
| member-person | Documents control · y | 491 | 426 | shots/member-person-light-pair.png | drift | T-1038 |
| member-person | Notifications control · x | 1026.7 | 1044.1 | shots/member-person-light-pair.png | drift | T-1038 |
| member-person | Notifications control · padding | 1px 6px | 0px | shots/member-person-light-pair.png | drift | T-1038 |
| member-person | Ask Evry control · x | 1076.7 | 1094.1 | shots/member-person-light-pair.png | drift | T-1038 |
| member-person | Guide control · padding | 1px 6px | 0px | shots/member-person-light-pair.png | drift | T-1038 |
| member-person | Send feedback control · padding | 1px 6px | 0px | shots/member-person-light-pair.png | drift | T-1038 |
| member-person | Page title · y | 224.4 | 216.7 | shots/member-person-light-pair.png | drift | T-1038 |
| member-person | Page title · weight | 500 | 400 | shots/member-person-light-pair.png | drift | T-1038 |
| member-person | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-person-dark-pair.png | drift | T-1038 |
| member-person | Launch control icon · y | 398 | 385 | shots/member-person-light-pair.png | drift | T-1038 |
| member-person | Documents control icon · y | 502 | 437 | shots/member-person-light-pair.png | drift | T-1038 |
| member-person | Light mode control · padding | 1px 6px | 0px | shots/member-person-light-pair.png | drift | T-1038 |
| member-person | Dark mode control · padding | 1px 6px | 0px | shots/member-person-light-pair.png | drift | T-1038 |
| member-person | Notifications control icon · x | 1036.7 | 1054.1 | shots/member-person-light-pair.png | drift | T-1038 |
| member-person | Account · x | 1206.2 | 1223.6 | shots/member-person-light-pair.png | drift | T-1038 |
| member-person | Account · width | 194.8 | 177.4 | shots/member-person-light-pair.png | drift | T-1038 |
| member-person | Account avatar · x | 1216.2 | 1233.6 | shots/member-person-light-pair.png | drift | T-1038 |
| member-person | People · y | 184 | 170.3 | shots/member-person-light-pair.png | drift | T-1040 |
| member-meetings | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/member-meetings-light-pair.png | not built yet | Deferred · No page search target for this view |
| member-meetings | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/member-meetings-light-pair.png | not built yet | Deferred · No page search target for this view |
| member-meetings | Top action cluster · x | 968.7 | 1036.1 | shots/member-meetings-light-pair.png | not built yet | Deferred · No page search target for this view |
| member-meetings | Top action cluster · width | 227.5 | 177.5 | shots/member-meetings-light-pair.png | not built yet | Deferred · No page search target for this view |
| member-meetings | Action cluster · extra Member offset after Search slot | 1018.7 without Search | 1036.1 | shots/member-meetings-light-pair.png | drift | T-1038 |
| member-meetings | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/member-meetings-dark-pair.png | not built yet | Deferred · No page search target for this view |
| member-meetings | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/member-meetings-dark-pair.png | not built yet | Deferred · No page search target for this view |
| member-meetings | Top action cluster · x | 968.7 | 1036.1 | shots/member-meetings-dark-pair.png | not built yet | Deferred · No page search target for this view |
| member-meetings | Top action cluster · width | 227.5 | 177.5 | shots/member-meetings-dark-pair.png | not built yet | Deferred · No page search target for this view |
| member-meetings | Action cluster · extra Member offset after Search slot | 1018.7 without Search | 1036.1 | shots/member-meetings-dark-pair.png | drift | T-1038 |
| member-meetings | Rail order | Intelligence before Launch | Launch without Intelligence | shots/member-meetings-light-pair.png | drift | T-1038 |
| member-meetings | Access request | Ask for access button | Absent | shots/member-meetings-light-pair.png | not built yet | Deferred · No in-frame seat elevation request action |
| member-meetings | Next meeting | Right third with avatar stack | Full-width first card | shots/member-meetings-light-pair.png | drift | T-1040 |
| member-meetings | Responses | Yes and pending by avatars | Progress line with yes fraction | shots/member-meetings-light-pair.png | drift | T-1040 |
| member-meetings | Date segments | Upcoming and Past | All and Held also present | shots/member-meetings-light-pair.png | drift | T-1038 |
| member-meetings | Type segments | Training | Orientation and Practice | shots/member-meetings-light-pair.png | drift | T-1038 |
| member-meetings | Status | No separate dropdown | Status filter | shots/member-meetings-light-pair.png | drift | T-1038 |
| member-meetings | Rail mail icon | Third middle slot | Omitted for Member | shots/member-meetings-light-pair.png | drift | T-1038 |
| member-meetings | Manager actions | Present in Member preview | Suppressed for Member, retain role gate | shots/member-meetings-light-pair.png | drift | T-1040 |
| member-meetings | Vision metrics | Four stats | No metrics before list | shots/member-meetings-light-pair.png | drift | T-1040 |
| member-meetings | Main · x | 344.8 | 378.5 | shots/member-meetings-light-pair.png | drift | T-1038 |
| member-meetings | Main · gap | 2px | normal | shots/member-meetings-light-pair.png | drift | T-1038 |
| member-meetings | Rail container · y | 325 | 364 | shots/member-meetings-light-pair.png | drift | T-1038 |
| member-meetings | Rail container · height | 222 | 118 | shots/member-meetings-light-pair.png | drift | T-1038 |
| member-meetings | Overview control · x | 352.8 | 386.5 | shots/member-meetings-light-pair.png | drift | T-1038 |
| member-meetings | Overview control · line height | 21.75px | 18px | shots/member-meetings-light-pair.png | drift | T-1038 |
| member-meetings | People control · x | 445.1 | 478.8 | shots/member-meetings-light-pair.png | drift | T-1038 |
| member-meetings | People control · line height | 21.75px | 18px | shots/member-meetings-light-pair.png | drift | T-1038 |
| member-meetings | Meetings control · x | 520.1 | 553.8 | shots/member-meetings-light-pair.png | drift | T-1038 |
| member-meetings | Meetings control · line height | 21.75px | 18px | shots/member-meetings-light-pair.png | drift | T-1038 |
| member-meetings | Tasks control · x | 611.5 | 645.2 | shots/member-meetings-light-pair.png | drift | T-1038 |
| member-meetings | Tasks control · line height | 21.75px | 18px | shots/member-meetings-light-pair.png | drift | T-1038 |
| member-meetings | Ministries control · x | 677.1 | 710.8 | shots/member-meetings-light-pair.png | drift | T-1038 |
| member-meetings | Ministries control · line height | 21.75px | 18px | shots/member-meetings-light-pair.png | drift | T-1038 |
| member-meetings | Wiki control · x | 771.8 | 805.5 | shots/member-meetings-light-pair.png | drift | T-1038 |
| member-meetings | Wiki control · line height | 21.75px | 18px | shots/member-meetings-light-pair.png | drift | T-1038 |
| member-meetings | Launch control · y | 387 | 374 | shots/member-meetings-light-pair.png | drift | T-1038 |
| member-meetings | Documents control · y | 491 | 426 | shots/member-meetings-light-pair.png | drift | T-1038 |
| member-meetings | Notifications control · x | 1026.7 | 1044.1 | shots/member-meetings-light-pair.png | drift | T-1038 |
| member-meetings | Notifications control · padding | 1px 6px | 0px | shots/member-meetings-light-pair.png | drift | T-1038 |
| member-meetings | Ask Evry control · x | 1076.7 | 1094.1 | shots/member-meetings-light-pair.png | drift | T-1038 |
| member-meetings | Guide control · padding | 1px 6px | 0px | shots/member-meetings-light-pair.png | drift | T-1038 |
| member-meetings | Send feedback control · padding | 1px 6px | 0px | shots/member-meetings-light-pair.png | drift | T-1038 |
| member-meetings | Page title · y | 184 | 170.3 | shots/member-meetings-light-pair.png | drift | T-1038 |
| member-meetings | Page title · weight | 500 | 400 | shots/member-meetings-light-pair.png | drift | T-1038 |
| member-meetings | Places · x | 1115.6 | 1291.1 | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | Places · y | 224.3 | 210.6 | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | Upcoming · x | 885.5 | 657.1 | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | Upcoming · y | 540.6 | 469.8 | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | Upcoming · width | 95.1 | 86.4 | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | Upcoming · height | 34 | 30 | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | Upcoming · ink | rgb(24, 29, 25) | rgb(77, 83, 97) | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | Upcoming · size | 14px | 13px | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | Upcoming · line height | 20.3px | 18.5714px | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | Upcoming · padding | 0px 14px | 0px 12px | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | Past · x | 982.7 | 745.5 | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | Past · y | 540.6 | 469.8 | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | Past · width | 56.3 | 50.3 | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | Past · height | 34 | 30 | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | Past · size | 14px | 13px | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | Past · line height | 20.3px | 18.5714px | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | Past · padding | 0px 14px | 0px 12px | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | Vision · x | 1150.5 | 953.2 | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | Vision · y | 540.6 | 469.8 | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | Vision · width | 68.3 | 61.5 | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | Vision · height | 34 | 30 | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | Vision · size | 14px | 13px | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | Vision · line height | 20.3px | 18.5714px | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | Vision · padding | 0px 14px | 0px 12px | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | Team · x | 1220.8 | 1112.6 | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | Team · y | 540.6 | 469.8 | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | Team · width | 63.4 | 56.8 | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | Team · height | 34 | 30 | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | Team · size | 14px | 13px | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | Team · line height | 20.3px | 18.5714px | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | Team · padding | 0px 14px | 0px 12px | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | All types · x | 1063 | 873.7 | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | All types · y | 540.6 | 469.8 | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | All types · width | 85.5 | 77.5 | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | All types · height | 34 | 30 | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | All types · size | 14px | 13px | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | All types · line height | 20.3px | 18.5714px | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | All types · padding | 0px 14px | 0px 12px | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | When · x | 456.8 | 404.2 | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | When · y | 598.6 | 525.8 | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | When · width | 219.1 | 247.3 | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | When · height | 31.8 | 31.6 | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | When · line height | 18.85px | 18.5714px | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | Where · x | 675.9 | 651.5 | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | Where · y | 598.6 | 525.8 | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | Where · width | 199 | 279.7 | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | Where · height | 31.8 | 31.6 | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | Where · line height | 18.85px | 18.5714px | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-meetings-dark-pair.png | drift | T-1038 |
| member-meetings | Upcoming · ink | rgb(238, 240, 244) | rgb(177, 183, 194) | shots/member-meetings-dark-pair.png | drift | T-1037 |
| member-meetings | Launch control icon · y | 398 | 385 | shots/member-meetings-light-pair.png | drift | T-1038 |
| member-meetings | Documents control icon · y | 502 | 437 | shots/member-meetings-light-pair.png | drift | T-1038 |
| member-meetings | Light mode control · padding | 1px 6px | 0px | shots/member-meetings-light-pair.png | drift | T-1038 |
| member-meetings | Dark mode control · padding | 1px 6px | 0px | shots/member-meetings-light-pair.png | drift | T-1038 |
| member-meetings | Notifications control icon · x | 1036.7 | 1054.1 | shots/member-meetings-light-pair.png | drift | T-1038 |
| member-meetings | Account · x | 1206.2 | 1223.6 | shots/member-meetings-light-pair.png | drift | T-1038 |
| member-meetings | Account · width | 194.8 | 177.4 | shots/member-meetings-light-pair.png | drift | T-1038 |
| member-meetings | Account avatar · x | 1216.2 | 1233.6 | shots/member-meetings-light-pair.png | drift | T-1038 |
| member-meetings | Page title · width | 317.8 | 1161.1 | shots/member-meetings-light-pair.png | drift | T-1038 |
| member-meetings | Places icon · x | 1133.6 | 1309.1 | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | Places icon · y | 237.3 | 223.6 | shots/member-meetings-light-pair.png | drift | T-1037 |
| member-meetings | All meetings · y | 536.6 | 465.8 | shots/member-meetings-light-pair.png | drift | T-1040 |
| member-meetings | All meetings · width | 730.5 | 461.1 | shots/member-meetings-light-pair.png | drift | T-1040 |
| member-meetings | Meeting · y | 598.6 | 525.8 | shots/member-meetings-light-pair.png | drift | T-1040 |
| member-meetings | Meeting · width | 321.8 | 269.2 | shots/member-meetings-light-pair.png | drift | T-1040 |
| member-meetings | Meeting · height | 31.8 | 31.6 | shots/member-meetings-light-pair.png | drift | T-1040 |
| member-meetings | Meeting · line height | 18.85px | 18.5714px | shots/member-meetings-light-pair.png | drift | T-1040 |
| member-meetings | RSVPs · x | 874.9 | 931.2 | shots/member-meetings-light-pair.png | drift | T-1040 |
| member-meetings | RSVPs · y | 598.6 | 525.8 | shots/member-meetings-light-pair.png | drift | T-1040 |
| member-meetings | RSVPs · width | 239.4 | 159.5 | shots/member-meetings-light-pair.png | drift | T-1040 |
| member-meetings | RSVPs · height | 31.8 | 31.6 | shots/member-meetings-light-pair.png | drift | T-1040 |
| member-meetings | RSVPs · line height | 18.85px | 18.5714px | shots/member-meetings-light-pair.png | drift | T-1040 |
| member-meetings | All meetings · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-meetings-dark-pair.png | drift | T-1040 |
| member-teams | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/member-teams-light-pair.png | not built yet | Deferred · No page search target for this view |
| member-teams | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/member-teams-light-pair.png | not built yet | Deferred · No page search target for this view |
| member-teams | Top action cluster · x | 968.7 | 1036.1 | shots/member-teams-light-pair.png | not built yet | Deferred · No page search target for this view |
| member-teams | Top action cluster · width | 227.5 | 177.5 | shots/member-teams-light-pair.png | not built yet | Deferred · No page search target for this view |
| member-teams | Action cluster · extra Member offset after Search slot | 1018.7 without Search | 1036.1 | shots/member-teams-light-pair.png | drift | T-1038 |
| member-teams | Worship card · x | 368.6 | 106 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Worship card · y | 595.9 | 461.5 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Worship card · width | 242.6 | 245.8 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Worship card · height | 307.5 | 209.7 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Worship card · padding | 20px 22px | 20px | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Worship icon row · x | 391.6 | 127 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Worship icon row · y | 616.9 | 482.5 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Worship icon row · width | 196.6 | 203.8 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Worship icon row · height | 48 | 44 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Worship icon tile · x | 391.6 | 127 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Worship icon tile · y | 616.9 | 482.5 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Worship icon tile · width | 48 | 44 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Worship icon tile · height | 48 | 44 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Worship icon tile · fill | rgb(202, 251, 220) | rgb(237, 240, 244) | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Worship icon tile · ink | rgb(11, 92, 56) | rgb(52, 56, 67) | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Worship glyph · x | 404.6 | 139 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Worship glyph · y | 629.9 | 494.5 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Worship glyph · width | 22 | 20 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Worship glyph · height | 22 | 20 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Worship glyph · ink | rgb(11, 92, 56) | rgb(52, 56, 67) | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Worship status · x | 516.4 | 254.7 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Worship status · y | 629.9 | 482.5 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Worship status · width | 71.8 | 76.1 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Worship status · line-height | 17.4px | 16px | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Worship title box · x | 391.6 | 127 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Worship title box · y | 680.9 | 542.5 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Worship title box · width | 196.6 | 203.8 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Worship title box · height | 21.6 | 26.1 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Worship leader row · x | 391.6 | 127 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Worship leader row · y | 710.5 | 576.6 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Worship leader row · width | 196.6 | 203.8 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Worship title · line-height | 21.6px | 26.1px | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Worship title · tracking | -0.36px | -0.18px | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Worship status alignment | Centered with icon | Top aligned with icon | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Worship status dot | Staffed green | Forming blue in this fixture | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Worship Roles meter | Progress track | Absent from card | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Worship Training meter | Progress track | Absent from card | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Worship serving total | No serving count | Bottom row | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Hospitality card · x | 631.2 | 629.6 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Hospitality card · y | 595.9 | 461.5 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Hospitality card · width | 242.6 | 245.8 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Hospitality card · height | 307.5 | 209.7 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Hospitality card · padding | 20px 22px | 20px | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Hospitality icon row · x | 654.2 | 650.6 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Hospitality icon row · y | 616.9 | 482.5 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Hospitality icon row · width | 196.6 | 203.8 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Hospitality icon row · height | 48 | 44 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Hospitality icon tile · x | 654.2 | 650.6 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Hospitality icon tile · y | 616.9 | 482.5 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Hospitality icon tile · width | 48 | 44 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Hospitality icon tile · height | 48 | 44 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Hospitality icon tile · fill | rgb(230, 239, 249) | rgb(237, 240, 244) | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Hospitality icon tile · ink | rgb(42, 98, 150) | rgb(52, 56, 67) | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Hospitality glyph · x | 667.2 | 662.6 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Hospitality glyph · y | 629.9 | 494.5 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Hospitality glyph · width | 22 | 20 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Hospitality glyph · height | 22 | 20 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Hospitality glyph · ink | rgb(42, 98, 150) | rgb(52, 56, 67) | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Hospitality status · x | 779 | 778.3 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Hospitality status · y | 629.9 | 482.5 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Hospitality status · width | 71.8 | 76.1 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Hospitality status · line-height | 17.4px | 16px | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Hospitality title box · x | 654.2 | 650.6 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Hospitality title box · y | 680.9 | 542.5 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Hospitality title box · width | 196.6 | 203.8 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Hospitality title box · height | 21.6 | 26.1 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Hospitality leader row · x | 654.2 | 650.6 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Hospitality leader row · y | 710.5 | 576.6 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Hospitality leader row · width | 196.6 | 203.8 | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Hospitality title · line-height | 21.6px | 26.1px | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Hospitality title · tracking | -0.36px | -0.18px | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Hospitality status alignment | Centered with icon | Top aligned with icon | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Hospitality status dot | Staffed green | Forming blue in this fixture | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Hospitality Roles meter | Progress track | Absent from card | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Hospitality Training meter | Progress track | Absent from card | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Hospitality serving total | No serving count | Bottom row | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/member-teams-dark-pair.png | not built yet | Deferred · No page search target for this view |
| member-teams | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/member-teams-dark-pair.png | not built yet | Deferred · No page search target for this view |
| member-teams | Top action cluster · x | 968.7 | 1036.1 | shots/member-teams-dark-pair.png | not built yet | Deferred · No page search target for this view |
| member-teams | Top action cluster · width | 227.5 | 177.5 | shots/member-teams-dark-pair.png | not built yet | Deferred · No page search target for this view |
| member-teams | Action cluster · extra Member offset after Search slot | 1018.7 without Search | 1036.1 | shots/member-teams-dark-pair.png | drift | T-1038 |
| member-teams | Worship card · x | 368.6 | 106 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Worship card · y | 595.9 | 461.5 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Worship card · width | 242.6 | 245.8 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Worship card · height | 307.5 | 209.7 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Worship card · padding | 20px 22px | 20px | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Worship icon row · x | 391.6 | 127 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Worship icon row · y | 616.9 | 482.5 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Worship icon row · width | 196.6 | 203.8 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Worship icon row · height | 48 | 44 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Worship icon tile · x | 391.6 | 127 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Worship icon tile · y | 616.9 | 482.5 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Worship icon tile · width | 48 | 44 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Worship icon tile · height | 48 | 44 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Worship icon tile · fill | rgb(17, 49, 32) | rgb(33, 38, 45) | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Worship icon tile · ink | rgb(178, 247, 205) | rgb(205, 210, 218) | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Worship glyph · x | 404.6 | 139 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Worship glyph · y | 629.9 | 494.5 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Worship glyph · width | 22 | 20 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Worship glyph · height | 22 | 20 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Worship glyph · ink | rgb(178, 247, 205) | rgb(205, 210, 218) | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Worship status · x | 516.4 | 254.7 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Worship status · y | 629.9 | 482.5 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Worship status · width | 71.8 | 76.1 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Worship status · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Worship status · line-height | 17.4px | 16px | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Worship title box · x | 391.6 | 127 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Worship title box · y | 680.9 | 542.5 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Worship title box · width | 196.6 | 203.8 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Worship title box · height | 21.6 | 26.1 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Worship leader row · x | 391.6 | 127 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Worship leader row · y | 710.5 | 576.6 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Worship leader row · width | 196.6 | 203.8 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Worship title · line-height | 21.6px | 26.1px | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Worship title · tracking | -0.36px | -0.18px | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Worship status alignment | Centered with icon | Top aligned with icon | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Worship status dot | Staffed green | Forming blue in this fixture | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Worship Roles meter | Progress track | Absent from card | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Worship Training meter | Progress track | Absent from card | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Worship serving total | No serving count | Bottom row | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Hospitality card · x | 631.2 | 629.6 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Hospitality card · y | 595.9 | 461.5 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Hospitality card · width | 242.6 | 245.8 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Hospitality card · height | 307.5 | 209.7 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Hospitality card · padding | 20px 22px | 20px | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Hospitality icon row · x | 654.2 | 650.6 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Hospitality icon row · y | 616.9 | 482.5 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Hospitality icon row · width | 196.6 | 203.8 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Hospitality icon row · height | 48 | 44 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Hospitality icon tile · x | 654.2 | 650.6 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Hospitality icon tile · y | 616.9 | 482.5 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Hospitality icon tile · width | 48 | 44 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Hospitality icon tile · height | 48 | 44 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Hospitality icon tile · fill | rgb(27, 41, 55) | rgb(33, 38, 45) | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Hospitality icon tile · ink | rgb(179, 207, 237) | rgb(205, 210, 218) | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Hospitality glyph · x | 667.2 | 662.6 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Hospitality glyph · y | 629.9 | 494.5 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Hospitality glyph · width | 22 | 20 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Hospitality glyph · height | 22 | 20 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Hospitality glyph · ink | rgb(179, 207, 237) | rgb(205, 210, 218) | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Hospitality status · x | 779 | 778.3 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Hospitality status · y | 629.9 | 482.5 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Hospitality status · width | 71.8 | 76.1 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Hospitality status · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Hospitality status · line-height | 17.4px | 16px | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Hospitality title box · x | 654.2 | 650.6 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Hospitality title box · y | 680.9 | 542.5 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Hospitality title box · width | 196.6 | 203.8 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Hospitality title box · height | 21.6 | 26.1 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Hospitality leader row · x | 654.2 | 650.6 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Hospitality leader row · y | 710.5 | 576.6 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Hospitality leader row · width | 196.6 | 203.8 | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Hospitality title · line-height | 21.6px | 26.1px | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Hospitality title · tracking | -0.36px | -0.18px | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Hospitality status alignment | Centered with icon | Top aligned with icon | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Hospitality status dot | Staffed green | Forming blue in this fixture | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Hospitality Roles meter | Progress track | Absent from card | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Hospitality Training meter | Progress track | Absent from card | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Hospitality serving total | No serving count | Bottom row | shots/member-teams-dark-pair.png | drift | T-1040 |
| member-teams | Rail order | Intelligence before Launch | Launch without Intelligence | shots/member-teams-light-pair.png | drift | T-1038 |
| member-teams | Access request | Ask for access button | Absent | shots/member-teams-light-pair.png | not built yet | Deferred · No in-frame seat elevation request action |
| member-teams | Mode | Teams and Org chart | Ministries and Organization view | shots/member-teams-light-pair.png | drift | T-1038 |
| member-teams | Roles | Fraction and progress track | Single count without denominator | shots/member-teams-light-pair.png | wiring-only | T-1040 · role list and `activeCount` |
| member-teams | Health | Three progress rings | Leader and role totals | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Training | Progress per card | Absent from tiles | shots/member-teams-light-pair.png | wiring-only | T-1040 · team training program attendance |
| member-teams | Leader gaps | Large action panel with candidate names | Shorter leaderless list | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Candidates | Suggested skilled people | No suggestion in panel | shots/member-teams-light-pair.png | wiring-only | T-1040 · `personMatch.skills` and `leaderCandidates` |
| member-teams | Card footer | Role and training meters | Serving head count | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Rail mail icon | Third middle slot | Omitted for Member | shots/member-teams-light-pair.png | drift | T-1038 |
| member-teams | Manager actions | Present in Member preview | Suppressed for Member, retain role gate | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Main · x | 344.8 | 378.5 | shots/member-teams-light-pair.png | drift | T-1038 |
| member-teams | Main · gap | 2px | normal | shots/member-teams-light-pair.png | drift | T-1038 |
| member-teams | Rail container · y | 325 | 364 | shots/member-teams-light-pair.png | drift | T-1038 |
| member-teams | Rail container · height | 222 | 118 | shots/member-teams-light-pair.png | drift | T-1038 |
| member-teams | Overview control · x | 352.8 | 386.5 | shots/member-teams-light-pair.png | drift | T-1038 |
| member-teams | Overview control · line height | 21.75px | 18px | shots/member-teams-light-pair.png | drift | T-1038 |
| member-teams | People control · x | 445.1 | 478.8 | shots/member-teams-light-pair.png | drift | T-1038 |
| member-teams | People control · line height | 21.75px | 18px | shots/member-teams-light-pair.png | drift | T-1038 |
| member-teams | Meetings control · x | 520.1 | 553.8 | shots/member-teams-light-pair.png | drift | T-1038 |
| member-teams | Meetings control · line height | 21.75px | 18px | shots/member-teams-light-pair.png | drift | T-1038 |
| member-teams | Tasks control · x | 611.5 | 645.2 | shots/member-teams-light-pair.png | drift | T-1038 |
| member-teams | Tasks control · line height | 21.75px | 18px | shots/member-teams-light-pair.png | drift | T-1038 |
| member-teams | Ministries control · x | 677.1 | 710.8 | shots/member-teams-light-pair.png | drift | T-1038 |
| member-teams | Ministries control · line height | 21.75px | 18px | shots/member-teams-light-pair.png | drift | T-1038 |
| member-teams | Wiki control · x | 771.8 | 805.5 | shots/member-teams-light-pair.png | drift | T-1038 |
| member-teams | Wiki control · line height | 21.75px | 18px | shots/member-teams-light-pair.png | drift | T-1038 |
| member-teams | Launch control · y | 387 | 374 | shots/member-teams-light-pair.png | drift | T-1038 |
| member-teams | Documents control · y | 491 | 426 | shots/member-teams-light-pair.png | drift | T-1038 |
| member-teams | Notifications control · x | 1026.7 | 1044.1 | shots/member-teams-light-pair.png | drift | T-1038 |
| member-teams | Notifications control · padding | 1px 6px | 0px | shots/member-teams-light-pair.png | drift | T-1038 |
| member-teams | Ask Evry control · x | 1076.7 | 1094.1 | shots/member-teams-light-pair.png | drift | T-1038 |
| member-teams | Guide control · padding | 1px 6px | 0px | shots/member-teams-light-pair.png | drift | T-1038 |
| member-teams | Send feedback control · padding | 1px 6px | 0px | shots/member-teams-light-pair.png | drift | T-1038 |
| member-teams | Page title · y | 184 | 170.3 | shots/member-teams-light-pair.png | drift | T-1038 |
| member-teams | Page title · weight | 500 | 400 | shots/member-teams-light-pair.png | drift | T-1038 |
| member-teams | First content surface · y | 294.3 | 280.6 | shots/member-teams-light-pair.png | drift | T-1037 |
| member-teams | First content surface · width | 404.2 | 397.8 | shots/member-teams-light-pair.png | drift | T-1037 |
| member-teams | First content surface · height | 281.6 | 160.9 | shots/member-teams-light-pair.png | drift | T-1037 |
| member-teams | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-teams-dark-pair.png | drift | T-1038 |
| member-teams | Launch control icon · y | 398 | 385 | shots/member-teams-light-pair.png | drift | T-1038 |
| member-teams | Documents control icon · y | 502 | 437 | shots/member-teams-light-pair.png | drift | T-1038 |
| member-teams | Light mode control · padding | 1px 6px | 0px | shots/member-teams-light-pair.png | drift | T-1038 |
| member-teams | Dark mode control · padding | 1px 6px | 0px | shots/member-teams-light-pair.png | drift | T-1038 |
| member-teams | Notifications control icon · x | 1036.7 | 1054.1 | shots/member-teams-light-pair.png | drift | T-1038 |
| member-teams | Account · x | 1206.2 | 1223.6 | shots/member-teams-light-pair.png | drift | T-1038 |
| member-teams | Account · width | 194.8 | 177.4 | shots/member-teams-light-pair.png | drift | T-1038 |
| member-teams | Account avatar · x | 1216.2 | 1233.6 | shots/member-teams-light-pair.png | drift | T-1038 |
| member-teams | Page title · width | 394.2 | 978.2 | shots/member-teams-light-pair.png | drift | T-1038 |
| hope-overview | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/hope-overview-light-pair.png | not built yet | Deferred · No page search target for this view |
| hope-overview | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/hope-overview-light-pair.png | not built yet | Deferred · No page search target for this view |
| hope-overview | Top action cluster · x | 968.7 | 1043.5 | shots/hope-overview-light-pair.png | not built yet | Deferred · No page search target for this view |
| hope-overview | Top action cluster · width | 227.5 | 177.5 | shots/hope-overview-light-pair.png | not built yet | Deferred · No page search target for this view |
| hope-overview | Action cluster · extra Member offset after Search slot | 1018.7 without Search | 1043.5 | shots/hope-overview-light-pair.png | drift | T-1038 |
| hope-overview | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/hope-overview-dark-pair.png | not built yet | Deferred · No page search target for this view |
| hope-overview | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/hope-overview-dark-pair.png | not built yet | Deferred · No page search target for this view |
| hope-overview | Top action cluster · x | 968.7 | 1043.5 | shots/hope-overview-dark-pair.png | not built yet | Deferred · No page search target for this view |
| hope-overview | Top action cluster · width | 227.5 | 177.5 | shots/hope-overview-dark-pair.png | not built yet | Deferred · No page search target for this view |
| hope-overview | Action cluster · extra Member offset after Search slot | 1018.7 without Search | 1043.5 | shots/hope-overview-dark-pair.png | drift | T-1038 |
| hope-overview | Messages position | Communication · third rail slot | Fourth Main link | shots/hope-overview-light-pair.png | drift | T-1038 |
| hope-overview | Rail order | Intelligence before Launch | Launch before Intelligence | shots/hope-overview-light-pair.png | drift | T-1038 |
| hope-overview | Title | Greeting with name | Overview | shots/hope-overview-light-pair.png | drift | T-1038 |
| hope-overview | Period | 28 days against prior period | No period switch | shots/hope-overview-light-pair.png | not built yet | Deferred · No dashboard comparison-period query |
| hope-overview | Coach share | Header action | Missing | shots/hope-overview-light-pair.png | not built yet | Deferred · No dashboard snapshot sharing action |
| hope-overview | Weekly reminder | Tinted Check in strip | No strip in capture | shots/hope-overview-light-pair.png | wiring-only | T-1040 · weekly check-in route and current week status |
| hope-overview | Core group | Tall benchmark card | Compact Recruited tile | shots/hope-overview-light-pair.png | drift | T-1040 |
| hope-overview | Stage distribution | Seven horizontal bars | Absent | shots/hope-overview-light-pair.png | wiring-only | T-1040 · `peopleReader.listPeople` filtered stage totals |
| hope-overview | Momentum | Gradient card with spark bars | No chart | shots/hope-overview-light-pair.png | wiring-only | T-1040 · dated commitments and recruited records |
| hope-overview | Needs you | Stacked right-hand action list | Up next across top | shots/hope-overview-light-pair.png | drift | T-1040 |
| hope-overview | Launch | Below metrics | Beside recent changes | shots/hope-overview-light-pair.png | drift | T-1040 |
| hope-overview | Main · x | 344.8 | 333.9 | shots/hope-overview-light-pair.png | drift | T-1038 |
| hope-overview | Main · width | 490.3 | 586.8 | shots/hope-overview-light-pair.png | drift | T-1038 |
| hope-overview | Main · gap | 2px | normal | shots/hope-overview-light-pair.png | drift | T-1038 |
| hope-overview | Rail container · y | 325 | 344.5 | shots/hope-overview-light-pair.png | drift | T-1038 |
| hope-overview | Rail container · height | 222 | 170 | shots/hope-overview-light-pair.png | drift | T-1038 |
| hope-overview | Overview control · x | 352.8 | 341.9 | shots/hope-overview-light-pair.png | drift | T-1038 |
| hope-overview | Overview control · line height | 21.75px | 18px | shots/hope-overview-light-pair.png | drift | T-1038 |
| hope-overview | People control · x | 445.1 | 434.3 | shots/hope-overview-light-pair.png | drift | T-1038 |
| hope-overview | People control · line height | 21.75px | 18px | shots/hope-overview-light-pair.png | drift | T-1038 |
| hope-overview | Meetings control · x | 520.1 | 509.3 | shots/hope-overview-light-pair.png | drift | T-1038 |
| hope-overview | Meetings control · line height | 21.75px | 18px | shots/hope-overview-light-pair.png | drift | T-1038 |
| hope-overview | Tasks control · x | 611.5 | 697.1 | shots/hope-overview-light-pair.png | drift | T-1038 |
| hope-overview | Tasks control · line height | 21.75px | 18px | shots/hope-overview-light-pair.png | drift | T-1038 |
| hope-overview | Ministries control · x | 677.1 | 762.8 | shots/hope-overview-light-pair.png | drift | T-1038 |
| hope-overview | Ministries control · line height | 21.75px | 18px | shots/hope-overview-light-pair.png | drift | T-1038 |
| hope-overview | Wiki control · x | 771.8 | 857.5 | shots/hope-overview-light-pair.png | drift | T-1038 |
| hope-overview | Wiki control · line height | 21.75px | 18px | shots/hope-overview-light-pair.png | drift | T-1038 |
| hope-overview | Launch control · y | 387 | 354.5 | shots/hope-overview-light-pair.png | drift | T-1038 |
| hope-overview | Plant Intelligence control · y | 335 | 406.5 | shots/hope-overview-light-pair.png | drift | T-1038 |
| hope-overview | Documents control · y | 491 | 458.5 | shots/hope-overview-light-pair.png | drift | T-1038 |
| hope-overview | Notifications control · x | 1026.7 | 1051.5 | shots/hope-overview-light-pair.png | drift | T-1038 |
| hope-overview | Notifications control · padding | 1px 6px | 0px | shots/hope-overview-light-pair.png | drift | T-1038 |
| hope-overview | Ask Evry control · x | 1076.7 | 1101.5 | shots/hope-overview-light-pair.png | drift | T-1038 |
| hope-overview | Guide control · padding | 1px 6px | 0px | shots/hope-overview-light-pair.png | drift | T-1038 |
| hope-overview | Send feedback control · padding | 1px 6px | 0px | shots/hope-overview-light-pair.png | drift | T-1038 |
| hope-overview | Page title · weight | 500 | 400 | shots/hope-overview-light-pair.png | drift | T-1038 |
| hope-overview | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/hope-overview-dark-pair.png | drift | T-1038 |
| hope-overview | Launch control icon · y | 398 | 365.5 | shots/hope-overview-light-pair.png | drift | T-1038 |
| hope-overview | Plant Intelligence control icon · y | 346 | 417.5 | shots/hope-overview-light-pair.png | drift | T-1038 |
| hope-overview | Documents control icon · y | 502 | 469.5 | shots/hope-overview-light-pair.png | drift | T-1038 |
| hope-overview | Light mode control · padding | 1px 6px | 0px | shots/hope-overview-light-pair.png | drift | T-1038 |
| hope-overview | Dark mode control · padding | 1px 6px | 0px | shots/hope-overview-light-pair.png | drift | T-1038 |
| hope-overview | Notifications control icon · x | 1036.7 | 1061.5 | shots/hope-overview-light-pair.png | drift | T-1038 |
| hope-overview | Account · x | 1206.2 | 1231 | shots/hope-overview-light-pair.png | drift | T-1038 |
| hope-overview | Account · width | 194.8 | 170 | shots/hope-overview-light-pair.png | drift | T-1038 |
| hope-overview | Account avatar · x | 1216.2 | 1241 | shots/hope-overview-light-pair.png | drift | T-1038 |
| hope-overview | Page title · width | 585 | 1293 | shots/hope-overview-light-pair.png | drift | T-1038 |
| saved | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/saved-light-pair.png | not built yet | Deferred · No page search target for this view |
| saved | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/saved-light-pair.png | not built yet | Deferred · No page search target for this view |
| saved | Top action cluster · x | 968.7 | 1018.7 | shots/saved-light-pair.png | not built yet | Deferred · No page search target for this view |
| saved | Top action cluster · width | 227.5 | 177.5 | shots/saved-light-pair.png | not built yet | Deferred · No page search target for this view |
| saved | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/saved-dark-pair.png | not built yet | Deferred · No page search target for this view |
| saved | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/saved-dark-pair.png | not built yet | Deferred · No page search target for this view |
| saved | Top action cluster · x | 968.7 | 1018.7 | shots/saved-dark-pair.png | not built yet | Deferred · No page search target for this view |
| saved | Top action cluster · width | 227.5 | 177.5 | shots/saved-dark-pair.png | not built yet | Deferred · No page search target for this view |
| saved | Bell unread badge · x | 1055.7 | 1050.7 | shots/saved-dark-pair.png | drift | T-1038 |
| saved | Bell unread badge · y | 37 | 34 | shots/saved-dark-pair.png | drift | T-1038 |
| saved | Bell unread badge · width | 8 | 18 | shots/saved-dark-pair.png | drift | T-1038 |
| saved | Bell unread badge · height | 8 | 18 | shots/saved-dark-pair.png | drift | T-1038 |
| saved | Bell unread badge · content | Unnumbered dot | Count 4 | shots/saved-dark-pair.png | drift | T-1038 |
| saved | Bell unread badge · font | No numeral | "DM Sans" | shots/saved-dark-pair.png | drift | T-1038 |
| saved | Bell unread badge · size | No numeral | 11px | shots/saved-dark-pair.png | drift | T-1038 |
| saved | Bell unread badge · weight | No numeral | 600 | shots/saved-dark-pair.png | drift | T-1038 |
| saved | Bell unread badge · line height | No numeral | 18px | shots/saved-dark-pair.png | drift | T-1038 |
| saved | Bell unread badge · ink | No numeral | rgb(24, 29, 25) | shots/saved-dark-pair.png | drift | T-1038 |
| saved | Bell unread badge · padding | No numeral | 0px 4px | shots/saved-dark-pair.png | drift | T-1038 |
| saved | Bell unread badge · ring | rgb(255, 255, 255) 0px 0px 0px 2px | rgb(28, 32, 38) 0px 0px 0px 2px | shots/saved-dark-pair.png | drift | T-1038 |
| saved | Messages position | Communication · third rail slot | Fourth Main link | shots/saved-light-pair.png | drift | T-1038 |
| saved | Rail order | Intelligence before Launch | Launch before Intelligence | shots/saved-light-pair.png | drift | T-1038 |
| saved | Title | Personal greeting | Overview | shots/saved-light-pair.png | drift | T-1038 |
| saved | Subtitle | Church, phase and launch target | Church and phase | shots/saved-light-pair.png | drift | T-1038 |
| saved | Hero | Green welcome gradient | Flat setup surface | shots/saved-light-pair.png | drift | T-1037 |
| saved | Setup grid | Wide checklist next to narrow support cards | Full-width stacked panels | shots/saved-light-pair.png | drift | T-1040 |
| saved | Progress | Fraction in corner | Inline progress or setup guidance | shots/saved-light-pair.png | drift | T-1040 |
| saved | First task | Create church | Starts with people or Member links | shots/saved-light-pair.png | drift | T-1040 |
| saved | Phase choice | Separate checklist item | No separate row | shots/saved-light-pair.png | drift | T-1040 |
| saved | Invite | Final visible setup action | Precedes date or absent when completed | shots/saved-light-pair.png | drift | T-1040 |
| saved | Core group | Top right benchmark | Recruited count below opening content | shots/saved-light-pair.png | drift | T-1040 |
| saved | Plant Intelligence | Second right panel | Lower in flow | shots/saved-light-pair.png | drift | T-1040 |
| saved | Playbook | Separate links in right column | Up next article links or Member welcome | shots/saved-light-pair.png | drift | T-1040 |
| saved | Setup action | Invite is final item | Set date action in final row | shots/saved-light-pair.png | drift | T-1040 |
| saved | Main · x | 344.8 | 321.5 | shots/saved-light-pair.png | drift | T-1038 |
| saved | Main · width | 490.3 | 586.8 | shots/saved-light-pair.png | drift | T-1038 |
| saved | Main · gap | 2px | normal | shots/saved-light-pair.png | drift | T-1038 |
| saved | Rail container · y | 325 | 344.5 | shots/saved-light-pair.png | drift | T-1038 |
| saved | Rail container · height | 222 | 170 | shots/saved-light-pair.png | drift | T-1038 |
| saved | Overview control · x | 352.8 | 329.5 | shots/saved-light-pair.png | drift | T-1038 |
| saved | Overview control · line height | 21.75px | 18px | shots/saved-light-pair.png | drift | T-1038 |
| saved | People control · x | 445.1 | 421.9 | shots/saved-light-pair.png | drift | T-1038 |
| saved | People control · line height | 21.75px | 18px | shots/saved-light-pair.png | drift | T-1038 |
| saved | Meetings control · x | 520.1 | 496.8 | shots/saved-light-pair.png | drift | T-1038 |
| saved | Meetings control · line height | 21.75px | 18px | shots/saved-light-pair.png | drift | T-1038 |
| saved | Tasks control · x | 611.5 | 684.7 | shots/saved-light-pair.png | drift | T-1038 |
| saved | Tasks control · line height | 21.75px | 18px | shots/saved-light-pair.png | drift | T-1038 |
| saved | Ministries control · x | 677.1 | 750.4 | shots/saved-light-pair.png | drift | T-1038 |
| saved | Ministries control · line height | 21.75px | 18px | shots/saved-light-pair.png | drift | T-1038 |
| saved | Wiki control · x | 771.8 | 845 | shots/saved-light-pair.png | drift | T-1038 |
| saved | Wiki control · line height | 21.75px | 18px | shots/saved-light-pair.png | drift | T-1038 |
| saved | Launch control · y | 387 | 354.5 | shots/saved-light-pair.png | drift | T-1038 |
| saved | Plant Intelligence control · y | 335 | 406.5 | shots/saved-light-pair.png | drift | T-1038 |
| saved | Documents control · y | 491 | 458.5 | shots/saved-light-pair.png | drift | T-1038 |
| saved | Notifications control · padding | 1px 6px | 0px | shots/saved-light-pair.png | drift | T-1038 |
| saved | Guide control · padding | 1px 6px | 0px | shots/saved-light-pair.png | drift | T-1038 |
| saved | Send feedback control · padding | 1px 6px | 0px | shots/saved-light-pair.png | drift | T-1038 |
| saved | Page title · weight | 500 | 400 | shots/saved-light-pair.png | drift | T-1038 |
| saved | First content surface · y | 218.3 | 238.3 | shots/saved-light-pair.png | drift | T-1037 |
| saved | First content surface · width | 680.9 | 1293 | shots/saved-light-pair.png | drift | T-1037 |
| saved | First content surface · height | 598.4 | 395.7 | shots/saved-light-pair.png | drift | T-1037 |
| saved | First content surface · fill | rgb(26, 241, 151) | rgb(250, 251, 252) | shots/saved-light-pair.png | drift | T-1037 |
| saved | First content surface · shadow | rgba(3, 119, 72, 0.45) 0px 18px 36px -24px | rgba(255, 255, 255, 0.9) 0px 1px 0px 0px inset, rgba(24, 29, 25, 0.04) 0px 1px 2px 0px, rgba(24, 29, 25, 0.1) 0px 6px 18px -10px | shots/saved-light-pair.png | drift | T-1037 |
| saved | First content surface · padding | 28px 30px | 26px 28px | shots/saved-light-pair.png | drift | T-1037 |
| saved | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/saved-dark-pair.png | drift | T-1038 |
| saved | First content surface · fill | rgb(26, 241, 151) | rgb(22, 26, 31) | shots/saved-dark-pair.png | drift | T-1037 |
| saved | First content surface · shadow | rgba(0, 0, 0, 0.6) 0px 18px 36px -24px | rgba(255, 255, 255, 0.04) 0px 1px 0px 0px inset, rgba(0, 0, 0, 0.35) 0px 1px 2px 0px, rgba(0, 0, 0, 0.6) 0px 8px 20px -12px | shots/saved-dark-pair.png | drift | T-1037 |
| saved | Launch control icon · y | 398 | 365.5 | shots/saved-light-pair.png | drift | T-1038 |
| saved | Plant Intelligence control icon · y | 346 | 417.5 | shots/saved-light-pair.png | drift | T-1038 |
| saved | Documents control icon · y | 502 | 469.5 | shots/saved-light-pair.png | drift | T-1038 |
| saved | Light mode control · padding | 1px 6px | 0px | shots/saved-light-pair.png | drift | T-1038 |
| saved | Dark mode control · padding | 1px 6px | 0px | shots/saved-light-pair.png | drift | T-1038 |
| saved | Page title · width | 585 | 1293 | shots/saved-light-pair.png | drift | T-1038 |
| pair-reverse | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/pair-reverse-light-pair.png | not built yet | Deferred · No page search target for this view |
| pair-reverse | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/pair-reverse-light-pair.png | not built yet | Deferred · No page search target for this view |
| pair-reverse | Top action cluster · x | 968.7 | 1043.5 | shots/pair-reverse-light-pair.png | not built yet | Deferred · No page search target for this view |
| pair-reverse | Top action cluster · width | 227.5 | 177.5 | shots/pair-reverse-light-pair.png | not built yet | Deferred · No page search target for this view |
| pair-reverse | Action cluster · extra Member offset after Search slot | 1018.7 without Search | 1043.5 | shots/pair-reverse-light-pair.png | drift | T-1038 |
| pair-reverse | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/pair-reverse-dark-pair.png | not built yet | Deferred · No page search target for this view |
| pair-reverse | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/pair-reverse-dark-pair.png | not built yet | Deferred · No page search target for this view |
| pair-reverse | Top action cluster · x | 968.7 | 1043.5 | shots/pair-reverse-dark-pair.png | not built yet | Deferred · No page search target for this view |
| pair-reverse | Top action cluster · width | 227.5 | 177.5 | shots/pair-reverse-dark-pair.png | not built yet | Deferred · No page search target for this view |
| pair-reverse | Action cluster · extra Member offset after Search slot | 1018.7 without Search | 1043.5 | shots/pair-reverse-dark-pair.png | drift | T-1038 |
| pair-reverse | Messages position | Communication · third rail slot | Fourth Main link | shots/pair-reverse-light-pair.png | drift | T-1038 |
| pair-reverse | Rail order | Intelligence before Launch | Launch before Intelligence | shots/pair-reverse-light-pair.png | drift | T-1038 |
| pair-reverse | Pair navigation | Position and arrows | Back to queue | shots/pair-reverse-light-pair.png | drift | T-1040 |
| pair-reverse | Record headings | Directional arrow | Stays and Merges in labels | shots/pair-reverse-light-pair.png | drift | T-1040 |
| pair-reverse | Survivor | Left retained | Switch survivor control | shots/pair-reverse-light-pair.png | drift | T-1040 |
| pair-reverse | Fields | Stage selectable | Stage summarized below contact choices | shots/pair-reverse-light-pair.png | drift | T-1040 |
| pair-reverse | Impact | Per-kind counts | Follow-up summary and conflict guidance | shots/pair-reverse-light-pair.png | drift | T-1040 |
| pair-reverse | Undo | Inset with example deadline | Lower inset with conditions | shots/pair-reverse-light-pair.png | drift | T-1040 |
| pair-reverse | Merge | Right aligned full row | Next to Keep both | shots/pair-reverse-light-pair.png | drift | T-1040 |
| pair-reverse | Dismiss | Not the same person inline | Separate Not a duplicate | shots/pair-reverse-light-pair.png | drift | T-1040 |
| pair-reverse | Main · x | 344.8 | 333.9 | shots/pair-reverse-light-pair.png | drift | T-1038 |
| pair-reverse | Main · width | 490.3 | 586.8 | shots/pair-reverse-light-pair.png | drift | T-1038 |
| pair-reverse | Main · gap | 2px | normal | shots/pair-reverse-light-pair.png | drift | T-1038 |
| pair-reverse | Rail container · y | 325 | 344.5 | shots/pair-reverse-light-pair.png | drift | T-1038 |
| pair-reverse | Rail container · height | 222 | 170 | shots/pair-reverse-light-pair.png | drift | T-1038 |
| pair-reverse | Overview control · x | 352.8 | 341.9 | shots/pair-reverse-light-pair.png | drift | T-1038 |
| pair-reverse | Overview control · line height | 21.75px | 18px | shots/pair-reverse-light-pair.png | drift | T-1038 |
| pair-reverse | People control · x | 445.1 | 434.3 | shots/pair-reverse-light-pair.png | drift | T-1038 |
| pair-reverse | People control · line height | 21.75px | 18px | shots/pair-reverse-light-pair.png | drift | T-1038 |
| pair-reverse | Meetings control · x | 520.1 | 509.3 | shots/pair-reverse-light-pair.png | drift | T-1038 |
| pair-reverse | Meetings control · line height | 21.75px | 18px | shots/pair-reverse-light-pair.png | drift | T-1038 |
| pair-reverse | Tasks control · x | 611.5 | 697.1 | shots/pair-reverse-light-pair.png | drift | T-1038 |
| pair-reverse | Tasks control · line height | 21.75px | 18px | shots/pair-reverse-light-pair.png | drift | T-1038 |
| pair-reverse | Ministries control · x | 677.1 | 762.8 | shots/pair-reverse-light-pair.png | drift | T-1038 |
| pair-reverse | Ministries control · line height | 21.75px | 18px | shots/pair-reverse-light-pair.png | drift | T-1038 |
| pair-reverse | Wiki control · x | 771.8 | 857.5 | shots/pair-reverse-light-pair.png | drift | T-1038 |
| pair-reverse | Wiki control · line height | 21.75px | 18px | shots/pair-reverse-light-pair.png | drift | T-1038 |
| pair-reverse | Launch control · y | 387 | 354.5 | shots/pair-reverse-light-pair.png | drift | T-1038 |
| pair-reverse | Plant Intelligence control · y | 335 | 406.5 | shots/pair-reverse-light-pair.png | drift | T-1038 |
| pair-reverse | Documents control · y | 491 | 458.5 | shots/pair-reverse-light-pair.png | drift | T-1038 |
| pair-reverse | Notifications control · x | 1026.7 | 1051.5 | shots/pair-reverse-light-pair.png | drift | T-1038 |
| pair-reverse | Notifications control · padding | 1px 6px | 0px | shots/pair-reverse-light-pair.png | drift | T-1038 |
| pair-reverse | Ask Evry control · x | 1076.7 | 1101.5 | shots/pair-reverse-light-pair.png | drift | T-1038 |
| pair-reverse | Guide control · padding | 1px 6px | 0px | shots/pair-reverse-light-pair.png | drift | T-1038 |
| pair-reverse | Send feedback control · padding | 1px 6px | 0px | shots/pair-reverse-light-pair.png | drift | T-1038 |
| pair-reverse | Page title · height | 54.6 | 42 | shots/pair-reverse-light-pair.png | drift | T-1038 |
| pair-reverse | Page title · size | 52px | 40px | shots/pair-reverse-light-pair.png | drift | T-1038 |
| pair-reverse | Page title · weight | 500 | 400 | shots/pair-reverse-light-pair.png | drift | T-1038 |
| pair-reverse | Page title · line height | 54.6px | 42px | shots/pair-reverse-light-pair.png | drift | T-1038 |
| pair-reverse | Page title · tracking | -1.04px | -0.8px | shots/pair-reverse-light-pair.png | drift | T-1038 |
| pair-reverse | Breadcrumb chevron · y | 111.1 | 110.1 | shots/pair-reverse-light-pair.png | drift | T-1037 |
| pair-reverse | Breadcrumb chevron · width | 14 | 16 | shots/pair-reverse-light-pair.png | drift | T-1037 |
| pair-reverse | Breadcrumb chevron · height | 14 | 16 | shots/pair-reverse-light-pair.png | drift | T-1037 |
| pair-reverse | Merge · x | 1251.1 | 1175.4 | shots/pair-reverse-light-pair.png | drift | T-1037 |
| pair-reverse | Merge · y | 707 | 629.6 | shots/pair-reverse-light-pair.png | drift | T-1037 |
| pair-reverse | Merge · width | 147.9 | 106 | shots/pair-reverse-light-pair.png | drift | T-1037 |
| pair-reverse | First content surface · y | 248.6 | 236 | shots/pair-reverse-light-pair.png | drift | T-1037 |
| pair-reverse | First content surface · height | 560.5 | 651.7 | shots/pair-reverse-light-pair.png | drift | T-1037 |
| pair-reverse | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/pair-reverse-dark-pair.png | drift | T-1038 |
| pair-reverse | Launch control icon · y | 398 | 365.5 | shots/pair-reverse-light-pair.png | drift | T-1038 |
| pair-reverse | Plant Intelligence control icon · y | 346 | 417.5 | shots/pair-reverse-light-pair.png | drift | T-1038 |
| pair-reverse | Documents control icon · y | 502 | 469.5 | shots/pair-reverse-light-pair.png | drift | T-1038 |
| pair-reverse | Light mode control · padding | 1px 6px | 0px | shots/pair-reverse-light-pair.png | drift | T-1038 |
| pair-reverse | Dark mode control · padding | 1px 6px | 0px | shots/pair-reverse-light-pair.png | drift | T-1038 |
| pair-reverse | Notifications control icon · x | 1036.7 | 1061.5 | shots/pair-reverse-light-pair.png | drift | T-1038 |
| pair-reverse | Account · x | 1206.2 | 1231 | shots/pair-reverse-light-pair.png | drift | T-1038 |
| pair-reverse | Account · width | 194.8 | 170 | shots/pair-reverse-light-pair.png | drift | T-1038 |
| pair-reverse | Account avatar · x | 1216.2 | 1241 | shots/pair-reverse-light-pair.png | drift | T-1038 |
| pair-reverse | Page title · width | 481.8 | 1293 | shots/pair-reverse-light-pair.png | drift | T-1038 |
| notices-member | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/notices-member-light-pair.png | not built yet | Deferred · No page search target for this view |
| notices-member | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/notices-member-light-pair.png | not built yet | Deferred · No page search target for this view |
| notices-member | Top action cluster · x | 968.7 | 1036.1 | shots/notices-member-light-pair.png | not built yet | Deferred · No page search target for this view |
| notices-member | Top action cluster · width | 227.5 | 177.5 | shots/notices-member-light-pair.png | not built yet | Deferred · No page search target for this view |
| notices-member | Action cluster · extra Member offset after Search slot | 1018.7 without Search | 1036.1 | shots/notices-member-light-pair.png | drift | T-1038 |
| notices-member | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/notices-member-dark-pair.png | not built yet | Deferred · No page search target for this view |
| notices-member | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/notices-member-dark-pair.png | not built yet | Deferred · No page search target for this view |
| notices-member | Top action cluster · x | 968.7 | 1036.1 | shots/notices-member-dark-pair.png | not built yet | Deferred · No page search target for this view |
| notices-member | Top action cluster · width | 227.5 | 177.5 | shots/notices-member-dark-pair.png | not built yet | Deferred · No page search target for this view |
| notices-member | Action cluster · extra Member offset after Search slot | 1018.7 without Search | 1036.1 | shots/notices-member-dark-pair.png | drift | T-1038 |
| notices-member | Rail order | Intelligence before Launch | Launch without Intelligence | shots/notices-member-light-pair.png | drift | T-1038 |
| notices-member | Access request | Ask for access button | Absent | shots/notices-member-light-pair.png | not built yet | Deferred · No in-frame seat elevation request action |
| notices-member | By area | Right summary panel | Unused right column | shots/notices-member-light-pair.png | wiring-only | T-1040 · `readFirstPage` category and unread filters with `readMore` |
| notices-member | Refresh | Updated just now | No timestamp | shots/notices-member-light-pair.png | drift | T-1040 |
| notices-member | Filter | All and Unread | Category added | shots/notices-member-light-pair.png | drift | T-1038 |
| notices-member | Rail mail icon | Third middle slot | Omitted for Member | shots/notices-member-light-pair.png | drift | T-1038 |
| notices-member | Filter caption | No category at rest | All categories shown | shots/notices-member-light-pair.png | drift | T-1038 |
| notices-member | Main · x | 344.8 | 378.5 | shots/notices-member-light-pair.png | drift | T-1038 |
| notices-member | Main · gap | 2px | normal | shots/notices-member-light-pair.png | drift | T-1038 |
| notices-member | Rail container · y | 325 | 364 | shots/notices-member-light-pair.png | drift | T-1038 |
| notices-member | Rail container · height | 222 | 118 | shots/notices-member-light-pair.png | drift | T-1038 |
| notices-member | Overview control · x | 352.8 | 386.5 | shots/notices-member-light-pair.png | drift | T-1038 |
| notices-member | Overview control · line height | 21.75px | 18px | shots/notices-member-light-pair.png | drift | T-1038 |
| notices-member | People control · x | 445.1 | 478.8 | shots/notices-member-light-pair.png | drift | T-1038 |
| notices-member | People control · line height | 21.75px | 18px | shots/notices-member-light-pair.png | drift | T-1038 |
| notices-member | Meetings control · x | 520.1 | 553.8 | shots/notices-member-light-pair.png | drift | T-1038 |
| notices-member | Meetings control · line height | 21.75px | 18px | shots/notices-member-light-pair.png | drift | T-1038 |
| notices-member | Tasks control · x | 611.5 | 645.2 | shots/notices-member-light-pair.png | drift | T-1038 |
| notices-member | Tasks control · line height | 21.75px | 18px | shots/notices-member-light-pair.png | drift | T-1038 |
| notices-member | Ministries control · x | 677.1 | 710.8 | shots/notices-member-light-pair.png | drift | T-1038 |
| notices-member | Ministries control · line height | 21.75px | 18px | shots/notices-member-light-pair.png | drift | T-1038 |
| notices-member | Wiki control · x | 771.8 | 805.5 | shots/notices-member-light-pair.png | drift | T-1038 |
| notices-member | Wiki control · line height | 21.75px | 18px | shots/notices-member-light-pair.png | drift | T-1038 |
| notices-member | Launch control · y | 387 | 374 | shots/notices-member-light-pair.png | drift | T-1038 |
| notices-member | Documents control · y | 491 | 426 | shots/notices-member-light-pair.png | drift | T-1038 |
| notices-member | Notifications control · x | 1026.7 | 1044.1 | shots/notices-member-light-pair.png | drift | T-1038 |
| notices-member | Notifications control · padding | 1px 6px | 0px | shots/notices-member-light-pair.png | drift | T-1038 |
| notices-member | Ask Evry control · x | 1076.7 | 1094.1 | shots/notices-member-light-pair.png | drift | T-1038 |
| notices-member | Guide control · padding | 1px 6px | 0px | shots/notices-member-light-pair.png | drift | T-1038 |
| notices-member | Send feedback control · padding | 1px 6px | 0px | shots/notices-member-light-pair.png | drift | T-1038 |
| notices-member | Page title · y | 184 | 170.3 | shots/notices-member-light-pair.png | drift | T-1038 |
| notices-member | Page title · weight | 500 | 400 | shots/notices-member-light-pair.png | drift | T-1038 |
| notices-member | Preferences · y | 224.3 | 210.6 | shots/notices-member-light-pair.png | drift | T-1037 |
| notices-member | Mark all read · y | 224.3 | 210.6 | shots/notices-member-light-pair.png | drift | T-1037 |
| notices-member | First content surface · y | 294.3 | 280.6 | shots/notices-member-light-pair.png | drift | T-1037 |
| notices-member | First content surface · width | 973 | 880 | shots/notices-member-light-pair.png | drift | T-1037 |
| notices-member | First content surface · padding | 20px 18px | 26px 18px | shots/notices-member-light-pair.png | drift | T-1037 |
| notices-member | First content surface · gap | normal | 8px | shots/notices-member-light-pair.png | drift | T-1037 |
| notices-member | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/notices-member-dark-pair.png | drift | T-1038 |
| notices-member | Launch control icon · y | 398 | 385 | shots/notices-member-light-pair.png | drift | T-1038 |
| notices-member | Documents control icon · y | 502 | 437 | shots/notices-member-light-pair.png | drift | T-1038 |
| notices-member | Light mode control · padding | 1px 6px | 0px | shots/notices-member-light-pair.png | drift | T-1038 |
| notices-member | Dark mode control · padding | 1px 6px | 0px | shots/notices-member-light-pair.png | drift | T-1038 |
| notices-member | Notifications control icon · x | 1036.7 | 1054.1 | shots/notices-member-light-pair.png | drift | T-1038 |
| notices-member | Account · x | 1206.2 | 1223.6 | shots/notices-member-light-pair.png | drift | T-1038 |
| notices-member | Account · width | 194.8 | 177.4 | shots/notices-member-light-pair.png | drift | T-1038 |
| notices-member | Account avatar · x | 1216.2 | 1233.6 | shots/notices-member-light-pair.png | drift | T-1038 |
| notices-member | Page title · width | 448.7 | 960.3 | shots/notices-member-light-pair.png | drift | T-1038 |
| notices-member | Preferences icon · y | 237.3 | 223.6 | shots/notices-member-light-pair.png | drift | T-1040 |
| notices-member | Mark all read icon · y | 237.3 | 223.6 | shots/notices-member-light-pair.png | drift | T-1037 |
| notices-member | All · y | 319.3 | 312.6 | shots/notices-member-light-pair.png | drift | T-1037 |
| notices-member | Unread · y | 319.3 | 312.6 | shots/notices-member-light-pair.png | drift | T-1037 |
| notices-member | Unread · width | 89.8 | 101.2 | shots/notices-member-light-pair.png | drift | T-1037 |
| member-team | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/member-team-light-pair.png | not built yet | Deferred · No page search target for this view |
| member-team | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/member-team-light-pair.png | not built yet | Deferred · No page search target for this view |
| member-team | Top action cluster · x | 968.7 | 1036.1 | shots/member-team-light-pair.png | not built yet | Deferred · No page search target for this view |
| member-team | Top action cluster · width | 227.5 | 177.5 | shots/member-team-light-pair.png | not built yet | Deferred · No page search target for this view |
| member-team | Action cluster · extra Member offset after Search slot | 1018.7 without Search | 1036.1 | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Team icon tile · y | 218.2 | 200.6 | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Team icon tile · width | 64 | 44 | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Team icon tile · height | 64 | 44 | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Team icon tile · fill | rgb(202, 251, 220) | rgb(237, 240, 244) | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Team icon tile · ink | rgb(11, 92, 56) | rgb(52, 56, 67) | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Team glyph · x | 124 | 118 | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Team glyph · y | 236.2 | 212.6 | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Team glyph · width | 28 | 20 | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Team glyph · height | 28 | 20 | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Team glyph · ink | rgb(11, 92, 56) | rgb(52, 56, 67) | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Title text · x | 186 | 166 | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Title text · y | 214.3 | 201.6 | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Title text · weight | 500 | 400 | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Team status · x | 338.6 | 106 | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Team status · y | 221.3 | 252.6 | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Team status · width | 81.1 | 76.1 | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Team status · height | 28 | 22 | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Team status · size | 13px | 12px | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Team status · line-height | 18.85px | 16px | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Team status row | Beside title | Before description on next line | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/member-team-dark-pair.png | not built yet | Deferred · No page search target for this view |
| member-team | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/member-team-dark-pair.png | not built yet | Deferred · No page search target for this view |
| member-team | Top action cluster · x | 968.7 | 1036.1 | shots/member-team-dark-pair.png | not built yet | Deferred · No page search target for this view |
| member-team | Top action cluster · width | 227.5 | 177.5 | shots/member-team-dark-pair.png | not built yet | Deferred · No page search target for this view |
| member-team | Action cluster · extra Member offset after Search slot | 1018.7 without Search | 1036.1 | shots/member-team-dark-pair.png | drift | T-1038 |
| member-team | Team icon tile · y | 218.2 | 200.6 | shots/member-team-dark-pair.png | drift | T-1038 |
| member-team | Team icon tile · width | 64 | 44 | shots/member-team-dark-pair.png | drift | T-1038 |
| member-team | Team icon tile · height | 64 | 44 | shots/member-team-dark-pair.png | drift | T-1038 |
| member-team | Team icon tile · fill | rgb(17, 49, 32) | rgb(33, 38, 45) | shots/member-team-dark-pair.png | drift | T-1038 |
| member-team | Team icon tile · ink | rgb(178, 247, 205) | rgb(205, 210, 218) | shots/member-team-dark-pair.png | drift | T-1038 |
| member-team | Team glyph · x | 124 | 118 | shots/member-team-dark-pair.png | drift | T-1038 |
| member-team | Team glyph · y | 236.2 | 212.6 | shots/member-team-dark-pair.png | drift | T-1038 |
| member-team | Team glyph · width | 28 | 20 | shots/member-team-dark-pair.png | drift | T-1038 |
| member-team | Team glyph · height | 28 | 20 | shots/member-team-dark-pair.png | drift | T-1038 |
| member-team | Team glyph · ink | rgb(178, 247, 205) | rgb(205, 210, 218) | shots/member-team-dark-pair.png | drift | T-1038 |
| member-team | Title text · x | 186 | 166 | shots/member-team-dark-pair.png | drift | T-1038 |
| member-team | Title text · y | 214.3 | 201.6 | shots/member-team-dark-pair.png | drift | T-1038 |
| member-team | Title text · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-team-dark-pair.png | drift | T-1038 |
| member-team | Title text · weight | 500 | 400 | shots/member-team-dark-pair.png | drift | T-1038 |
| member-team | Team status · x | 338.6 | 106 | shots/member-team-dark-pair.png | drift | T-1038 |
| member-team | Team status · y | 221.3 | 252.6 | shots/member-team-dark-pair.png | drift | T-1038 |
| member-team | Team status · width | 81.1 | 76.1 | shots/member-team-dark-pair.png | drift | T-1038 |
| member-team | Team status · height | 28 | 22 | shots/member-team-dark-pair.png | drift | T-1038 |
| member-team | Team status · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-team-dark-pair.png | drift | T-1038 |
| member-team | Team status · size | 13px | 12px | shots/member-team-dark-pair.png | drift | T-1038 |
| member-team | Team status · line-height | 18.85px | 16px | shots/member-team-dark-pair.png | drift | T-1038 |
| member-team | Team status row | Beside title | Before description on next line | shots/member-team-dark-pair.png | drift | T-1038 |
| member-team | Rail order | Intelligence before Launch | Launch without Intelligence | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Access request | Ask for access button | Absent | shots/member-team-light-pair.png | not built yet | Deferred · No in-frame seat elevation request action |
| member-team | Identity | Large tinted music icon | Smaller neutral mark | shots/member-team-light-pair.png | drift | T-1037 |
| member-team | Tabs | Meetings | Right meeting card | shots/member-team-light-pair.png | drift | T-1040 |
| member-team | Chart | Tab | Organization card | shots/member-team-light-pair.png | drift | T-1040 |
| member-team | People | Integrated role assignments | Separate tab | shots/member-team-light-pair.png | drift | T-1040 |
| member-team | History | No tab | Separate tab | shots/member-team-light-pair.png | drift | T-1040 |
| member-team | Training | Matrix below roles | Separate Training tab | shots/member-team-light-pair.png | drift | T-1040 |
| member-team | Team health | Rings in sidebar | Leader and Meetings panels | shots/member-team-light-pair.png | drift | T-1040 |
| member-team | Responsibilities | Sidebar list | Separate tab | shots/member-team-light-pair.png | drift | T-1040 |
| member-team | Documents | No upper sidebar link | Dedicated panel | shots/member-team-light-pair.png | drift | T-1040 |
| member-team | Ministry glyph | 28px | 20px | shots/member-team-light-pair.png | drift | T-1037 |
| member-team | Rail mail icon | Third middle slot | Omitted for Member | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Manager actions | Present in Member preview | Suppressed for Member, retain role gate | shots/member-team-light-pair.png | drift | T-1040 |
| member-team | Main · x | 344.8 | 378.5 | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Main · gap | 2px | normal | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Rail container · y | 325 | 364 | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Rail container · height | 222 | 118 | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Overview control · x | 352.8 | 386.5 | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Overview control · line height | 21.75px | 18px | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | People control · x | 445.1 | 478.8 | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | People control · line height | 21.75px | 18px | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Meetings control · x | 520.1 | 553.8 | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Meetings control · line height | 21.75px | 18px | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Tasks control · x | 611.5 | 645.2 | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Tasks control · line height | 21.75px | 18px | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Ministries control · x | 677.1 | 710.8 | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Ministries control · line height | 21.75px | 18px | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Wiki control · x | 771.8 | 805.5 | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Wiki control · line height | 21.75px | 18px | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Launch control · y | 387 | 374 | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Documents control · y | 491 | 426 | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Notifications control · x | 1026.7 | 1044.1 | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Notifications control · padding | 1px 6px | 0px | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Ask Evry control · x | 1076.7 | 1094.1 | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Guide control · padding | 1px 6px | 0px | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Send feedback control · padding | 1px 6px | 0px | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Page title · x | 186 | 106 | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Page title · y | 214.3 | 200.6 | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Page title · height | 42 | 44 | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Page title · weight | 500 | 400 | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Training · x | 364.9 | 435.4 | shots/member-team-light-pair.png | drift | T-1037 |
| member-team | Training · y | 312 | 304.6 | shots/member-team-light-pair.png | drift | T-1037 |
| member-team | Training · height | 33.8 | 34 | shots/member-team-light-pair.png | drift | T-1037 |
| member-team | First content surface · y | 368.8 | 362.6 | shots/member-team-light-pair.png | drift | T-1037 |
| member-team | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-team-dark-pair.png | drift | T-1038 |
| member-team | Launch control icon · y | 398 | 385 | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Documents control icon · y | 502 | 437 | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Light mode control · padding | 1px 6px | 0px | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Dark mode control · padding | 1px 6px | 0px | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Notifications control icon · x | 1036.7 | 1054.1 | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Account · x | 1206.2 | 1223.6 | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Account · width | 194.8 | 177.4 | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Account avatar · x | 1216.2 | 1233.6 | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Ministries · y | 184 | 170.3 | shots/member-team-light-pair.png | drift | T-1040 |
| member-team | Page title · width | 140.6 | 200.6 | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Responsibilities · x | 198.9 | 197.3 | shots/member-team-light-pair.png | drift | T-1037 |
| member-team | Responsibilities · y | 312 | 304.6 | shots/member-team-light-pair.png | drift | T-1037 |
| member-team | Responsibilities · width | 140 | 110.5 | shots/member-team-light-pair.png | drift | T-1037 |
| member-team | Responsibilities · height | 33.8 | 34 | shots/member-team-light-pair.png | drift | T-1037 |
| member-team | Meetings · x | 446.5 | 989 | shots/member-team-light-pair.png | drift | T-1037 |
| member-team | Meetings · y | 312 | 514.3 | shots/member-team-light-pair.png | drift | T-1037 |
| member-team | Meetings · width | 64.8 | 381 | shots/member-team-light-pair.png | drift | T-1037 |
| member-team | Meetings · height | 33.8 | 21.6 | shots/member-team-light-pair.png | drift | T-1037 |
| member-team | Meetings · ink | rgb(102, 108, 120) | rgb(24, 29, 25) | shots/member-team-light-pair.png | drift | T-1037 |
| member-team | Meetings · family | "DM Sans" | "DM Serif Text" | shots/member-team-light-pair.png | drift | T-1037 |
| member-team | Meetings · size | 15px | 18px | shots/member-team-light-pair.png | drift | T-1037 |
| member-team | Meetings · weight | 500 | 400 | shots/member-team-light-pair.png | drift | T-1037 |
| member-team | Meetings · line height | 21.75px | 21.6px | shots/member-team-light-pair.png | drift | T-1037 |
| member-team | Meetings · tracking | normal | -0.36px | shots/member-team-light-pair.png | drift | T-1037 |
| member-team | Meetings · padding | 0px 0px 12px | 0px | shots/member-team-light-pair.png | drift | T-1037 |
| member-team | Meetings · gap | 8px | normal | shots/member-team-light-pair.png | drift | T-1037 |
| member-team | Meetings · ink | rgb(138, 145, 158) | rgb(238, 240, 244) | shots/member-team-dark-pair.png | drift | T-1037 |
| member-meeting | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/member-meeting-light-pair.png | not built yet | Deferred · No page search target for this view |
| member-meeting | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/member-meeting-light-pair.png | not built yet | Deferred · No page search target for this view |
| member-meeting | Top action cluster · x | 968.7 | 1036.1 | shots/member-meeting-light-pair.png | not built yet | Deferred · No page search target for this view |
| member-meeting | Top action cluster · width | 227.5 | 177.5 | shots/member-meeting-light-pair.png | not built yet | Deferred · No page search target for this view |
| member-meeting | Action cluster · extra Member offset after Search slot | 1018.7 without Search | 1036.1 | shots/member-meeting-light-pair.png | drift | T-1038 |
| member-meeting | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/member-meeting-dark-pair.png | not built yet | Deferred · No page search target for this view |
| member-meeting | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/member-meeting-dark-pair.png | not built yet | Deferred · No page search target for this view |
| member-meeting | Top action cluster · x | 968.7 | 1036.1 | shots/member-meeting-dark-pair.png | not built yet | Deferred · No page search target for this view |
| member-meeting | Top action cluster · width | 227.5 | 177.5 | shots/member-meeting-dark-pair.png | not built yet | Deferred · No page search target for this view |
| member-meeting | Action cluster · extra Member offset after Search slot | 1018.7 without Search | 1036.1 | shots/member-meeting-dark-pair.png | drift | T-1038 |
| member-meeting | Rail order | Intelligence before Launch | Launch without Intelligence | shots/member-meeting-light-pair.png | drift | T-1038 |
| member-meeting | Access request | Ask for access button | Absent | shots/member-meeting-light-pair.png | not built yet | Deferred · No in-frame seat elevation request action |
| member-meeting | Guest/results switch | No tabs | Guests and Results | shots/member-meeting-light-pair.png | drift | T-1040 |
| member-meeting | RSVP surface | Left third | Wide primary card | shots/member-meeting-light-pair.png | drift | T-1040 |
| member-meeting | RSVP track | Thick segmented bar | Thin full-width bar | shots/member-meeting-light-pair.png | drift | T-1037 |
| member-meeting | First-timer inset | Count and follow-up reminder | Absent | shots/member-meeting-light-pair.png | wiring-only | T-1040 · meeting guest attendance and first-visit outcomes |
| member-meeting | Prior meeting | Blue follow-up panel | No opening panel | shots/member-meeting-light-pair.png | wiring-only | T-1040 · follow-up obligations and due dates by meeting |
| member-meeting | Agenda | Below RSVP at left | Right column | shots/member-meeting-light-pair.png | drift | T-1040 |
| member-meeting | Guest list | Lower right | Below RSVP at left | shots/member-meeting-light-pair.png | drift | T-1040 |
| member-meeting | Guest attendance | Visit count | Attendance state | shots/member-meeting-light-pair.png | drift | T-1040 |
| member-meeting | Email | No dedicated field | Open status column | shots/member-meeting-light-pair.png | drift | T-1040 |
| member-meeting | Notes | No top grid slot | Right column beneath agenda | shots/member-meeting-light-pair.png | drift | T-1040 |
| member-meeting | Rail mail icon | Third middle slot | Omitted for Member | shots/member-meeting-light-pair.png | drift | T-1038 |
| member-meeting | Manager actions | Present in Member preview | Suppressed for Member, retain role gate | shots/member-meeting-light-pair.png | drift | T-1040 |
| member-meeting | Main · x | 344.8 | 378.5 | shots/member-meeting-light-pair.png | drift | T-1038 |
| member-meeting | Main · gap | 2px | normal | shots/member-meeting-light-pair.png | drift | T-1038 |
| member-meeting | Rail container · y | 325 | 364 | shots/member-meeting-light-pair.png | drift | T-1038 |
| member-meeting | Rail container · height | 222 | 118 | shots/member-meeting-light-pair.png | drift | T-1038 |
| member-meeting | Overview control · x | 352.8 | 386.5 | shots/member-meeting-light-pair.png | drift | T-1038 |
| member-meeting | Overview control · line height | 21.75px | 18px | shots/member-meeting-light-pair.png | drift | T-1038 |
| member-meeting | People control · x | 445.1 | 478.8 | shots/member-meeting-light-pair.png | drift | T-1038 |
| member-meeting | People control · line height | 21.75px | 18px | shots/member-meeting-light-pair.png | drift | T-1038 |
| member-meeting | Meetings control · x | 520.1 | 553.8 | shots/member-meeting-light-pair.png | drift | T-1038 |
| member-meeting | Meetings control · line height | 21.75px | 18px | shots/member-meeting-light-pair.png | drift | T-1038 |
| member-meeting | Tasks control · x | 611.5 | 645.2 | shots/member-meeting-light-pair.png | drift | T-1038 |
| member-meeting | Tasks control · line height | 21.75px | 18px | shots/member-meeting-light-pair.png | drift | T-1038 |
| member-meeting | Ministries control · x | 677.1 | 710.8 | shots/member-meeting-light-pair.png | drift | T-1038 |
| member-meeting | Ministries control · line height | 21.75px | 18px | shots/member-meeting-light-pair.png | drift | T-1038 |
| member-meeting | Wiki control · x | 771.8 | 805.5 | shots/member-meeting-light-pair.png | drift | T-1038 |
| member-meeting | Wiki control · line height | 21.75px | 18px | shots/member-meeting-light-pair.png | drift | T-1038 |
| member-meeting | Launch control · y | 387 | 374 | shots/member-meeting-light-pair.png | drift | T-1038 |
| member-meeting | Documents control · y | 491 | 426 | shots/member-meeting-light-pair.png | drift | T-1038 |
| member-meeting | Notifications control · x | 1026.7 | 1044.1 | shots/member-meeting-light-pair.png | drift | T-1038 |
| member-meeting | Notifications control · padding | 1px 6px | 0px | shots/member-meeting-light-pair.png | drift | T-1038 |
| member-meeting | Ask Evry control · x | 1076.7 | 1094.1 | shots/member-meeting-light-pair.png | drift | T-1038 |
| member-meeting | Guide control · padding | 1px 6px | 0px | shots/member-meeting-light-pair.png | drift | T-1038 |
| member-meeting | Send feedback control · padding | 1px 6px | 0px | shots/member-meeting-light-pair.png | drift | T-1038 |
| member-meeting | Page title · y | 214.3 | 200.6 | shots/member-meeting-light-pair.png | drift | T-1038 |
| member-meeting | Page title · height | 54.6 | 42 | shots/member-meeting-light-pair.png | drift | T-1038 |
| member-meeting | Page title · size | 52px | 40px | shots/member-meeting-light-pair.png | drift | T-1038 |
| member-meeting | Page title · weight | 500 | 400 | shots/member-meeting-light-pair.png | drift | T-1038 |
| member-meeting | Page title · line height | 54.6px | 42px | shots/member-meeting-light-pair.png | drift | T-1038 |
| member-meeting | Page title · tracking | -1.04px | -0.8px | shots/member-meeting-light-pair.png | drift | T-1038 |
| member-meeting | Guest · x | 644.6 | 135 | shots/member-meeting-light-pair.png | drift | T-1037 |
| member-meeting | Guest · y | 764.3 | 692.6 | shots/member-meeting-light-pair.png | drift | T-1037 |
| member-meeting | Guest · width | 236.8 | 288.2 | shots/member-meeting-light-pair.png | drift | T-1037 |
| member-meeting | Guest · height | 31.8 | 31.6 | shots/member-meeting-light-pair.png | drift | T-1037 |
| member-meeting | Guest · line height | 18.85px | 18.5714px | shots/member-meeting-light-pair.png | drift | T-1037 |
| member-meeting | Invited by · x | 881.4 | 423.2 | shots/member-meeting-light-pair.png | drift | T-1037 |
| member-meeting | Invited by · y | 764.3 | 692.6 | shots/member-meeting-light-pair.png | drift | T-1037 |
| member-meeting | Invited by · width | 158.7 | 202.7 | shots/member-meeting-light-pair.png | drift | T-1037 |
| member-meeting | Invited by · height | 31.8 | 31.6 | shots/member-meeting-light-pair.png | drift | T-1037 |
| member-meeting | Invited by · line height | 18.85px | 18.5714px | shots/member-meeting-light-pair.png | drift | T-1037 |
| member-meeting | RSVP · x | 1129.1 | 625.9 | shots/member-meeting-light-pair.png | drift | T-1037 |
| member-meeting | RSVP · y | 764.3 | 692.6 | shots/member-meeting-light-pair.png | drift | T-1037 |
| member-meeting | RSVP · width | 150.7 | 183.4 | shots/member-meeting-light-pair.png | drift | T-1037 |
| member-meeting | RSVP · height | 31.8 | 31.6 | shots/member-meeting-light-pair.png | drift | T-1037 |
| member-meeting | RSVP · line height | 18.85px | 18.5714px | shots/member-meeting-light-pair.png | drift | T-1037 |
| member-meeting | First content surface · y | 324.6 | 360.3 | shots/member-meeting-light-pair.png | drift | T-1037 |
| member-meeting | First content surface · width | 404.2 | 953 | shots/member-meeting-light-pair.png | drift | T-1037 |
| member-meeting | First content surface · height | 330.7 | 227.3 | shots/member-meeting-light-pair.png | drift | T-1037 |
| member-meeting | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-meeting-dark-pair.png | drift | T-1038 |
| member-meeting | Launch control icon · y | 398 | 385 | shots/member-meeting-light-pair.png | drift | T-1038 |
| member-meeting | Documents control icon · y | 502 | 437 | shots/member-meeting-light-pair.png | drift | T-1038 |
| member-meeting | Light mode control · padding | 1px 6px | 0px | shots/member-meeting-light-pair.png | drift | T-1038 |
| member-meeting | Dark mode control · padding | 1px 6px | 0px | shots/member-meeting-light-pair.png | drift | T-1038 |
| member-meeting | Notifications control icon · x | 1036.7 | 1054.1 | shots/member-meeting-light-pair.png | drift | T-1038 |
| member-meeting | Account · x | 1206.2 | 1223.6 | shots/member-meeting-light-pair.png | drift | T-1038 |
| member-meeting | Account · width | 194.8 | 177.4 | shots/member-meeting-light-pair.png | drift | T-1038 |
| member-meeting | Account avatar · x | 1216.2 | 1233.6 | shots/member-meeting-light-pair.png | drift | T-1038 |
| member-meeting | Meetings · y | 184 | 170.3 | shots/member-meeting-light-pair.png | drift | T-1040 |
| member-meeting | Page title · width | 408.8 | 1269 | shots/member-meeting-light-pair.png | drift | T-1038 |
| member-meeting | RSVPs · y | 351.6 | 387.3 | shots/member-meeting-light-pair.png | drift | T-1040 |
| member-meeting | RSVPs · width | 346.2 | 895 | shots/member-meeting-light-pair.png | drift | T-1040 |
| member-meeting | Agenda · x | 135 | 1108 | shots/member-meeting-light-pair.png | drift | T-1040 |
| member-meeting | Agenda · y | 702.3 | 387.3 | shots/member-meeting-light-pair.png | drift | T-1040 |
| member-meeting | Agenda · width | 381.6 | 262 | shots/member-meeting-light-pair.png | drift | T-1040 |
| member-meeting | Guest list · x | 644.6 | 135 | shots/member-meeting-light-pair.png | drift | T-1040 |
| member-meeting | Guest list · y | 702.3 | 634.6 | shots/member-meeting-light-pair.png | drift | T-1040 |
| member-meeting | Guest list · width | 337.2 | 563.4 | shots/member-meeting-light-pair.png | drift | T-1040 |
| member-meeting | All · x | 1001.8 | 718.4 | shots/member-meeting-light-pair.png | drift | T-1037 |
| member-meeting | All · y | 706.3 | 638.6 | shots/member-meeting-light-pair.png | drift | T-1037 |
| member-meeting | All · width | 65.2 | 65.1 | shots/member-meeting-light-pair.png | drift | T-1037 |
| member-meeting | All · height | 34 | 30 | shots/member-meeting-light-pair.png | drift | T-1037 |
| member-meeting | All · size | 14px | 13px | shots/member-meeting-light-pair.png | drift | T-1037 |
| member-meeting | All · line height | 20.3px | 18.5714px | shots/member-meeting-light-pair.png | drift | T-1037 |
| member-meeting | All · padding | 0px 14px | 0px 12px | shots/member-meeting-light-pair.png | drift | T-1037 |
| member-meeting | Yes · x | 1069.1 | 785.5 | shots/member-meeting-light-pair.png | drift | T-1037 |
| member-meeting | Yes · y | 706.3 | 638.6 | shots/member-meeting-light-pair.png | drift | T-1037 |
| member-meeting | Yes · width | 70.9 | 70.6 | shots/member-meeting-light-pair.png | drift | T-1037 |
| member-meeting | Yes · height | 34 | 30 | shots/member-meeting-light-pair.png | drift | T-1037 |
| member-meeting | Yes · size | 14px | 13px | shots/member-meeting-light-pair.png | drift | T-1037 |
| member-meeting | Yes · line height | 20.3px | 18.5714px | shots/member-meeting-light-pair.png | drift | T-1037 |
| member-meeting | Yes · padding | 0px 14px | 0px 12px | shots/member-meeting-light-pair.png | drift | T-1037 |
| member-meeting | Pending · x | 1142 | 858.1 | shots/member-meeting-light-pair.png | drift | T-1037 |
| member-meeting | Pending · y | 706.3 | 638.6 | shots/member-meeting-light-pair.png | drift | T-1037 |
| member-meeting | Pending · width | 102 | 99.2 | shots/member-meeting-light-pair.png | drift | T-1037 |
| member-meeting | Pending · height | 34 | 30 | shots/member-meeting-light-pair.png | drift | T-1037 |
| member-meeting | Pending · size | 14px | 13px | shots/member-meeting-light-pair.png | drift | T-1037 |
| member-meeting | Pending · line height | 20.3px | 18.5714px | shots/member-meeting-light-pair.png | drift | T-1037 |
| member-meeting | Pending · padding | 0px 14px | 0px 12px | shots/member-meeting-light-pair.png | drift | T-1037 |
| member-meeting | RSVPs · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-meeting-dark-pair.png | drift | T-1040 |
| member-meeting | Agenda · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-meeting-dark-pair.png | drift | T-1040 |
| member-meeting | Guest list · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-meeting-dark-pair.png | drift | T-1040 |
| member-menu | Menu identity | Avatar and address | Name and seat | shots/member-menu-light-pair.png | drift | T-1038 |
| member-menu | Feedback | No sent item | Sent feedback | shots/member-menu-light-pair.png | drift | T-1038 |
| member-menu | Settings | Church settings row | Individual setting destinations | shots/member-menu-light-pair.png | drift | T-1038 |
| member-menu | Onboarding preview | Menu entry | Absent | shots/member-menu-light-pair.png | not built yet | Deferred · Prototype-only replay action |
| member-menu | Sign-out spacing | After prototype replay row | Immediately after settings group | shots/member-menu-light-pair.png | drift | T-1038 |
| member-menu | Check-in shortcut | Visible in preview | Hidden in captured Member menu | shots/member-menu-light-pair.png | drift | T-1038 |
| member-menu | Overlay · x | 1114 | 1141 | shots/member-menu-light-pair.png | drift | T-1038 |
| member-menu | Overlay · y | 92 | 90 | shots/member-menu-light-pair.png | drift | T-1038 |
| member-menu | Overlay · width | 280 | 260 | shots/member-menu-light-pair.png | drift | T-1038 |
| member-menu | Overlay · height | 408.4 | 272.3 | shots/member-menu-light-pair.png | drift | T-1038 |
| member-menu | Overlay · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-menu-dark-pair.png | drift | T-1038 |
| member-menu | Sign out · x | 1120 | 1147 | shots/member-menu-light-pair.png | drift | T-1038 |
| member-menu | Sign out · y | 456.4 | 318.3 | shots/member-menu-light-pair.png | drift | T-1038 |
| member-menu | Sign out · width | 268 | 248 | shots/member-menu-light-pair.png | drift | T-1038 |
| member-menu | Sign out icon · x | 1130 | 1157 | shots/member-menu-light-pair.png | drift | T-1038 |
| member-menu | Sign out icon · y | 466.9 | 328.3 | shots/member-menu-light-pair.png | drift | T-1038 |
| member-menu | Sign out icon · width | 17 | 18 | shots/member-menu-light-pair.png | drift | T-1038 |
| member-menu | Sign out icon · height | 17 | 18 | shots/member-menu-light-pair.png | drift | T-1038 |
| member-menu | Your account · x | 1120 | 1147 | shots/member-menu-light-pair.png | drift | T-1038 |
| member-menu | Your account · y | 329.4 | 191.3 | shots/member-menu-light-pair.png | drift | T-1038 |
| member-menu | Your account · width | 268 | 248 | shots/member-menu-light-pair.png | drift | T-1038 |
| member-menu | Your account icon · x | 1130 | 1157 | shots/member-menu-light-pair.png | drift | T-1038 |
| member-menu | Your account icon · y | 339.9 | 201.3 | shots/member-menu-light-pair.png | drift | T-1038 |
| member-menu | Your account icon · width | 17 | 18 | shots/member-menu-light-pair.png | drift | T-1038 |
| member-menu | Your account icon · height | 17 | 18 | shots/member-menu-light-pair.png | drift | T-1038 |
| member-menu | Your account · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-menu-dark-pair.png | drift | T-1038 |
| member-rail | Rail order | Intelligence before Launch | Launch without Intelligence | shots/member-rail-light-pair.png | drift | T-1038 |
| member-rail | Launch tooltip | Second slot | First slot | shots/member-rail-light-pair.png | drift | T-1038 |
| member-rail | Main · x | 344.8 | 353.5 | shots/member-rail-light-pair.png | drift | T-1038 |
| member-rail | Main · gap | 2px | normal | shots/member-rail-light-pair.png | drift | T-1038 |
| member-rail | Rail container · y | 325 | 364 | shots/member-rail-light-pair.png | drift | T-1038 |
| member-rail | Rail container · height | 222 | 118 | shots/member-rail-light-pair.png | drift | T-1038 |
| member-rail | Overview control · x | 352.8 | 361.5 | shots/member-rail-light-pair.png | drift | T-1038 |
| member-rail | Overview control · line height | 21.75px | 18px | shots/member-rail-light-pair.png | drift | T-1038 |
| member-rail | People control · x | 445.1 | 453.8 | shots/member-rail-light-pair.png | drift | T-1038 |
| member-rail | People control · line height | 21.75px | 18px | shots/member-rail-light-pair.png | drift | T-1038 |
| member-rail | Meetings control · x | 520.1 | 528.8 | shots/member-rail-light-pair.png | drift | T-1038 |
| member-rail | Meetings control · line height | 21.75px | 18px | shots/member-rail-light-pair.png | drift | T-1038 |
| member-rail | Tasks control · x | 611.5 | 620.2 | shots/member-rail-light-pair.png | drift | T-1038 |
| member-rail | Tasks control · line height | 21.75px | 18px | shots/member-rail-light-pair.png | drift | T-1038 |
| member-rail | Ministries control · x | 677.1 | 685.8 | shots/member-rail-light-pair.png | drift | T-1038 |
| member-rail | Ministries control · line height | 21.75px | 18px | shots/member-rail-light-pair.png | drift | T-1038 |
| member-rail | Wiki control · x | 771.8 | 780.5 | shots/member-rail-light-pair.png | drift | T-1038 |
| member-rail | Wiki control · line height | 21.75px | 18px | shots/member-rail-light-pair.png | drift | T-1038 |
| member-rail | Launch control · y | 387 | 374 | shots/member-rail-light-pair.png | drift | T-1038 |
| member-rail | Documents control · y | 491 | 426 | shots/member-rail-light-pair.png | drift | T-1038 |
| member-rail | Notifications control · x | 1026.7 | 1044.1 | shots/member-rail-light-pair.png | drift | T-1038 |
| member-rail | Notifications control · padding | 1px 6px | 0px | shots/member-rail-light-pair.png | drift | T-1038 |
| member-rail | Ask Evry control · x | 1076.7 | 1094.1 | shots/member-rail-light-pair.png | drift | T-1038 |
| member-rail | Guide control · padding | 1px 6px | 0px | shots/member-rail-light-pair.png | drift | T-1038 |
| member-rail | Send feedback control · padding | 1px 6px | 0px | shots/member-rail-light-pair.png | drift | T-1038 |
| member-rail | Launch control icon · y | 398 | 385 | shots/member-rail-light-pair.png | drift | T-1038 |
| member-rail | Documents control icon · y | 502 | 437 | shots/member-rail-light-pair.png | drift | T-1038 |
| member-rail | Light mode control · padding | 1px 6px | 0px | shots/member-rail-light-pair.png | drift | T-1038 |
| member-rail | Dark mode control · padding | 1px 6px | 0px | shots/member-rail-light-pair.png | drift | T-1038 |
| member-rail | Notifications control icon · x | 1036.7 | 1054.1 | shots/member-rail-light-pair.png | drift | T-1038 |
| member-rail | Search control · x | 976.7 | 994.1 | shots/member-rail-light-pair.png | drift | T-1038 |
| member-rail | Search control · padding | 1px 6px | 0px | shots/member-rail-light-pair.png | drift | T-1038 |
| member-rail | Search control icon · x | 986.7 | 1004.1 | shots/member-rail-light-pair.png | drift | T-1038 |
| member-rail | Account · x | 1206.2 | 1223.6 | shots/member-rail-light-pair.png | drift | T-1038 |
| member-rail | Account · width | 194.8 | 177.4 | shots/member-rail-light-pair.png | drift | T-1038 |
| member-rail | Account avatar · x | 1216.2 | 1233.6 | shots/member-rail-light-pair.png | drift | T-1038 |
| member-rail | Launch tip · y | 394.6 | 381.7 | shots/member-rail-light-pair.png | drift | T-1038 |
| member-rail | Launch tip · height | 30.8 | 30.6 | shots/member-rail-light-pair.png | drift | T-1038 |
| member-rail | Launch tip · line height | 18.85px | 18.5714px | shots/member-rail-light-pair.png | drift | T-1038 |
| home-empty | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/home-empty-light-pair.png | not built yet | Deferred · No page search target for this view |
| home-empty | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/home-empty-light-pair.png | not built yet | Deferred · No page search target for this view |
| home-empty | Top action cluster · x | 968.7 | 1015.2 | shots/home-empty-light-pair.png | not built yet | Deferred · No page search target for this view |
| home-empty | Top action cluster · width | 227.5 | 177.5 | shots/home-empty-light-pair.png | not built yet | Deferred · No page search target for this view |
| home-empty | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/home-empty-dark-pair.png | not built yet | Deferred · No page search target for this view |
| home-empty | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/home-empty-dark-pair.png | not built yet | Deferred · No page search target for this view |
| home-empty | Top action cluster · x | 968.7 | 1015.2 | shots/home-empty-dark-pair.png | not built yet | Deferred · No page search target for this view |
| home-empty | Top action cluster · width | 227.5 | 177.5 | shots/home-empty-dark-pair.png | not built yet | Deferred · No page search target for this view |
| home-empty | Messages position | Communication · third rail slot | Fourth Main link | shots/home-empty-light-pair.png | drift | T-1038 |
| home-empty | Rail order | Intelligence before Launch | Launch before Intelligence | shots/home-empty-light-pair.png | drift | T-1038 |
| home-empty | Title | Personal greeting | Overview | shots/home-empty-light-pair.png | drift | T-1038 |
| home-empty | Subtitle | Church, phase and launch target | Church and phase | shots/home-empty-light-pair.png | drift | T-1038 |
| home-empty | Hero | Green welcome gradient | Flat setup surface | shots/home-empty-light-pair.png | drift | T-1037 |
| home-empty | Setup grid | Wide checklist next to narrow support cards | Full-width stacked panels | shots/home-empty-light-pair.png | drift | T-1040 |
| home-empty | Progress | Fraction in corner | Inline progress or setup guidance | shots/home-empty-light-pair.png | drift | T-1040 |
| home-empty | First task | Create church | Starts with people or Member links | shots/home-empty-light-pair.png | drift | T-1040 |
| home-empty | Phase choice | Separate checklist item | No separate row | shots/home-empty-light-pair.png | drift | T-1040 |
| home-empty | Invite | Final visible setup action | Precedes date or absent when completed | shots/home-empty-light-pair.png | drift | T-1040 |
| home-empty | Core group | Top right benchmark | Recruited count below opening content | shots/home-empty-light-pair.png | drift | T-1040 |
| home-empty | Plant Intelligence | Second right panel | Lower in flow | shots/home-empty-light-pair.png | drift | T-1040 |
| home-empty | Playbook | Separate links in right column | Up next article links or Member welcome | shots/home-empty-light-pair.png | drift | T-1040 |
| home-empty | Main · x | 344.8 | 319.8 | shots/home-empty-light-pair.png | drift | T-1038 |
| home-empty | Main · width | 490.3 | 586.8 | shots/home-empty-light-pair.png | drift | T-1038 |
| home-empty | Main · gap | 2px | normal | shots/home-empty-light-pair.png | drift | T-1038 |
| home-empty | Rail container · y | 325 | 344.5 | shots/home-empty-light-pair.png | drift | T-1038 |
| home-empty | Rail container · height | 222 | 170 | shots/home-empty-light-pair.png | drift | T-1038 |
| home-empty | Overview control · x | 352.8 | 327.8 | shots/home-empty-light-pair.png | drift | T-1038 |
| home-empty | Overview control · line height | 21.75px | 18px | shots/home-empty-light-pair.png | drift | T-1038 |
| home-empty | People control · x | 445.1 | 420.1 | shots/home-empty-light-pair.png | drift | T-1038 |
| home-empty | People control · line height | 21.75px | 18px | shots/home-empty-light-pair.png | drift | T-1038 |
| home-empty | Meetings control · x | 520.1 | 495.1 | shots/home-empty-light-pair.png | drift | T-1038 |
| home-empty | Meetings control · line height | 21.75px | 18px | shots/home-empty-light-pair.png | drift | T-1038 |
| home-empty | Tasks control · x | 611.5 | 683 | shots/home-empty-light-pair.png | drift | T-1038 |
| home-empty | Tasks control · line height | 21.75px | 18px | shots/home-empty-light-pair.png | drift | T-1038 |
| home-empty | Ministries control · x | 677.1 | 748.6 | shots/home-empty-light-pair.png | drift | T-1038 |
| home-empty | Ministries control · line height | 21.75px | 18px | shots/home-empty-light-pair.png | drift | T-1038 |
| home-empty | Wiki control · x | 771.8 | 843.3 | shots/home-empty-light-pair.png | drift | T-1038 |
| home-empty | Wiki control · line height | 21.75px | 18px | shots/home-empty-light-pair.png | drift | T-1038 |
| home-empty | Launch control · y | 387 | 354.5 | shots/home-empty-light-pair.png | drift | T-1038 |
| home-empty | Plant Intelligence control · y | 335 | 406.5 | shots/home-empty-light-pair.png | drift | T-1038 |
| home-empty | Documents control · y | 491 | 458.5 | shots/home-empty-light-pair.png | drift | T-1038 |
| home-empty | Notifications control · x | 1026.7 | 1023.2 | shots/home-empty-light-pair.png | drift | T-1038 |
| home-empty | Notifications control · padding | 1px 6px | 0px | shots/home-empty-light-pair.png | drift | T-1038 |
| home-empty | Ask Evry control · x | 1076.7 | 1073.2 | shots/home-empty-light-pair.png | drift | T-1038 |
| home-empty | Guide control · padding | 1px 6px | 0px | shots/home-empty-light-pair.png | drift | T-1038 |
| home-empty | Send feedback control · padding | 1px 6px | 0px | shots/home-empty-light-pair.png | drift | T-1038 |
| home-empty | Page title · weight | 500 | 400 | shots/home-empty-light-pair.png | drift | T-1038 |
| home-empty | First content surface · y | 218.3 | 238.3 | shots/home-empty-light-pair.png | drift | T-1037 |
| home-empty | First content surface · width | 680.9 | 1293 | shots/home-empty-light-pair.png | drift | T-1037 |
| home-empty | First content surface · height | 598.4 | 277.8 | shots/home-empty-light-pair.png | drift | T-1037 |
| home-empty | First content surface · fill | rgb(26, 241, 151) | rgb(250, 251, 252) | shots/home-empty-light-pair.png | drift | T-1037 |
| home-empty | First content surface · shadow | rgba(3, 119, 72, 0.45) 0px 18px 36px -24px | rgba(255, 255, 255, 0.9) 0px 1px 0px 0px inset, rgba(24, 29, 25, 0.04) 0px 1px 2px 0px, rgba(24, 29, 25, 0.1) 0px 6px 18px -10px | shots/home-empty-light-pair.png | drift | T-1037 |
| home-empty | First content surface · padding | 28px 30px | 26px 28px | shots/home-empty-light-pair.png | drift | T-1037 |
| home-empty | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/home-empty-dark-pair.png | drift | T-1038 |
| home-empty | First content surface · fill | rgb(26, 241, 151) | rgb(22, 26, 31) | shots/home-empty-dark-pair.png | drift | T-1037 |
| home-empty | First content surface · shadow | rgba(0, 0, 0, 0.6) 0px 18px 36px -24px | rgba(255, 255, 255, 0.04) 0px 1px 0px 0px inset, rgba(0, 0, 0, 0.35) 0px 1px 2px 0px, rgba(0, 0, 0, 0.6) 0px 8px 20px -12px | shots/home-empty-dark-pair.png | drift | T-1037 |
| home-empty | Launch control icon · y | 398 | 365.5 | shots/home-empty-light-pair.png | drift | T-1038 |
| home-empty | Plant Intelligence control icon · y | 346 | 417.5 | shots/home-empty-light-pair.png | drift | T-1038 |
| home-empty | Documents control icon · y | 502 | 469.5 | shots/home-empty-light-pair.png | drift | T-1038 |
| home-empty | Light mode control · padding | 1px 6px | 0px | shots/home-empty-light-pair.png | drift | T-1038 |
| home-empty | Dark mode control · padding | 1px 6px | 0px | shots/home-empty-light-pair.png | drift | T-1038 |
| home-empty | Notifications control icon · x | 1036.7 | 1033.2 | shots/home-empty-light-pair.png | drift | T-1038 |
| home-empty | Account · x | 1206.2 | 1202.8 | shots/home-empty-light-pair.png | drift | T-1038 |
| home-empty | Account · width | 194.8 | 198.3 | shots/home-empty-light-pair.png | drift | T-1038 |
| home-empty | Account avatar · x | 1216.2 | 1212.8 | shots/home-empty-light-pair.png | drift | T-1038 |
| home-empty | Page title · width | 585 | 1293 | shots/home-empty-light-pair.png | drift | T-1038 |
| home-empty | Import · x | 670.6 | 1262.7 | shots/home-empty-light-pair.png | drift | T-1040 |
| home-empty | Import · y | 589.9 | 357 | shots/home-empty-light-pair.png | drift | T-1040 |
| home-empty | Import · fill | rgb(24, 29, 25) | rgb(237, 240, 244) | shots/home-empty-light-pair.png | drift | T-1040 |
| home-empty | Import · shadow | rgba(24, 29, 25, 0.08) 0px 1px 1px 0px, rgba(24, 29, 25, 0.45) 0px 6px 14px -6px | none | shots/home-empty-light-pair.png | drift | T-1040 |
| home-empty | Import · ink | rgb(255, 255, 255) | rgb(24, 29, 25) | shots/home-empty-light-pair.png | drift | T-1040 |
| home-empty | Import · line height | 18.85px | 18.5714px | shots/home-empty-light-pair.png | drift | T-1040 |
| home-empty | Invite · x | 678.2 | 1270.3 | shots/home-empty-light-pair.png | drift | T-1040 |
| home-empty | Invite · y | 730.2 | 434.1 | shots/home-empty-light-pair.png | drift | T-1040 |
| home-empty | Invite · line height | 18.85px | 18.5714px | shots/home-empty-light-pair.png | drift | T-1040 |
| home-empty | Import · fill | rgb(24, 29, 25) | rgb(33, 38, 45) | shots/home-empty-dark-pair.png | drift | T-1040 |
| home-empty | Import · shadow | rgba(0, 0, 0, 0.4) 0px 1px 1px 0px, rgba(0, 0, 0, 0.6) 0px 6px 14px -6px | none | shots/home-empty-dark-pair.png | drift | T-1040 |
| home-empty | Import · ink | rgb(255, 255, 255) | rgb(238, 240, 244) | shots/home-empty-dark-pair.png | drift | T-1040 |
| home-empty | Invite · fill | rgb(237, 240, 244) | rgb(33, 38, 45) | shots/home-empty-dark-pair.png | drift | T-1040 |
| home-empty | Invite · ink | rgb(24, 29, 25) | rgb(238, 240, 244) | shots/home-empty-dark-pair.png | drift | T-1040 |
| member-bell | Overlay · x | 703.7 | 708 | shots/member-bell-light-pair.png | drift | T-1038 |
| member-bell | Overlay · y | 84 | 82 | shots/member-bell-light-pair.png | drift | T-1038 |
| member-bell | Overlay · width | 360 | 380 | shots/member-bell-light-pair.png | drift | T-1038 |
| member-bell | Overlay · height | 363.5 | 338.2 | shots/member-bell-light-pair.png | drift | T-1038 |
| member-bell | Overlay · padding | 6px | 8px | shots/member-bell-light-pair.png | drift | T-1038 |
| member-bell | Overlay · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-bell-dark-pair.png | drift | T-1038 |
| member-bell | Bell title · x | 719.7 | 726 | shots/member-bell-light-pair.png | drift | T-1038 |
| member-bell | Bell title · y | 106.8 | 100.8 | shots/member-bell-light-pair.png | drift | T-1038 |
| member-bell | Bell title · width | 86.3 | 83 | shots/member-bell-light-pair.png | drift | T-1038 |
| member-bell | Bell title · tracking | normal | -0.28px | shots/member-bell-light-pair.png | drift | T-1038 |
| member-bell | Mark all read · x | 945.5 | 973.8 | shots/member-bell-light-pair.png | drift | T-1038 |
| member-bell | Mark all read · y | 100 | 94 | shots/member-bell-light-pair.png | drift | T-1038 |
| member-bell | Mark all read · line height | 18.85px | 18.5714px | shots/member-bell-light-pair.png | drift | T-1038 |
| member-bell | See all notifications · x | 709.7 | 716 | shots/member-bell-light-pair.png | drift | T-1038 |
| member-bell | See all notifications · y | 407.5 | 378.2 | shots/member-bell-light-pair.png | drift | T-1038 |
| member-bell | See all notifications · width | 348 | 364 | shots/member-bell-light-pair.png | drift | T-1038 |
| member-bell | See all notifications · line height | 18.85px | 18.5714px | shots/member-bell-light-pair.png | drift | T-1038 |
| member-bell | Bell title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-bell-dark-pair.png | drift | T-1038 |
| member-notifications | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/member-notifications-light-pair.png | not built yet | Deferred · No page search target for this view |
| member-notifications | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/member-notifications-light-pair.png | not built yet | Deferred · No page search target for this view |
| member-notifications | Top action cluster · x | 968.7 | 1036.1 | shots/member-notifications-light-pair.png | not built yet | Deferred · No page search target for this view |
| member-notifications | Top action cluster · width | 227.5 | 177.5 | shots/member-notifications-light-pair.png | not built yet | Deferred · No page search target for this view |
| member-notifications | Action cluster · extra Member offset after Search slot | 1018.7 without Search | 1036.1 | shots/member-notifications-light-pair.png | drift | T-1038 |
| member-notifications | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/member-notifications-dark-pair.png | not built yet | Deferred · No page search target for this view |
| member-notifications | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/member-notifications-dark-pair.png | not built yet | Deferred · No page search target for this view |
| member-notifications | Top action cluster · x | 968.7 | 1036.1 | shots/member-notifications-dark-pair.png | not built yet | Deferred · No page search target for this view |
| member-notifications | Top action cluster · width | 227.5 | 177.5 | shots/member-notifications-dark-pair.png | not built yet | Deferred · No page search target for this view |
| member-notifications | Action cluster · extra Member offset after Search slot | 1018.7 without Search | 1036.1 | shots/member-notifications-dark-pair.png | drift | T-1038 |
| member-notifications | Rail order | Intelligence before Launch | Launch without Intelligence | shots/member-notifications-light-pair.png | drift | T-1038 |
| member-notifications | Access request | Ask for access button | Absent | shots/member-notifications-light-pair.png | not built yet | Deferred · No in-frame seat elevation request action |
| member-notifications | By area | Right summary panel | Unused right column | shots/member-notifications-light-pair.png | wiring-only | T-1040 · `readFirstPage` category and unread filters with `readMore` |
| member-notifications | Refresh | Updated just now | No timestamp | shots/member-notifications-light-pair.png | drift | T-1040 |
| member-notifications | Filter | All and Unread | Category added | shots/member-notifications-light-pair.png | drift | T-1038 |
| member-notifications | Rail mail icon | Third middle slot | Omitted for Member | shots/member-notifications-light-pair.png | drift | T-1038 |
| member-notifications | Filter caption | No category at rest | All categories shown | shots/member-notifications-light-pair.png | drift | T-1038 |
| member-notifications | Main · x | 344.8 | 378.5 | shots/member-notifications-light-pair.png | drift | T-1038 |
| member-notifications | Main · gap | 2px | normal | shots/member-notifications-light-pair.png | drift | T-1038 |
| member-notifications | Rail container · y | 325 | 364 | shots/member-notifications-light-pair.png | drift | T-1038 |
| member-notifications | Rail container · height | 222 | 118 | shots/member-notifications-light-pair.png | drift | T-1038 |
| member-notifications | Overview control · x | 352.8 | 386.5 | shots/member-notifications-light-pair.png | drift | T-1038 |
| member-notifications | Overview control · line height | 21.75px | 18px | shots/member-notifications-light-pair.png | drift | T-1038 |
| member-notifications | People control · x | 445.1 | 478.8 | shots/member-notifications-light-pair.png | drift | T-1038 |
| member-notifications | People control · line height | 21.75px | 18px | shots/member-notifications-light-pair.png | drift | T-1038 |
| member-notifications | Meetings control · x | 520.1 | 553.8 | shots/member-notifications-light-pair.png | drift | T-1038 |
| member-notifications | Meetings control · line height | 21.75px | 18px | shots/member-notifications-light-pair.png | drift | T-1038 |
| member-notifications | Tasks control · x | 611.5 | 645.2 | shots/member-notifications-light-pair.png | drift | T-1038 |
| member-notifications | Tasks control · line height | 21.75px | 18px | shots/member-notifications-light-pair.png | drift | T-1038 |
| member-notifications | Ministries control · x | 677.1 | 710.8 | shots/member-notifications-light-pair.png | drift | T-1038 |
| member-notifications | Ministries control · line height | 21.75px | 18px | shots/member-notifications-light-pair.png | drift | T-1038 |
| member-notifications | Wiki control · x | 771.8 | 805.5 | shots/member-notifications-light-pair.png | drift | T-1038 |
| member-notifications | Wiki control · line height | 21.75px | 18px | shots/member-notifications-light-pair.png | drift | T-1038 |
| member-notifications | Launch control · y | 387 | 374 | shots/member-notifications-light-pair.png | drift | T-1038 |
| member-notifications | Documents control · y | 491 | 426 | shots/member-notifications-light-pair.png | drift | T-1038 |
| member-notifications | Notifications control · x | 1026.7 | 1044.1 | shots/member-notifications-light-pair.png | drift | T-1038 |
| member-notifications | Notifications control · padding | 1px 6px | 0px | shots/member-notifications-light-pair.png | drift | T-1038 |
| member-notifications | Ask Evry control · x | 1076.7 | 1094.1 | shots/member-notifications-light-pair.png | drift | T-1038 |
| member-notifications | Guide control · padding | 1px 6px | 0px | shots/member-notifications-light-pair.png | drift | T-1038 |
| member-notifications | Send feedback control · padding | 1px 6px | 0px | shots/member-notifications-light-pair.png | drift | T-1038 |
| member-notifications | Page title · y | 184 | 170.3 | shots/member-notifications-light-pair.png | drift | T-1038 |
| member-notifications | Page title · weight | 500 | 400 | shots/member-notifications-light-pair.png | drift | T-1038 |
| member-notifications | Preferences · y | 224.3 | 210.6 | shots/member-notifications-light-pair.png | drift | T-1037 |
| member-notifications | Mark all read · y | 224.3 | 210.6 | shots/member-notifications-light-pair.png | drift | T-1037 |
| member-notifications | First content surface · y | 294.3 | 280.6 | shots/member-notifications-light-pair.png | drift | T-1037 |
| member-notifications | First content surface · width | 973 | 880 | shots/member-notifications-light-pair.png | drift | T-1037 |
| member-notifications | First content surface · padding | 20px 18px | 26px 18px | shots/member-notifications-light-pair.png | drift | T-1037 |
| member-notifications | First content surface · gap | normal | 8px | shots/member-notifications-light-pair.png | drift | T-1037 |
| member-notifications | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-notifications-dark-pair.png | drift | T-1038 |
| member-notifications | Launch control icon · y | 398 | 385 | shots/member-notifications-light-pair.png | drift | T-1038 |
| member-notifications | Documents control icon · y | 502 | 437 | shots/member-notifications-light-pair.png | drift | T-1038 |
| member-notifications | Light mode control · padding | 1px 6px | 0px | shots/member-notifications-light-pair.png | drift | T-1038 |
| member-notifications | Dark mode control · padding | 1px 6px | 0px | shots/member-notifications-light-pair.png | drift | T-1038 |
| member-notifications | Notifications control icon · x | 1036.7 | 1054.1 | shots/member-notifications-light-pair.png | drift | T-1038 |
| member-notifications | Account · x | 1206.2 | 1223.6 | shots/member-notifications-light-pair.png | drift | T-1038 |
| member-notifications | Account · width | 194.8 | 177.4 | shots/member-notifications-light-pair.png | drift | T-1038 |
| member-notifications | Account avatar · x | 1216.2 | 1233.6 | shots/member-notifications-light-pair.png | drift | T-1038 |
| member-notifications | Page title · width | 448.7 | 960.3 | shots/member-notifications-light-pair.png | drift | T-1038 |
| member-notifications | Preferences icon · y | 237.3 | 223.6 | shots/member-notifications-light-pair.png | drift | T-1040 |
| member-notifications | Mark all read icon · y | 237.3 | 223.6 | shots/member-notifications-light-pair.png | drift | T-1037 |
| member-notifications | All · y | 319.3 | 312.6 | shots/member-notifications-light-pair.png | drift | T-1037 |
| member-notifications | Unread · y | 319.3 | 312.6 | shots/member-notifications-light-pair.png | drift | T-1037 |
| member-notifications | Unread · width | 89.8 | 101.2 | shots/member-notifications-light-pair.png | drift | T-1037 |
| invite | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/invite-light-pair.png | wiring-only | T-1038 · `TasksScreen` title query |
| invite | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/invite-light-pair.png | wiring-only | T-1038 · `TasksScreen` title query |
| invite | Top action cluster · x | 968.7 | 1036.1 | shots/invite-light-pair.png | wiring-only | T-1038 · `TasksScreen` title query |
| invite | Top action cluster · width | 227.5 | 177.5 | shots/invite-light-pair.png | wiring-only | T-1038 · `TasksScreen` title query |
| invite | Task filter bar · lines | One row | Two rows from Linked to onward | shots/invite-light-pair.png | drift | T-1038 |
| invite | Task filter bar · y | 315.3 | 307.6 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Task filter bar · height | 46 | 100 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Task filter bar · gap | 12px | 10px | shots/invite-light-pair.png | drift | T-1038 |
| invite | Task search field · y | 315.3 | 307.6 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Task search field · height | 40 | 44 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Task search icon · y | 326.3 | 320.6 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Task search input · y | 324.2 | 307.6 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Task search input · height | 22.3 | 44 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Task search input · padding | 1px 2px | 0px | shots/invite-light-pair.png | drift | T-1038 |
| invite | Type → Category · x | 423 | 773.9 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Type → Category · y | 317.3 | 309.6 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Type → Category · width | 93.2 | 121.6 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Type → Category · height | 36 | 40 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Type → Category value · x | 477.3 | 856.6 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Type → Category value · y | 325.2 | 319.5 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Due chip · x | 528.2 | 368.7 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Due chip · y | 317.3 | 361.6 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Due chip · width | 125.4 | 87 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Due chip · height | 36 | 40 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Due value · x | 576.3 | 416.8 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Due value · y | 325.2 | 371.5 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Due value · width | 63.4 | 24.9 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Sort button · y | 318.3 | 364.6 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Sort button · line-height | 18.85px | 18.5714px | shots/invite-light-pair.png | drift | T-1038 |
| invite | Sort icon · y | 327.3 | 373.6 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Status chip · origin | No separate chip | (421, 309.6) | shots/invite-light-pair.png | drift | T-1038 |
| invite | Status chip · width | No separate chip | 224 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Status chip · height | No separate chip | 40 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Status chip · fill | No separate chip | rgb(255, 235, 214) | shots/invite-light-pair.png | drift | T-1038 |
| invite | Priority chip · origin | No separate chip | (655, 309.6) | shots/invite-light-pair.png | drift | T-1038 |
| invite | Priority chip · width | No separate chip | 108.9 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Priority chip · height | No separate chip | 40 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Priority chip · fill | No separate chip | rgb(255, 255, 255) | shots/invite-light-pair.png | drift | T-1038 |
| invite | Linked to chip · origin | No separate chip | (131, 361.6) | shots/invite-light-pair.png | drift | T-1038 |
| invite | Linked to chip · width | No separate chip | 121.5 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Linked to chip · height | No separate chip | 40 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Linked to chip · fill | No separate chip | rgb(255, 255, 255) | shots/invite-light-pair.png | drift | T-1038 |
| invite | Team chip · origin | No separate chip | (262.5, 361.6) | shots/invite-light-pair.png | drift | T-1038 |
| invite | Team chip · width | No separate chip | 96.3 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Team chip · height | No separate chip | 40 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Team chip · fill | No separate chip | rgb(255, 255, 255) | shots/invite-light-pair.png | drift | T-1038 |
| invite | Status reset | Absent | 32 × 32 inside Status | shots/invite-light-pair.png | drift | T-1038 |
| invite | Status reset glyph | Absent | 16 × 16 cross | shots/invite-light-pair.png | drift | T-1038 |
| invite | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/invite-dark-pair.png | wiring-only | T-1038 · `TasksScreen` title query |
| invite | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/invite-dark-pair.png | wiring-only | T-1038 · `TasksScreen` title query |
| invite | Top action cluster · x | 968.7 | 1036.1 | shots/invite-dark-pair.png | wiring-only | T-1038 · `TasksScreen` title query |
| invite | Top action cluster · width | 227.5 | 177.5 | shots/invite-dark-pair.png | wiring-only | T-1038 · `TasksScreen` title query |
| invite | Task filter bar · lines | One row | Two rows from Linked to onward | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Task filter bar · y | 315.3 | 307.6 | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Task filter bar · height | 46 | 100 | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Task filter bar · gap | 12px | 10px | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Task search field · y | 315.3 | 307.6 | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Task search field · height | 40 | 44 | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Task search icon · y | 326.3 | 320.6 | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Task search input · y | 324.2 | 307.6 | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Task search input · height | 22.3 | 44 | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Task search input · padding | 1px 2px | 0px | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Type → Category · x | 423 | 773.9 | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Type → Category · y | 317.3 | 309.6 | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Type → Category · width | 93.2 | 121.6 | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Type → Category · height | 36 | 40 | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Type → Category · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Type → Category value · x | 477.3 | 856.6 | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Type → Category value · y | 325.2 | 319.5 | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Due chip · x | 528.2 | 368.7 | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Due chip · y | 317.3 | 361.6 | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Due chip · width | 125.4 | 87 | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Due chip · height | 36 | 40 | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Due chip · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Due value · x | 576.3 | 416.8 | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Due value · y | 325.2 | 371.5 | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Due value · width | 63.4 | 24.9 | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Sort button · y | 318.3 | 364.6 | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Sort button · line-height | 18.85px | 18.5714px | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Sort icon · y | 327.3 | 373.6 | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Status chip · origin | No separate chip | (421, 309.6) | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Status chip · width | No separate chip | 224 | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Status chip · height | No separate chip | 40 | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Status chip · fill | No separate chip | rgb(54, 36, 26) | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Priority chip · origin | No separate chip | (655, 309.6) | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Priority chip · width | No separate chip | 108.9 | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Priority chip · height | No separate chip | 40 | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Priority chip · fill | No separate chip | rgb(28, 32, 38) | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Linked to chip · origin | No separate chip | (131, 361.6) | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Linked to chip · width | No separate chip | 121.5 | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Linked to chip · height | No separate chip | 40 | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Linked to chip · fill | No separate chip | rgb(28, 32, 38) | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Team chip · origin | No separate chip | (262.5, 361.6) | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Team chip · width | No separate chip | 96.3 | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Team chip · height | No separate chip | 40 | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Team chip · fill | No separate chip | rgb(28, 32, 38) | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Status reset | Absent | 32 × 32 inside Status | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Status reset glyph | Absent | 16 × 16 cross | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Rail order | Intelligence before Launch | Launch without Intelligence | shots/invite-light-pair.png | drift | T-1038 |
| invite | Access request | Ask for access button | Absent | shots/invite-light-pair.png | not built yet | Deferred · No in-frame seat elevation request action |
| invite | Scope count | Mine badge | Count outside tab | shots/invite-light-pair.png | wiring-only | T-1040 · task `topLevelTotal` |
| invite | Filter type | Type picker | Category and linked entity | shots/invite-light-pair.png | drift | T-1038 |
| invite | Due | Active week chip | Any default | shots/invite-light-pair.png | drift | T-1038 |
| invite | Priority | No visible picker | Separate filter | shots/invite-light-pair.png | drift | T-1038 |
| invite | Status | No visible chip | Highlighted removable status | shots/invite-light-pair.png | drift | T-1038 |
| invite | Follow-up alert | Warm gradient and handoff | Separate Follow-ups entry | shots/invite-light-pair.png | wiring-only | T-1040 · follow-up queue and task `byDue.overdue` |
| invite | Return comparison | Late calls halve returns | No causal statement | shots/invite-light-pair.png | not built yet | Deferred · No validated attribution model for this claim |
| invite | Weekly progress | Ring by work type | Counts by status | shots/invite-light-pair.png | wiring-only | T-1040 · task category, due date and completion state |
| invite | Rail mail icon | Third middle slot | Omitted for Member | shots/invite-light-pair.png | drift | T-1038 |
| invite | Main · x | 344.8 | 378.5 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Main · gap | 2px | normal | shots/invite-light-pair.png | drift | T-1038 |
| invite | Rail container · y | 325 | 364 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Rail container · height | 222 | 118 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Overview control · x | 352.8 | 386.5 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Overview control · line height | 21.75px | 18px | shots/invite-light-pair.png | drift | T-1038 |
| invite | People control · x | 445.1 | 478.8 | shots/invite-light-pair.png | drift | T-1038 |
| invite | People control · line height | 21.75px | 18px | shots/invite-light-pair.png | drift | T-1038 |
| invite | Meetings control · x | 520.1 | 553.8 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Meetings control · line height | 21.75px | 18px | shots/invite-light-pair.png | drift | T-1038 |
| invite | Tasks control · x | 611.5 | 645.2 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Tasks control · line height | 21.75px | 18px | shots/invite-light-pair.png | drift | T-1038 |
| invite | Ministries control · x | 677.1 | 710.8 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Ministries control · line height | 21.75px | 18px | shots/invite-light-pair.png | drift | T-1038 |
| invite | Wiki control · x | 771.8 | 805.5 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Wiki control · line height | 21.75px | 18px | shots/invite-light-pair.png | drift | T-1038 |
| invite | Launch control · y | 387 | 374 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Documents control · y | 491 | 426 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Notifications control · x | 1026.7 | 1044.1 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Notifications control · padding | 1px 6px | 0px | shots/invite-light-pair.png | drift | T-1038 |
| invite | Ask Evry control · x | 1076.7 | 1094.1 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Guide control · padding | 1px 6px | 0px | shots/invite-light-pair.png | drift | T-1038 |
| invite | Send feedback control · padding | 1px 6px | 0px | shots/invite-light-pair.png | drift | T-1038 |
| invite | Page title · y | 184 | 170.3 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Page title · weight | 500 | 400 | shots/invite-light-pair.png | drift | T-1038 |
| invite | First content surface · y | 294.3 | 280.6 | shots/invite-light-pair.png | drift | T-1037 |
| invite | First content surface · height | 657.8 | 464.2 | shots/invite-light-pair.png | drift | T-1037 |
| invite | First content surface · padding | 20px 18px | 26px 18px | shots/invite-light-pair.png | drift | T-1037 |
| invite | First content surface · gap | normal | 8px | shots/invite-light-pair.png | drift | T-1037 |
| invite | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/invite-dark-pair.png | drift | T-1038 |
| invite | Launch control icon · y | 398 | 385 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Documents control icon · y | 502 | 437 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Light mode control · padding | 1px 6px | 0px | shots/invite-light-pair.png | drift | T-1038 |
| invite | Dark mode control · padding | 1px 6px | 0px | shots/invite-light-pair.png | drift | T-1038 |
| invite | Notifications control icon · x | 1036.7 | 1054.1 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Account · x | 1206.2 | 1223.6 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Account · width | 194.8 | 177.4 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Account avatar · x | 1216.2 | 1233.6 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Page title · width | 306 | 1030.5 | shots/invite-light-pair.png | drift | T-1038 |
| invite | Mine · x | 1274.7 | 1164.5 | shots/invite-light-pair.png | drift | T-1037 |
| invite | Mine · y | 230.3 | 215.6 | shots/invite-light-pair.png | drift | T-1037 |
| invite | Mine · width | 74.1 | 59.8 | shots/invite-light-pair.png | drift | T-1037 |
| invite | All · x | 1350.9 | 1226.3 | shots/invite-light-pair.png | drift | T-1037 |
| invite | All · y | 230.3 | 215.6 | shots/invite-light-pair.png | drift | T-1037 |
| home-recursive | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/home-recursive-light-pair.png | not built yet | Deferred · No page search target for this view |
| home-recursive | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/home-recursive-light-pair.png | not built yet | Deferred · No page search target for this view |
| home-recursive | Top action cluster · x | 968.7 | 1018.7 | shots/home-recursive-light-pair.png | not built yet | Deferred · No page search target for this view |
| home-recursive | Top action cluster · width | 227.5 | 177.5 | shots/home-recursive-light-pair.png | not built yet | Deferred · No page search target for this view |
| home-recursive | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/home-recursive-dark-pair.png | not built yet | Deferred · No page search target for this view |
| home-recursive | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/home-recursive-dark-pair.png | not built yet | Deferred · No page search target for this view |
| home-recursive | Top action cluster · x | 968.7 | 1018.7 | shots/home-recursive-dark-pair.png | not built yet | Deferred · No page search target for this view |
| home-recursive | Top action cluster · width | 227.5 | 177.5 | shots/home-recursive-dark-pair.png | not built yet | Deferred · No page search target for this view |
| home-recursive | Messages position | Communication · third rail slot | Fourth Main link | shots/home-recursive-light-pair.png | drift | T-1038 |
| home-recursive | Rail order | Intelligence before Launch | Launch before Intelligence | shots/home-recursive-light-pair.png | drift | T-1038 |
| home-recursive | Title | Personal greeting | Overview | shots/home-recursive-light-pair.png | drift | T-1038 |
| home-recursive | Subtitle | Church, phase and launch target | Church and phase | shots/home-recursive-light-pair.png | drift | T-1038 |
| home-recursive | Hero | Green welcome gradient | Flat setup surface | shots/home-recursive-light-pair.png | drift | T-1037 |
| home-recursive | Setup grid | Wide checklist next to narrow support cards | Full-width stacked panels | shots/home-recursive-light-pair.png | drift | T-1040 |
| home-recursive | Progress | Fraction in corner | Inline progress or setup guidance | shots/home-recursive-light-pair.png | drift | T-1040 |
| home-recursive | First task | Create church | Starts with people or Member links | shots/home-recursive-light-pair.png | drift | T-1040 |
| home-recursive | Phase choice | Separate checklist item | No separate row | shots/home-recursive-light-pair.png | drift | T-1040 |
| home-recursive | Invite | Final visible setup action | Precedes date or absent when completed | shots/home-recursive-light-pair.png | drift | T-1040 |
| home-recursive | Core group | Top right benchmark | Recruited count below opening content | shots/home-recursive-light-pair.png | drift | T-1040 |
| home-recursive | Plant Intelligence | Second right panel | Lower in flow | shots/home-recursive-light-pair.png | drift | T-1040 |
| home-recursive | Playbook | Separate links in right column | Up next article links or Member welcome | shots/home-recursive-light-pair.png | drift | T-1040 |
| home-recursive | Setup action | Invite is final item | Set date action in final row | shots/home-recursive-light-pair.png | drift | T-1040 |
| home-recursive | Main · x | 344.8 | 321.5 | shots/home-recursive-light-pair.png | drift | T-1038 |
| home-recursive | Main · width | 490.3 | 586.8 | shots/home-recursive-light-pair.png | drift | T-1038 |
| home-recursive | Main · gap | 2px | normal | shots/home-recursive-light-pair.png | drift | T-1038 |
| home-recursive | Rail container · y | 325 | 344.5 | shots/home-recursive-light-pair.png | drift | T-1038 |
| home-recursive | Rail container · height | 222 | 170 | shots/home-recursive-light-pair.png | drift | T-1038 |
| home-recursive | Overview control · x | 352.8 | 329.5 | shots/home-recursive-light-pair.png | drift | T-1038 |
| home-recursive | Overview control · line height | 21.75px | 18px | shots/home-recursive-light-pair.png | drift | T-1038 |
| home-recursive | People control · x | 445.1 | 421.9 | shots/home-recursive-light-pair.png | drift | T-1038 |
| home-recursive | People control · line height | 21.75px | 18px | shots/home-recursive-light-pair.png | drift | T-1038 |
| home-recursive | Meetings control · x | 520.1 | 496.8 | shots/home-recursive-light-pair.png | drift | T-1038 |
| home-recursive | Meetings control · line height | 21.75px | 18px | shots/home-recursive-light-pair.png | drift | T-1038 |
| home-recursive | Tasks control · x | 611.5 | 684.7 | shots/home-recursive-light-pair.png | drift | T-1038 |
| home-recursive | Tasks control · line height | 21.75px | 18px | shots/home-recursive-light-pair.png | drift | T-1038 |
| home-recursive | Ministries control · x | 677.1 | 750.4 | shots/home-recursive-light-pair.png | drift | T-1038 |
| home-recursive | Ministries control · line height | 21.75px | 18px | shots/home-recursive-light-pair.png | drift | T-1038 |
| home-recursive | Wiki control · x | 771.8 | 845 | shots/home-recursive-light-pair.png | drift | T-1038 |
| home-recursive | Wiki control · line height | 21.75px | 18px | shots/home-recursive-light-pair.png | drift | T-1038 |
| home-recursive | Launch control · y | 387 | 354.5 | shots/home-recursive-light-pair.png | drift | T-1038 |
| home-recursive | Plant Intelligence control · y | 335 | 406.5 | shots/home-recursive-light-pair.png | drift | T-1038 |
| home-recursive | Documents control · y | 491 | 458.5 | shots/home-recursive-light-pair.png | drift | T-1038 |
| home-recursive | Notifications control · padding | 1px 6px | 0px | shots/home-recursive-light-pair.png | drift | T-1038 |
| home-recursive | Guide control · padding | 1px 6px | 0px | shots/home-recursive-light-pair.png | drift | T-1038 |
| home-recursive | Send feedback control · padding | 1px 6px | 0px | shots/home-recursive-light-pair.png | drift | T-1038 |
| home-recursive | Page title · weight | 500 | 400 | shots/home-recursive-light-pair.png | drift | T-1038 |
| home-recursive | First content surface · y | 218.3 | 238.3 | shots/home-recursive-light-pair.png | drift | T-1037 |
| home-recursive | First content surface · width | 680.9 | 1293 | shots/home-recursive-light-pair.png | drift | T-1037 |
| home-recursive | First content surface · height | 598.4 | 395.7 | shots/home-recursive-light-pair.png | drift | T-1037 |
| home-recursive | First content surface · fill | rgb(26, 241, 151) | rgb(250, 251, 252) | shots/home-recursive-light-pair.png | drift | T-1037 |
| home-recursive | First content surface · shadow | rgba(3, 119, 72, 0.45) 0px 18px 36px -24px | rgba(255, 255, 255, 0.9) 0px 1px 0px 0px inset, rgba(24, 29, 25, 0.04) 0px 1px 2px 0px, rgba(24, 29, 25, 0.1) 0px 6px 18px -10px | shots/home-recursive-light-pair.png | drift | T-1037 |
| home-recursive | First content surface · padding | 28px 30px | 26px 28px | shots/home-recursive-light-pair.png | drift | T-1037 |
| home-recursive | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/home-recursive-dark-pair.png | drift | T-1038 |
| home-recursive | First content surface · fill | rgb(26, 241, 151) | rgb(22, 26, 31) | shots/home-recursive-dark-pair.png | drift | T-1037 |
| home-recursive | First content surface · shadow | rgba(0, 0, 0, 0.6) 0px 18px 36px -24px | rgba(255, 255, 255, 0.04) 0px 1px 0px 0px inset, rgba(0, 0, 0, 0.35) 0px 1px 2px 0px, rgba(0, 0, 0, 0.6) 0px 8px 20px -12px | shots/home-recursive-dark-pair.png | drift | T-1037 |
| home-recursive | Launch control icon · y | 398 | 365.5 | shots/home-recursive-light-pair.png | drift | T-1038 |
| home-recursive | Plant Intelligence control icon · y | 346 | 417.5 | shots/home-recursive-light-pair.png | drift | T-1038 |
| home-recursive | Documents control icon · y | 502 | 469.5 | shots/home-recursive-light-pair.png | drift | T-1038 |
| home-recursive | Light mode control · padding | 1px 6px | 0px | shots/home-recursive-light-pair.png | drift | T-1038 |
| home-recursive | Dark mode control · padding | 1px 6px | 0px | shots/home-recursive-light-pair.png | drift | T-1038 |
| home-recursive | Page title · width | 585 | 1293 | shots/home-recursive-light-pair.png | drift | T-1038 |
| more-people | Body 1 · row · y | 659.9 | 398.9 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 1 · row · height | 70.1 | 67.9 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 1 · Person cell · x | 183 | 135 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 1 · Person cell · width | 271.9 | 495.4 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 1 · identity group · x | 197 | 149 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 1 · identity group · y | 673.9 | 412.9 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 1 · identity group · width | 243.9 | 467.4 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 1 · identity group · height | 41.1 | 38.9 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 1 · initials · x | 197 | 149 | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 1 · initials · y | 678.4 | 416.3 | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 1 · initials · fill | rgb(27, 41, 55) | rgb(33, 38, 45) | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 1 · initials · ink | rgb(179, 207, 237) | rgb(205, 210, 218) | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 1 · initials · line height | 17.4px | 16px | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 1 · name · x | 241 | 193 | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 1 · name · y | 673.9 | 413.9 | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 1 · name · height | 20.3 | 18 | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 1 · name · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 1 · name · weight | 500 | 600 | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 1 · secondary line · x | 241 | 193 | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 1 · secondary line · y | 696.2 | 433.2 | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 1 · secondary line · height | 18.8 | 18.6 | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 1 · secondary line · line height | 18.85px | 18.5714px | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 1 · space above secondary line | 2px | 0px | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 1 · Stage cell · x | 454.9 | 630.4 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 1 · Stage cell · width | 166.1 | 179.2 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 1 · stage chip · x | 468.9 | 644.4 | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 1 · stage chip · y | 681.4 | 419.3 | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 1 · stage chip · line height | 17.4px | 16px | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 2 · row · y | 730 | 466.8 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 2 · row · height | 70.1 | 67.9 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 2 · Person cell · x | 183 | 135 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 2 · Person cell · width | 271.9 | 495.4 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 2 · identity group · x | 197 | 149 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 2 · identity group · y | 744 | 480.8 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 2 · identity group · width | 243.9 | 467.4 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 2 · identity group · height | 41.1 | 38.9 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 2 · initials · x | 197 | 149 | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 2 · initials · y | 748.6 | 484.2 | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 2 · initials · fill | rgb(54, 36, 26) | rgb(33, 38, 45) | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 2 · initials · ink | rgb(255, 198, 143) | rgb(205, 210, 218) | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 2 · initials · line height | 17.4px | 16px | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 2 · name · x | 241 | 193 | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 2 · name · y | 744 | 481.8 | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 2 · name · height | 20.3 | 18 | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 2 · name · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 2 · name · weight | 500 | 600 | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 2 · secondary line · x | 241 | 193 | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 2 · secondary line · y | 766.3 | 501.1 | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 2 · secondary line · height | 18.8 | 18.6 | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 2 · secondary line · line height | 18.85px | 18.5714px | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 2 · space above secondary line | 2px | 0px | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 2 · Stage cell · x | 454.9 | 630.4 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 2 · Stage cell · width | 166.1 | 179.2 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 2 · stage chip · x | 468.9 | 644.4 | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 2 · stage chip · y | 751.6 | 487.2 | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 2 · stage chip · line height | 17.4px | 16px | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 3 · row · y | 800.1 | 534.6 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 3 · row · height | 70.1 | 67.9 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 3 · Person cell · x | 183 | 135 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 3 · Person cell · width | 271.9 | 495.4 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 3 · identity group · x | 197 | 149 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 3 · identity group · y | 814.1 | 548.6 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 3 · identity group · width | 243.9 | 467.4 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 3 · identity group · height | 41.1 | 38.9 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 3 · initials · x | 197 | 149 | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 3 · initials · y | 818.7 | 552 | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 3 · initials · fill | rgb(17, 49, 32) | rgb(33, 38, 45) | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 3 · initials · ink | rgb(178, 247, 205) | rgb(205, 210, 218) | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 3 · initials · line height | 17.4px | 16px | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 3 · name · x | 241 | 193 | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 3 · name · y | 814.1 | 549.6 | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 3 · name · height | 20.3 | 18 | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 3 · name · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 3 · name · weight | 500 | 600 | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 3 · secondary line · x | 241 | 193 | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 3 · secondary line · y | 836.4 | 568.9 | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 3 · secondary line · height | 18.8 | 18.6 | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 3 · secondary line · line height | 18.85px | 18.5714px | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 3 · space above secondary line | 2px | 0px | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 3 · Stage cell · x | 454.9 | 630.4 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 3 · Stage cell · width | 166.1 | 179.2 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 3 · stage chip · x | 468.9 | 644.4 | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 3 · stage chip · y | 821.7 | 555 | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 3 · stage chip · line height | 17.4px | 16px | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 4 · row · y | 870.3 | 602.5 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 4 · row · height | 70.1 | 67.9 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 4 · Person cell · x | 183 | 135 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 4 · Person cell · width | 271.9 | 495.4 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 4 · identity group · x | 197 | 149 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 4 · identity group · y | 884.3 | 616.5 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 4 · identity group · width | 243.9 | 467.4 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 4 · identity group · height | 41.1 | 38.9 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 4 · initials · x | 197 | 149 | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 4 · initials · y | 888.8 | 619.9 | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 4 · initials · fill | rgb(54, 35, 32) | rgb(33, 38, 45) | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 4 · initials · ink | rgb(234, 198, 192) | rgb(205, 210, 218) | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 4 · initials · line height | 17.4px | 16px | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 4 · name · x | 241 | 193 | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 4 · name · y | 884.3 | 617.5 | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 4 · name · height | 20.3 | 18 | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 4 · name · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 4 · name · weight | 500 | 600 | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 4 · Stage cell · x | 454.9 | 630.4 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 4 · Stage cell · width | 166.1 | 179.2 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 4 · stage chip · x | 468.9 | 644.4 | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 4 · stage chip · y | 891.8 | 622.9 | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body 4 · stage chip · line height | 17.4px | 16px | shots/more-people-dark-pair.png | drift | T-1037 |
| more-people | Body rows entering viewport | 4 | 8 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Commitment body cell · x | No column | 809.6 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Commitment body cell · width | No column | 162.9 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Commitment body cell · ink | No column | rgb(138, 145, 158) | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Adult or child body cell · x | No column | 972.5 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Adult or child body cell · width | No column | 151.2 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Adult or child body cell · ink | No column | rgb(138, 145, 158) | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Source body cell · x | No column | 1123.7 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Source body cell · width | No column | 92.7 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Source body cell · ink | No column | rgb(238, 240, 244) | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Added body cell · x | No column | 1216.4 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Added body cell · width | No column | 153.6 | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Added body cell · ink | No column | rgb(238, 240, 244) | shots/more-people-dark-pair.png | drift | T-1040 |
| more-people | Body 1 · row · y | 659.9 | 398.9 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Body 1 · row · height | 70.1 | 67.9 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Body 1 · Person cell · x | 183 | 135 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Body 1 · Person cell · width | 271.9 | 495.4 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Body 1 · identity group · x | 197 | 149 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Body 1 · identity group · y | 673.9 | 412.9 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Body 1 · identity group · width | 243.9 | 467.4 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Body 1 · identity group · height | 41.1 | 38.9 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Body 1 · initials · x | 197 | 149 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 1 · initials · y | 678.4 | 416.3 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 1 · initials · fill | rgb(230, 239, 249) | rgb(237, 240, 244) | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 1 · initials · ink | rgb(42, 98, 150) | rgb(52, 56, 67) | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 1 · initials · line height | 17.4px | 16px | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 1 · name · x | 241 | 193 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 1 · name · y | 673.9 | 413.9 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 1 · name · height | 20.3 | 18 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 1 · name · weight | 500 | 600 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 1 · secondary line · x | 241 | 193 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 1 · secondary line · y | 696.2 | 433.2 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 1 · secondary line · height | 18.8 | 18.6 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 1 · secondary line · line height | 18.85px | 18.5714px | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 1 · space above secondary line | 2px | 0px | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Body 1 · Stage cell · x | 454.9 | 630.4 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Body 1 · Stage cell · width | 166.1 | 179.2 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Body 1 · stage chip · x | 468.9 | 644.4 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 1 · stage chip · y | 681.4 | 419.3 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 1 · stage chip · line height | 17.4px | 16px | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 2 · row · y | 730 | 466.8 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Body 2 · row · height | 70.1 | 67.9 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Body 2 · Person cell · x | 183 | 135 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Body 2 · Person cell · width | 271.9 | 495.4 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Body 2 · identity group · x | 197 | 149 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Body 2 · identity group · y | 744 | 480.8 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Body 2 · identity group · width | 243.9 | 467.4 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Body 2 · identity group · height | 41.1 | 38.9 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Body 2 · initials · x | 197 | 149 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 2 · initials · y | 748.6 | 484.2 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 2 · initials · fill | rgb(255, 235, 214) | rgb(237, 240, 244) | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 2 · initials · ink | rgb(154, 74, 12) | rgb(52, 56, 67) | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 2 · initials · line height | 17.4px | 16px | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 2 · name · x | 241 | 193 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 2 · name · y | 744 | 481.8 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 2 · name · height | 20.3 | 18 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 2 · name · weight | 500 | 600 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 2 · secondary line · x | 241 | 193 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 2 · secondary line · y | 766.3 | 501.1 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 2 · secondary line · height | 18.8 | 18.6 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 2 · secondary line · line height | 18.85px | 18.5714px | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 2 · space above secondary line | 2px | 0px | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Body 2 · Stage cell · x | 454.9 | 630.4 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Body 2 · Stage cell · width | 166.1 | 179.2 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Body 2 · stage chip · x | 468.9 | 644.4 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 2 · stage chip · y | 751.6 | 487.2 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 2 · stage chip · line height | 17.4px | 16px | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 3 · row · y | 800.1 | 534.6 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Body 3 · row · height | 70.1 | 67.9 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Body 3 · Person cell · x | 183 | 135 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Body 3 · Person cell · width | 271.9 | 495.4 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Body 3 · identity group · x | 197 | 149 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Body 3 · identity group · y | 814.1 | 548.6 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Body 3 · identity group · width | 243.9 | 467.4 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Body 3 · identity group · height | 41.1 | 38.9 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Body 3 · initials · x | 197 | 149 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 3 · initials · y | 818.7 | 552 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 3 · initials · fill | rgb(202, 251, 220) | rgb(237, 240, 244) | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 3 · initials · ink | rgb(11, 92, 56) | rgb(52, 56, 67) | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 3 · initials · line height | 17.4px | 16px | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 3 · name · x | 241 | 193 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 3 · name · y | 814.1 | 549.6 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 3 · name · height | 20.3 | 18 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 3 · name · weight | 500 | 600 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 3 · secondary line · x | 241 | 193 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 3 · secondary line · y | 836.4 | 568.9 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 3 · secondary line · height | 18.8 | 18.6 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 3 · secondary line · line height | 18.85px | 18.5714px | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 3 · space above secondary line | 2px | 0px | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Body 3 · Stage cell · x | 454.9 | 630.4 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Body 3 · Stage cell · width | 166.1 | 179.2 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Body 3 · stage chip · x | 468.9 | 644.4 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 3 · stage chip · y | 821.7 | 555 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 3 · stage chip · line height | 17.4px | 16px | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 4 · row · y | 870.3 | 602.5 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Body 4 · row · height | 70.1 | 67.9 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Body 4 · Person cell · x | 183 | 135 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Body 4 · Person cell · width | 271.9 | 495.4 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Body 4 · identity group · x | 197 | 149 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Body 4 · identity group · y | 884.3 | 616.5 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Body 4 · identity group · width | 243.9 | 467.4 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Body 4 · identity group · height | 41.1 | 38.9 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Body 4 · initials · x | 197 | 149 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 4 · initials · y | 888.8 | 619.9 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 4 · initials · fill | rgb(249, 228, 225) | rgb(237, 240, 244) | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 4 · initials · ink | rgb(130, 93, 87) | rgb(52, 56, 67) | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 4 · initials · line height | 17.4px | 16px | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 4 · name · x | 241 | 193 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 4 · name · y | 884.3 | 617.5 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 4 · name · height | 20.3 | 18 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 4 · name · weight | 500 | 600 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 4 · Stage cell · x | 454.9 | 630.4 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Body 4 · Stage cell · width | 166.1 | 179.2 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Body 4 · stage chip · x | 468.9 | 644.4 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 4 · stage chip · y | 891.8 | 622.9 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body 4 · stage chip · line height | 17.4px | 16px | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Body rows entering viewport | 4 | 8 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Commitment body cell · x | No column | 809.6 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Commitment body cell · width | No column | 162.9 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Commitment body cell · ink | No column | rgb(102, 108, 120) | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Adult or child body cell · x | No column | 972.5 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Adult or child body cell · width | No column | 151.2 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Adult or child body cell · ink | No column | rgb(102, 108, 120) | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Source body cell · x | No column | 1123.7 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Source body cell · width | No column | 92.7 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Source body cell · ink | No column | rgb(24, 29, 25) | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Added body cell · x | No column | 1216.4 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Added body cell · width | No column | 153.6 | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Added body cell · ink | No column | rgb(24, 29, 25) | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Messages position | Communication · third rail slot | Fourth Main link | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Rail order | Intelligence before Launch | Launch before Intelligence | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Summary card | Four statistics across 848.7px | Absent above filters | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | All people | Large total at top left | Only pager shows total | shots/more-people-light-pair.png | wiring-only | T-1040 · `peopleReader.listPeople` total |
| more-people | Monthly additions | Green change chip | Missing | shots/more-people-light-pair.png | wiring-only | T-1040 · `plantPerson` `createdAt` in `listPeople` pages |
| more-people | Core group | Green headline count | Only in pipeline or filtered list | shots/more-people-light-pair.png | wiring-only | T-1040 · `listPeople` stages=core_group total |
| more-people | Core group benchmark | Change of 9 beside a target of 50 | No corresponding stage benchmark | shots/more-people-light-pair.png | not built yet | Deferred · No target for the core_group stage population |
| more-people | Following up | Stage total | Only in board | shots/more-people-light-pair.png | wiring-only | T-1040 · `getPipelineData` groups[].total |
| more-people | Overdue count | Red submetric | Only individual warnings | shots/more-people-light-pair.png | wiring-only | T-1040 · `pipelineCard.activeParentDuties` warning |
| more-people | No contact | 14-day count | No total | shots/more-people-light-pair.png | wiring-only | T-1040 · `plantFacts.contact` people[].`lastContactedAt` and `recentDays` |
| more-people | Stage strip | Seven proportional colored runs | Absent | shots/more-people-light-pair.png | wiring-only | T-1040 · `listPeopleRequest.stages` and `peoplePage.total` for each stage |
| more-people | Stage legend | Colored dots and totals | Absent | shots/more-people-light-pair.png | wiring-only | T-1040 · `listPeople` filtered totals |
| more-people | Ready to talk | Green recommendation with avatars and Plan interviews | No equivalent | shots/more-people-light-pair.png | not built yet | Deferred · No matching three-visit interview recommendation or batch planner in People |
| more-people | Directory surface | Second row under summary | First card below title | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Tag filter | Tag shown in filter strip | No chooser to apply one at rest | shots/more-people-light-pair.png | wiring-only | T-1040 · `personFields.listTags` and `listPeopleRequest.tags` |
| more-people | Additional filters | Single plus Filter | Individual controls | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Stage Any filter · y | 555 | 247.3 | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Stage filter icon · y | 567 | 259.3 | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Stage filter value · y | 564.9 | 257.2 | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Source Any filter · x | 758.9 | 601.4 | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Source Any filter · y | 555 | 247.3 | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Source filter value · x | 827.1 | 669.6 | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Source filter value · y | 564.9 | 257.2 | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Filter row · y | 553 | 245.3 | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Filter row · height | 44 | 98 | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Directory search icon · y | 566 | 258.3 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | View switch container · x | 1128.5 | 135 | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | View switch container · y | 554 | 301.3 | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | View switch container · width | 185.5 | 276.6 | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | List glyph | Three outlined rows | Bulleted list | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Pipeline glyph | Four-square grid | Kanban board | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Cards glyph | No Cards option | Four-square grid | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | More filters icon | 16 × 16 plus at [890, 567] | Absent | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Adult or child · Any placement | No dedicated chip | 149.2 × 40 at (720.5, 247.3) | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Commitment · Any placement | No dedicated chip | 148.7 × 40 at (881.7, 247.3) | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Retired · Hidden placement | No dedicated chip | 129.7 × 40 at (1042.3, 247.3) | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Stage Any filter · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/more-people-dark-pair.png | drift | T-1038 |
| more-people | Stage filter icon · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/more-people-dark-pair.png | drift | T-1038 |
| more-people | Source Any filter · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/more-people-dark-pair.png | drift | T-1038 |
| more-people | Age filter | No dedicated button | Adult or child visible | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Commitment filter | No dedicated button | Visible to manager | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | View switch | Two choices | Cards between List and Pipeline | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Download | Icon on toolbar right | Export CSV in header for managers | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Selection | Checkbox column | No row selectors | shots/more-people-light-pair.png | not built yet | Deferred · No People bulk selection workflow |
| more-people | Secondary line options | Email for Maria, inviter for James, household for Ana | Contact detail or fallback | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Last contact column | Date or absent-contact status | Missing | shots/more-people-light-pair.png | wiring-only | T-1040 · `plantFacts.contact.people`[].`lastContactedAt` |
| more-people | Vision meetings column | Count plus green dots | Missing | shots/more-people-light-pair.png | wiring-only | T-1040 · meeting attendance records by person and meeting type |
| more-people | Ministry column | Team names | Missing | shots/more-people-light-pair.png | wiring-only | T-1040 · teams `personTeamCounts` and `teamNames` |
| more-people | Tags column | Colored chips | Missing | shots/more-people-light-pair.png | wiring-only | T-1040 · `personTagsResult.tags` |
| more-people | Row affordance | Right chevron | Name link only | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Source column | No dedicated column | Visible | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Added column | No dedicated column | Visible | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Retired filter | Behind extra filters | Dedicated button | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Adult or child column | Absent | Between Commitment and Source | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Pagination | Footer below six rows | Sticky range and pages over list bottom | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Additional column | No commitment column | Commitment between Stage and age | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Main · x | 344.8 | 308.9 | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Main · width | 490.3 | 586.8 | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Main · gap | 2px | normal | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Rail container · y | 325 | 344.5 | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Rail container · height | 222 | 170 | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Overview control · x | 352.8 | 316.9 | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Overview control · line height | 21.75px | 18px | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | People control · x | 445.1 | 409.3 | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | People control · line height | 21.75px | 18px | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Meetings control · x | 520.1 | 484.3 | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Meetings control · line height | 21.75px | 18px | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Tasks control · x | 611.5 | 672.1 | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Tasks control · line height | 21.75px | 18px | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Ministries control · x | 677.1 | 737.8 | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Ministries control · line height | 21.75px | 18px | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Wiki control · x | 771.8 | 832.5 | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Wiki control · line height | 21.75px | 18px | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Launch control · y | 387 | 354.5 | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Plant Intelligence control · y | 335 | 406.5 | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Documents control · y | 491 | 458.5 | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Notifications control · x | 1026.7 | 1051.5 | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Notifications control · padding | 1px 6px | 0px | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Ask Evry control · x | 1076.7 | 1101.5 | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Guide control · padding | 1px 6px | 0px | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Send feedback control · padding | 1px 6px | 0px | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Page title · weight | 500 | 400 | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Search surface · y | 553 | 245.3 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Search input · y | 563.9 | 245.3 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Search input · height | 22.3 | 44 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Search input · padding | 1px 2px | 0px | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | List · x | 1132.5 | 139 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | List · y | 558 | 305.3 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Pipeline · x | 1208.1 | 305.7 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Pipeline · y | 558 | 305.3 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Person · x | 183 | 135 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Person · y | 621 | 367.3 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Person · width | 271.9 | 495.4 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Person · height | 38.8 | 31.6 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Person · line height | 18.85px | 18.5714px | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Stage · x | 454.9 | 630.4 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Stage · y | 621 | 367.3 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Stage · width | 166.1 | 179.2 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Stage · height | 38.8 | 31.6 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Stage · line height | 18.85px | 18.5714px | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Directory card · y | 526 | 218.3 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Directory card · gap | normal | 24px | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/more-people-dark-pair.png | drift | T-1038 |
| more-people | Launch control icon · y | 398 | 365.5 | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Plant Intelligence control icon · y | 346 | 417.5 | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Documents control icon · y | 502 | 469.5 | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Light mode control · padding | 1px 6px | 0px | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Dark mode control · padding | 1px 6px | 0px | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Notifications control icon · x | 1036.7 | 1061.5 | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Search control · x | 976.7 | 1001.5 | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Search control · padding | 1px 6px | 0px | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Search control icon · x | 986.7 | 1011.5 | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Account · x | 1206.2 | 1231 | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Account · width | 194.8 | 170 | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Account avatar · x | 1216.2 | 1241 | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Page title · width | 332.9 | 819.8 | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | List icon · x | 1146.5 | 153 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | List icon · y | 567 | 314.3 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Pipeline icon · x | 1222.1 | 319.7 | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Pipeline icon · y | 567 | 314.3 | shots/more-people-light-pair.png | drift | T-1037 |
| door-board | Roster | Expected and Here segments | Single list with attendance state | shots/door-board-light-pair.png | drift | T-1040 |
| door-board | Guest marks | Initials and check badges | Leading circles | shots/door-board-light-pair.png | drift | T-1040 |
| door-board | Action bar | Single walk-in action | Walk-in and Finish | shots/door-board-light-pair.png | drift | T-1040 |
| call-board | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/call-board-light-pair.png | not built yet | Deferred · No page search target for this view |
| call-board | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/call-board-light-pair.png | not built yet | Deferred · No page search target for this view |
| call-board | Top action cluster · x | 968.7 | 1018.7 | shots/call-board-light-pair.png | not built yet | Deferred · No page search target for this view |
| call-board | Top action cluster · width | 227.5 | 177.5 | shots/call-board-light-pair.png | not built yet | Deferred · No page search target for this view |
| call-board | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/call-board-dark-pair.png | not built yet | Deferred · No page search target for this view |
| call-board | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/call-board-dark-pair.png | not built yet | Deferred · No page search target for this view |
| call-board | Top action cluster · x | 968.7 | 1018.7 | shots/call-board-dark-pair.png | not built yet | Deferred · No page search target for this view |
| call-board | Top action cluster · width | 227.5 | 177.5 | shots/call-board-dark-pair.png | not built yet | Deferred · No page search target for this view |
| call-board | Header | Countdown on phone | Breadcrumb and assignment | shots/call-board-light-pair.png | drift | T-1040 |
| call-board | Outcomes | Stacked phone choices | Wide radio list | shots/call-board-light-pair.png | drift | T-1040 |
| page-two | Body 1 · row · y | 659.9 | 398.9 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 1 · row · height | 70.1 | 67.9 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 1 · Person cell · x | 183 | 135 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 1 · Person cell · width | 271.9 | 532.4 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 1 · identity group · x | 197 | 149 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 1 · identity group · y | 673.9 | 412.9 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 1 · identity group · width | 243.9 | 504.4 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 1 · identity group · height | 41.1 | 38.9 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 1 · initials · x | 197 | 149 | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 1 · initials · y | 678.4 | 416.3 | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 1 · initials · fill | rgb(27, 41, 55) | rgb(33, 38, 45) | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 1 · initials · ink | rgb(179, 207, 237) | rgb(205, 210, 218) | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 1 · initials · line height | 17.4px | 16px | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 1 · name · x | 241 | 193 | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 1 · name · y | 673.9 | 413.9 | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 1 · name · height | 20.3 | 18 | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 1 · name · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 1 · name · weight | 500 | 600 | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 1 · secondary line · x | 241 | 193 | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 1 · secondary line · y | 696.2 | 433.2 | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 1 · secondary line · height | 18.8 | 18.6 | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 1 · secondary line · line height | 18.85px | 18.5714px | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 1 · space above secondary line | 2px | 0px | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 1 · Stage cell · x | 454.9 | 667.4 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 1 · Stage cell · width | 166.1 | 151.4 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 1 · stage chip · x | 468.9 | 681.4 | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 1 · stage chip · y | 681.4 | 419.3 | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 1 · stage chip · line height | 17.4px | 16px | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 2 · row · y | 730 | 466.8 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 2 · row · height | 70.1 | 67.9 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 2 · Person cell · x | 183 | 135 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 2 · Person cell · width | 271.9 | 532.4 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 2 · identity group · x | 197 | 149 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 2 · identity group · y | 744 | 480.8 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 2 · identity group · width | 243.9 | 504.4 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 2 · identity group · height | 41.1 | 38.9 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 2 · initials · x | 197 | 149 | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 2 · initials · y | 748.6 | 484.2 | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 2 · initials · fill | rgb(54, 36, 26) | rgb(33, 38, 45) | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 2 · initials · ink | rgb(255, 198, 143) | rgb(205, 210, 218) | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 2 · initials · line height | 17.4px | 16px | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 2 · name · x | 241 | 193 | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 2 · name · y | 744 | 481.8 | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 2 · name · height | 20.3 | 18 | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 2 · name · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 2 · name · weight | 500 | 600 | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 2 · secondary line · x | 241 | 193 | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 2 · secondary line · y | 766.3 | 501.1 | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 2 · secondary line · height | 18.8 | 18.6 | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 2 · secondary line · line height | 18.85px | 18.5714px | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 2 · space above secondary line | 2px | 0px | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 2 · Stage cell · x | 454.9 | 667.4 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 2 · Stage cell · width | 166.1 | 151.4 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 2 · stage chip · x | 468.9 | 681.4 | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 2 · stage chip · y | 751.6 | 487.2 | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 2 · stage chip · line height | 17.4px | 16px | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 3 · row · y | 800.1 | 534.6 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 3 · row · height | 70.1 | 67.9 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 3 · Person cell · x | 183 | 135 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 3 · Person cell · width | 271.9 | 532.4 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 3 · identity group · x | 197 | 149 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 3 · identity group · y | 814.1 | 548.6 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 3 · identity group · width | 243.9 | 504.4 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 3 · identity group · height | 41.1 | 38.9 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 3 · initials · x | 197 | 149 | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 3 · initials · y | 818.7 | 552 | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 3 · initials · fill | rgb(17, 49, 32) | rgb(33, 38, 45) | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 3 · initials · ink | rgb(178, 247, 205) | rgb(205, 210, 218) | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 3 · initials · line height | 17.4px | 16px | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 3 · name · x | 241 | 193 | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 3 · name · y | 814.1 | 549.6 | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 3 · name · height | 20.3 | 18 | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 3 · name · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 3 · name · weight | 500 | 600 | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 3 · secondary line · x | 241 | 193 | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 3 · secondary line · y | 836.4 | 568.9 | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 3 · secondary line · height | 18.8 | 18.6 | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 3 · secondary line · line height | 18.85px | 18.5714px | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 3 · space above secondary line | 2px | 0px | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 3 · Stage cell · x | 454.9 | 667.4 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 3 · Stage cell · width | 166.1 | 151.4 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 3 · stage chip · x | 468.9 | 681.4 | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 3 · stage chip · y | 821.7 | 555 | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 3 · stage chip · line height | 17.4px | 16px | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 4 · row · y | 870.3 | 602.5 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 4 · row · height | 70.1 | 67.9 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 4 · Person cell · x | 183 | 135 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 4 · Person cell · width | 271.9 | 532.4 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 4 · identity group · x | 197 | 149 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 4 · identity group · y | 884.3 | 616.5 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 4 · identity group · width | 243.9 | 504.4 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 4 · identity group · height | 41.1 | 38.9 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 4 · initials · x | 197 | 149 | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 4 · initials · y | 888.8 | 619.9 | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 4 · initials · fill | rgb(54, 35, 32) | rgb(33, 38, 45) | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 4 · initials · ink | rgb(234, 198, 192) | rgb(205, 210, 218) | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 4 · initials · line height | 17.4px | 16px | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 4 · name · x | 241 | 193 | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 4 · name · y | 884.3 | 617.5 | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 4 · name · height | 20.3 | 18 | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 4 · name · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 4 · name · weight | 500 | 600 | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 4 · Stage cell · x | 454.9 | 667.4 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 4 · Stage cell · width | 166.1 | 151.4 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 4 · stage chip · x | 468.9 | 681.4 | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 4 · stage chip · y | 891.8 | 622.9 | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body 4 · stage chip · line height | 17.4px | 16px | shots/page-two-dark-pair.png | drift | T-1037 |
| page-two | Body rows entering viewport | 4 | 8 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Commitment body cell · x | No column | 818.8 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Commitment body cell · width | No column | 151.8 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Commitment body cell · ink | No column | rgb(138, 145, 158) | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Adult or child body cell · x | No column | 970.6 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Adult or child body cell · width | No column | 151.8 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Adult or child body cell · ink | No column | rgb(138, 145, 158) | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Source body cell · x | No column | 1122.3 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Source body cell · width | No column | 93 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Source body cell · ink | No column | rgb(238, 240, 244) | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Added body cell · x | No column | 1215.4 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Added body cell · width | No column | 154.6 | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Added body cell · ink | No column | rgb(238, 240, 244) | shots/page-two-dark-pair.png | drift | T-1040 |
| page-two | Body 1 · row · y | 659.9 | 398.9 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Body 1 · row · height | 70.1 | 67.9 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Body 1 · Person cell · x | 183 | 135 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Body 1 · Person cell · width | 271.9 | 532.4 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Body 1 · identity group · x | 197 | 149 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Body 1 · identity group · y | 673.9 | 412.9 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Body 1 · identity group · width | 243.9 | 504.4 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Body 1 · identity group · height | 41.1 | 38.9 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Body 1 · initials · x | 197 | 149 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 1 · initials · y | 678.4 | 416.3 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 1 · initials · fill | rgb(230, 239, 249) | rgb(237, 240, 244) | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 1 · initials · ink | rgb(42, 98, 150) | rgb(52, 56, 67) | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 1 · initials · line height | 17.4px | 16px | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 1 · name · x | 241 | 193 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 1 · name · y | 673.9 | 413.9 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 1 · name · height | 20.3 | 18 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 1 · name · weight | 500 | 600 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 1 · secondary line · x | 241 | 193 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 1 · secondary line · y | 696.2 | 433.2 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 1 · secondary line · height | 18.8 | 18.6 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 1 · secondary line · line height | 18.85px | 18.5714px | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 1 · space above secondary line | 2px | 0px | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Body 1 · Stage cell · x | 454.9 | 667.4 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Body 1 · Stage cell · width | 166.1 | 151.4 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Body 1 · stage chip · x | 468.9 | 681.4 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 1 · stage chip · y | 681.4 | 419.3 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 1 · stage chip · line height | 17.4px | 16px | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 2 · row · y | 730 | 466.8 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Body 2 · row · height | 70.1 | 67.9 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Body 2 · Person cell · x | 183 | 135 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Body 2 · Person cell · width | 271.9 | 532.4 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Body 2 · identity group · x | 197 | 149 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Body 2 · identity group · y | 744 | 480.8 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Body 2 · identity group · width | 243.9 | 504.4 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Body 2 · identity group · height | 41.1 | 38.9 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Body 2 · initials · x | 197 | 149 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 2 · initials · y | 748.6 | 484.2 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 2 · initials · fill | rgb(255, 235, 214) | rgb(237, 240, 244) | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 2 · initials · ink | rgb(154, 74, 12) | rgb(52, 56, 67) | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 2 · initials · line height | 17.4px | 16px | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 2 · name · x | 241 | 193 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 2 · name · y | 744 | 481.8 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 2 · name · height | 20.3 | 18 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 2 · name · weight | 500 | 600 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 2 · secondary line · x | 241 | 193 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 2 · secondary line · y | 766.3 | 501.1 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 2 · secondary line · height | 18.8 | 18.6 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 2 · secondary line · line height | 18.85px | 18.5714px | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 2 · space above secondary line | 2px | 0px | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Body 2 · Stage cell · x | 454.9 | 667.4 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Body 2 · Stage cell · width | 166.1 | 151.4 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Body 2 · stage chip · x | 468.9 | 681.4 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 2 · stage chip · y | 751.6 | 487.2 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 2 · stage chip · line height | 17.4px | 16px | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 3 · row · y | 800.1 | 534.6 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Body 3 · row · height | 70.1 | 67.9 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Body 3 · Person cell · x | 183 | 135 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Body 3 · Person cell · width | 271.9 | 532.4 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Body 3 · identity group · x | 197 | 149 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Body 3 · identity group · y | 814.1 | 548.6 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Body 3 · identity group · width | 243.9 | 504.4 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Body 3 · identity group · height | 41.1 | 38.9 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Body 3 · initials · x | 197 | 149 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 3 · initials · y | 818.7 | 552 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 3 · initials · fill | rgb(202, 251, 220) | rgb(237, 240, 244) | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 3 · initials · ink | rgb(11, 92, 56) | rgb(52, 56, 67) | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 3 · initials · line height | 17.4px | 16px | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 3 · name · x | 241 | 193 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 3 · name · y | 814.1 | 549.6 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 3 · name · height | 20.3 | 18 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 3 · name · weight | 500 | 600 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 3 · secondary line · x | 241 | 193 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 3 · secondary line · y | 836.4 | 568.9 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 3 · secondary line · height | 18.8 | 18.6 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 3 · secondary line · line height | 18.85px | 18.5714px | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 3 · space above secondary line | 2px | 0px | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Body 3 · Stage cell · x | 454.9 | 667.4 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Body 3 · Stage cell · width | 166.1 | 151.4 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Body 3 · stage chip · x | 468.9 | 681.4 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 3 · stage chip · y | 821.7 | 555 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 3 · stage chip · line height | 17.4px | 16px | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 4 · row · y | 870.3 | 602.5 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Body 4 · row · height | 70.1 | 67.9 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Body 4 · Person cell · x | 183 | 135 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Body 4 · Person cell · width | 271.9 | 532.4 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Body 4 · identity group · x | 197 | 149 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Body 4 · identity group · y | 884.3 | 616.5 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Body 4 · identity group · width | 243.9 | 504.4 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Body 4 · identity group · height | 41.1 | 38.9 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Body 4 · initials · x | 197 | 149 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 4 · initials · y | 888.8 | 619.9 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 4 · initials · fill | rgb(249, 228, 225) | rgb(237, 240, 244) | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 4 · initials · ink | rgb(130, 93, 87) | rgb(52, 56, 67) | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 4 · initials · line height | 17.4px | 16px | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 4 · name · x | 241 | 193 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 4 · name · y | 884.3 | 617.5 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 4 · name · height | 20.3 | 18 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 4 · name · weight | 500 | 600 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 4 · Stage cell · x | 454.9 | 667.4 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Body 4 · Stage cell · width | 166.1 | 151.4 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Body 4 · stage chip · x | 468.9 | 681.4 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 4 · stage chip · y | 891.8 | 622.9 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body 4 · stage chip · line height | 17.4px | 16px | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Body rows entering viewport | 4 | 8 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Commitment body cell · x | No column | 818.8 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Commitment body cell · width | No column | 151.8 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Commitment body cell · ink | No column | rgb(102, 108, 120) | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Adult or child body cell · x | No column | 970.6 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Adult or child body cell · width | No column | 151.8 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Adult or child body cell · ink | No column | rgb(102, 108, 120) | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Source body cell · x | No column | 1122.3 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Source body cell · width | No column | 93 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Source body cell · ink | No column | rgb(24, 29, 25) | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Added body cell · x | No column | 1215.4 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Added body cell · width | No column | 154.6 | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Added body cell · ink | No column | rgb(24, 29, 25) | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Messages position | Communication · third rail slot | Fourth Main link | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Rail order | Intelligence before Launch | Launch before Intelligence | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Summary card | Four statistics across 848.7px | Absent above filters | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | All people | Large total at top left | Only pager shows total | shots/page-two-light-pair.png | wiring-only | T-1040 · `peopleReader.listPeople` total |
| page-two | Monthly additions | Green change chip | Missing | shots/page-two-light-pair.png | wiring-only | T-1040 · `plantPerson` `createdAt` in `listPeople` pages |
| page-two | Core group | Green headline count | Only in pipeline or filtered list | shots/page-two-light-pair.png | wiring-only | T-1040 · `listPeople` stages=core_group total |
| page-two | Core group benchmark | Change of 9 beside a target of 50 | No corresponding stage benchmark | shots/page-two-light-pair.png | not built yet | Deferred · No target for the core_group stage population |
| page-two | Following up | Stage total | Only in board | shots/page-two-light-pair.png | wiring-only | T-1040 · `getPipelineData` groups[].total |
| page-two | Overdue count | Red submetric | Only individual warnings | shots/page-two-light-pair.png | wiring-only | T-1040 · `pipelineCard.activeParentDuties` warning |
| page-two | No contact | 14-day count | No total | shots/page-two-light-pair.png | wiring-only | T-1040 · `plantFacts.contact` people[].`lastContactedAt` and `recentDays` |
| page-two | Stage strip | Seven proportional colored runs | Absent | shots/page-two-light-pair.png | wiring-only | T-1040 · `listPeopleRequest.stages` and `peoplePage.total` for each stage |
| page-two | Stage legend | Colored dots and totals | Absent | shots/page-two-light-pair.png | wiring-only | T-1040 · `listPeople` filtered totals |
| page-two | Ready to talk | Green recommendation with avatars and Plan interviews | No equivalent | shots/page-two-light-pair.png | not built yet | Deferred · No matching three-visit interview recommendation or batch planner in People |
| page-two | Directory surface | Second row under summary | First card below title | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Tag filter | Tag shown in filter strip | No chooser to apply one at rest | shots/page-two-light-pair.png | wiring-only | T-1040 · `personFields.listTags` and `listPeopleRequest.tags` |
| page-two | Additional filters | Single plus Filter | Individual controls | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Stage Any filter · y | 555 | 247.3 | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Stage filter icon · y | 567 | 259.3 | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Stage filter value · y | 564.9 | 257.2 | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Source Any filter · x | 758.9 | 601.4 | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Source Any filter · y | 555 | 247.3 | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Source filter value · x | 827.1 | 669.6 | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Source filter value · y | 564.9 | 257.2 | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Filter row · y | 553 | 245.3 | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Filter row · height | 44 | 98 | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Directory search icon · y | 566 | 258.3 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | View switch container · x | 1128.5 | 135 | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | View switch container · y | 554 | 301.3 | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | View switch container · width | 185.5 | 276.6 | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | List glyph | Three outlined rows | Bulleted list | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Pipeline glyph | Four-square grid | Kanban board | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Cards glyph | No Cards option | Four-square grid | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | More filters icon | 16 × 16 plus at [890, 567] | Absent | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Adult or child · Any placement | No dedicated chip | 149.2 × 40 at (720.5, 247.3) | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Commitment · Any placement | No dedicated chip | 148.7 × 40 at (881.7, 247.3) | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Retired · Hidden placement | No dedicated chip | 129.7 × 40 at (1042.3, 247.3) | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Stage Any filter · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/page-two-dark-pair.png | drift | T-1038 |
| page-two | Stage filter icon · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/page-two-dark-pair.png | drift | T-1038 |
| page-two | Source Any filter · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/page-two-dark-pair.png | drift | T-1038 |
| page-two | Age filter | No dedicated button | Adult or child visible | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Commitment filter | No dedicated button | Visible to manager | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | View switch | Two choices | Cards between List and Pipeline | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Download | Icon on toolbar right | Export CSV in header for managers | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Selection | Checkbox column | No row selectors | shots/page-two-light-pair.png | not built yet | Deferred · No People bulk selection workflow |
| page-two | Secondary line options | Email for Maria, inviter for James, household for Ana | Contact detail or fallback | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Last contact column | Date or absent-contact status | Missing | shots/page-two-light-pair.png | wiring-only | T-1040 · `plantFacts.contact.people`[].`lastContactedAt` |
| page-two | Vision meetings column | Count plus green dots | Missing | shots/page-two-light-pair.png | wiring-only | T-1040 · meeting attendance records by person and meeting type |
| page-two | Ministry column | Team names | Missing | shots/page-two-light-pair.png | wiring-only | T-1040 · teams `personTeamCounts` and `teamNames` |
| page-two | Tags column | Colored chips | Missing | shots/page-two-light-pair.png | wiring-only | T-1040 · `personTagsResult.tags` |
| page-two | Row affordance | Right chevron | Name link only | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Source column | No dedicated column | Visible | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Added column | No dedicated column | Visible | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Retired filter | Behind extra filters | Dedicated button | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Adult or child column | Absent | Between Commitment and Source | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Pagination | Footer below six rows | Sticky range and pages over list bottom | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Additional column | No commitment column | Commitment between Stage and age | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Main · x | 344.8 | 308.9 | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Main · width | 490.3 | 586.8 | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Main · gap | 2px | normal | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Rail container · y | 325 | 344.5 | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Rail container · height | 222 | 170 | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Overview control · x | 352.8 | 316.9 | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Overview control · line height | 21.75px | 18px | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | People control · x | 445.1 | 409.3 | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | People control · line height | 21.75px | 18px | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Meetings control · x | 520.1 | 484.3 | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Meetings control · line height | 21.75px | 18px | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Tasks control · x | 611.5 | 672.1 | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Tasks control · line height | 21.75px | 18px | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Ministries control · x | 677.1 | 737.8 | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Ministries control · line height | 21.75px | 18px | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Wiki control · x | 771.8 | 832.5 | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Wiki control · line height | 21.75px | 18px | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Launch control · y | 387 | 354.5 | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Plant Intelligence control · y | 335 | 406.5 | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Documents control · y | 491 | 458.5 | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Notifications control · x | 1026.7 | 1051.5 | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Notifications control · padding | 1px 6px | 0px | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Ask Evry control · x | 1076.7 | 1101.5 | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Guide control · padding | 1px 6px | 0px | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Send feedback control · padding | 1px 6px | 0px | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Page title · weight | 500 | 400 | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Search surface · y | 553 | 245.3 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Search input · y | 563.9 | 245.3 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Search input · height | 22.3 | 44 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Search input · padding | 1px 2px | 0px | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | List · x | 1132.5 | 139 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | List · y | 558 | 305.3 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Pipeline · x | 1208.1 | 305.7 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Pipeline · y | 558 | 305.3 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Person · x | 183 | 135 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Person · y | 621 | 367.3 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Person · width | 271.9 | 532.4 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Person · height | 38.8 | 31.6 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Person · line height | 18.85px | 18.5714px | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Stage · x | 454.9 | 667.4 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Stage · y | 621 | 367.3 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Stage · width | 166.1 | 151.4 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Stage · height | 38.8 | 31.6 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Stage · line height | 18.85px | 18.5714px | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Directory card · y | 526 | 218.3 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Directory card · gap | normal | 24px | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/page-two-dark-pair.png | drift | T-1038 |
| page-two | Launch control icon · y | 398 | 365.5 | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Plant Intelligence control icon · y | 346 | 417.5 | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Documents control icon · y | 502 | 469.5 | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Light mode control · padding | 1px 6px | 0px | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Dark mode control · padding | 1px 6px | 0px | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Notifications control icon · x | 1036.7 | 1061.5 | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Search control · x | 976.7 | 1001.5 | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Search control · padding | 1px 6px | 0px | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Search control icon · x | 986.7 | 1011.5 | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Account · x | 1206.2 | 1231 | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Account · width | 194.8 | 170 | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Account avatar · x | 1216.2 | 1241 | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Page title · width | 332.9 | 819.8 | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | List icon · x | 1146.5 | 153 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | List icon · y | 567 | 314.3 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Pipeline icon · x | 1222.1 | 319.7 | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Pipeline icon · y | 567 | 314.3 | shots/page-two-light-pair.png | drift | T-1037 |
| feed-full | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/feed-full-light-pair.png | not built yet | Deferred · No page search target for this view |
| feed-full | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/feed-full-light-pair.png | not built yet | Deferred · No page search target for this view |
| feed-full | Top action cluster · x | 968.7 | 1018.7 | shots/feed-full-light-pair.png | not built yet | Deferred · No page search target for this view |
| feed-full | Top action cluster · width | 227.5 | 177.5 | shots/feed-full-light-pair.png | not built yet | Deferred · No page search target for this view |
| feed-full | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/feed-full-dark-pair.png | not built yet | Deferred · No page search target for this view |
| feed-full | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/feed-full-dark-pair.png | not built yet | Deferred · No page search target for this view |
| feed-full | Top action cluster · x | 968.7 | 1018.7 | shots/feed-full-dark-pair.png | not built yet | Deferred · No page search target for this view |
| feed-full | Top action cluster · width | 227.5 | 177.5 | shots/feed-full-dark-pair.png | not built yet | Deferred · No page search target for this view |
| feed-full | Bell unread badge · x | 1055.7 | 1050.7 | shots/feed-full-dark-pair.png | drift | T-1038 |
| feed-full | Bell unread badge · y | 37 | 34 | shots/feed-full-dark-pair.png | drift | T-1038 |
| feed-full | Bell unread badge · width | 8 | 18 | shots/feed-full-dark-pair.png | drift | T-1038 |
| feed-full | Bell unread badge · height | 8 | 18 | shots/feed-full-dark-pair.png | drift | T-1038 |
| feed-full | Bell unread badge · content | Unnumbered dot | Count 8 | shots/feed-full-dark-pair.png | drift | T-1038 |
| feed-full | Bell unread badge · font | No numeral | "DM Sans" | shots/feed-full-dark-pair.png | drift | T-1038 |
| feed-full | Bell unread badge · size | No numeral | 11px | shots/feed-full-dark-pair.png | drift | T-1038 |
| feed-full | Bell unread badge · weight | No numeral | 600 | shots/feed-full-dark-pair.png | drift | T-1038 |
| feed-full | Bell unread badge · line height | No numeral | 18px | shots/feed-full-dark-pair.png | drift | T-1038 |
| feed-full | Bell unread badge · ink | No numeral | rgb(24, 29, 25) | shots/feed-full-dark-pair.png | drift | T-1038 |
| feed-full | Bell unread badge · padding | No numeral | 0px 4px | shots/feed-full-dark-pair.png | drift | T-1038 |
| feed-full | Bell unread badge · ring | rgb(255, 255, 255) 0px 0px 0px 2px | rgb(28, 32, 38) 0px 0px 0px 2px | shots/feed-full-dark-pair.png | drift | T-1038 |
| feed-full | Bell unread badge · x | 1055.7 | 1050.7 | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | Bell unread badge · y | 37 | 34 | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | Bell unread badge · width | 8 | 18 | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | Bell unread badge · height | 8 | 18 | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | Bell unread badge · content | Unnumbered dot | Count 8 | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | Bell unread badge · font | No numeral | "DM Sans" | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | Bell unread badge · size | No numeral | 11px | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | Bell unread badge · weight | No numeral | 600 | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | Bell unread badge · line height | No numeral | 18px | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | Bell unread badge · ink | No numeral | rgb(24, 29, 25) | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | Bell unread badge · padding | No numeral | 0px 4px | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | Messages position | Communication · third rail slot | Fourth Main link | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | Rail order | Intelligence before Launch | Launch before Intelligence | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | By area | Right summary panel | Unused right column | shots/feed-full-light-pair.png | wiring-only | T-1040 · `readFirstPage` category and unread filters with `readMore` |
| feed-full | Refresh | Updated just now | No timestamp | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Filter | All and Unread | Category added | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | Filter caption | No category at rest | All categories shown | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | Main · x | 344.8 | 321.5 | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | Main · width | 490.3 | 586.8 | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | Main · gap | 2px | normal | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | Rail container · y | 325 | 344.5 | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | Rail container · height | 222 | 170 | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | Page title · weight | 500 | 400 | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | First content surface · width | 973 | 880 | shots/feed-full-light-pair.png | drift | T-1037 |
| feed-full | First content surface · padding | 20px 18px | 26px 18px | shots/feed-full-light-pair.png | drift | T-1037 |
| feed-full | First content surface · gap | normal | 8px | shots/feed-full-light-pair.png | drift | T-1037 |
| feed-full | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/feed-full-dark-pair.png | drift | T-1038 |
| feed-full | Overview control · x | 352.8 | 329.5 | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | Overview control · line height | 21.75px | 18px | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | People control · x | 445.1 | 421.9 | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | People control · line height | 21.75px | 18px | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | Meetings control · x | 520.1 | 496.8 | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | Meetings control · line height | 21.75px | 18px | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | Tasks control · x | 611.5 | 684.7 | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | Tasks control · line height | 21.75px | 18px | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | Ministries control · x | 677.1 | 750.4 | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | Ministries control · line height | 21.75px | 18px | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | Wiki control · x | 771.8 | 845 | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | Wiki control · line height | 21.75px | 18px | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | Launch control · y | 387 | 354.5 | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | Launch control icon · y | 398 | 365.5 | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | Plant Intelligence control · y | 335 | 406.5 | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | Plant Intelligence control icon · y | 346 | 417.5 | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | Documents control · y | 491 | 458.5 | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | Documents control icon · y | 502 | 469.5 | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | Send feedback control · padding | 1px 6px | 0px | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | Guide control · padding | 1px 6px | 0px | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | Light mode control · padding | 1px 6px | 0px | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | Dark mode control · padding | 1px 6px | 0px | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | Notifications control · padding | 1px 6px | 0px | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | Reminder 1 · y | 332.2 | 333.9 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 1 · width | 935 | 842 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 1 · height | 60 | 58.6 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 1 icon · x | 144.5 | 145 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 1 icon · y | 351.7 | 353.9 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 1 icon · width | 17 | 16 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 1 icon · height | 17 | 16 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 1 icon · ink | rgb(176, 42, 74) | rgb(154, 74, 12) | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 1 icon tile · y | 342.2 | 343.9 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 1 icon tile · fill | rgb(255, 229, 233) | rgb(255, 235, 214) | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 1 icon tile · ink | rgb(176, 42, 74) | rgb(154, 74, 12) | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 1 headline · y | 342.2 | 343.9 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 1 headline · width | 847 | 754 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 1 headline · weight | 400 | 600 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 1 metadata · y | 364.8 | 366.5 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 1 metadata · width | 847 | 754 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 1 metadata · height | 17.4 | 16 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 1 metadata · line height | 17.4px | 16px | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 1 metadata · gap | normal | normal 6px | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 1 dot · x | 1042 | 949 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 1 dot · y | 348.2 | 349.9 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 2 · y | 392.2 | 392.5 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 2 · width | 935 | 842 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 2 · height | 60 | 58.6 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 2 icon · x | 144.5 | 145 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 2 icon · y | 411.7 | 412.5 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 2 icon · width | 17 | 16 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 2 icon · height | 17 | 16 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 2 icon · ink | rgb(11, 92, 56) | rgb(154, 74, 12) | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 2 icon tile · y | 402.2 | 402.5 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 2 icon tile · fill | rgb(202, 251, 220) | rgb(255, 235, 214) | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 2 icon tile · ink | rgb(11, 92, 56) | rgb(154, 74, 12) | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 2 headline · y | 402.2 | 402.5 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 2 headline · width | 847 | 754 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 2 headline · weight | 400 | 600 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 2 metadata · y | 424.8 | 425.1 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 2 metadata · width | 847 | 754 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 2 metadata · height | 17.4 | 16 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 2 metadata · line height | 17.4px | 16px | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 2 metadata · gap | normal | normal 6px | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 2 dot · x | 1042 | 949 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 2 dot · y | 408.2 | 408.5 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 3 · y | 452.2 | 493.7 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 3 · width | 935 | 842 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 3 · height | 60 | 58.6 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 3 icon · x | 144.5 | 145 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 3 icon · y | 471.7 | 513.7 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 3 icon · width | 17 | 16 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 3 icon · height | 17 | 16 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 3 icon tile · y | 462.2 | 503.7 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 3 headline · y | 462.2 | 503.7 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 3 headline · width | 847 | 754 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 3 headline · weight | 400 | 600 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 3 metadata · y | 484.8 | 526.3 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 3 metadata · width | 847 | 754 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 3 metadata · height | 17.4 | 16 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 3 metadata · line height | 17.4px | 16px | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 3 metadata · gap | normal | normal 6px | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 4 · y | 557 | 552.3 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 4 · width | 935 | 842 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 4 · height | 60 | 58.6 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 4 icon · x | 144.5 | 145 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 4 icon · y | 576.5 | 572.3 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 4 icon · width | 17 | 16 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 4 icon · height | 17 | 16 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 4 icon · ink | rgb(42, 98, 150) | rgb(154, 74, 12) | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 4 icon tile · y | 567 | 562.3 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 4 icon tile · fill | rgb(230, 239, 249) | rgb(255, 235, 214) | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 4 icon tile · ink | rgb(42, 98, 150) | rgb(154, 74, 12) | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 4 headline · y | 567 | 562.3 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 4 headline · width | 847 | 754 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 4 headline · weight | 400 | 600 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 4 metadata · y | 589.6 | 584.8 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 4 metadata · width | 847 | 754 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 4 metadata · height | 17.4 | 16 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 4 metadata · line height | 17.4px | 16px | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 4 metadata · gap | normal | normal 6px | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 4 dot · x | 1042 | 949 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 4 dot · y | 573 | 568.3 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 5 · y | 617 | 653.4 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 5 · width | 935 | 842 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 5 · height | 60 | 58.6 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 5 icon · x | 144.5 | 145 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 5 icon · y | 636.5 | 673.4 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 5 icon · width | 17 | 16 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 5 icon · height | 17 | 16 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 5 icon · ink | rgb(130, 93, 87) | rgb(154, 74, 12) | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 5 icon tile · y | 627 | 663.4 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 5 icon tile · fill | rgb(249, 228, 225) | rgb(255, 235, 214) | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 5 icon tile · ink | rgb(130, 93, 87) | rgb(154, 74, 12) | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 5 headline · y | 627 | 663.4 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 5 headline · width | 847 | 754 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 5 headline · weight | 400 | 600 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 5 metadata · y | 649.6 | 686 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 5 metadata · width | 847 | 754 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 5 metadata · height | 17.4 | 16 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 5 metadata · line height | 17.4px | 16px | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 5 metadata · gap | normal | normal 6px | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 6 · y | 721.8 | 712 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 6 · width | 935 | 842 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 6 · height | 60 | 58.6 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 6 icon · x | 144.5 | 145 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 6 icon · y | 741.3 | 732 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 6 icon · width | 17 | 16 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 6 icon · height | 17 | 16 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 6 icon · ink | rgb(52, 56, 67) | rgb(154, 74, 12) | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 6 icon tile · y | 731.8 | 722 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 6 icon tile · fill | rgb(237, 240, 244) | rgb(255, 235, 214) | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 6 icon tile · ink | rgb(52, 56, 67) | rgb(154, 74, 12) | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 6 headline · y | 731.8 | 722 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 6 headline · width | 847 | 754 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 6 headline · weight | 400 | 600 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 6 metadata · y | 754.4 | 744.6 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 6 metadata · width | 847 | 754 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 6 metadata · height | 17.4 | 16 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 6 metadata · line height | 17.4px | 16px | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 6 metadata · gap | normal | normal 6px | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 7 · y | 781.8 | 770.6 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 7 · width | 935 | 842 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 7 · height | 60 | 58.6 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 7 icon · x | 144.5 | 145 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 7 icon · y | 801.3 | 790.6 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 7 icon · width | 17 | 16 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 7 icon · height | 17 | 16 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 7 icon · ink | rgb(11, 92, 56) | rgb(154, 74, 12) | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 7 icon tile · y | 791.8 | 780.6 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 7 icon tile · fill | rgb(202, 251, 220) | rgb(255, 235, 214) | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 7 icon tile · ink | rgb(11, 92, 56) | rgb(154, 74, 12) | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 7 headline · y | 791.8 | 780.6 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 7 headline · width | 847 | 754 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 7 headline · weight | 400 | 600 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 7 metadata · y | 814.4 | 803.2 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 7 metadata · width | 847 | 754 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 7 metadata · height | 17.4 | 16 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 7 metadata · line height | 17.4px | 16px | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 7 metadata · gap | normal | normal 6px | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Feed surface · width | 973 | 880 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Feed surface · height | 690.4 | 696.4 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Feed surface · padding | 20px 18px | 26px 18px | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Feed surface · gap | normal | 8px | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Page title · width | 448.7 | 960.3 | shots/feed-full-light-pair.png | drift | T-1038 |
| feed-full | All · y | 243.3 | 250.3 | shots/feed-full-light-pair.png | drift | T-1037 |
| feed-full | Unread · y | 243.3 | 250.3 | shots/feed-full-light-pair.png | drift | T-1037 |
| feed-full | Unread · width | 89.8 | 101.2 | shots/feed-full-light-pair.png | drift | T-1037 |
| feed-full | Today · y | 287.3 | 307.3 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Today · width | 935 | 842 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Today · height | 44.8 | 26.6 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Today · line height | 18.85px | 18.5714px | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Today · padding | 18px 4px 8px | 0px 4px 8px | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Yesterday · y | 512.1 | 467.1 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Yesterday · width | 935 | 842 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Yesterday · height | 44.8 | 26.6 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Yesterday · line height | 18.85px | 18.5714px | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Yesterday · padding | 18px 4px 8px | 0px 4px 8px | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Earlier · y | 677 | 626.8 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Earlier · width | 935 | 842 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Earlier · height | 44.8 | 26.6 | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Earlier · line height | 18.85px | 18.5714px | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Earlier · padding | 18px 4px 8px | 0px 4px 8px | shots/feed-full-light-pair.png | drift | T-1040 |
| feed-full | Reminder 1 icon · ink | rgb(255, 169, 182) | rgb(255, 198, 143) | shots/feed-full-dark-pair.png | drift | T-1040 |
| feed-full | Reminder 1 icon tile · fill | rgb(58, 29, 36) | rgb(54, 36, 26) | shots/feed-full-dark-pair.png | drift | T-1040 |
| feed-full | Reminder 1 icon tile · ink | rgb(255, 169, 182) | rgb(255, 198, 143) | shots/feed-full-dark-pair.png | drift | T-1040 |
| feed-full | Reminder 1 headline · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/feed-full-dark-pair.png | drift | T-1040 |
| feed-full | Reminder 2 icon · ink | rgb(178, 247, 205) | rgb(255, 198, 143) | shots/feed-full-dark-pair.png | drift | T-1040 |
| feed-full | Reminder 2 icon tile · fill | rgb(17, 49, 32) | rgb(54, 36, 26) | shots/feed-full-dark-pair.png | drift | T-1040 |
| feed-full | Reminder 2 icon tile · ink | rgb(178, 247, 205) | rgb(255, 198, 143) | shots/feed-full-dark-pair.png | drift | T-1040 |
| feed-full | Reminder 2 headline · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/feed-full-dark-pair.png | drift | T-1040 |
| feed-full | Reminder 3 headline · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/feed-full-dark-pair.png | drift | T-1040 |
| feed-full | Reminder 4 icon · ink | rgb(179, 207, 237) | rgb(255, 198, 143) | shots/feed-full-dark-pair.png | drift | T-1040 |
| feed-full | Reminder 4 icon tile · fill | rgb(27, 41, 55) | rgb(54, 36, 26) | shots/feed-full-dark-pair.png | drift | T-1040 |
| feed-full | Reminder 4 icon tile · ink | rgb(179, 207, 237) | rgb(255, 198, 143) | shots/feed-full-dark-pair.png | drift | T-1040 |
| feed-full | Reminder 4 headline · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/feed-full-dark-pair.png | drift | T-1040 |
| feed-full | Reminder 5 icon · ink | rgb(234, 198, 192) | rgb(255, 198, 143) | shots/feed-full-dark-pair.png | drift | T-1040 |
| feed-full | Reminder 5 icon tile · fill | rgb(54, 35, 32) | rgb(54, 36, 26) | shots/feed-full-dark-pair.png | drift | T-1040 |
| feed-full | Reminder 5 icon tile · ink | rgb(234, 198, 192) | rgb(255, 198, 143) | shots/feed-full-dark-pair.png | drift | T-1040 |
| feed-full | Reminder 5 headline · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/feed-full-dark-pair.png | drift | T-1040 |
| feed-full | Reminder 6 icon · ink | rgb(205, 210, 218) | rgb(255, 198, 143) | shots/feed-full-dark-pair.png | drift | T-1040 |
| feed-full | Reminder 6 icon tile · fill | rgb(33, 38, 45) | rgb(54, 36, 26) | shots/feed-full-dark-pair.png | drift | T-1040 |
| feed-full | Reminder 6 icon tile · ink | rgb(205, 210, 218) | rgb(255, 198, 143) | shots/feed-full-dark-pair.png | drift | T-1040 |
| feed-full | Reminder 6 headline · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/feed-full-dark-pair.png | drift | T-1040 |
| feed-full | Reminder 7 icon · ink | rgb(178, 247, 205) | rgb(255, 198, 143) | shots/feed-full-dark-pair.png | drift | T-1040 |
| feed-full | Reminder 7 icon tile · fill | rgb(17, 49, 32) | rgb(54, 36, 26) | shots/feed-full-dark-pair.png | drift | T-1040 |
| feed-full | Reminder 7 icon tile · ink | rgb(178, 247, 205) | rgb(255, 198, 143) | shots/feed-full-dark-pair.png | drift | T-1040 |
| feed-full | Reminder 7 headline · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/feed-full-dark-pair.png | drift | T-1040 |
| feed-full | Pause callout | Email status with settings link | Preferences action only | shots/feed-full-light-pair.png | wiring-only | T-1040 · Communication → Your address delivery state |
| feed-full | Headline emphasis | Bold subject within sentence | Entire unread title semibold | shots/feed-full-light-pair.png | drift | T-1040 |
| bell-full | Bell unread badge · x | 1055.7 | 1050.7 | shots/bell-full-dark-pair.png | drift | T-1038 |
| bell-full | Bell unread badge · y | 37 | 34 | shots/bell-full-dark-pair.png | drift | T-1038 |
| bell-full | Bell unread badge · width | 8 | 18 | shots/bell-full-dark-pair.png | drift | T-1038 |
| bell-full | Bell unread badge · height | 8 | 18 | shots/bell-full-dark-pair.png | drift | T-1038 |
| bell-full | Bell unread badge · content | Unnumbered dot | Count 4 | shots/bell-full-dark-pair.png | drift | T-1038 |
| bell-full | Bell unread badge · font | No numeral | "DM Sans" | shots/bell-full-dark-pair.png | drift | T-1038 |
| bell-full | Bell unread badge · size | No numeral | 11px | shots/bell-full-dark-pair.png | drift | T-1038 |
| bell-full | Bell unread badge · weight | No numeral | 600 | shots/bell-full-dark-pair.png | drift | T-1038 |
| bell-full | Bell unread badge · line height | No numeral | 18px | shots/bell-full-dark-pair.png | drift | T-1038 |
| bell-full | Bell unread badge · ink | No numeral | rgb(24, 29, 25) | shots/bell-full-dark-pair.png | drift | T-1038 |
| bell-full | Bell unread badge · padding | No numeral | 0px 4px | shots/bell-full-dark-pair.png | drift | T-1038 |
| bell-full | Bell unread badge · ring | rgb(255, 255, 255) 0px 0px 0px 2px | rgb(28, 32, 38) 0px 0px 0px 2px | shots/bell-full-dark-pair.png | drift | T-1038 |
| bell-full | Bell unread badge · x | 1055.7 | 1050.7 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Bell unread badge · y | 37 | 34 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Bell unread badge · width | 8 | 18 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Bell unread badge · height | 8 | 18 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Bell unread badge · content | Unnumbered dot | Count 4 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Bell unread badge · font | No numeral | "DM Sans" | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Bell unread badge · size | No numeral | 11px | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Bell unread badge · weight | No numeral | 600 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Bell unread badge · line height | No numeral | 18px | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Bell unread badge · ink | No numeral | rgb(24, 29, 25) | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Bell unread badge · padding | No numeral | 0px 4px | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Overlay · x | 703.7 | 691 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Overlay · y | 84 | 82 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Overlay · width | 360 | 380 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Overlay · height | 363.5 | 332.4 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Overlay · padding | 6px | 8px | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Bell header · x | 709.7 | 699 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Bell header · width | 348 | 364 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Bell header · height | 52 | 42 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Bell header · padding | 10px 10px 8px | 4px 4px 4px 10px | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Bell header · gap | normal | 12px | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Bell title · x | 719.7 | 709 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Bell title · y | 106.8 | 100.8 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Bell title · width | 86.3 | 83 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Bell title · tracking | normal | -0.28px | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Mark all read · x | 945.5 | 956.8 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Mark all read · y | 100 | 94 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Mark all read · line height | 18.85px | 18.5714px | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | See all notifications · x | 709.7 | 699 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | See all notifications · y | 407.5 | 372.4 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | See all notifications · width | 348 | 364 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | See all notifications · line height | 18.85px | 18.5714px | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 1 · x | 709.7 | 699 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 1 · y | 142 | 132 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 1 · width | 348 | 364 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 1 · height | 60 | 58.6 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 1 icon · x | 729.2 | 719 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 1 icon · y | 161.5 | 152 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 1 icon · width | 17 | 16 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 1 icon · height | 17 | 16 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 1 icon · ink | rgb(176, 42, 74) | rgb(154, 74, 12) | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 1 icon tile · x | 719.7 | 709 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 1 icon tile · y | 152 | 142 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 1 icon tile · fill | rgb(255, 229, 233) | rgb(255, 235, 214) | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 1 icon tile · ink | rgb(176, 42, 74) | rgb(154, 74, 12) | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 1 headline · x | 767.7 | 757 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 1 headline · y | 152 | 142 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 1 headline · width | 260 | 276 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 1 headline · weight | 400 | 600 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 1 metadata · x | 767.7 | 757 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 1 metadata · y | 174.6 | 164.6 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 1 metadata · width | 260 | 276 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 1 metadata · height | 17.4 | 16 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 1 metadata · line height | 17.4px | 16px | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 1 metadata · gap | normal | normal 6px | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 1 dot · x | 1039.7 | 1045 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 1 dot · y | 158 | 148 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 2 · x | 709.7 | 699 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 2 · y | 202 | 190.6 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 2 · width | 348 | 364 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 2 · height | 60 | 58.6 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 2 icon · x | 729.2 | 719 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 2 icon · y | 221.5 | 210.6 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 2 icon · width | 17 | 16 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 2 icon · height | 17 | 16 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 2 icon · ink | rgb(11, 92, 56) | rgb(154, 74, 12) | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 2 icon tile · x | 719.7 | 709 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 2 icon tile · y | 212 | 200.6 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 2 icon tile · fill | rgb(202, 251, 220) | rgb(255, 235, 214) | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 2 icon tile · ink | rgb(11, 92, 56) | rgb(154, 74, 12) | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 2 headline · x | 767.7 | 757 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 2 headline · y | 212 | 200.6 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 2 headline · width | 260 | 276 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 2 headline · weight | 400 | 600 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 2 metadata · x | 767.7 | 757 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 2 metadata · y | 234.6 | 223.2 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 2 metadata · width | 260 | 276 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 2 metadata · height | 17.4 | 16 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 2 metadata · line height | 17.4px | 16px | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 2 metadata · gap | normal | normal 6px | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 2 dot · x | 1039.7 | 1045 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 2 dot · y | 218 | 206.6 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 3 · x | 709.7 | 699 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 3 · y | 262 | 249.2 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 3 · width | 348 | 364 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 3 · height | 60 | 58.6 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 3 icon · x | 729.2 | 719 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 3 icon · y | 281.5 | 269.2 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 3 icon · width | 17 | 16 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 3 icon · height | 17 | 16 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 3 icon · ink | rgb(42, 98, 150) | rgb(154, 74, 12) | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 3 icon tile · x | 719.7 | 709 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 3 icon tile · y | 272 | 259.2 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 3 icon tile · fill | rgb(230, 239, 249) | rgb(255, 235, 214) | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 3 icon tile · ink | rgb(42, 98, 150) | rgb(154, 74, 12) | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 3 headline · x | 767.7 | 757 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 3 headline · y | 272 | 259.2 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 3 headline · width | 260 | 276 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 3 headline · weight | 400 | 600 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 3 metadata · x | 767.7 | 757 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 3 metadata · y | 294.6 | 281.8 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 3 metadata · width | 260 | 276 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 3 metadata · height | 17.4 | 16 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 3 metadata · line height | 17.4px | 16px | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 3 metadata · gap | normal | normal 6px | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 3 dot · x | 1039.7 | 1045 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 3 dot · y | 278 | 265.2 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 4 · x | 709.7 | 699 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 4 · y | 322 | 307.8 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 4 · width | 348 | 364 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 4 · height | 79.6 | 58.6 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 4 icon · x | 729.2 | 719 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 4 icon · y | 341.5 | 327.8 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 4 icon · width | 17 | 16 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 4 icon · height | 17 | 16 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 4 icon · ink | rgb(52, 56, 67) | rgb(154, 74, 12) | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 4 icon tile · x | 719.7 | 709 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 4 icon tile · y | 332 | 317.8 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 4 icon tile · fill | rgb(237, 240, 244) | rgb(255, 235, 214) | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 4 icon tile · ink | rgb(52, 56, 67) | rgb(154, 74, 12) | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 4 headline · x | 767.7 | 757 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 4 headline · y | 332 | 317.8 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 4 headline · width | 260 | 276 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 4 headline · height | 39.2 | 19.6 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 4 headline · weight | 400 | 600 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 4 metadata · x | 767.7 | 757 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 4 metadata · y | 374.1 | 340.4 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 4 metadata · width | 260 | 276 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 4 metadata · height | 17.4 | 16 | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 4 metadata · line height | 17.4px | 16px | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Reminder 4 metadata · gap | normal | normal 6px | shots/bell-full-light-pair.png | drift | T-1038 |
| bell-full | Overlay · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/bell-full-dark-pair.png | drift | T-1038 |
| bell-full | Bell header · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/bell-full-dark-pair.png | drift | T-1038 |
| bell-full | Bell title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/bell-full-dark-pair.png | drift | T-1038 |
| bell-full | Reminder 1 · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/bell-full-dark-pair.png | drift | T-1038 |
| bell-full | Reminder 1 icon · ink | rgb(255, 169, 182) | rgb(255, 198, 143) | shots/bell-full-dark-pair.png | drift | T-1038 |
| bell-full | Reminder 1 icon tile · fill | rgb(58, 29, 36) | rgb(54, 36, 26) | shots/bell-full-dark-pair.png | drift | T-1038 |
| bell-full | Reminder 1 icon tile · ink | rgb(255, 169, 182) | rgb(255, 198, 143) | shots/bell-full-dark-pair.png | drift | T-1038 |
| bell-full | Reminder 1 headline · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/bell-full-dark-pair.png | drift | T-1038 |
| bell-full | Reminder 1 dot · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/bell-full-dark-pair.png | drift | T-1038 |
| bell-full | Reminder 2 · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/bell-full-dark-pair.png | drift | T-1038 |
| bell-full | Reminder 2 icon · ink | rgb(178, 247, 205) | rgb(255, 198, 143) | shots/bell-full-dark-pair.png | drift | T-1038 |
| bell-full | Reminder 2 icon tile · fill | rgb(17, 49, 32) | rgb(54, 36, 26) | shots/bell-full-dark-pair.png | drift | T-1038 |
| bell-full | Reminder 2 icon tile · ink | rgb(178, 247, 205) | rgb(255, 198, 143) | shots/bell-full-dark-pair.png | drift | T-1038 |
| bell-full | Reminder 2 headline · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/bell-full-dark-pair.png | drift | T-1038 |
| bell-full | Reminder 2 dot · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/bell-full-dark-pair.png | drift | T-1038 |
| bell-full | Reminder 3 · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/bell-full-dark-pair.png | drift | T-1038 |
| bell-full | Reminder 3 icon · ink | rgb(179, 207, 237) | rgb(255, 198, 143) | shots/bell-full-dark-pair.png | drift | T-1038 |
| bell-full | Reminder 3 icon tile · fill | rgb(27, 41, 55) | rgb(54, 36, 26) | shots/bell-full-dark-pair.png | drift | T-1038 |
| bell-full | Reminder 3 icon tile · ink | rgb(179, 207, 237) | rgb(255, 198, 143) | shots/bell-full-dark-pair.png | drift | T-1038 |
| bell-full | Reminder 3 headline · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/bell-full-dark-pair.png | drift | T-1038 |
| bell-full | Reminder 3 dot · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/bell-full-dark-pair.png | drift | T-1038 |
| bell-full | Reminder 4 · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/bell-full-dark-pair.png | drift | T-1038 |
| bell-full | Reminder 4 icon · ink | rgb(205, 210, 218) | rgb(255, 198, 143) | shots/bell-full-dark-pair.png | drift | T-1038 |
| bell-full | Reminder 4 icon tile · fill | rgb(33, 38, 45) | rgb(54, 36, 26) | shots/bell-full-dark-pair.png | drift | T-1038 |
| bell-full | Reminder 4 icon tile · ink | rgb(205, 210, 218) | rgb(255, 198, 143) | shots/bell-full-dark-pair.png | drift | T-1038 |
| bell-full | Reminder 4 headline · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/bell-full-dark-pair.png | drift | T-1038 |
| bell-full | Headline emphasis | Bold words within longer summary | Entire unread title semibold | shots/bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Bell unread badge · x | 1055.7 | 1068.1 | shots/member-bell-full-dark-pair.png | drift | T-1038 |
| member-bell-full | Bell unread badge · y | 37 | 34 | shots/member-bell-full-dark-pair.png | drift | T-1038 |
| member-bell-full | Bell unread badge · width | 8 | 18 | shots/member-bell-full-dark-pair.png | drift | T-1038 |
| member-bell-full | Bell unread badge · height | 8 | 18 | shots/member-bell-full-dark-pair.png | drift | T-1038 |
| member-bell-full | Bell unread badge · content | Unnumbered dot | Count 4 | shots/member-bell-full-dark-pair.png | drift | T-1038 |
| member-bell-full | Bell unread badge · font | No numeral | "DM Sans" | shots/member-bell-full-dark-pair.png | drift | T-1038 |
| member-bell-full | Bell unread badge · size | No numeral | 11px | shots/member-bell-full-dark-pair.png | drift | T-1038 |
| member-bell-full | Bell unread badge · weight | No numeral | 600 | shots/member-bell-full-dark-pair.png | drift | T-1038 |
| member-bell-full | Bell unread badge · line height | No numeral | 18px | shots/member-bell-full-dark-pair.png | drift | T-1038 |
| member-bell-full | Bell unread badge · ink | No numeral | rgb(24, 29, 25) | shots/member-bell-full-dark-pair.png | drift | T-1038 |
| member-bell-full | Bell unread badge · padding | No numeral | 0px 4px | shots/member-bell-full-dark-pair.png | drift | T-1038 |
| member-bell-full | Bell unread badge · ring | rgb(255, 255, 255) 0px 0px 0px 2px | rgb(28, 32, 38) 0px 0px 0px 2px | shots/member-bell-full-dark-pair.png | drift | T-1038 |
| member-bell-full | Bell unread badge · x | 1055.7 | 1068.1 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Bell unread badge · y | 37 | 34 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Bell unread badge · width | 8 | 18 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Bell unread badge · height | 8 | 18 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Bell unread badge · content | Unnumbered dot | Count 4 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Bell unread badge · font | No numeral | "DM Sans" | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Bell unread badge · size | No numeral | 11px | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Bell unread badge · weight | No numeral | 600 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Bell unread badge · line height | No numeral | 18px | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Bell unread badge · ink | No numeral | rgb(24, 29, 25) | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Bell unread badge · padding | No numeral | 0px 4px | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Overlay · x | 703.7 | 708 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Overlay · y | 84 | 82 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Overlay · width | 360 | 380 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Overlay · height | 363.5 | 332.4 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Overlay · padding | 6px | 8px | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Bell title · x | 719.7 | 726 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Bell title · y | 106.8 | 100.8 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Bell title · width | 86.3 | 83 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Bell title · tracking | normal | -0.28px | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Mark all read · x | 945.5 | 973.8 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Mark all read · y | 100 | 94 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Mark all read · line height | 18.85px | 18.5714px | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | See all notifications · x | 709.7 | 716 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | See all notifications · y | 407.5 | 372.4 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | See all notifications · width | 348 | 364 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | See all notifications · line height | 18.85px | 18.5714px | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 1 · x | 709.7 | 716 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 1 · y | 142 | 132 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 1 · width | 348 | 364 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 1 · height | 60 | 58.6 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 1 icon · x | 729.2 | 736 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 1 icon · y | 161.5 | 152 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 1 icon · width | 17 | 16 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 1 icon · height | 17 | 16 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 1 icon · ink | rgb(176, 42, 74) | rgb(154, 74, 12) | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 1 icon tile · x | 719.7 | 726 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 1 icon tile · y | 152 | 142 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 1 icon tile · fill | rgb(255, 229, 233) | rgb(255, 235, 214) | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 1 icon tile · ink | rgb(176, 42, 74) | rgb(154, 74, 12) | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 1 headline · x | 767.7 | 774 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 1 headline · y | 152 | 142 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 1 headline · width | 260 | 276 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 1 headline · weight | 400 | 600 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 1 metadata · x | 767.7 | 774 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 1 metadata · y | 174.6 | 164.6 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 1 metadata · width | 260 | 276 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 1 metadata · height | 17.4 | 16 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 1 metadata · line height | 17.4px | 16px | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 1 metadata · gap | normal | normal 6px | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 1 dot · x | 1039.7 | 1062 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 1 dot · y | 158 | 148 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 2 · x | 709.7 | 716 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 2 · y | 202 | 190.6 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 2 · width | 348 | 364 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 2 · height | 60 | 58.6 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 2 icon · x | 729.2 | 736 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 2 icon · y | 221.5 | 210.6 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 2 icon · width | 17 | 16 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 2 icon · height | 17 | 16 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 2 icon · ink | rgb(11, 92, 56) | rgb(154, 74, 12) | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 2 icon tile · x | 719.7 | 726 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 2 icon tile · y | 212 | 200.6 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 2 icon tile · fill | rgb(202, 251, 220) | rgb(255, 235, 214) | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 2 icon tile · ink | rgb(11, 92, 56) | rgb(154, 74, 12) | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 2 headline · x | 767.7 | 774 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 2 headline · y | 212 | 200.6 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 2 headline · width | 260 | 276 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 2 headline · weight | 400 | 600 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 2 metadata · x | 767.7 | 774 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 2 metadata · y | 234.6 | 223.2 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 2 metadata · width | 260 | 276 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 2 metadata · height | 17.4 | 16 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 2 metadata · line height | 17.4px | 16px | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 2 metadata · gap | normal | normal 6px | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 2 dot · x | 1039.7 | 1062 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 2 dot · y | 218 | 206.6 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 3 · x | 709.7 | 716 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 3 · y | 262 | 249.2 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 3 · width | 348 | 364 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 3 · height | 60 | 58.6 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 3 icon · x | 729.2 | 736 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 3 icon · y | 281.5 | 269.2 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 3 icon · width | 17 | 16 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 3 icon · height | 17 | 16 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 3 icon · ink | rgb(42, 98, 150) | rgb(154, 74, 12) | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 3 icon tile · x | 719.7 | 726 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 3 icon tile · y | 272 | 259.2 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 3 icon tile · fill | rgb(230, 239, 249) | rgb(255, 235, 214) | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 3 icon tile · ink | rgb(42, 98, 150) | rgb(154, 74, 12) | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 3 headline · x | 767.7 | 774 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 3 headline · y | 272 | 259.2 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 3 headline · width | 260 | 276 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 3 headline · weight | 400 | 600 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 3 metadata · x | 767.7 | 774 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 3 metadata · y | 294.6 | 281.8 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 3 metadata · width | 260 | 276 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 3 metadata · height | 17.4 | 16 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 3 metadata · line height | 17.4px | 16px | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 3 metadata · gap | normal | normal 6px | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 3 dot · x | 1039.7 | 1062 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 3 dot · y | 278 | 265.2 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 4 · x | 709.7 | 716 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 4 · y | 322 | 307.8 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 4 · width | 348 | 364 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 4 · height | 79.6 | 58.6 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 4 icon · x | 729.2 | 736 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 4 icon · y | 341.5 | 327.8 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 4 icon · width | 17 | 16 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 4 icon · height | 17 | 16 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 4 icon · ink | rgb(52, 56, 67) | rgb(154, 74, 12) | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 4 icon tile · x | 719.7 | 726 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 4 icon tile · y | 332 | 317.8 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 4 icon tile · fill | rgb(237, 240, 244) | rgb(255, 235, 214) | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 4 icon tile · ink | rgb(52, 56, 67) | rgb(154, 74, 12) | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 4 headline · x | 767.7 | 774 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 4 headline · y | 332 | 317.8 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 4 headline · width | 260 | 276 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 4 headline · height | 39.2 | 19.6 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 4 headline · weight | 400 | 600 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 4 metadata · x | 767.7 | 774 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 4 metadata · y | 374.1 | 340.4 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 4 metadata · width | 260 | 276 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 4 metadata · height | 17.4 | 16 | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 4 metadata · line height | 17.4px | 16px | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Reminder 4 metadata · gap | normal | normal 6px | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-bell-full | Overlay · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-bell-full-dark-pair.png | drift | T-1038 |
| member-bell-full | Bell title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-bell-full-dark-pair.png | drift | T-1038 |
| member-bell-full | Reminder 1 · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-bell-full-dark-pair.png | drift | T-1038 |
| member-bell-full | Reminder 1 icon · ink | rgb(255, 169, 182) | rgb(255, 198, 143) | shots/member-bell-full-dark-pair.png | drift | T-1038 |
| member-bell-full | Reminder 1 icon tile · fill | rgb(58, 29, 36) | rgb(54, 36, 26) | shots/member-bell-full-dark-pair.png | drift | T-1038 |
| member-bell-full | Reminder 1 icon tile · ink | rgb(255, 169, 182) | rgb(255, 198, 143) | shots/member-bell-full-dark-pair.png | drift | T-1038 |
| member-bell-full | Reminder 1 headline · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-bell-full-dark-pair.png | drift | T-1038 |
| member-bell-full | Reminder 1 dot · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-bell-full-dark-pair.png | drift | T-1038 |
| member-bell-full | Reminder 2 · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-bell-full-dark-pair.png | drift | T-1038 |
| member-bell-full | Reminder 2 icon · ink | rgb(178, 247, 205) | rgb(255, 198, 143) | shots/member-bell-full-dark-pair.png | drift | T-1038 |
| member-bell-full | Reminder 2 icon tile · fill | rgb(17, 49, 32) | rgb(54, 36, 26) | shots/member-bell-full-dark-pair.png | drift | T-1038 |
| member-bell-full | Reminder 2 icon tile · ink | rgb(178, 247, 205) | rgb(255, 198, 143) | shots/member-bell-full-dark-pair.png | drift | T-1038 |
| member-bell-full | Reminder 2 headline · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-bell-full-dark-pair.png | drift | T-1038 |
| member-bell-full | Reminder 2 dot · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-bell-full-dark-pair.png | drift | T-1038 |
| member-bell-full | Reminder 3 · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-bell-full-dark-pair.png | drift | T-1038 |
| member-bell-full | Reminder 3 icon · ink | rgb(179, 207, 237) | rgb(255, 198, 143) | shots/member-bell-full-dark-pair.png | drift | T-1038 |
| member-bell-full | Reminder 3 icon tile · fill | rgb(27, 41, 55) | rgb(54, 36, 26) | shots/member-bell-full-dark-pair.png | drift | T-1038 |
| member-bell-full | Reminder 3 icon tile · ink | rgb(179, 207, 237) | rgb(255, 198, 143) | shots/member-bell-full-dark-pair.png | drift | T-1038 |
| member-bell-full | Reminder 3 headline · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-bell-full-dark-pair.png | drift | T-1038 |
| member-bell-full | Reminder 3 dot · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-bell-full-dark-pair.png | drift | T-1038 |
| member-bell-full | Reminder 4 · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-bell-full-dark-pair.png | drift | T-1038 |
| member-bell-full | Reminder 4 icon · ink | rgb(205, 210, 218) | rgb(255, 198, 143) | shots/member-bell-full-dark-pair.png | drift | T-1038 |
| member-bell-full | Reminder 4 icon tile · fill | rgb(33, 38, 45) | rgb(54, 36, 26) | shots/member-bell-full-dark-pair.png | drift | T-1038 |
| member-bell-full | Reminder 4 icon tile · ink | rgb(205, 210, 218) | rgb(255, 198, 143) | shots/member-bell-full-dark-pair.png | drift | T-1038 |
| member-bell-full | Reminder 4 headline · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-bell-full-dark-pair.png | drift | T-1038 |
| member-bell-full | Headline emphasis | Bold words within longer summary | Entire unread title semibold | shots/member-bell-full-light-pair.png | drift | T-1038 |
| member-feed-full | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/member-feed-full-light-pair.png | not built yet | Deferred · No page search target for this view |
| member-feed-full | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/member-feed-full-light-pair.png | not built yet | Deferred · No page search target for this view |
| member-feed-full | Top action cluster · x | 968.7 | 1036.1 | shots/member-feed-full-light-pair.png | not built yet | Deferred · No page search target for this view |
| member-feed-full | Top action cluster · width | 227.5 | 177.5 | shots/member-feed-full-light-pair.png | not built yet | Deferred · No page search target for this view |
| member-feed-full | Action cluster · extra Member offset after Search slot | 1018.7 without Search | 1036.1 | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/member-feed-full-dark-pair.png | not built yet | Deferred · No page search target for this view |
| member-feed-full | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/member-feed-full-dark-pair.png | not built yet | Deferred · No page search target for this view |
| member-feed-full | Top action cluster · x | 968.7 | 1036.1 | shots/member-feed-full-dark-pair.png | not built yet | Deferred · No page search target for this view |
| member-feed-full | Top action cluster · width | 227.5 | 177.5 | shots/member-feed-full-dark-pair.png | not built yet | Deferred · No page search target for this view |
| member-feed-full | Action cluster · extra Member offset after Search slot | 1018.7 without Search | 1036.1 | shots/member-feed-full-dark-pair.png | drift | T-1038 |
| member-feed-full | Bell unread badge · x | 1055.7 | 1068.1 | shots/member-feed-full-dark-pair.png | drift | T-1038 |
| member-feed-full | Bell unread badge · y | 37 | 34 | shots/member-feed-full-dark-pair.png | drift | T-1038 |
| member-feed-full | Bell unread badge · width | 8 | 18 | shots/member-feed-full-dark-pair.png | drift | T-1038 |
| member-feed-full | Bell unread badge · height | 8 | 18 | shots/member-feed-full-dark-pair.png | drift | T-1038 |
| member-feed-full | Bell unread badge · content | Unnumbered dot | Count 8 | shots/member-feed-full-dark-pair.png | drift | T-1038 |
| member-feed-full | Bell unread badge · font | No numeral | "DM Sans" | shots/member-feed-full-dark-pair.png | drift | T-1038 |
| member-feed-full | Bell unread badge · size | No numeral | 11px | shots/member-feed-full-dark-pair.png | drift | T-1038 |
| member-feed-full | Bell unread badge · weight | No numeral | 600 | shots/member-feed-full-dark-pair.png | drift | T-1038 |
| member-feed-full | Bell unread badge · line height | No numeral | 18px | shots/member-feed-full-dark-pair.png | drift | T-1038 |
| member-feed-full | Bell unread badge · ink | No numeral | rgb(24, 29, 25) | shots/member-feed-full-dark-pair.png | drift | T-1038 |
| member-feed-full | Bell unread badge · padding | No numeral | 0px 4px | shots/member-feed-full-dark-pair.png | drift | T-1038 |
| member-feed-full | Bell unread badge · ring | rgb(255, 255, 255) 0px 0px 0px 2px | rgb(28, 32, 38) 0px 0px 0px 2px | shots/member-feed-full-dark-pair.png | drift | T-1038 |
| member-feed-full | Bell unread badge · x | 1055.7 | 1068.1 | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Bell unread badge · y | 37 | 34 | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Bell unread badge · width | 8 | 18 | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Bell unread badge · height | 8 | 18 | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Bell unread badge · content | Unnumbered dot | Count 8 | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Bell unread badge · font | No numeral | "DM Sans" | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Bell unread badge · size | No numeral | 11px | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Bell unread badge · weight | No numeral | 600 | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Bell unread badge · line height | No numeral | 18px | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Bell unread badge · ink | No numeral | rgb(24, 29, 25) | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Bell unread badge · padding | No numeral | 0px 4px | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Rail order | Intelligence before Launch | Launch without Intelligence | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Access request | Ask for access button | Absent | shots/member-feed-full-light-pair.png | not built yet | Deferred · No in-frame seat elevation request action |
| member-feed-full | By area | Right summary panel | Unused right column | shots/member-feed-full-light-pair.png | wiring-only | T-1040 · `readFirstPage` category and unread filters with `readMore` |
| member-feed-full | Refresh | Updated just now | No timestamp | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Filter | All and Unread | Category added | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Rail mail icon | Third middle slot | Omitted for Member | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Filter caption | No category at rest | All categories shown | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Main · x | 344.8 | 378.5 | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Main · gap | 2px | normal | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Rail container · y | 325 | 364 | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Rail container · height | 222 | 118 | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Page title · y | 184 | 170.3 | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Page title · weight | 500 | 400 | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | First content surface · y | 294.3 | 280.6 | shots/member-feed-full-light-pair.png | drift | T-1037 |
| member-feed-full | First content surface · width | 973 | 880 | shots/member-feed-full-light-pair.png | drift | T-1037 |
| member-feed-full | First content surface · padding | 20px 18px | 26px 18px | shots/member-feed-full-light-pair.png | drift | T-1037 |
| member-feed-full | First content surface · gap | normal | 8px | shots/member-feed-full-light-pair.png | drift | T-1037 |
| member-feed-full | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-feed-full-dark-pair.png | drift | T-1038 |
| member-feed-full | Overview control · x | 352.8 | 386.5 | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Overview control · line height | 21.75px | 18px | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | People control · x | 445.1 | 478.8 | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | People control · line height | 21.75px | 18px | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Meetings control · x | 520.1 | 553.8 | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Meetings control · line height | 21.75px | 18px | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Tasks control · x | 611.5 | 645.2 | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Tasks control · line height | 21.75px | 18px | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Ministries control · x | 677.1 | 710.8 | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Ministries control · line height | 21.75px | 18px | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Wiki control · x | 771.8 | 805.5 | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Wiki control · line height | 21.75px | 18px | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Launch control · y | 387 | 374 | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Launch control icon · y | 398 | 385 | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Documents control · y | 491 | 426 | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Documents control icon · y | 502 | 437 | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Send feedback control · padding | 1px 6px | 0px | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Guide control · padding | 1px 6px | 0px | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Light mode control · padding | 1px 6px | 0px | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Dark mode control · padding | 1px 6px | 0px | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Notifications control · x | 1026.7 | 1044.1 | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Notifications control · padding | 1px 6px | 0px | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Notifications control icon · x | 1036.7 | 1054.1 | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Ask Evry control · x | 1076.7 | 1094.1 | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Account · x | 1206.2 | 1223.6 | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Account · width | 194.8 | 177.4 | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Account avatar · x | 1216.2 | 1233.6 | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Reminder 1 · y | 408.2 | 396.2 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 1 · width | 935 | 842 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 1 · height | 60 | 58.6 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 1 icon · x | 144.5 | 145 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 1 icon · y | 427.7 | 416.2 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 1 icon · width | 17 | 16 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 1 icon · height | 17 | 16 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 1 icon · ink | rgb(176, 42, 74) | rgb(154, 74, 12) | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 1 icon tile · y | 418.2 | 406.2 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 1 icon tile · fill | rgb(255, 229, 233) | rgb(255, 235, 214) | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 1 icon tile · ink | rgb(176, 42, 74) | rgb(154, 74, 12) | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 1 headline · y | 418.2 | 406.2 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 1 headline · width | 847 | 754 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 1 headline · weight | 400 | 600 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 1 metadata · y | 440.8 | 428.8 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 1 metadata · width | 847 | 754 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 1 metadata · height | 17.4 | 16 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 1 metadata · line height | 17.4px | 16px | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 1 metadata · gap | normal | normal 6px | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 1 dot · x | 1042 | 949 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 1 dot · y | 424.2 | 412.2 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 2 · y | 468.2 | 454.8 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 2 · width | 935 | 842 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 2 · height | 60 | 58.6 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 2 icon · x | 144.5 | 145 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 2 icon · y | 487.7 | 474.8 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 2 icon · width | 17 | 16 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 2 icon · height | 17 | 16 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 2 icon · ink | rgb(11, 92, 56) | rgb(154, 74, 12) | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 2 icon tile · y | 478.2 | 464.8 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 2 icon tile · fill | rgb(202, 251, 220) | rgb(255, 235, 214) | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 2 icon tile · ink | rgb(11, 92, 56) | rgb(154, 74, 12) | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 2 headline · y | 478.2 | 464.8 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 2 headline · width | 847 | 754 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 2 headline · weight | 400 | 600 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 2 metadata · y | 500.8 | 487.4 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 2 metadata · width | 847 | 754 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 2 metadata · height | 17.4 | 16 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 2 metadata · line height | 17.4px | 16px | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 2 metadata · gap | normal | normal 6px | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 2 dot · x | 1042 | 949 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 2 dot · y | 484.2 | 470.8 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 3 · y | 528.2 | 556 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 3 · width | 935 | 842 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 3 · height | 60 | 58.6 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 3 icon · x | 144.5 | 145 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 3 icon · y | 547.7 | 576 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 3 icon · width | 17 | 16 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 3 icon · height | 17 | 16 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 3 icon tile · y | 538.2 | 566 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 3 headline · y | 538.2 | 566 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 3 headline · width | 847 | 754 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 3 headline · weight | 400 | 600 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 3 metadata · y | 560.8 | 588.5 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 3 metadata · width | 847 | 754 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 3 metadata · height | 17.4 | 16 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 3 metadata · line height | 17.4px | 16px | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 3 metadata · gap | normal | normal 6px | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 4 · y | 633 | 614.5 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 4 · width | 935 | 842 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 4 · height | 60 | 58.6 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 4 icon · x | 144.5 | 145 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 4 icon · y | 652.5 | 634.5 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 4 icon · width | 17 | 16 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 4 icon · height | 17 | 16 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 4 icon · ink | rgb(42, 98, 150) | rgb(154, 74, 12) | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 4 icon tile · y | 643 | 624.5 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 4 icon tile · fill | rgb(230, 239, 249) | rgb(255, 235, 214) | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 4 icon tile · ink | rgb(42, 98, 150) | rgb(154, 74, 12) | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 4 headline · y | 643 | 624.5 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 4 headline · width | 847 | 754 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 4 headline · weight | 400 | 600 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 4 metadata · y | 665.6 | 647.1 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 4 metadata · width | 847 | 754 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 4 metadata · height | 17.4 | 16 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 4 metadata · line height | 17.4px | 16px | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 4 metadata · gap | normal | normal 6px | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 4 dot · x | 1042 | 949 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 4 dot · y | 649 | 630.5 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 5 · y | 693 | 715.7 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 5 · width | 935 | 842 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 5 · height | 60 | 58.6 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 5 icon · x | 144.5 | 145 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 5 icon · y | 712.5 | 735.7 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 5 icon · width | 17 | 16 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 5 icon · height | 17 | 16 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 5 icon · ink | rgb(130, 93, 87) | rgb(154, 74, 12) | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 5 icon tile · y | 703 | 725.7 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 5 icon tile · fill | rgb(249, 228, 225) | rgb(255, 235, 214) | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 5 icon tile · ink | rgb(130, 93, 87) | rgb(154, 74, 12) | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 5 headline · y | 703 | 725.7 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 5 headline · width | 847 | 754 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 5 headline · weight | 400 | 600 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 5 metadata · y | 725.6 | 748.3 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 5 metadata · width | 847 | 754 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 5 metadata · height | 17.4 | 16 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 5 metadata · line height | 17.4px | 16px | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 5 metadata · gap | normal | normal 6px | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 6 · y | 797.8 | 774.3 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 6 · width | 935 | 842 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 6 · height | 60 | 58.6 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 6 icon · x | 144.5 | 145 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 6 icon · y | 817.3 | 794.3 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 6 icon · width | 17 | 16 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 6 icon · height | 17 | 16 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 6 icon · ink | rgb(52, 56, 67) | rgb(154, 74, 12) | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 6 icon tile · y | 807.8 | 784.3 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 6 icon tile · fill | rgb(237, 240, 244) | rgb(255, 235, 214) | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 6 icon tile · ink | rgb(52, 56, 67) | rgb(154, 74, 12) | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 6 headline · y | 807.8 | 784.3 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 6 headline · width | 847 | 754 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 6 headline · weight | 400 | 600 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 6 metadata · y | 830.4 | 806.9 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 6 metadata · width | 847 | 754 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 6 metadata · height | 17.4 | 16 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 6 metadata · line height | 17.4px | 16px | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 6 metadata · gap | normal | normal 6px | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 7 · y | 857.8 | 832.9 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 7 · width | 935 | 842 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 7 · height | 60 | 58.6 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 7 icon · x | 144.5 | 145 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 7 icon · y | 877.3 | 852.9 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 7 icon · width | 17 | 16 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 7 icon · height | 17 | 16 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 7 icon · ink | rgb(11, 92, 56) | rgb(154, 74, 12) | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 7 icon tile · y | 867.8 | 842.9 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 7 icon tile · fill | rgb(202, 251, 220) | rgb(255, 235, 214) | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 7 icon tile · ink | rgb(11, 92, 56) | rgb(154, 74, 12) | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 7 headline · y | 867.8 | 842.9 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 7 headline · width | 847 | 754 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 7 headline · weight | 400 | 600 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 7 metadata · y | 890.4 | 865.5 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 7 metadata · width | 847 | 754 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 7 metadata · height | 17.4 | 16 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 7 metadata · line height | 17.4px | 16px | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 7 metadata · gap | normal | normal 6px | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Feed surface · y | 294.3 | 280.6 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Feed surface · width | 973 | 880 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Feed surface · height | 690.4 | 696.4 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Feed surface · padding | 20px 18px | 26px 18px | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Feed surface · gap | normal | 8px | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Page title · width | 448.7 | 960.3 | shots/member-feed-full-light-pair.png | drift | T-1038 |
| member-feed-full | Preferences · y | 224.3 | 210.6 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Preferences icon · y | 237.3 | 223.6 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Mark all read · y | 224.3 | 210.6 | shots/member-feed-full-light-pair.png | drift | T-1037 |
| member-feed-full | Mark all read icon · y | 237.3 | 223.6 | shots/member-feed-full-light-pair.png | drift | T-1037 |
| member-feed-full | All · y | 319.3 | 312.6 | shots/member-feed-full-light-pair.png | drift | T-1037 |
| member-feed-full | Unread · y | 319.3 | 312.6 | shots/member-feed-full-light-pair.png | drift | T-1037 |
| member-feed-full | Unread · width | 89.8 | 101.2 | shots/member-feed-full-light-pair.png | drift | T-1037 |
| member-feed-full | Today · y | 363.3 | 369.6 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Today · width | 935 | 842 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Today · height | 44.8 | 26.6 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Today · line height | 18.85px | 18.5714px | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Today · padding | 18px 4px 8px | 0px 4px 8px | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Yesterday · y | 588.1 | 529.4 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Yesterday · width | 935 | 842 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Yesterday · height | 44.8 | 26.6 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Yesterday · line height | 18.85px | 18.5714px | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Yesterday · padding | 18px 4px 8px | 0px 4px 8px | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Earlier · y | 753 | 689.1 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Earlier · width | 935 | 842 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Earlier · height | 44.8 | 26.6 | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Earlier · line height | 18.85px | 18.5714px | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Earlier · padding | 18px 4px 8px | 0px 4px 8px | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-feed-full | Reminder 1 icon · ink | rgb(255, 169, 182) | rgb(255, 198, 143) | shots/member-feed-full-dark-pair.png | drift | T-1040 |
| member-feed-full | Reminder 1 icon tile · fill | rgb(58, 29, 36) | rgb(54, 36, 26) | shots/member-feed-full-dark-pair.png | drift | T-1040 |
| member-feed-full | Reminder 1 icon tile · ink | rgb(255, 169, 182) | rgb(255, 198, 143) | shots/member-feed-full-dark-pair.png | drift | T-1040 |
| member-feed-full | Reminder 1 headline · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-feed-full-dark-pair.png | drift | T-1040 |
| member-feed-full | Reminder 2 icon · ink | rgb(178, 247, 205) | rgb(255, 198, 143) | shots/member-feed-full-dark-pair.png | drift | T-1040 |
| member-feed-full | Reminder 2 icon tile · fill | rgb(17, 49, 32) | rgb(54, 36, 26) | shots/member-feed-full-dark-pair.png | drift | T-1040 |
| member-feed-full | Reminder 2 icon tile · ink | rgb(178, 247, 205) | rgb(255, 198, 143) | shots/member-feed-full-dark-pair.png | drift | T-1040 |
| member-feed-full | Reminder 2 headline · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-feed-full-dark-pair.png | drift | T-1040 |
| member-feed-full | Reminder 3 headline · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-feed-full-dark-pair.png | drift | T-1040 |
| member-feed-full | Reminder 4 icon · ink | rgb(179, 207, 237) | rgb(255, 198, 143) | shots/member-feed-full-dark-pair.png | drift | T-1040 |
| member-feed-full | Reminder 4 icon tile · fill | rgb(27, 41, 55) | rgb(54, 36, 26) | shots/member-feed-full-dark-pair.png | drift | T-1040 |
| member-feed-full | Reminder 4 icon tile · ink | rgb(179, 207, 237) | rgb(255, 198, 143) | shots/member-feed-full-dark-pair.png | drift | T-1040 |
| member-feed-full | Reminder 4 headline · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-feed-full-dark-pair.png | drift | T-1040 |
| member-feed-full | Reminder 5 icon · ink | rgb(234, 198, 192) | rgb(255, 198, 143) | shots/member-feed-full-dark-pair.png | drift | T-1040 |
| member-feed-full | Reminder 5 icon tile · fill | rgb(54, 35, 32) | rgb(54, 36, 26) | shots/member-feed-full-dark-pair.png | drift | T-1040 |
| member-feed-full | Reminder 5 icon tile · ink | rgb(234, 198, 192) | rgb(255, 198, 143) | shots/member-feed-full-dark-pair.png | drift | T-1040 |
| member-feed-full | Reminder 5 headline · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-feed-full-dark-pair.png | drift | T-1040 |
| member-feed-full | Reminder 6 icon · ink | rgb(205, 210, 218) | rgb(255, 198, 143) | shots/member-feed-full-dark-pair.png | drift | T-1040 |
| member-feed-full | Reminder 6 icon tile · fill | rgb(33, 38, 45) | rgb(54, 36, 26) | shots/member-feed-full-dark-pair.png | drift | T-1040 |
| member-feed-full | Reminder 6 icon tile · ink | rgb(205, 210, 218) | rgb(255, 198, 143) | shots/member-feed-full-dark-pair.png | drift | T-1040 |
| member-feed-full | Reminder 6 headline · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-feed-full-dark-pair.png | drift | T-1040 |
| member-feed-full | Reminder 7 icon · ink | rgb(178, 247, 205) | rgb(255, 198, 143) | shots/member-feed-full-dark-pair.png | drift | T-1040 |
| member-feed-full | Reminder 7 icon tile · fill | rgb(17, 49, 32) | rgb(54, 36, 26) | shots/member-feed-full-dark-pair.png | drift | T-1040 |
| member-feed-full | Reminder 7 icon tile · ink | rgb(178, 247, 205) | rgb(255, 198, 143) | shots/member-feed-full-dark-pair.png | drift | T-1040 |
| member-feed-full | Reminder 7 headline · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-feed-full-dark-pair.png | drift | T-1040 |
| member-feed-full | Pause callout | Email status with settings link | Preferences action only | shots/member-feed-full-light-pair.png | wiring-only | T-1040 · Communication → Your address delivery state |
| member-feed-full | Headline emphasis | Bold subject within sentence | Entire unread title semibold | shots/member-feed-full-light-pair.png | drift | T-1040 |
| member-team-full | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/member-team-full-light-pair.png | not built yet | Deferred · No page search target for this view |
| member-team-full | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/member-team-full-light-pair.png | not built yet | Deferred · No page search target for this view |
| member-team-full | Top action cluster · x | 968.7 | 1036.1 | shots/member-team-full-light-pair.png | not built yet | Deferred · No page search target for this view |
| member-team-full | Top action cluster · width | 227.5 | 177.5 | shots/member-team-full-light-pair.png | not built yet | Deferred · No page search target for this view |
| member-team-full | Action cluster · extra Member offset after Search slot | 1018.7 without Search | 1036.1 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Team icon tile · y | 218.2 | 200.6 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Team icon tile · width | 64 | 44 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Team icon tile · height | 64 | 44 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Team icon tile · fill | rgb(202, 251, 220) | rgb(237, 240, 244) | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Team icon tile · ink | rgb(11, 92, 56) | rgb(52, 56, 67) | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Team glyph · x | 124 | 118 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Team glyph · y | 236.2 | 212.6 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Team glyph · width | 28 | 20 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Team glyph · height | 28 | 20 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Team glyph · ink | rgb(11, 92, 56) | rgb(52, 56, 67) | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Title text · x | 186 | 166 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Title text · y | 214.3 | 201.6 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Title text · weight | 500 | 400 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Team status · x | 338.6 | 106 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Team status · y | 221.3 | 252.6 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Team status · width | 81.1 | 76.1 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Team status · height | 28 | 22 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Team status · size | 13px | 12px | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Team status · line-height | 18.85px | 16px | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Team status row | Beside title | Before description on next line | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/member-team-full-dark-pair.png | not built yet | Deferred · No page search target for this view |
| member-team-full | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/member-team-full-dark-pair.png | not built yet | Deferred · No page search target for this view |
| member-team-full | Top action cluster · x | 968.7 | 1036.1 | shots/member-team-full-dark-pair.png | not built yet | Deferred · No page search target for this view |
| member-team-full | Top action cluster · width | 227.5 | 177.5 | shots/member-team-full-dark-pair.png | not built yet | Deferred · No page search target for this view |
| member-team-full | Action cluster · extra Member offset after Search slot | 1018.7 without Search | 1036.1 | shots/member-team-full-dark-pair.png | drift | T-1038 |
| member-team-full | Team icon tile · y | 218.2 | 200.6 | shots/member-team-full-dark-pair.png | drift | T-1038 |
| member-team-full | Team icon tile · width | 64 | 44 | shots/member-team-full-dark-pair.png | drift | T-1038 |
| member-team-full | Team icon tile · height | 64 | 44 | shots/member-team-full-dark-pair.png | drift | T-1038 |
| member-team-full | Team icon tile · fill | rgb(17, 49, 32) | rgb(33, 38, 45) | shots/member-team-full-dark-pair.png | drift | T-1038 |
| member-team-full | Team icon tile · ink | rgb(178, 247, 205) | rgb(205, 210, 218) | shots/member-team-full-dark-pair.png | drift | T-1038 |
| member-team-full | Team glyph · x | 124 | 118 | shots/member-team-full-dark-pair.png | drift | T-1038 |
| member-team-full | Team glyph · y | 236.2 | 212.6 | shots/member-team-full-dark-pair.png | drift | T-1038 |
| member-team-full | Team glyph · width | 28 | 20 | shots/member-team-full-dark-pair.png | drift | T-1038 |
| member-team-full | Team glyph · height | 28 | 20 | shots/member-team-full-dark-pair.png | drift | T-1038 |
| member-team-full | Team glyph · ink | rgb(178, 247, 205) | rgb(205, 210, 218) | shots/member-team-full-dark-pair.png | drift | T-1038 |
| member-team-full | Title text · x | 186 | 166 | shots/member-team-full-dark-pair.png | drift | T-1038 |
| member-team-full | Title text · y | 214.3 | 201.6 | shots/member-team-full-dark-pair.png | drift | T-1038 |
| member-team-full | Title text · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-team-full-dark-pair.png | drift | T-1038 |
| member-team-full | Title text · weight | 500 | 400 | shots/member-team-full-dark-pair.png | drift | T-1038 |
| member-team-full | Team status · x | 338.6 | 106 | shots/member-team-full-dark-pair.png | drift | T-1038 |
| member-team-full | Team status · y | 221.3 | 252.6 | shots/member-team-full-dark-pair.png | drift | T-1038 |
| member-team-full | Team status · width | 81.1 | 76.1 | shots/member-team-full-dark-pair.png | drift | T-1038 |
| member-team-full | Team status · height | 28 | 22 | shots/member-team-full-dark-pair.png | drift | T-1038 |
| member-team-full | Team status · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-team-full-dark-pair.png | drift | T-1038 |
| member-team-full | Team status · size | 13px | 12px | shots/member-team-full-dark-pair.png | drift | T-1038 |
| member-team-full | Team status · line-height | 18.85px | 16px | shots/member-team-full-dark-pair.png | drift | T-1038 |
| member-team-full | Team status row | Beside title | Before description on next line | shots/member-team-full-dark-pair.png | drift | T-1038 |
| member-team-full | Bell unread badge · x | 1055.7 | 1068.1 | shots/member-team-full-dark-pair.png | drift | T-1038 |
| member-team-full | Bell unread badge · y | 37 | 34 | shots/member-team-full-dark-pair.png | drift | T-1038 |
| member-team-full | Bell unread badge · width | 8 | 18 | shots/member-team-full-dark-pair.png | drift | T-1038 |
| member-team-full | Bell unread badge · height | 8 | 18 | shots/member-team-full-dark-pair.png | drift | T-1038 |
| member-team-full | Bell unread badge · content | Unnumbered dot | Count 8 | shots/member-team-full-dark-pair.png | drift | T-1038 |
| member-team-full | Bell unread badge · font | No numeral | "DM Sans" | shots/member-team-full-dark-pair.png | drift | T-1038 |
| member-team-full | Bell unread badge · size | No numeral | 11px | shots/member-team-full-dark-pair.png | drift | T-1038 |
| member-team-full | Bell unread badge · weight | No numeral | 600 | shots/member-team-full-dark-pair.png | drift | T-1038 |
| member-team-full | Bell unread badge · line height | No numeral | 18px | shots/member-team-full-dark-pair.png | drift | T-1038 |
| member-team-full | Bell unread badge · ink | No numeral | rgb(24, 29, 25) | shots/member-team-full-dark-pair.png | drift | T-1038 |
| member-team-full | Bell unread badge · padding | No numeral | 0px 4px | shots/member-team-full-dark-pair.png | drift | T-1038 |
| member-team-full | Bell unread badge · ring | rgb(255, 255, 255) 0px 0px 0px 2px | rgb(28, 32, 38) 0px 0px 0px 2px | shots/member-team-full-dark-pair.png | drift | T-1038 |
| member-team-full | Bell unread badge · x | 1055.7 | 1068.1 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Bell unread badge · y | 37 | 34 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Bell unread badge · width | 8 | 18 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Bell unread badge · height | 8 | 18 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Bell unread badge · content | Unnumbered dot | Count 8 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Bell unread badge · font | No numeral | "DM Sans" | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Bell unread badge · size | No numeral | 11px | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Bell unread badge · weight | No numeral | 600 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Bell unread badge · line height | No numeral | 18px | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Bell unread badge · ink | No numeral | rgb(24, 29, 25) | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Bell unread badge · padding | No numeral | 0px 4px | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Rail order | Intelligence before Launch | Launch without Intelligence | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Access request | Ask for access button | Absent | shots/member-team-full-light-pair.png | not built yet | Deferred · No in-frame seat elevation request action |
| member-team-full | Identity | Large tinted music icon | Smaller neutral mark | shots/member-team-full-light-pair.png | drift | T-1037 |
| member-team-full | Tabs | Meetings | Right meeting card | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Chart | Tab | Organization card | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | People | Integrated role assignments | Separate tab | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | History | No tab | Separate tab | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Training | Matrix below roles | Separate Training tab | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Team health | Rings in sidebar | Leader and Meetings panels | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Responsibilities | Sidebar list | Separate tab | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Documents | No upper sidebar link | Dedicated panel | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Ministry glyph | 28px | 20px | shots/member-team-full-light-pair.png | drift | T-1037 |
| member-team-full | Rail mail icon | Third middle slot | Omitted for Member | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Manager actions | Present in Member preview | Suppressed for Member, retain role gate | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Main · x | 344.8 | 378.5 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Main · gap | 2px | normal | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Rail container · y | 325 | 364 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Rail container · height | 222 | 118 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Page title · x | 186 | 106 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Page title · y | 214.3 | 200.6 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Page title · height | 42 | 44 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Page title · weight | 500 | 400 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | First content surface · y | 368.8 | 362.6 | shots/member-team-full-light-pair.png | drift | T-1037 |
| member-team-full | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-team-full-dark-pair.png | drift | T-1038 |
| member-team-full | Overview control · x | 352.8 | 386.5 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Overview control · line height | 21.75px | 18px | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | People control · x | 445.1 | 478.8 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | People control · line height | 21.75px | 18px | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Meetings control · x | 520.1 | 553.8 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Meetings control · line height | 21.75px | 18px | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Tasks control · x | 611.5 | 645.2 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Tasks control · line height | 21.75px | 18px | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Ministries control · x | 677.1 | 710.8 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Ministries control · line height | 21.75px | 18px | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Wiki control · x | 771.8 | 805.5 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Wiki control · line height | 21.75px | 18px | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Launch control · y | 387 | 374 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Launch control icon · y | 398 | 385 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Documents control · y | 491 | 426 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Documents control icon · y | 502 | 437 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Send feedback control · padding | 1px 6px | 0px | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Guide control · padding | 1px 6px | 0px | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Light mode control · padding | 1px 6px | 0px | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Dark mode control · padding | 1px 6px | 0px | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Notifications control · x | 1026.7 | 1044.1 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Notifications control · padding | 1px 6px | 0px | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Notifications control icon · x | 1036.7 | 1054.1 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Ask Evry control · x | 1076.7 | 1094.1 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Account · x | 1206.2 | 1223.6 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Account · width | 194.8 | 177.4 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Account avatar · x | 1216.2 | 1233.6 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Roles surface · y | 368.8 | 362.6 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Roles surface · height | 409.3 | 426.7 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 1 · y | 466.5 | 460.3 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 1 · height | 63.1 | 68 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 1 · fill | rgb(255, 255, 255) | rgb(237, 240, 244) | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 1 · shadow | rgba(22, 30, 46, 0.075) 0px 0px 0px 1px inset | none | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 1 · padding | 12px | 12px 14px | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 1 avatar · x | 147 | 149 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 1 avatar · y | 482 | 478.3 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 1 avatar · fill | rgb(249, 228, 225) | rgb(237, 240, 244) | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 1 avatar · ink | rgb(130, 93, 87) | rgb(52, 56, 67) | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 1 avatar · line height | 17.4px | 16px | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 1 title · x | 191 | 193 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 1 title · y | 478.5 | 474.8 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 1 title · width | 230.4 | 311 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 1 title · gap | 8px | 6px | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 1 title icon · y | 481.6 | 477 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 1 title icon · width | 14 | 16 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 1 title icon · height | 14 | 16 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 1 detail · x | 191 | 193 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 1 detail · y | 498.8 | 495.1 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 1 detail · width | 230.4 | 311 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 1 detail · height | 18.8 | 18.6 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 1 detail · line height | 18.85px | 18.5714px | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 2 · y | 466.5 | 460.3 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 2 · height | 63.1 | 68 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 2 · fill | rgb(255, 255, 255) | rgb(237, 240, 244) | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 2 · shadow | rgba(22, 30, 46, 0.075) 0px 0px 0px 1px inset | none | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 2 · padding | 12px | 12px 14px | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 2 avatar · x | 540 | 542 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 2 avatar · y | 482 | 478.3 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 2 avatar · fill | rgb(230, 239, 249) | rgb(237, 240, 244) | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 2 avatar · ink | rgb(42, 98, 150) | rgb(52, 56, 67) | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 2 avatar · line height | 17.4px | 16px | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 2 title · x | 584 | 586 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 2 title · y | 478.5 | 474.8 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 2 title · width | 229.4 | 311 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 2 title · gap | normal | 6px | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 2 detail · x | 584 | 586 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 2 detail · y | 498.8 | 495.1 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 2 detail · width | 229.4 | 311 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 2 detail · height | 18.8 | 18.6 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 2 detail · line height | 18.85px | 18.5714px | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 3 · y | 539.6 | 538.3 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 3 · height | 63.1 | 68 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 3 · fill | rgb(255, 255, 255) | rgb(237, 240, 244) | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 3 · shadow | rgba(22, 30, 46, 0.075) 0px 0px 0px 1px inset | none | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 3 · padding | 12px | 12px 14px | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 3 avatar · x | 147 | 149 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 3 avatar · y | 555.2 | 556.3 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 3 avatar · fill | rgb(202, 251, 220) | rgb(237, 240, 244) | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 3 avatar · ink | rgb(11, 92, 56) | rgb(52, 56, 67) | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 3 avatar · line height | 17.4px | 16px | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 3 title · x | 191 | 193 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 3 title · y | 551.6 | 552.8 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 3 title · width | 230.4 | 311 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 3 title · gap | normal | 6px | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 3 detail · x | 191 | 193 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 3 detail · y | 571.9 | 573.1 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 3 detail · width | 230.4 | 311 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 3 detail · height | 18.8 | 18.6 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 3 detail · line height | 18.85px | 18.5714px | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 4 · y | 539.6 | 538.3 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 4 · height | 63.1 | 68 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 4 · fill | rgb(255, 255, 255) | rgb(237, 240, 244) | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 4 · shadow | rgba(22, 30, 46, 0.075) 0px 0px 0px 1px inset | none | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 4 · padding | 12px | 12px 14px | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 4 avatar · x | 540 | 542 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 4 avatar · y | 555.2 | 556.3 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 4 avatar · fill | rgb(255, 235, 214) | rgb(237, 240, 244) | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 4 avatar · ink | rgb(154, 74, 12) | rgb(52, 56, 67) | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 4 avatar · line height | 17.4px | 16px | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 4 title · x | 584 | 586 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 4 title · y | 551.6 | 552.8 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 4 title · width | 245 | 311 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 4 title · gap | normal | 6px | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 4 detail · x | 584 | 586 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 4 detail · y | 571.9 | 573.1 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 4 detail · width | 245 | 311 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 4 detail · height | 18.8 | 18.6 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 4 detail · line height | 18.85px | 18.5714px | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 5 · y | 612.8 | 616.3 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 5 · height | 63.1 | 68 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 5 · fill | rgb(255, 255, 255) | rgb(237, 240, 244) | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 5 · shadow | rgba(22, 30, 46, 0.075) 0px 0px 0px 1px inset | none | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 5 · padding | 12px | 12px 14px | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 5 avatar · x | 147 | 149 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 5 avatar · y | 628.3 | 634.3 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 5 avatar · fill | rgb(223, 240, 247) | rgb(237, 240, 244) | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 5 avatar · ink | rgb(76, 111, 124) | rgb(52, 56, 67) | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 5 avatar · line height | 17.4px | 16px | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 5 title · x | 191 | 193 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 5 title · y | 624.8 | 630.8 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 5 title · width | 230.4 | 311 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 5 title · gap | normal | 6px | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 5 detail · x | 191 | 193 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 5 detail · y | 645.1 | 651.1 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 5 detail · width | 230.4 | 311 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 5 detail · height | 18.8 | 18.6 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 5 detail · line height | 18.85px | 18.5714px | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 6 · y | 612.8 | 616.3 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 6 · height | 63.1 | 68 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 6 · fill | rgb(255, 255, 255) | rgb(237, 240, 244) | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 6 · shadow | rgba(22, 30, 46, 0.075) 0px 0px 0px 1px inset | none | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 6 · padding | 12px | 12px 14px | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 6 avatar · x | 540 | 542 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 6 avatar · y | 628.3 | 634.3 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 6 avatar · fill | rgb(255, 229, 233) | rgb(237, 240, 244) | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 6 avatar · ink | rgb(176, 42, 74) | rgb(52, 56, 67) | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 6 avatar · line height | 17.4px | 16px | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 6 title · x | 584 | 586 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 6 title · y | 624.8 | 630.8 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 6 title · width | 245 | 311 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 6 title · gap | normal | 6px | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 6 detail · x | 584 | 586 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 6 detail · y | 645.1 | 651.1 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 6 detail · width | 245 | 311 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 6 detail · height | 18.8 | 18.6 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 6 detail · line height | 18.85px | 18.5714px | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 7 · y | 685.9 | 694.3 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 7 · height | 65.1 | 68 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 7 · fill | rgb(255, 255, 255) | rgb(237, 240, 244) | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 7 · shadow | rgba(22, 30, 46, 0.075) 0px 0px 0px 1px inset | none | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 7 · padding | 12px | 12px 14px | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 7 avatar · x | 147 | 149 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 7 avatar · y | 702.5 | 712.3 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 7 avatar · line height | 17.4px | 16px | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 7 title · x | 191 | 193 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 7 title · y | 698.9 | 708.8 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 7 title · width | 230.4 | 311 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 7 title · gap | normal | 6px | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 7 detail · x | 191 | 193 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 7 detail · y | 719.2 | 729.1 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 7 detail · width | 230.4 | 311 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 7 detail · height | 18.8 | 18.6 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 7 detail · line height | 18.85px | 18.5714px | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 8 · y | 685.9 | 694.3 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 8 · height | 65.1 | 68 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 8 · padding | 12px | 12px 14px | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 8 avatar · x | 541 | 543 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 8 avatar · y | 702.5 | 712.3 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 8 avatar · fill | rgba(0, 0, 0, 0) | rgb(237, 240, 244) | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 8 avatar · border | 1px dashed rgba(22, 30, 46, 0.13) | 0px solid rgb(52, 56, 67) | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 8 avatar · ink | rgb(102, 108, 120) | rgb(52, 56, 67) | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 8 avatar icon · x | 550 | 551 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 8 avatar icon · y | 711.5 | 720.3 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 8 avatar icon · width | 14 | 16 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 8 avatar icon · height | 14 | 16 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 8 title · x | 585 | 587 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 8 title · y | 698.9 | 708.8 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 8 title · width | 260.5 | 309 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 8 title · gap | normal | 6px | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 8 detail · x | 585 | 587 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 8 detail · y | 719.2 | 729.1 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 8 detail · width | 260.5 | 309 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 8 detail · height | 18.8 | 18.6 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Role 8 detail · line height | 18.85px | 18.5714px | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Ministries · y | 184 | 170.3 | shots/member-team-full-light-pair.png | drift | T-1040 |
| member-team-full | Page title · width | 140.6 | 418 | shots/member-team-full-light-pair.png | drift | T-1038 |
| member-team-full | Responsibilities · x | 198.9 | 197.3 | shots/member-team-full-light-pair.png | drift | T-1037 |
| member-team-full | Responsibilities · y | 312 | 304.6 | shots/member-team-full-light-pair.png | drift | T-1037 |
| member-team-full | Responsibilities · width | 140 | 110.5 | shots/member-team-full-light-pair.png | drift | T-1037 |
| member-team-full | Responsibilities · height | 33.8 | 34 | shots/member-team-full-light-pair.png | drift | T-1037 |
| member-team-full | Meetings · x | 446.5 | 989 | shots/member-team-full-light-pair.png | drift | T-1037 |
| member-team-full | Meetings · y | 312 | 493.5 | shots/member-team-full-light-pair.png | drift | T-1037 |
| member-team-full | Meetings · width | 64.8 | 381 | shots/member-team-full-light-pair.png | drift | T-1037 |
| member-team-full | Meetings · height | 33.8 | 21.6 | shots/member-team-full-light-pair.png | drift | T-1037 |
| member-team-full | Meetings · ink | rgb(102, 108, 120) | rgb(24, 29, 25) | shots/member-team-full-light-pair.png | drift | T-1037 |
| member-team-full | Meetings · family | "DM Sans" | "DM Serif Text" | shots/member-team-full-light-pair.png | drift | T-1037 |
| member-team-full | Meetings · size | 15px | 18px | shots/member-team-full-light-pair.png | drift | T-1037 |
| member-team-full | Meetings · weight | 500 | 400 | shots/member-team-full-light-pair.png | drift | T-1037 |
| member-team-full | Meetings · line height | 21.75px | 21.6px | shots/member-team-full-light-pair.png | drift | T-1037 |
| member-team-full | Meetings · tracking | normal | -0.36px | shots/member-team-full-light-pair.png | drift | T-1037 |
| member-team-full | Meetings · padding | 0px 0px 12px | 0px | shots/member-team-full-light-pair.png | drift | T-1037 |
| member-team-full | Meetings · gap | 8px | normal | shots/member-team-full-light-pair.png | drift | T-1037 |
| member-team-full | Role 1 · fill | rgb(28, 32, 38) | rgb(33, 38, 45) | shots/member-team-full-dark-pair.png | drift | T-1040 |
| member-team-full | Role 1 · shadow | rgba(255, 255, 255, 0.07) 0px 0px 0px 1px inset | none | shots/member-team-full-dark-pair.png | drift | T-1040 |
| member-team-full | Role 1 avatar · fill | rgb(54, 35, 32) | rgb(33, 38, 45) | shots/member-team-full-dark-pair.png | drift | T-1040 |
| member-team-full | Role 1 avatar · ink | rgb(234, 198, 192) | rgb(205, 210, 218) | shots/member-team-full-dark-pair.png | drift | T-1040 |
| member-team-full | Role 1 title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-team-full-dark-pair.png | drift | T-1040 |
| member-team-full | Role 2 · fill | rgb(28, 32, 38) | rgb(33, 38, 45) | shots/member-team-full-dark-pair.png | drift | T-1040 |
| member-team-full | Role 2 · shadow | rgba(255, 255, 255, 0.07) 0px 0px 0px 1px inset | none | shots/member-team-full-dark-pair.png | drift | T-1040 |
| member-team-full | Role 2 avatar · fill | rgb(27, 41, 55) | rgb(33, 38, 45) | shots/member-team-full-dark-pair.png | drift | T-1040 |
| member-team-full | Role 2 avatar · ink | rgb(179, 207, 237) | rgb(205, 210, 218) | shots/member-team-full-dark-pair.png | drift | T-1040 |
| member-team-full | Role 2 title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-team-full-dark-pair.png | drift | T-1040 |
| member-team-full | Role 3 · fill | rgb(28, 32, 38) | rgb(33, 38, 45) | shots/member-team-full-dark-pair.png | drift | T-1040 |
| member-team-full | Role 3 · shadow | rgba(255, 255, 255, 0.07) 0px 0px 0px 1px inset | none | shots/member-team-full-dark-pair.png | drift | T-1040 |
| member-team-full | Role 3 avatar · fill | rgb(17, 49, 32) | rgb(33, 38, 45) | shots/member-team-full-dark-pair.png | drift | T-1040 |
| member-team-full | Role 3 avatar · ink | rgb(178, 247, 205) | rgb(205, 210, 218) | shots/member-team-full-dark-pair.png | drift | T-1040 |
| member-team-full | Role 3 title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-team-full-dark-pair.png | drift | T-1040 |
| member-team-full | Role 4 · fill | rgb(28, 32, 38) | rgb(33, 38, 45) | shots/member-team-full-dark-pair.png | drift | T-1040 |
| member-team-full | Role 4 · shadow | rgba(255, 255, 255, 0.07) 0px 0px 0px 1px inset | none | shots/member-team-full-dark-pair.png | drift | T-1040 |
| member-team-full | Role 4 avatar · fill | rgb(54, 36, 26) | rgb(33, 38, 45) | shots/member-team-full-dark-pair.png | drift | T-1040 |
| member-team-full | Role 4 avatar · ink | rgb(255, 198, 143) | rgb(205, 210, 218) | shots/member-team-full-dark-pair.png | drift | T-1040 |
| member-team-full | Role 4 title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-team-full-dark-pair.png | drift | T-1040 |
| member-team-full | Role 5 · fill | rgb(28, 32, 38) | rgb(33, 38, 45) | shots/member-team-full-dark-pair.png | drift | T-1040 |
| member-team-full | Role 5 · shadow | rgba(255, 255, 255, 0.07) 0px 0px 0px 1px inset | none | shots/member-team-full-dark-pair.png | drift | T-1040 |
| member-team-full | Role 5 avatar · fill | rgb(24, 44, 51) | rgb(33, 38, 45) | shots/member-team-full-dark-pair.png | drift | T-1040 |
| member-team-full | Role 5 avatar · ink | rgb(178, 210, 222) | rgb(205, 210, 218) | shots/member-team-full-dark-pair.png | drift | T-1040 |
| member-team-full | Role 5 title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-team-full-dark-pair.png | drift | T-1040 |
| member-team-full | Role 6 · fill | rgb(28, 32, 38) | rgb(33, 38, 45) | shots/member-team-full-dark-pair.png | drift | T-1040 |
| member-team-full | Role 6 · shadow | rgba(255, 255, 255, 0.07) 0px 0px 0px 1px inset | none | shots/member-team-full-dark-pair.png | drift | T-1040 |
| member-team-full | Role 6 avatar · fill | rgb(58, 29, 36) | rgb(33, 38, 45) | shots/member-team-full-dark-pair.png | drift | T-1040 |
| member-team-full | Role 6 avatar · ink | rgb(255, 169, 182) | rgb(205, 210, 218) | shots/member-team-full-dark-pair.png | drift | T-1040 |
| member-team-full | Role 6 title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-team-full-dark-pair.png | drift | T-1040 |
| member-team-full | Role 7 · fill | rgb(28, 32, 38) | rgb(33, 38, 45) | shots/member-team-full-dark-pair.png | drift | T-1040 |
| member-team-full | Role 7 · shadow | rgba(255, 255, 255, 0.07) 0px 0px 0px 1px inset | none | shots/member-team-full-dark-pair.png | drift | T-1040 |
| member-team-full | Role 7 title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-team-full-dark-pair.png | drift | T-1040 |
| member-team-full | Role 8 avatar · fill | rgba(0, 0, 0, 0) | rgb(33, 38, 45) | shots/member-team-full-dark-pair.png | drift | T-1040 |
| member-team-full | Role 8 avatar · border | 1px dashed rgba(255, 255, 255, 0.13) | 0px solid rgb(205, 210, 218) | shots/member-team-full-dark-pair.png | drift | T-1040 |
| member-team-full | Role 8 avatar · ink | rgb(138, 145, 158) | rgb(205, 210, 218) | shots/member-team-full-dark-pair.png | drift | T-1040 |
| member-team-full | Role 8 title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-team-full-dark-pair.png | drift | T-1040 |
| member-team-full | Meetings · ink | rgb(138, 145, 158) | rgb(238, 240, 244) | shots/member-team-full-dark-pair.png | drift | T-1037 |
| member-team-full | Offered badge | Offered after vocalist | No pending assignment status | shots/member-team-full-light-pair.png | not built yet | Deferred · Team tenure records start and end dates, no pending role offer |
| member-team-full | Offer detail | Offered suffix after name | Occupant name only | shots/member-team-full-light-pair.png | not built yet | Deferred · No pending role offer on team tenure |
| member-team-full | Role 1 training badge | Trained | No training result in role slot | shots/member-team-full-light-pair.png | wiring-only | T-1040 · `loadTraining(teamId)` programs and completions by person |
| member-team-full | Role 3 training badge | Trained | No training result in role slot | shots/member-team-full-light-pair.png | wiring-only | T-1040 · `loadTraining(teamId)` programs and completions by person |
| member-team-full | Role 4 training badge | 1 of 2 | No training result in role slot | shots/member-team-full-light-pair.png | wiring-only | T-1040 · `loadTraining(teamId)` programs and completions by person |
| member-team-full | Role 5 training badge | Trained | No training result in role slot | shots/member-team-full-light-pair.png | wiring-only | T-1040 · `loadTraining(teamId)` programs and completions by person |
| member-team-full | Role 6 training badge | 1 of 2 | No training result in role slot | shots/member-team-full-light-pair.png | wiring-only | T-1040 · `loadTraining(teamId)` programs and completions by person |
| member-team-full | Role 7 training badge | Trained | No training result in role slot | shots/member-team-full-light-pair.png | wiring-only | T-1040 · `loadTraining(teamId)` programs and completions by person |
| member-team-full | Open slot action | Fill at end of Sound tech | No edit affordance for Member, retain access rules | shots/member-team-full-light-pair.png | drift | T-1040 |
| team-full | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/team-full-light-pair.png | not built yet | Deferred · No page search target for this view |
| team-full | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/team-full-light-pair.png | not built yet | Deferred · No page search target for this view |
| team-full | Top action cluster · x | 968.7 | 1018.7 | shots/team-full-light-pair.png | not built yet | Deferred · No page search target for this view |
| team-full | Top action cluster · width | 227.5 | 177.5 | shots/team-full-light-pair.png | not built yet | Deferred · No page search target for this view |
| team-full | Team icon tile · y | 142.2 | 138.3 | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Team icon tile · width | 64 | 44 | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Team icon tile · height | 64 | 44 | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Team icon tile · fill | rgb(202, 251, 220) | rgb(237, 240, 244) | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Team icon tile · ink | rgb(11, 92, 56) | rgb(52, 56, 67) | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Team glyph · x | 124 | 118 | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Team glyph · y | 160.2 | 150.3 | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Team glyph · width | 28 | 20 | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Team glyph · height | 28 | 20 | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Team glyph · ink | rgb(11, 92, 56) | rgb(52, 56, 67) | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Title text · x | 186 | 166 | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Title text · y | 138.3 | 139.3 | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Title text · weight | 500 | 400 | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Team status · x | 338.6 | 106 | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Team status · y | 145.3 | 190.3 | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Team status · width | 81.1 | 76.1 | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Team status · height | 28 | 22 | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Team status · size | 13px | 12px | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Team status · line-height | 18.85px | 16px | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Team status row | Beside title | Before description on next line | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/team-full-dark-pair.png | not built yet | Deferred · No page search target for this view |
| team-full | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/team-full-dark-pair.png | not built yet | Deferred · No page search target for this view |
| team-full | Top action cluster · x | 968.7 | 1018.7 | shots/team-full-dark-pair.png | not built yet | Deferred · No page search target for this view |
| team-full | Top action cluster · width | 227.5 | 177.5 | shots/team-full-dark-pair.png | not built yet | Deferred · No page search target for this view |
| team-full | Team icon tile · y | 142.2 | 138.3 | shots/team-full-dark-pair.png | drift | T-1038 |
| team-full | Team icon tile · width | 64 | 44 | shots/team-full-dark-pair.png | drift | T-1038 |
| team-full | Team icon tile · height | 64 | 44 | shots/team-full-dark-pair.png | drift | T-1038 |
| team-full | Team icon tile · fill | rgb(17, 49, 32) | rgb(33, 38, 45) | shots/team-full-dark-pair.png | drift | T-1038 |
| team-full | Team icon tile · ink | rgb(178, 247, 205) | rgb(205, 210, 218) | shots/team-full-dark-pair.png | drift | T-1038 |
| team-full | Team glyph · x | 124 | 118 | shots/team-full-dark-pair.png | drift | T-1038 |
| team-full | Team glyph · y | 160.2 | 150.3 | shots/team-full-dark-pair.png | drift | T-1038 |
| team-full | Team glyph · width | 28 | 20 | shots/team-full-dark-pair.png | drift | T-1038 |
| team-full | Team glyph · height | 28 | 20 | shots/team-full-dark-pair.png | drift | T-1038 |
| team-full | Team glyph · ink | rgb(178, 247, 205) | rgb(205, 210, 218) | shots/team-full-dark-pair.png | drift | T-1038 |
| team-full | Title text · x | 186 | 166 | shots/team-full-dark-pair.png | drift | T-1038 |
| team-full | Title text · y | 138.3 | 139.3 | shots/team-full-dark-pair.png | drift | T-1038 |
| team-full | Title text · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/team-full-dark-pair.png | drift | T-1038 |
| team-full | Title text · weight | 500 | 400 | shots/team-full-dark-pair.png | drift | T-1038 |
| team-full | Team status · x | 338.6 | 106 | shots/team-full-dark-pair.png | drift | T-1038 |
| team-full | Team status · y | 145.3 | 190.3 | shots/team-full-dark-pair.png | drift | T-1038 |
| team-full | Team status · width | 81.1 | 76.1 | shots/team-full-dark-pair.png | drift | T-1038 |
| team-full | Team status · height | 28 | 22 | shots/team-full-dark-pair.png | drift | T-1038 |
| team-full | Team status · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/team-full-dark-pair.png | drift | T-1038 |
| team-full | Team status · size | 13px | 12px | shots/team-full-dark-pair.png | drift | T-1038 |
| team-full | Team status · line-height | 18.85px | 16px | shots/team-full-dark-pair.png | drift | T-1038 |
| team-full | Team status row | Beside title | Before description on next line | shots/team-full-dark-pair.png | drift | T-1038 |
| team-full | Bell unread badge · x | 1055.7 | 1050.7 | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Bell unread badge · y | 37 | 34 | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Bell unread badge · width | 8 | 18 | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Bell unread badge · height | 8 | 18 | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Bell unread badge · content | Unnumbered dot | Count 7 | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Bell unread badge · font | No numeral | "DM Sans" | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Bell unread badge · size | No numeral | 11px | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Bell unread badge · weight | No numeral | 600 | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Bell unread badge · line height | No numeral | 18px | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Bell unread badge · ink | No numeral | rgb(24, 29, 25) | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Bell unread badge · padding | No numeral | 0px 4px | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Messages position | Communication · third rail slot | Fourth Main link | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Rail order | Intelligence before Launch | Launch before Intelligence | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Identity | Large tinted music icon | Smaller neutral mark | shots/team-full-light-pair.png | drift | T-1037 |
| team-full | Leader | Inline below title | Separate right panel | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Tabs | Meetings | Right meeting card | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Chart | Tab | Organization card | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | People | Integrated role assignments | Separate tab | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | History | No tab | Separate tab | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Training | Matrix below roles | Separate Training tab | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Team health | Rings in sidebar | Leader and Meetings panels | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Responsibilities | Sidebar list | Separate tab | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Documents | No upper sidebar link | Dedicated panel | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Ministry glyph | 28px | 20px | shots/team-full-light-pair.png | drift | T-1037 |
| team-full | Main · x | 344.8 | 321.5 | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Main · width | 490.3 | 586.8 | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Main · gap | 2px | normal | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Rail container · y | 325 | 344.5 | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Rail container · height | 222 | 170 | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Page title · x | 186 | 106 | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Page title · height | 42 | 44 | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Page title · weight | 500 | 400 | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Breadcrumb chevron · y | 111.1 | 110.1 | shots/team-full-light-pair.png | drift | T-1037 |
| team-full | Breadcrumb chevron · width | 14 | 16 | shots/team-full-light-pair.png | drift | T-1037 |
| team-full | Breadcrumb chevron · height | 14 | 16 | shots/team-full-light-pair.png | drift | T-1037 |
| team-full | First content surface · y | 292.8 | 300.3 | shots/team-full-light-pair.png | drift | T-1037 |
| team-full | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/team-full-dark-pair.png | drift | T-1038 |
| team-full | Overview control · x | 352.8 | 329.5 | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Overview control · line height | 21.75px | 18px | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | People control · x | 445.1 | 421.9 | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | People control · line height | 21.75px | 18px | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Meetings control · x | 520.1 | 496.8 | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Meetings control · line height | 21.75px | 18px | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Tasks control · x | 611.5 | 684.7 | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Tasks control · line height | 21.75px | 18px | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Ministries control · x | 677.1 | 750.4 | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Ministries control · line height | 21.75px | 18px | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Wiki control · x | 771.8 | 845 | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Wiki control · line height | 21.75px | 18px | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Launch control · y | 387 | 354.5 | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Launch control icon · y | 398 | 365.5 | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Plant Intelligence control · y | 335 | 406.5 | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Plant Intelligence control icon · y | 346 | 417.5 | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Documents control · y | 491 | 458.5 | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Documents control icon · y | 502 | 469.5 | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Send feedback control · padding | 1px 6px | 0px | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Guide control · padding | 1px 6px | 0px | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Light mode control · padding | 1px 6px | 0px | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Dark mode control · padding | 1px 6px | 0px | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Notifications control · padding | 1px 6px | 0px | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Roles surface · y | 292.8 | 300.3 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Roles surface · height | 409.3 | 426.7 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 1 · y | 390.5 | 398 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 1 · height | 63.1 | 68 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 1 · fill | rgb(255, 255, 255) | rgb(237, 240, 244) | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 1 · shadow | rgba(22, 30, 46, 0.075) 0px 0px 0px 1px inset | none | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 1 · padding | 12px | 12px 14px | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 1 avatar · x | 147 | 149 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 1 avatar · y | 406 | 416 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 1 avatar · fill | rgb(249, 228, 225) | rgb(237, 240, 244) | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 1 avatar · ink | rgb(130, 93, 87) | rgb(52, 56, 67) | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 1 avatar · line height | 17.4px | 16px | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 1 title · x | 191 | 193 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 1 title · y | 402.5 | 412.5 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 1 title · width | 230.4 | 265 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 1 title · gap | 8px | 6px | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 1 title icon · y | 405.6 | 414.7 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 1 title icon · width | 14 | 16 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 1 title icon · height | 14 | 16 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 1 detail · x | 191 | 193 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 1 detail · y | 422.8 | 432.8 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 1 detail · width | 230.4 | 265 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 1 detail · height | 18.8 | 18.6 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 1 detail · line height | 18.85px | 18.5714px | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 2 · y | 390.5 | 398 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 2 · height | 63.1 | 68 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 2 · fill | rgb(255, 255, 255) | rgb(237, 240, 244) | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 2 · shadow | rgba(22, 30, 46, 0.075) 0px 0px 0px 1px inset | none | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 2 · padding | 12px | 12px 14px | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 2 avatar · x | 540 | 542 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 2 avatar · y | 406 | 416 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 2 avatar · fill | rgb(230, 239, 249) | rgb(237, 240, 244) | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 2 avatar · ink | rgb(42, 98, 150) | rgb(52, 56, 67) | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 2 avatar · line height | 17.4px | 16px | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 2 title · x | 584 | 586 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 2 title · y | 402.5 | 412.5 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 2 title · width | 229.4 | 265 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 2 title · gap | normal | 6px | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 2 detail · x | 584 | 586 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 2 detail · y | 422.8 | 432.8 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 2 detail · width | 229.4 | 265 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 2 detail · height | 18.8 | 18.6 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 2 detail · line height | 18.85px | 18.5714px | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 3 · y | 463.6 | 476 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 3 · height | 63.1 | 68 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 3 · fill | rgb(255, 255, 255) | rgb(237, 240, 244) | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 3 · shadow | rgba(22, 30, 46, 0.075) 0px 0px 0px 1px inset | none | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 3 · padding | 12px | 12px 14px | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 3 avatar · x | 147 | 149 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 3 avatar · y | 479.2 | 494 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 3 avatar · fill | rgb(202, 251, 220) | rgb(237, 240, 244) | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 3 avatar · ink | rgb(11, 92, 56) | rgb(52, 56, 67) | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 3 avatar · line height | 17.4px | 16px | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 3 title · x | 191 | 193 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 3 title · y | 475.6 | 490.5 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 3 title · width | 230.4 | 265 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 3 title · gap | normal | 6px | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 3 detail · x | 191 | 193 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 3 detail · y | 495.9 | 510.8 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 3 detail · width | 230.4 | 265 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 3 detail · height | 18.8 | 18.6 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 3 detail · line height | 18.85px | 18.5714px | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 4 · y | 463.6 | 476 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 4 · height | 63.1 | 68 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 4 · fill | rgb(255, 255, 255) | rgb(237, 240, 244) | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 4 · shadow | rgba(22, 30, 46, 0.075) 0px 0px 0px 1px inset | none | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 4 · padding | 12px | 12px 14px | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 4 avatar · x | 540 | 542 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 4 avatar · y | 479.2 | 494 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 4 avatar · fill | rgb(255, 235, 214) | rgb(237, 240, 244) | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 4 avatar · ink | rgb(154, 74, 12) | rgb(52, 56, 67) | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 4 avatar · line height | 17.4px | 16px | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 4 title · x | 584 | 586 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 4 title · y | 475.6 | 490.5 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 4 title · width | 245 | 265 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 4 title · gap | normal | 6px | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 4 detail · x | 584 | 586 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 4 detail · y | 495.9 | 510.8 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 4 detail · width | 245 | 265 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 4 detail · height | 18.8 | 18.6 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 4 detail · line height | 18.85px | 18.5714px | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 5 · y | 536.8 | 554 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 5 · height | 63.1 | 68 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 5 · fill | rgb(255, 255, 255) | rgb(237, 240, 244) | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 5 · shadow | rgba(22, 30, 46, 0.075) 0px 0px 0px 1px inset | none | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 5 · padding | 12px | 12px 14px | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 5 avatar · x | 147 | 149 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 5 avatar · y | 552.3 | 572 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 5 avatar · fill | rgb(223, 240, 247) | rgb(237, 240, 244) | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 5 avatar · ink | rgb(76, 111, 124) | rgb(52, 56, 67) | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 5 avatar · line height | 17.4px | 16px | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 5 title · x | 191 | 193 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 5 title · y | 548.8 | 568.5 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 5 title · width | 230.4 | 265 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 5 title · gap | normal | 6px | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 5 detail · x | 191 | 193 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 5 detail · y | 569.1 | 588.8 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 5 detail · width | 230.4 | 265 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 5 detail · height | 18.8 | 18.6 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 5 detail · line height | 18.85px | 18.5714px | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 6 · y | 536.8 | 554 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 6 · height | 63.1 | 68 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 6 · fill | rgb(255, 255, 255) | rgb(237, 240, 244) | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 6 · shadow | rgba(22, 30, 46, 0.075) 0px 0px 0px 1px inset | none | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 6 · padding | 12px | 12px 14px | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 6 avatar · x | 540 | 542 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 6 avatar · y | 552.3 | 572 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 6 avatar · fill | rgb(255, 229, 233) | rgb(237, 240, 244) | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 6 avatar · ink | rgb(176, 42, 74) | rgb(52, 56, 67) | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 6 avatar · line height | 17.4px | 16px | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 6 title · x | 584 | 586 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 6 title · y | 548.8 | 568.5 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 6 title · width | 245 | 265 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 6 title · gap | normal | 6px | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 6 detail · x | 584 | 586 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 6 detail · y | 569.1 | 588.8 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 6 detail · width | 245 | 265 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 6 detail · height | 18.8 | 18.6 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 6 detail · line height | 18.85px | 18.5714px | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 7 · y | 609.9 | 632 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 7 · height | 65.1 | 68 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 7 · fill | rgb(255, 255, 255) | rgb(237, 240, 244) | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 7 · shadow | rgba(22, 30, 46, 0.075) 0px 0px 0px 1px inset | none | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 7 · padding | 12px | 12px 14px | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 7 avatar · x | 147 | 149 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 7 avatar · y | 626.5 | 650 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 7 avatar · line height | 17.4px | 16px | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 7 title · x | 191 | 193 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 7 title · y | 622.9 | 646.5 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 7 title · width | 230.4 | 265 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 7 title · gap | normal | 6px | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 7 detail · x | 191 | 193 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 7 detail · y | 643.2 | 666.8 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 7 detail · width | 230.4 | 265 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 7 detail · height | 18.8 | 18.6 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 7 detail · line height | 18.85px | 18.5714px | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 8 · y | 609.9 | 632 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 8 · height | 65.1 | 68 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 8 · padding | 12px | 12px 14px | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 8 avatar · x | 541 | 543 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 8 avatar · y | 626.5 | 650 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 8 avatar · fill | rgba(0, 0, 0, 0) | rgb(237, 240, 244) | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 8 avatar · border | 1px dashed rgba(22, 30, 46, 0.13) | 0px solid rgb(52, 56, 67) | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 8 avatar · ink | rgb(102, 108, 120) | rgb(52, 56, 67) | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 8 avatar icon · x | 550 | 551 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 8 avatar icon · y | 635.5 | 658 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 8 avatar icon · width | 14 | 16 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 8 avatar icon · height | 14 | 16 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 8 title · x | 585 | 587 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 8 title · y | 622.9 | 646.5 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 8 title · width | 260.5 | 210.5 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 8 title · gap | normal | 6px | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 8 detail · x | 585 | 587 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 8 detail · y | 643.2 | 666.8 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 8 detail · width | 260.5 | 210.5 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 8 detail · height | 18.8 | 18.6 | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 8 detail · line height | 18.85px | 18.5714px | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Page title · width | 140.6 | 886.3 | shots/team-full-light-pair.png | drift | T-1038 |
| team-full | Plan team meeting · x | 1040.8 | 1098.4 | shots/team-full-light-pair.png | drift | T-1037 |
| team-full | Plan team meeting · y | 152.2 | 691 | shots/team-full-light-pair.png | drift | T-1037 |
| team-full | Plan team meeting · width | 193.7 | 162.3 | shots/team-full-light-pair.png | drift | T-1037 |
| team-full | Plan team meeting · height | 44 | 34 | shots/team-full-light-pair.png | drift | T-1037 |
| team-full | Plan team meeting · size | 15px | 13px | shots/team-full-light-pair.png | drift | T-1037 |
| team-full | Plan team meeting · line height | 21.75px | 18.5714px | shots/team-full-light-pair.png | drift | T-1037 |
| team-full | Plan team meeting · padding | 0px 18px | 0px 12px | shots/team-full-light-pair.png | drift | T-1037 |
| team-full | Plan team meeting icon · x | 1058.8 | 1110.4 | shots/team-full-light-pair.png | drift | T-1037 |
| team-full | Plan team meeting icon · y | 165.2 | 700 | shots/team-full-light-pair.png | drift | T-1037 |
| team-full | Plan team meeting icon · width | 18 | 16 | shots/team-full-light-pair.png | drift | T-1037 |
| team-full | Plan team meeting icon · height | 18 | 16 | shots/team-full-light-pair.png | drift | T-1037 |
| team-full | Add member · x | 1244.5 | 1190.5 | shots/team-full-light-pair.png | drift | T-1037 |
| team-full | Add member · y | 152.2 | 168.3 | shots/team-full-light-pair.png | drift | T-1037 |
| team-full | Add member icon · x | 1262.5 | 1208.5 | shots/team-full-light-pair.png | drift | T-1037 |
| team-full | Add member icon · y | 165.2 | 181.3 | shots/team-full-light-pair.png | drift | T-1037 |
| team-full | Responsibilities · x | 198.9 | 197.3 | shots/team-full-light-pair.png | drift | T-1037 |
| team-full | Responsibilities · y | 236 | 242.3 | shots/team-full-light-pair.png | drift | T-1037 |
| team-full | Responsibilities · width | 140 | 110.5 | shots/team-full-light-pair.png | drift | T-1037 |
| team-full | Responsibilities · height | 33.8 | 34 | shots/team-full-light-pair.png | drift | T-1037 |
| team-full | Meetings · x | 446.5 | 989 | shots/team-full-light-pair.png | drift | T-1037 |
| team-full | Meetings · y | 236 | 431.2 | shots/team-full-light-pair.png | drift | T-1037 |
| team-full | Meetings · width | 64.8 | 381 | shots/team-full-light-pair.png | drift | T-1037 |
| team-full | Meetings · height | 33.8 | 21.6 | shots/team-full-light-pair.png | drift | T-1037 |
| team-full | Meetings · ink | rgb(102, 108, 120) | rgb(24, 29, 25) | shots/team-full-light-pair.png | drift | T-1037 |
| team-full | Meetings · family | "DM Sans" | "DM Serif Text" | shots/team-full-light-pair.png | drift | T-1037 |
| team-full | Meetings · size | 15px | 18px | shots/team-full-light-pair.png | drift | T-1037 |
| team-full | Meetings · weight | 500 | 400 | shots/team-full-light-pair.png | drift | T-1037 |
| team-full | Meetings · line height | 21.75px | 21.6px | shots/team-full-light-pair.png | drift | T-1037 |
| team-full | Meetings · tracking | normal | -0.36px | shots/team-full-light-pair.png | drift | T-1037 |
| team-full | Meetings · padding | 0px 0px 12px | 0px | shots/team-full-light-pair.png | drift | T-1037 |
| team-full | Meetings · gap | 8px | normal | shots/team-full-light-pair.png | drift | T-1037 |
| team-full | Role · y | 319.8 | 327.3 | shots/team-full-light-pair.png | drift | T-1037 |
| team-full | Role · line height | 18.85px | 18.5714px | shots/team-full-light-pair.png | drift | T-1037 |
| team-full | Role icon · y | 328.8 | 336.3 | shots/team-full-light-pair.png | drift | T-1037 |
| team-full | Role 1 · fill | rgb(28, 32, 38) | rgb(33, 38, 45) | shots/team-full-dark-pair.png | drift | T-1040 |
| team-full | Role 1 · shadow | rgba(255, 255, 255, 0.07) 0px 0px 0px 1px inset | none | shots/team-full-dark-pair.png | drift | T-1040 |
| team-full | Role 1 avatar · fill | rgb(54, 35, 32) | rgb(33, 38, 45) | shots/team-full-dark-pair.png | drift | T-1040 |
| team-full | Role 1 avatar · ink | rgb(234, 198, 192) | rgb(205, 210, 218) | shots/team-full-dark-pair.png | drift | T-1040 |
| team-full | Role 1 title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/team-full-dark-pair.png | drift | T-1040 |
| team-full | Role 2 · fill | rgb(28, 32, 38) | rgb(33, 38, 45) | shots/team-full-dark-pair.png | drift | T-1040 |
| team-full | Role 2 · shadow | rgba(255, 255, 255, 0.07) 0px 0px 0px 1px inset | none | shots/team-full-dark-pair.png | drift | T-1040 |
| team-full | Role 2 avatar · fill | rgb(27, 41, 55) | rgb(33, 38, 45) | shots/team-full-dark-pair.png | drift | T-1040 |
| team-full | Role 2 avatar · ink | rgb(179, 207, 237) | rgb(205, 210, 218) | shots/team-full-dark-pair.png | drift | T-1040 |
| team-full | Role 2 title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/team-full-dark-pair.png | drift | T-1040 |
| team-full | Role 3 · fill | rgb(28, 32, 38) | rgb(33, 38, 45) | shots/team-full-dark-pair.png | drift | T-1040 |
| team-full | Role 3 · shadow | rgba(255, 255, 255, 0.07) 0px 0px 0px 1px inset | none | shots/team-full-dark-pair.png | drift | T-1040 |
| team-full | Role 3 avatar · fill | rgb(17, 49, 32) | rgb(33, 38, 45) | shots/team-full-dark-pair.png | drift | T-1040 |
| team-full | Role 3 avatar · ink | rgb(178, 247, 205) | rgb(205, 210, 218) | shots/team-full-dark-pair.png | drift | T-1040 |
| team-full | Role 3 title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/team-full-dark-pair.png | drift | T-1040 |
| team-full | Role 4 · fill | rgb(28, 32, 38) | rgb(33, 38, 45) | shots/team-full-dark-pair.png | drift | T-1040 |
| team-full | Role 4 · shadow | rgba(255, 255, 255, 0.07) 0px 0px 0px 1px inset | none | shots/team-full-dark-pair.png | drift | T-1040 |
| team-full | Role 4 avatar · fill | rgb(54, 36, 26) | rgb(33, 38, 45) | shots/team-full-dark-pair.png | drift | T-1040 |
| team-full | Role 4 avatar · ink | rgb(255, 198, 143) | rgb(205, 210, 218) | shots/team-full-dark-pair.png | drift | T-1040 |
| team-full | Role 4 title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/team-full-dark-pair.png | drift | T-1040 |
| team-full | Role 5 · fill | rgb(28, 32, 38) | rgb(33, 38, 45) | shots/team-full-dark-pair.png | drift | T-1040 |
| team-full | Role 5 · shadow | rgba(255, 255, 255, 0.07) 0px 0px 0px 1px inset | none | shots/team-full-dark-pair.png | drift | T-1040 |
| team-full | Role 5 avatar · fill | rgb(24, 44, 51) | rgb(33, 38, 45) | shots/team-full-dark-pair.png | drift | T-1040 |
| team-full | Role 5 avatar · ink | rgb(178, 210, 222) | rgb(205, 210, 218) | shots/team-full-dark-pair.png | drift | T-1040 |
| team-full | Role 5 title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/team-full-dark-pair.png | drift | T-1040 |
| team-full | Role 6 · fill | rgb(28, 32, 38) | rgb(33, 38, 45) | shots/team-full-dark-pair.png | drift | T-1040 |
| team-full | Role 6 · shadow | rgba(255, 255, 255, 0.07) 0px 0px 0px 1px inset | none | shots/team-full-dark-pair.png | drift | T-1040 |
| team-full | Role 6 avatar · fill | rgb(58, 29, 36) | rgb(33, 38, 45) | shots/team-full-dark-pair.png | drift | T-1040 |
| team-full | Role 6 avatar · ink | rgb(255, 169, 182) | rgb(205, 210, 218) | shots/team-full-dark-pair.png | drift | T-1040 |
| team-full | Role 6 title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/team-full-dark-pair.png | drift | T-1040 |
| team-full | Role 7 · fill | rgb(28, 32, 38) | rgb(33, 38, 45) | shots/team-full-dark-pair.png | drift | T-1040 |
| team-full | Role 7 · shadow | rgba(255, 255, 255, 0.07) 0px 0px 0px 1px inset | none | shots/team-full-dark-pair.png | drift | T-1040 |
| team-full | Role 7 title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/team-full-dark-pair.png | drift | T-1040 |
| team-full | Role 8 avatar · fill | rgba(0, 0, 0, 0) | rgb(33, 38, 45) | shots/team-full-dark-pair.png | drift | T-1040 |
| team-full | Role 8 avatar · border | 1px dashed rgba(255, 255, 255, 0.13) | 0px solid rgb(205, 210, 218) | shots/team-full-dark-pair.png | drift | T-1040 |
| team-full | Role 8 avatar · ink | rgb(138, 145, 158) | rgb(205, 210, 218) | shots/team-full-dark-pair.png | drift | T-1040 |
| team-full | Role 8 title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/team-full-dark-pair.png | drift | T-1040 |
| team-full | Meetings · ink | rgb(138, 145, 158) | rgb(238, 240, 244) | shots/team-full-dark-pair.png | drift | T-1037 |
| team-full | Offered badge | Offered after vocalist | No pending assignment status | shots/team-full-light-pair.png | not built yet | Deferred · Team tenure records start and end dates, no pending role offer |
| team-full | Offer detail | Offered suffix after name | Occupant name only | shots/team-full-light-pair.png | not built yet | Deferred · No pending role offer on team tenure |
| team-full | Role 1 training badge | Trained | No training result in role slot | shots/team-full-light-pair.png | wiring-only | T-1040 · `loadTraining(teamId)` programs and completions by person |
| team-full | Role 3 training badge | Trained | No training result in role slot | shots/team-full-light-pair.png | wiring-only | T-1040 · `loadTraining(teamId)` programs and completions by person |
| team-full | Role 4 training badge | 1 of 2 | No training result in role slot | shots/team-full-light-pair.png | wiring-only | T-1040 · `loadTraining(teamId)` programs and completions by person |
| team-full | Role 5 training badge | Trained | No training result in role slot | shots/team-full-light-pair.png | wiring-only | T-1040 · `loadTraining(teamId)` programs and completions by person |
| team-full | Role 6 training badge | 1 of 2 | No training result in role slot | shots/team-full-light-pair.png | wiring-only | T-1040 · `loadTraining(teamId)` programs and completions by person |
| team-full | Role 7 training badge | Trained | No training result in role slot | shots/team-full-light-pair.png | wiring-only | T-1040 · `loadTraining(teamId)` programs and completions by person |
| team-full | Role 1 menu | No trailing ellipsis | 34 × 34 More button | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 2 menu | No trailing ellipsis | 34 × 34 More button | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 3 menu | No trailing ellipsis | 34 × 34 More button | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 4 menu | No trailing ellipsis | 34 × 34 More button | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 5 menu | No trailing ellipsis | 34 × 34 More button | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 6 menu | No trailing ellipsis | 34 × 34 More button | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 7 menu | No trailing ellipsis | 34 × 34 More button | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Role 8 menu | No trailing ellipsis | 34 × 34 More button | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Change leader | No direct header action | Left of Add member | shots/team-full-light-pair.png | drift | T-1040 |
| team-full | Fill · x | 857.5 | 809.5 | shots/team-full-light-pair.png | drift | T-1037 |
| team-full | Fill · y | 625.5 | 649 | shots/team-full-light-pair.png | drift | T-1037 |
| team-full | Fill · line height | 18.85px | 18.5714px | shots/team-full-light-pair.png | drift | T-1037 |
| tagged | Bell unread badge · x | 1055.7 | 1050.7 | shots/tagged-dark-pair.png | drift | T-1038 |
| tagged | Bell unread badge · y | 37 | 34 | shots/tagged-dark-pair.png | drift | T-1038 |
| tagged | Bell unread badge · width | 8 | 18 | shots/tagged-dark-pair.png | drift | T-1038 |
| tagged | Bell unread badge · height | 8 | 18 | shots/tagged-dark-pair.png | drift | T-1038 |
| tagged | Bell unread badge · content | Unnumbered dot | Count 8 | shots/tagged-dark-pair.png | drift | T-1038 |
| tagged | Bell unread badge · font | No numeral | "DM Sans" | shots/tagged-dark-pair.png | drift | T-1038 |
| tagged | Bell unread badge · size | No numeral | 11px | shots/tagged-dark-pair.png | drift | T-1038 |
| tagged | Bell unread badge · weight | No numeral | 600 | shots/tagged-dark-pair.png | drift | T-1038 |
| tagged | Bell unread badge · line height | No numeral | 18px | shots/tagged-dark-pair.png | drift | T-1038 |
| tagged | Bell unread badge · ink | No numeral | rgb(24, 29, 25) | shots/tagged-dark-pair.png | drift | T-1038 |
| tagged | Bell unread badge · padding | No numeral | 0px 4px | shots/tagged-dark-pair.png | drift | T-1038 |
| tagged | Bell unread badge · ring | rgb(255, 255, 255) 0px 0px 0px 2px | rgb(28, 32, 38) 0px 0px 0px 2px | shots/tagged-dark-pair.png | drift | T-1038 |
| tagged | Body 1 · row · y | 659.9 | 398.9 | shots/tagged-dark-pair.png | drift | T-1040 |
| tagged | Body 1 · row · height | 70.1 | 66.9 | shots/tagged-dark-pair.png | drift | T-1040 |
| tagged | Body 1 · Person cell · x | 183 | 135 | shots/tagged-dark-pair.png | drift | T-1040 |
| tagged | Body 1 · Person cell · width | 271.9 | 414.4 | shots/tagged-dark-pair.png | drift | T-1040 |
| tagged | Body 1 · identity group · x | 197 | 149 | shots/tagged-dark-pair.png | drift | T-1040 |
| tagged | Body 1 · identity group · y | 673.9 | 412.9 | shots/tagged-dark-pair.png | drift | T-1040 |
| tagged | Body 1 · identity group · width | 243.9 | 386.4 | shots/tagged-dark-pair.png | drift | T-1040 |
| tagged | Body 1 · identity group · height | 41.1 | 38.9 | shots/tagged-dark-pair.png | drift | T-1040 |
| tagged | Body 1 · initials · x | 197 | 149 | shots/tagged-dark-pair.png | drift | T-1037 |
| tagged | Body 1 · initials · y | 678.4 | 416.3 | shots/tagged-dark-pair.png | drift | T-1037 |
| tagged | Body 1 · initials · fill | rgb(27, 41, 55) | rgb(33, 38, 45) | shots/tagged-dark-pair.png | drift | T-1037 |
| tagged | Body 1 · initials · ink | rgb(179, 207, 237) | rgb(205, 210, 218) | shots/tagged-dark-pair.png | drift | T-1037 |
| tagged | Body 1 · initials · line height | 17.4px | 16px | shots/tagged-dark-pair.png | drift | T-1037 |
| tagged | Body 1 · name · x | 241 | 193 | shots/tagged-dark-pair.png | drift | T-1037 |
| tagged | Body 1 · name · y | 673.9 | 413.9 | shots/tagged-dark-pair.png | drift | T-1037 |
| tagged | Body 1 · name · height | 20.3 | 18 | shots/tagged-dark-pair.png | drift | T-1037 |
| tagged | Body 1 · name · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/tagged-dark-pair.png | drift | T-1037 |
| tagged | Body 1 · name · weight | 500 | 600 | shots/tagged-dark-pair.png | drift | T-1037 |
| tagged | Body 1 · secondary line · x | 241 | 193 | shots/tagged-dark-pair.png | drift | T-1037 |
| tagged | Body 1 · secondary line · y | 696.2 | 433.2 | shots/tagged-dark-pair.png | drift | T-1037 |
| tagged | Body 1 · secondary line · height | 18.8 | 18.6 | shots/tagged-dark-pair.png | drift | T-1037 |
| tagged | Body 1 · secondary line · line height | 18.85px | 18.5714px | shots/tagged-dark-pair.png | drift | T-1037 |
| tagged | Body 1 · space above secondary line | 2px | 0px | shots/tagged-dark-pair.png | drift | T-1040 |
| tagged | Body 1 · Stage cell · x | 454.9 | 549.4 | shots/tagged-dark-pair.png | drift | T-1040 |
| tagged | Body 1 · Stage cell · width | 166.1 | 191.7 | shots/tagged-dark-pair.png | drift | T-1040 |
| tagged | Body 1 · stage chip · x | 468.9 | 563.4 | shots/tagged-dark-pair.png | drift | T-1037 |
| tagged | Body 1 · stage chip · y | 681.4 | 419.3 | shots/tagged-dark-pair.png | drift | T-1037 |
| tagged | Body 1 · stage chip · line height | 17.4px | 16px | shots/tagged-dark-pair.png | drift | T-1037 |
| tagged | Commitment body cell · x | No column | 741 | shots/tagged-dark-pair.png | drift | T-1040 |
| tagged | Commitment body cell · width | No column | 175.7 | shots/tagged-dark-pair.png | drift | T-1040 |
| tagged | Commitment body cell · ink | No column | rgb(138, 145, 158) | shots/tagged-dark-pair.png | drift | T-1040 |
| tagged | Adult or child body cell · x | No column | 916.7 | shots/tagged-dark-pair.png | drift | T-1040 |
| tagged | Adult or child body cell · width | No column | 175.7 | shots/tagged-dark-pair.png | drift | T-1040 |
| tagged | Adult or child body cell · ink | No column | rgb(138, 145, 158) | shots/tagged-dark-pair.png | drift | T-1040 |
| tagged | Source body cell · x | No column | 1092.4 | shots/tagged-dark-pair.png | drift | T-1040 |
| tagged | Source body cell · width | No column | 107.7 | shots/tagged-dark-pair.png | drift | T-1040 |
| tagged | Source body cell · ink | No column | rgb(238, 240, 244) | shots/tagged-dark-pair.png | drift | T-1040 |
| tagged | Added body cell · x | No column | 1200.1 | shots/tagged-dark-pair.png | drift | T-1040 |
| tagged | Added body cell · width | No column | 169.9 | shots/tagged-dark-pair.png | drift | T-1040 |
| tagged | Added body cell · ink | No column | rgb(238, 240, 244) | shots/tagged-dark-pair.png | drift | T-1040 |
| tagged | Body 1 · rule below record | 1px between records | No bottom rule on sole result | shots/tagged-dark-pair.png | drift | T-1040 |
| tagged | Bell unread badge · x | 1055.7 | 1050.7 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Bell unread badge · y | 37 | 34 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Bell unread badge · width | 8 | 18 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Bell unread badge · height | 8 | 18 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Bell unread badge · content | Unnumbered dot | Count 8 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Bell unread badge · font | No numeral | "DM Sans" | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Bell unread badge · size | No numeral | 11px | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Bell unread badge · weight | No numeral | 600 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Bell unread badge · line height | No numeral | 18px | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Bell unread badge · ink | No numeral | rgb(24, 29, 25) | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Bell unread badge · padding | No numeral | 0px 4px | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Body 1 · row · y | 659.9 | 398.9 | shots/tagged-light-pair.png | drift | T-1040 |
| tagged | Body 1 · row · height | 70.1 | 66.9 | shots/tagged-light-pair.png | drift | T-1040 |
| tagged | Body 1 · Person cell · x | 183 | 135 | shots/tagged-light-pair.png | drift | T-1040 |
| tagged | Body 1 · Person cell · width | 271.9 | 414.4 | shots/tagged-light-pair.png | drift | T-1040 |
| tagged | Body 1 · identity group · x | 197 | 149 | shots/tagged-light-pair.png | drift | T-1040 |
| tagged | Body 1 · identity group · y | 673.9 | 412.9 | shots/tagged-light-pair.png | drift | T-1040 |
| tagged | Body 1 · identity group · width | 243.9 | 386.4 | shots/tagged-light-pair.png | drift | T-1040 |
| tagged | Body 1 · identity group · height | 41.1 | 38.9 | shots/tagged-light-pair.png | drift | T-1040 |
| tagged | Body 1 · initials · x | 197 | 149 | shots/tagged-light-pair.png | drift | T-1037 |
| tagged | Body 1 · initials · y | 678.4 | 416.3 | shots/tagged-light-pair.png | drift | T-1037 |
| tagged | Body 1 · initials · fill | rgb(230, 239, 249) | rgb(237, 240, 244) | shots/tagged-light-pair.png | drift | T-1037 |
| tagged | Body 1 · initials · ink | rgb(42, 98, 150) | rgb(52, 56, 67) | shots/tagged-light-pair.png | drift | T-1037 |
| tagged | Body 1 · initials · line height | 17.4px | 16px | shots/tagged-light-pair.png | drift | T-1037 |
| tagged | Body 1 · name · x | 241 | 193 | shots/tagged-light-pair.png | drift | T-1037 |
| tagged | Body 1 · name · y | 673.9 | 413.9 | shots/tagged-light-pair.png | drift | T-1037 |
| tagged | Body 1 · name · height | 20.3 | 18 | shots/tagged-light-pair.png | drift | T-1037 |
| tagged | Body 1 · name · weight | 500 | 600 | shots/tagged-light-pair.png | drift | T-1037 |
| tagged | Body 1 · secondary line · x | 241 | 193 | shots/tagged-light-pair.png | drift | T-1037 |
| tagged | Body 1 · secondary line · y | 696.2 | 433.2 | shots/tagged-light-pair.png | drift | T-1037 |
| tagged | Body 1 · secondary line · height | 18.8 | 18.6 | shots/tagged-light-pair.png | drift | T-1037 |
| tagged | Body 1 · secondary line · line height | 18.85px | 18.5714px | shots/tagged-light-pair.png | drift | T-1037 |
| tagged | Body 1 · space above secondary line | 2px | 0px | shots/tagged-light-pair.png | drift | T-1040 |
| tagged | Body 1 · Stage cell · x | 454.9 | 549.4 | shots/tagged-light-pair.png | drift | T-1040 |
| tagged | Body 1 · Stage cell · width | 166.1 | 191.7 | shots/tagged-light-pair.png | drift | T-1040 |
| tagged | Body 1 · stage chip · x | 468.9 | 563.4 | shots/tagged-light-pair.png | drift | T-1037 |
| tagged | Body 1 · stage chip · y | 681.4 | 419.3 | shots/tagged-light-pair.png | drift | T-1037 |
| tagged | Body 1 · stage chip · line height | 17.4px | 16px | shots/tagged-light-pair.png | drift | T-1037 |
| tagged | Commitment body cell · x | No column | 741 | shots/tagged-light-pair.png | drift | T-1040 |
| tagged | Commitment body cell · width | No column | 175.7 | shots/tagged-light-pair.png | drift | T-1040 |
| tagged | Commitment body cell · ink | No column | rgb(102, 108, 120) | shots/tagged-light-pair.png | drift | T-1040 |
| tagged | Adult or child body cell · x | No column | 916.7 | shots/tagged-light-pair.png | drift | T-1040 |
| tagged | Adult or child body cell · width | No column | 175.7 | shots/tagged-light-pair.png | drift | T-1040 |
| tagged | Adult or child body cell · ink | No column | rgb(102, 108, 120) | shots/tagged-light-pair.png | drift | T-1040 |
| tagged | Source body cell · x | No column | 1092.4 | shots/tagged-light-pair.png | drift | T-1040 |
| tagged | Source body cell · width | No column | 107.7 | shots/tagged-light-pair.png | drift | T-1040 |
| tagged | Source body cell · ink | No column | rgb(24, 29, 25) | shots/tagged-light-pair.png | drift | T-1040 |
| tagged | Added body cell · x | No column | 1200.1 | shots/tagged-light-pair.png | drift | T-1040 |
| tagged | Added body cell · width | No column | 169.9 | shots/tagged-light-pair.png | drift | T-1040 |
| tagged | Added body cell · ink | No column | rgb(24, 29, 25) | shots/tagged-light-pair.png | drift | T-1040 |
| tagged | Body 1 · rule below record | 1px between records | No bottom rule on sole result | shots/tagged-light-pair.png | drift | T-1040 |
| tagged | Messages position | Communication · third rail slot | Fourth Main link | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Rail order | Intelligence before Launch | Launch before Intelligence | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Summary card | Four statistics across 848.7px | Absent above filters | shots/tagged-light-pair.png | drift | T-1037 |
| tagged | All people | Large total at top left | Only pager shows total | shots/tagged-light-pair.png | wiring-only | T-1040 · `peopleReader.listPeople` total |
| tagged | Monthly additions | Green change chip | Missing | shots/tagged-light-pair.png | wiring-only | T-1040 · `plantPerson` `createdAt` in `listPeople` pages |
| tagged | Core group | Green headline count | Only in pipeline or filtered list | shots/tagged-light-pair.png | wiring-only | T-1040 · `listPeople` stages=core_group total |
| tagged | Core group benchmark | Change of 9 beside a target of 50 | No corresponding stage benchmark | shots/tagged-light-pair.png | not built yet | Deferred · No target for the core_group stage population |
| tagged | Following up | Stage total | Only in board | shots/tagged-light-pair.png | wiring-only | T-1040 · `getPipelineData` groups[].total |
| tagged | Overdue count | Red submetric | Only individual warnings | shots/tagged-light-pair.png | wiring-only | T-1040 · `pipelineCard.activeParentDuties` warning |
| tagged | No contact | 14-day count | No total | shots/tagged-light-pair.png | wiring-only | T-1040 · `plantFacts.contact` people[].`lastContactedAt` and `recentDays` |
| tagged | Stage strip | Seven proportional colored runs | Absent | shots/tagged-light-pair.png | wiring-only | T-1040 · `listPeopleRequest.stages` and `peoplePage.total` for each stage |
| tagged | Stage legend | Colored dots and totals | Absent | shots/tagged-light-pair.png | wiring-only | T-1040 · `listPeople` filtered totals |
| tagged | Ready to talk | Green recommendation with avatars and Plan interviews | No equivalent | shots/tagged-light-pair.png | not built yet | Deferred · No matching three-visit interview recommendation or batch planner in People |
| tagged | Directory surface | Second row under summary | First card below title | shots/tagged-light-pair.png | drift | T-1037 |
| tagged | Additional filters | Single plus Filter | Individual controls | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Stage Any filter · y | 555 | 247.3 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Stage filter icon · y | 567 | 259.3 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Stage filter value · y | 564.9 | 257.2 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Source Any filter · x | 758.9 | 601.4 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Source Any filter · y | 555 | 247.3 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Source filter value · x | 827.1 | 669.6 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Source filter value · y | 564.9 | 257.2 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Filter row · y | 553 | 245.3 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Filter row · height | 44 | 98 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Directory search icon · y | 566 | 258.3 | shots/tagged-light-pair.png | drift | T-1037 |
| tagged | View switch container · x | 1128.5 | 135 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | View switch container · y | 554 | 301.3 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | View switch container · width | 185.5 | 276.6 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | List glyph | Three outlined rows | Bulleted list | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Pipeline glyph | Four-square grid | Kanban board | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Cards glyph | No Cards option | Four-square grid | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | More filters icon | 16 × 16 plus at [890, 567] | Absent | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Adult or child · Any placement | No dedicated chip | 149.2 × 40 at (720.5, 247.3) | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Commitment · Any placement | No dedicated chip | 148.7 × 40 at (881.7, 247.3) | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Retired · Hidden placement | No dedicated chip | 129.7 × 40 at (1042.3, 247.3) | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Search surface · y | 553 | 245.3 | shots/tagged-light-pair.png | drift | T-1037 |
| tagged | Search input · y | 563.9 | 245.3 | shots/tagged-light-pair.png | drift | T-1037 |
| tagged | Search input · height | 22.3 | 44 | shots/tagged-light-pair.png | drift | T-1037 |
| tagged | Search input · padding | 1px 2px | 0px | shots/tagged-light-pair.png | drift | T-1037 |
| tagged | Directory card · y | 526 | 218.3 | shots/tagged-light-pair.png | drift | T-1037 |
| tagged | Directory card · gap | normal | 24px | shots/tagged-light-pair.png | drift | T-1037 |
| tagged | Stage Any filter · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/tagged-dark-pair.png | drift | T-1038 |
| tagged | Stage filter icon · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/tagged-dark-pair.png | drift | T-1038 |
| tagged | Source Any filter · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/tagged-dark-pair.png | drift | T-1038 |
| tagged | Age filter | No dedicated button | Adult or child visible | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Commitment filter | No dedicated button | Visible to manager | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | View switch | Two choices | Cards between List and Pipeline | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Download | Icon on toolbar right | Export CSV in header for managers | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Selection | Checkbox column | No row selectors | shots/tagged-light-pair.png | not built yet | Deferred · No People bulk selection workflow |
| tagged | Last contact column | Date or absent-contact status | Missing | shots/tagged-light-pair.png | wiring-only | T-1040 · `plantFacts.contact.people`[].`lastContactedAt` |
| tagged | Vision meetings column | Count plus green dots | Missing | shots/tagged-light-pair.png | wiring-only | T-1040 · meeting attendance records by person and meeting type |
| tagged | Ministry column | Team names | Missing | shots/tagged-light-pair.png | wiring-only | T-1040 · teams `personTeamCounts` and `teamNames` |
| tagged | Tags column | Colored chips | Missing | shots/tagged-light-pair.png | wiring-only | T-1040 · `personTagsResult.tags` |
| tagged | Row affordance | Right chevron | Name link only | shots/tagged-light-pair.png | drift | T-1040 |
| tagged | Source column | No dedicated column | Visible | shots/tagged-light-pair.png | drift | T-1040 |
| tagged | Added column | No dedicated column | Visible | shots/tagged-light-pair.png | drift | T-1040 |
| tagged | Retired filter | Behind extra filters | Dedicated button | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Adult or child column | Absent | Between Commitment and Source | shots/tagged-light-pair.png | drift | T-1040 |
| tagged | Additional column | No commitment column | Commitment between Stage and age | shots/tagged-light-pair.png | drift | T-1040 |
| tagged | Main · x | 344.8 | 296.5 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Main · width | 490.3 | 586.8 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Main · gap | 2px | normal | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Rail container · y | 325 | 344.5 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Rail container · height | 222 | 170 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Page title · weight | 500 | 400 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/tagged-dark-pair.png | drift | T-1038 |
| tagged | Overview control · x | 352.8 | 304.5 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Overview control · line height | 21.75px | 18px | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | People control · x | 445.1 | 396.9 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | People control · line height | 21.75px | 18px | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Meetings control · x | 520.1 | 471.8 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Meetings control · line height | 21.75px | 18px | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Tasks control · x | 611.5 | 659.7 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Tasks control · line height | 21.75px | 18px | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Ministries control · x | 677.1 | 725.4 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Ministries control · line height | 21.75px | 18px | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Wiki control · x | 771.8 | 820 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Wiki control · line height | 21.75px | 18px | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Launch control · y | 387 | 354.5 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Launch control icon · y | 398 | 365.5 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Plant Intelligence control · y | 335 | 406.5 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Plant Intelligence control icon · y | 346 | 417.5 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Documents control · y | 491 | 458.5 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Documents control icon · y | 502 | 469.5 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Send feedback control · padding | 1px 6px | 0px | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Guide control · padding | 1px 6px | 0px | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Light mode control · padding | 1px 6px | 0px | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Dark mode control · padding | 1px 6px | 0px | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Notifications control · padding | 1px 6px | 0px | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Search control · padding | 1px 6px | 0px | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Tag chip · x | 601.4 | 1184 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Tag chip · y | 555 | 247.3 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Tag chip · width | 145.5 | 149.7 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Tag chip · padding | 0px 14px | 0px 6px 0px 14px | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Tag chip icon · x | 718.9 | 1302.7 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Tag chip icon · y | 568 | 259.3 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Tag chip icon · width | 14 | 16 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Tag chip icon · height | 14 | 16 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Tag chip icon · ink | rgb(154, 74, 12) | rgb(52, 56, 67) | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Tag value · x | 646.1 | 1228.8 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Tag value · y | 564.9 | 257.2 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Tag value · width | 64.8 | 57 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | Page title · width | 332.9 | 819.8 | shots/tagged-light-pair.png | drift | T-1038 |
| tagged | List · x | 1132.5 | 139 | shots/tagged-light-pair.png | drift | T-1037 |
| tagged | List · y | 558 | 305.3 | shots/tagged-light-pair.png | drift | T-1037 |
| tagged | List icon · x | 1146.5 | 153 | shots/tagged-light-pair.png | drift | T-1037 |
| tagged | List icon · y | 567 | 314.3 | shots/tagged-light-pair.png | drift | T-1037 |
| tagged | Pipeline · x | 1208.1 | 305.7 | shots/tagged-light-pair.png | drift | T-1037 |
| tagged | Pipeline · y | 558 | 305.3 | shots/tagged-light-pair.png | drift | T-1037 |
| tagged | Pipeline icon · x | 1222.1 | 319.7 | shots/tagged-light-pair.png | drift | T-1037 |
| tagged | Pipeline icon · y | 567 | 314.3 | shots/tagged-light-pair.png | drift | T-1037 |
| tagged | Person · x | 183 | 135 | shots/tagged-light-pair.png | drift | T-1040 |
| tagged | Person · y | 621 | 367.3 | shots/tagged-light-pair.png | drift | T-1040 |
| tagged | Person · width | 271.9 | 414.4 | shots/tagged-light-pair.png | drift | T-1040 |
| tagged | Person · height | 38.8 | 31.6 | shots/tagged-light-pair.png | drift | T-1040 |
| tagged | Person · line height | 18.85px | 18.5714px | shots/tagged-light-pair.png | drift | T-1040 |
| tagged | Tag chip icon · ink | rgb(255, 198, 143) | rgb(205, 210, 218) | shots/tagged-dark-pair.png | drift | T-1038 |
| tagged | Applied tag identity | Tag followed by name | Tag followed by literal Selected | shots/tagged-light-pair.png | wiring-only | T-1040 · personFields.listTags returns names for query.tags IDs |
| tagged | View switch | Right of chips on first line | Wraps to left of second line | shots/tagged-light-pair.png | drift | T-1038 |
| csv-check | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/csv-check-light-pair.png | not built yet | Deferred · No page search target for this view |
| csv-check | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/csv-check-light-pair.png | not built yet | Deferred · No page search target for this view |
| csv-check | Top action cluster · x | 968.7 | 1018.7 | shots/csv-check-light-pair.png | not built yet | Deferred · No page search target for this view |
| csv-check | Top action cluster · width | 227.5 | 177.5 | shots/csv-check-light-pair.png | not built yet | Deferred · No page search target for this view |
| csv-check | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/csv-check-dark-pair.png | not built yet | Deferred · No page search target for this view |
| csv-check | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/csv-check-dark-pair.png | not built yet | Deferred · No page search target for this view |
| csv-check | Top action cluster · x | 968.7 | 1018.7 | shots/csv-check-dark-pair.png | not built yet | Deferred · No page search target for this view |
| csv-check | Top action cluster · width | 227.5 | 177.5 | shots/csv-check-dark-pair.png | not built yet | Deferred · No page search target for this view |
| csv-check | Bell unread badge · x | 1055.7 | 1050.7 | shots/csv-check-dark-pair.png | drift | T-1038 |
| csv-check | Bell unread badge · y | 37 | 34 | shots/csv-check-dark-pair.png | drift | T-1038 |
| csv-check | Bell unread badge · width | 8 | 18 | shots/csv-check-dark-pair.png | drift | T-1038 |
| csv-check | Bell unread badge · height | 8 | 18 | shots/csv-check-dark-pair.png | drift | T-1038 |
| csv-check | Bell unread badge · content | Unnumbered dot | Count 8 | shots/csv-check-dark-pair.png | drift | T-1038 |
| csv-check | Bell unread badge · font | No numeral | "DM Sans" | shots/csv-check-dark-pair.png | drift | T-1038 |
| csv-check | Bell unread badge · size | No numeral | 11px | shots/csv-check-dark-pair.png | drift | T-1038 |
| csv-check | Bell unread badge · weight | No numeral | 600 | shots/csv-check-dark-pair.png | drift | T-1038 |
| csv-check | Bell unread badge · line height | No numeral | 18px | shots/csv-check-dark-pair.png | drift | T-1038 |
| csv-check | Bell unread badge · ink | No numeral | rgb(24, 29, 25) | shots/csv-check-dark-pair.png | drift | T-1038 |
| csv-check | Bell unread badge · padding | No numeral | 0px 4px | shots/csv-check-dark-pair.png | drift | T-1038 |
| csv-check | Bell unread badge · ring | rgb(255, 255, 255) 0px 0px 0px 2px | rgb(28, 32, 38) 0px 0px 0px 2px | shots/csv-check-dark-pair.png | drift | T-1038 |
| csv-check | Bell unread badge · x | 1055.7 | 1050.7 | shots/csv-check-light-pair.png | drift | T-1038 |
| csv-check | Bell unread badge · y | 37 | 34 | shots/csv-check-light-pair.png | drift | T-1038 |
| csv-check | Bell unread badge · width | 8 | 18 | shots/csv-check-light-pair.png | drift | T-1038 |
| csv-check | Bell unread badge · height | 8 | 18 | shots/csv-check-light-pair.png | drift | T-1038 |
| csv-check | Bell unread badge · content | Unnumbered dot | Count 8 | shots/csv-check-light-pair.png | drift | T-1038 |
| csv-check | Bell unread badge · font | No numeral | "DM Sans" | shots/csv-check-light-pair.png | drift | T-1038 |
| csv-check | Bell unread badge · size | No numeral | 11px | shots/csv-check-light-pair.png | drift | T-1038 |
| csv-check | Bell unread badge · weight | No numeral | 600 | shots/csv-check-light-pair.png | drift | T-1038 |
| csv-check | Bell unread badge · line height | No numeral | 18px | shots/csv-check-light-pair.png | drift | T-1038 |
| csv-check | Bell unread badge · ink | No numeral | rgb(24, 29, 25) | shots/csv-check-light-pair.png | drift | T-1038 |
| csv-check | Bell unread badge · padding | No numeral | 0px 4px | shots/csv-check-light-pair.png | drift | T-1038 |
| csv-check | Messages position | Communication · third rail slot | Fourth Main link | shots/csv-check-light-pair.png | drift | T-1038 |
| csv-check | Rail order | Intelligence before Launch | Launch before Intelligence | shots/csv-check-light-pair.png | drift | T-1038 |
| csv-check | File | Name and count | Name and short count line | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Header exit | Cancel | Choose another file | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Stepper | Match columns | Fixed header schema | shots/csv-check-light-pair.png | not built yet | Deferred · No arbitrary column mapping |
| csv-check | Review index | Step three | Step two | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Fourth tile | Empty rows | Rows in file | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Invalid rows | Errors segment | Need a fix | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Step marker corners | Round number markers | Rectangular steps with active fill | shots/csv-check-light-pair.png | drift | T-1037 |
| csv-check | Main · x | 344.8 | 321.5 | shots/csv-check-light-pair.png | drift | T-1038 |
| csv-check | Main · width | 490.3 | 586.8 | shots/csv-check-light-pair.png | drift | T-1038 |
| csv-check | Main · gap | 2px | normal | shots/csv-check-light-pair.png | drift | T-1038 |
| csv-check | Rail container · y | 325 | 344.5 | shots/csv-check-light-pair.png | drift | T-1038 |
| csv-check | Rail container · height | 222 | 170 | shots/csv-check-light-pair.png | drift | T-1038 |
| csv-check | Page title · weight | 500 | 400 | shots/csv-check-light-pair.png | drift | T-1038 |
| csv-check | Breadcrumb chevron · y | 111.1 | 110.1 | shots/csv-check-light-pair.png | drift | T-1037 |
| csv-check | Breadcrumb chevron · width | 14 | 16 | shots/csv-check-light-pair.png | drift | T-1037 |
| csv-check | Breadcrumb chevron · height | 14 | 16 | shots/csv-check-light-pair.png | drift | T-1037 |
| csv-check | First content surface · y | 316.6 | 318.6 | shots/csv-check-light-pair.png | drift | T-1037 |
| csv-check | First content surface · width | 308.3 | 311.3 | shots/csv-check-light-pair.png | drift | T-1037 |
| csv-check | First content surface · height | 139.1 | 138.9 | shots/csv-check-light-pair.png | drift | T-1037 |
| csv-check | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/csv-check-dark-pair.png | drift | T-1038 |
| csv-check | Overview control · x | 352.8 | 329.5 | shots/csv-check-light-pair.png | drift | T-1038 |
| csv-check | Overview control · line height | 21.75px | 18px | shots/csv-check-light-pair.png | drift | T-1038 |
| csv-check | People control · x | 445.1 | 421.9 | shots/csv-check-light-pair.png | drift | T-1038 |
| csv-check | People control · line height | 21.75px | 18px | shots/csv-check-light-pair.png | drift | T-1038 |
| csv-check | Meetings control · x | 520.1 | 496.8 | shots/csv-check-light-pair.png | drift | T-1038 |
| csv-check | Meetings control · line height | 21.75px | 18px | shots/csv-check-light-pair.png | drift | T-1038 |
| csv-check | Tasks control · x | 611.5 | 684.7 | shots/csv-check-light-pair.png | drift | T-1038 |
| csv-check | Tasks control · line height | 21.75px | 18px | shots/csv-check-light-pair.png | drift | T-1038 |
| csv-check | Ministries control · x | 677.1 | 750.4 | shots/csv-check-light-pair.png | drift | T-1038 |
| csv-check | Ministries control · line height | 21.75px | 18px | shots/csv-check-light-pair.png | drift | T-1038 |
| csv-check | Wiki control · x | 771.8 | 845 | shots/csv-check-light-pair.png | drift | T-1038 |
| csv-check | Wiki control · line height | 21.75px | 18px | shots/csv-check-light-pair.png | drift | T-1038 |
| csv-check | Launch control · y | 387 | 354.5 | shots/csv-check-light-pair.png | drift | T-1038 |
| csv-check | Launch control icon · y | 398 | 365.5 | shots/csv-check-light-pair.png | drift | T-1038 |
| csv-check | Plant Intelligence control · y | 335 | 406.5 | shots/csv-check-light-pair.png | drift | T-1038 |
| csv-check | Plant Intelligence control icon · y | 346 | 417.5 | shots/csv-check-light-pair.png | drift | T-1038 |
| csv-check | Documents control · y | 491 | 458.5 | shots/csv-check-light-pair.png | drift | T-1038 |
| csv-check | Documents control icon · y | 502 | 469.5 | shots/csv-check-light-pair.png | drift | T-1038 |
| csv-check | Send feedback control · padding | 1px 6px | 0px | shots/csv-check-light-pair.png | drift | T-1038 |
| csv-check | Guide control · padding | 1px 6px | 0px | shots/csv-check-light-pair.png | drift | T-1038 |
| csv-check | Light mode control · padding | 1px 6px | 0px | shots/csv-check-light-pair.png | drift | T-1038 |
| csv-check | Dark mode control · padding | 1px 6px | 0px | shots/csv-check-light-pair.png | drift | T-1038 |
| csv-check | Notifications control · padding | 1px 6px | 0px | shots/csv-check-light-pair.png | drift | T-1038 |
| csv-check | Duplicate 1 · y | 605.3 | 686.3 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 · height | 71 | 67.9 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 · padding | 0px | 14px 4px | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 · gap | normal | 16px | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 file name · x | 242.8 | 211 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 file name · y | 619.7 | 700.3 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 file name · width | 410.2 | 428.7 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 contact · x | 242.8 | 211 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 contact · y | 642 | 720.5 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 contact · width | 410.2 | 428.7 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 contact · height | 18.8 | 18.6 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 contact · ink | rgb(102, 108, 120) | rgb(77, 83, 97) | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 contact · line height | 18.85px | 18.5714px | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 match · x | 725 | 655.7 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 match · y | 619.7 | 700.3 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 match · width | 154.9 | 428.7 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 reason · x | 725 | 655.7 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 reason · y | 642 | 720.5 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 reason · width | 154.9 | 428.7 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 reason · height | 18.8 | 18.6 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 reason · ink | rgb(102, 108, 120) | rgb(77, 83, 97) | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 reason · line height | 18.85px | 18.5714px | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 choices · x | 1084 | 1100.4 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 choices · y | 619.3 | 700.7 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 choices · width | 222.6 | 265.6 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 choices · height | 42 | 38 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 Add new · x | 1159.1 | 1104.4 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 Add new · y | 623.3 | 704.7 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 Add new · width | 85.5 | 77.5 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 Add new · height | 34 | 30 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 Add new · size | 14px | 13px | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 Add new · line height | 20.3px | 18.5714px | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 Add new · padding | 0px 14px | 0px 12px | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 Skip · x | 1246.6 | 1312 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 Skip · y | 623.3 | 704.7 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 Skip · width | 56 | 50 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 Skip · height | 34 | 30 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 Skip · ink | rgb(77, 83, 97) | rgb(24, 29, 25) | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 Skip · size | 14px | 13px | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 Skip · line height | 20.3px | 18.5714px | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 Skip · padding | 0px 14px | 0px 12px | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 · y | 676.3 | 754.1 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 · height | 71 | 67.9 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 · padding | 0px | 14px 4px | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 · gap | normal | 16px | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 file name · x | 242.8 | 211 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 file name · y | 690.7 | 768.1 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 file name · width | 410.2 | 428.7 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 contact · x | 242.8 | 211 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 contact · y | 713 | 788.4 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 contact · width | 410.2 | 428.7 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 contact · height | 18.8 | 18.6 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 contact · ink | rgb(102, 108, 120) | rgb(77, 83, 97) | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 contact · line height | 18.85px | 18.5714px | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 match · x | 725 | 655.7 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 match · y | 690.7 | 768.1 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 match · width | 138.8 | 428.7 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 reason · x | 725 | 655.7 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 reason · y | 713 | 788.4 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 reason · width | 138.8 | 428.7 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 reason · height | 18.8 | 18.6 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 reason · ink | rgb(102, 108, 120) | rgb(77, 83, 97) | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 reason · line height | 18.85px | 18.5714px | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 choices · x | 1084 | 1100.4 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 choices · y | 690.3 | 768.5 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 choices · width | 222.6 | 265.6 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 choices · height | 42 | 38 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 Add new · x | 1159.1 | 1104.4 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 Add new · y | 694.3 | 772.5 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 Add new · width | 85.5 | 77.5 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 Add new · height | 34 | 30 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 Add new · size | 14px | 13px | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 Add new · line height | 20.3px | 18.5714px | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 Add new · padding | 0px 14px | 0px 12px | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 Skip · x | 1246.6 | 1312 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 Skip · y | 694.3 | 772.5 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 Skip · width | 56 | 50 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 Skip · height | 34 | 30 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 Skip · size | 14px | 13px | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 Skip · line height | 20.3px | 18.5714px | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 Skip · padding | 0px 14px | 0px 12px | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 · y | 747.3 | 822 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 · height | 71 | 66.9 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 · padding | 0px | 14px 4px | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 · gap | normal | 16px | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 file name · x | 242.8 | 211 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 file name · y | 761.7 | 836 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 file name · width | 410.2 | 428.7 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 contact · x | 242.8 | 211 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 contact · y | 784 | 856.3 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 contact · width | 410.2 | 428.7 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 contact · height | 18.8 | 18.6 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 contact · ink | rgb(102, 108, 120) | rgb(77, 83, 97) | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 contact · line height | 18.85px | 18.5714px | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 match · x | 725 | 655.7 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 match · y | 761.7 | 836 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 match · width | 120.1 | 428.7 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 reason · x | 725 | 655.7 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 reason · y | 784 | 856.3 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 reason · width | 120.1 | 428.7 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 reason · height | 18.8 | 18.6 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 reason · ink | rgb(102, 108, 120) | rgb(77, 83, 97) | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 reason · line height | 18.85px | 18.5714px | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 choices · x | 1084 | 1100.4 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 choices · y | 761.3 | 836.4 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 choices · width | 222.6 | 265.6 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 choices · height | 42 | 38 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 Add new · x | 1159.1 | 1104.4 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 Add new · y | 765.3 | 840.4 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 Add new · width | 85.5 | 77.5 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 Add new · height | 34 | 30 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 Add new · size | 14px | 13px | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 Add new · line height | 20.3px | 18.5714px | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 Add new · padding | 0px 14px | 0px 12px | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 Skip · x | 1246.6 | 1312 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 Skip · y | 765.3 | 840.4 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 Skip · width | 56 | 50 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 Skip · height | 34 | 30 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 Skip · ink | rgb(77, 83, 97) | rgb(24, 29, 25) | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 Skip · size | 14px | 13px | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 Skip · line height | 20.3px | 18.5714px | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 Skip · padding | 0px 14px | 0px 12px | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Page title · width | 314.5 | 955.8 | shots/csv-check-light-pair.png | drift | T-1038 |
| csv-check | Rows to check · y | 502.8 | 504.5 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Rows to check · width | 951.5 | 918 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Rows to check · height | 26.4 | 31.9 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Rows to check · line height | 26.4px | 31.9px | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicates · x | 1106.5 | 1073 | shots/csv-check-light-pair.png | drift | T-1037 |
| csv-check | Duplicates · y | 506.8 | 508.5 | shots/csv-check-light-pair.png | drift | T-1037 |
| csv-check | Duplicates · width | 110.6 | 115.3 | shots/csv-check-light-pair.png | drift | T-1037 |
| csv-check | Duplicates · height | 34 | 30 | shots/csv-check-light-pair.png | drift | T-1037 |
| csv-check | Duplicates · size | 14px | 13px | shots/csv-check-light-pair.png | drift | T-1037 |
| csv-check | Duplicates · line height | 20.3px | 18.5714px | shots/csv-check-light-pair.png | drift | T-1037 |
| csv-check | Duplicates · padding | 0px 14px | 0px 12px | shots/csv-check-light-pair.png | drift | T-1037 |
| csv-check | All · x | 1300.8 | 1300.9 | shots/csv-check-light-pair.png | drift | T-1037 |
| csv-check | All · y | 506.8 | 508.5 | shots/csv-check-light-pair.png | drift | T-1037 |
| csv-check | All · width | 65.2 | 65.1 | shots/csv-check-light-pair.png | drift | T-1037 |
| csv-check | All · height | 34 | 30 | shots/csv-check-light-pair.png | drift | T-1037 |
| csv-check | All · size | 14px | 13px | shots/csv-check-light-pair.png | drift | T-1037 |
| csv-check | All · line height | 20.3px | 18.5714px | shots/csv-check-light-pair.png | drift | T-1037 |
| csv-check | All · padding | 0px 14px | 0px 12px | shots/csv-check-light-pair.png | drift | T-1037 |
| csv-check | Duplicate 1 file name · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/csv-check-dark-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 contact · ink | rgb(138, 145, 158) | rgb(177, 183, 194) | shots/csv-check-dark-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 match · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/csv-check-dark-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 reason · ink | rgb(138, 145, 158) | rgb(177, 183, 194) | shots/csv-check-dark-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 Skip · ink | rgb(177, 183, 194) | rgb(238, 240, 244) | shots/csv-check-dark-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 file name · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/csv-check-dark-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 contact · ink | rgb(138, 145, 158) | rgb(177, 183, 194) | shots/csv-check-dark-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 match · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/csv-check-dark-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 reason · ink | rgb(138, 145, 158) | rgb(177, 183, 194) | shots/csv-check-dark-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 file name · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/csv-check-dark-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 contact · ink | rgb(138, 145, 158) | rgb(177, 183, 194) | shots/csv-check-dark-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 match · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/csv-check-dark-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 reason · ink | rgb(138, 145, 158) | rgb(177, 183, 194) | shots/csv-check-dark-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 Skip · ink | rgb(177, 183, 194) | rgb(238, 240, 244) | shots/csv-check-dark-pair.png | drift | T-1040 |
| csv-check | Rows to check · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/csv-check-dark-pair.png | drift | T-1040 |
| csv-check | Inline Merge | First choice in duplicate row | Separate duplicates queue after import | shots/csv-check-light-pair.png | not built yet | Deferred · `importChoice` supports skip, create and create_and_review only |
| csv-check | Deferred review control | No separate option | Add, review later between Add new and Skip | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Batch menu | No control above header row | Choose for all 3 above row headings | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Review hint | One short line | Includes instruction to fix in the file | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Column labels | Table header y 573.5 | List header y 654.7 | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 matched avatar | Initials tile | Text only | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 1 reason format | Match type and stage | Same email or phone without stage | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 matched avatar | Initials tile | Text only | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 2 reason format | Match type and stage | Same email or phone without stage | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 matched avatar | Initials tile | Text only | shots/csv-check-light-pair.png | drift | T-1040 |
| csv-check | Duplicate 3 reason format | Match type and stage | Same email or phone without stage | shots/csv-check-light-pair.png | drift | T-1040 |
| phone-call | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/phone-call-light-pair.png | not built yet | Deferred · No page search target for this view |
| phone-call | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/phone-call-light-pair.png | not built yet | Deferred · No page search target for this view |
| phone-call | Top action cluster · x | 968.7 | 1018.7 | shots/phone-call-light-pair.png | not built yet | Deferred · No page search target for this view |
| phone-call | Top action cluster · width | 227.5 | 177.5 | shots/phone-call-light-pair.png | not built yet | Deferred · No page search target for this view |
| phone-call | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/phone-call-dark-pair.png | not built yet | Deferred · No page search target for this view |
| phone-call | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/phone-call-dark-pair.png | not built yet | Deferred · No page search target for this view |
| phone-call | Top action cluster · x | 968.7 | 1018.7 | shots/phone-call-dark-pair.png | not built yet | Deferred · No page search target for this view |
| phone-call | Top action cluster · width | 227.5 | 177.5 | shots/phone-call-dark-pair.png | not built yet | Deferred · No page search target for this view |
| phone-call | Bell unread badge · x | 1055.7 | 1050.7 | shots/phone-call-dark-pair.png | drift | T-1038 |
| phone-call | Bell unread badge · y | 37 | 34 | shots/phone-call-dark-pair.png | drift | T-1038 |
| phone-call | Bell unread badge · width | 8 | 18 | shots/phone-call-dark-pair.png | drift | T-1038 |
| phone-call | Bell unread badge · height | 8 | 18 | shots/phone-call-dark-pair.png | drift | T-1038 |
| phone-call | Bell unread badge · content | Unnumbered dot | Count 8 | shots/phone-call-dark-pair.png | drift | T-1038 |
| phone-call | Bell unread badge · font | No numeral | "DM Sans" | shots/phone-call-dark-pair.png | drift | T-1038 |
| phone-call | Bell unread badge · size | No numeral | 11px | shots/phone-call-dark-pair.png | drift | T-1038 |
| phone-call | Bell unread badge · weight | No numeral | 600 | shots/phone-call-dark-pair.png | drift | T-1038 |
| phone-call | Bell unread badge · line height | No numeral | 18px | shots/phone-call-dark-pair.png | drift | T-1038 |
| phone-call | Bell unread badge · ink | No numeral | rgb(24, 29, 25) | shots/phone-call-dark-pair.png | drift | T-1038 |
| phone-call | Bell unread badge · padding | No numeral | 0px 4px | shots/phone-call-dark-pair.png | drift | T-1038 |
| phone-call | Bell unread badge · ring | rgb(255, 255, 255) 0px 0px 0px 2px | rgb(28, 32, 38) 0px 0px 0px 2px | shots/phone-call-dark-pair.png | drift | T-1038 |
| phone-call | Bell unread badge · x | 1055.7 | 1050.7 | shots/phone-call-light-pair.png | drift | T-1038 |
| phone-call | Bell unread badge · y | 37 | 34 | shots/phone-call-light-pair.png | drift | T-1038 |
| phone-call | Bell unread badge · width | 8 | 18 | shots/phone-call-light-pair.png | drift | T-1038 |
| phone-call | Bell unread badge · height | 8 | 18 | shots/phone-call-light-pair.png | drift | T-1038 |
| phone-call | Bell unread badge · content | Unnumbered dot | Count 8 | shots/phone-call-light-pair.png | drift | T-1038 |
| phone-call | Bell unread badge · font | No numeral | "DM Sans" | shots/phone-call-light-pair.png | drift | T-1038 |
| phone-call | Bell unread badge · size | No numeral | 11px | shots/phone-call-light-pair.png | drift | T-1038 |
| phone-call | Bell unread badge · weight | No numeral | 600 | shots/phone-call-light-pair.png | drift | T-1038 |
| phone-call | Bell unread badge · line height | No numeral | 18px | shots/phone-call-light-pair.png | drift | T-1038 |
| phone-call | Bell unread badge · ink | No numeral | rgb(24, 29, 25) | shots/phone-call-light-pair.png | drift | T-1038 |
| phone-call | Bell unread badge · padding | No numeral | 0px 4px | shots/phone-call-light-pair.png | drift | T-1038 |
| phone-call | Header | Countdown on phone | Breadcrumb and assignment | shots/phone-call-light-pair.png | drift | T-1040 |
| phone-call | Outcomes | Stacked phone choices | Wide radio list | shots/phone-call-light-pair.png | drift | T-1040 |
| phone-call | Phone actions | Two adjacent actions | Call and Text with Email across the next row | shots/phone-call-light-pair.png | drift | T-1040 |
| bulk-visible | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/bulk-visible-light-pair.png | wiring-only | T-1038 · `TasksScreen` title query |
| bulk-visible | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/bulk-visible-light-pair.png | wiring-only | T-1038 · `TasksScreen` title query |
| bulk-visible | Top action cluster · x | 968.7 | 1018.7 | shots/bulk-visible-light-pair.png | wiring-only | T-1038 · `TasksScreen` title query |
| bulk-visible | Top action cluster · width | 227.5 | 177.5 | shots/bulk-visible-light-pair.png | wiring-only | T-1038 · `TasksScreen` title query |
| bulk-visible | Header Search | 44 × 44 at (976.7, 30) before bell | Absent | shots/bulk-visible-dark-pair.png | wiring-only | T-1038 · `TasksScreen` title query |
| bulk-visible | Header Search icon | 24 × 24 magnifier at (986.7, 40) | Absent | shots/bulk-visible-dark-pair.png | wiring-only | T-1038 · `TasksScreen` title query |
| bulk-visible | Top action cluster · x | 968.7 | 1018.7 | shots/bulk-visible-dark-pair.png | wiring-only | T-1038 · `TasksScreen` title query |
| bulk-visible | Top action cluster · width | 227.5 | 177.5 | shots/bulk-visible-dark-pair.png | wiring-only | T-1038 · `TasksScreen` title query |
| bulk-visible | Bell unread badge · x | 1055.7 | 1050.7 | shots/bulk-visible-dark-pair.png | drift | T-1038 |
| bulk-visible | Bell unread badge · y | 37 | 34 | shots/bulk-visible-dark-pair.png | drift | T-1038 |
| bulk-visible | Bell unread badge · width | 8 | 18 | shots/bulk-visible-dark-pair.png | drift | T-1038 |
| bulk-visible | Bell unread badge · height | 8 | 18 | shots/bulk-visible-dark-pair.png | drift | T-1038 |
| bulk-visible | Bell unread badge · content | Unnumbered dot | Count 8 | shots/bulk-visible-dark-pair.png | drift | T-1038 |
| bulk-visible | Bell unread badge · font | No numeral | "DM Sans" | shots/bulk-visible-dark-pair.png | drift | T-1038 |
| bulk-visible | Bell unread badge · size | No numeral | 11px | shots/bulk-visible-dark-pair.png | drift | T-1038 |
| bulk-visible | Bell unread badge · weight | No numeral | 600 | shots/bulk-visible-dark-pair.png | drift | T-1038 |
| bulk-visible | Bell unread badge · line height | No numeral | 18px | shots/bulk-visible-dark-pair.png | drift | T-1038 |
| bulk-visible | Bell unread badge · ink | No numeral | rgb(24, 29, 25) | shots/bulk-visible-dark-pair.png | drift | T-1038 |
| bulk-visible | Bell unread badge · padding | No numeral | 0px 4px | shots/bulk-visible-dark-pair.png | drift | T-1038 |
| bulk-visible | Bell unread badge · ring | rgb(255, 255, 255) 0px 0px 0px 2px | rgb(28, 32, 38) 0px 0px 0px 2px | shots/bulk-visible-dark-pair.png | drift | T-1038 |
| bulk-visible | Bell unread badge · x | 1055.7 | 1050.7 | shots/bulk-visible-light-pair.png | drift | T-1038 |
| bulk-visible | Bell unread badge · y | 37 | 34 | shots/bulk-visible-light-pair.png | drift | T-1038 |
| bulk-visible | Bell unread badge · width | 8 | 18 | shots/bulk-visible-light-pair.png | drift | T-1038 |
| bulk-visible | Bell unread badge · height | 8 | 18 | shots/bulk-visible-light-pair.png | drift | T-1038 |
| bulk-visible | Bell unread badge · content | Unnumbered dot | Count 8 | shots/bulk-visible-light-pair.png | drift | T-1038 |
| bulk-visible | Bell unread badge · font | No numeral | "DM Sans" | shots/bulk-visible-light-pair.png | drift | T-1038 |
| bulk-visible | Bell unread badge · size | No numeral | 11px | shots/bulk-visible-light-pair.png | drift | T-1038 |
| bulk-visible | Bell unread badge · weight | No numeral | 600 | shots/bulk-visible-light-pair.png | drift | T-1038 |
| bulk-visible | Bell unread badge · line height | No numeral | 18px | shots/bulk-visible-light-pair.png | drift | T-1038 |
| bulk-visible | Bell unread badge · ink | No numeral | rgb(24, 29, 25) | shots/bulk-visible-light-pair.png | drift | T-1038 |
| bulk-visible | Bell unread badge · padding | No numeral | 0px 4px | shots/bulk-visible-light-pair.png | drift | T-1038 |
| bulk-visible | Selection bar · height | 50 | 52 | shots/bulk-visible-light-pair.png | drift | T-1040 |
| bulk-visible | Selection bar · padding | 8px 8px 8px 18px | 8px 8px 8px 12px | shots/bulk-visible-light-pair.png | drift | T-1040 |
| bulk-visible | Selection bar · gap | 12px | 8px | shots/bulk-visible-light-pair.png | drift | T-1040 |
| bulk-visible | Select all · x | 143 | 149 | shots/bulk-visible-light-pair.png | drift | T-1040 |
| bulk-visible | Select all · top inset | 15.0 | 16.0 | shots/bulk-visible-light-pair.png | drift | T-1040 |
| bulk-visible | Clear selection · top inset | 8.0 | 9.0 | shots/bulk-visible-light-pair.png | drift | T-1040 |
| bulk-visible | Clear selection · padding | 1px 6px | 0px | shots/bulk-visible-light-pair.png | drift | T-1040 |
| bulk-visible | Clear selection icon · top inset | 17.0 | 18.0 | shots/bulk-visible-light-pair.png | drift | T-1040 |
| bulk-visible | Selection count · x | 175 | 189 | shots/bulk-visible-light-pair.png | drift | T-1040 |
| bulk-visible | Selection count · top inset | 14.9 | 15.8 | shots/bulk-visible-light-pair.png | drift | T-1040 |
| bulk-visible | Selection count · width | 326.8 | 438.8 | shots/bulk-visible-light-pair.png | drift | T-1040 |
| bulk-visible | Selection count · weight | 500 | 400 | shots/bulk-visible-light-pair.png | drift | T-1040 |
| bulk-visible | Complete · x | 513.8 | 635.8 | shots/bulk-visible-light-pair.png | drift | T-1040 |
| bulk-visible | Complete · top inset | 8.0 | 9.0 | shots/bulk-visible-light-pair.png | drift | T-1040 |
| bulk-visible | Complete · line height | 18.85px | 18.5714px | shots/bulk-visible-light-pair.png | drift | T-1040 |
| bulk-visible | Complete icon · x | 525.8 | 647.8 | shots/bulk-visible-light-pair.png | drift | T-1040 |
| bulk-visible | Complete icon · top inset | 17.0 | 18.0 | shots/bulk-visible-light-pair.png | drift | T-1040 |
| bulk-visible | Reschedule · x | 634.1 | 752.1 | shots/bulk-visible-light-pair.png | drift | T-1040 |
| bulk-visible | Reschedule · top inset | 8.0 | 9.0 | shots/bulk-visible-light-pair.png | drift | T-1040 |
| bulk-visible | Reschedule · line height | 18.85px | 18.5714px | shots/bulk-visible-light-pair.png | drift | T-1040 |
| bulk-visible | Reschedule icon · x | 646.1 | 764.1 | shots/bulk-visible-light-pair.png | drift | T-1040 |
| bulk-visible | Reschedule icon · top inset | 17.0 | 18.0 | shots/bulk-visible-light-pair.png | drift | T-1040 |
| bulk-visible | Reassign | Third bulk action | No bulk Reassign | shots/bulk-visible-light-pair.png | not built yet | Deferred · Task requests support `bulkCompleteRequest` and `bulkRescheduleRequest` only |
