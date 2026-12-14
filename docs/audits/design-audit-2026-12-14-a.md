# Signed-in shell and daily work · 14 December 2026

**People loses 307.7 px of hierarchy before the first filter.** The HTML puts a stage summary beside a green interview prompt. The app starts with the directory. The filter card moves from y = 526 to y = 218.3. Compare `shots/list-light-pair.png` (HTML left). This repeats through the signed-in shell even though the canvas itself matches. The earlier pure-white QA result did not reproduce on a448cef921650fe8d58ef44a0ff26e45384383a4.

## Shell first

In headed Google Chrome both canvases compute to `#F2F4F7` in light and `#0F1115` in dark. Both cards use `#FAFBFC` / `#161A1F` and both raised nav surfaces use `#FFFFFF` / `#1C2026`. Both have square corners, including the reference “pill” (`--corner-card`, `--corner-control`, `--corner-pill` all 0px). Both use shadows to draw edges. For example, the light nav has a 1px 4% ink outline, 1px down / 2px blur at 4%, and 2px down / 6px blur / −3px spread at 7%. The middle rail has a real container at x = 22, 64px wide. Its four reference items become three. Moving Messages into Main stretches the top bar and removes an entire rail slot.

People search in both builds is 320 × 44, x = 135, 0px radius, raised fill, no physical border, a single 1px shadow at 13% (`#161E2E` on light, white on dark). That produces about 1.30:1 against white and 1.50:1 against dark raised fill. The faint edge is shared. See list and global-search for rest and focus. There is no basis in this render for changing every square corner to a rounded one or claiming that all the card shadows disappeared. T-1037 owns shared controls and surfaces. T-1038 owns shell placement and toolbars. T-1040 owns screen content and Evry. Preserve permissions, real counts and labels. Visual comparisons grant no new permissions or copy changes.

Desktop has one fixed icon rail. `packages/ui/src/shell/AppShell.tsx` renders `RailGroup` and `RailTip`. The label expands on hover or focus. The prototype's `toggleCollapse` has no control or matching collapsed style. See rail, hover, member-rail, admin-rail, active and launch-hover (Meetings in Main). The small-screen menu is a different responsive component. Menu, bell, Guide, feedback, Settings, Search and Evry are shown separately below. Search on People focuses the field. Guide opens an article panel. Later in Up next produces the Undo toast. The toast capture caught concurrent save success in light and refusal in dark. Toast-next shows success in both. These are throwaway data only.

## Router and reachability

Read the page.tsx exports in apps/web/src/app/(product), the frame layout, `ProductFrame` and destination features. Paths below are inside (frame) except where noted. The inventory uses seed persona keys. Owner and Admin manage a church. Member gets a restricted read view and assigned work. Organization, Discovery, resident, signup and triage captures trace the shell or Home boundary only. B covers their destination pages plus Launch, feedback, documents, Wiki, intelligence and organizational work. C covers authentication, settings internals, errors and public meeting RSVP including preview. In-app design routes are specimens.

|Path|Export and entry|Access and branches|HTML hash or absence|
|---|---|---|---|
|/home|identity `HomePage`, after sign-in outside frame|`landingFor` accepts a safe nonrecursive return, routes completed plants to Overview, organization to network, Discovery to my-discovery, triage to feedback/triage, incomplete or pending setup to onboarding and invited to invitation/offer subject to before-setup links|No Home drawing. Score resulting A destinations only|
|/overview|overview `OverviewPage`, logo or Overview|Owner/Admin first week, setup gaps, Up next and phase metrics, Member welcome|overview, First week and Live|
|/overview/catch-up|overview `CatchUpPage`, Up next earlier phases link when offered or direct|church manager, empty for tested phases, back to Overview. `CatchUp.tsx` also handles outstanding steps and undo|no design screen|
|/people|people `PeoplePage`, Main, URL filters and pages|church seats, edits restricted. List, Cards, Pipeline and empty directory|people, no Cards drawing|
|/people/import|import-export `ImportPage`, Import CSV|managers, upload, invalid header, review, server progress and completion|people/import shows Review only|
|/people/duplicates|corrections `DuplicatesPage`, count link when pairs exist or direct, Review on queue|managers, pending, dismissed, compare, reverse survivor, confirmation and dismissal|people/duplicates shows comparison|
|`/people/[personId]`|people `PersonPage`, person name or card|Profile and Communication when allowed. Member capture has no tab strip. Ask Evry opens context|people/maria-santos, one composite profile|
|/meetings|meetings `MeetingsPage`, Main|church seats, list, date, type, status, places and planning|meetings|
|`/meetings/[meetingId]`|meetings `MeetingPage`, Next or meeting row|Guests and Results, RSVP filters, actions for managers|meetings/vision-12|
|`/meetings/[meetingId]/check-in`|meetings `CheckInPage`, Start check-in outside frame|meeting staff, name search, attendance, walk-in, finish preview|mobile contains a phone illustration only|
|/me/check-in|intelligence `CheckInPage`, account menu weekly link|personal record, week, corrections and older history|me/check-in|
|/communication|communication `CommunicationPage`, Messages|managers, Messages, Templates, Your address, compose and delivery, Member boundary|communication|
|/notifications|notifications `NotificationsPage`, bell then See all|own feed, All, Unread, categories and preferences link|notifications, separate from popover|
|/tasks|tasks `TasksPage`, Main|Mine, All for managers, filters, detail, steps, selection, checklists|tasks|
|/tasks/follow-ups|followups `FollowUpsPage`, Tasks then Follow-ups|coverage queue, ownership, handoff|no design screen|
|`/follow-ups/[taskId]`|followups `FollowUpCallPage`, open assigned contact from queue|authorized task viewer, four outcomes with different completion controls|mobile contains a phone illustration only|
|/ministries|teams `TeamsPage`, Main|teams or organization chart, manager templates and creation|ministries, chart button only|
|`/ministries/[teamId]`|teams `TeamPage`, Worship tile|Roles, Responsibilities, People, Training, History and manager actions|ministries/worship, Roles composition only|

## Reading the interaction captures

- **Shell variants.** Owner and admin have seven main links and three middle rail links. Member loses Messages and Plant Intelligence, keeps Launch and Documents and gets an advisory banner. Admin-menu retains seats and the private check-in link. Member-menu drops both. The two organization types expose Church plants, Pipeline and Sent for review. Compare network, sending, network-member and network-director. Discovery starts with Home, Wiki and Documents. Resident adds My residency. These are role-specific menus, not proposed additions to the Owner drawing.
- **Overview.** Home-return lands on People, invite is the Member return to Tasks, and home-recursive falls back to Overview. Home-invite is the ended-resident persona returning to Discovery. Home-empty has zero people and a shorter Next steps list. Hope-overview shows phase two without the first-week panel. Steps opens the suggested-work Evry context. Catch-up, catch-later and catch-empty show the empty response at three phases.
- **People.** Search matches two records for Kim. Zero uses an unmatched string. Filtered keeps the Stage menu open with Prospect selected and two results. More-people and page-two show the 24-item pager on 85 records. Pipeline-menu and move open card controls. Mapping is the rejected CSV header. Review-send is import progress, then import-done reports two added. Other-pairs shows the populated queue. Pair-confirm stops at the merge prompt. Pair-reverse keeps the other person. Dismissed-hope shows Restore. Profile uses Mia, maria uses the same name as the design. Communication is the second Person tab, separate from Messages. Person-evry shows “Using the person on this page”.
- **Meetings.** The orientation has three pending guests. Yes and No are empty. Results exposes finalization. Door is outside the product frame, door-search isolates James, walk-in opens the extra guest form and finish shows the zero-attendance confirmation. The phone board does not define desktop geometry. Personal check-in is a private four-question form with a correction inset and paged history, not a guest list.
- **Messages and notifications.** Compose starts at Who. Groups opens recipients. Draft opens Write. Phone switches the preview and send-review reaches review without sending. Sent shows delivery and follow-up controls. Sunday is a subject search for Welcome (Launch Sunday is a placeholder). Category opens the feed filter. Unread shows the caught-up state. The QA bell and notification list had zero unread across the tested seats. Do not infer that populated rows, read actions or dots are unimplemented.
- **Tasks.** Selected opens the bulk bar, bulk-date opens rescheduling. Task-detail expands status, steps, dependencies and repeat controls. Follow-ups is a distinct ownership queue. Needs, without and owned change the cohort. Call-contact, call-tried, call-done and call-close expose the four outcomes, with separate completion controls where applicable.
- **Ministries.** Org exposes SVG and PDF export. Template opens team setup. The seeded Worship team has no leader or roles. Role opens the blank/template chooser. Training opens program and service recording actions. History shows the creation event. Team-meeting starts planning in context. Team-archive stops at confirmation.

## Capture and scoring

Evidence paths are relative to `~/dev/everyfield_v3/.notes/design-audit-2026-12-14/audit-a/`. In each inventory row the state is the file stem. Append `-light-app.png` or `-dark-app.png` under shots/. A match also has html, pair and diff in place of app. Single captures and diffs are 1440 × 900. Pairs are 2880 × 900. The corresponding JSON files record measured boxes, computed styles and visible text. `plan.json` records actions and roles. @people, @meetings, @ministries and @follow resolve to Mia Hall, QA orientation, Worship and James Okafor. Maria and vision-detail are closer seed matches. Hope supplies 85 people, a second page, duplicate pairs and a later phase. CSV review uses two synthetic rows. Dismissals leave one pair then none. No outbound sends. Counts, dates, avatar animation and fixtures differ.

Used bin/app up with the local QA seed and bin/dev browser run with scripted headed Chrome at device scale 1. Opened file URLs through the HTML hash router and used its preview buttons, segmented controls and `setTheme`. Weekly check-in required opening Overview before changing the hash because a direct file load accesses CI_WEEKS before initialization. Both windows return to scroll zero. Used the better-interface suite for hierarchy, target edges, type, spacing and labels. No installed Impeccable skill was found. The file settled the visual questions without Mobbin. I reviewed the paired contact sheets side by side in both themes, checked the resulting states and cross-checked the measurements. Phone illustrations are supplied beside desktop evidence without a score.

**Structural pixel score.** Run `python3 score.py` in the evidence directory with Pillow and `NumPy`. Absolute RGB differences multiplied by six and clipped at 255 form the unmasked diff. Split the originals into 10 × 10 tiles from the top left. Compare mean RGB (largest channel difference ≤3) and contrast (difference in maximum within-channel range ≤24). A tile must pass both. Score = 100 × passing / included tiles, rounded to two decimals. Small tiles keep thin lines and misplaced controls visible while reducing sensitivity to individual glyphs. Names, long rows, seed density and empty feeds still affect the result. A five-level fill change can fail an entire flat panel, especially Evry history. This is a strict structural baseline, not a percentage of features finished.

Tile centers determine inclusion. Exclude the scrollbar from x = 1425. Page scores omit the prototype dock at [265, 825, 1160, 890]. Shell scores use the first 100px across the top and left plus the tip extension to x = 170 at y = 315–460. Overlay scores isolate the open control and its immediate edges. See score.py and scores.json for each rectangle, numerator and denominator. Deferred areas include the interview recommendation, bulk selectors, pace badge, clearance status, period and coach share, member access request, onboarding preview, assigned-by-me scope, causal claim and column mapping. Existing data gaps remain in scope. N/A means no corresponding desktop drawing for the interaction, role or destination. A static label without a corresponding view is insufficient. Owner and Member are the only HTML roles. For the empty plant, First week is the HTML's shared empty view. A sampled state is a visible workflow or layout, independent of arbitrary field contents. No simulated backend failures or permissions. No populated notifications or pending catch-up items appeared in these fixtures, so read transitions and the pending-step flow remain unverified.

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

Dates and PR numbers come from git log, blame and the merged commit subjects and bodies. Unknown means no reliable PR number or design rationale in the inspected history.

## State and score index

Headed Chrome captured 212 states in both themes. 58 matched desktop states were visually compared. 0 of 116 scores reached 90%. The remaining states have no equivalent desktop drawing. The table records 2549 drift rows, 136 wiring gaps and 39 deferred rows across repeated states. No app changes.

|State / file stem|Route|QA seat|Control or destination|HTML and region|Light|Dark|
|---|---|---|---|---|---:|---:|
| rail | /people | owner | Open | #/people · shell | 84.81% below | 84.9% below |
| hover | /people | owner | Hover Launch | #/people · shell | 82.44% below | 82.7% below |
| active | /launch | owner | Open | #/launch · shell | 81.92% below | 82.4% below |
| menu | /people | owner | Daniel Reyes account menu | #/people · overlay | 27.43% below | 38.14% below |
| bell | /people | owner | Notifications | #/people · overlay | 34.19% below | 40.17% below |
| evry | /people | owner | Ask Evry | #/people · overlay | 18.04% below | 22.71% below |
| guide | /people | owner | Guide | #/people · overlay | 7.27% below | 10.49% below |
| feedback | /people | owner | Send feedback | #/people · overlay | 21.59% below | 29.55% below |
| settings | /people | owner | Settings | #/settings · overlay | 64.33% below | 67.26% below |
| global-search | /people | owner | Top Search → field focus | no design screen · state absent | N/A | N/A |
| admin | /people | admin | Open | no design screen · role or destination | N/A | N/A |
| member | /people | member | Open | #/people · page | 66.43% below | 65.08% below |
| network | /home | network | Open → /network | no design screen · role or destination | N/A | N/A |
| sending | /home | sending | Open → /network | no design screen · role or destination | N/A | N/A |
| discovery | /home | discovery | Open → /my-discovery | no design screen · role or destination | N/A | N/A |
| resident | /home | resident | Open → /my-discovery | no design screen · role or destination | N/A | N/A |
| overview | /overview | owner | Open | #/overview · page · first week | 47.59% below | 47.9% below |
| steps | /overview | owner | Ask Evry about | no design screen · state absent | N/A | N/A |
| catch-up | /overview/catch-up | owner | Open | no design screen · no desktop route | N/A | N/A |
| home | /home | owner | Open → /overview | #/overview · page · first week | 47.57% below | 47.87% below |
| home-return | `/home?returnTo=/people` | owner | Open → /people | #/people · page | 68.4% below | 67.9% below |
| member-overview | /overview | member | Open | #/overview · page · first week | 47.79% below | 47.64% below |
| list | /people | owner | Open | #/people · page | 68.38% below | 67.87% below |
| cards | /people | owner | Cards | no design screen · state absent | N/A | N/A |
| pipeline | /people | owner | Pipeline | #/people · page | 46.12% below | 46.46% below |
| filter | /people | owner | Stage | no design screen · state absent | N/A | N/A |
| search | /people | owner | input → Kim | no design screen · state absent | N/A | N/A |
| zero | /people | owner | input → zzzzz | no design screen · state absent | N/A | N/A |
| add | /people | owner | Add person | no design screen · state absent | N/A | N/A |
| export | /people | owner | Export CSV | no design screen · state absent | N/A | N/A |
| upload | /people/import | owner | Open | no design screen · state absent | N/A | N/A |
| mapping | /people/import | owner | CSV with invalid header | no design screen · state absent | N/A | N/A |
| duplicates | /people/duplicates | owner | Open | no design screen · state absent | N/A | N/A |
| dismissed | /people/duplicates | owner | Dismissed | no design screen · state absent | N/A | N/A |
| profile | `/people/[personId]` | owner | Open | #/people/maria-santos · page | 53.99% below | 55.43% below |
| person-messages | `/people/[personId]` | owner | Communication | no design screen · state absent | N/A | N/A |
| person-evry | `/people/[personId]` | owner | Ask Evry | #/people/maria-santos · overlay | 17.8% below | 23.54% below |
| stage | `/people/[personId]` | owner | Change stage | no design screen · state absent | N/A | N/A |
| person-menu | `/people/[personId]` | owner | More actions | no design screen · state absent | N/A | N/A |
| edit | `/people/[personId]` | owner | Edit profile | no design screen · state absent | N/A | N/A |
| contact | `/people/[personId]` | owner | Record contact | no design screen · state absent | N/A | N/A |
| commitment | `/people/[personId]` | owner | Record commitment | no design screen · state absent | N/A | N/A |
| interview | `/people/[personId]` | owner | Record an interview | no design screen · state absent | N/A | N/A |
| four | `/people/[personId]` | owner | Record the 4 C’s | no design screen · state absent | N/A | N/A |
| follow-add | `/people/[personId]` | owner | Add follow-up | no design screen · state absent | N/A | N/A |
| tag | `/people/[personId]` | owner | Add tag | no design screen · state absent | N/A | N/A |
| skill | `/people/[personId]` | owner | Add a skill | no design screen · state absent | N/A | N/A |
| household | `/people/[personId]` | owner | Start a household | no design screen · state absent | N/A | N/A |
| meetings | /meetings | owner | Open | #/meetings · page | 70.73% below | 70.91% below |
| upcoming | /meetings | owner | Upcoming | #/meetings · page | 70.69% below | 70.91% below |
| past | /meetings | owner | Past | no design screen · state absent | N/A | N/A |
| held | /meetings | owner | Held | no design screen · state absent | N/A | N/A |
| vision | /meetings | owner | Vision | #/meetings · page | 70.73% below | 70.88% below |
| orientation | /meetings | owner | Orientation | no design screen · state absent | N/A | N/A |
| team-type | /meetings | owner | Team | no design screen · state absent | N/A | N/A |
| practice | /meetings | owner | Practice | no design screen · state absent | N/A | N/A |
| meeting-status | /meetings | owner | Status | no design screen · state absent | N/A | N/A |
| places | /meetings | owner | Places | no design screen · state absent | N/A | N/A |
| plan | /meetings | owner | Plan a meeting | no design screen · state absent | N/A | N/A |
| meeting | `/meetings/[meetingId]` | owner | Open | #/meetings/vision-12 · page | 51.08% below | 50.72% below |
| results | `/meetings/[meetingId]` | owner | Results | no design screen · state absent | N/A | N/A |
| pending | `/meetings/[meetingId]` | owner | Pending | no design screen · state absent | N/A | N/A |
| yes | `/meetings/[meetingId]` | owner | Yes | no design screen · state absent | N/A | N/A |
| no | `/meetings/[meetingId]` | owner | No | no design screen · state absent | N/A | N/A |
| guest | `/meetings/[meetingId]` | owner | Actions for James | no design screen · state absent | N/A | N/A |
| meeting-menu | `/meetings/[meetingId]` | owner | More actions | no design screen · state absent | N/A | N/A |
| edit-meeting | `/meetings/[meetingId]` | owner | Edit | no design screen · state absent | N/A | N/A |
| status | `/meetings/[meetingId]` | owner | Status | no design screen · state absent | N/A | N/A |
| door | `/meetings/[meetingId]/check-in` | owner | Open | no design screen · no desktop route | N/A | N/A |
| personal | /me/check-in | owner | Open | #/me/check-in · page | 79.27% below | 80.81% below |
| correct | /me/check-in | owner | Correct the week | #/me/check-in · page | 69.57% below | 70.51% below |
| steady | /me/check-in | owner | Steady | #/me/check-in · page | 79.7% below | 81.23% below |
| messages | /communication | owner | Open | #/communication · page | 48.54% below | 49.25% below |
| templates | /communication | owner | Templates | no design screen · state absent | N/A | N/A |
| address | /communication | owner | Your address | no design screen · state absent | N/A | N/A |
| sunday | /communication | owner | Subject or message → Welcome | no design screen · state absent | N/A | N/A |
| compose | /communication | owner | New message | no design screen · state absent | N/A | N/A |
| sent | /communication | owner | QA delivery | no design screen · state absent | N/A | N/A |
| draft | /communication | owner | Welcome to Harvest | no design screen · state absent | N/A | N/A |
| channel | /communication | owner | Any recorded channel | no design screen · state absent | N/A | N/A |
| mail-status | /communication | owner | Any status | no design screen · state absent | N/A | N/A |
| notifications | /notifications | owner | Open | #/notifications · page | 54.69% below | 54.45% below |
| unread | /notifications | owner | Unread | no design screen · state absent | N/A | N/A |
| category | /notifications | owner | Category | no design screen · state absent | N/A | N/A |
| tasks | /tasks | owner | Open | #/tasks · page | 39.7% below | 39.16% below |
| all | /tasks | owner | All | no design screen · state absent | N/A | N/A |
| checklists | /tasks | owner | Phase checklists | no design screen · state absent | N/A | N/A |
| new-task | /tasks | owner | New task | no design screen · state absent | N/A | N/A |
| priority | /tasks | owner | Priority | no design screen · state absent | N/A | N/A |
| sort | /tasks | owner | Sort by | no design screen · state absent | N/A | N/A |
| task-menu | /tasks | owner | More for | no design screen · state absent | N/A | N/A |
| task-detail | /tasks | owner | Confirm the launch | no design screen · state absent | N/A | N/A |
| selected | /tasks | owner | Select sound check | #/tasks · page | 44.95% below | 45.85% below |
| follow-ups | /tasks/follow-ups | owner | Open | no design screen · no desktop route | N/A | N/A |
| handoff | /tasks/follow-ups | owner | Hand off follow-ups | no design screen · no desktop route | N/A | N/A |
| needs | /tasks/follow-ups | owner | Needs owner | no design screen · no desktop route | N/A | N/A |
| owned | /tasks/follow-ups | owner | Owned | no design screen · no desktop route | N/A | N/A |
| without | /tasks/follow-ups | owner | No follow-up | no design screen · no desktop route | N/A | N/A |
| call | `/follow-ups/[taskId]` | owner | Open | no design screen · no desktop route | N/A | N/A |
| ministries | /ministries | owner | Open | #/ministries · page | 45.65% below | 45.19% below |
| org | /ministries | owner | Organization view | no design screen · state absent | N/A | N/A |
| template | /ministries | owner | Set up from templates | no design screen · state absent | N/A | N/A |
| new-team | /ministries | owner | New ministry | no design screen · state absent | N/A | N/A |
| team | `/ministries/[teamId]` | owner | Open | #/ministries/worship · page | 58.12% below | 54.21% below |
| responsibilities | `/ministries/[teamId]` | owner | Responsibilities | no design screen · state absent | N/A | N/A |
| members | `/ministries/[teamId]` | owner | People | no design screen · state absent | N/A | N/A |
| training | `/ministries/[teamId]` | owner | Training | no design screen · state absent | N/A | N/A |
| history | `/ministries/[teamId]` | owner | History | no design screen · state absent | N/A | N/A |
| leader | `/ministries/[teamId]` | owner | Appoint leader | no design screen · state absent | N/A | N/A |
| role | `/ministries/[teamId]` | owner | Add role | no design screen · state absent | N/A | N/A |
| team-menu | `/ministries/[teamId]` | owner | More actions | no design screen · state absent | N/A | N/A |
| team-meeting | `/ministries/[teamId]` | owner | Plan team meeting | no design screen · state absent | N/A | N/A |
| review | /people/import | owner | Choose CSV | #/people/import · page | 78.57% below | 79.17% below |
| filtered | /people | owner | Stage → Prospect | no design screen · state absent | N/A | N/A |
| source | /people | owner | Source | no design screen · state absent | N/A | N/A |
| age | /people | owner | Adult or child | no design screen · state absent | N/A | N/A |
| commit-filter | /people | owner | Commitment | no design screen · state absent | N/A | N/A |
| retired | /people | owner | Retired | no design screen · state absent | N/A | N/A |
| history-evry | /people | owner | Ask Evry → History | #/people · overlay | 0.3% below | 4.29% below |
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
| first | /people | `hopeEmpty` | Open | #/people · page | 80.92% below | 81.89% below |
| maria | `/people/[personId]` | owner | Open | #/people/maria-santos · page | 54.22% below | 55.66% below |
| vision-detail | `/meetings/[meetingId]` | owner | Open | #/meetings/vision-12 · page | 47.63% below | 46.58% below |
| launch-hover | /people | owner | Hover Meetings | #/people · shell | 84.12% below | 84.3% below |
| pair | /people/duplicates | `hopeOwner` | Review | #/people/duplicates · page | 55.47% below | 54.64% below |
| toast | /overview | owner | Later: Set | no design screen · state absent | N/A | N/A |
| older | /me/check-in | owner | Older weeks | no design screen · state absent | N/A | N/A |
| call-contact | `/follow-ups/[taskId]` | owner | Contacted | no design screen · no desktop route | N/A | N/A |
| call-tried | `/follow-ups/[taskId]` | owner | Tried, no contact | no design screen · no desktop route | N/A | N/A |
| call-close | `/follow-ups/[taskId]` | owner | No longer needed | no design screen · no desktop route | N/A | N/A |
| warn | /people | owner | Pipeline → How warnings work | no design screen · state absent | N/A | N/A |
| pipeline-menu | /people | owner | Pipeline → Move LP | no design screen · state absent | N/A | N/A |
| review-fix | /people/import | owner | Choose CSV → Need a fix | no design screen · state absent | N/A | N/A |
| review-dup | /people/import | owner | Choose CSV → Duplicates | #/people/import · page | 74.5% below | 75.07% below |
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
| member-tasks | /tasks | member | Open | #/tasks · page | 58.06% below | 56.7% below |
| member-person | `/people/[personId]` | member | Open | #/people/maria-santos · page | 59.63% below | 59.91% below |
| member-meetings | /meetings | member | Open | #/meetings · page | 59.85% below | 58.35% below |
| member-teams | /ministries | member | Open | #/ministries · page | 44.72% below | 43.87% below |
| hope-overview | /overview | `hopeOwner` | Open | #/overview · page | 43.41% below | 41.34% below |
| network-member | /home | `graceStaff` | Open → /network | no design screen · role or destination | N/A | N/A |
| network-director | /home | `graceDirector` | Open → /network | no design screen · role or destination | N/A | N/A |
| catch-later | /overview/catch-up | `hopeOwner` | Open | no design screen · no desktop route | N/A | N/A |
| saved | /overview | owner | Open | #/overview · page · first week | 47.65% below | 47.91% below |
| call-done | `/follow-ups/[taskId]` | owner | Done without contact | no design screen · no desktop route | N/A | N/A |
| move | /people | owner | Pipeline → Move Mia | no design screen · state absent | N/A | N/A |
| pair-confirm | /people/duplicates | `hopeOwner` | Review → Merge | no design screen · state absent | N/A | N/A |
| pair-dismiss | /people/duplicates | `hopeOwner` | Review → Not a duplicate | no design screen · state absent | N/A | N/A |
| pair-reverse | /people/duplicates | `hopeOwner` | Review → Keep Casey Brooks instead | #/people/duplicates · page | 54.16% below | 54.04% below |
| notices-member | /notifications | member | Open | #/notifications · page | 50.28% below | 49.83% below |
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
| member-team | `/ministries/[teamId]` | member | Open | #/ministries/worship · page | 55.01% below | 51.69% below |
| member-meeting | `/meetings/[meetingId]` | member | Open | #/meetings/vision-12 · page | 52.64% below | 50.8% below |
| owner-notices | /notifications | riverside | Open | no design screen · role or destination | N/A | N/A |
| home-invite | /home | `endedResident` | Open → /my-discovery | no design screen · role or destination | N/A | N/A |
| overview-admin | /overview | admin | Open | no design screen · role or destination | N/A | N/A |
| admin-menu | /people | admin | Lena | no design screen · role or destination | N/A | N/A |
| member-menu | /people | member | Ruth | #/people · overlay | 23.08% below | 34.26% below |
| admin-rail | /people | admin | Hover Launch | no design screen · role or destination | N/A | N/A |
| member-rail | /people | member | Hover Launch | #/people · shell | 81.1% below | 82.1% below |
| home-empty | /home | `hopeEmpty` | Open → /overview | #/overview · page · first week | 45.33% below | 45.63% below |
| catch-empty | /overview/catch-up | `hopeEmpty` | Open | no design screen · no desktop route | N/A | N/A |
| dismissed-hope | /people/duplicates | `hopeOwner` | Dismissed | no design screen · state absent | N/A | N/A |
| admin-bell | /people | admin | Notifications | no design screen · role or destination | N/A | N/A |
| member-bell | /people | member | Notifications | #/people · overlay | 36.69% below | 40.48% below |
| member-notifications | /notifications | member | Open | #/notifications · page | 50.28% below | 49.83% below |
| toast-next | /overview | owner | Later: | no design screen · state absent | N/A | N/A |
| invite | `/home?returnTo=/tasks` | member | Open → /tasks | #/tasks · page | 58.06% below | 56.72% below |
| home-recursive | `/home?returnTo=/home` | owner | Open → /overview | #/overview · page · first week | 47.87% below | 48.03% below |
| person-join | `/people/[personId]` | owner | Add to a household | no design screen · state absent | N/A | N/A |
| more-people | /people | `hopeOwner` | Open | #/people · page | 65.95% below | 65.74% below |
| door-board | `/meetings/[meetingId]/check-in` | owner | Open | mobile · phone only | N/A | N/A |
| call-board | `/follow-ups/[taskId]` | owner | Open | mobile · phone only | N/A | N/A |
| bulk-date | /tasks | owner | Select sound check → Reschedule | no design screen · state absent | N/A | N/A |
| review-send | /people/import | `hopeEmpty` | Choose CSV → Import 2 people | no design screen · state absent | N/A | N/A |
| import-done | /people/import | `hopeEmpty` | Choose CSV → Import 2 people | no design screen · state absent | N/A | N/A |
| page-two | /people | `hopeOwner` | Pager 2 | #/people · page | 66.41% below | 66.16% below |

## Findings

Measurements are CSS pixels unless shown otherwise. Shared differences appear under the light pair when identical in dark. Theme-specific values use their own pair. Static examples beside empty data describe the captured state only. Keep server and role rules. A missing reference has evidence in the index and no invented visual delta.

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
| menu | Menu identity | Avatar and address | Name and seat | shots/menu-light-pair.png | drift | T-1038 |
| menu | Switcher | Church and network choices | Settings list in single-workspace seed | shots/menu-light-pair.png | drift | T-1038 |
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
| bell | Unread | Four notification rows and dots | Empty icon with explanation | shots/bell-light-pair.png | drift | T-1038 |
| bell | Mark all | Enabled | Disabled with empty seed | shots/bell-light-pair.png | drift | T-1038 |
| bell | See all | Footer below divided rows | Below empty illustration | shots/bell-light-pair.png | drift | T-1038 |
| bell | Overlay · x | 703.7 | 691 | shots/bell-light-pair.png | drift | T-1038 |
| bell | Overlay · y | 84 | 82 | shots/bell-light-pair.png | drift | T-1038 |
| bell | Overlay · width | 360 | 380 | shots/bell-light-pair.png | drift | T-1038 |
| bell | Overlay · height | 363.5 | 338.2 | shots/bell-light-pair.png | drift | T-1038 |
| bell | Overlay · padding | 6px | 8px | shots/bell-light-pair.png | drift | T-1038 |
| bell | Overlay · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/bell-dark-pair.png | drift | T-1038 |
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
| settings | Sidebar | Five destinations | Additional brand and Wiki entries | shots/settings-light-pair.png | drift | T-1040 |
| settings | Header | Close only | Extra icon beside close | shots/settings-light-pair.png | drift | T-1040 |
| settings | Church fields | Location and timezone | Lead planter and expanded address | shots/settings-light-pair.png | drift | T-1040 |
| settings | Overlay · shadow | rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px, rgba(255, 255, 255, 0.85) 0px 0px 0px 1px inset | rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px | shots/settings-light-pair.png | drift | T-1040 |
| settings | Overlay · shadow | rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px, rgba(255, 255, 255, 0.05) 0px 0px 0px 1px inset | rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px | shots/settings-dark-pair.png | drift | T-1040 |
| settings | Overlay · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/settings-dark-pair.png | drift | T-1040 |
| member | Rail order | Intelligence before Launch | Launch without Intelligence | shots/member-light-pair.png | drift | T-1038 |
| member | Access request | Ask for access button | Absent | shots/member-light-pair.png | not built yet | Deferred · No in-frame seat elevation request action |
| member | Summary card | Four statistics across 848.7px | Absent above filters | shots/member-light-pair.png | drift | T-1037 |
| member | All people | Large total at top left | Only pager shows total | shots/member-light-pair.png | wiring-only | T-1040 · `peopleReader.listPeople` total |
| member | Monthly additions | Green change chip | Missing | shots/member-light-pair.png | wiring-only | T-1040 · `plantPerson` `createdAt` in `listPeople` pages |
| member | Core group | Green headline count | Only in pipeline or filtered list | shots/member-light-pair.png | wiring-only | T-1040 · `listPeople` stages=core_group total |
| member | Benchmark | Progress against 50 | No benchmark here | shots/member-light-pair.png | wiring-only | T-1040 · `committedAdults.target` (ADULT_TARGET) and committed adult facts |
| member | Following up | Stage total | Only in board | shots/member-light-pair.png | wiring-only | T-1040 · `getPipelineData` groups[].total |
| member | Overdue count | Red submetric | Only individual warnings | shots/member-light-pair.png | wiring-only | T-1040 · `pipelineCard.activeParentDuties` warning |
| member | No contact | 14-day count | No total | shots/member-light-pair.png | wiring-only | T-1040 · `plantFacts.contact` people[].`lastContactedAt` and `recentDays` |
| member | Stage strip | Seven proportional colored runs | Absent | shots/member-light-pair.png | wiring-only | T-1040 · `listPeopleRequest.stages` and `peoplePage.total` for each stage |
| member | Stage legend | Colored dots and totals | Absent | shots/member-light-pair.png | wiring-only | T-1040 · `listPeople` filtered totals |
| member | Ready to talk | Green recommendation with avatars and Plan interviews | No equivalent | shots/member-light-pair.png | not built yet | Deferred · No matching three-visit interview recommendation or batch planner in People |
| member | Directory surface | Second row under summary | First card below title | shots/member-light-pair.png | drift | T-1037 |
| member | Tag filter | Removable Hyde Park chip | No tag chooser at rest | shots/member-light-pair.png | wiring-only | T-1040 · `personFields.listTags` and `listPeopleRequest.tags` |
| member | Additional filters | Single plus Filter | Individual controls | shots/member-light-pair.png | drift | T-1038 |
| member | Age filter | No dedicated button | Adult or child visible | shots/member-light-pair.png | drift | T-1038 |
| member | View switch | Two choices | Cards between List and Pipeline | shots/member-light-pair.png | drift | T-1038 |
| member | Person secondary line | Household, invitation or first visit | Contact detail or fallback | shots/member-light-pair.png | drift | T-1040 |
| member | Last contact column | Date or absent-contact status | Missing | shots/member-light-pair.png | wiring-only | T-1040 · `plantFacts.contact.people`[].`lastContactedAt` |
| member | Vision meetings column | Count plus green dots | Missing | shots/member-light-pair.png | wiring-only | T-1040 · meeting attendance records by person and meeting type |
| member | Ministry column | Team names | Missing | shots/member-light-pair.png | wiring-only | T-1040 · teams `personTeamCounts` and `teamNames` |
| member | Tags column | Colored chips | Missing | shots/member-light-pair.png | wiring-only | T-1040 · `personTagsResult.tags` |
| member | Row affordance | Right chevron | Name link only | shots/member-light-pair.png | drift | T-1040 |
| member | Stage badge | Stage-specific filled chips | Smaller inline chip with dot | shots/member-light-pair.png | drift | T-1037 |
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
| home-return | Messages position | Communication · third rail slot | Fourth Main link | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Rail order | Intelligence before Launch | Launch before Intelligence | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Summary card | Four statistics across 848.7px | Absent above filters | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | All people | Large total at top left | Only pager shows total | shots/home-return-light-pair.png | wiring-only | T-1040 · `peopleReader.listPeople` total |
| home-return | Monthly additions | Green change chip | Missing | shots/home-return-light-pair.png | wiring-only | T-1040 · `plantPerson` `createdAt` in `listPeople` pages |
| home-return | Core group | Green headline count | Only in pipeline or filtered list | shots/home-return-light-pair.png | wiring-only | T-1040 · `listPeople` stages=core_group total |
| home-return | Benchmark | Progress against 50 | No benchmark here | shots/home-return-light-pair.png | wiring-only | T-1040 · `committedAdults.target` (ADULT_TARGET) and committed adult facts |
| home-return | Following up | Stage total | Only in board | shots/home-return-light-pair.png | wiring-only | T-1040 · `getPipelineData` groups[].total |
| home-return | Overdue count | Red submetric | Only individual warnings | shots/home-return-light-pair.png | wiring-only | T-1040 · `pipelineCard.activeParentDuties` warning |
| home-return | No contact | 14-day count | No total | shots/home-return-light-pair.png | wiring-only | T-1040 · `plantFacts.contact` people[].`lastContactedAt` and `recentDays` |
| home-return | Stage strip | Seven proportional colored runs | Absent | shots/home-return-light-pair.png | wiring-only | T-1040 · `listPeopleRequest.stages` and `peoplePage.total` for each stage |
| home-return | Stage legend | Colored dots and totals | Absent | shots/home-return-light-pair.png | wiring-only | T-1040 · `listPeople` filtered totals |
| home-return | Ready to talk | Green recommendation with avatars and Plan interviews | No equivalent | shots/home-return-light-pair.png | not built yet | Deferred · No matching three-visit interview recommendation or batch planner in People |
| home-return | Directory surface | Second row under summary | First card below title | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Tag filter | Removable Hyde Park chip | No tag chooser at rest | shots/home-return-light-pair.png | wiring-only | T-1040 · `personFields.listTags` and `listPeopleRequest.tags` |
| home-return | Additional filters | Single plus Filter | Individual controls | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Age filter | No dedicated button | Adult or child visible | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Commitment filter | No dedicated button | Visible to manager | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | View switch | Two choices | Cards between List and Pipeline | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Download | Icon on toolbar right | Export CSV in header for managers | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Selection | Checkbox column | No row selectors | shots/home-return-light-pair.png | not built yet | Deferred · No People bulk selection workflow |
| home-return | Person secondary line | Household, invitation or first visit | Contact detail or fallback | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Last contact column | Date or absent-contact status | Missing | shots/home-return-light-pair.png | wiring-only | T-1040 · `plantFacts.contact.people`[].`lastContactedAt` |
| home-return | Vision meetings column | Count plus green dots | Missing | shots/home-return-light-pair.png | wiring-only | T-1040 · meeting attendance records by person and meeting type |
| home-return | Ministry column | Team names | Missing | shots/home-return-light-pair.png | wiring-only | T-1040 · teams `personTeamCounts` and `teamNames` |
| home-return | Tags column | Colored chips | Missing | shots/home-return-light-pair.png | wiring-only | T-1040 · `personTagsResult.tags` |
| home-return | Row affordance | Right chevron | Name link only | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Stage badge | Stage-specific filled chips | Smaller inline chip with dot | shots/home-return-light-pair.png | drift | T-1037 |
| home-return | Source column | No dedicated column | Visible | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Added column | No dedicated column | Visible | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Retired filter | Behind extra filters | Dedicated button | shots/home-return-light-pair.png | drift | T-1038 |
| home-return | Adult or child column | Absent | Between Commitment and Source | shots/home-return-light-pair.png | drift | T-1040 |
| home-return | Duplicate entry | Persistent count in sample | Conditional on `pairsToReview`, absent for zero | shots/home-return-light-pair.png | drift | T-1038 |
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
| list | Messages position | Communication · third rail slot | Fourth Main link | shots/list-light-pair.png | drift | T-1038 |
| list | Rail order | Intelligence before Launch | Launch before Intelligence | shots/list-light-pair.png | drift | T-1038 |
| list | Summary card | Four statistics across 848.7px | Absent above filters | shots/list-light-pair.png | drift | T-1037 |
| list | All people | Large total at top left | Only pager shows total | shots/list-light-pair.png | wiring-only | T-1040 · `peopleReader.listPeople` total |
| list | Monthly additions | Green change chip | Missing | shots/list-light-pair.png | wiring-only | T-1040 · `plantPerson` `createdAt` in `listPeople` pages |
| list | Core group | Green headline count | Only in pipeline or filtered list | shots/list-light-pair.png | wiring-only | T-1040 · `listPeople` stages=core_group total |
| list | Benchmark | Progress against 50 | No benchmark here | shots/list-light-pair.png | wiring-only | T-1040 · `committedAdults.target` (ADULT_TARGET) and committed adult facts |
| list | Following up | Stage total | Only in board | shots/list-light-pair.png | wiring-only | T-1040 · `getPipelineData` groups[].total |
| list | Overdue count | Red submetric | Only individual warnings | shots/list-light-pair.png | wiring-only | T-1040 · `pipelineCard.activeParentDuties` warning |
| list | No contact | 14-day count | No total | shots/list-light-pair.png | wiring-only | T-1040 · `plantFacts.contact` people[].`lastContactedAt` and `recentDays` |
| list | Stage strip | Seven proportional colored runs | Absent | shots/list-light-pair.png | wiring-only | T-1040 · `listPeopleRequest.stages` and `peoplePage.total` for each stage |
| list | Stage legend | Colored dots and totals | Absent | shots/list-light-pair.png | wiring-only | T-1040 · `listPeople` filtered totals |
| list | Ready to talk | Green recommendation with avatars and Plan interviews | No equivalent | shots/list-light-pair.png | not built yet | Deferred · No matching three-visit interview recommendation or batch planner in People |
| list | Directory surface | Second row under summary | First card below title | shots/list-light-pair.png | drift | T-1037 |
| list | Tag filter | Removable Hyde Park chip | No tag chooser at rest | shots/list-light-pair.png | wiring-only | T-1040 · `personFields.listTags` and `listPeopleRequest.tags` |
| list | Additional filters | Single plus Filter | Individual controls | shots/list-light-pair.png | drift | T-1038 |
| list | Age filter | No dedicated button | Adult or child visible | shots/list-light-pair.png | drift | T-1038 |
| list | Commitment filter | No dedicated button | Visible to manager | shots/list-light-pair.png | drift | T-1038 |
| list | View switch | Two choices | Cards between List and Pipeline | shots/list-light-pair.png | drift | T-1038 |
| list | Download | Icon on toolbar right | Export CSV in header for managers | shots/list-light-pair.png | drift | T-1038 |
| list | Selection | Checkbox column | No row selectors | shots/list-light-pair.png | not built yet | Deferred · No People bulk selection workflow |
| list | Person secondary line | Household, invitation or first visit | Contact detail or fallback | shots/list-light-pair.png | drift | T-1040 |
| list | Last contact column | Date or absent-contact status | Missing | shots/list-light-pair.png | wiring-only | T-1040 · `plantFacts.contact.people`[].`lastContactedAt` |
| list | Vision meetings column | Count plus green dots | Missing | shots/list-light-pair.png | wiring-only | T-1040 · meeting attendance records by person and meeting type |
| list | Ministry column | Team names | Missing | shots/list-light-pair.png | wiring-only | T-1040 · teams `personTeamCounts` and `teamNames` |
| list | Tags column | Colored chips | Missing | shots/list-light-pair.png | wiring-only | T-1040 · `personTagsResult.tags` |
| list | Row affordance | Right chevron | Name link only | shots/list-light-pair.png | drift | T-1040 |
| list | Stage badge | Stage-specific filled chips | Smaller inline chip with dot | shots/list-light-pair.png | drift | T-1037 |
| list | Source column | No dedicated column | Visible | shots/list-light-pair.png | drift | T-1040 |
| list | Added column | No dedicated column | Visible | shots/list-light-pair.png | drift | T-1040 |
| list | Retired filter | Behind extra filters | Dedicated button | shots/list-light-pair.png | drift | T-1038 |
| list | Adult or child column | Absent | Between Commitment and Source | shots/list-light-pair.png | drift | T-1040 |
| list | Duplicate entry | Persistent count in sample | Conditional on `pairsToReview`, absent for zero | shots/list-light-pair.png | drift | T-1038 |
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
| pipeline | Messages position | Communication · third rail slot | Fourth Main link | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Rail order | Intelligence before Launch | Launch before Intelligence | shots/pipeline-light-pair.png | drift | T-1038 |
| pipeline | Summary card | Four statistics across 848.7px | Absent above filters | shots/pipeline-light-pair.png | drift | T-1037 |
| pipeline | All people | Large total at top left | Only pager shows total | shots/pipeline-light-pair.png | wiring-only | T-1040 · `peopleReader.listPeople` total |
| pipeline | Monthly additions | Green change chip | Missing | shots/pipeline-light-pair.png | wiring-only | T-1040 · `plantPerson` `createdAt` in `listPeople` pages |
| pipeline | Core group | Green headline count | Only in pipeline or filtered list | shots/pipeline-light-pair.png | wiring-only | T-1040 · `listPeople` stages=core_group total |
| pipeline | Benchmark | Progress against 50 | No benchmark here | shots/pipeline-light-pair.png | wiring-only | T-1040 · `committedAdults.target` (ADULT_TARGET) and committed adult facts |
| pipeline | Following up | Stage total | Only in board | shots/pipeline-light-pair.png | wiring-only | T-1040 · `getPipelineData` groups[].total |
| pipeline | Overdue count | Red submetric | Only individual warnings | shots/pipeline-light-pair.png | wiring-only | T-1040 · `pipelineCard.activeParentDuties` warning |
| pipeline | No contact | 14-day count | No total | shots/pipeline-light-pair.png | wiring-only | T-1040 · `plantFacts.contact` people[].`lastContactedAt` and `recentDays` |
| pipeline | Stage strip | Seven proportional colored runs | Absent | shots/pipeline-light-pair.png | wiring-only | T-1040 · `listPeopleRequest.stages` and `peoplePage.total` for each stage |
| pipeline | Stage legend | Colored dots and totals | Absent | shots/pipeline-light-pair.png | wiring-only | T-1040 · `listPeople` filtered totals |
| pipeline | Ready to talk | Green recommendation with avatars and Plan interviews | No equivalent | shots/pipeline-light-pair.png | not built yet | Deferred · No matching three-visit interview recommendation or batch planner in People |
| pipeline | Directory surface | Second row under summary | First card below title | shots/pipeline-light-pair.png | drift | T-1037 |
| pipeline | Tag filter | Removable Hyde Park chip | No tag chooser at rest | shots/pipeline-light-pair.png | wiring-only | T-1040 · `personFields.listTags` and `listPeopleRequest.tags` |
| pipeline | Additional filters | Single plus Filter | Individual controls | shots/pipeline-light-pair.png | drift | T-1038 |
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
| pipeline | Duplicate entry | Persistent count in sample | Conditional on `pairsToReview`, absent for zero | shots/pipeline-light-pair.png | drift | T-1038 |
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
| personal | Messages position | Communication · third rail slot | Fourth Main link | shots/personal-light-pair.png | drift | T-1038 |
| personal | Rail order | Intelligence before Launch | Launch before Intelligence | shots/personal-light-pair.png | drift | T-1038 |
| personal | Badge | Only you inline | Smaller privacy indicator | shots/personal-light-pair.png | drift | T-1037 |
| personal | History | Immediately under privacy | Additional alert-state panel | shots/personal-light-pair.png | drift | T-1040 |
| personal | History matrix | Colored runs beside dates | Narrower, lower matrix | shots/personal-light-pair.png | drift | T-1040 |
| personal | Correction | Pencil at row end | Named correction controls | shots/personal-light-pair.png | drift | T-1040 |
| personal | Note | Filled example with character count | Empty textarea and counter | shots/personal-light-pair.png | drift | T-1040 |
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
| correct | Messages position | Communication · third rail slot | Fourth Main link | shots/correct-light-pair.png | drift | T-1038 |
| correct | Rail order | Intelligence before Launch | Launch before Intelligence | shots/correct-light-pair.png | drift | T-1038 |
| correct | Badge | Only you inline | Smaller privacy indicator | shots/correct-light-pair.png | drift | T-1037 |
| correct | History | Immediately under privacy | Additional alert-state panel | shots/correct-light-pair.png | drift | T-1040 |
| correct | History matrix | Colored runs beside dates | Narrower, lower matrix | shots/correct-light-pair.png | drift | T-1040 |
| correct | Correction | Pencil at row end | Named correction controls | shots/correct-light-pair.png | drift | T-1040 |
| correct | Note | Filled example with character count | Empty textarea and counter | shots/correct-light-pair.png | drift | T-1040 |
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
| steady | Messages position | Communication · third rail slot | Fourth Main link | shots/steady-light-pair.png | drift | T-1038 |
| steady | Rail order | Intelligence before Launch | Launch before Intelligence | shots/steady-light-pair.png | drift | T-1038 |
| steady | Badge | Only you inline | Smaller privacy indicator | shots/steady-light-pair.png | drift | T-1037 |
| steady | History | Immediately under privacy | Additional alert-state panel | shots/steady-light-pair.png | drift | T-1040 |
| steady | History matrix | Colored runs beside dates | Narrower, lower matrix | shots/steady-light-pair.png | drift | T-1040 |
| steady | Correction | Pencil at row end | Named correction controls | shots/steady-light-pair.png | drift | T-1040 |
| steady | Note | Filled example with character count | Empty textarea and counter | shots/steady-light-pair.png | drift | T-1040 |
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
| notifications | Messages position | Communication · third rail slot | Fourth Main link | shots/notifications-light-pair.png | drift | T-1038 |
| notifications | Rail order | Intelligence before Launch | Launch before Intelligence | shots/notifications-light-pair.png | drift | T-1038 |
| notifications | By area | Right summary panel | Unused right column | shots/notifications-light-pair.png | wiring-only | T-1040 · `readFirstPage` category and unread filters with `readMore` |
| notifications | Pause callout | Email pause and settings link | Absent in empty feed | shots/notifications-light-pair.png | wiring-only | T-1040 · address delivery state shown in Communication, Your address |
| notifications | Refresh | Updated just now | No timestamp | shots/notifications-light-pair.png | drift | T-1040 |
| notifications | Filter | All and Unread | Category added | shots/notifications-light-pair.png | drift | T-1038 |
| notifications | Feed | Time groups, colored icons and dots | Centered empty state in tested accounts | shots/notifications-light-pair.png | drift | T-1040 |
| notifications | Mark all | Dark action | Disabled at zero unread | shots/notifications-light-pair.png | drift | T-1037 |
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
| notifications | First content surface · height | 690.4 | 352.2 | shots/notifications-light-pair.png | drift | T-1037 |
| notifications | First content surface · padding | 20px 18px | 26px 18px | shots/notifications-light-pair.png | drift | T-1037 |
| notifications | First content surface · gap | normal | 8px | shots/notifications-light-pair.png | drift | T-1037 |
| notifications | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/notifications-dark-pair.png | drift | T-1038 |
| tasks | Messages position | Communication · third rail slot | Fourth Main link | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Rail order | Intelligence before Launch | Launch before Intelligence | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Scope count | Mine badge | Count outside tab | shots/tasks-light-pair.png | wiring-only | T-1040 · task `topLevelTotal` |
| tasks | Filter type | Type picker | Category and linked entity | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Due | Active week chip | Any default | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Priority | No visible picker | Separate filter | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Status | No visible chip | Highlighted removable status | shots/tasks-light-pair.png | drift | T-1038 |
| tasks | Sort | Due date | Explicit sort control | shots/tasks-light-pair.png | drift | T-1040 |
| tasks | Rows | Due buckets with initials at right | Upcoming group or empty result | shots/tasks-light-pair.png | drift | T-1040 |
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
| selected | Messages position | Communication · third rail slot | Fourth Main link | shots/selected-light-pair.png | drift | T-1038 |
| selected | Rail order | Intelligence before Launch | Launch before Intelligence | shots/selected-light-pair.png | drift | T-1038 |
| selected | Scope count | Mine badge | Count outside tab | shots/selected-light-pair.png | wiring-only | T-1040 · task `topLevelTotal` |
| selected | Filter type | Type picker | Category and linked entity | shots/selected-light-pair.png | drift | T-1038 |
| selected | Due | Active week chip | Any default | shots/selected-light-pair.png | drift | T-1038 |
| selected | Priority | No visible picker | Separate filter | shots/selected-light-pair.png | drift | T-1038 |
| selected | Status | No visible chip | Highlighted removable status | shots/selected-light-pair.png | drift | T-1038 |
| selected | Sort | Due date | Explicit sort control | shots/selected-light-pair.png | drift | T-1040 |
| selected | Rows | Due buckets with initials at right | Upcoming group or empty result | shots/selected-light-pair.png | drift | T-1040 |
| selected | Follow-up alert | Warm gradient and handoff | Separate Follow-ups entry | shots/selected-light-pair.png | wiring-only | T-1040 · follow-up queue and task `byDue.overdue` |
| selected | Return comparison | Late calls halve returns | No causal statement | shots/selected-light-pair.png | not built yet | Deferred · No validated attribution model for this claim |
| selected | Weekly progress | Ring by work type | Counts by status | shots/selected-light-pair.png | wiring-only | T-1040 · task category, due date and completion state |
| selected | Assigned by me | Third scope | Absent | shots/selected-light-pair.png | not built yet | Deferred · No corresponding assignment-origin filter |
| selected | Phase checklist | Preview and add panel | Header opens checklist chooser | shots/selected-light-pair.png | drift | T-1040 |
| selected | Linked filter | No standalone picker | Linked to before Team | shots/selected-light-pair.png | drift | T-1038 |
| selected | Team filter | No standalone picker | Dedicated Team picker | shots/selected-light-pair.png | drift | T-1038 |
| selected | Selection controls | Reassign beside Complete and Reschedule | Only Complete and Reschedule | shots/selected-light-pair.png | drift | T-1040 |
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
| ministries | Messages position | Communication · third rail slot | Fourth Main link | shots/ministries-light-pair.png | drift | T-1038 |
| ministries | Rail order | Intelligence before Launch | Launch before Intelligence | shots/ministries-light-pair.png | drift | T-1038 |
| ministries | Mode | Teams and Org chart | Ministries and Organization view | shots/ministries-light-pair.png | drift | T-1038 |
| ministries | Roles | Fraction and progress track | Single count without denominator | shots/ministries-light-pair.png | wiring-only | T-1040 · role list and `activeCount` |
| ministries | Health | Three progress rings | Leader and role totals | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Training | Progress per card | Absent from tiles | shots/ministries-light-pair.png | wiring-only | T-1040 · team training program attendance |
| ministries | Leader gaps | Large action panel with candidate names | Shorter leaderless list | shots/ministries-light-pair.png | drift | T-1040 |
| ministries | Candidates | Suggested skilled people | No suggestion in panel | shots/ministries-light-pair.png | wiring-only | T-1040 · `personMatch.skills` and `leaderCandidates` |
| ministries | Card order | Status beside icon above title | Title before state | shots/ministries-light-pair.png | drift | T-1040 |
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
| team | Messages position | Communication · third rail slot | Fourth Main link | shots/team-light-pair.png | drift | T-1038 |
| team | Rail order | Intelligence before Launch | Launch before Intelligence | shots/team-light-pair.png | drift | T-1038 |
| team | Identity | Large tinted music icon | Smaller neutral mark | shots/team-light-pair.png | drift | T-1037 |
| team | Leader | Inline below title | Separate right panel | shots/team-light-pair.png | drift | T-1040 |
| team | Tabs | Meetings | Right meeting card | shots/team-light-pair.png | drift | T-1040 |
| team | Chart | Tab | Organization card | shots/team-light-pair.png | drift | T-1040 |
| team | People | Integrated role assignments | Separate tab | shots/team-light-pair.png | drift | T-1040 |
| team | History | No tab | Separate tab | shots/team-light-pair.png | drift | T-1040 |
| team | Roles | Two-column assignment tiles | Empty roles prompt | shots/team-light-pair.png | drift | T-1040 |
| team | Training | Matrix below roles | Separate Training tab | shots/team-light-pair.png | drift | T-1040 |
| team | Team health | Rings in sidebar | Leader and Meetings panels | shots/team-light-pair.png | drift | T-1040 |
| team | Responsibilities | Sidebar list | Separate tab | shots/team-light-pair.png | drift | T-1040 |
| team | Documents | No upper sidebar link | Dedicated panel | shots/team-light-pair.png | drift | T-1040 |
| team | Ministry glyph | 28px | 20px | shots/team-light-pair.png | drift | T-1037 |
| team | Create affordance | Add member | Appoint leader and Add role | shots/team-light-pair.png | drift | T-1040 |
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
| team | First content surface · height | 409.3 | 400.2 | shots/team-light-pair.png | drift | T-1037 |
| team | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/team-dark-pair.png | drift | T-1038 |
| review | Messages position | Communication · third rail slot | Fourth Main link | shots/review-light-pair.png | drift | T-1038 |
| review | Rail order | Intelligence before Launch | Launch before Intelligence | shots/review-light-pair.png | drift | T-1038 |
| review | File | Name and count | Name and short count line | shots/review-light-pair.png | drift | T-1040 |
| review | Header exit | Cancel | Choose another file | shots/review-light-pair.png | drift | T-1040 |
| review | Stepper | Match columns | Fixed header schema | shots/review-light-pair.png | not built yet | Deferred · No arbitrary column mapping |
| review | Review index | Step three | Step two | shots/review-light-pair.png | drift | T-1040 |
| review | Fourth tile | Empty rows | Rows in file | shots/review-light-pair.png | drift | T-1040 |
| review | Invalid rows | Errors segment | Need a fix | shots/review-light-pair.png | drift | T-1040 |
| review | Default selection | Duplicates highlighted | All when sample clean | shots/review-light-pair.png | drift | T-1040 |
| review | Matching record | Avatar and reason | No match for sample | shots/review-light-pair.png | drift | T-1040 |
| review | Row actions | Merge, Add new, Skip | Add new and Skip | shots/review-light-pair.png | drift | T-1040 |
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
| history-evry | History | Dated conversations and status | Empty message | shots/history-evry-light-pair.png | drift | T-1040 |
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
| review-dup | Messages position | Communication · third rail slot | Fourth Main link | shots/review-dup-light-pair.png | drift | T-1038 |
| review-dup | Rail order | Intelligence before Launch | Launch before Intelligence | shots/review-dup-light-pair.png | drift | T-1038 |
| review-dup | File | Name and count | Name and short count line | shots/review-dup-light-pair.png | drift | T-1040 |
| review-dup | Header exit | Cancel | Choose another file | shots/review-dup-light-pair.png | drift | T-1040 |
| review-dup | Stepper | Match columns | Fixed header schema | shots/review-dup-light-pair.png | not built yet | Deferred · No arbitrary column mapping |
| review-dup | Review index | Step three | Step two | shots/review-dup-light-pair.png | drift | T-1040 |
| review-dup | Fourth tile | Empty rows | Rows in file | shots/review-dup-light-pair.png | drift | T-1040 |
| review-dup | Invalid rows | Errors segment | Need a fix | shots/review-dup-light-pair.png | drift | T-1040 |
| review-dup | Duplicate review body | Matching candidates with choices | Empty subset with no candidate rows | shots/review-dup-light-pair.png | drift | T-1040 |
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
| member-tasks | Rail order | Intelligence before Launch | Launch without Intelligence | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Access request | Ask for access button | Absent | shots/member-tasks-light-pair.png | not built yet | Deferred · No in-frame seat elevation request action |
| member-tasks | Scope count | Mine badge | Count outside tab | shots/member-tasks-light-pair.png | wiring-only | T-1040 · task `topLevelTotal` |
| member-tasks | Filter type | Type picker | Category and linked entity | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Due | Active week chip | Any default | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Priority | No visible picker | Separate filter | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Status | No visible chip | Highlighted removable status | shots/member-tasks-light-pair.png | drift | T-1038 |
| member-tasks | Sort | Due date | Explicit sort control | shots/member-tasks-light-pair.png | drift | T-1040 |
| member-tasks | Rows | Due buckets with initials at right | Upcoming group or empty result | shots/member-tasks-light-pair.png | drift | T-1040 |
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
| member-teams | Rail order | Intelligence before Launch | Launch without Intelligence | shots/member-teams-light-pair.png | drift | T-1038 |
| member-teams | Access request | Ask for access button | Absent | shots/member-teams-light-pair.png | not built yet | Deferred · No in-frame seat elevation request action |
| member-teams | Mode | Teams and Org chart | Ministries and Organization view | shots/member-teams-light-pair.png | drift | T-1038 |
| member-teams | Roles | Fraction and progress track | Single count without denominator | shots/member-teams-light-pair.png | wiring-only | T-1040 · role list and `activeCount` |
| member-teams | Health | Three progress rings | Leader and role totals | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Training | Progress per card | Absent from tiles | shots/member-teams-light-pair.png | wiring-only | T-1040 · team training program attendance |
| member-teams | Leader gaps | Large action panel with candidate names | Shorter leaderless list | shots/member-teams-light-pair.png | drift | T-1040 |
| member-teams | Candidates | Suggested skilled people | No suggestion in panel | shots/member-teams-light-pair.png | wiring-only | T-1040 · `personMatch.skills` and `leaderCandidates` |
| member-teams | Card order | Status beside icon above title | Title before state | shots/member-teams-light-pair.png | drift | T-1040 |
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
| notices-member | Rail order | Intelligence before Launch | Launch without Intelligence | shots/notices-member-light-pair.png | drift | T-1038 |
| notices-member | Access request | Ask for access button | Absent | shots/notices-member-light-pair.png | not built yet | Deferred · No in-frame seat elevation request action |
| notices-member | By area | Right summary panel | Unused right column | shots/notices-member-light-pair.png | wiring-only | T-1040 · `readFirstPage` category and unread filters with `readMore` |
| notices-member | Pause callout | Email pause and settings link | Absent in empty feed | shots/notices-member-light-pair.png | wiring-only | T-1040 · address delivery state shown in Communication, Your address |
| notices-member | Refresh | Updated just now | No timestamp | shots/notices-member-light-pair.png | drift | T-1040 |
| notices-member | Filter | All and Unread | Category added | shots/notices-member-light-pair.png | drift | T-1038 |
| notices-member | Feed | Time groups, colored icons and dots | Centered empty state in tested accounts | shots/notices-member-light-pair.png | drift | T-1040 |
| notices-member | Mark all | Dark action | Disabled at zero unread | shots/notices-member-light-pair.png | drift | T-1037 |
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
| notices-member | First content surface · height | 690.4 | 352.2 | shots/notices-member-light-pair.png | drift | T-1037 |
| notices-member | First content surface · padding | 20px 18px | 26px 18px | shots/notices-member-light-pair.png | drift | T-1037 |
| notices-member | First content surface · gap | normal | 8px | shots/notices-member-light-pair.png | drift | T-1037 |
| notices-member | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/notices-member-dark-pair.png | drift | T-1038 |
| member-team | Rail order | Intelligence before Launch | Launch without Intelligence | shots/member-team-light-pair.png | drift | T-1038 |
| member-team | Access request | Ask for access button | Absent | shots/member-team-light-pair.png | not built yet | Deferred · No in-frame seat elevation request action |
| member-team | Identity | Large tinted music icon | Smaller neutral mark | shots/member-team-light-pair.png | drift | T-1037 |
| member-team | Tabs | Meetings | Right meeting card | shots/member-team-light-pair.png | drift | T-1040 |
| member-team | Chart | Tab | Organization card | shots/member-team-light-pair.png | drift | T-1040 |
| member-team | People | Integrated role assignments | Separate tab | shots/member-team-light-pair.png | drift | T-1040 |
| member-team | History | No tab | Separate tab | shots/member-team-light-pair.png | drift | T-1040 |
| member-team | Roles | Two-column assignment tiles | Empty roles prompt | shots/member-team-light-pair.png | drift | T-1040 |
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
| member-team | First content surface · height | 409.3 | 320.3 | shots/member-team-light-pair.png | drift | T-1037 |
| member-team | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-team-dark-pair.png | drift | T-1038 |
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
| member-menu | Menu identity | Avatar and address | Name and seat | shots/member-menu-light-pair.png | drift | T-1038 |
| member-menu | Switcher | Church and network choices | Settings list in single-workspace seed | shots/member-menu-light-pair.png | drift | T-1038 |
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
| member-rail | Tip · y | 394.6 | 381.7 | shots/member-rail-light-pair.png | drift | T-1038 |
| member-rail | Tip · height | 30.8 | 30.6 | shots/member-rail-light-pair.png | drift | T-1038 |
| member-rail | Tip · line height | 18.85px | 18.5714px | shots/member-rail-light-pair.png | drift | T-1038 |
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
| member-bell | Unread | Four notification rows and dots | Empty icon with explanation | shots/member-bell-light-pair.png | drift | T-1038 |
| member-bell | Mark all | Enabled | Disabled with empty seed | shots/member-bell-light-pair.png | drift | T-1038 |
| member-bell | See all | Footer below divided rows | Below empty illustration | shots/member-bell-light-pair.png | drift | T-1038 |
| member-bell | Overlay · x | 703.7 | 708 | shots/member-bell-light-pair.png | drift | T-1038 |
| member-bell | Overlay · y | 84 | 82 | shots/member-bell-light-pair.png | drift | T-1038 |
| member-bell | Overlay · width | 360 | 380 | shots/member-bell-light-pair.png | drift | T-1038 |
| member-bell | Overlay · height | 363.5 | 338.2 | shots/member-bell-light-pair.png | drift | T-1038 |
| member-bell | Overlay · padding | 6px | 8px | shots/member-bell-light-pair.png | drift | T-1038 |
| member-bell | Overlay · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-bell-dark-pair.png | drift | T-1038 |
| member-notifications | Rail order | Intelligence before Launch | Launch without Intelligence | shots/member-notifications-light-pair.png | drift | T-1038 |
| member-notifications | Access request | Ask for access button | Absent | shots/member-notifications-light-pair.png | not built yet | Deferred · No in-frame seat elevation request action |
| member-notifications | By area | Right summary panel | Unused right column | shots/member-notifications-light-pair.png | wiring-only | T-1040 · `readFirstPage` category and unread filters with `readMore` |
| member-notifications | Pause callout | Email pause and settings link | Absent in empty feed | shots/member-notifications-light-pair.png | wiring-only | T-1040 · address delivery state shown in Communication, Your address |
| member-notifications | Refresh | Updated just now | No timestamp | shots/member-notifications-light-pair.png | drift | T-1040 |
| member-notifications | Filter | All and Unread | Category added | shots/member-notifications-light-pair.png | drift | T-1038 |
| member-notifications | Feed | Time groups, colored icons and dots | Centered empty state in tested accounts | shots/member-notifications-light-pair.png | drift | T-1040 |
| member-notifications | Mark all | Dark action | Disabled at zero unread | shots/member-notifications-light-pair.png | drift | T-1037 |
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
| member-notifications | First content surface · height | 690.4 | 352.2 | shots/member-notifications-light-pair.png | drift | T-1037 |
| member-notifications | First content surface · padding | 20px 18px | 26px 18px | shots/member-notifications-light-pair.png | drift | T-1037 |
| member-notifications | First content surface · gap | normal | 8px | shots/member-notifications-light-pair.png | drift | T-1037 |
| member-notifications | Page title · ink | rgb(236, 238, 242) | rgb(238, 240, 244) | shots/member-notifications-dark-pair.png | drift | T-1038 |
| invite | Rail order | Intelligence before Launch | Launch without Intelligence | shots/invite-light-pair.png | drift | T-1038 |
| invite | Access request | Ask for access button | Absent | shots/invite-light-pair.png | not built yet | Deferred · No in-frame seat elevation request action |
| invite | Scope count | Mine badge | Count outside tab | shots/invite-light-pair.png | wiring-only | T-1040 · task `topLevelTotal` |
| invite | Filter type | Type picker | Category and linked entity | shots/invite-light-pair.png | drift | T-1038 |
| invite | Due | Active week chip | Any default | shots/invite-light-pair.png | drift | T-1038 |
| invite | Priority | No visible picker | Separate filter | shots/invite-light-pair.png | drift | T-1038 |
| invite | Status | No visible chip | Highlighted removable status | shots/invite-light-pair.png | drift | T-1038 |
| invite | Sort | Due date | Explicit sort control | shots/invite-light-pair.png | drift | T-1040 |
| invite | Rows | Due buckets with initials at right | Upcoming group or empty result | shots/invite-light-pair.png | drift | T-1040 |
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
| more-people | Messages position | Communication · third rail slot | Fourth Main link | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Rail order | Intelligence before Launch | Launch before Intelligence | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Summary card | Four statistics across 848.7px | Absent above filters | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | All people | Large total at top left | Only pager shows total | shots/more-people-light-pair.png | wiring-only | T-1040 · `peopleReader.listPeople` total |
| more-people | Monthly additions | Green change chip | Missing | shots/more-people-light-pair.png | wiring-only | T-1040 · `plantPerson` `createdAt` in `listPeople` pages |
| more-people | Core group | Green headline count | Only in pipeline or filtered list | shots/more-people-light-pair.png | wiring-only | T-1040 · `listPeople` stages=core_group total |
| more-people | Benchmark | Progress against 50 | No benchmark here | shots/more-people-light-pair.png | wiring-only | T-1040 · `committedAdults.target` (ADULT_TARGET) and committed adult facts |
| more-people | Following up | Stage total | Only in board | shots/more-people-light-pair.png | wiring-only | T-1040 · `getPipelineData` groups[].total |
| more-people | Overdue count | Red submetric | Only individual warnings | shots/more-people-light-pair.png | wiring-only | T-1040 · `pipelineCard.activeParentDuties` warning |
| more-people | No contact | 14-day count | No total | shots/more-people-light-pair.png | wiring-only | T-1040 · `plantFacts.contact` people[].`lastContactedAt` and `recentDays` |
| more-people | Stage strip | Seven proportional colored runs | Absent | shots/more-people-light-pair.png | wiring-only | T-1040 · `listPeopleRequest.stages` and `peoplePage.total` for each stage |
| more-people | Stage legend | Colored dots and totals | Absent | shots/more-people-light-pair.png | wiring-only | T-1040 · `listPeople` filtered totals |
| more-people | Ready to talk | Green recommendation with avatars and Plan interviews | No equivalent | shots/more-people-light-pair.png | not built yet | Deferred · No matching three-visit interview recommendation or batch planner in People |
| more-people | Directory surface | Second row under summary | First card below title | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Tag filter | Removable Hyde Park chip | No tag chooser at rest | shots/more-people-light-pair.png | wiring-only | T-1040 · `personFields.listTags` and `listPeopleRequest.tags` |
| more-people | Additional filters | Single plus Filter | Individual controls | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Age filter | No dedicated button | Adult or child visible | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Commitment filter | No dedicated button | Visible to manager | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | View switch | Two choices | Cards between List and Pipeline | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Download | Icon on toolbar right | Export CSV in header for managers | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Selection | Checkbox column | No row selectors | shots/more-people-light-pair.png | not built yet | Deferred · No People bulk selection workflow |
| more-people | Person secondary line | Household, invitation or first visit | Contact detail or fallback | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Last contact column | Date or absent-contact status | Missing | shots/more-people-light-pair.png | wiring-only | T-1040 · `plantFacts.contact.people`[].`lastContactedAt` |
| more-people | Vision meetings column | Count plus green dots | Missing | shots/more-people-light-pair.png | wiring-only | T-1040 · meeting attendance records by person and meeting type |
| more-people | Ministry column | Team names | Missing | shots/more-people-light-pair.png | wiring-only | T-1040 · teams `personTeamCounts` and `teamNames` |
| more-people | Tags column | Colored chips | Missing | shots/more-people-light-pair.png | wiring-only | T-1040 · `personTagsResult.tags` |
| more-people | Row affordance | Right chevron | Name link only | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Stage badge | Stage-specific filled chips | Smaller inline chip with dot | shots/more-people-light-pair.png | drift | T-1037 |
| more-people | Source column | No dedicated column | Visible | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Added column | No dedicated column | Visible | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Retired filter | Behind extra filters | Dedicated button | shots/more-people-light-pair.png | drift | T-1038 |
| more-people | Adult or child column | Absent | Between Commitment and Source | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Pagination | Footer below six rows | Sticky range and pages over list bottom | shots/more-people-light-pair.png | drift | T-1040 |
| more-people | Duplicate entry | Persistent count in sample | Conditional on `pairsToReview`, absent for zero | shots/more-people-light-pair.png | drift | T-1038 |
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
| door-board | Roster | Expected and Here segments | Single list with attendance state | shots/door-board-light-pair.png | drift | T-1040 |
| door-board | Guest marks | Initials and check badges | Leading circles | shots/door-board-light-pair.png | drift | T-1040 |
| door-board | Action bar | Single walk-in action | Walk-in and Finish | shots/door-board-light-pair.png | drift | T-1040 |
| call-board | Header | Countdown on phone | Breadcrumb and assignment | shots/call-board-light-pair.png | drift | T-1040 |
| call-board | Actions | Call and Text | Email for seeded contact | shots/call-board-light-pair.png | drift | T-1040 |
| call-board | Outcomes | Stacked phone choices | Wide radio list | shots/call-board-light-pair.png | drift | T-1040 |
| page-two | Messages position | Communication · third rail slot | Fourth Main link | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Rail order | Intelligence before Launch | Launch before Intelligence | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Summary card | Four statistics across 848.7px | Absent above filters | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | All people | Large total at top left | Only pager shows total | shots/page-two-light-pair.png | wiring-only | T-1040 · `peopleReader.listPeople` total |
| page-two | Monthly additions | Green change chip | Missing | shots/page-two-light-pair.png | wiring-only | T-1040 · `plantPerson` `createdAt` in `listPeople` pages |
| page-two | Core group | Green headline count | Only in pipeline or filtered list | shots/page-two-light-pair.png | wiring-only | T-1040 · `listPeople` stages=core_group total |
| page-two | Benchmark | Progress against 50 | No benchmark here | shots/page-two-light-pair.png | wiring-only | T-1040 · `committedAdults.target` (ADULT_TARGET) and committed adult facts |
| page-two | Following up | Stage total | Only in board | shots/page-two-light-pair.png | wiring-only | T-1040 · `getPipelineData` groups[].total |
| page-two | Overdue count | Red submetric | Only individual warnings | shots/page-two-light-pair.png | wiring-only | T-1040 · `pipelineCard.activeParentDuties` warning |
| page-two | No contact | 14-day count | No total | shots/page-two-light-pair.png | wiring-only | T-1040 · `plantFacts.contact` people[].`lastContactedAt` and `recentDays` |
| page-two | Stage strip | Seven proportional colored runs | Absent | shots/page-two-light-pair.png | wiring-only | T-1040 · `listPeopleRequest.stages` and `peoplePage.total` for each stage |
| page-two | Stage legend | Colored dots and totals | Absent | shots/page-two-light-pair.png | wiring-only | T-1040 · `listPeople` filtered totals |
| page-two | Ready to talk | Green recommendation with avatars and Plan interviews | No equivalent | shots/page-two-light-pair.png | not built yet | Deferred · No matching three-visit interview recommendation or batch planner in People |
| page-two | Directory surface | Second row under summary | First card below title | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Tag filter | Removable Hyde Park chip | No tag chooser at rest | shots/page-two-light-pair.png | wiring-only | T-1040 · `personFields.listTags` and `listPeopleRequest.tags` |
| page-two | Additional filters | Single plus Filter | Individual controls | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Age filter | No dedicated button | Adult or child visible | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Commitment filter | No dedicated button | Visible to manager | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | View switch | Two choices | Cards between List and Pipeline | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Download | Icon on toolbar right | Export CSV in header for managers | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Selection | Checkbox column | No row selectors | shots/page-two-light-pair.png | not built yet | Deferred · No People bulk selection workflow |
| page-two | Person secondary line | Household, invitation or first visit | Contact detail or fallback | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Last contact column | Date or absent-contact status | Missing | shots/page-two-light-pair.png | wiring-only | T-1040 · `plantFacts.contact.people`[].`lastContactedAt` |
| page-two | Vision meetings column | Count plus green dots | Missing | shots/page-two-light-pair.png | wiring-only | T-1040 · meeting attendance records by person and meeting type |
| page-two | Ministry column | Team names | Missing | shots/page-two-light-pair.png | wiring-only | T-1040 · teams `personTeamCounts` and `teamNames` |
| page-two | Tags column | Colored chips | Missing | shots/page-two-light-pair.png | wiring-only | T-1040 · `personTagsResult.tags` |
| page-two | Row affordance | Right chevron | Name link only | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Stage badge | Stage-specific filled chips | Smaller inline chip with dot | shots/page-two-light-pair.png | drift | T-1037 |
| page-two | Source column | No dedicated column | Visible | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Added column | No dedicated column | Visible | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Retired filter | Behind extra filters | Dedicated button | shots/page-two-light-pair.png | drift | T-1038 |
| page-two | Adult or child column | Absent | Between Commitment and Source | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Pagination | Footer below six rows | Sticky range and pages over list bottom | shots/page-two-light-pair.png | drift | T-1040 |
| page-two | Duplicate entry | Persistent count in sample | Conditional on `pairsToReview`, absent for zero | shots/page-two-light-pair.png | drift | T-1038 |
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
