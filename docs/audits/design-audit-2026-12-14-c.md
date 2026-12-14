# Design audit C · 14 December 2026

Audited a448cef921650fe8d58ef44a0ff26e45384383a4 against the same revision of `design/everyfield-ui.html`. All paths starting with `shots/` resolve under `~/dev/everyfield_v3/.notes/design-audit-2026-12-14/audit-c/`. This is a baseline. D-4126 assigns the 90% iteration loop to the fix tasks.

819 app and email captures, 59 HTML captures and 117 side-by-side comparisons with an equal number of diffs. All single views and diffs are 1440 × 900. Pairs are 2880 × 900. Across 61 scored states, no theme results were at or above 90%. 6867 finding rows include 6800 drift, 14 wiring-only and 53 deferred observations. Counts include repeated theme and role findings.

## What Sebastian should look at first

* **The light background is present on this build.** Both the HTML frame and product root compute to #F2F4F7, dark `#0F1115`. A field or raised navigation container can still read as part of the page. The white fill against #F2F4F7 is about 1.10 to 1. The field edge is a one-pixel shadow of `rgba(22, 30, 46, .13)`, about #E1E2E4 over white and 1.30 to 1 against white. Both sides use it. Focus adds an ink edge and blue halo. See `shots/focus-email-pair.png` and `shots/app-inputs-pair.png`. These are contrast measurements, not claims about every browser or the earlier video.
* **The reference itself sets the corner variables to zero.** Its pill-surface class gives the navigation a white fill and faint layered shadows. The captured owner has those surfaces too. The top tab container grows from about 490 to 587 px, the utility cluster contracts from 228 to 178 px and the center group changes order. See `shots/owner-settings-seats-pair.png`. Avoid inferring a missing global CSS file or inventing a new radius from the class name.
* **Settings changes structure.** The church dialog retains a 1040 × 720 panel and 240 px column. The extra rows push most of the design's quick preferences below the fold. Compare `shots/open-entry-pair.png`, `shots/owner-settings-church-pair.png` and `shots/bottom-church.png`. Seats and Sharing instead use 880 px pages with separate sections. The account, notification and organization variants need their existing permission boundaries preserved.
* **Sign-in is closest when entering through the invitation.** Both email boxes are 400 × 44 px. The green mark grows from 400 to 460 px and shifts left 40 and up 60. The expiry and password reveal affordances change the form geometry. Compare `shots/invite-login-pair.png` with `shots/signin-pair.png`.
* **The two answer choices are deliberate domain limits.** Meeting RSVP accepts confirmed or declined. Intelligence accepts yes or not yet. The third answers shown in the prototype are deferred. The two public email preference systems have different scopes. A single church unsubscribe permission cannot reproduce three independently editable switches.

T-1037 covers shared surfaces and control styles. T-1038 owns the shell. T-1042 covers the remaining visual and wiring changes. A row describes an observable difference. It does not authorize removing role-specific or accessible UI, changing wording, or implementing new data. “Deferred” excludes the item from the target. Data labels identify the available read or component in wiring-only rows.

## How to read and reproduce the scores

The score table doubles as a comparison index. Append `.png` to either stem under `shots/`. Prefix both stems with `dark-` for dark. The app stem plus `-pair.png` has HTML left and app right. The same stem plus `-diff.png` locates changed pixels. For example, `shots/dark-open-entry-pair.png` compares in-app navigation. A dash means there is no counterpart in that theme. The **Mean** is the state score averaged equally over available themes. Separate states and viewers stay separate. For a URL with multiple scored rows, use the arithmetic mean of its distinct state means, counting the index separately from a direct link. Any failing state still needs review. App-only states and unbuilt features contribute no denominator.

Captures used the local seeded production **build** from `bin/app up` on its own throwaway Postgres, headed Google Chrome through Playwright Chromium 159.0.8154.59 under `bin/dev browser run`, CSS viewport 1440 × 900, scale 1. The browser probe reported Headless false. Scripts used the app persona helper, including Daniel at Harvest Point, the empty New Hope owner, plant admin and member, pending signup, network admin, sending-church owner and resident. Product dark uses ef-theme. HTML used file://, its hash router, theme switch, data chooser and own modal functions. Both start at the top. Long specimen pages scroll to the corresponding heading, email row or phone row. Scroll positions within independent galleries can differ. Emails use light HTML only. The public site, browser chrome, prototype toolbar, inactive dialogs, example phone hardware and fixture selector are outside scoring. Better UI, layout, typography and accessibility informed the review. Impeccable was unavailable as agreed with Jonah. No external example was needed to override or resolve the HTML.

**Raw diff.** From the worktree, with A pointing to the evidence directory, run `python3 "$A/add.py"`, `evf run -- node "$A/diff.cjs"` and `python3 "$A/score.py"`. The last column gives raw changed pixel counts out of 1,296,000 on each side. An RGB pixel changes if any channel differs by more than 8 levels. Red to yellow marks a change, gray is context. Raw counts include all chrome and differing names. They are diagnostics, not the fidelity percentage. The paired sheets were visually inspected, including dark variants. `pairs.tsv` orders the review sheets. The raw diagnostic is deliberately unmasked.

**Structural score (D-4130).** A full viewport rewards blank space and penalizes different lists, timestamps and device mockups. Each scored view instead uses the element correspondences in `maps.py` and the computed boxes and styles saved as `<stem>.json`. For each matched element average the passing fraction in each applicable group, with equal group weight. Geometry compares x, y, width and height within 1 CSS px after rounding to hundredths. For email, phone, control and component specimen comparisons the origin is the first matched element. Other views use viewport coordinates. Spacing compares padding and gap. Paint compares background, top and bottom edges, radius, shadow, opacity and outline. Type compares primary family, size, weight, line height, tracking and foreground for text-bearing or field elements. Normalize zero borders, transparent shadow placeholders, default gaps, normal tracking and fallback family names. Other CSS values compare exactly. A computed difference may be visually subtle or equivalent under a different color serialization. Rows retain subpixel changes even inside tolerance.

Each match contributes its group mean. Each additional actionable observation in `notes.py` contributes one zero, including wiring-only omissions. Divide the sum by matches plus those observations and multiply by 100. The property rows describe the matched elements, with no additional penalty per printed property. A missing feature is never assigned a zero. Seed names, count values, timestamps and fixture copy are not compared as text. Wrapping can still affect geometry. Scores are conservative structural estimates for these views, not percentages of identical pixels. The matched elements are a sample and the separately weighted observations make the scores sensitive to the chosen list. The component and phone scores describe pattern similarity across different hosts, not desktop designs of those phones.

**Evidence limits.** The scripts use genuine rendered components. `batch`, `dark`, `more`, `extra`, `forms`, `controls` and `sweep` cover navigation and interaction. `fixtures` uses shipped scenario pages. `public`, `inv`, `results`, `restore`, `att` and `finalstates` use synthetic link states or mocked replies for unavailable, successful and failed outcomes. Some fixture props replace serialized React input on a local page. `mount`, `loading.py`, `errors` and `naming` isolate actual component exports or extracted route JSX within the local layout. The frame retains the host tab during these simulations. These captures show rendering, not server delivery, authorization, error propagation or destructive operation tests. Only the indicated foreground is comparable. The source occurrence appendix groups shared patterns, it does not prove that every possible data-dependent instance has been opened. Live invitation delivery, real expired records, bounced mail and all possible cross-feature nested dialog combinations have not been verified.

## Router and entry inventory

Paths are relative to `apps/web/src/app`. The router appendix lists the file, including parallel-slot and grouped variants. Feature branches below refer to `apps/web/src/features`. For every row, only the named HTML states match. All other outcomes in that row have **no design screen**. The capture register enumerates the app-only images and their themes. Without a counterpart there is no meaningful diff, pair or score. Supplementary controls and intermediate steps are indexed by the parent comparison when they only exercise one piece of it.

| URL or entry | How to get there and what changes | HTML and evidence stems |
|---|---|---|
| /signin | Sign in from the public navigation or hit a protected page while signed out. A safe `returnTo` changes the instruction. Hover, focus, submit invalid values, then simulate failed authentication. Existing sessions show Continue, invitation, pending church or pending Discovery. | #/signin shows the invitation version. signin, signin-return, signin-hover, signin-focus, signin-invalid, signin-failed, session-* |
| /home | Successful sign-in or Go home resolves the viewer, pending setup and safe destination. The route redirects and has no stable UI of its own. | no design screen. owner-overview, signup-onboarding or signin |
| /register | Start your church from Sign in. Load registration options, enter a code or follow the access link. An enabled kind opens name, email, password and organization when required. Submit incomplete, then reach the sign-in-required reply. | no design screen. register, register-ready, register-unavailable, register-invalid, register-sender, register-network, register-next |
| /join/[code] | Follow a shared code. Invalid returns to code entry, limited shows retry, early access offers all kinds, organization limits kinds and attaches the organization. Existing account with an organization code is directed to Sharing. A seat uses `InvitationByCode`. | no distinct design screen. join-bad is direct. join-early_access, join-organization and join-rate_limited use `RegisterScreen` fixtures on /register. Seat form uses #/mobile |
| /invitation | Follow the email fragment or seat code. Missing, expired or unavailable proofs, wrong account, seated, linked and already eligible viewers diverge. Signed-out recipient chooses creation or existing account. Accept, conflict or continue after joining. Residency asks for two sharing permissions, then accept, decline via confirmation or see an existing link. | #/mobile seat creation and #/signin for existing user. invitation, invite-*, flow-*, resident-confirm, resident-accepted, resident-declined, resident-already_linked |
| /invitation/offer | Sign in with a pending offered seat. Without a session go to sign-in. Without an offer the viewer lands at home. A pending church or Discovery offer has different secondary actions. | no design screen. invitation-offer, owner-invitation-offer-check, fixture-offer-* |
| /verify-email | Open verification mail. Missing, unreadable, expired with known email, already confirmed, pending, submitting and confirmed are separate outcomes. Resend is offered only with an address. | no design screen. verify-* |
| /recover-password | Forgot password from sign-in. Enter an email, send, see pending, accepted or delayed with resend. | no design screen. recover-password, recovery-busy, recover-sent, recovery-delayed |
| /reset-password | Follow recovery mail. Missing proof points back to recovery. Valid proof opens password and confirmation. Submit for pending or success. | no design screen. reset-password, reset-linked, reset-loading, reset-complete |
| /onboarding | Verified signup enters setup. Unverified and delayed mail gate it. Plant owners can resume at the earliest incomplete step, choose, skip or pause. step=church, journey, launch, team and finish are clamped to progress. Discovery conversion uses start=church. Organization provisioning can request a name. Member, organization, unavailable and held-lead states branch separately. | #/onboarding is only the selected journey. signup-onboarding, step-*, phase-*, selected-phase, paused, fixture-naming-* |
| /account-deletion | Account → Delete your account if offered. Confirm or keep. Revisit from the restricted page with proof or enter email and password. | no design screen. dialog-personal, account-deletion, owner-account-deletion, account-* |
| /workspace-deletion | Plant owner → Church profile → bottom → Delete church plant account. Type matching church name to enable confirmation. | no design screen. dialog-plant, workspace-deletion, owner-workspace-deletion, workspace-* |
| /organization-deletion | Organization owner → Organization profile → Delete organization. Type the organization name. Ordinary access can ask for proof. | no design screen. dialog-org, organization-deletion, network-organization-deletion, fixture-org-* |
| /confirm-email | Change email in Account, then follow the new-address mail. Sign in if necessary. Missing/invalid, expired, valid, success and failure use the restricted screen. | no design screen. confirm-email, owner-confirm-email-check, confirm-*, result-* |
| /connections/respond | Open the connection invitation with its link context or invitation ID. Missing and unknown requests are unavailable. The recipient can connect, decline, retry after a lost reply or encounter refusal. | no design screen. connections-respond, owner-connections-respond*, connect-* |
| /email-preferences/[token] | Personal notification footer. The category link can be invalid, unavailable, expired, enabled or already off. Stop mail or turn it back on. | no design screen for the personal category. email-preferences-* |
| /email-preferences/church/[token] | Church message footer. Inspect one church permission. Stop delivery, undo within the window or arrive after it. | #/mobile Email preferences is the closest structural match. email-preferences-church-bad, church-* |
| /unsubscribe/[token] | Church unsubscribe footer. Confirm the stop. Already stopped, undoable, restored, too late, unavailable and invalid use the same view with a different heading. | no separate design screen. unsubscribe-* |
| /rsvp/[token] | Meeting email. Bad or withdrawn link, pending invitation, expired, closed or previously answered. Answered may be confirmed, declined or cleared. | #/mobile Public RSVP and RSVP confirmed. rsvp-bad, response-* |
| /rsvp/preview | Preview a meeting invitation. Yes and Can't make it change local state. Show invitation again resets without sending. | #/mobile pending and confirmed. rsvp-preview, rsvp-preview-yes, rsvp-preview-no |
| /missing and unmatched URLs | Follow a stale signed-in route or an unknown top-level path. Try bad person, ministry and meeting IDs or a nonexistent settings section. | no design screen. owner-missing, 404, owner-people-bad, owner-ministries-bad, owner-meetings-bad, owner-settings-bad |
| Error and loading boundaries | Root error, global document error, frame exception and People, Ministries, Meetings or Documents segment errors render retry views. Use People and Overview state switcher in the HTML for loading, denied and error. | #/people and #/overview only. fixture-root, fixture-global, fixture-frame, fixture-people, fixture-ministries, fixture-meetings, fixture-documents, fixture-pload, fixture-oload, fixture-plock, fixture-olock |

### Settings, roles and slots

Read the frame's `settings/page.tsx`, `settings/[section]/page.tsx`, `@settings/settings/{page,[section]/page}.tsx` and `@settings/default.tsx` together. Direct dialog pages authorize the actor and provide an off-screen heading. The parallel route loads the dialog seed. The default slot supports opening it from a mounted frame. From Overview use the rail Settings link, then choose a section. Alternatively paste its URL. `settings/model.ts` defines `offeredSections`, `firstSection`, `sectionAt` and the deletion predicates. Owner and admin see the plant profile, brand and Wiki. Only owners get workspace deletion. Organizations offer their profile. Seats needs an admin with its slot. Sharing needs a plant and its slot. A pending signup has only account, other account viewers can also have notifications.

| Route | Viewer, entry and states | HTML or absence | App evidence |
|---|---|---|---|
| /settings | First permitted dialog. Owner gets Church, network gets Organization, member or resident gets Notifications, signup gets Account. | #/settings defaults to Church. Use matching section where available. | owner-settings, network-settings, member-settings, resident-settings, signup-settings, open-entry |
| /settings/church | Owner or admin. Edit name, change zone, scroll for warnings, digest and deletion. Save, cancel, close with unsaved changes or encounter load and save errors. | #/settings/church | owner-settings-church, admin-church, entry-church, church-dirty, church-discard, bottom-church, open-zone, preview-loading, preview-failure, dirty-*, save-*, dialog-plant |
| /settings/brand | Plant admin. Pick a logo, inspect previews or scroll to contact fields. Empty, saved, low contrast and file rejection. | no design screen | owner-settings-brand, entry-brand, bottom-brand, preview-saved, preview-pale, brand-file-error |
| /settings/organization | Network or sending church. Edit profile. Owner may request deletion. | no design screen | network-settings-organization, entry-organization, dialog-org |
| /settings/notifications | Toggle an in-app or email channel. Roles determine rows. Personal settings and reminders may precede categories. | #/settings/notifications | owner-settings-notifications, entry-notifications, network-settings-notifications, resident-settings-notifications, member-settings, preference-focus, bottom-notifications |
| /settings/wiki | Plant admin. Change source precedence, including empty and ordered groups. | no design screen | owner-settings-wiki, entry-wiki, wiki-reorder, preview-empty, preview-ordered |
| /settings/account | Choose Your account or enter directly. Profile, avatar, email change, password dialog, zone, session controls, preferred Wiki and eligible deletion. | #/settings/account | owner-settings-account, entry-account, bottom-account, open-password, open-change, dialog-sessions, dialog-personal, admin-account, network-settings-account, resident-settings-account, signup-settings-account |
| /settings/seats | Dedicated page via settings list or direct. Admin invites by email, chooses role and opens removal with duty reassignment. Member encounters a lock panel. | #/settings/seats | owner-settings-seats, admin-seats, network-settings-seats, bottom-seats, seat-invalid, open-remove, member-settings-seats |
| /settings/sharing | Dedicated page. Plant admin opens Connect, sharing toggles or Leave. Member sees read-only groups. Organization context does not offer the plant editor. | #/settings/sharing | owner-settings-sharing, admin-sharing, member-settings-sharing, network-sharing, bottom-sharing, open-connect, open-leave |
| /settings/[section] | Unknown section invokes `notFound`. Known disallowed section shows an unavailable message. | no design screen | owner-settings-bad, network-denied, member-settings-church |

For deletion evidence, pending means inside the cancellation window, skew is the near-deadline fixture, late is past the deadline, purging disables reversal, purged shows completion, cancelled shows retention and keep exercises cancellation. The organization variants use the same `DeletionStatusScreen` with organization subject. Access controls and proof screens are separate. No deletion was committed.

### Cross-app patterns

The HTML Foundations page covers brand, color, type, shape, elevation and width. It puts the input gallery in **#/components → Inputs and selection**. See ref-foundations, ref-components, ref-inputs, ref-buttons, ref-overlays and ref-empty. The app equivalents are /design/foundations and /design/controls. Use the state stems below with the capture register. Overlays that have no corresponding design screen are examples of their shared pattern only.

| Pattern | How to reproduce | Evidence |
|---|---|---|
| Text, email, telephone, password | Start sign-in or registration. In Controls → Inputs use Full name, Email or Phone. The nickname example is disabled. | signin-*, register-invalid, reset-linked, app-inputs, focus-email |
| Search and choice | People search for an absent string. Open Stage. Try the controls gallery Stage and Search fields. | owner-people, search-none, open-filter, selected-select, focus-search |
| Date and time | Plan a meeting or open a prayer answer in Intelligence → Attestations. Choose Yes. The HTML answer modal has a calendar glyph. | open-meeting, date-open, validation-meeting, attest, attest-yes, renew |
| Textarea | Meeting notes, New task or Send feedback. The design uses a tall note box and live counter. | focus-note, open-task, open-feedback |
| Checkbox, radio, toggle | Controls → Selection shows checked, mixed, disabled, segmented and on/off examples. Account kind and notification preferences show product uses. | app-selection, register-network, preference-focus, owner-settings-sharing |
| File | Settings → Brand, account photo or People → Import. Select an unsupported file. File pickers have no generic visible HTML file example. | owner-settings-brand, owner-settings-account, import-file-error, brand-file-error, visit-owner-documents-church-1 |
| Creation, edit and confirmation | Use Add person, New ministry, Plan a meeting, New task, Edit stages, Remove seat, Leave or the deletion action. | open-person, validation-person, open-ministry, open-meeting, open-task, visit-network-organization-pipeline-1, open-remove, open-leave, dialog-* |
| Modal, menu, sheet, tooltip, palette, toast | In Controls → Overlays activate Move Maria, Hide article, guide, More, Who is coming, command palette or success toast. | control-move, control-hide, control-open, control-more, control-who, control-command, control-success, control-plaindialog, control-plainpopover |
| Empty and partial content | Open each destination with `hopeEmpty`. Some routes still contain seeded work. Compare the actual no-people view, no church documents, no assessments, no sent feedback, empty catch-up, filtered zero results and the Controls empty specimen. | empty-*, visit-`hopeEmpty`-*, search-none, preview-empty, app-feedback |
| Interaction series | In /design/controls hover the target, focus it, depress the mouse, release it. “Selected” records after release even if a field only gained focus. | hover-, focus-, active- and selected- followed by text, email, tel, note, search, select, checkbox, radio or switch. Loading and disabled examples also appear in app-buttons and recovery-busy. |

### Email and public page reference check

Checked the HTML page registry, settings links, both rows of #/mobile and all six #/emails examples. Neither /privacy nor /terms has a corresponding UI HTML page. Both are excluded from visual comparison. Marketing home, Access, Discovery and Oversight are excluded. The signed-in Discovery conversion path is distinct.

| HTML example in order | How to reach the equivalent | Renderer and coverage |
|---|---|---|
| Seat invitation | Settings → Seats → invite an admin | `mail0` uses jobs/templates.ts `invitationTemplate` with Daniel Reyes and Harvest Point Church. |
| Meeting invitation | Messages composer with an RSVP link | `mail1` uses contracts/communication/email.ts `renderEmailHtml` in preview mode and the RSVP merge field. |
| Church announcement | Messages composer, personalized letter | `mail2` uses the same renderer with example paragraphs and signature. |
| Notification | Follow-up notice delivery | `mail3` uses jobs/templates.ts `emailHtml` with a representative notification layout. |
| Weekly digest | Scheduled digest notification | `mail4` uses the same renderer with illustrative digest text. |
| RSVP confirmation | After answering the public link | `ref-mail5` only. No dedicated matching confirmation template located. |

`mail.mjs` builds the five previews without sending. `em` captures the resulting documents. These are renderer examples. Differences in the authored paragraphs, subject lines or modeled payloads need checking against a real message before changing a template. The prototype's From, To, explanatory text and browser-like mail header are outside the emitted body. The white card and its typography, action, branding and footer are in scope. A layout omission is distinct from a missing mail job.

## How the differences arose

Dates and PR numbers below come from file history, patch searches and blame at the audited commit. A commit without a PR number in its subject is identified by hash. Dates mark evidence of the implementation or a change in requirements, not proof of intent.

* **Background, corners and controls.** 6bef438c4 (Oct 7) put the light gray frame in the HTML. 37733bc59 (Oct 18, #83) introduced `AppShell` foundations. a8bc6f622 (Oct 18, #99) added shared controls and overlays. Blame still attributes controls.css line 176 to it. e7fa0046c (Oct 20, #171) set zero corner tokens in the HTML. The current white raised fills, faint edges and square corners are consistent with that reference. The captured build does not establish what made earlier QA frames appear white.
* **Entry and setup.** 408437345 (Oct 18, #113) already used the larger 460px mark in `AuthFrame`.tsx. 0b7d02d9b (Oct 18, #122) added onboarding and conversion. 76ee65934 (Oct 19, #127) added real invitation acceptance. b89d7ce8b and ba3be17d5 (Dec 9) added short codes and organization entry paths. Real account and resume states explain the additional forms and choices.
* **Settings and shell.** 275f624d4 (Oct 18, #114) introduced account settings. 99ff53dd2 (Oct 20, #157) already contains separate Seats and Sharing page files. 808577efb (Nov 21, #1210) moved the first-paint seed to the Settings segment. The direct-page heading and parallel slot explain the different backdrop. ce2f817bb (Nov 30) added personal Wiki preference, 0904bc934 (Dec 5) account and organization deletion, and 263372518 (Dec 13) reminder nudges. The prototype's five sections no longer describe all settings.
* **Empty, error and dialog layouts.** 37313a5c7 (Oct 19, #124) added the People boundary. ba4c98ea4 and 8a14d8f54 (Nov 14) landed dashboard and intelligence work. e31925efc (Nov 13) added feedback and its own status UI. The resulting live retry panels, permission states and empty checklists use different compositions from the static examples.
* **RSVP, opt-outs and delivered mail.** 172e21018 (Oct 21, #184) added meeting RSVP. fe8677e5b (Oct 23, #276) added personal notification preferences. c0cd3c9e9 (Oct 28, #345) supplied communication email rendering and 1e15befb8 (Nov 9) added per-church message opt-out. c0ff8f08e (Nov 19, #1050) moved outbox code. aebaa8ebf (Dec 4), 4a0086151 (Dec 8) and b89d7ce8b (Dec 9) changed invitation expiry, notification mail and codes. The generic renderer and independently composed church letters account for much of the email variation.
* **November hypothesis.** 941a03d30 (#846) and 604b3f643 (#847) on Nov 17 addressed effects, listeners and state. The evidence predates those changes in several areas. The log does not support attributing every visual difference to one November refactor.

## Comparison index and state scores

| Screen or state | HTML capture stem | Light % | Dark % | Mean % | 90% | Changed pixels L / D |
|---|---|---:|---:|---:|---|---:|
| invite-login | ref-signin | 72.4 | 72.11 | 72.25 | below | 63601 / 70541 |
| signin | ref-signin | 67.71 | 67.41 | 67.56 | below | 140642 / 161496 |
| selected-phase | ref-onboarding | 78.05 | 76.78 | 77.41 | below | 215471 / 221562 |
| owner-settings-church | ref-church | 52.48 | 52.15 | 52.31 | below | 529396 / 316703 |
| open-entry | ref-church | 53.39 | 53.05 | 53.22 | below | 593120 / 310689 |
| owner-settings-account | ref-account | 60.11 | 59.68 | 59.89 | below | 526885 / 316195 |
| owner-settings-notifications | ref-notifications | 56.77 | 56.41 | 56.59 | below | 538766 / 331367 |
| owner-settings-seats | ref-seats | 46.21 | 46.12 | 46.16 | below | 677328 / 570074 |
| owner-settings-sharing | ref-sharing | 42.9 | 42.71 | 42.8 | below | 633996 / 547734 |
| open-feedback | ref-feedback | 64.14 | 63.95 | 64.05 | below | 970228 / 484318 |
| empty-people | ref-empty-people | 67.54 | 67.11 | 67.33 | below | 125649 / 204404 |
| empty-overview | ref-empty-overview | 50.26 | 49.91 | 50.08 | below | 579096 / 610996 |
| fixture-people | ref-people-error | 59.75 | 59.51 | 59.63 | below | 134025 / 224822 |
| response-pending | ref-mobile | 50.58 | 50.35 | 50.47 | below | 614711 / 559760 |
| rsvp-preview | ref-mobile | 44.85 | 44.61 | 44.73 | below | 627550 / 557786 |
| response-confirmed | `ref-mobile2` | 28.0 | 28.0 | 28.0 | below | 555340 / 490865 |
| invite-signed_out | `ref-mobile2` | 39.82 | 39.63 | 39.73 | below | 874280 / 874270 |
| church-open | `ref-mobile2` | 41.37 | 41.37 | 41.37 | below | 548522 / 467631 |
| design-foundations | ref-foundations | 71.88 | 70.83 | 71.35 | below | 79917 / 83693 |
| design-controls | ref-components | 59.66 | 59.02 | 59.34 | below | 317963 / 373373 |
| app-buttons | ref-buttons | 70.09 | 70.09 | 70.09 | below | 506461 / 594320 |
| app-inputs | ref-inputs | 64.93 | 64.93 | 64.93 | below | 346103 / 608651 |
| app-selection | ref-inputs | 47.48 | 46.43 | 46.95 | below | 342379 / 640671 |
| control-move | ref-overlays | 69.78 | 69.35 | 69.56 | below | 1117651 / 715219 |
| app-feedback | ref-empty | 62.71 | 62.29 | 62.5 | below | 324974 / 818074 |
| `mail0` | `ref-mail0` | 40.33 | — | 40.33 | below | 1029508 / — |
| `mail1` | `ref-mail1` | 46.25 | — | 46.25 | below | 1051131 / — |
| `mail2` | `ref-mail2` | 52.38 | — | 52.38 | below | 1063218 / — |
| `mail3` | `ref-mail3` | 43.18 | — | 43.18 | below | 1108837 / — |
| `mail4` | `ref-mail4` | 29.76 | — | 29.76 | below | 1088267 / — |
| fixture-pload | ref-people-loading | 55.77 | 55.77 | 55.77 | below | 238510 / 442512 |
| fixture-oload | ref-overview-loading | 38.69 | 38.69 | 38.69 | below | 456444 / 678245 |
| fixture-plock | ref-people-noaccess | 66.83 | 66.19 | 66.51 | below | 131532 / 288205 |
| fixture-olock | ref-overview-noaccess | 63.83 | 63.45 | 63.64 | below | 114408 / 625891 |
| fixture-frame | ref-overview-error | 53.87 | 53.61 | 53.74 | below | 139340 / 383255 |
| owner-settings | ref-church | 52.48 | 52.15 | 52.31 | below | 529363 / 316595 |
| admin-church | ref-church | 53.33 | 53.0 | 53.16 | below | 527976 / 321849 |
| admin-account | ref-account | 59.09 | 58.67 | 58.88 | below | 529872 / 324863 |
| admin-seats | ref-seats | 46.04 | 45.94 | 45.99 | below | 677334 / 573809 |
| admin-sharing | ref-sharing | 42.9 | 42.71 | 42.8 | below | 633999 / 551428 |
| entry-account | ref-account | 62.32 | 61.87 | 62.09 | below | 590753 / 310312 |
| entry-church | ref-church | 53.39 | 53.05 | 53.22 | below | 593183 / 310714 |
| entry-notifications | ref-notifications | 58.86 | 58.49 | 58.67 | below | 603035 / 325884 |
| member-settings | ref-notifications | 66.54 | 66.38 | 66.46 | below | 534946 / 344054 |
| member-settings-sharing | ref-sharing | 45.83 | 45.51 | 45.67 | below | 625695 / 585007 |
| network-settings-account | ref-account | 68.97 | 68.27 | 68.62 | below | 525226 / 318961 |
| network-settings-notifications | ref-notifications | 66.95 | 66.57 | 66.76 | below | 515254 / 317337 |
| network-settings-seats | ref-seats | 51.15 | 50.89 | 51.02 | below | 684065 / 651392 |
| resident-settings | ref-notifications | 64.85 | 64.68 | 64.77 | below | 521214 / 322937 |
| resident-settings-account | ref-account | 67.68 | 66.96 | 67.32 | below | 530843 / 324787 |
| resident-settings-notifications | ref-notifications | 65.08 | 64.68 | 64.88 | below | 521252 / 322923 |
| signup-settings | ref-account | 63.11 | 62.62 | 62.86 | below | 497491 / 314950 |
| signup-settings-account | ref-account | 63.11 | 62.62 | 62.86 | below | 497578 / 314954 |
| control-more | ref-overlays | 74.49 | 72.59 | 73.54 | below | 643897 / 607474 |
| control-command | ref-overlays | 75.75 | 74.09 | 74.92 | below | 1071060 / 637962 |
| control-success | ref-overlays | 61.61 | 61.61 | 61.61 | below | 626253 / 607260 |
| rsvp-preview-yes | `ref-mobile2` | 33.59 | 33.59 | 33.59 | below | 567788 / 499523 |
| focus-email | ref-inputs | 80.26 | 80.26 | 80.26 | below | 348327 / 610769 |
| renew | ref-renew | 53.48 | 52.96 | 53.22 | below | 1013948 / 348584 |
| attest | ref-attest | 52.0 | 51.6 | 51.8 | below | 934023 / 288309 |
| attest-yes | ref-attest | 52.71 | 52.31 | 52.51 | below | 930436 / 287091 |

## Findings

All positions and sizes are CSS pixels unless units are shown. x and y give the upper-left corner. w and h are border-box dimensions. Theme is light unless prefixed dark-. Search for a stem from the score table to see its measured and observed differences.

| Screen and state | Element and property | HTML | App | Evidence | Class | Fix |
|---|---|---|---|---|---|---|
| `invite-login` | tagline · color | `rgba(246, 240, 233, 0.72)` | `oklab(0.957864 0.00357231 0.010814 / 0.72)` | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | mark · x | `402.5` | `362.5` | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | mark · y | `574` | `514` | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | mark · w | `400` | `460` | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | mark · h | `400` | `460` | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | form · y | `220.09` | `219.47` | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | form · h | `459.81` | `461.06` | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | notice · y | `220.09` | `219.47` | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | notice · h | `73.69` | `87.69` | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | notice · padding | `18px 20px` | `14px 16px` | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | avatar · x | `888.75` | `884.75` | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | avatar · y | `240.94` | `233.47` | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | avatar · border radius | `50%` | `3.35544e+07px` | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | avatar · line height | `17.4px` | `16px` | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | title · y | `321.78` | `335.16` | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | title · h | `49.3` | `37.39` | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | title · line height | `49.3px` | `37.4px` | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | subtitle · y | `379.08` | `380.55` | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | email · y | `423.38` | `424.84` | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | email · h | `18.84` | `18.56` | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | email · line height | `18.85px` | `18.5714px` | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | field · y | `448.22` | `449.41` | `shots/invite-login-pair.png` | drift | T-1037 |
| `invite-login` | envelope · y | `461.22` | `462.41` | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | envelope · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | envelope · font size | `18px` | `14px` | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | envelope · line height | `18px` | `20.3px` | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | email text · y | `459.06` | `449.41` | `shots/invite-login-pair.png` | drift | T-1037 |
| `invite-login` | email text · h | `22.3` | `44` | `shots/invite-login-pair.png` | drift | T-1037 |
| `invite-login` | email text · padding | `1px 2px` | `0px` | `shots/invite-login-pair.png` | drift | T-1037 |
| `invite-login` | password · y | `508.22` | `509.41` | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | password · w | `58.58` | `400` | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | password · h | `18.84` | `18.56` | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | password · line height | `18.85px` | `18.5714px` | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | forgot · y | `508.22` | `509.41` | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | forgot · h | `18.84` | `18.56` | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | forgot · line height | `18.85px` | `18.5714px` | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | password field · y | `533.06` | `533.97` | `shots/invite-login-pair.png` | drift | T-1037 |
| `invite-login` | lock · y | `546.06` | `546.97` | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | lock · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | lock · font size | `18px` | `14px` | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | lock · line height | `18px` | `20.3px` | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | password text · y | `543.91` | `533.97` | `shots/invite-login-pair.png` | drift | T-1037 |
| `invite-login` | password text · w | `344` | `306` | `shots/invite-login-pair.png` | drift | T-1037 |
| `invite-login` | password text · h | `22.3` | `44` | `shots/invite-login-pair.png` | drift | T-1037 |
| `invite-login` | password text · padding | `1px 2px` | `0px` | `shots/invite-login-pair.png` | drift | T-1037 |
| `invite-login` | submit · y | `593.06` | `593.97` | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | footer · y | `661.06` | `661.97` | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | footer · h | `18.84` | `18.56` | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | footer · line height | `18.85px` | `18.5714px` | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | Password visibility | no trailing control | eye button reduces available text width | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | Password glyph | lock font icon | SVG lock | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | Email glyph | mail font icon | SVG envelope | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | Invitation detail | two lines ending in role | expiry line under role | `shots/invite-login-pair.png` | drift | T-1042 |
| `invite-login` | Footer action | Start your church | Create an account switches mode | `shots/invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | brand · box shadow | `none` | `rgba(255, 255, 255, 0.07) 0px 0px 0px 1px inset` | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | tagline · color | `rgba(246, 240, 233, 0.72)` | `oklab(0.957864 0.00357231 0.010814 / 0.72)` | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | mark · x | `402.5` | `362.5` | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | mark · y | `574` | `514` | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | mark · w | `400` | `460` | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | mark · h | `400` | `460` | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | form · y | `220.09` | `219.47` | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | form · h | `459.81` | `461.06` | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | notice · y | `220.09` | `219.47` | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | notice · h | `73.69` | `87.69` | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | notice · padding | `18px 20px` | `14px 16px` | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | avatar · x | `888.75` | `884.75` | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | avatar · y | `240.94` | `233.47` | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | avatar · border radius | `50%` | `3.35544e+07px` | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | avatar · line height | `17.4px` | `16px` | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | title · y | `321.78` | `335.16` | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | title · h | `49.3` | `37.39` | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | title · line height | `49.3px` | `37.4px` | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | subtitle · y | `379.08` | `380.55` | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | email · y | `423.38` | `424.84` | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | email · h | `18.84` | `18.56` | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | email · line height | `18.85px` | `18.5714px` | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | field · y | `448.22` | `449.41` | `shots/dark-invite-login-pair.png` | drift | T-1037 |
| `dark-invite-login` | envelope · y | `461.22` | `462.41` | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | envelope · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | envelope · font size | `18px` | `14px` | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | envelope · line height | `18px` | `20.3px` | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | email text · y | `459.06` | `449.41` | `shots/dark-invite-login-pair.png` | drift | T-1037 |
| `dark-invite-login` | email text · h | `22.3` | `44` | `shots/dark-invite-login-pair.png` | drift | T-1037 |
| `dark-invite-login` | email text · padding | `1px 2px` | `0px` | `shots/dark-invite-login-pair.png` | drift | T-1037 |
| `dark-invite-login` | password · y | `508.22` | `509.41` | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | password · w | `58.58` | `400` | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | password · h | `18.84` | `18.56` | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | password · line height | `18.85px` | `18.5714px` | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | forgot · y | `508.22` | `509.41` | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | forgot · h | `18.84` | `18.56` | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | forgot · line height | `18.85px` | `18.5714px` | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | password field · y | `533.06` | `533.97` | `shots/dark-invite-login-pair.png` | drift | T-1037 |
| `dark-invite-login` | lock · y | `546.06` | `546.97` | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | lock · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | lock · font size | `18px` | `14px` | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | lock · line height | `18px` | `20.3px` | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | password text · y | `543.91` | `533.97` | `shots/dark-invite-login-pair.png` | drift | T-1037 |
| `dark-invite-login` | password text · w | `344` | `306` | `shots/dark-invite-login-pair.png` | drift | T-1037 |
| `dark-invite-login` | password text · h | `22.3` | `44` | `shots/dark-invite-login-pair.png` | drift | T-1037 |
| `dark-invite-login` | password text · padding | `1px 2px` | `0px` | `shots/dark-invite-login-pair.png` | drift | T-1037 |
| `dark-invite-login` | submit · y | `593.06` | `593.97` | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | footer · y | `661.06` | `661.97` | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | footer · h | `18.84` | `18.56` | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | footer · line height | `18.85px` | `18.5714px` | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | Password visibility | no trailing control | eye button reduces available text width | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | Password glyph | lock font icon | SVG lock | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | Email glyph | mail font icon | SVG envelope | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | Invitation detail | two lines ending in role | expiry line under role | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `dark-invite-login` | Footer action | Start your church | Create an account switches mode | `shots/dark-invite-login-pair.png` | drift | T-1042 |
| `signin` | tagline · color | `rgba(246, 240, 233, 0.72)` | `oklab(0.957864 0.00357231 0.010814 / 0.72)` | `shots/signin-pair.png` | drift | T-1042 |
| `signin` | mark · x | `402.5` | `362.5` | `shots/signin-pair.png` | drift | T-1042 |
| `signin` | mark · y | `574` | `514` | `shots/signin-pair.png` | drift | T-1042 |
| `signin` | mark · w | `400` | `460` | `shots/signin-pair.png` | drift | T-1042 |
| `signin` | mark · h | `400` | `460` | `shots/signin-pair.png` | drift | T-1042 |
| `signin` | form · y | `220.09` | `277.31` | `shots/signin-pair.png` | drift | T-1042 |
| `signin` | form · h | `459.81` | `345.38` | `shots/signin-pair.png` | drift | T-1042 |
| `signin` | title · y | `321.78` | `277.31` | `shots/signin-pair.png` | drift | T-1042 |
| `signin` | title · h | `49.3` | `37.39` | `shots/signin-pair.png` | drift | T-1042 |
| `signin` | title · line height | `49.3px` | `37.4px` | `shots/signin-pair.png` | drift | T-1042 |
| `signin` | subtitle · y | `379.08` | `322.7` | `shots/signin-pair.png` | drift | T-1042 |
| `signin` | email · y | `423.38` | `367` | `shots/signin-pair.png` | drift | T-1042 |
| `signin` | email · h | `18.84` | `18.56` | `shots/signin-pair.png` | drift | T-1042 |
| `signin` | email · line height | `18.85px` | `18.5714px` | `shots/signin-pair.png` | drift | T-1042 |
| `signin` | field · y | `448.22` | `391.56` | `shots/signin-pair.png` | drift | T-1037 |
| `signin` | envelope · y | `461.22` | `404.56` | `shots/signin-pair.png` | drift | T-1042 |
| `signin` | envelope · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/signin-pair.png` | drift | T-1042 |
| `signin` | envelope · font size | `18px` | `14px` | `shots/signin-pair.png` | drift | T-1042 |
| `signin` | envelope · line height | `18px` | `20.3px` | `shots/signin-pair.png` | drift | T-1042 |
| `signin` | email text · y | `459.06` | `391.56` | `shots/signin-pair.png` | drift | T-1037 |
| `signin` | email text · h | `22.3` | `44` | `shots/signin-pair.png` | drift | T-1037 |
| `signin` | email text · padding | `1px 2px` | `0px` | `shots/signin-pair.png` | drift | T-1037 |
| `signin` | password · y | `508.22` | `451.56` | `shots/signin-pair.png` | drift | T-1042 |
| `signin` | password · w | `58.58` | `400` | `shots/signin-pair.png` | drift | T-1042 |
| `signin` | password · h | `18.84` | `18.56` | `shots/signin-pair.png` | drift | T-1042 |
| `signin` | password · line height | `18.85px` | `18.5714px` | `shots/signin-pair.png` | drift | T-1042 |
| `signin` | forgot · y | `508.22` | `451.56` | `shots/signin-pair.png` | drift | T-1042 |
| `signin` | forgot · h | `18.84` | `18.56` | `shots/signin-pair.png` | drift | T-1042 |
| `signin` | forgot · line height | `18.85px` | `18.5714px` | `shots/signin-pair.png` | drift | T-1042 |
| `signin` | password field · y | `533.06` | `476.12` | `shots/signin-pair.png` | drift | T-1037 |
| `signin` | lock · y | `546.06` | `489.12` | `shots/signin-pair.png` | drift | T-1042 |
| `signin` | lock · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/signin-pair.png` | drift | T-1042 |
| `signin` | lock · font size | `18px` | `14px` | `shots/signin-pair.png` | drift | T-1042 |
| `signin` | lock · line height | `18px` | `20.3px` | `shots/signin-pair.png` | drift | T-1042 |
| `signin` | password text · y | `543.91` | `476.12` | `shots/signin-pair.png` | drift | T-1037 |
| `signin` | password text · w | `344` | `306` | `shots/signin-pair.png` | drift | T-1037 |
| `signin` | password text · h | `22.3` | `44` | `shots/signin-pair.png` | drift | T-1037 |
| `signin` | password text · padding | `1px 2px` | `0px` | `shots/signin-pair.png` | drift | T-1037 |
| `signin` | submit · y | `593.06` | `536.12` | `shots/signin-pair.png` | drift | T-1042 |
| `signin` | footer · y | `661.06` | `604.12` | `shots/signin-pair.png` | drift | T-1042 |
| `signin` | footer · h | `18.84` | `18.56` | `shots/signin-pair.png` | drift | T-1042 |
| `signin` | footer · line height | `18.85px` | `18.5714px` | `shots/signin-pair.png` | drift | T-1042 |
| `signin` | Password visibility | no trailing control | eye button reduces available text width | `shots/signin-pair.png` | drift | T-1042 |
| `signin` | Password glyph | lock font icon | SVG lock | `shots/signin-pair.png` | drift | T-1042 |
| `signin` | Email glyph | mail font icon | SVG envelope | `shots/signin-pair.png` | drift | T-1042 |
| `signin` | Invitation notice | inviter and role above welcome | plain entry has no invite context | `shots/signin-pair.png` | drift | T-1042 |
| `signin` | Instruction | invitation-specific | church sign-in | `shots/signin-pair.png` | drift | T-1042 |
| `signin` | Submit label | join included | sign in only | `shots/signin-pair.png` | drift | T-1042 |
| `dark-signin` | brand · box shadow | `none` | `rgba(255, 255, 255, 0.07) 0px 0px 0px 1px inset` | `shots/dark-signin-pair.png` | drift | T-1042 |
| `dark-signin` | tagline · color | `rgba(246, 240, 233, 0.72)` | `oklab(0.957864 0.00357231 0.010814 / 0.72)` | `shots/dark-signin-pair.png` | drift | T-1042 |
| `dark-signin` | mark · x | `402.5` | `362.5` | `shots/dark-signin-pair.png` | drift | T-1042 |
| `dark-signin` | mark · y | `574` | `514` | `shots/dark-signin-pair.png` | drift | T-1042 |
| `dark-signin` | mark · w | `400` | `460` | `shots/dark-signin-pair.png` | drift | T-1042 |
| `dark-signin` | mark · h | `400` | `460` | `shots/dark-signin-pair.png` | drift | T-1042 |
| `dark-signin` | form · y | `220.09` | `277.31` | `shots/dark-signin-pair.png` | drift | T-1042 |
| `dark-signin` | form · h | `459.81` | `345.38` | `shots/dark-signin-pair.png` | drift | T-1042 |
| `dark-signin` | title · y | `321.78` | `277.31` | `shots/dark-signin-pair.png` | drift | T-1042 |
| `dark-signin` | title · h | `49.3` | `37.39` | `shots/dark-signin-pair.png` | drift | T-1042 |
| `dark-signin` | title · line height | `49.3px` | `37.4px` | `shots/dark-signin-pair.png` | drift | T-1042 |
| `dark-signin` | title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-signin-pair.png` | drift | T-1042 |
| `dark-signin` | subtitle · y | `379.08` | `322.7` | `shots/dark-signin-pair.png` | drift | T-1042 |
| `dark-signin` | email · y | `423.38` | `367` | `shots/dark-signin-pair.png` | drift | T-1042 |
| `dark-signin` | email · h | `18.84` | `18.56` | `shots/dark-signin-pair.png` | drift | T-1042 |
| `dark-signin` | email · line height | `18.85px` | `18.5714px` | `shots/dark-signin-pair.png` | drift | T-1042 |
| `dark-signin` | field · y | `448.22` | `391.56` | `shots/dark-signin-pair.png` | drift | T-1037 |
| `dark-signin` | envelope · y | `461.22` | `404.56` | `shots/dark-signin-pair.png` | drift | T-1042 |
| `dark-signin` | envelope · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/dark-signin-pair.png` | drift | T-1042 |
| `dark-signin` | envelope · font size | `18px` | `14px` | `shots/dark-signin-pair.png` | drift | T-1042 |
| `dark-signin` | envelope · line height | `18px` | `20.3px` | `shots/dark-signin-pair.png` | drift | T-1042 |
| `dark-signin` | email text · y | `459.06` | `391.56` | `shots/dark-signin-pair.png` | drift | T-1037 |
| `dark-signin` | email text · h | `22.3` | `44` | `shots/dark-signin-pair.png` | drift | T-1037 |
| `dark-signin` | email text · padding | `1px 2px` | `0px` | `shots/dark-signin-pair.png` | drift | T-1037 |
| `dark-signin` | password · y | `508.22` | `451.56` | `shots/dark-signin-pair.png` | drift | T-1042 |
| `dark-signin` | password · w | `58.58` | `400` | `shots/dark-signin-pair.png` | drift | T-1042 |
| `dark-signin` | password · h | `18.84` | `18.56` | `shots/dark-signin-pair.png` | drift | T-1042 |
| `dark-signin` | password · line height | `18.85px` | `18.5714px` | `shots/dark-signin-pair.png` | drift | T-1042 |
| `dark-signin` | forgot · y | `508.22` | `451.56` | `shots/dark-signin-pair.png` | drift | T-1042 |
| `dark-signin` | forgot · h | `18.84` | `18.56` | `shots/dark-signin-pair.png` | drift | T-1042 |
| `dark-signin` | forgot · line height | `18.85px` | `18.5714px` | `shots/dark-signin-pair.png` | drift | T-1042 |
| `dark-signin` | password field · y | `533.06` | `476.12` | `shots/dark-signin-pair.png` | drift | T-1037 |
| `dark-signin` | lock · y | `546.06` | `489.12` | `shots/dark-signin-pair.png` | drift | T-1042 |
| `dark-signin` | lock · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/dark-signin-pair.png` | drift | T-1042 |
| `dark-signin` | lock · font size | `18px` | `14px` | `shots/dark-signin-pair.png` | drift | T-1042 |
| `dark-signin` | lock · line height | `18px` | `20.3px` | `shots/dark-signin-pair.png` | drift | T-1042 |
| `dark-signin` | password text · y | `543.91` | `476.12` | `shots/dark-signin-pair.png` | drift | T-1037 |
| `dark-signin` | password text · w | `344` | `306` | `shots/dark-signin-pair.png` | drift | T-1037 |
| `dark-signin` | password text · h | `22.3` | `44` | `shots/dark-signin-pair.png` | drift | T-1037 |
| `dark-signin` | password text · padding | `1px 2px` | `0px` | `shots/dark-signin-pair.png` | drift | T-1037 |
| `dark-signin` | submit · y | `593.06` | `536.12` | `shots/dark-signin-pair.png` | drift | T-1042 |
| `dark-signin` | footer · y | `661.06` | `604.12` | `shots/dark-signin-pair.png` | drift | T-1042 |
| `dark-signin` | footer · h | `18.84` | `18.56` | `shots/dark-signin-pair.png` | drift | T-1042 |
| `dark-signin` | footer · line height | `18.85px` | `18.5714px` | `shots/dark-signin-pair.png` | drift | T-1042 |
| `dark-signin` | Password visibility | no trailing control | eye button reduces available text width | `shots/dark-signin-pair.png` | drift | T-1042 |
| `dark-signin` | Password glyph | lock font icon | SVG lock | `shots/dark-signin-pair.png` | drift | T-1042 |
| `dark-signin` | Email glyph | mail font icon | SVG envelope | `shots/dark-signin-pair.png` | drift | T-1042 |
| `dark-signin` | Invitation notice | inviter and role above welcome | plain entry has no invite context | `shots/dark-signin-pair.png` | drift | T-1042 |
| `dark-signin` | Instruction | invitation-specific | church sign-in | `shots/dark-signin-pair.png` | drift | T-1042 |
| `dark-signin` | Submit label | join included | sign in only | `shots/dark-signin-pair.png` | drift | T-1042 |
| `selected-phase` | canvas · h | `900` | `970.81` | `shots/selected-phase-pair.png` | drift | T-1037 |
| `selected-phase` | first · border radius | `999px` | `0px` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | first · line height | `18.85px` | `18.5714px` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | save later · line height | `18.85px` | `18.5714px` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | title · h | `63.8` | `48.39` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | title · line height | `63.8px` | `48.4px` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | help · y | `257.8` | `242.39` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | help · h | `46.38` | `72` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | help · line height | `23.2px` | `24px` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | grid · y | `338.17` | `348.39` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | grid · h | `359.41` | `358` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | back · y | `727.58` | `866.81` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | continue · y | `727.58` | `866.81` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 0 card · y | `338.17` | `348.39` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 0 card · h | `94.98` | `94.42` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 0 number · y | `368.66` | `378.59` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 0 title · y | `364.59` | `374.67` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 0 title · font weight | `700` | `600` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 0 note · y | `387.89` | `397.97` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 0 note · h | `18.84` | `18.56` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 0 note · line height | `18.85px` | `18.5714px` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 1 card · y | `338.17` | `348.39` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 1 card · h | `94.98` | `94.42` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 1 number · y | `368.66` | `378.59` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 1 title · y | `355.17` | `365.39` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 1 title · font weight | `700` | `600` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 1 note · y | `378.47` | `388.69` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 1 note · h | `37.69` | `37.12` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 1 note · line height | `18.85px` | `18.5714px` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 2 card · y | `445.16` | `454.81` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 2 card · h | `76.14` | `75.86` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 2 number · y | `466.22` | `475.73` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 2 title · y | `462.16` | `471.81` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 2 title · font weight | `700` | `600` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 2 note · y | `485.45` | `495.11` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 2 note · h | `18.84` | `18.56` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 2 note · line height | `18.85px` | `18.5714px` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 3 card · y | `445.16` | `454.81` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 3 card · h | `76.14` | `75.86` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 3 number · y | `466.22` | `475.73` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 3 title · y | `462.16` | `471.81` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 3 title · font weight | `700` | `600` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 3 note · y | `485.45` | `495.11` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 3 note · h | `18.84` | `18.56` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 3 note · line height | `18.85px` | `18.5714px` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 4 card · y | `533.3` | `542.67` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 4 card · h | `76.14` | `75.86` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 4 number · y | `554.36` | `563.59` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 4 title · y | `550.3` | `559.67` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 4 title · font weight | `700` | `600` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 4 note · y | `573.59` | `582.97` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 4 note · h | `18.84` | `18.56` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 4 note · line height | `18.85px` | `18.5714px` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 5 card · y | `533.3` | `542.67` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 5 card · h | `76.14` | `75.86` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 5 number · y | `554.36` | `563.59` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 5 title · y | `550.3` | `559.67` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 5 title · font weight | `700` | `600` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 5 note · y | `573.59` | `582.97` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 5 note · h | `18.84` | `18.56` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 5 note · line height | `18.85px` | `18.5714px` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 6 card · y | `621.44` | `630.53` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 6 card · h | `76.14` | `75.86` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 6 number · y | `642.5` | `651.45` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 6 title · y | `638.44` | `647.53` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 6 title · font weight | `700` | `600` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 6 note · y | `661.73` | `670.83` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 6 note · h | `18.84` | `18.56` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | phase 6 note · line height | `18.85px` | `18.5714px` | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | Phase helper | two-line prompt | longer current-phase explanation | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | Choice check | font tick | SVG tick | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | Between grid and actions | no separator text | Not ready to say line | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | Alternative choice 1 | absent | unsure card | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | Alternative choice 2 | absent | discerning card | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | Skip | absent | Skip for now | `shots/selected-phase-pair.png` | drift | T-1042 |
| `selected-phase` | Footer visibility | all visible | footer meets viewport edge | `shots/selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | canvas · h | `900` | `970.81` | `shots/dark-selected-phase-pair.png` | drift | T-1037 |
| `dark-selected-phase` | first · border radius | `999px` | `0px` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | first · line height | `18.85px` | `18.5714px` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | save later · line height | `18.85px` | `18.5714px` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | title · h | `63.8` | `48.39` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | title · line height | `63.8px` | `48.4px` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | help · y | `257.8` | `242.39` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | help · h | `46.38` | `72` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | help · line height | `23.2px` | `24px` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | grid · y | `338.17` | `348.39` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | grid · h | `359.41` | `358` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | back · y | `727.58` | `866.81` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | continue · y | `727.58` | `866.81` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 0 card · y | `338.17` | `348.39` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 0 card · h | `94.98` | `94.42` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 0 number · y | `368.66` | `378.59` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 0 number · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 0 title · y | `364.59` | `374.67` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 0 title · font weight | `700` | `600` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 0 title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 0 note · y | `387.89` | `397.97` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 0 note · h | `18.84` | `18.56` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 0 note · line height | `18.85px` | `18.5714px` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 1 card · y | `338.17` | `348.39` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 1 card · h | `94.98` | `94.42` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 1 number · y | `368.66` | `378.59` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 1 title · y | `355.17` | `365.39` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 1 title · font weight | `700` | `600` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 1 title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 1 note · y | `378.47` | `388.69` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 1 note · h | `37.69` | `37.12` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 1 note · line height | `18.85px` | `18.5714px` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 2 card · y | `445.16` | `454.81` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 2 card · h | `76.14` | `75.86` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 2 number · y | `466.22` | `475.73` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 2 number · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 2 title · y | `462.16` | `471.81` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 2 title · font weight | `700` | `600` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 2 title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 2 note · y | `485.45` | `495.11` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 2 note · h | `18.84` | `18.56` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 2 note · line height | `18.85px` | `18.5714px` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 3 card · y | `445.16` | `454.81` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 3 card · h | `76.14` | `75.86` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 3 number · y | `466.22` | `475.73` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 3 number · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 3 title · y | `462.16` | `471.81` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 3 title · font weight | `700` | `600` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 3 title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 3 note · y | `485.45` | `495.11` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 3 note · h | `18.84` | `18.56` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 3 note · line height | `18.85px` | `18.5714px` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 4 card · y | `533.3` | `542.67` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 4 card · h | `76.14` | `75.86` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 4 number · y | `554.36` | `563.59` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 4 number · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 4 title · y | `550.3` | `559.67` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 4 title · font weight | `700` | `600` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 4 title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 4 note · y | `573.59` | `582.97` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 4 note · h | `18.84` | `18.56` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 4 note · line height | `18.85px` | `18.5714px` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 5 card · y | `533.3` | `542.67` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 5 card · h | `76.14` | `75.86` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 5 number · y | `554.36` | `563.59` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 5 number · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 5 title · y | `550.3` | `559.67` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 5 title · font weight | `700` | `600` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 5 title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 5 note · y | `573.59` | `582.97` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 5 note · h | `18.84` | `18.56` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 5 note · line height | `18.85px` | `18.5714px` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 6 card · y | `621.44` | `630.53` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 6 card · h | `76.14` | `75.86` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 6 number · y | `642.5` | `651.45` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 6 number · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 6 title · y | `638.44` | `647.53` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 6 title · font weight | `700` | `600` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 6 title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 6 note · y | `661.73` | `670.83` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 6 note · h | `18.84` | `18.56` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | phase 6 note · line height | `18.85px` | `18.5714px` | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | Phase helper | two-line prompt | longer current-phase explanation | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | Choice check | font tick | SVG tick | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | Between grid and actions | no separator text | Not ready to say line | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | Alternative choice 1 | absent | unsure card | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | Alternative choice 2 | absent | discerning card | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | Skip | absent | Skip for now | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `dark-selected-phase` | Footer visibility | all visible | footer meets viewport edge | `shots/dark-selected-phase-pair.png` | drift | T-1042 |
| `owner-settings-church` | canvas · h | `1739.17` | `900` | `shots/owner-settings-church-pair.png` | drift | T-1037 |
| `owner-settings-church` | logo · gap | `12px` | `0px` | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | tabs · x | `344.75` | `321.47` | `shots/owner-settings-church-pair.png` | drift | T-1038 |
| `owner-settings-church` | tabs · w | `490.3` | `586.86` | `shots/owner-settings-church-pair.png` | drift | T-1038 |
| `owner-settings-church` | tabs · gap | `2px` | `0px` | `shots/owner-settings-church-pair.png` | drift | T-1038 |
| `owner-settings-church` | overview · x | `352.75` | `329.47` | `shots/owner-settings-church-pair.png` | drift | T-1038 |
| `owner-settings-church` | overview · w | `90.36` | `90.39` | `shots/owner-settings-church-pair.png` | drift | T-1038 |
| `owner-settings-church` | overview · background color | `rgb(24, 29, 25)` | `rgba(0, 0, 0, 0)` | `shots/owner-settings-church-pair.png` | drift | T-1038 |
| `owner-settings-church` | overview · box shadow | `rgba(24, 29, 25, 0.14) 0px 1px 2px 0px, rgba(24, 29, 25, 0.16) 0px 2px 5px -2px` | `none` | `shots/owner-settings-church-pair.png` | drift | T-1038 |
| `owner-settings-church` | overview · line height | `21.75px` | `18px` | `shots/owner-settings-church-pair.png` | drift | T-1038 |
| `owner-settings-church` | overview · color | `rgb(255, 255, 255)` | `rgb(52, 56, 67)` | `shots/owner-settings-church-pair.png` | drift | T-1038 |
| `owner-settings-church` | people · x | `445.11` | `421.86` | `shots/owner-settings-church-pair.png` | drift | T-1038 |
| `owner-settings-church` | people · w | `72.97` | `72.94` | `shots/owner-settings-church-pair.png` | drift | T-1038 |
| `owner-settings-church` | people · line height | `21.75px` | `18px` | `shots/owner-settings-church-pair.png` | drift | T-1038 |
| `owner-settings-church` | meetings · x | `520.08` | `496.8` | `shots/owner-settings-church-pair.png` | drift | T-1038 |
| `owner-settings-church` | meetings · w | `89.38` | `89.39` | `shots/owner-settings-church-pair.png` | drift | T-1038 |
| `owner-settings-church` | meetings · line height | `21.75px` | `18px` | `shots/owner-settings-church-pair.png` | drift | T-1038 |
| `owner-settings-church` | tasks · x | `611.45` | `684.67` | `shots/owner-settings-church-pair.png` | drift | T-1038 |
| `owner-settings-church` | tasks · line height | `21.75px` | `18px` | `shots/owner-settings-church-pair.png` | drift | T-1038 |
| `owner-settings-church` | ministries · x | `677.11` | `750.33` | `shots/owner-settings-church-pair.png` | drift | T-1038 |
| `owner-settings-church` | ministries · w | `92.67` | `92.72` | `shots/owner-settings-church-pair.png` | drift | T-1038 |
| `owner-settings-church` | ministries · line height | `21.75px` | `18px` | `shots/owner-settings-church-pair.png` | drift | T-1038 |
| `owner-settings-church` | wiki · x | `771.78` | `845.05` | `shots/owner-settings-church-pair.png` | drift | T-1038 |
| `owner-settings-church` | wiki · w | `55.27` | `55.28` | `shots/owner-settings-church-pair.png` | drift | T-1038 |
| `owner-settings-church` | wiki · line height | `21.75px` | `18px` | `shots/owner-settings-church-pair.png` | drift | T-1038 |
| `owner-settings-church` | utilities · x | `968.69` | `1018.69` | `shots/owner-settings-church-pair.png` | drift | T-1038 |
| `owner-settings-church` | utilities · w | `227.52` | `177.52` | `shots/owner-settings-church-pair.png` | drift | T-1038 |
| `owner-settings-church` | sections · y | `325` | `344.5` | `shots/owner-settings-church-pair.png` | drift | T-1038 |
| `owner-settings-church` | sections · h | `222` | `170` | `shots/owner-settings-church-pair.png` | drift | T-1038 |
| `owner-settings-church` | scrim · padding | `40px` | `0px` | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | scrim · background color | `rgba(24, 29, 25, 0.32)` | `oklab(0.224023 -0.00936822 0.00514576 / 0.28)` | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | panel · box shadow | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px, rgba(255, 255, 255, 0.85) 0px 0px 0px 1px inset` | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px` | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | church · outline | `none` | `2px solid rgb(28, 91, 181)` | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | seats · y | `207.89` | `251.89` | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | notifications · y | `251.89` | `295.89` | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | sharing · y | `295.89` | `339.89` | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | account · y | `339.89` | `427.89` | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | note · y | `753.22` | `756` | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | note · h | `34.78` | `32` | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | note · line height | `17.4px` | `16px` | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | close · x | `1166.5` | `1170.5` | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | close · padding | `1px 6px` | `0px` | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | title · x | `464.5` | `460.5` | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | title · y | `116` | `112` | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | title · w | `736` | `160.33` | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | title · h | `37.69` | `36` | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | title · line height | `37.7px` | `29.9px` | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | subtitle · x | `464.5` | `460.5` | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | subtitle · y | `161.69` | `149.89` | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | subtitle · w | `736` | `644` | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | subtitle · color | `rgb(77, 83, 97)` | `rgb(102, 108, 120)` | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | first row · y | `205.98` | `194.19` | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | first row · w | `736` | `721` | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | first row · h | `80` | `86` | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | label · y | `223.98` | `212.19` | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | hint · y | `248.28` | `236.48` | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | name · y | `223.98` | `218.19` | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | name · w | `492` | `477` | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | text · y | `234.83` | `218.19` | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | text · w | `464` | `449` | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | text · h | `22.3` | `44` | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | text · padding | `1px 2px` | `0px` | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | cancel · x | `1064.2` | `1064.19` | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | save · x | `1143.2` | `1143.19` | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | save · w | `69.3` | `69.31` | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | save · opacity | `1` | `0.45` | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | footer · y | `737` | `738` | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | footer · h | `73` | `72` | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | footer · background color | `rgb(250, 251, 252)` | `rgba(0, 0, 0, 0)` | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | footer · border top | `1px solid rgba(22, 30, 46, 0.075)` | `none` | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | Top tab sequence | Meetings then Tasks | Messages inserted after Meetings | `shots/owner-settings-church-pair.png` | drift | T-1038 |
| `owner-settings-church` | Utility search | magnifier before bell | no magnifier for this viewer | `shots/owner-settings-church-pair.png` | drift | T-1038 |
| `owner-settings-church` | Left group order | Intelligence before Launch | Launch before Intelligence | `shots/owner-settings-church-pair.png` | drift | T-1038 |
| `owner-settings-church` | Sidebar icons | Hugeicons font | SVG paths in icon wrapper | `shots/owner-settings-church-pair.png` | drift | T-1038 |
| `owner-settings-church` | Profile disclosure | prototype glyph | SVG chevron | `shots/owner-settings-church-pair.png` | drift | T-1038 |
| `owner-settings-church` | Sidebar slot 2 | Seats | Brand kit inserted | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | Sidebar before account | Sharing directly above | Wiki sources inserted | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | Secondary header action | none | Guide beside close | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | Dismiss icon | font cross | SVG cross | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | Changes indicator | amber unsaved dot and discard hint | clean state starts without amber warning | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | Backdrop content | Overview cards behind scrim | direct route leaves blank workspace | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | Current section outline | raised white tab only | keyboard focus stroke also visible | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | Area label | Area | Address | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | First address field | planting area | street | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | City | paired with area | below street | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | Region field | no state field in row | state or province | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | Country | absent | separate control | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | Lead planter | absent | readout before address | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | Reporting region | absent | region chooser | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | Attestation | dated inline area badge | no badge in profile | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | Time zone | visible select | Change time zone below address | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | Inactive threshold | four segmented choices | numeric days below fold | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | Warning threshold | absent | extra numeric input | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | Digest delivery | time and cadence on one row | off, daily, weekly and weekday controls below fold | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | Danger zone | absent | owner deletion action at bottom | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `owner-settings-church` | Save | active against dirty example | disabled before editing | `shots/owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | canvas · h | `1739.17` | `900` | `shots/dark-owner-settings-church-pair.png` | drift | T-1037 |
| `dark-owner-settings-church` | logo · gap | `12px` | `0px` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | tabs · x | `344.75` | `321.47` | `shots/dark-owner-settings-church-pair.png` | drift | T-1038 |
| `dark-owner-settings-church` | tabs · w | `490.3` | `586.86` | `shots/dark-owner-settings-church-pair.png` | drift | T-1038 |
| `dark-owner-settings-church` | tabs · gap | `2px` | `0px` | `shots/dark-owner-settings-church-pair.png` | drift | T-1038 |
| `dark-owner-settings-church` | overview · x | `352.75` | `329.47` | `shots/dark-owner-settings-church-pair.png` | drift | T-1038 |
| `dark-owner-settings-church` | overview · w | `90.36` | `90.39` | `shots/dark-owner-settings-church-pair.png` | drift | T-1038 |
| `dark-owner-settings-church` | overview · background color | `rgb(238, 240, 244)` | `rgba(0, 0, 0, 0)` | `shots/dark-owner-settings-church-pair.png` | drift | T-1038 |
| `dark-owner-settings-church` | overview · box shadow | `rgba(0, 0, 0, 0.45) 0px 1px 2px 0px, rgba(0, 0, 0, 0.4) 0px 2px 5px -2px` | `none` | `shots/dark-owner-settings-church-pair.png` | drift | T-1038 |
| `dark-owner-settings-church` | overview · line height | `21.75px` | `18px` | `shots/dark-owner-settings-church-pair.png` | drift | T-1038 |
| `dark-owner-settings-church` | overview · color | `rgb(17, 19, 24)` | `rgb(205, 210, 218)` | `shots/dark-owner-settings-church-pair.png` | drift | T-1038 |
| `dark-owner-settings-church` | people · x | `445.11` | `421.86` | `shots/dark-owner-settings-church-pair.png` | drift | T-1038 |
| `dark-owner-settings-church` | people · w | `72.97` | `72.94` | `shots/dark-owner-settings-church-pair.png` | drift | T-1038 |
| `dark-owner-settings-church` | people · line height | `21.75px` | `18px` | `shots/dark-owner-settings-church-pair.png` | drift | T-1038 |
| `dark-owner-settings-church` | meetings · x | `520.08` | `496.8` | `shots/dark-owner-settings-church-pair.png` | drift | T-1038 |
| `dark-owner-settings-church` | meetings · w | `89.38` | `89.39` | `shots/dark-owner-settings-church-pair.png` | drift | T-1038 |
| `dark-owner-settings-church` | meetings · line height | `21.75px` | `18px` | `shots/dark-owner-settings-church-pair.png` | drift | T-1038 |
| `dark-owner-settings-church` | tasks · x | `611.45` | `684.67` | `shots/dark-owner-settings-church-pair.png` | drift | T-1038 |
| `dark-owner-settings-church` | tasks · line height | `21.75px` | `18px` | `shots/dark-owner-settings-church-pair.png` | drift | T-1038 |
| `dark-owner-settings-church` | ministries · x | `677.11` | `750.33` | `shots/dark-owner-settings-church-pair.png` | drift | T-1038 |
| `dark-owner-settings-church` | ministries · w | `92.67` | `92.72` | `shots/dark-owner-settings-church-pair.png` | drift | T-1038 |
| `dark-owner-settings-church` | ministries · line height | `21.75px` | `18px` | `shots/dark-owner-settings-church-pair.png` | drift | T-1038 |
| `dark-owner-settings-church` | wiki · x | `771.78` | `845.05` | `shots/dark-owner-settings-church-pair.png` | drift | T-1038 |
| `dark-owner-settings-church` | wiki · w | `55.27` | `55.28` | `shots/dark-owner-settings-church-pair.png` | drift | T-1038 |
| `dark-owner-settings-church` | wiki · line height | `21.75px` | `18px` | `shots/dark-owner-settings-church-pair.png` | drift | T-1038 |
| `dark-owner-settings-church` | utilities · x | `968.69` | `1018.69` | `shots/dark-owner-settings-church-pair.png` | drift | T-1038 |
| `dark-owner-settings-church` | utilities · w | `227.52` | `177.52` | `shots/dark-owner-settings-church-pair.png` | drift | T-1038 |
| `dark-owner-settings-church` | sections · y | `325` | `344.5` | `shots/dark-owner-settings-church-pair.png` | drift | T-1038 |
| `dark-owner-settings-church` | sections · h | `222` | `170` | `shots/dark-owner-settings-church-pair.png` | drift | T-1038 |
| `dark-owner-settings-church` | scrim · padding | `40px` | `0px` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | scrim · background color | `rgba(24, 29, 25, 0.32)` | `oklab(0.224023 -0.00936822 0.00514576 / 0.28)` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | panel · box shadow | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px, rgba(255, 255, 255, 0.05) 0px 0px 0px 1px inset` | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | heading · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | church · outline | `none` | `2px solid rgb(169, 207, 255)` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | seats · y | `207.89` | `251.89` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | notifications · y | `251.89` | `295.89` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | sharing · y | `295.89` | `339.89` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | account · y | `339.89` | `427.89` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | note · y | `753.22` | `756` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | note · h | `34.78` | `32` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | note · line height | `17.4px` | `16px` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | close · x | `1166.5` | `1170.5` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | close · padding | `1px 6px` | `0px` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | title · x | `464.5` | `460.5` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | title · y | `116` | `112` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | title · w | `736` | `160.33` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | title · h | `37.69` | `36` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | title · line height | `37.7px` | `29.9px` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | subtitle · x | `464.5` | `460.5` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | subtitle · y | `161.69` | `149.89` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | subtitle · w | `736` | `644` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | subtitle · color | `rgb(177, 183, 194)` | `rgb(138, 145, 158)` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | first row · y | `205.98` | `194.19` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | first row · w | `736` | `721` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | first row · h | `80` | `86` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | first row · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | label · y | `223.98` | `212.19` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | label · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | hint · y | `248.28` | `236.48` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | name · y | `223.98` | `218.19` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | name · w | `492` | `477` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | text · y | `234.83` | `218.19` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | text · w | `464` | `449` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | text · h | `22.3` | `44` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | text · padding | `1px 2px` | `0px` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | cancel · x | `1064.2` | `1064.19` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | save · x | `1143.2` | `1143.19` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | save · w | `69.3` | `69.31` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | save · opacity | `1` | `0.45` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | footer · y | `737` | `738` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | footer · h | `73` | `72` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | footer · background color | `rgb(22, 26, 31)` | `rgba(0, 0, 0, 0)` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | footer · border top | `1px solid rgba(255, 255, 255, 0.07)` | `none` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | footer · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | Top tab sequence | Meetings then Tasks | Messages inserted after Meetings | `shots/dark-owner-settings-church-pair.png` | drift | T-1038 |
| `dark-owner-settings-church` | Utility search | magnifier before bell | no magnifier for this viewer | `shots/dark-owner-settings-church-pair.png` | drift | T-1038 |
| `dark-owner-settings-church` | Left group order | Intelligence before Launch | Launch before Intelligence | `shots/dark-owner-settings-church-pair.png` | drift | T-1038 |
| `dark-owner-settings-church` | Sidebar icons | Hugeicons font | SVG paths in icon wrapper | `shots/dark-owner-settings-church-pair.png` | drift | T-1038 |
| `dark-owner-settings-church` | Profile disclosure | prototype glyph | SVG chevron | `shots/dark-owner-settings-church-pair.png` | drift | T-1038 |
| `dark-owner-settings-church` | Sidebar slot 2 | Seats | Brand kit inserted | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | Sidebar before account | Sharing directly above | Wiki sources inserted | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | Secondary header action | none | Guide beside close | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | Dismiss icon | font cross | SVG cross | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | Changes indicator | amber unsaved dot and discard hint | clean state starts without amber warning | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | Backdrop content | Overview cards behind scrim | direct route leaves blank workspace | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | Current section outline | raised white tab only | keyboard focus stroke also visible | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | Area label | Area | Address | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | First address field | planting area | street | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | City | paired with area | below street | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | Region field | no state field in row | state or province | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | Country | absent | separate control | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | Lead planter | absent | readout before address | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | Reporting region | absent | region chooser | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | Attestation | dated inline area badge | no badge in profile | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | Time zone | visible select | Change time zone below address | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | Inactive threshold | four segmented choices | numeric days below fold | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | Warning threshold | absent | extra numeric input | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | Digest delivery | time and cadence on one row | off, daily, weekly and weekday controls below fold | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | Danger zone | absent | owner deletion action at bottom | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `dark-owner-settings-church` | Save | active against dirty example | disabled before editing | `shots/dark-owner-settings-church-pair.png` | drift | T-1042 |
| `open-entry` | canvas · h | `1739.17` | `2751.02` | `shots/open-entry-pair.png` | drift | T-1037 |
| `open-entry` | logo · gap | `12px` | `0px` | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | tabs · x | `344.75` | `321.47` | `shots/open-entry-pair.png` | drift | T-1038 |
| `open-entry` | tabs · w | `490.3` | `586.86` | `shots/open-entry-pair.png` | drift | T-1038 |
| `open-entry` | tabs · gap | `2px` | `0px` | `shots/open-entry-pair.png` | drift | T-1038 |
| `open-entry` | overview · x | `352.75` | `329.47` | `shots/open-entry-pair.png` | drift | T-1038 |
| `open-entry` | overview · w | `90.36` | `90.39` | `shots/open-entry-pair.png` | drift | T-1038 |
| `open-entry` | overview · background color | `rgb(24, 29, 25)` | `rgba(0, 0, 0, 0)` | `shots/open-entry-pair.png` | drift | T-1038 |
| `open-entry` | overview · box shadow | `rgba(24, 29, 25, 0.14) 0px 1px 2px 0px, rgba(24, 29, 25, 0.16) 0px 2px 5px -2px` | `none` | `shots/open-entry-pair.png` | drift | T-1038 |
| `open-entry` | overview · line height | `21.75px` | `18px` | `shots/open-entry-pair.png` | drift | T-1038 |
| `open-entry` | overview · color | `rgb(255, 255, 255)` | `rgb(52, 56, 67)` | `shots/open-entry-pair.png` | drift | T-1038 |
| `open-entry` | people · x | `445.11` | `421.86` | `shots/open-entry-pair.png` | drift | T-1038 |
| `open-entry` | people · w | `72.97` | `72.94` | `shots/open-entry-pair.png` | drift | T-1038 |
| `open-entry` | people · line height | `21.75px` | `18px` | `shots/open-entry-pair.png` | drift | T-1038 |
| `open-entry` | meetings · x | `520.08` | `496.8` | `shots/open-entry-pair.png` | drift | T-1038 |
| `open-entry` | meetings · w | `89.38` | `89.39` | `shots/open-entry-pair.png` | drift | T-1038 |
| `open-entry` | meetings · line height | `21.75px` | `18px` | `shots/open-entry-pair.png` | drift | T-1038 |
| `open-entry` | tasks · x | `611.45` | `684.67` | `shots/open-entry-pair.png` | drift | T-1038 |
| `open-entry` | tasks · line height | `21.75px` | `18px` | `shots/open-entry-pair.png` | drift | T-1038 |
| `open-entry` | ministries · x | `677.11` | `750.33` | `shots/open-entry-pair.png` | drift | T-1038 |
| `open-entry` | ministries · w | `92.67` | `92.72` | `shots/open-entry-pair.png` | drift | T-1038 |
| `open-entry` | ministries · line height | `21.75px` | `18px` | `shots/open-entry-pair.png` | drift | T-1038 |
| `open-entry` | wiki · x | `771.78` | `845.05` | `shots/open-entry-pair.png` | drift | T-1038 |
| `open-entry` | wiki · w | `55.27` | `55.28` | `shots/open-entry-pair.png` | drift | T-1038 |
| `open-entry` | wiki · line height | `21.75px` | `18px` | `shots/open-entry-pair.png` | drift | T-1038 |
| `open-entry` | utilities · x | `968.69` | `1018.69` | `shots/open-entry-pair.png` | drift | T-1038 |
| `open-entry` | utilities · w | `227.52` | `177.52` | `shots/open-entry-pair.png` | drift | T-1038 |
| `open-entry` | sections · y | `325` | `344.5` | `shots/open-entry-pair.png` | drift | T-1038 |
| `open-entry` | sections · h | `222` | `170` | `shots/open-entry-pair.png` | drift | T-1038 |
| `open-entry` | scrim · padding | `40px` | `0px` | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | scrim · background color | `rgba(24, 29, 25, 0.32)` | `oklab(0.224023 -0.00936822 0.00514576 / 0.28)` | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | panel · box shadow | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px, rgba(255, 255, 255, 0.85) 0px 0px 0px 1px inset` | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px` | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | seats · y | `207.89` | `251.89` | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | notifications · y | `251.89` | `295.89` | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | sharing · y | `295.89` | `339.89` | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | account · y | `339.89` | `427.89` | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | note · y | `753.22` | `756` | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | note · h | `34.78` | `32` | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | note · line height | `17.4px` | `16px` | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | close · x | `1166.5` | `1170.5` | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | close · padding | `1px 6px` | `0px` | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | title · x | `464.5` | `460.5` | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | title · y | `116` | `112` | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | title · w | `736` | `160.33` | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | title · h | `37.69` | `36` | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | title · line height | `37.7px` | `29.9px` | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | subtitle · x | `464.5` | `460.5` | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | subtitle · y | `161.69` | `149.89` | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | subtitle · w | `736` | `644` | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | subtitle · color | `rgb(77, 83, 97)` | `rgb(102, 108, 120)` | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | first row · y | `205.98` | `194.19` | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | first row · w | `736` | `721` | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | first row · h | `80` | `86` | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | label · y | `223.98` | `212.19` | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | hint · y | `248.28` | `236.48` | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | name · y | `223.98` | `218.19` | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | name · w | `492` | `477` | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | text · y | `234.83` | `218.19` | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | text · w | `464` | `449` | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | text · h | `22.3` | `44` | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | text · padding | `1px 2px` | `0px` | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | cancel · x | `1064.2` | `1064.19` | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | save · x | `1143.2` | `1143.19` | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | save · w | `69.3` | `69.31` | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | save · opacity | `1` | `0.45` | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | footer · y | `737` | `738` | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | footer · h | `73` | `72` | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | footer · background color | `rgb(250, 251, 252)` | `rgba(0, 0, 0, 0)` | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | footer · border top | `1px solid rgba(22, 30, 46, 0.075)` | `none` | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | Top tab sequence | Meetings then Tasks | Messages inserted after Meetings | `shots/open-entry-pair.png` | drift | T-1038 |
| `open-entry` | Utility search | magnifier before bell | no magnifier for this viewer | `shots/open-entry-pair.png` | drift | T-1038 |
| `open-entry` | Left group order | Intelligence before Launch | Launch before Intelligence | `shots/open-entry-pair.png` | drift | T-1038 |
| `open-entry` | Sidebar icons | Hugeicons font | SVG paths in icon wrapper | `shots/open-entry-pair.png` | drift | T-1038 |
| `open-entry` | Profile disclosure | prototype glyph | SVG chevron | `shots/open-entry-pair.png` | drift | T-1038 |
| `open-entry` | Sidebar slot 2 | Seats | Brand kit inserted | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | Sidebar before account | Sharing directly above | Wiki sources inserted | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | Secondary header action | none | Guide beside close | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | Dismiss icon | font cross | SVG cross | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | Changes indicator | amber unsaved dot and discard hint | clean state starts without amber warning | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | Area label | Area | Address | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | First address field | planting area | street | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | City | paired with area | below street | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | Region field | no state field in row | state or province | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | Country | absent | separate control | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | Lead planter | absent | readout before address | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | Reporting region | absent | region chooser | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | Attestation | dated inline area badge | no badge in profile | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | Time zone | visible select | Change time zone below address | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | Inactive threshold | four segmented choices | numeric days below fold | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | Warning threshold | absent | extra numeric input | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | Digest delivery | time and cadence on one row | off, daily, weekly and weekday controls below fold | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | Danger zone | absent | owner deletion action at bottom | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | Save | active against dirty example | disabled before editing | `shots/open-entry-pair.png` | drift | T-1042 |
| `open-entry` | Backdrop | live populated dashboard | seeded first-week checklist remains visible | `shots/open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | canvas · h | `1739.17` | `2751.02` | `shots/dark-open-entry-pair.png` | drift | T-1037 |
| `dark-open-entry` | logo · gap | `12px` | `0px` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | tabs · x | `344.75` | `321.47` | `shots/dark-open-entry-pair.png` | drift | T-1038 |
| `dark-open-entry` | tabs · w | `490.3` | `586.86` | `shots/dark-open-entry-pair.png` | drift | T-1038 |
| `dark-open-entry` | tabs · gap | `2px` | `0px` | `shots/dark-open-entry-pair.png` | drift | T-1038 |
| `dark-open-entry` | overview · x | `352.75` | `329.47` | `shots/dark-open-entry-pair.png` | drift | T-1038 |
| `dark-open-entry` | overview · w | `90.36` | `90.39` | `shots/dark-open-entry-pair.png` | drift | T-1038 |
| `dark-open-entry` | overview · background color | `rgb(238, 240, 244)` | `rgba(0, 0, 0, 0)` | `shots/dark-open-entry-pair.png` | drift | T-1038 |
| `dark-open-entry` | overview · box shadow | `rgba(0, 0, 0, 0.45) 0px 1px 2px 0px, rgba(0, 0, 0, 0.4) 0px 2px 5px -2px` | `none` | `shots/dark-open-entry-pair.png` | drift | T-1038 |
| `dark-open-entry` | overview · line height | `21.75px` | `18px` | `shots/dark-open-entry-pair.png` | drift | T-1038 |
| `dark-open-entry` | overview · color | `rgb(17, 19, 24)` | `rgb(205, 210, 218)` | `shots/dark-open-entry-pair.png` | drift | T-1038 |
| `dark-open-entry` | people · x | `445.11` | `421.86` | `shots/dark-open-entry-pair.png` | drift | T-1038 |
| `dark-open-entry` | people · w | `72.97` | `72.94` | `shots/dark-open-entry-pair.png` | drift | T-1038 |
| `dark-open-entry` | people · line height | `21.75px` | `18px` | `shots/dark-open-entry-pair.png` | drift | T-1038 |
| `dark-open-entry` | meetings · x | `520.08` | `496.8` | `shots/dark-open-entry-pair.png` | drift | T-1038 |
| `dark-open-entry` | meetings · w | `89.38` | `89.39` | `shots/dark-open-entry-pair.png` | drift | T-1038 |
| `dark-open-entry` | meetings · line height | `21.75px` | `18px` | `shots/dark-open-entry-pair.png` | drift | T-1038 |
| `dark-open-entry` | tasks · x | `611.45` | `684.67` | `shots/dark-open-entry-pair.png` | drift | T-1038 |
| `dark-open-entry` | tasks · line height | `21.75px` | `18px` | `shots/dark-open-entry-pair.png` | drift | T-1038 |
| `dark-open-entry` | ministries · x | `677.11` | `750.33` | `shots/dark-open-entry-pair.png` | drift | T-1038 |
| `dark-open-entry` | ministries · w | `92.67` | `92.72` | `shots/dark-open-entry-pair.png` | drift | T-1038 |
| `dark-open-entry` | ministries · line height | `21.75px` | `18px` | `shots/dark-open-entry-pair.png` | drift | T-1038 |
| `dark-open-entry` | wiki · x | `771.78` | `845.05` | `shots/dark-open-entry-pair.png` | drift | T-1038 |
| `dark-open-entry` | wiki · w | `55.27` | `55.28` | `shots/dark-open-entry-pair.png` | drift | T-1038 |
| `dark-open-entry` | wiki · line height | `21.75px` | `18px` | `shots/dark-open-entry-pair.png` | drift | T-1038 |
| `dark-open-entry` | utilities · x | `968.69` | `1018.69` | `shots/dark-open-entry-pair.png` | drift | T-1038 |
| `dark-open-entry` | utilities · w | `227.52` | `177.52` | `shots/dark-open-entry-pair.png` | drift | T-1038 |
| `dark-open-entry` | sections · y | `325` | `344.5` | `shots/dark-open-entry-pair.png` | drift | T-1038 |
| `dark-open-entry` | sections · h | `222` | `170` | `shots/dark-open-entry-pair.png` | drift | T-1038 |
| `dark-open-entry` | scrim · padding | `40px` | `0px` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | scrim · background color | `rgba(24, 29, 25, 0.32)` | `oklab(0.224023 -0.00936822 0.00514576 / 0.28)` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | panel · box shadow | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px, rgba(255, 255, 255, 0.05) 0px 0px 0px 1px inset` | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | heading · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | seats · y | `207.89` | `251.89` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | notifications · y | `251.89` | `295.89` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | sharing · y | `295.89` | `339.89` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | account · y | `339.89` | `427.89` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | note · y | `753.22` | `756` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | note · h | `34.78` | `32` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | note · line height | `17.4px` | `16px` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | close · x | `1166.5` | `1170.5` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | close · padding | `1px 6px` | `0px` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | title · x | `464.5` | `460.5` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | title · y | `116` | `112` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | title · w | `736` | `160.33` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | title · h | `37.69` | `36` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | title · line height | `37.7px` | `29.9px` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | subtitle · x | `464.5` | `460.5` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | subtitle · y | `161.69` | `149.89` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | subtitle · w | `736` | `644` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | subtitle · color | `rgb(177, 183, 194)` | `rgb(138, 145, 158)` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | first row · y | `205.98` | `194.19` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | first row · w | `736` | `721` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | first row · h | `80` | `86` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | first row · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | label · y | `223.98` | `212.19` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | label · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | hint · y | `248.28` | `236.48` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | name · y | `223.98` | `218.19` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | name · w | `492` | `477` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | text · y | `234.83` | `218.19` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | text · w | `464` | `449` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | text · h | `22.3` | `44` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | text · padding | `1px 2px` | `0px` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | cancel · x | `1064.2` | `1064.19` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | save · x | `1143.2` | `1143.19` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | save · w | `69.3` | `69.31` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | save · opacity | `1` | `0.45` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | footer · y | `737` | `738` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | footer · h | `73` | `72` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | footer · background color | `rgb(22, 26, 31)` | `rgba(0, 0, 0, 0)` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | footer · border top | `1px solid rgba(255, 255, 255, 0.07)` | `none` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | footer · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | Top tab sequence | Meetings then Tasks | Messages inserted after Meetings | `shots/dark-open-entry-pair.png` | drift | T-1038 |
| `dark-open-entry` | Utility search | magnifier before bell | no magnifier for this viewer | `shots/dark-open-entry-pair.png` | drift | T-1038 |
| `dark-open-entry` | Left group order | Intelligence before Launch | Launch before Intelligence | `shots/dark-open-entry-pair.png` | drift | T-1038 |
| `dark-open-entry` | Sidebar icons | Hugeicons font | SVG paths in icon wrapper | `shots/dark-open-entry-pair.png` | drift | T-1038 |
| `dark-open-entry` | Profile disclosure | prototype glyph | SVG chevron | `shots/dark-open-entry-pair.png` | drift | T-1038 |
| `dark-open-entry` | Sidebar slot 2 | Seats | Brand kit inserted | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | Sidebar before account | Sharing directly above | Wiki sources inserted | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | Secondary header action | none | Guide beside close | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | Dismiss icon | font cross | SVG cross | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | Changes indicator | amber unsaved dot and discard hint | clean state starts without amber warning | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | Area label | Area | Address | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | First address field | planting area | street | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | City | paired with area | below street | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | Region field | no state field in row | state or province | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | Country | absent | separate control | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | Lead planter | absent | readout before address | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | Reporting region | absent | region chooser | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | Attestation | dated inline area badge | no badge in profile | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | Time zone | visible select | Change time zone below address | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | Inactive threshold | four segmented choices | numeric days below fold | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | Warning threshold | absent | extra numeric input | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | Digest delivery | time and cadence on one row | off, daily, weekly and weekday controls below fold | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | Danger zone | absent | owner deletion action at bottom | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | Save | active against dirty example | disabled before editing | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `dark-open-entry` | Backdrop | live populated dashboard | seeded first-week checklist remains visible | `shots/dark-open-entry-pair.png` | drift | T-1042 |
| `owner-settings-account` | canvas · h | `1739.17` | `900` | `shots/owner-settings-account-pair.png` | drift | T-1037 |
| `owner-settings-account` | logo · gap | `12px` | `0px` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | tabs · x | `344.75` | `321.47` | `shots/owner-settings-account-pair.png` | drift | T-1038 |
| `owner-settings-account` | tabs · w | `490.3` | `586.86` | `shots/owner-settings-account-pair.png` | drift | T-1038 |
| `owner-settings-account` | tabs · gap | `2px` | `0px` | `shots/owner-settings-account-pair.png` | drift | T-1038 |
| `owner-settings-account` | overview · x | `352.75` | `329.47` | `shots/owner-settings-account-pair.png` | drift | T-1038 |
| `owner-settings-account` | overview · w | `90.36` | `90.39` | `shots/owner-settings-account-pair.png` | drift | T-1038 |
| `owner-settings-account` | overview · background color | `rgb(24, 29, 25)` | `rgba(0, 0, 0, 0)` | `shots/owner-settings-account-pair.png` | drift | T-1038 |
| `owner-settings-account` | overview · box shadow | `rgba(24, 29, 25, 0.14) 0px 1px 2px 0px, rgba(24, 29, 25, 0.16) 0px 2px 5px -2px` | `none` | `shots/owner-settings-account-pair.png` | drift | T-1038 |
| `owner-settings-account` | overview · line height | `21.75px` | `18px` | `shots/owner-settings-account-pair.png` | drift | T-1038 |
| `owner-settings-account` | overview · color | `rgb(255, 255, 255)` | `rgb(52, 56, 67)` | `shots/owner-settings-account-pair.png` | drift | T-1038 |
| `owner-settings-account` | people · x | `445.11` | `421.86` | `shots/owner-settings-account-pair.png` | drift | T-1038 |
| `owner-settings-account` | people · w | `72.97` | `72.94` | `shots/owner-settings-account-pair.png` | drift | T-1038 |
| `owner-settings-account` | people · line height | `21.75px` | `18px` | `shots/owner-settings-account-pair.png` | drift | T-1038 |
| `owner-settings-account` | meetings · x | `520.08` | `496.8` | `shots/owner-settings-account-pair.png` | drift | T-1038 |
| `owner-settings-account` | meetings · w | `89.38` | `89.39` | `shots/owner-settings-account-pair.png` | drift | T-1038 |
| `owner-settings-account` | meetings · line height | `21.75px` | `18px` | `shots/owner-settings-account-pair.png` | drift | T-1038 |
| `owner-settings-account` | tasks · x | `611.45` | `684.67` | `shots/owner-settings-account-pair.png` | drift | T-1038 |
| `owner-settings-account` | tasks · line height | `21.75px` | `18px` | `shots/owner-settings-account-pair.png` | drift | T-1038 |
| `owner-settings-account` | ministries · x | `677.11` | `750.33` | `shots/owner-settings-account-pair.png` | drift | T-1038 |
| `owner-settings-account` | ministries · w | `92.67` | `92.72` | `shots/owner-settings-account-pair.png` | drift | T-1038 |
| `owner-settings-account` | ministries · line height | `21.75px` | `18px` | `shots/owner-settings-account-pair.png` | drift | T-1038 |
| `owner-settings-account` | wiki · x | `771.78` | `845.05` | `shots/owner-settings-account-pair.png` | drift | T-1038 |
| `owner-settings-account` | wiki · w | `55.27` | `55.28` | `shots/owner-settings-account-pair.png` | drift | T-1038 |
| `owner-settings-account` | wiki · line height | `21.75px` | `18px` | `shots/owner-settings-account-pair.png` | drift | T-1038 |
| `owner-settings-account` | utilities · x | `968.69` | `1018.69` | `shots/owner-settings-account-pair.png` | drift | T-1038 |
| `owner-settings-account` | utilities · w | `227.52` | `177.52` | `shots/owner-settings-account-pair.png` | drift | T-1038 |
| `owner-settings-account` | sections · y | `325` | `344.5` | `shots/owner-settings-account-pair.png` | drift | T-1038 |
| `owner-settings-account` | sections · h | `222` | `170` | `shots/owner-settings-account-pair.png` | drift | T-1038 |
| `owner-settings-account` | scrim · padding | `40px` | `0px` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | scrim · background color | `rgba(24, 29, 25, 0.32)` | `oklab(0.224023 -0.00936822 0.00514576 / 0.28)` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | panel · box shadow | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px, rgba(255, 255, 255, 0.85) 0px 0px 0px 1px inset` | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | seats · y | `207.89` | `251.89` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | notifications · y | `251.89` | `295.89` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | sharing · y | `295.89` | `339.89` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | account · y | `339.89` | `427.89` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | account · outline | `none` | `2px solid rgb(28, 91, 181)` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | note · y | `753.22` | `756` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | note · h | `34.78` | `32` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | note · line height | `17.4px` | `16px` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | close · x | `1166.5` | `1170.5` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | close · padding | `1px 6px` | `0px` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | title · x | `464.5` | `460.5` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | title · y | `116` | `112` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | title · w | `736` | `144.41` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | title · h | `37.69` | `36` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | title · line height | `37.7px` | `29.9px` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | subtitle · x | `464.5` | `460.5` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | subtitle · y | `161.69` | `149.89` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | subtitle · w | `736` | `644` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | subtitle · color | `rgb(77, 83, 97)` | `rgb(102, 108, 120)` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | photo row · y | `205.98` | `194.19` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | photo row · w | `736` | `721` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | photo row · h | `100` | `116.83` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | photo label · y | `223.98` | `212.19` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | avatar · y | `223.98` | `212.19` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | avatar · border radius | `50%` | `3.35544e+07px` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | cancel · x | `1064.2` | `1064.19` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | save · x | `1143.2` | `1143.19` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | save · w | `69.3` | `69.31` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | save · opacity | `1` | `0.45` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | footer · y | `737` | `738` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | footer · h | `73` | `72` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | footer · background color | `rgb(250, 251, 252)` | `rgba(0, 0, 0, 0)` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | footer · border top | `1px solid rgba(22, 30, 46, 0.075)` | `none` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | password action · y | `423.97` | `516` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | password action · w | `133.47` | `133.23` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | password action · line height | `18.85px` | `18.5714px` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | password row · y | `404.97` | `497` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | password row · w | `736` | `721` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | change email · x | `1129.83` | `941.91` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | change email · y | `329.98` | `417.02` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | change email · w | `70.67` | `70.61` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | change email · line height | `18.85px` | `18.5714px` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | name field · x | `788.5` | `708.5` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | name field · y | `233.98` | `336.02` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | name field · w | `285.62` | `477` | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | Top tab sequence | Meetings then Tasks | Messages inserted after Meetings | `shots/owner-settings-account-pair.png` | drift | T-1038 |
| `owner-settings-account` | Utility search | magnifier before bell | no magnifier for this viewer | `shots/owner-settings-account-pair.png` | drift | T-1038 |
| `owner-settings-account` | Left group order | Intelligence before Launch | Launch before Intelligence | `shots/owner-settings-account-pair.png` | drift | T-1038 |
| `owner-settings-account` | Sidebar icons | Hugeicons font | SVG paths in icon wrapper | `shots/owner-settings-account-pair.png` | drift | T-1038 |
| `owner-settings-account` | Profile disclosure | prototype glyph | SVG chevron | `shots/owner-settings-account-pair.png` | drift | T-1038 |
| `owner-settings-account` | Sidebar slot 2 | Seats | Brand kit inserted | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | Sidebar before account | Sharing directly above | Wiki sources inserted | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | Secondary header action | none | Guide beside close | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | Dismiss icon | font cross | SVG cross | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | Changes indicator | amber unsaved dot and discard hint | clean state starts without amber warning | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | Backdrop content | Overview cards behind scrim | direct route leaves blank workspace | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | Current section outline | raised white tab only | keyboard focus stroke also visible | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | Profile arrangement | photo and name share a line | two separate rows | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | Avatar action | Change photo | Add photo with format guidance | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | Email value | boxed field | plain text | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | Time zone | absent | personal zone row | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | Sessions | absent | sign out controls | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | Wiki | absent | default source control below fold | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-account` | Save | active | disabled until edited | `shots/owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | canvas · h | `1739.17` | `900` | `shots/dark-owner-settings-account-pair.png` | drift | T-1037 |
| `dark-owner-settings-account` | logo · gap | `12px` | `0px` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | tabs · x | `344.75` | `321.47` | `shots/dark-owner-settings-account-pair.png` | drift | T-1038 |
| `dark-owner-settings-account` | tabs · w | `490.3` | `586.86` | `shots/dark-owner-settings-account-pair.png` | drift | T-1038 |
| `dark-owner-settings-account` | tabs · gap | `2px` | `0px` | `shots/dark-owner-settings-account-pair.png` | drift | T-1038 |
| `dark-owner-settings-account` | overview · x | `352.75` | `329.47` | `shots/dark-owner-settings-account-pair.png` | drift | T-1038 |
| `dark-owner-settings-account` | overview · w | `90.36` | `90.39` | `shots/dark-owner-settings-account-pair.png` | drift | T-1038 |
| `dark-owner-settings-account` | overview · background color | `rgb(238, 240, 244)` | `rgba(0, 0, 0, 0)` | `shots/dark-owner-settings-account-pair.png` | drift | T-1038 |
| `dark-owner-settings-account` | overview · box shadow | `rgba(0, 0, 0, 0.45) 0px 1px 2px 0px, rgba(0, 0, 0, 0.4) 0px 2px 5px -2px` | `none` | `shots/dark-owner-settings-account-pair.png` | drift | T-1038 |
| `dark-owner-settings-account` | overview · line height | `21.75px` | `18px` | `shots/dark-owner-settings-account-pair.png` | drift | T-1038 |
| `dark-owner-settings-account` | overview · color | `rgb(17, 19, 24)` | `rgb(205, 210, 218)` | `shots/dark-owner-settings-account-pair.png` | drift | T-1038 |
| `dark-owner-settings-account` | people · x | `445.11` | `421.86` | `shots/dark-owner-settings-account-pair.png` | drift | T-1038 |
| `dark-owner-settings-account` | people · w | `72.97` | `72.94` | `shots/dark-owner-settings-account-pair.png` | drift | T-1038 |
| `dark-owner-settings-account` | people · line height | `21.75px` | `18px` | `shots/dark-owner-settings-account-pair.png` | drift | T-1038 |
| `dark-owner-settings-account` | meetings · x | `520.08` | `496.8` | `shots/dark-owner-settings-account-pair.png` | drift | T-1038 |
| `dark-owner-settings-account` | meetings · w | `89.38` | `89.39` | `shots/dark-owner-settings-account-pair.png` | drift | T-1038 |
| `dark-owner-settings-account` | meetings · line height | `21.75px` | `18px` | `shots/dark-owner-settings-account-pair.png` | drift | T-1038 |
| `dark-owner-settings-account` | tasks · x | `611.45` | `684.67` | `shots/dark-owner-settings-account-pair.png` | drift | T-1038 |
| `dark-owner-settings-account` | tasks · line height | `21.75px` | `18px` | `shots/dark-owner-settings-account-pair.png` | drift | T-1038 |
| `dark-owner-settings-account` | ministries · x | `677.11` | `750.33` | `shots/dark-owner-settings-account-pair.png` | drift | T-1038 |
| `dark-owner-settings-account` | ministries · w | `92.67` | `92.72` | `shots/dark-owner-settings-account-pair.png` | drift | T-1038 |
| `dark-owner-settings-account` | ministries · line height | `21.75px` | `18px` | `shots/dark-owner-settings-account-pair.png` | drift | T-1038 |
| `dark-owner-settings-account` | wiki · x | `771.78` | `845.05` | `shots/dark-owner-settings-account-pair.png` | drift | T-1038 |
| `dark-owner-settings-account` | wiki · w | `55.27` | `55.28` | `shots/dark-owner-settings-account-pair.png` | drift | T-1038 |
| `dark-owner-settings-account` | wiki · line height | `21.75px` | `18px` | `shots/dark-owner-settings-account-pair.png` | drift | T-1038 |
| `dark-owner-settings-account` | utilities · x | `968.69` | `1018.69` | `shots/dark-owner-settings-account-pair.png` | drift | T-1038 |
| `dark-owner-settings-account` | utilities · w | `227.52` | `177.52` | `shots/dark-owner-settings-account-pair.png` | drift | T-1038 |
| `dark-owner-settings-account` | sections · y | `325` | `344.5` | `shots/dark-owner-settings-account-pair.png` | drift | T-1038 |
| `dark-owner-settings-account` | sections · h | `222` | `170` | `shots/dark-owner-settings-account-pair.png` | drift | T-1038 |
| `dark-owner-settings-account` | scrim · padding | `40px` | `0px` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | scrim · background color | `rgba(24, 29, 25, 0.32)` | `oklab(0.224023 -0.00936822 0.00514576 / 0.28)` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | panel · box shadow | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px, rgba(255, 255, 255, 0.05) 0px 0px 0px 1px inset` | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | heading · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | seats · y | `207.89` | `251.89` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | notifications · y | `251.89` | `295.89` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | sharing · y | `295.89` | `339.89` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | account · y | `339.89` | `427.89` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | account · outline | `none` | `2px solid rgb(169, 207, 255)` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | note · y | `753.22` | `756` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | note · h | `34.78` | `32` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | note · line height | `17.4px` | `16px` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | close · x | `1166.5` | `1170.5` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | close · padding | `1px 6px` | `0px` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | title · x | `464.5` | `460.5` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | title · y | `116` | `112` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | title · w | `736` | `144.41` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | title · h | `37.69` | `36` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | title · line height | `37.7px` | `29.9px` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | subtitle · x | `464.5` | `460.5` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | subtitle · y | `161.69` | `149.89` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | subtitle · w | `736` | `644` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | subtitle · color | `rgb(177, 183, 194)` | `rgb(138, 145, 158)` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | photo row · y | `205.98` | `194.19` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | photo row · w | `736` | `721` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | photo row · h | `100` | `116.83` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | photo row · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | photo label · y | `223.98` | `212.19` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | photo label · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | avatar · y | `223.98` | `212.19` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | avatar · border radius | `50%` | `3.35544e+07px` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | cancel · x | `1064.2` | `1064.19` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | save · x | `1143.2` | `1143.19` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | save · w | `69.3` | `69.31` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | save · opacity | `1` | `0.45` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | footer · y | `737` | `738` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | footer · h | `73` | `72` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | footer · background color | `rgb(22, 26, 31)` | `rgba(0, 0, 0, 0)` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | footer · border top | `1px solid rgba(255, 255, 255, 0.07)` | `none` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | footer · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | password action · y | `423.97` | `516` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | password action · w | `133.47` | `133.23` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | password action · line height | `18.85px` | `18.5714px` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | password row · y | `404.97` | `497` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | password row · w | `736` | `721` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | password row · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | change email · x | `1129.83` | `941.91` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | change email · y | `329.98` | `417.02` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | change email · w | `70.67` | `70.61` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | change email · line height | `18.85px` | `18.5714px` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | name field · x | `788.5` | `708.5` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | name field · y | `233.98` | `336.02` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | name field · w | `285.62` | `477` | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | Top tab sequence | Meetings then Tasks | Messages inserted after Meetings | `shots/dark-owner-settings-account-pair.png` | drift | T-1038 |
| `dark-owner-settings-account` | Utility search | magnifier before bell | no magnifier for this viewer | `shots/dark-owner-settings-account-pair.png` | drift | T-1038 |
| `dark-owner-settings-account` | Left group order | Intelligence before Launch | Launch before Intelligence | `shots/dark-owner-settings-account-pair.png` | drift | T-1038 |
| `dark-owner-settings-account` | Sidebar icons | Hugeicons font | SVG paths in icon wrapper | `shots/dark-owner-settings-account-pair.png` | drift | T-1038 |
| `dark-owner-settings-account` | Profile disclosure | prototype glyph | SVG chevron | `shots/dark-owner-settings-account-pair.png` | drift | T-1038 |
| `dark-owner-settings-account` | Sidebar slot 2 | Seats | Brand kit inserted | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | Sidebar before account | Sharing directly above | Wiki sources inserted | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | Secondary header action | none | Guide beside close | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | Dismiss icon | font cross | SVG cross | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | Changes indicator | amber unsaved dot and discard hint | clean state starts without amber warning | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | Backdrop content | Overview cards behind scrim | direct route leaves blank workspace | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | Current section outline | raised white tab only | keyboard focus stroke also visible | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | Profile arrangement | photo and name share a line | two separate rows | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | Avatar action | Change photo | Add photo with format guidance | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | Email value | boxed field | plain text | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | Time zone | absent | personal zone row | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | Sessions | absent | sign out controls | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | Wiki | absent | default source control below fold | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `dark-owner-settings-account` | Save | active | disabled until edited | `shots/dark-owner-settings-account-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | canvas · h | `1739.17` | `900` | `shots/owner-settings-notifications-pair.png` | drift | T-1037 |
| `owner-settings-notifications` | logo · gap | `12px` | `0px` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | tabs · x | `344.75` | `321.47` | `shots/owner-settings-notifications-pair.png` | drift | T-1038 |
| `owner-settings-notifications` | tabs · w | `490.3` | `586.86` | `shots/owner-settings-notifications-pair.png` | drift | T-1038 |
| `owner-settings-notifications` | tabs · gap | `2px` | `0px` | `shots/owner-settings-notifications-pair.png` | drift | T-1038 |
| `owner-settings-notifications` | overview · x | `352.75` | `329.47` | `shots/owner-settings-notifications-pair.png` | drift | T-1038 |
| `owner-settings-notifications` | overview · w | `90.36` | `90.39` | `shots/owner-settings-notifications-pair.png` | drift | T-1038 |
| `owner-settings-notifications` | overview · background color | `rgb(24, 29, 25)` | `rgba(0, 0, 0, 0)` | `shots/owner-settings-notifications-pair.png` | drift | T-1038 |
| `owner-settings-notifications` | overview · box shadow | `rgba(24, 29, 25, 0.14) 0px 1px 2px 0px, rgba(24, 29, 25, 0.16) 0px 2px 5px -2px` | `none` | `shots/owner-settings-notifications-pair.png` | drift | T-1038 |
| `owner-settings-notifications` | overview · line height | `21.75px` | `18px` | `shots/owner-settings-notifications-pair.png` | drift | T-1038 |
| `owner-settings-notifications` | overview · color | `rgb(255, 255, 255)` | `rgb(52, 56, 67)` | `shots/owner-settings-notifications-pair.png` | drift | T-1038 |
| `owner-settings-notifications` | people · x | `445.11` | `421.86` | `shots/owner-settings-notifications-pair.png` | drift | T-1038 |
| `owner-settings-notifications` | people · w | `72.97` | `72.94` | `shots/owner-settings-notifications-pair.png` | drift | T-1038 |
| `owner-settings-notifications` | people · line height | `21.75px` | `18px` | `shots/owner-settings-notifications-pair.png` | drift | T-1038 |
| `owner-settings-notifications` | meetings · x | `520.08` | `496.8` | `shots/owner-settings-notifications-pair.png` | drift | T-1038 |
| `owner-settings-notifications` | meetings · w | `89.38` | `89.39` | `shots/owner-settings-notifications-pair.png` | drift | T-1038 |
| `owner-settings-notifications` | meetings · line height | `21.75px` | `18px` | `shots/owner-settings-notifications-pair.png` | drift | T-1038 |
| `owner-settings-notifications` | tasks · x | `611.45` | `684.67` | `shots/owner-settings-notifications-pair.png` | drift | T-1038 |
| `owner-settings-notifications` | tasks · line height | `21.75px` | `18px` | `shots/owner-settings-notifications-pair.png` | drift | T-1038 |
| `owner-settings-notifications` | ministries · x | `677.11` | `750.33` | `shots/owner-settings-notifications-pair.png` | drift | T-1038 |
| `owner-settings-notifications` | ministries · w | `92.67` | `92.72` | `shots/owner-settings-notifications-pair.png` | drift | T-1038 |
| `owner-settings-notifications` | ministries · line height | `21.75px` | `18px` | `shots/owner-settings-notifications-pair.png` | drift | T-1038 |
| `owner-settings-notifications` | wiki · x | `771.78` | `845.05` | `shots/owner-settings-notifications-pair.png` | drift | T-1038 |
| `owner-settings-notifications` | wiki · w | `55.27` | `55.28` | `shots/owner-settings-notifications-pair.png` | drift | T-1038 |
| `owner-settings-notifications` | wiki · line height | `21.75px` | `18px` | `shots/owner-settings-notifications-pair.png` | drift | T-1038 |
| `owner-settings-notifications` | utilities · x | `968.69` | `1018.69` | `shots/owner-settings-notifications-pair.png` | drift | T-1038 |
| `owner-settings-notifications` | utilities · w | `227.52` | `177.52` | `shots/owner-settings-notifications-pair.png` | drift | T-1038 |
| `owner-settings-notifications` | sections · y | `325` | `344.5` | `shots/owner-settings-notifications-pair.png` | drift | T-1038 |
| `owner-settings-notifications` | sections · h | `222` | `170` | `shots/owner-settings-notifications-pair.png` | drift | T-1038 |
| `owner-settings-notifications` | scrim · padding | `40px` | `0px` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | scrim · background color | `rgba(24, 29, 25, 0.32)` | `oklab(0.224023 -0.00936822 0.00514576 / 0.28)` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | panel · box shadow | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px, rgba(255, 255, 255, 0.85) 0px 0px 0px 1px inset` | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | seats · y | `207.89` | `251.89` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | notifications · y | `251.89` | `295.89` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | notifications · outline | `none` | `2px solid rgb(28, 91, 181)` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | sharing · y | `295.89` | `339.89` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | account · y | `339.89` | `427.89` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | note · y | `753.22` | `756` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | note · h | `34.78` | `32` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | note · line height | `17.4px` | `16px` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | close · x | `1151.5` | `1170.5` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | close · padding | `1px 6px` | `0px` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | title · x | `464.5` | `460.5` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | title · y | `116` | `112` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | title · w | `721` | `140.75` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | title · h | `37.69` | `36` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | title · line height | `37.7px` | `29.9px` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | subtitle · x | `464.5` | `460.5` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | subtitle · y | `161.69` | `149.89` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | subtitle · w | `721` | `644` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | subtitle · color | `rgb(77, 83, 97)` | `rgb(102, 108, 120)` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | table · y | `205.98` | `331.05` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | table · h | `349.55` | `28.56` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | what · y | `205.98` | `331.05` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | what · w | `501` | `481` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | what · h | `29.34` | `28.56` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | what · padding | `0px 8px 10px` | `0px 0px 10px` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | what · line height | `18.85px` | `18.5714px` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | in app · x | `965.5` | `945.5` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | in app · y | `205.98` | `331.05` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | in app · w | `110` | `120` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | in app · h | `29.34` | `28.56` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | in app · padding | `0px 8px 10px` | `0px 0px 10px` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | in app · line height | `18.85px` | `18.5714px` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | email · x | `1075.5` | `1065.5` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | email · y | `205.98` | `331.05` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | email · w | `110` | `120` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | email · h | `29.34` | `28.56` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | email · padding | `0px 8px 10px` | `0px 0px 10px` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | email · line height | `18.85px` | `18.5714px` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | row · y | `235.33` | `360.11` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | row · h | `64.14` | `63.86` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | row · border top | `none` | `1px solid rgba(22, 30, 46, 0.075)` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | category · x | `472.5` | `464.5` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | category · y | `247.83` | `372.61` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | category · w | `485` | `473` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | hint · x | `472.5` | `464.5` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | hint · y | `268.12` | `392.91` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | hint · w | `485` | `473` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | hint · h | `18.84` | `18.56` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | hint · line height | `18.85px` | `18.5714px` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | switch · x | `996.5` | `969.5` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | switch · y | `250.75` | `375.39` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | switch · box shadow | `rgba(24, 29, 25, 0.08) 0px 1px 2px 0px inset` | `rgb(11, 92, 56) 0px 0px 0px 1px inset` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | mail switch · x | `1106.5` | `1089.5` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | mail switch · y | `250.75` | `375.39` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | mail switch · box shadow | `rgba(24, 29, 25, 0.08) 0px 1px 2px 0px inset` | `rgb(11, 92, 56) 0px 0px 0px 1px inset` | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | Top tab sequence | Meetings then Tasks | Messages inserted after Meetings | `shots/owner-settings-notifications-pair.png` | drift | T-1038 |
| `owner-settings-notifications` | Utility search | magnifier before bell | no magnifier for this viewer | `shots/owner-settings-notifications-pair.png` | drift | T-1038 |
| `owner-settings-notifications` | Left group order | Intelligence before Launch | Launch before Intelligence | `shots/owner-settings-notifications-pair.png` | drift | T-1038 |
| `owner-settings-notifications` | Sidebar icons | Hugeicons font | SVG paths in icon wrapper | `shots/owner-settings-notifications-pair.png` | drift | T-1038 |
| `owner-settings-notifications` | Profile disclosure | prototype glyph | SVG chevron | `shots/owner-settings-notifications-pair.png` | drift | T-1038 |
| `owner-settings-notifications` | Sidebar slot 2 | Seats | Brand kit inserted | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | Sidebar before account | Sharing directly above | Wiki sources inserted | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | Secondary header action | none | Guide beside close | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | Dismiss icon | font cross | SVG cross | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | Changes indicator | amber unsaved dot and discard hint | clean state starts without amber warning | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | Backdrop content | Overview cards behind scrim | direct route leaves blank workspace | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | Current section outline | raised white tab only | keyboard focus stroke also visible | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | First block | matrix | device reminder opt-in | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | Due and overdue | one preference row | two rows | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | Meeting announcements | absent | additional row | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | Meeting reminder | second row | below announcement | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | New guests | single RSVP and guest category | no equivalent category in CATEGORY_TEXT | `shots/owner-settings-notifications-pair.png` | not built yet | deferred |
| `owner-settings-notifications` | Digest | absent | cadence selector within matrix | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | Connections | absent | additional switch pair | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | Milestones | one launch row | phase and launch rows | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-notifications` | Footer | Cancel and Save | switch changes individually | `shots/owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | canvas · h | `1739.17` | `900` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1037 |
| `dark-owner-settings-notifications` | logo · gap | `12px` | `0px` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | tabs · x | `344.75` | `321.47` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1038 |
| `dark-owner-settings-notifications` | tabs · w | `490.3` | `586.86` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1038 |
| `dark-owner-settings-notifications` | tabs · gap | `2px` | `0px` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1038 |
| `dark-owner-settings-notifications` | overview · x | `352.75` | `329.47` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1038 |
| `dark-owner-settings-notifications` | overview · w | `90.36` | `90.39` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1038 |
| `dark-owner-settings-notifications` | overview · background color | `rgb(238, 240, 244)` | `rgba(0, 0, 0, 0)` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1038 |
| `dark-owner-settings-notifications` | overview · box shadow | `rgba(0, 0, 0, 0.45) 0px 1px 2px 0px, rgba(0, 0, 0, 0.4) 0px 2px 5px -2px` | `none` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1038 |
| `dark-owner-settings-notifications` | overview · line height | `21.75px` | `18px` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1038 |
| `dark-owner-settings-notifications` | overview · color | `rgb(17, 19, 24)` | `rgb(205, 210, 218)` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1038 |
| `dark-owner-settings-notifications` | people · x | `445.11` | `421.86` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1038 |
| `dark-owner-settings-notifications` | people · w | `72.97` | `72.94` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1038 |
| `dark-owner-settings-notifications` | people · line height | `21.75px` | `18px` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1038 |
| `dark-owner-settings-notifications` | meetings · x | `520.08` | `496.8` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1038 |
| `dark-owner-settings-notifications` | meetings · w | `89.38` | `89.39` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1038 |
| `dark-owner-settings-notifications` | meetings · line height | `21.75px` | `18px` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1038 |
| `dark-owner-settings-notifications` | tasks · x | `611.45` | `684.67` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1038 |
| `dark-owner-settings-notifications` | tasks · line height | `21.75px` | `18px` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1038 |
| `dark-owner-settings-notifications` | ministries · x | `677.11` | `750.33` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1038 |
| `dark-owner-settings-notifications` | ministries · w | `92.67` | `92.72` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1038 |
| `dark-owner-settings-notifications` | ministries · line height | `21.75px` | `18px` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1038 |
| `dark-owner-settings-notifications` | wiki · x | `771.78` | `845.05` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1038 |
| `dark-owner-settings-notifications` | wiki · w | `55.27` | `55.28` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1038 |
| `dark-owner-settings-notifications` | wiki · line height | `21.75px` | `18px` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1038 |
| `dark-owner-settings-notifications` | utilities · x | `968.69` | `1018.69` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1038 |
| `dark-owner-settings-notifications` | utilities · w | `227.52` | `177.52` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1038 |
| `dark-owner-settings-notifications` | sections · y | `325` | `344.5` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1038 |
| `dark-owner-settings-notifications` | sections · h | `222` | `170` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1038 |
| `dark-owner-settings-notifications` | scrim · padding | `40px` | `0px` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | scrim · background color | `rgba(24, 29, 25, 0.32)` | `oklab(0.224023 -0.00936822 0.00514576 / 0.28)` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | panel · box shadow | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px, rgba(255, 255, 255, 0.05) 0px 0px 0px 1px inset` | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | heading · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | seats · y | `207.89` | `251.89` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | notifications · y | `251.89` | `295.89` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | notifications · outline | `none` | `2px solid rgb(169, 207, 255)` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | sharing · y | `295.89` | `339.89` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | account · y | `339.89` | `427.89` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | note · y | `753.22` | `756` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | note · h | `34.78` | `32` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | note · line height | `17.4px` | `16px` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | close · x | `1151.5` | `1170.5` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | close · padding | `1px 6px` | `0px` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | title · x | `464.5` | `460.5` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | title · y | `116` | `112` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | title · w | `721` | `140.75` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | title · h | `37.69` | `36` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | title · line height | `37.7px` | `29.9px` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | subtitle · x | `464.5` | `460.5` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | subtitle · y | `161.69` | `149.89` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | subtitle · w | `721` | `644` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | subtitle · color | `rgb(177, 183, 194)` | `rgb(138, 145, 158)` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | table · y | `205.98` | `331.05` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | table · h | `349.55` | `28.56` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | what · y | `205.98` | `331.05` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | what · w | `501` | `481` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | what · h | `29.34` | `28.56` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | what · padding | `0px 8px 10px` | `0px 0px 10px` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | what · line height | `18.85px` | `18.5714px` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | in app · x | `965.5` | `945.5` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | in app · y | `205.98` | `331.05` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | in app · w | `110` | `120` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | in app · h | `29.34` | `28.56` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | in app · padding | `0px 8px 10px` | `0px 0px 10px` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | in app · line height | `18.85px` | `18.5714px` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | email · x | `1075.5` | `1065.5` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | email · y | `205.98` | `331.05` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | email · w | `110` | `120` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | email · h | `29.34` | `28.56` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | email · padding | `0px 8px 10px` | `0px 0px 10px` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | email · line height | `18.85px` | `18.5714px` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | row · y | `235.33` | `360.11` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | row · h | `64.14` | `63.86` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | row · border top | `none` | `1px solid rgba(255, 255, 255, 0.07)` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | category · x | `472.5` | `464.5` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | category · y | `247.83` | `372.61` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | category · w | `485` | `473` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | category · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | hint · x | `472.5` | `464.5` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | hint · y | `268.12` | `392.91` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | hint · w | `485` | `473` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | hint · h | `18.84` | `18.56` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | hint · line height | `18.85px` | `18.5714px` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | switch · x | `996.5` | `969.5` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | switch · y | `250.75` | `375.39` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | switch · box shadow | `rgba(24, 29, 25, 0.08) 0px 1px 2px 0px inset` | `rgb(178, 247, 205) 0px 0px 0px 1px inset` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | switch · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | mail switch · x | `1106.5` | `1089.5` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | mail switch · y | `250.75` | `375.39` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | mail switch · box shadow | `rgba(24, 29, 25, 0.08) 0px 1px 2px 0px inset` | `rgb(178, 247, 205) 0px 0px 0px 1px inset` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | mail switch · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | Top tab sequence | Meetings then Tasks | Messages inserted after Meetings | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1038 |
| `dark-owner-settings-notifications` | Utility search | magnifier before bell | no magnifier for this viewer | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1038 |
| `dark-owner-settings-notifications` | Left group order | Intelligence before Launch | Launch before Intelligence | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1038 |
| `dark-owner-settings-notifications` | Sidebar icons | Hugeicons font | SVG paths in icon wrapper | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1038 |
| `dark-owner-settings-notifications` | Profile disclosure | prototype glyph | SVG chevron | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1038 |
| `dark-owner-settings-notifications` | Sidebar slot 2 | Seats | Brand kit inserted | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | Sidebar before account | Sharing directly above | Wiki sources inserted | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | Secondary header action | none | Guide beside close | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | Dismiss icon | font cross | SVG cross | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | Changes indicator | amber unsaved dot and discard hint | clean state starts without amber warning | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | Backdrop content | Overview cards behind scrim | direct route leaves blank workspace | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | Current section outline | raised white tab only | keyboard focus stroke also visible | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | First block | matrix | device reminder opt-in | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | Due and overdue | one preference row | two rows | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | Meeting announcements | absent | additional row | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | Meeting reminder | second row | below announcement | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | New guests | single RSVP and guest category | no equivalent category in CATEGORY_TEXT | `shots/dark-owner-settings-notifications-pair.png` | not built yet | deferred |
| `dark-owner-settings-notifications` | Digest | absent | cadence selector within matrix | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | Connections | absent | additional switch pair | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | Milestones | one launch row | phase and launch rows | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `dark-owner-settings-notifications` | Footer | Cancel and Save | switch changes individually | `shots/dark-owner-settings-notifications-pair.png` | drift | T-1042 |
| `owner-settings-seats` | canvas · h | `1739.17` | `1020.59` | `shots/owner-settings-seats-pair.png` | drift | T-1037 |
| `owner-settings-seats` | logo · gap | `12px` | `0px` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | tabs · x | `344.75` | `321.5` | `shots/owner-settings-seats-pair.png` | drift | T-1038 |
| `owner-settings-seats` | tabs · w | `490.3` | `586.8` | `shots/owner-settings-seats-pair.png` | drift | T-1038 |
| `owner-settings-seats` | tabs · gap | `2px` | `0px` | `shots/owner-settings-seats-pair.png` | drift | T-1038 |
| `owner-settings-seats` | overview · x | `352.75` | `329.5` | `shots/owner-settings-seats-pair.png` | drift | T-1038 |
| `owner-settings-seats` | overview · background color | `rgb(24, 29, 25)` | `rgba(0, 0, 0, 0)` | `shots/owner-settings-seats-pair.png` | drift | T-1038 |
| `owner-settings-seats` | overview · box shadow | `rgba(24, 29, 25, 0.14) 0px 1px 2px 0px, rgba(24, 29, 25, 0.16) 0px 2px 5px -2px` | `none` | `shots/owner-settings-seats-pair.png` | drift | T-1038 |
| `owner-settings-seats` | overview · line height | `21.75px` | `18px` | `shots/owner-settings-seats-pair.png` | drift | T-1038 |
| `owner-settings-seats` | overview · color | `rgb(255, 255, 255)` | `rgb(52, 56, 67)` | `shots/owner-settings-seats-pair.png` | drift | T-1038 |
| `owner-settings-seats` | people · x | `445.11` | `421.86` | `shots/owner-settings-seats-pair.png` | drift | T-1038 |
| `owner-settings-seats` | people · line height | `21.75px` | `18px` | `shots/owner-settings-seats-pair.png` | drift | T-1038 |
| `owner-settings-seats` | meetings · x | `520.08` | `496.83` | `shots/owner-settings-seats-pair.png` | drift | T-1038 |
| `owner-settings-seats` | meetings · line height | `21.75px` | `18px` | `shots/owner-settings-seats-pair.png` | drift | T-1038 |
| `owner-settings-seats` | tasks · x | `611.45` | `684.7` | `shots/owner-settings-seats-pair.png` | drift | T-1038 |
| `owner-settings-seats` | tasks · line height | `21.75px` | `18px` | `shots/owner-settings-seats-pair.png` | drift | T-1038 |
| `owner-settings-seats` | ministries · x | `677.11` | `750.36` | `shots/owner-settings-seats-pair.png` | drift | T-1038 |
| `owner-settings-seats` | ministries · line height | `21.75px` | `18px` | `shots/owner-settings-seats-pair.png` | drift | T-1038 |
| `owner-settings-seats` | wiki · x | `771.78` | `845.03` | `shots/owner-settings-seats-pair.png` | drift | T-1038 |
| `owner-settings-seats` | wiki · line height | `21.75px` | `18px` | `shots/owner-settings-seats-pair.png` | drift | T-1038 |
| `owner-settings-seats` | utilities · x | `968.69` | `1018.69` | `shots/owner-settings-seats-pair.png` | drift | T-1038 |
| `owner-settings-seats` | utilities · w | `227.52` | `177.52` | `shots/owner-settings-seats-pair.png` | drift | T-1038 |
| `owner-settings-seats` | sections · y | `325` | `344.5` | `shots/owner-settings-seats-pair.png` | drift | T-1038 |
| `owner-settings-seats` | sections · h | `222` | `170` | `shots/owner-settings-seats-pair.png` | drift | T-1038 |
| `owner-settings-seats` | content · x | `432.5` | `312.5` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | content · y | `90` | `108` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | content · w | `800` | `880` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | content · h | `720` | `816.59` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | content · gap | `0px` | `24px` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | title · x | `464.5` | `312.5` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | title · y | `116` | `108` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | title · w | `721` | `880` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | title · h | `37.69` | `42` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | title · font size | `26px` | `40px` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | title · line height | `37.7px` | `42px` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | title · letter spacing | `-0.52px` | `-0.8px` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | subtitle · x | `464.5` | `312.5` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | subtitle · y | `161.69` | `158` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | subtitle · w | `721` | `760` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | subtitle · h | `20.3` | `21.75` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | subtitle · font size | `14px` | `15px` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | subtitle · line height | `20.3px` | `21.75px` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | invite · x | `464.5` | `312.5` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | invite · y | `205.98` | `229.75` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | invite · w | `721` | `880` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | invite · h | `80` | `184.45` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | invite · padding | `18px 20px` | `26px 28px` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | invite · background color | `rgb(237, 240, 244)` | `rgb(250, 251, 252)` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | invite · border top | `none` | `1px solid rgba(255, 255, 255, 0.85)` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | invite · border bottom | `none` | `1px solid rgba(255, 255, 255, 0.85)` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | invite · box shadow | `rgba(24, 29, 25, 0.04) 0px 1px 2px 0px` | `rgba(255, 255, 255, 0.9) 0px 1px 0px 0px inset, rgba(24, 29, 25, 0.04) 0px 1px 2px 0px, rgba(24, 29, 25, 0.1) 0px 6px 18px -10px` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | email · x | `484.5` | `341.5` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | email · y | `223.98` | `343.2` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | email · w | `365.22` | `506.22` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | envelope · x | `498.5` | `355.5` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | envelope · y | `236.98` | `356.2` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | envelope · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | envelope · font size | `18px` | `14px` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | envelope · line height | `18px` | `20.3px` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | text · x | `526.5` | `383.5` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | text · y | `234.83` | `343.2` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | text · w | `309.22` | `450.22` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | text · h | `22.3` | `44` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | text · padding | `1px 2px` | `0px` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | role · x | `861.72` | `859.72` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | role · y | `223.98` | `343.2` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | send · x | `1023.72` | `1021.72` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | send · y | `223.98` | `340.64` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | avatar · x | `464.5` | `341.5` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | avatar · y | `324` | `517.33` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | avatar · border radius | `50%` | `3.35544e+07px` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | avatar · line height | `17.4px` | `16px` | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | Top tab sequence | Meetings then Tasks | Messages inserted after Meetings | `shots/owner-settings-seats-pair.png` | drift | T-1038 |
| `owner-settings-seats` | Utility search | magnifier before bell | no magnifier for this viewer | `shots/owner-settings-seats-pair.png` | drift | T-1038 |
| `owner-settings-seats` | Left group order | Intelligence before Launch | Launch before Intelligence | `shots/owner-settings-seats-pair.png` | drift | T-1038 |
| `owner-settings-seats` | Sidebar icons | Hugeicons font | SVG paths in icon wrapper | `shots/owner-settings-seats-pair.png` | drift | T-1038 |
| `owner-settings-seats` | Profile disclosure | prototype glyph | SVG chevron | `shots/owner-settings-seats-pair.png` | drift | T-1038 |
| `owner-settings-seats` | Viewport layering | scrim over Overview | dedicated page | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | Section navigation | 240px section column | absent on full page | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | Close button | top right | absent | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | Footer | persistent change status | absent | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | Cancel | footer action | absent | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | Save | footer action | per-action updates | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | Invite heading | none | Invite someone | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | Invite description | none | duration guidance | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | Field caption | placeholder only | email address label | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | Role caption | no caption | Role | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | Seat grouping | continuous list | separate card | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | Seat count | implicit | count in header | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | Remove | no inline control | one per eligible row | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-seats` | Pending | inline rows | Waiting for an answer card below fold | `shots/owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | canvas · h | `1739.17` | `1020.59` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1037 |
| `dark-owner-settings-seats` | logo · gap | `12px` | `0px` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | tabs · x | `344.75` | `321.5` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1038 |
| `dark-owner-settings-seats` | tabs · w | `490.3` | `586.8` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1038 |
| `dark-owner-settings-seats` | tabs · gap | `2px` | `0px` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1038 |
| `dark-owner-settings-seats` | overview · x | `352.75` | `329.5` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1038 |
| `dark-owner-settings-seats` | overview · background color | `rgb(238, 240, 244)` | `rgba(0, 0, 0, 0)` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1038 |
| `dark-owner-settings-seats` | overview · box shadow | `rgba(0, 0, 0, 0.45) 0px 1px 2px 0px, rgba(0, 0, 0, 0.4) 0px 2px 5px -2px` | `none` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1038 |
| `dark-owner-settings-seats` | overview · line height | `21.75px` | `18px` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1038 |
| `dark-owner-settings-seats` | overview · color | `rgb(17, 19, 24)` | `rgb(205, 210, 218)` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1038 |
| `dark-owner-settings-seats` | people · x | `445.11` | `421.86` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1038 |
| `dark-owner-settings-seats` | people · line height | `21.75px` | `18px` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1038 |
| `dark-owner-settings-seats` | meetings · x | `520.08` | `496.83` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1038 |
| `dark-owner-settings-seats` | meetings · line height | `21.75px` | `18px` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1038 |
| `dark-owner-settings-seats` | tasks · x | `611.45` | `684.7` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1038 |
| `dark-owner-settings-seats` | tasks · line height | `21.75px` | `18px` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1038 |
| `dark-owner-settings-seats` | ministries · x | `677.11` | `750.36` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1038 |
| `dark-owner-settings-seats` | ministries · line height | `21.75px` | `18px` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1038 |
| `dark-owner-settings-seats` | wiki · x | `771.78` | `845.03` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1038 |
| `dark-owner-settings-seats` | wiki · line height | `21.75px` | `18px` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1038 |
| `dark-owner-settings-seats` | utilities · x | `968.69` | `1018.69` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1038 |
| `dark-owner-settings-seats` | utilities · w | `227.52` | `177.52` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1038 |
| `dark-owner-settings-seats` | sections · y | `325` | `344.5` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1038 |
| `dark-owner-settings-seats` | sections · h | `222` | `170` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1038 |
| `dark-owner-settings-seats` | content · x | `432.5` | `312.5` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | content · y | `90` | `108` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | content · w | `800` | `880` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | content · h | `720` | `816.59` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | content · gap | `0px` | `24px` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | title · x | `464.5` | `312.5` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | title · y | `116` | `108` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | title · w | `721` | `880` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | title · h | `37.69` | `42` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | title · font size | `26px` | `40px` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | title · line height | `37.7px` | `42px` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | title · letter spacing | `-0.52px` | `-0.8px` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | subtitle · x | `464.5` | `312.5` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | subtitle · y | `161.69` | `158` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | subtitle · w | `721` | `760` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | subtitle · h | `20.3` | `21.75` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | subtitle · font size | `14px` | `15px` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | subtitle · line height | `20.3px` | `21.75px` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | invite · x | `464.5` | `312.5` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | invite · y | `205.98` | `229.75` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | invite · w | `721` | `880` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | invite · h | `80` | `184.45` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | invite · padding | `18px 20px` | `26px 28px` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | invite · background color | `rgb(33, 38, 45)` | `rgb(22, 26, 31)` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | invite · border top | `none` | `1px solid rgba(255, 255, 255, 0.05)` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | invite · border bottom | `none` | `1px solid rgba(255, 255, 255, 0.05)` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | invite · box shadow | `rgba(24, 29, 25, 0.04) 0px 1px 2px 0px` | `rgba(255, 255, 255, 0.04) 0px 1px 0px 0px inset, rgba(0, 0, 0, 0.35) 0px 1px 2px 0px, rgba(0, 0, 0, 0.6) 0px 8px 20px -12px` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | email · x | `484.5` | `341.5` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | email · y | `223.98` | `343.2` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | email · w | `365.22` | `506.22` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | envelope · x | `498.5` | `355.5` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | envelope · y | `236.98` | `356.2` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | envelope · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | envelope · font size | `18px` | `14px` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | envelope · line height | `18px` | `20.3px` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | text · x | `526.5` | `383.5` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | text · y | `234.83` | `343.2` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | text · w | `309.22` | `450.22` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | text · h | `22.3` | `44` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | text · padding | `1px 2px` | `0px` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | role · x | `861.72` | `859.72` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | role · y | `223.98` | `343.2` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | send · x | `1023.72` | `1021.72` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | send · y | `223.98` | `340.64` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | avatar · x | `464.5` | `341.5` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | avatar · y | `324` | `517.33` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | avatar · border radius | `50%` | `3.35544e+07px` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | avatar · line height | `17.4px` | `16px` | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | Top tab sequence | Meetings then Tasks | Messages inserted after Meetings | `shots/dark-owner-settings-seats-pair.png` | drift | T-1038 |
| `dark-owner-settings-seats` | Utility search | magnifier before bell | no magnifier for this viewer | `shots/dark-owner-settings-seats-pair.png` | drift | T-1038 |
| `dark-owner-settings-seats` | Left group order | Intelligence before Launch | Launch before Intelligence | `shots/dark-owner-settings-seats-pair.png` | drift | T-1038 |
| `dark-owner-settings-seats` | Sidebar icons | Hugeicons font | SVG paths in icon wrapper | `shots/dark-owner-settings-seats-pair.png` | drift | T-1038 |
| `dark-owner-settings-seats` | Profile disclosure | prototype glyph | SVG chevron | `shots/dark-owner-settings-seats-pair.png` | drift | T-1038 |
| `dark-owner-settings-seats` | Viewport layering | scrim over Overview | dedicated page | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | Section navigation | 240px section column | absent on full page | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | Close button | top right | absent | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | Footer | persistent change status | absent | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | Cancel | footer action | absent | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | Save | footer action | per-action updates | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | Invite heading | none | Invite someone | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | Invite description | none | duration guidance | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | Field caption | placeholder only | email address label | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | Role caption | no caption | Role | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | Seat grouping | continuous list | separate card | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | Seat count | implicit | count in header | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | Remove | no inline control | one per eligible row | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `dark-owner-settings-seats` | Pending | inline rows | Waiting for an answer card below fold | `shots/dark-owner-settings-seats-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | canvas · h | `1739.17` | `3252.14` | `shots/owner-settings-sharing-pair.png` | drift | T-1037 |
| `owner-settings-sharing` | logo · gap | `12px` | `0px` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | tabs · x | `344.75` | `321.5` | `shots/owner-settings-sharing-pair.png` | drift | T-1038 |
| `owner-settings-sharing` | tabs · w | `490.3` | `586.8` | `shots/owner-settings-sharing-pair.png` | drift | T-1038 |
| `owner-settings-sharing` | tabs · gap | `2px` | `0px` | `shots/owner-settings-sharing-pair.png` | drift | T-1038 |
| `owner-settings-sharing` | overview · x | `352.75` | `329.5` | `shots/owner-settings-sharing-pair.png` | drift | T-1038 |
| `owner-settings-sharing` | overview · background color | `rgb(24, 29, 25)` | `rgba(0, 0, 0, 0)` | `shots/owner-settings-sharing-pair.png` | drift | T-1038 |
| `owner-settings-sharing` | overview · box shadow | `rgba(24, 29, 25, 0.14) 0px 1px 2px 0px, rgba(24, 29, 25, 0.16) 0px 2px 5px -2px` | `none` | `shots/owner-settings-sharing-pair.png` | drift | T-1038 |
| `owner-settings-sharing` | overview · line height | `21.75px` | `18px` | `shots/owner-settings-sharing-pair.png` | drift | T-1038 |
| `owner-settings-sharing` | overview · color | `rgb(255, 255, 255)` | `rgb(52, 56, 67)` | `shots/owner-settings-sharing-pair.png` | drift | T-1038 |
| `owner-settings-sharing` | people · x | `445.11` | `421.86` | `shots/owner-settings-sharing-pair.png` | drift | T-1038 |
| `owner-settings-sharing` | people · line height | `21.75px` | `18px` | `shots/owner-settings-sharing-pair.png` | drift | T-1038 |
| `owner-settings-sharing` | meetings · x | `520.08` | `496.83` | `shots/owner-settings-sharing-pair.png` | drift | T-1038 |
| `owner-settings-sharing` | meetings · line height | `21.75px` | `18px` | `shots/owner-settings-sharing-pair.png` | drift | T-1038 |
| `owner-settings-sharing` | tasks · x | `611.45` | `684.7` | `shots/owner-settings-sharing-pair.png` | drift | T-1038 |
| `owner-settings-sharing` | tasks · line height | `21.75px` | `18px` | `shots/owner-settings-sharing-pair.png` | drift | T-1038 |
| `owner-settings-sharing` | ministries · x | `677.11` | `750.36` | `shots/owner-settings-sharing-pair.png` | drift | T-1038 |
| `owner-settings-sharing` | ministries · line height | `21.75px` | `18px` | `shots/owner-settings-sharing-pair.png` | drift | T-1038 |
| `owner-settings-sharing` | wiki · x | `771.78` | `845.03` | `shots/owner-settings-sharing-pair.png` | drift | T-1038 |
| `owner-settings-sharing` | wiki · line height | `21.75px` | `18px` | `shots/owner-settings-sharing-pair.png` | drift | T-1038 |
| `owner-settings-sharing` | utilities · x | `968.69` | `1018.69` | `shots/owner-settings-sharing-pair.png` | drift | T-1038 |
| `owner-settings-sharing` | utilities · w | `227.52` | `177.52` | `shots/owner-settings-sharing-pair.png` | drift | T-1038 |
| `owner-settings-sharing` | sections · y | `325` | `344.5` | `shots/owner-settings-sharing-pair.png` | drift | T-1038 |
| `owner-settings-sharing` | sections · h | `222` | `170` | `shots/owner-settings-sharing-pair.png` | drift | T-1038 |
| `owner-settings-sharing` | content · x | `432.5` | `312.5` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | content · y | `90` | `108` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | content · w | `800` | `880` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | content · h | `720` | `3048.14` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | content · gap | `0px` | `24px` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | title · x | `464.5` | `312.5` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | title · y | `116` | `108` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | title · w | `736` | `880` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | title · h | `37.69` | `42` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | title · font size | `26px` | `40px` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | title · line height | `37.7px` | `42px` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | title · letter spacing | `-0.52px` | `-0.8px` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | subtitle · x | `464.5` | `312.5` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | subtitle · y | `161.69` | `158` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | subtitle · w | `736` | `760` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | subtitle · h | `20.3` | `21.75` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | subtitle · font size | `14px` | `15px` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | subtitle · line height | `20.3px` | `21.75px` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | card · x | `464.5` | `312.5` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | card · y | `205.98` | `229.75` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | card · w | `736` | `880` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | card · h | `441.7` | `2926.39` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | card · padding | `20px 22px` | `26px 28px` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | connection · x | `487.5` | `341.5` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | connection · y | `226.98` | `365.44` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | connection · w | `690` | `822` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | connection · h | `44` | `38.86` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | icon · x | `487.5` | `341.5` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | icon · y | `226.98` | `366.86` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | icon · w | `44` | `36` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | icon · h | `44` | `36` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | glyph · x | `499.5` | `351.5` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | glyph · y | `238.98` | `376.86` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | glyph · w | `20` | `16` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | glyph · h | `20` | `16` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | glyph · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | glyph · font size | `20px` | `14px` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | glyph · line height | `20px` | `20.3px` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | name · x | `543.5` | `389.5` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | name · y | `229.41` | `365.44` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | name · w | `562.47` | `702.47` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | detail · x | `543.5` | `389.5` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | detail · y | `249.7` | `385.73` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | detail · w | `562.47` | `702.47` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | detail · h | `18.84` | `18.56` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | detail · line height | `18.85px` | `18.5714px` | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | Top tab sequence | Meetings then Tasks | Messages inserted after Meetings | `shots/owner-settings-sharing-pair.png` | drift | T-1038 |
| `owner-settings-sharing` | Utility search | magnifier before bell | no magnifier for this viewer | `shots/owner-settings-sharing-pair.png` | drift | T-1038 |
| `owner-settings-sharing` | Left group order | Intelligence before Launch | Launch before Intelligence | `shots/owner-settings-sharing-pair.png` | drift | T-1038 |
| `owner-settings-sharing` | Sidebar icons | Hugeicons font | SVG paths in icon wrapper | `shots/owner-settings-sharing-pair.png` | drift | T-1038 |
| `owner-settings-sharing` | Profile disclosure | prototype glyph | SVG chevron | `shots/owner-settings-sharing-pair.png` | drift | T-1038 |
| `owner-settings-sharing` | Viewport layering | scrim over Overview | dedicated page | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | Section navigation | 240px section column | absent on full page | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | Close button | top right | absent | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | Footer | persistent change status | absent | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | Cancel | footer action | absent | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | Save | footer action | per-action updates | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | Connection grouping | individual network panel | church and network groups | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | Connect action | absent | black action at section header | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | Relationship | dated attestation | no attestation shown | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | Sharing unit | phase and launch date | no equivalent switch on this card | `shots/owner-settings-sharing-pair.png` | not built yet | deferred |
| `owner-settings-sharing` | Core group size | individual privacy switch | no equivalent individual scope | `shots/owner-settings-sharing-pair.png` | not built yet | deferred |
| `owner-settings-sharing` | People | locked private row | aggregate sharing toggle with detail | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | Meetings | absent | toggle row | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | Tasks | absent | toggle row | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | Ministry teams | absent | toggle row | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | Wiki | absent | toggle row | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | Activity | absent | toggle row | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `owner-settings-sharing` | Field status | switch alone | green Shared chip beside switch | `shots/owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | canvas · h | `1739.17` | `3252.14` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1037 |
| `dark-owner-settings-sharing` | logo · gap | `12px` | `0px` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | tabs · x | `344.75` | `321.5` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1038 |
| `dark-owner-settings-sharing` | tabs · w | `490.3` | `586.8` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1038 |
| `dark-owner-settings-sharing` | tabs · gap | `2px` | `0px` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1038 |
| `dark-owner-settings-sharing` | overview · x | `352.75` | `329.5` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1038 |
| `dark-owner-settings-sharing` | overview · background color | `rgb(238, 240, 244)` | `rgba(0, 0, 0, 0)` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1038 |
| `dark-owner-settings-sharing` | overview · box shadow | `rgba(0, 0, 0, 0.45) 0px 1px 2px 0px, rgba(0, 0, 0, 0.4) 0px 2px 5px -2px` | `none` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1038 |
| `dark-owner-settings-sharing` | overview · line height | `21.75px` | `18px` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1038 |
| `dark-owner-settings-sharing` | overview · color | `rgb(17, 19, 24)` | `rgb(205, 210, 218)` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1038 |
| `dark-owner-settings-sharing` | people · x | `445.11` | `421.86` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1038 |
| `dark-owner-settings-sharing` | people · line height | `21.75px` | `18px` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1038 |
| `dark-owner-settings-sharing` | meetings · x | `520.08` | `496.83` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1038 |
| `dark-owner-settings-sharing` | meetings · line height | `21.75px` | `18px` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1038 |
| `dark-owner-settings-sharing` | tasks · x | `611.45` | `684.7` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1038 |
| `dark-owner-settings-sharing` | tasks · line height | `21.75px` | `18px` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1038 |
| `dark-owner-settings-sharing` | ministries · x | `677.11` | `750.36` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1038 |
| `dark-owner-settings-sharing` | ministries · line height | `21.75px` | `18px` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1038 |
| `dark-owner-settings-sharing` | wiki · x | `771.78` | `845.03` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1038 |
| `dark-owner-settings-sharing` | wiki · line height | `21.75px` | `18px` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1038 |
| `dark-owner-settings-sharing` | utilities · x | `968.69` | `1018.69` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1038 |
| `dark-owner-settings-sharing` | utilities · w | `227.52` | `177.52` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1038 |
| `dark-owner-settings-sharing` | sections · y | `325` | `344.5` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1038 |
| `dark-owner-settings-sharing` | sections · h | `222` | `170` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1038 |
| `dark-owner-settings-sharing` | content · x | `432.5` | `312.5` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | content · y | `90` | `108` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | content · w | `800` | `880` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | content · h | `720` | `3048.14` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | content · gap | `0px` | `24px` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | title · x | `464.5` | `312.5` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | title · y | `116` | `108` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | title · w | `736` | `880` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | title · h | `37.69` | `42` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | title · font size | `26px` | `40px` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | title · line height | `37.7px` | `42px` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | title · letter spacing | `-0.52px` | `-0.8px` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | subtitle · x | `464.5` | `312.5` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | subtitle · y | `161.69` | `158` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | subtitle · w | `736` | `760` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | subtitle · h | `20.3` | `21.75` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | subtitle · font size | `14px` | `15px` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | subtitle · line height | `20.3px` | `21.75px` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | card · x | `464.5` | `312.5` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | card · y | `205.98` | `229.75` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | card · w | `736` | `880` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | card · h | `441.7` | `2926.39` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | card · padding | `20px 22px` | `26px 28px` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | connection · x | `487.5` | `341.5` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | connection · y | `226.98` | `365.44` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | connection · w | `690` | `822` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | connection · h | `44` | `38.86` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | icon · x | `487.5` | `341.5` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | icon · y | `226.98` | `366.86` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | icon · w | `44` | `36` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | icon · h | `44` | `36` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | glyph · x | `499.5` | `351.5` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | glyph · y | `238.98` | `376.86` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | glyph · w | `20` | `16` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | glyph · h | `20` | `16` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | glyph · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | glyph · font size | `20px` | `14px` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | glyph · line height | `20px` | `20.3px` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | name · x | `543.5` | `389.5` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | name · y | `229.41` | `365.44` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | name · w | `562.47` | `702.47` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | name · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | detail · x | `543.5` | `389.5` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | detail · y | `249.7` | `385.73` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | detail · w | `562.47` | `702.47` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | detail · h | `18.84` | `18.56` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | detail · line height | `18.85px` | `18.5714px` | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | Top tab sequence | Meetings then Tasks | Messages inserted after Meetings | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1038 |
| `dark-owner-settings-sharing` | Utility search | magnifier before bell | no magnifier for this viewer | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1038 |
| `dark-owner-settings-sharing` | Left group order | Intelligence before Launch | Launch before Intelligence | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1038 |
| `dark-owner-settings-sharing` | Sidebar icons | Hugeicons font | SVG paths in icon wrapper | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1038 |
| `dark-owner-settings-sharing` | Profile disclosure | prototype glyph | SVG chevron | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1038 |
| `dark-owner-settings-sharing` | Viewport layering | scrim over Overview | dedicated page | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | Section navigation | 240px section column | absent on full page | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | Close button | top right | absent | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | Footer | persistent change status | absent | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | Cancel | footer action | absent | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | Save | footer action | per-action updates | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | Connection grouping | individual network panel | church and network groups | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | Connect action | absent | black action at section header | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | Relationship | dated attestation | no attestation shown | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | Sharing unit | phase and launch date | no equivalent switch on this card | `shots/dark-owner-settings-sharing-pair.png` | not built yet | deferred |
| `dark-owner-settings-sharing` | Core group size | individual privacy switch | no equivalent individual scope | `shots/dark-owner-settings-sharing-pair.png` | not built yet | deferred |
| `dark-owner-settings-sharing` | People | locked private row | aggregate sharing toggle with detail | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | Meetings | absent | toggle row | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | Tasks | absent | toggle row | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | Ministry teams | absent | toggle row | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | Wiki | absent | toggle row | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | Activity | absent | toggle row | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `dark-owner-settings-sharing` | Field status | switch alone | green Shared chip beside switch | `shots/dark-owner-settings-sharing-pair.png` | drift | T-1042 |
| `open-feedback` | canvas · h | `1739.17` | `2751.02` | `shots/open-feedback-pair.png` | drift | T-1037 |
| `open-feedback` | logo · gap | `12px` | `0px` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | tabs · x | `344.75` | `321.5` | `shots/open-feedback-pair.png` | drift | T-1038 |
| `open-feedback` | tabs · w | `490.3` | `586.8` | `shots/open-feedback-pair.png` | drift | T-1038 |
| `open-feedback` | tabs · gap | `2px` | `0px` | `shots/open-feedback-pair.png` | drift | T-1038 |
| `open-feedback` | overview · x | `352.75` | `329.5` | `shots/open-feedback-pair.png` | drift | T-1038 |
| `open-feedback` | overview · line height | `21.75px` | `18px` | `shots/open-feedback-pair.png` | drift | T-1038 |
| `open-feedback` | people · x | `445.11` | `421.86` | `shots/open-feedback-pair.png` | drift | T-1038 |
| `open-feedback` | people · line height | `21.75px` | `18px` | `shots/open-feedback-pair.png` | drift | T-1038 |
| `open-feedback` | meetings · x | `520.08` | `496.83` | `shots/open-feedback-pair.png` | drift | T-1038 |
| `open-feedback` | meetings · line height | `21.75px` | `18px` | `shots/open-feedback-pair.png` | drift | T-1038 |
| `open-feedback` | tasks · x | `611.45` | `684.7` | `shots/open-feedback-pair.png` | drift | T-1038 |
| `open-feedback` | tasks · line height | `21.75px` | `18px` | `shots/open-feedback-pair.png` | drift | T-1038 |
| `open-feedback` | ministries · x | `677.11` | `750.36` | `shots/open-feedback-pair.png` | drift | T-1038 |
| `open-feedback` | ministries · line height | `21.75px` | `18px` | `shots/open-feedback-pair.png` | drift | T-1038 |
| `open-feedback` | wiki · x | `771.78` | `845.03` | `shots/open-feedback-pair.png` | drift | T-1038 |
| `open-feedback` | wiki · line height | `21.75px` | `18px` | `shots/open-feedback-pair.png` | drift | T-1038 |
| `open-feedback` | utilities · x | `968.69` | `1018.69` | `shots/open-feedback-pair.png` | drift | T-1038 |
| `open-feedback` | utilities · w | `227.52` | `177.52` | `shots/open-feedback-pair.png` | drift | T-1038 |
| `open-feedback` | sections · y | `325` | `344.5` | `shots/open-feedback-pair.png` | drift | T-1038 |
| `open-feedback` | sections · h | `222` | `170` | `shots/open-feedback-pair.png` | drift | T-1038 |
| `open-feedback` | panel · y | `173.89` | `181.16` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | panel · h | `552.2` | `537.67` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | panel · background color | `rgb(250, 251, 252)` | `rgb(255, 255, 255)` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | panel · box shadow | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px, rgba(255, 255, 255, 0.85) 0px 0px 0px 1px inset` | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | title · x | `432.5` | `430.5` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | title · y | `199.89` | `207.16` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | title · h | `37.69` | `26.39` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | title · font family | `DM Serif Display` | `DM Serif Text` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | title · font size | `26px` | `22px` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | title · line height | `37.7px` | `26.4px` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | title · letter spacing | `-0.52px` | `-0.44px` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | help · x | `432.5` | `430.5` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | help · y | `245.58` | `237.55` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | help · color | `rgb(77, 83, 97)` | `rgb(102, 108, 120)` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | category · x | `432.5` | `430.5` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | category · y | `302.17` | `294.15` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | category · w | `560` | `564` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | category · h | `67.84` | `67.56` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | category · color | `rgb(24, 29, 25)` | `rgb(77, 83, 97)` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | issue · x | `432.5` | `430.5` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | issue · y | `302.17` | `294.15` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | issue · w | `134` | `135` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | issue · h | `67.84` | `67.56` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | issue · line height | `18.85px` | `18.5714px` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | idea · x | `574.5` | `573.5` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | idea · y | `302.17` | `294.15` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | idea · w | `134` | `135` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | idea · h | `67.84` | `67.56` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | idea · background color | `rgb(255, 255, 255)` | `rgb(237, 240, 244)` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | idea · box shadow | `rgb(24, 29, 25) 0px 0px 0px 1.5px inset, rgba(24, 29, 25, 0.06) 0px 1px 2px 0px, rgba(24, 29, 25, 0.1) 0px 4px 12px -4px` | `none` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | idea · line height | `18.85px` | `18.5714px` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | idea · color | `rgb(24, 29, 25)` | `rgb(52, 56, 67)` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | question · y | `302.17` | `294.15` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | question · w | `134` | `135` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | question · h | `67.84` | `67.56` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | question · line height | `18.85px` | `18.5714px` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | other · x | `858.5` | `859.5` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | other · y | `302.17` | `294.15` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | other · w | `134` | `135` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | other · h | `67.84` | `67.56` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | other · line height | `18.85px` | `18.5714px` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | label · x | `432.5` | `430.5` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | label · y | `386.02` | `377.71` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | label · w | `560` | `564` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | label · h | `18.84` | `18.56` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | label · line height | `18.85px` | `18.5714px` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | textarea · x | `432.5` | `430.5` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | textarea · y | `410.86` | `402.27` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | textarea · w | `560` | `564` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | textarea · gap | `10px` | `0px` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | textarea · box shadow | `rgb(28, 91, 181) 0px 0px 0px 1.5px, rgba(106, 174, 255, 0.25) 0px 0px 0px 5px` | `rgb(24, 29, 25) 0px 0px 0px 1px, color(srgb 0.109804 0.356863 0.709804 / 0.28) 0px 0px 0px 4px` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | hint · x | `432.5` | `430.5` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | hint · y | `546.86` | `538.27` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | hint · h | `17.39` | `16` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | hint · line height | `17.4px` | `16px` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | counter · x | `941.78` | `941.55` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | counter · y | `546.86` | `538.27` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | counter · w | `50.72` | `52.95` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | counter · h | `17.39` | `16` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | counter · line height | `17.4px` | `16px` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | disclosure · x | `448.5` | `446.5` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | disclosure · y | `584.25` | `574.27` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | disclosure · w | `528` | `532` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | disclosure · h | `42.84` | `42.56` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | disclosure · line height | `18.85px` | `18.5714px` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | footer · y | `653.09` | `624.84` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | footer · h | `73` | `94` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | footer · padding | `14px 20px 14px 32px` | `24px 28px 26px` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | footer · background color | `rgb(250, 251, 252)` | `rgba(0, 0, 0, 0)` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | footer · border top | `1px solid rgba(22, 30, 46, 0.075)` | `none` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | hint bottom · x | `434.5` | `430.5` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | hint bottom · y | `680.67` | `661.55` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | hint bottom · w | `381.16` | `377.16` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | hint bottom · h | `18.84` | `18.56` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | hint bottom · line height | `18.85px` | `18.5714px` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | cancel · x | `825.66` | `817.66` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | cancel · y | `668.09` | `648.84` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | send · x | `904.66` | `896.66` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | send · y | `668.09` | `648.84` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | plane · x | `922.66` | `914.66` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | plane · y | `681.09` | `661.84` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | plane · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | plane · font size | `18px` | `15px` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | plane · line height | `18px` | `21.75px` | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | Top tab sequence | Meetings then Tasks | Messages inserted after Meetings | `shots/open-feedback-pair.png` | drift | T-1038 |
| `open-feedback` | Utility search | magnifier before bell | no magnifier for this viewer | `shots/open-feedback-pair.png` | drift | T-1038 |
| `open-feedback` | Left group order | Intelligence before Launch | Launch before Intelligence | `shots/open-feedback-pair.png` | drift | T-1038 |
| `open-feedback` | Sidebar icons | Hugeicons font | SVG paths in icon wrapper | `shots/open-feedback-pair.png` | drift | T-1038 |
| `open-feedback` | Profile disclosure | prototype glyph | SVG chevron | `shots/open-feedback-pair.png` | drift | T-1038 |
| `open-feedback` | Backdrop | populated Overview | first week page | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | Choice state | Idea outlined | initial options neutral | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | Counter | 5000 ungrouped | 5,000 grouped | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | Context | Good morning title | Overview | `shots/open-feedback-pair.png` | drift | T-1042 |
| `open-feedback` | Field outline | blue focus | darker field outline | `shots/open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | canvas · h | `1739.17` | `2751.02` | `shots/dark-open-feedback-pair.png` | drift | T-1037 |
| `dark-open-feedback` | logo · gap | `12px` | `0px` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | tabs · x | `344.75` | `321.5` | `shots/dark-open-feedback-pair.png` | drift | T-1038 |
| `dark-open-feedback` | tabs · w | `490.3` | `586.8` | `shots/dark-open-feedback-pair.png` | drift | T-1038 |
| `dark-open-feedback` | tabs · gap | `2px` | `0px` | `shots/dark-open-feedback-pair.png` | drift | T-1038 |
| `dark-open-feedback` | overview · x | `352.75` | `329.5` | `shots/dark-open-feedback-pair.png` | drift | T-1038 |
| `dark-open-feedback` | overview · line height | `21.75px` | `18px` | `shots/dark-open-feedback-pair.png` | drift | T-1038 |
| `dark-open-feedback` | people · x | `445.11` | `421.86` | `shots/dark-open-feedback-pair.png` | drift | T-1038 |
| `dark-open-feedback` | people · line height | `21.75px` | `18px` | `shots/dark-open-feedback-pair.png` | drift | T-1038 |
| `dark-open-feedback` | meetings · x | `520.08` | `496.83` | `shots/dark-open-feedback-pair.png` | drift | T-1038 |
| `dark-open-feedback` | meetings · line height | `21.75px` | `18px` | `shots/dark-open-feedback-pair.png` | drift | T-1038 |
| `dark-open-feedback` | tasks · x | `611.45` | `684.7` | `shots/dark-open-feedback-pair.png` | drift | T-1038 |
| `dark-open-feedback` | tasks · line height | `21.75px` | `18px` | `shots/dark-open-feedback-pair.png` | drift | T-1038 |
| `dark-open-feedback` | ministries · x | `677.11` | `750.36` | `shots/dark-open-feedback-pair.png` | drift | T-1038 |
| `dark-open-feedback` | ministries · line height | `21.75px` | `18px` | `shots/dark-open-feedback-pair.png` | drift | T-1038 |
| `dark-open-feedback` | wiki · x | `771.78` | `845.03` | `shots/dark-open-feedback-pair.png` | drift | T-1038 |
| `dark-open-feedback` | wiki · line height | `21.75px` | `18px` | `shots/dark-open-feedback-pair.png` | drift | T-1038 |
| `dark-open-feedback` | utilities · x | `968.69` | `1018.69` | `shots/dark-open-feedback-pair.png` | drift | T-1038 |
| `dark-open-feedback` | utilities · w | `227.52` | `177.52` | `shots/dark-open-feedback-pair.png` | drift | T-1038 |
| `dark-open-feedback` | sections · y | `325` | `344.5` | `shots/dark-open-feedback-pair.png` | drift | T-1038 |
| `dark-open-feedback` | sections · h | `222` | `170` | `shots/dark-open-feedback-pair.png` | drift | T-1038 |
| `dark-open-feedback` | panel · y | `173.89` | `181.16` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | panel · h | `552.2` | `537.67` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | panel · background color | `rgb(22, 26, 31)` | `rgb(28, 32, 38)` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | panel · box shadow | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px, rgba(255, 255, 255, 0.05) 0px 0px 0px 1px inset` | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | title · x | `432.5` | `430.5` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | title · y | `199.89` | `207.16` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | title · h | `37.69` | `26.39` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | title · font family | `DM Serif Display` | `DM Serif Text` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | title · font size | `26px` | `22px` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | title · line height | `37.7px` | `26.4px` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | title · letter spacing | `-0.52px` | `-0.44px` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | help · x | `432.5` | `430.5` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | help · y | `245.58` | `237.55` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | help · color | `rgb(177, 183, 194)` | `rgb(138, 145, 158)` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | category · x | `432.5` | `430.5` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | category · y | `302.17` | `294.15` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | category · w | `560` | `564` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | category · h | `67.84` | `67.56` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | category · color | `rgb(236, 238, 242)` | `rgb(177, 183, 194)` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | issue · x | `432.5` | `430.5` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | issue · y | `302.17` | `294.15` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | issue · w | `134` | `135` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | issue · h | `67.84` | `67.56` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | issue · line height | `18.85px` | `18.5714px` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | idea · x | `574.5` | `573.5` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | idea · y | `302.17` | `294.15` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | idea · w | `134` | `135` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | idea · h | `67.84` | `67.56` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | idea · background color | `rgb(28, 32, 38)` | `rgb(33, 38, 45)` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | idea · box shadow | `rgb(238, 240, 244) 0px 0px 0px 1.5px inset, rgba(0, 0, 0, 0.4) 0px 1px 2px 0px, rgba(0, 0, 0, 0.45) 0px 4px 12px -4px` | `none` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | idea · line height | `18.85px` | `18.5714px` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | idea · color | `rgb(238, 240, 244)` | `rgb(205, 210, 218)` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | question · y | `302.17` | `294.15` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | question · w | `134` | `135` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | question · h | `67.84` | `67.56` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | question · line height | `18.85px` | `18.5714px` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | other · x | `858.5` | `859.5` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | other · y | `302.17` | `294.15` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | other · w | `134` | `135` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | other · h | `67.84` | `67.56` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | other · line height | `18.85px` | `18.5714px` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | label · x | `432.5` | `430.5` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | label · y | `386.02` | `377.71` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | label · w | `560` | `564` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | label · h | `18.84` | `18.56` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | label · line height | `18.85px` | `18.5714px` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | textarea · x | `432.5` | `430.5` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | textarea · y | `410.86` | `402.27` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | textarea · w | `560` | `564` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | textarea · gap | `10px` | `0px` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | textarea · box shadow | `rgb(169, 207, 255) 0px 0px 0px 1.5px, rgba(106, 174, 255, 0.25) 0px 0px 0px 5px` | `rgb(238, 240, 244) 0px 0px 0px 1px, color(srgb 0.662745 0.811765 1 / 0.28) 0px 0px 0px 4px` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | hint · x | `432.5` | `430.5` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | hint · y | `546.86` | `538.27` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | hint · h | `17.39` | `16` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | hint · line height | `17.4px` | `16px` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | counter · x | `941.78` | `941.55` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | counter · y | `546.86` | `538.27` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | counter · w | `50.72` | `52.95` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | counter · h | `17.39` | `16` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | counter · line height | `17.4px` | `16px` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | disclosure · x | `448.5` | `446.5` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | disclosure · y | `584.25` | `574.27` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | disclosure · w | `528` | `532` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | disclosure · h | `42.84` | `42.56` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | disclosure · line height | `18.85px` | `18.5714px` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | footer · y | `653.09` | `624.84` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | footer · h | `73` | `94` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | footer · padding | `14px 20px 14px 32px` | `24px 28px 26px` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | footer · background color | `rgb(22, 26, 31)` | `rgba(0, 0, 0, 0)` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | footer · border top | `1px solid rgba(255, 255, 255, 0.07)` | `none` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | footer · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | hint bottom · x | `434.5` | `430.5` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | hint bottom · y | `680.67` | `661.55` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | hint bottom · w | `381.16` | `377.16` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | hint bottom · h | `18.84` | `18.56` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | hint bottom · line height | `18.85px` | `18.5714px` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | cancel · x | `825.66` | `817.66` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | cancel · y | `668.09` | `648.84` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | send · x | `904.66` | `896.66` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | send · y | `668.09` | `648.84` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | plane · x | `922.66` | `914.66` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | plane · y | `681.09` | `661.84` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | plane · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | plane · font size | `18px` | `15px` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | plane · line height | `18px` | `21.75px` | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | Top tab sequence | Meetings then Tasks | Messages inserted after Meetings | `shots/dark-open-feedback-pair.png` | drift | T-1038 |
| `dark-open-feedback` | Utility search | magnifier before bell | no magnifier for this viewer | `shots/dark-open-feedback-pair.png` | drift | T-1038 |
| `dark-open-feedback` | Left group order | Intelligence before Launch | Launch before Intelligence | `shots/dark-open-feedback-pair.png` | drift | T-1038 |
| `dark-open-feedback` | Sidebar icons | Hugeicons font | SVG paths in icon wrapper | `shots/dark-open-feedback-pair.png` | drift | T-1038 |
| `dark-open-feedback` | Profile disclosure | prototype glyph | SVG chevron | `shots/dark-open-feedback-pair.png` | drift | T-1038 |
| `dark-open-feedback` | Backdrop | populated Overview | first week page | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | Choice state | Idea outlined | initial options neutral | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | Counter | 5000 ungrouped | 5,000 grouped | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | Context | Good morning title | Overview | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `dark-open-feedback` | Field outline | blue focus | darker field outline | `shots/dark-open-feedback-pair.png` | drift | T-1042 |
| `empty-people` | tabs · x | `344.75` | `294.78` | `shots/empty-people-pair.png` | drift | T-1038 |
| `empty-people` | tabs · w | `490.3` | `586.8` | `shots/empty-people-pair.png` | drift | T-1038 |
| `empty-people` | tabs · gap | `2px` | `0px` | `shots/empty-people-pair.png` | drift | T-1038 |
| `empty-people` | title · w | `332.88` | `971.91` | `shots/empty-people-pair.png` | drift | T-1042 |
| `empty-people` | title · font weight | `500` | `400` | `shots/empty-people-pair.png` | drift | T-1042 |
| `empty-people` | subtitle · w | `332.88` | `760` | `shots/empty-people-pair.png` | drift | T-1042 |
| `empty-people` | panel · h | `458.67` | `376.48` | `shots/empty-people-pair.png` | drift | T-1042 |
| `empty-people` | empty · h | `404.67` | `322.48` | `shots/empty-people-pair.png` | drift | T-1042 |
| `empty-people` | empty · padding | `64px 24px` | `40px 24px` | `shots/empty-people-pair.png` | drift | T-1042 |
| `empty-people` | artwork · x | `720.5` | `716.5` | `shots/empty-people-pair.png` | drift | T-1042 |
| `empty-people` | artwork · y | `309.34` | `285.34` | `shots/empty-people-pair.png` | drift | T-1042 |
| `empty-people` | artwork · w | `64` | `72` | `shots/empty-people-pair.png` | drift | T-1042 |
| `empty-people` | artwork · h | `64` | `72` | `shots/empty-people-pair.png` | drift | T-1042 |
| `empty-people` | icon · x | `738.5` | `737.5` | `shots/empty-people-pair.png` | drift | T-1042 |
| `empty-people` | icon · y | `327.34` | `306.34` | `shots/empty-people-pair.png` | drift | T-1042 |
| `empty-people` | icon · w | `28` | `30` | `shots/empty-people-pair.png` | drift | T-1042 |
| `empty-people` | icon · h | `28` | `30` | `shots/empty-people-pair.png` | drift | T-1042 |
| `empty-people` | icon · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/empty-people-pair.png` | drift | T-1042 |
| `empty-people` | icon · font size | `28px` | `14px` | `shots/empty-people-pair.png` | drift | T-1042 |
| `empty-people` | icon · line height | `28px` | `20.3px` | `shots/empty-people-pair.png` | drift | T-1042 |
| `empty-people` | heading · x | `689.98` | `701.36` | `shots/empty-people-pair.png` | drift | T-1042 |
| `empty-people` | heading · y | `389.34` | `373.34` | `shots/empty-people-pair.png` | drift | T-1042 |
| `empty-people` | heading · w | `125.02` | `102.28` | `shots/empty-people-pair.png` | drift | T-1042 |
| `empty-people` | heading · h | `26.39` | `21.59` | `shots/empty-people-pair.png` | drift | T-1042 |
| `empty-people` | heading · font size | `22px` | `18px` | `shots/empty-people-pair.png` | drift | T-1042 |
| `empty-people` | heading · line height | `26.4px` | `21.6px` | `shots/empty-people-pair.png` | drift | T-1042 |
| `empty-people` | heading · letter spacing | `-0.44px` | `-0.36px` | `shots/empty-people-pair.png` | drift | T-1042 |
| `empty-people` | copy · x | `542.5` | `592.5` | `shots/empty-people-pair.png` | drift | T-1042 |
| `empty-people` | copy · y | `425.73` | `404.94` | `shots/empty-people-pair.png` | drift | T-1042 |
| `empty-people` | copy · w | `420` | `320` | `shots/empty-people-pair.png` | drift | T-1042 |
| `empty-people` | primary · y | `508.62` | `483.83` | `shots/empty-people-pair.png` | drift | T-1042 |
| `empty-people` | secondary · y | `508.62` | `483.83` | `shots/empty-people-pair.png` | drift | T-1042 |
| `empty-people` | Hint | CSV reuse tip below actions | no tip | `shots/empty-people-pair.png` | drift | T-1042 |
| `empty-people` | Artwork shape | 64px square | 72px tile | `shots/empty-people-pair.png` | drift | T-1042 |
| `empty-people` | Body wrapping | wide two-line measure | narrower centered copy | `shots/empty-people-pair.png` | drift | T-1042 |
| `empty-people` | Utility cluster | search directly beside bell | search detached from right cluster | `shots/empty-people-pair.png` | drift | T-1038 |
| `dark-empty-people` | tabs · x | `344.75` | `294.78` | `shots/dark-empty-people-pair.png` | drift | T-1038 |
| `dark-empty-people` | tabs · w | `490.3` | `586.8` | `shots/dark-empty-people-pair.png` | drift | T-1038 |
| `dark-empty-people` | tabs · gap | `2px` | `0px` | `shots/dark-empty-people-pair.png` | drift | T-1038 |
| `dark-empty-people` | title · w | `332.88` | `971.91` | `shots/dark-empty-people-pair.png` | drift | T-1042 |
| `dark-empty-people` | title · font weight | `500` | `400` | `shots/dark-empty-people-pair.png` | drift | T-1042 |
| `dark-empty-people` | title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-empty-people-pair.png` | drift | T-1042 |
| `dark-empty-people` | subtitle · w | `332.88` | `760` | `shots/dark-empty-people-pair.png` | drift | T-1042 |
| `dark-empty-people` | panel · h | `458.67` | `376.48` | `shots/dark-empty-people-pair.png` | drift | T-1042 |
| `dark-empty-people` | empty · h | `404.67` | `322.48` | `shots/dark-empty-people-pair.png` | drift | T-1042 |
| `dark-empty-people` | empty · padding | `64px 24px` | `40px 24px` | `shots/dark-empty-people-pair.png` | drift | T-1042 |
| `dark-empty-people` | artwork · x | `720.5` | `716.5` | `shots/dark-empty-people-pair.png` | drift | T-1042 |
| `dark-empty-people` | artwork · y | `309.34` | `285.34` | `shots/dark-empty-people-pair.png` | drift | T-1042 |
| `dark-empty-people` | artwork · w | `64` | `72` | `shots/dark-empty-people-pair.png` | drift | T-1042 |
| `dark-empty-people` | artwork · h | `64` | `72` | `shots/dark-empty-people-pair.png` | drift | T-1042 |
| `dark-empty-people` | icon · x | `738.5` | `737.5` | `shots/dark-empty-people-pair.png` | drift | T-1042 |
| `dark-empty-people` | icon · y | `327.34` | `306.34` | `shots/dark-empty-people-pair.png` | drift | T-1042 |
| `dark-empty-people` | icon · w | `28` | `30` | `shots/dark-empty-people-pair.png` | drift | T-1042 |
| `dark-empty-people` | icon · h | `28` | `30` | `shots/dark-empty-people-pair.png` | drift | T-1042 |
| `dark-empty-people` | icon · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/dark-empty-people-pair.png` | drift | T-1042 |
| `dark-empty-people` | icon · font size | `28px` | `14px` | `shots/dark-empty-people-pair.png` | drift | T-1042 |
| `dark-empty-people` | icon · line height | `28px` | `20.3px` | `shots/dark-empty-people-pair.png` | drift | T-1042 |
| `dark-empty-people` | heading · x | `689.98` | `701.36` | `shots/dark-empty-people-pair.png` | drift | T-1042 |
| `dark-empty-people` | heading · y | `389.34` | `373.34` | `shots/dark-empty-people-pair.png` | drift | T-1042 |
| `dark-empty-people` | heading · w | `125.02` | `102.28` | `shots/dark-empty-people-pair.png` | drift | T-1042 |
| `dark-empty-people` | heading · h | `26.39` | `21.59` | `shots/dark-empty-people-pair.png` | drift | T-1042 |
| `dark-empty-people` | heading · font size | `22px` | `18px` | `shots/dark-empty-people-pair.png` | drift | T-1042 |
| `dark-empty-people` | heading · line height | `26.4px` | `21.6px` | `shots/dark-empty-people-pair.png` | drift | T-1042 |
| `dark-empty-people` | heading · letter spacing | `-0.44px` | `-0.36px` | `shots/dark-empty-people-pair.png` | drift | T-1042 |
| `dark-empty-people` | heading · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-empty-people-pair.png` | drift | T-1042 |
| `dark-empty-people` | copy · x | `542.5` | `592.5` | `shots/dark-empty-people-pair.png` | drift | T-1042 |
| `dark-empty-people` | copy · y | `425.73` | `404.94` | `shots/dark-empty-people-pair.png` | drift | T-1042 |
| `dark-empty-people` | copy · w | `420` | `320` | `shots/dark-empty-people-pair.png` | drift | T-1042 |
| `dark-empty-people` | primary · y | `508.62` | `483.83` | `shots/dark-empty-people-pair.png` | drift | T-1042 |
| `dark-empty-people` | secondary · y | `508.62` | `483.83` | `shots/dark-empty-people-pair.png` | drift | T-1042 |
| `dark-empty-people` | Hint | CSV reuse tip below actions | no tip | `shots/dark-empty-people-pair.png` | drift | T-1042 |
| `dark-empty-people` | Artwork shape | 64px square | 72px tile | `shots/dark-empty-people-pair.png` | drift | T-1042 |
| `dark-empty-people` | Body wrapping | wide two-line measure | narrower centered copy | `shots/dark-empty-people-pair.png` | drift | T-1042 |
| `dark-empty-people` | Utility cluster | search directly beside bell | search detached from right cluster | `shots/dark-empty-people-pair.png` | drift | T-1038 |
| `empty-overview` | canvas · h | `1040.69` | `1674.77` | `shots/empty-overview-pair.png` | drift | T-1037 |
| `empty-overview` | logo · gap | `12px` | `0px` | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | tabs · x | `344.75` | `319.78` | `shots/empty-overview-pair.png` | drift | T-1038 |
| `empty-overview` | tabs · w | `490.3` | `586.8` | `shots/empty-overview-pair.png` | drift | T-1038 |
| `empty-overview` | tabs · gap | `2px` | `0px` | `shots/empty-overview-pair.png` | drift | T-1038 |
| `empty-overview` | overview · x | `352.75` | `327.78` | `shots/empty-overview-pair.png` | drift | T-1038 |
| `empty-overview` | overview · line height | `21.75px` | `18px` | `shots/empty-overview-pair.png` | drift | T-1038 |
| `empty-overview` | people · x | `445.11` | `420.14` | `shots/empty-overview-pair.png` | drift | T-1038 |
| `empty-overview` | people · line height | `21.75px` | `18px` | `shots/empty-overview-pair.png` | drift | T-1038 |
| `empty-overview` | meetings · x | `520.08` | `495.11` | `shots/empty-overview-pair.png` | drift | T-1038 |
| `empty-overview` | meetings · line height | `21.75px` | `18px` | `shots/empty-overview-pair.png` | drift | T-1038 |
| `empty-overview` | tasks · x | `611.45` | `682.98` | `shots/empty-overview-pair.png` | drift | T-1038 |
| `empty-overview` | tasks · line height | `21.75px` | `18px` | `shots/empty-overview-pair.png` | drift | T-1038 |
| `empty-overview` | ministries · x | `677.11` | `748.64` | `shots/empty-overview-pair.png` | drift | T-1038 |
| `empty-overview` | ministries · line height | `21.75px` | `18px` | `shots/empty-overview-pair.png` | drift | T-1038 |
| `empty-overview` | wiki · x | `771.78` | `843.31` | `shots/empty-overview-pair.png` | drift | T-1038 |
| `empty-overview` | wiki · line height | `21.75px` | `18px` | `shots/empty-overview-pair.png` | drift | T-1038 |
| `empty-overview` | utilities · x | `968.69` | `1015.23` | `shots/empty-overview-pair.png` | drift | T-1038 |
| `empty-overview` | utilities · w | `227.52` | `177.52` | `shots/empty-overview-pair.png` | drift | T-1038 |
| `empty-overview` | sections · y | `325` | `344.5` | `shots/empty-overview-pair.png` | drift | T-1038 |
| `empty-overview` | sections · h | `222` | `170` | `shots/empty-overview-pair.png` | drift | T-1038 |
| `empty-overview` | title · y | `108.22` | `108` | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | title · w | `584.97` | `1293` | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | title · font weight | `500` | `400` | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | subtitle · y | `170.81` | `170.59` | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | subtitle · w | `584.97` | `760` | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | steps · y | `218.56` | `238.34` | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | steps · w | `680.91` | `1293` | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | steps · h | `598.42` | `277.78` | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | steps · padding | `28px 30px` | `26px 28px` | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | steps · background color | `rgb(26, 241, 151)` | `rgb(250, 251, 252)` | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | steps · border top | `none` | `1px solid rgba(255, 255, 255, 0.85)` | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | steps · border bottom | `none` | `1px solid rgba(255, 255, 255, 0.85)` | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | steps · box shadow | `rgba(3, 119, 72, 0.45) 0px 18px 36px -24px` | `rgba(255, 255, 255, 0.9) 0px 1px 0px 0px inset, rgba(24, 29, 25, 0.04) 0px 1px 2px 0px, rgba(24, 29, 25, 0.1) 0px 6px 18px -10px` | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | steps · opacity | `0.984515` | `1` | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | heading · x | `136` | `135` | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | heading · y | `296.56` | `265.34` | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | heading · w | `520` | `1235` | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | heading · h | `75.5` | `26.39` | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | heading · font family | `DM Serif Display` | `DM Serif Text` | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | heading · font size | `32px` | `22px` | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | heading · line height | `37.76px` | `26.4px` | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | heading · letter spacing | `-0.64px` | `-0.44px` | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | subtitle 2 · x | `136` | `135` | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | subtitle 2 · y | `384.06` | `295.73` | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | subtitle 2 · w | `420` | `1235` | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | subtitle 2 · h | `43.5` | `20.3` | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | subtitle 2 · font size | `15px` | `14px` | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | subtitle 2 · line height | `21.75px` | `20.3px` | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | subtitle 2 · color | `rgba(24, 29, 25, 0.86)` | `rgb(102, 108, 120)` | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | checklist · x | `136` | `135` | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | checklist · y | `451.56` | `336.03` | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | checklist · w | `620.91` | `1235` | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | checklist · h | `337.42` | `153.09` | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | checklist · padding | `6px 20px` | `0px` | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | checklist · background color | `rgba(255, 255, 255, 0.72)` | `rgba(0, 0, 0, 0)` | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | checklist · border top | `1px solid rgba(255, 255, 255, 0.85)` | `none` | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | checklist · border bottom | `1px solid rgba(255, 255, 255, 0.85)` | `none` | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | Top tab sequence | Meetings then Tasks | Messages inserted after Meetings | `shots/empty-overview-pair.png` | drift | T-1038 |
| `empty-overview` | Utility search | magnifier before bell | no magnifier for this viewer | `shots/empty-overview-pair.png` | drift | T-1038 |
| `empty-overview` | Left group order | Intelligence before Launch | Launch before Intelligence | `shots/empty-overview-pair.png` | drift | T-1038 |
| `empty-overview` | Sidebar icons | Hugeicons font | SVG paths in icon wrapper | `shots/empty-overview-pair.png` | drift | T-1038 |
| `empty-overview` | Profile disclosure | prototype glyph | SVG chevron | `shots/empty-overview-pair.png` | drift | T-1038 |
| `empty-overview` | Greeting | personalized by name | generic title despite frame viewer Daniel or Owen in account button | `shots/empty-overview-pair.png` | wiring-only | T-1042 |
| `empty-overview` | First week | green gradient | neutral list | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | Week badge | green badge | absent | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | Checklist progress | count beside week | no aggregate counter | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | Completed rows | checked church and phase | only remaining tasks shown | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | Layout | two columns | full-width stacked cards | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | Counts | core group right of steps | metric strip lower down | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | Intelligence | right hand card | outside initial viewport | `shots/empty-overview-pair.png` | drift | T-1042 |
| `empty-overview` | Launch | date in header | pre-launch subheading | `shots/empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | canvas · h | `1040.69` | `1674.77` | `shots/dark-empty-overview-pair.png` | drift | T-1037 |
| `dark-empty-overview` | logo · gap | `12px` | `0px` | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | tabs · x | `344.75` | `319.78` | `shots/dark-empty-overview-pair.png` | drift | T-1038 |
| `dark-empty-overview` | tabs · w | `490.3` | `586.8` | `shots/dark-empty-overview-pair.png` | drift | T-1038 |
| `dark-empty-overview` | tabs · gap | `2px` | `0px` | `shots/dark-empty-overview-pair.png` | drift | T-1038 |
| `dark-empty-overview` | overview · x | `352.75` | `327.78` | `shots/dark-empty-overview-pair.png` | drift | T-1038 |
| `dark-empty-overview` | overview · line height | `21.75px` | `18px` | `shots/dark-empty-overview-pair.png` | drift | T-1038 |
| `dark-empty-overview` | people · x | `445.11` | `420.14` | `shots/dark-empty-overview-pair.png` | drift | T-1038 |
| `dark-empty-overview` | people · line height | `21.75px` | `18px` | `shots/dark-empty-overview-pair.png` | drift | T-1038 |
| `dark-empty-overview` | meetings · x | `520.08` | `495.11` | `shots/dark-empty-overview-pair.png` | drift | T-1038 |
| `dark-empty-overview` | meetings · line height | `21.75px` | `18px` | `shots/dark-empty-overview-pair.png` | drift | T-1038 |
| `dark-empty-overview` | tasks · x | `611.45` | `682.98` | `shots/dark-empty-overview-pair.png` | drift | T-1038 |
| `dark-empty-overview` | tasks · line height | `21.75px` | `18px` | `shots/dark-empty-overview-pair.png` | drift | T-1038 |
| `dark-empty-overview` | ministries · x | `677.11` | `748.64` | `shots/dark-empty-overview-pair.png` | drift | T-1038 |
| `dark-empty-overview` | ministries · line height | `21.75px` | `18px` | `shots/dark-empty-overview-pair.png` | drift | T-1038 |
| `dark-empty-overview` | wiki · x | `771.78` | `843.31` | `shots/dark-empty-overview-pair.png` | drift | T-1038 |
| `dark-empty-overview` | wiki · line height | `21.75px` | `18px` | `shots/dark-empty-overview-pair.png` | drift | T-1038 |
| `dark-empty-overview` | utilities · x | `968.69` | `1015.23` | `shots/dark-empty-overview-pair.png` | drift | T-1038 |
| `dark-empty-overview` | utilities · w | `227.52` | `177.52` | `shots/dark-empty-overview-pair.png` | drift | T-1038 |
| `dark-empty-overview` | sections · y | `325` | `344.5` | `shots/dark-empty-overview-pair.png` | drift | T-1038 |
| `dark-empty-overview` | sections · h | `222` | `170` | `shots/dark-empty-overview-pair.png` | drift | T-1038 |
| `dark-empty-overview` | title · y | `108.25` | `108` | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | title · w | `584.97` | `1293` | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | title · font weight | `500` | `400` | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | subtitle · y | `170.84` | `170.59` | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | subtitle · w | `584.97` | `760` | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | steps · y | `218.59` | `238.34` | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | steps · w | `680.91` | `1293` | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | steps · h | `598.42` | `277.78` | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | steps · padding | `28px 30px` | `26px 28px` | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | steps · background color | `rgb(26, 241, 151)` | `rgb(22, 26, 31)` | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | steps · border top | `none` | `1px solid rgba(255, 255, 255, 0.05)` | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | steps · border bottom | `none` | `1px solid rgba(255, 255, 255, 0.05)` | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | steps · box shadow | `rgba(0, 0, 0, 0.6) 0px 18px 36px -24px` | `rgba(255, 255, 255, 0.04) 0px 1px 0px 0px inset, rgba(0, 0, 0, 0.35) 0px 1px 2px 0px, rgba(0, 0, 0, 0.6) 0px 8px 20px -12px` | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | steps · opacity | `0.982218` | `1` | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | heading · x | `136` | `135` | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | heading · y | `296.59` | `265.34` | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | heading · w | `520` | `1235` | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | heading · h | `75.5` | `26.39` | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | heading · font family | `DM Serif Display` | `DM Serif Text` | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | heading · font size | `32px` | `22px` | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | heading · line height | `37.76px` | `26.4px` | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | heading · letter spacing | `-0.64px` | `-0.44px` | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | heading · color | `rgb(24, 29, 25)` | `rgb(238, 240, 244)` | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | subtitle 2 · x | `136` | `135` | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | subtitle 2 · y | `384.09` | `295.73` | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | subtitle 2 · w | `420` | `1235` | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | subtitle 2 · h | `43.5` | `20.3` | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | subtitle 2 · font size | `15px` | `14px` | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | subtitle 2 · line height | `21.75px` | `20.3px` | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | subtitle 2 · color | `rgba(24, 29, 25, 0.86)` | `rgb(138, 145, 158)` | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | checklist · x | `136` | `135` | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | checklist · y | `451.59` | `336.03` | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | checklist · w | `620.91` | `1235` | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | checklist · h | `337.42` | `153.09` | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | checklist · padding | `6px 20px` | `0px` | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | checklist · background color | `rgba(255, 255, 255, 0.72)` | `rgba(0, 0, 0, 0)` | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | checklist · border top | `1px solid rgba(255, 255, 255, 0.85)` | `none` | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | checklist · border bottom | `1px solid rgba(255, 255, 255, 0.85)` | `none` | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | checklist · color | `rgb(24, 29, 25)` | `rgb(236, 238, 242)` | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | Top tab sequence | Meetings then Tasks | Messages inserted after Meetings | `shots/dark-empty-overview-pair.png` | drift | T-1038 |
| `dark-empty-overview` | Utility search | magnifier before bell | no magnifier for this viewer | `shots/dark-empty-overview-pair.png` | drift | T-1038 |
| `dark-empty-overview` | Left group order | Intelligence before Launch | Launch before Intelligence | `shots/dark-empty-overview-pair.png` | drift | T-1038 |
| `dark-empty-overview` | Sidebar icons | Hugeicons font | SVG paths in icon wrapper | `shots/dark-empty-overview-pair.png` | drift | T-1038 |
| `dark-empty-overview` | Profile disclosure | prototype glyph | SVG chevron | `shots/dark-empty-overview-pair.png` | drift | T-1038 |
| `dark-empty-overview` | Greeting | personalized by name | generic title despite frame viewer Daniel or Owen in account button | `shots/dark-empty-overview-pair.png` | wiring-only | T-1042 |
| `dark-empty-overview` | First week | green gradient | neutral list | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | Week badge | green badge | absent | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | Checklist progress | count beside week | no aggregate counter | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | Completed rows | checked church and phase | only remaining tasks shown | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | Layout | two columns | full-width stacked cards | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | Counts | core group right of steps | metric strip lower down | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | Intelligence | right hand card | outside initial viewport | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `dark-empty-overview` | Launch | date in header | pre-launch subheading | `shots/dark-empty-overview-pair.png` | drift | T-1042 |
| `fixture-people` | logo · gap | `12px` | `0px` | `shots/fixture-people-pair.png` | drift | T-1042 |
| `fixture-people` | tabs · x | `344.75` | `321.5` | `shots/fixture-people-pair.png` | drift | T-1038 |
| `fixture-people` | tabs · w | `490.3` | `586.8` | `shots/fixture-people-pair.png` | drift | T-1038 |
| `fixture-people` | tabs · gap | `2px` | `0px` | `shots/fixture-people-pair.png` | drift | T-1038 |
| `fixture-people` | overview · x | `352.75` | `329.5` | `shots/fixture-people-pair.png` | drift | T-1038 |
| `fixture-people` | overview · background color | `rgba(0, 0, 0, 0)` | `rgb(24, 29, 25)` | `shots/fixture-people-pair.png` | drift | T-1038 |
| `fixture-people` | overview · box shadow | `none` | `rgba(24, 29, 25, 0.14) 0px 1px 2px 0px, rgba(24, 29, 25, 0.16) 0px 2px 5px -2px` | `shots/fixture-people-pair.png` | drift | T-1038 |
| `fixture-people` | overview · line height | `21.75px` | `18px` | `shots/fixture-people-pair.png` | drift | T-1038 |
| `fixture-people` | overview · color | `rgb(52, 56, 67)` | `rgb(255, 255, 255)` | `shots/fixture-people-pair.png` | drift | T-1038 |
| `fixture-people` | people · x | `445.11` | `421.86` | `shots/fixture-people-pair.png` | drift | T-1038 |
| `fixture-people` | people · background color | `rgb(24, 29, 25)` | `rgba(0, 0, 0, 0)` | `shots/fixture-people-pair.png` | drift | T-1038 |
| `fixture-people` | people · box shadow | `rgba(24, 29, 25, 0.14) 0px 1px 2px 0px, rgba(24, 29, 25, 0.16) 0px 2px 5px -2px` | `none` | `shots/fixture-people-pair.png` | drift | T-1038 |
| `fixture-people` | people · line height | `21.75px` | `18px` | `shots/fixture-people-pair.png` | drift | T-1038 |
| `fixture-people` | people · color | `rgb(255, 255, 255)` | `rgb(52, 56, 67)` | `shots/fixture-people-pair.png` | drift | T-1038 |
| `fixture-people` | meetings · x | `520.08` | `496.83` | `shots/fixture-people-pair.png` | drift | T-1038 |
| `fixture-people` | meetings · line height | `21.75px` | `18px` | `shots/fixture-people-pair.png` | drift | T-1038 |
| `fixture-people` | tasks · x | `611.45` | `684.7` | `shots/fixture-people-pair.png` | drift | T-1038 |
| `fixture-people` | tasks · line height | `21.75px` | `18px` | `shots/fixture-people-pair.png` | drift | T-1038 |
| `fixture-people` | ministries · x | `677.11` | `750.36` | `shots/fixture-people-pair.png` | drift | T-1038 |
| `fixture-people` | ministries · line height | `21.75px` | `18px` | `shots/fixture-people-pair.png` | drift | T-1038 |
| `fixture-people` | wiki · x | `771.78` | `845.03` | `shots/fixture-people-pair.png` | drift | T-1038 |
| `fixture-people` | wiki · line height | `21.75px` | `18px` | `shots/fixture-people-pair.png` | drift | T-1038 |
| `fixture-people` | utilities · x | `968.69` | `1018.69` | `shots/fixture-people-pair.png` | drift | T-1038 |
| `fixture-people` | utilities · w | `227.52` | `177.52` | `shots/fixture-people-pair.png` | drift | T-1038 |
| `fixture-people` | sections · y | `325` | `344.5` | `shots/fixture-people-pair.png` | drift | T-1038 |
| `fixture-people` | sections · h | `222` | `170` | `shots/fixture-people-pair.png` | drift | T-1038 |
| `fixture-people` | title · w | `332.88` | `1293` | `shots/fixture-people-pair.png` | drift | T-1042 |
| `fixture-people` | title · font weight | `500` | `400` | `shots/fixture-people-pair.png` | drift | T-1042 |
| `fixture-people` | card · y | `218.34` | `188.59` | `shots/fixture-people-pair.png` | drift | T-1042 |
| `fixture-people` | card · h | `438.38` | `404.98` | `shots/fixture-people-pair.png` | drift | T-1042 |
| `fixture-people` | empty · y | `245.34` | `215.59` | `shots/fixture-people-pair.png` | drift | T-1042 |
| `fixture-people` | empty · h | `384.38` | `350.98` | `shots/fixture-people-pair.png` | drift | T-1042 |
| `fixture-people` | tile · y | `309.34` | `279.59` | `shots/fixture-people-pair.png` | drift | T-1042 |
| `fixture-people` | icon · x | `738.5` | `738.7` | `shots/fixture-people-pair.png` | drift | T-1042 |
| `fixture-people` | icon · y | `327.34` | `297.79` | `shots/fixture-people-pair.png` | drift | T-1042 |
| `fixture-people` | icon · w | `28` | `27.6` | `shots/fixture-people-pair.png` | drift | T-1042 |
| `fixture-people` | icon · h | `28` | `27.6` | `shots/fixture-people-pair.png` | drift | T-1042 |
| `fixture-people` | icon · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/fixture-people-pair.png` | drift | T-1042 |
| `fixture-people` | icon · font size | `28px` | `14px` | `shots/fixture-people-pair.png` | drift | T-1042 |
| `fixture-people` | icon · line height | `28px` | `20.3px` | `shots/fixture-people-pair.png` | drift | T-1042 |
| `fixture-people` | heading · y | `389.34` | `359.59` | `shots/fixture-people-pair.png` | drift | T-1042 |
| `fixture-people` | message · y | `425.73` | `395.98` | `shots/fixture-people-pair.png` | drift | T-1042 |
| `fixture-people` | retry · x | `614.12` | `702.64` | `shots/fixture-people-pair.png` | drift | T-1042 |
| `fixture-people` | retry · y | `488.33` | `458.58` | `shots/fixture-people-pair.png` | drift | T-1042 |
| `fixture-people` | retry · w | `125.72` | `99.72` | `shots/fixture-people-pair.png` | drift | T-1042 |
| `fixture-people` | Top tab sequence | Meetings then Tasks | Messages inserted after Meetings | `shots/fixture-people-pair.png` | drift | T-1038 |
| `fixture-people` | Utility search | magnifier before bell | no magnifier for this viewer | `shots/fixture-people-pair.png` | drift | T-1038 |
| `fixture-people` | Left group order | Intelligence before Launch | Launch before Intelligence | `shots/fixture-people-pair.png` | drift | T-1038 |
| `fixture-people` | Sidebar icons | Hugeicons font | SVG paths in icon wrapper | `shots/fixture-people-pair.png` | drift | T-1038 |
| `fixture-people` | Profile disclosure | prototype glyph | SVG chevron | `shots/fixture-people-pair.png` | drift | T-1038 |
| `fixture-people` | Page subtitle | retained | absent in boundary | `shots/fixture-people-pair.png` | drift | T-1042 |
| `fixture-people` | Retry glyph | refresh | text only | `shots/fixture-people-pair.png` | drift | T-1042 |
| `fixture-people` | Report shortcut | secondary button | absent despite shell Send feedback opener (`FeedbackDialog`) | `shots/fixture-people-pair.png` | wiring-only | T-1042 |
| `fixture-people` | Header actions | Import CSV visible | omitted on error | `shots/fixture-people-pair.png` | drift | T-1042 |
| `fixture-people` | Add person | visible | omitted | `shots/fixture-people-pair.png` | drift | T-1042 |
| `fixture-people` | Reference | error code line | no code shown even with `BoundaryProps`.error.digest | `shots/fixture-people-pair.png` | wiring-only | T-1042 |
| `dark-fixture-people` | logo · gap | `12px` | `0px` | `shots/dark-fixture-people-pair.png` | drift | T-1042 |
| `dark-fixture-people` | tabs · x | `344.75` | `321.5` | `shots/dark-fixture-people-pair.png` | drift | T-1038 |
| `dark-fixture-people` | tabs · w | `490.3` | `586.8` | `shots/dark-fixture-people-pair.png` | drift | T-1038 |
| `dark-fixture-people` | tabs · gap | `2px` | `0px` | `shots/dark-fixture-people-pair.png` | drift | T-1038 |
| `dark-fixture-people` | overview · x | `352.75` | `329.5` | `shots/dark-fixture-people-pair.png` | drift | T-1038 |
| `dark-fixture-people` | overview · background color | `rgba(0, 0, 0, 0)` | `rgb(238, 240, 244)` | `shots/dark-fixture-people-pair.png` | drift | T-1038 |
| `dark-fixture-people` | overview · box shadow | `none` | `rgba(0, 0, 0, 0.45) 0px 1px 2px 0px, rgba(0, 0, 0, 0.4) 0px 2px 5px -2px` | `shots/dark-fixture-people-pair.png` | drift | T-1038 |
| `dark-fixture-people` | overview · line height | `21.75px` | `18px` | `shots/dark-fixture-people-pair.png` | drift | T-1038 |
| `dark-fixture-people` | overview · color | `rgb(205, 210, 218)` | `rgb(17, 19, 24)` | `shots/dark-fixture-people-pair.png` | drift | T-1038 |
| `dark-fixture-people` | people · x | `445.11` | `421.86` | `shots/dark-fixture-people-pair.png` | drift | T-1038 |
| `dark-fixture-people` | people · background color | `rgb(238, 240, 244)` | `rgba(0, 0, 0, 0)` | `shots/dark-fixture-people-pair.png` | drift | T-1038 |
| `dark-fixture-people` | people · box shadow | `rgba(0, 0, 0, 0.45) 0px 1px 2px 0px, rgba(0, 0, 0, 0.4) 0px 2px 5px -2px` | `none` | `shots/dark-fixture-people-pair.png` | drift | T-1038 |
| `dark-fixture-people` | people · line height | `21.75px` | `18px` | `shots/dark-fixture-people-pair.png` | drift | T-1038 |
| `dark-fixture-people` | people · color | `rgb(17, 19, 24)` | `rgb(205, 210, 218)` | `shots/dark-fixture-people-pair.png` | drift | T-1038 |
| `dark-fixture-people` | meetings · x | `520.08` | `496.83` | `shots/dark-fixture-people-pair.png` | drift | T-1038 |
| `dark-fixture-people` | meetings · line height | `21.75px` | `18px` | `shots/dark-fixture-people-pair.png` | drift | T-1038 |
| `dark-fixture-people` | tasks · x | `611.45` | `684.7` | `shots/dark-fixture-people-pair.png` | drift | T-1038 |
| `dark-fixture-people` | tasks · line height | `21.75px` | `18px` | `shots/dark-fixture-people-pair.png` | drift | T-1038 |
| `dark-fixture-people` | ministries · x | `677.11` | `750.36` | `shots/dark-fixture-people-pair.png` | drift | T-1038 |
| `dark-fixture-people` | ministries · line height | `21.75px` | `18px` | `shots/dark-fixture-people-pair.png` | drift | T-1038 |
| `dark-fixture-people` | wiki · x | `771.78` | `845.03` | `shots/dark-fixture-people-pair.png` | drift | T-1038 |
| `dark-fixture-people` | wiki · line height | `21.75px` | `18px` | `shots/dark-fixture-people-pair.png` | drift | T-1038 |
| `dark-fixture-people` | utilities · x | `968.69` | `1018.69` | `shots/dark-fixture-people-pair.png` | drift | T-1038 |
| `dark-fixture-people` | utilities · w | `227.52` | `177.52` | `shots/dark-fixture-people-pair.png` | drift | T-1038 |
| `dark-fixture-people` | sections · y | `325` | `344.5` | `shots/dark-fixture-people-pair.png` | drift | T-1038 |
| `dark-fixture-people` | sections · h | `222` | `170` | `shots/dark-fixture-people-pair.png` | drift | T-1038 |
| `dark-fixture-people` | title · w | `332.88` | `1293` | `shots/dark-fixture-people-pair.png` | drift | T-1042 |
| `dark-fixture-people` | title · font weight | `500` | `400` | `shots/dark-fixture-people-pair.png` | drift | T-1042 |
| `dark-fixture-people` | title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-fixture-people-pair.png` | drift | T-1042 |
| `dark-fixture-people` | card · y | `218.34` | `188.59` | `shots/dark-fixture-people-pair.png` | drift | T-1042 |
| `dark-fixture-people` | card · h | `438.38` | `404.98` | `shots/dark-fixture-people-pair.png` | drift | T-1042 |
| `dark-fixture-people` | empty · y | `245.34` | `215.59` | `shots/dark-fixture-people-pair.png` | drift | T-1042 |
| `dark-fixture-people` | empty · h | `384.38` | `350.98` | `shots/dark-fixture-people-pair.png` | drift | T-1042 |
| `dark-fixture-people` | tile · y | `309.34` | `279.59` | `shots/dark-fixture-people-pair.png` | drift | T-1042 |
| `dark-fixture-people` | icon · x | `738.5` | `738.7` | `shots/dark-fixture-people-pair.png` | drift | T-1042 |
| `dark-fixture-people` | icon · y | `327.34` | `297.79` | `shots/dark-fixture-people-pair.png` | drift | T-1042 |
| `dark-fixture-people` | icon · w | `28` | `27.6` | `shots/dark-fixture-people-pair.png` | drift | T-1042 |
| `dark-fixture-people` | icon · h | `28` | `27.6` | `shots/dark-fixture-people-pair.png` | drift | T-1042 |
| `dark-fixture-people` | icon · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/dark-fixture-people-pair.png` | drift | T-1042 |
| `dark-fixture-people` | icon · font size | `28px` | `14px` | `shots/dark-fixture-people-pair.png` | drift | T-1042 |
| `dark-fixture-people` | icon · line height | `28px` | `20.3px` | `shots/dark-fixture-people-pair.png` | drift | T-1042 |
| `dark-fixture-people` | heading · y | `389.34` | `359.59` | `shots/dark-fixture-people-pair.png` | drift | T-1042 |
| `dark-fixture-people` | heading · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-fixture-people-pair.png` | drift | T-1042 |
| `dark-fixture-people` | message · y | `425.73` | `395.98` | `shots/dark-fixture-people-pair.png` | drift | T-1042 |
| `dark-fixture-people` | retry · x | `614.12` | `702.64` | `shots/dark-fixture-people-pair.png` | drift | T-1042 |
| `dark-fixture-people` | retry · y | `488.33` | `458.58` | `shots/dark-fixture-people-pair.png` | drift | T-1042 |
| `dark-fixture-people` | retry · w | `125.72` | `99.72` | `shots/dark-fixture-people-pair.png` | drift | T-1042 |
| `dark-fixture-people` | Top tab sequence | Meetings then Tasks | Messages inserted after Meetings | `shots/dark-fixture-people-pair.png` | drift | T-1038 |
| `dark-fixture-people` | Utility search | magnifier before bell | no magnifier for this viewer | `shots/dark-fixture-people-pair.png` | drift | T-1038 |
| `dark-fixture-people` | Left group order | Intelligence before Launch | Launch before Intelligence | `shots/dark-fixture-people-pair.png` | drift | T-1038 |
| `dark-fixture-people` | Sidebar icons | Hugeicons font | SVG paths in icon wrapper | `shots/dark-fixture-people-pair.png` | drift | T-1038 |
| `dark-fixture-people` | Profile disclosure | prototype glyph | SVG chevron | `shots/dark-fixture-people-pair.png` | drift | T-1038 |
| `dark-fixture-people` | Page subtitle | retained | absent in boundary | `shots/dark-fixture-people-pair.png` | drift | T-1042 |
| `dark-fixture-people` | Retry glyph | refresh | text only | `shots/dark-fixture-people-pair.png` | drift | T-1042 |
| `dark-fixture-people` | Report shortcut | secondary button | absent despite shell Send feedback opener (`FeedbackDialog`) | `shots/dark-fixture-people-pair.png` | wiring-only | T-1042 |
| `dark-fixture-people` | Header actions | Import CSV visible | omitted on error | `shots/dark-fixture-people-pair.png` | drift | T-1042 |
| `dark-fixture-people` | Add person | visible | omitted | `shots/dark-fixture-people-pair.png` | drift | T-1042 |
| `dark-fixture-people` | Reference | error code line | no code shown even with `BoundaryProps`.error.digest | `shots/dark-fixture-people-pair.png` | wiring-only | T-1042 |
| `response-pending` | hero · w | `306` | `440` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | hero · h | `229.33` | `165.89` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | hero · padding | `66px 22px 26px` | `56px 24px 28px` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | mark · x | `22.0` | `24.0` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | mark · y | `66.0` | `56` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | mark · w | `34` | `32` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | mark · h | `34` | `32` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | title · x | `22.0` | `24.0` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | title · y | `123.3` | `108` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | title · w | `262` | `392` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | title · h | `55.19` | `29.89` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | title · font size | `24px` | `26px` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | title · line height | `27.6px` | `29.9px` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | title · letter spacing | `-0.48px` | `-0.52px` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | body · y | `229.33` | `165.89` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | body · w | `306` | `440` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | body · h | `349.97` | `344.45` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | body · padding | `18px` | `24px` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | body · gap | `0px` | `20px` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | when · x | `18.0` | `24.0` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | when · y | `247.33` | `189.89` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | when · w | `270` | `392` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | when · h | `40.3` | `44.3` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | when · padding | `10px 0px` | `12px 0px` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | calendar · x | `18.0` | `24.0` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | calendar · y | `258.47` | `203.89` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | calendar · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | calendar · font size | `18px` | `14px` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | calendar · line height | `18px` | `20.3px` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | calendar · color | `rgb(77, 83, 97)` | `rgb(102, 108, 120)` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | where · x | `18.0` | `24.0` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | where · y | `287.62` | `234.19` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | where · w | `270` | `392` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | where · h | `41.3` | `63.86` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | where · padding | `10px 0px` | `12px 0px` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | location · x | `18.0` | `24.0` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | location · y | `299.77` | `249.19` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | location · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | location · font size | `18px` | `14px` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | location · line height | `18px` | `20.3px` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | location · color | `rgb(77, 83, 97)` | `rgb(102, 108, 120)` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | map · x | `261.88` | `54.0` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | map · y | `299.34` | `267.48` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | map · w | `26.12` | `362` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | map · h | `18.84` | `18.56` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | map · line height | `18.85px` | `18.5714px` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | question · x | `18.0` | `24.0` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | question · y | `386.22` | `318.05` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | question · w | `270` | `392` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | yes · x | `18.0` | `24.0` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | yes · y | `418.52` | `350.34` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | yes · w | `270` | `392` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | no · x | `157.0` | `24.0` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | no · y | `470.52` | `406.34` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | no · w | `131` | `392` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | footer · x | `18.0` | `24.0` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | footer · y | `526.52` | `470.34` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | footer · w | `270` | `392` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | footer · h | `34.78` | `16` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | footer · line height | `17.4px` | `16px` | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | Meeting identity | church name below title | title alone | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | Schedule | date and time at opposite ends | single line | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | Location | name left and Map right | stacked details | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | Childcare | Provided row | no field in `rsvpTokenView`.meeting | `shots/response-pending-pair.png` | not built yet | deferred |
| `response-pending` | Tentative reply | Maybe | `rsvpAnswer` only confirmed or declined | `shots/response-pending-pair.png` | not built yet | deferred |
| `response-pending` | Negative action | half row | full width | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | Map caption | Map | address itself is the link | `shots/response-pending-pair.png` | drift | T-1042 |
| `response-pending` | Expiry | explicit date | privacy guidance only, no expiry in token view | `shots/response-pending-pair.png` | not built yet | deferred |
| `dark-response-pending` | hero · w | `306` | `440` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | hero · h | `229.33` | `165.89` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | hero · padding | `66px 22px 26px` | `56px 24px 28px` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | mark · x | `22.0` | `24.0` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | mark · y | `66.0` | `56` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | mark · w | `34` | `32` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | mark · h | `34` | `32` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | title · x | `22.0` | `24.0` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | title · y | `123.3` | `108` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | title · w | `262` | `392` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | title · h | `55.19` | `29.89` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | title · font size | `24px` | `26px` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | title · line height | `27.6px` | `29.9px` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | title · letter spacing | `-0.48px` | `-0.52px` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | body · y | `229.33` | `165.89` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | body · w | `306` | `440` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | body · h | `349.97` | `344.45` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | body · padding | `18px` | `24px` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | body · gap | `0px` | `20px` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | when · x | `18.0` | `24.0` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | when · y | `247.33` | `189.89` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | when · w | `270` | `392` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | when · h | `40.3` | `44.3` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | when · padding | `10px 0px` | `12px 0px` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | calendar · x | `18.0` | `24.0` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | calendar · y | `258.47` | `203.89` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | calendar · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | calendar · font size | `18px` | `14px` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | calendar · line height | `18px` | `20.3px` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | calendar · color | `rgb(177, 183, 194)` | `rgb(138, 145, 158)` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | where · x | `18.0` | `24.0` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | where · y | `287.62` | `234.19` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | where · w | `270` | `392` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | where · h | `41.3` | `63.86` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | where · padding | `10px 0px` | `12px 0px` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | location · x | `18.0` | `24.0` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | location · y | `299.77` | `249.19` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | location · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | location · font size | `18px` | `14px` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | location · line height | `18px` | `20.3px` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | location · color | `rgb(177, 183, 194)` | `rgb(138, 145, 158)` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | map · x | `261.88` | `54.0` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | map · y | `299.34` | `267.48` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | map · w | `26.12` | `362` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | map · h | `18.84` | `18.56` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | map · line height | `18.85px` | `18.5714px` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | question · x | `18.0` | `24.0` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | question · y | `386.22` | `318.05` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | question · w | `270` | `392` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | question · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | yes · x | `18.0` | `24.0` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | yes · y | `418.52` | `350.34` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | yes · w | `270` | `392` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | no · x | `157.0` | `24.0` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | no · y | `470.52` | `406.34` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | no · w | `131` | `392` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | footer · x | `18.0` | `24.0` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | footer · y | `526.52` | `470.34` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | footer · w | `270` | `392` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | footer · h | `34.78` | `16` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | footer · line height | `17.4px` | `16px` | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | Meeting identity | church name below title | title alone | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | Schedule | date and time at opposite ends | single line | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | Location | name left and Map right | stacked details | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | Childcare | Provided row | no field in `rsvpTokenView`.meeting | `shots/dark-response-pending-pair.png` | not built yet | deferred |
| `dark-response-pending` | Tentative reply | Maybe | `rsvpAnswer` only confirmed or declined | `shots/dark-response-pending-pair.png` | not built yet | deferred |
| `dark-response-pending` | Negative action | half row | full width | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | Map caption | Map | address itself is the link | `shots/dark-response-pending-pair.png` | drift | T-1042 |
| `dark-response-pending` | Expiry | explicit date | privacy guidance only, no expiry in token view | `shots/dark-response-pending-pair.png` | not built yet | deferred |
| `rsvp-preview` | hero · w | `306` | `440` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | hero · h | `229.33` | `149.89` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | hero · padding | `66px 22px 26px` | `40px 24px 28px` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | mark · x | `22.0` | `24.0` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | mark · y | `66.0` | `40.0` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | mark · w | `34` | `32` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | mark · h | `34` | `32` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | title · x | `22.0` | `24.0` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | title · y | `123.3` | `92.0` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | title · w | `262` | `392` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | title · h | `55.19` | `29.89` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | title · font size | `24px` | `26px` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | title · line height | `27.6px` | `29.9px` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | title · letter spacing | `-0.48px` | `-0.52px` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | body · y | `229.33` | `149.89` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | body · w | `306` | `440` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | body · h | `349.97` | `289.89` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | body · padding | `18px` | `24px` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | body · gap | `0px` | `20px` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | when · x | `18.0` | `24.0` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | when · y | `247.33` | `173.89` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | when · w | `270` | `392` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | when · h | `40.3` | `44.3` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | when · padding | `10px 0px` | `12px 0px` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | calendar · x | `18.0` | `24.0` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | calendar · y | `258.47` | `187.89` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | calendar · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | calendar · font size | `18px` | `14px` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | calendar · line height | `18px` | `20.3px` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | calendar · color | `rgb(77, 83, 97)` | `rgb(102, 108, 120)` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | where · x | `18.0` | `24.0` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | where · y | `287.62` | `218.19` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | where · w | `270` | `392` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | where · h | `41.3` | `45.3` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | where · padding | `10px 0px` | `12px 0px` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | location · x | `18.0` | `24.0` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | location · y | `299.77` | `233.19` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | location · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | location · font size | `18px` | `14px` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | location · line height | `18px` | `20.3px` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | location · color | `rgb(77, 83, 97)` | `rgb(102, 108, 120)` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | question · x | `18.0` | `24.0` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | question · y | `386.22` | `283.48` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | question · w | `270` | `392` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | yes · x | `18.0` | `24.0` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | yes · y | `418.52` | `315.78` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | yes · w | `270` | `392` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | no · x | `157.0` | `24.0` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | no · y | `470.52` | `371.78` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | no · w | `131` | `392` | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | Meeting identity | church name below title | title alone | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | Schedule | date and time at opposite ends | single line | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | Location | name left and Map right | stacked details | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | Childcare | Provided row | no field in `rsvpTokenView`.meeting | `shots/rsvp-preview-pair.png` | not built yet | deferred |
| `rsvp-preview` | Tentative reply | Maybe | `rsvpAnswer` only confirmed or declined | `shots/rsvp-preview-pair.png` | not built yet | deferred |
| `rsvp-preview` | Negative action | half row | full width | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | Preview banner | absent | amber instruction strip | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `rsvp-preview` | Privacy note | after answers | no personal token in preview | `shots/rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | hero · w | `306` | `440` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | hero · h | `229.33` | `149.89` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | hero · padding | `66px 22px 26px` | `40px 24px 28px` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | mark · x | `22.0` | `24.0` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | mark · y | `66.0` | `40.0` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | mark · w | `34` | `32` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | mark · h | `34` | `32` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | title · x | `22.0` | `24.0` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | title · y | `123.3` | `92.0` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | title · w | `262` | `392` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | title · h | `55.19` | `29.89` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | title · font size | `24px` | `26px` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | title · line height | `27.6px` | `29.9px` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | title · letter spacing | `-0.48px` | `-0.52px` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | body · y | `229.33` | `149.89` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | body · w | `306` | `440` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | body · h | `349.97` | `289.89` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | body · padding | `18px` | `24px` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | body · gap | `0px` | `20px` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | when · x | `18.0` | `24.0` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | when · y | `247.33` | `173.89` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | when · w | `270` | `392` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | when · h | `40.3` | `44.3` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | when · padding | `10px 0px` | `12px 0px` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | calendar · x | `18.0` | `24.0` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | calendar · y | `258.47` | `187.89` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | calendar · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | calendar · font size | `18px` | `14px` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | calendar · line height | `18px` | `20.3px` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | calendar · color | `rgb(177, 183, 194)` | `rgb(138, 145, 158)` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | where · x | `18.0` | `24.0` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | where · y | `287.62` | `218.19` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | where · w | `270` | `392` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | where · h | `41.3` | `45.3` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | where · padding | `10px 0px` | `12px 0px` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | location · x | `18.0` | `24.0` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | location · y | `299.77` | `233.19` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | location · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | location · font size | `18px` | `14px` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | location · line height | `18px` | `20.3px` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | location · color | `rgb(177, 183, 194)` | `rgb(138, 145, 158)` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | question · x | `18.0` | `24.0` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | question · y | `386.22` | `283.48` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | question · w | `270` | `392` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | question · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | yes · x | `18.0` | `24.0` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | yes · y | `418.52` | `315.78` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | yes · w | `270` | `392` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | no · x | `157.0` | `24.0` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | no · y | `470.52` | `371.78` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | no · w | `131` | `392` | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | Meeting identity | church name below title | title alone | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | Schedule | date and time at opposite ends | single line | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | Location | name left and Map right | stacked details | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | Childcare | Provided row | no field in `rsvpTokenView`.meeting | `shots/dark-rsvp-preview-pair.png` | not built yet | deferred |
| `dark-rsvp-preview` | Tentative reply | Maybe | `rsvpAnswer` only confirmed or declined | `shots/dark-rsvp-preview-pair.png` | not built yet | deferred |
| `dark-rsvp-preview` | Negative action | half row | full width | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | Preview banner | absent | amber instruction strip | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `dark-rsvp-preview` | Privacy note | after answers | no personal token in preview | `shots/dark-rsvp-preview-pair.png` | drift | T-1042 |
| `response-confirmed` | screen · w | `306` | `440` | `shots/response-confirmed-pair.png` | drift | T-1042 |
| `response-confirmed` | screen · h | `656` | `524.03` | `shots/response-confirmed-pair.png` | drift | T-1042 |
| `response-confirmed` | screen · padding | `58px 18px 18px` | `0px` | `shots/response-confirmed-pair.png` | drift | T-1042 |
| `response-confirmed` | screen · background color | `rgb(242, 244, 247)` | `rgb(250, 251, 252)` | `shots/response-confirmed-pair.png` | drift | T-1042 |
| `response-confirmed` | screen · border radius | `38px` | `0px` | `shots/response-confirmed-pair.png` | drift | T-1042 |
| `response-confirmed` | screen · box shadow | `none` | `rgba(255, 255, 255, 0.9) 0px 1px 0px 0px inset, rgba(24, 29, 25, 0.04) 0px 1px 2px 0px, rgba(24, 29, 25, 0.1) 0px 6px 18px -10px` | `shots/response-confirmed-pair.png` | drift | T-1042 |
| `response-confirmed` | title · x | `18.0` | `24.0` | `shots/response-confirmed-pair.png` | drift | T-1042 |
| `response-confirmed` | title · y | `172.0` | `108` | `shots/response-confirmed-pair.png` | drift | T-1042 |
| `response-confirmed` | title · w | `270` | `392` | `shots/response-confirmed-pair.png` | drift | T-1042 |
| `response-confirmed` | title · h | `34.8` | `29.89` | `shots/response-confirmed-pair.png` | drift | T-1042 |
| `response-confirmed` | title · font size | `24px` | `26px` | `shots/response-confirmed-pair.png` | drift | T-1042 |
| `response-confirmed` | title · line height | `34.8px` | `29.9px` | `shots/response-confirmed-pair.png` | drift | T-1042 |
| `response-confirmed` | title · letter spacing | `-0.48px` | `-0.52px` | `shots/response-confirmed-pair.png` | drift | T-1042 |
| `response-confirmed` | title · color | `rgb(24, 29, 25)` | `rgb(246, 240, 233)` | `shots/response-confirmed-pair.png` | drift | T-1042 |
| `response-confirmed` | subtitle · x | `18.0` | `24.0` | `shots/response-confirmed-pair.png` | drift | T-1042 |
| `response-confirmed` | subtitle · y | `206.8` | `143.89` | `shots/response-confirmed-pair.png` | drift | T-1042 |
| `response-confirmed` | subtitle · w | `270` | `392` | `shots/response-confirmed-pair.png` | drift | T-1042 |
| `response-confirmed` | subtitle · h | `18.84` | `18.56` | `shots/response-confirmed-pair.png` | drift | T-1042 |
| `response-confirmed` | subtitle · line height | `18.85px` | `18.5714px` | `shots/response-confirmed-pair.png` | drift | T-1042 |
| `response-confirmed` | subtitle · color | `rgb(102, 108, 120)` | `oklab(0.957864 0.00357231 0.010814 / 0.75)` | `shots/response-confirmed-pair.png` | drift | T-1042 |
| `response-confirmed` | check · x | `127.0` | `196.0` | `shots/response-confirmed-pair.png` | drift | T-1042 |
| `response-confirmed` | check · y | `110.0` | `342.61` | `shots/response-confirmed-pair.png` | drift | T-1042 |
| `response-confirmed` | check · w | `52` | `48` | `shots/response-confirmed-pair.png` | drift | T-1042 |
| `response-confirmed` | check · h | `52` | `48` | `shots/response-confirmed-pair.png` | drift | T-1042 |
| `response-confirmed` | check · border radius | `50%` | `3.35544e+07px` | `shots/response-confirmed-pair.png` | drift | T-1042 |
| `response-confirmed` | glyph · x | `140.0` | `208.0` | `shots/response-confirmed-pair.png` | drift | T-1042 |
| `response-confirmed` | glyph · y | `123.0` | `354.61` | `shots/response-confirmed-pair.png` | drift | T-1042 |
| `response-confirmed` | glyph · w | `26` | `24` | `shots/response-confirmed-pair.png` | drift | T-1042 |
| `response-confirmed` | glyph · h | `26` | `24` | `shots/response-confirmed-pair.png` | drift | T-1042 |
| `response-confirmed` | glyph · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/response-confirmed-pair.png` | drift | T-1042 |
| `response-confirmed` | glyph · font size | `26px` | `14px` | `shots/response-confirmed-pair.png` | drift | T-1042 |
| `response-confirmed` | glyph · line height | `26px` | `20.3px` | `shots/response-confirmed-pair.png` | drift | T-1042 |
| `response-confirmed` | Brand | church initials and name | Everyfield mark | `shots/response-confirmed-pair.png` | drift | T-1042 |
| `response-confirmed` | Confirmation hero | light with centered tick | ink header | `shots/response-confirmed-pair.png` | drift | T-1042 |
| `response-confirmed` | Check placement | before heading | after location | `shots/response-confirmed-pair.png` | drift | T-1042 |
| `response-confirmed` | When | combined subtitle | separate schedule row | `shots/response-confirmed-pair.png` | drift | T-1042 |
| `response-confirmed` | Where | not shown | address link | `shots/response-confirmed-pair.png` | drift | T-1042 |
| `response-confirmed` | Adults | stepper | no count in `rsvpTokenView` | `shots/response-confirmed-pair.png` | not built yet | deferred |
| `response-confirmed` | Children | stepper | no count in `rsvpTokenView` | `shots/response-confirmed-pair.png` | not built yet | deferred |
| `response-confirmed` | Change answer | segmented control | recorded response closed to editing | `shots/response-confirmed-pair.png` | not built yet | deferred |
| `response-confirmed` | Calendar | Add to calendar | absent despite meeting.`startsAt`, minutes, `displayTitle` and venue in `rsvpTokenView` | `shots/response-confirmed-pair.png` | wiring-only | T-1042 |
| `dark-response-confirmed` | screen · w | `306` | `440` | `shots/dark-response-confirmed-pair.png` | drift | T-1042 |
| `dark-response-confirmed` | screen · h | `656` | `524.03` | `shots/dark-response-confirmed-pair.png` | drift | T-1042 |
| `dark-response-confirmed` | screen · padding | `58px 18px 18px` | `0px` | `shots/dark-response-confirmed-pair.png` | drift | T-1042 |
| `dark-response-confirmed` | screen · background color | `rgb(15, 17, 21)` | `rgb(22, 26, 31)` | `shots/dark-response-confirmed-pair.png` | drift | T-1042 |
| `dark-response-confirmed` | screen · border radius | `38px` | `0px` | `shots/dark-response-confirmed-pair.png` | drift | T-1042 |
| `dark-response-confirmed` | screen · box shadow | `none` | `rgba(255, 255, 255, 0.04) 0px 1px 0px 0px inset, rgba(0, 0, 0, 0.35) 0px 1px 2px 0px, rgba(0, 0, 0, 0.6) 0px 8px 20px -12px` | `shots/dark-response-confirmed-pair.png` | drift | T-1042 |
| `dark-response-confirmed` | title · x | `18.0` | `24.0` | `shots/dark-response-confirmed-pair.png` | drift | T-1042 |
| `dark-response-confirmed` | title · y | `172.0` | `108` | `shots/dark-response-confirmed-pair.png` | drift | T-1042 |
| `dark-response-confirmed` | title · w | `270` | `392` | `shots/dark-response-confirmed-pair.png` | drift | T-1042 |
| `dark-response-confirmed` | title · h | `34.8` | `29.89` | `shots/dark-response-confirmed-pair.png` | drift | T-1042 |
| `dark-response-confirmed` | title · font size | `24px` | `26px` | `shots/dark-response-confirmed-pair.png` | drift | T-1042 |
| `dark-response-confirmed` | title · line height | `34.8px` | `29.9px` | `shots/dark-response-confirmed-pair.png` | drift | T-1042 |
| `dark-response-confirmed` | title · letter spacing | `-0.48px` | `-0.52px` | `shots/dark-response-confirmed-pair.png` | drift | T-1042 |
| `dark-response-confirmed` | title · color | `rgb(236, 238, 242)` | `rgb(246, 240, 233)` | `shots/dark-response-confirmed-pair.png` | drift | T-1042 |
| `dark-response-confirmed` | subtitle · x | `18.0` | `24.0` | `shots/dark-response-confirmed-pair.png` | drift | T-1042 |
| `dark-response-confirmed` | subtitle · y | `206.8` | `143.89` | `shots/dark-response-confirmed-pair.png` | drift | T-1042 |
| `dark-response-confirmed` | subtitle · w | `270` | `392` | `shots/dark-response-confirmed-pair.png` | drift | T-1042 |
| `dark-response-confirmed` | subtitle · h | `18.84` | `18.56` | `shots/dark-response-confirmed-pair.png` | drift | T-1042 |
| `dark-response-confirmed` | subtitle · line height | `18.85px` | `18.5714px` | `shots/dark-response-confirmed-pair.png` | drift | T-1042 |
| `dark-response-confirmed` | subtitle · color | `rgb(138, 145, 158)` | `oklab(0.957864 0.00357231 0.010814 / 0.75)` | `shots/dark-response-confirmed-pair.png` | drift | T-1042 |
| `dark-response-confirmed` | check · x | `127.0` | `196.0` | `shots/dark-response-confirmed-pair.png` | drift | T-1042 |
| `dark-response-confirmed` | check · y | `110.0` | `342.61` | `shots/dark-response-confirmed-pair.png` | drift | T-1042 |
| `dark-response-confirmed` | check · w | `52` | `48` | `shots/dark-response-confirmed-pair.png` | drift | T-1042 |
| `dark-response-confirmed` | check · h | `52` | `48` | `shots/dark-response-confirmed-pair.png` | drift | T-1042 |
| `dark-response-confirmed` | check · border radius | `50%` | `3.35544e+07px` | `shots/dark-response-confirmed-pair.png` | drift | T-1042 |
| `dark-response-confirmed` | glyph · x | `140.0` | `208.0` | `shots/dark-response-confirmed-pair.png` | drift | T-1042 |
| `dark-response-confirmed` | glyph · y | `123.0` | `354.61` | `shots/dark-response-confirmed-pair.png` | drift | T-1042 |
| `dark-response-confirmed` | glyph · w | `26` | `24` | `shots/dark-response-confirmed-pair.png` | drift | T-1042 |
| `dark-response-confirmed` | glyph · h | `26` | `24` | `shots/dark-response-confirmed-pair.png` | drift | T-1042 |
| `dark-response-confirmed` | glyph · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/dark-response-confirmed-pair.png` | drift | T-1042 |
| `dark-response-confirmed` | glyph · font size | `26px` | `14px` | `shots/dark-response-confirmed-pair.png` | drift | T-1042 |
| `dark-response-confirmed` | glyph · line height | `26px` | `20.3px` | `shots/dark-response-confirmed-pair.png` | drift | T-1042 |
| `dark-response-confirmed` | Brand | church initials and name | Everyfield mark | `shots/dark-response-confirmed-pair.png` | drift | T-1042 |
| `dark-response-confirmed` | Confirmation hero | light with centered tick | ink header | `shots/dark-response-confirmed-pair.png` | drift | T-1042 |
| `dark-response-confirmed` | Check placement | before heading | after location | `shots/dark-response-confirmed-pair.png` | drift | T-1042 |
| `dark-response-confirmed` | When | combined subtitle | separate schedule row | `shots/dark-response-confirmed-pair.png` | drift | T-1042 |
| `dark-response-confirmed` | Where | not shown | address link | `shots/dark-response-confirmed-pair.png` | drift | T-1042 |
| `dark-response-confirmed` | Adults | stepper | no count in `rsvpTokenView` | `shots/dark-response-confirmed-pair.png` | not built yet | deferred |
| `dark-response-confirmed` | Children | stepper | no count in `rsvpTokenView` | `shots/dark-response-confirmed-pair.png` | not built yet | deferred |
| `dark-response-confirmed` | Change answer | segmented control | recorded response closed to editing | `shots/dark-response-confirmed-pair.png` | not built yet | deferred |
| `dark-response-confirmed` | Calendar | Add to calendar | absent despite meeting.`startsAt`, minutes, `displayTitle` and venue in `rsvpTokenView` | `shots/dark-response-confirmed-pair.png` | wiring-only | T-1042 |
| `invite-signed_out` | screen · w | `306` | `400` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | screen · h | `656` | `589.62` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | screen · padding | `58px 18px 18px` | `0px` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | screen · background color | `rgb(242, 244, 247)` | `rgba(0, 0, 0, 0)` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | screen · border radius | `38px` | `0px` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | title · x | `18.0` | `0.0` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | title · y | `94.0` | `115.69` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | title · w | `270` | `400` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | title · h | `27.59` | `37.39` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | title · font size | `24px` | `34px` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | title · line height | `27.6px` | `37.4px` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | title · letter spacing | `-0.48px` | `-0.68px` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | notice · x | `18.0` | `60.0` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | notice · y | `129.59` | `14.0` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | notice · w | `270` | `324` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | notice · h | `18.84` | `37.12` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | notice · line height | `18.85px` | `18.5714px` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | notice · color | `rgb(77, 83, 97)` | `rgb(52, 56, 67)` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | name label · x | `18.0` | `0.0` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | name label · y | `162.44` | `205.38` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | name label · w | `270` | `400` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | name label · h | `18.84` | `18.56` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | name label · line height | `18.85px` | `18.5714px` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | name · x | `18.0` | `0.0` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | name · y | `187.28` | `229.94` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | name · w | `270` | `400` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | name · h | `46` | `44` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | email label · x | `18.0` | `0.0` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | email label · y | `243.28` | `289.94` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | email label · w | `270` | `400` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | email label · h | `18.84` | `18.56` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | email label · line height | `18.85px` | `18.5714px` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | email · x | `18.0` | `0.0` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | email · y | `268.12` | `314.5` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | email · w | `270` | `400` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | email · h | `46` | `44` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | password label · x | `18.0` | `0.0` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | password label · y | `324.12` | `396.5` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | password label · w | `270` | `400` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | password label · h | `18.84` | `18.56` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | password label · line height | `18.85px` | `18.5714px` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | password · x | `18.0` | `0.0` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | password · y | `348.97` | `421.06` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | password · w | `270` | `400` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | password · h | `46` | `44` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | hint · x | `18.0` | `0.0` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | hint · y | `400.97` | `471.06` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | hint · w | `270` | `400` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | hint · h | `17.39` | `16` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | hint · line height | `17.4px` | `16px` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | join · x | `18.0` | `0.0` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | join · y | `434.36` | `503.06` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | join · w | `270` | `400` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | sign in · x | `172.52` | `119.7` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | sign in · y | `490.36` | `571.06` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | sign in · w | `93.88` | `160.59` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | sign in · h | `16` | `18.56` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | sign in · font size | `12px` | `13px` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | sign in · font weight | `400` | `600` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | sign in · line height | `17.4px` | `18.5714px` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | sign in · color | `rgb(102, 108, 120)` | `rgb(24, 29, 25)` | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | Shell | compact single column | desktop split brand panel | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | Inviter | sentence after heading | notice before heading | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | Expiry | absent | timestamp | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | Name icon | none | user | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | Email icon | lock trailing | envelope leading | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | Email hint | absent | additional fixed address explanation | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | Password prefix | none | lock | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | Password reveal | absent | trailing eye | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `invite-signed_out` | Alternate mode | inline link | standalone switch | `shots/invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | screen · w | `306` | `400` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | screen · h | `656` | `589.62` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | screen · padding | `58px 18px 18px` | `0px` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | screen · background color | `rgb(15, 17, 21)` | `rgba(0, 0, 0, 0)` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | screen · border radius | `38px` | `0px` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | title · x | `18.0` | `0.0` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | title · y | `94.0` | `115.69` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | title · w | `270` | `400` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | title · h | `27.59` | `37.39` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | title · font size | `24px` | `34px` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | title · line height | `27.6px` | `37.4px` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | title · letter spacing | `-0.48px` | `-0.68px` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | notice · x | `18.0` | `60.0` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | notice · y | `129.59` | `14.0` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | notice · w | `270` | `324` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | notice · h | `18.84` | `37.12` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | notice · line height | `18.85px` | `18.5714px` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | notice · color | `rgb(177, 183, 194)` | `rgb(205, 210, 218)` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | name label · x | `18.0` | `0.0` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | name label · y | `162.44` | `205.38` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | name label · w | `270` | `400` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | name label · h | `18.84` | `18.56` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | name label · line height | `18.85px` | `18.5714px` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | name · x | `18.0` | `0.0` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | name · y | `187.28` | `229.94` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | name · w | `270` | `400` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | name · h | `46` | `44` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | email label · x | `18.0` | `0.0` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | email label · y | `243.28` | `289.94` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | email label · w | `270` | `400` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | email label · h | `18.84` | `18.56` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | email label · line height | `18.85px` | `18.5714px` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | email · x | `18.0` | `0.0` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | email · y | `268.12` | `314.5` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | email · w | `270` | `400` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | email · h | `46` | `44` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | password label · x | `18.0` | `0.0` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | password label · y | `324.12` | `396.5` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | password label · w | `270` | `400` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | password label · h | `18.84` | `18.56` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | password label · line height | `18.85px` | `18.5714px` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | password · x | `18.0` | `0.0` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | password · y | `348.97` | `421.06` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | password · w | `270` | `400` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | password · h | `46` | `44` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | hint · x | `18.0` | `0.0` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | hint · y | `400.97` | `471.06` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | hint · w | `270` | `400` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | hint · h | `17.39` | `16` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | hint · line height | `17.4px` | `16px` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | join · x | `18.0` | `0.0` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | join · y | `434.36` | `503.06` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | join · w | `270` | `400` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | sign in · x | `172.52` | `119.7` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | sign in · y | `490.36` | `571.06` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | sign in · w | `93.88` | `160.59` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | sign in · h | `16` | `18.56` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | sign in · font size | `12px` | `13px` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | sign in · font weight | `400` | `600` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | sign in · line height | `17.4px` | `18.5714px` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | sign in · color | `rgb(138, 145, 158)` | `rgb(238, 240, 244)` | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | Shell | compact single column | desktop split brand panel | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | Inviter | sentence after heading | notice before heading | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | Expiry | absent | timestamp | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | Name icon | none | user | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | Email icon | lock trailing | envelope leading | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | Email hint | absent | additional fixed address explanation | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | Password prefix | none | lock | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | Password reveal | absent | trailing eye | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `dark-invite-signed_out` | Alternate mode | inline link | standalone switch | `shots/dark-invite-signed_out-pair.png` | drift | T-1042 |
| `church-open` | screen · w | `306` | `440` | `shots/church-open-pair.png` | drift | T-1042 |
| `church-open` | screen · h | `656` | `393.23` | `shots/church-open-pair.png` | drift | T-1042 |
| `church-open` | screen · padding | `58px 18px 18px` | `0px` | `shots/church-open-pair.png` | drift | T-1042 |
| `church-open` | screen · background color | `rgb(242, 244, 247)` | `rgb(250, 251, 252)` | `shots/church-open-pair.png` | drift | T-1042 |
| `church-open` | screen · border radius | `38px` | `0px` | `shots/church-open-pair.png` | drift | T-1042 |
| `church-open` | screen · box shadow | `none` | `rgba(255, 255, 255, 0.9) 0px 1px 0px 0px inset, rgba(24, 29, 25, 0.04) 0px 1px 2px 0px, rgba(24, 29, 25, 0.1) 0px 6px 18px -10px` | `shots/church-open-pair.png` | drift | T-1042 |
| `church-open` | brand · x | `18.0` | `24.0` | `shots/church-open-pair.png` | drift | T-1042 |
| `church-open` | brand · y | `58.0` | `56` | `shots/church-open-pair.png` | drift | T-1042 |
| `church-open` | brand · w | `30` | `32` | `shots/church-open-pair.png` | drift | T-1042 |
| `church-open` | brand · h | `30` | `32` | `shots/church-open-pair.png` | drift | T-1042 |
| `church-open` | brand · background color | `rgb(24, 29, 25)` | `rgba(0, 0, 0, 0)` | `shots/church-open-pair.png` | drift | T-1042 |
| `church-open` | brand · font size | `12px` | `14px` | `shots/church-open-pair.png` | drift | T-1042 |
| `church-open` | brand · font weight | `700` | `400` | `shots/church-open-pair.png` | drift | T-1042 |
| `church-open` | brand · line height | `17.4px` | `20.3px` | `shots/church-open-pair.png` | drift | T-1042 |
| `church-open` | brand · color | `rgb(255, 255, 255)` | `rgb(26, 241, 151)` | `shots/church-open-pair.png` | drift | T-1042 |
| `church-open` | title · x | `18.0` | `24.0` | `shots/church-open-pair.png` | drift | T-1042 |
| `church-open` | title · y | `106.0` | `108` | `shots/church-open-pair.png` | drift | T-1042 |
| `church-open` | title · w | `270` | `392` | `shots/church-open-pair.png` | drift | T-1042 |
| `church-open` | title · h | `27.59` | `59.78` | `shots/church-open-pair.png` | drift | T-1042 |
| `church-open` | title · font size | `24px` | `26px` | `shots/church-open-pair.png` | drift | T-1042 |
| `church-open` | title · line height | `27.6px` | `29.9px` | `shots/church-open-pair.png` | drift | T-1042 |
| `church-open` | title · letter spacing | `-0.48px` | `-0.52px` | `shots/church-open-pair.png` | drift | T-1042 |
| `church-open` | title · color | `rgb(24, 29, 25)` | `rgb(246, 240, 233)` | `shots/church-open-pair.png` | drift | T-1042 |
| `church-open` | subtitle · x | `18.0` | `24.0` | `shots/church-open-pair.png` | drift | T-1042 |
| `church-open` | subtitle · y | `141.59` | `244.34` | `shots/church-open-pair.png` | drift | T-1042 |
| `church-open` | subtitle · w | `270` | `392` | `shots/church-open-pair.png` | drift | T-1042 |
| `church-open` | subtitle · h | `37.69` | `60.89` | `shots/church-open-pair.png` | drift | T-1042 |
| `church-open` | subtitle · font size | `13px` | `14px` | `shots/church-open-pair.png` | drift | T-1042 |
| `church-open` | subtitle · line height | `18.85px` | `20.3px` | `shots/church-open-pair.png` | drift | T-1042 |
| `church-open` | stop · x | `18.0` | `24.0` | `shots/church-open-pair.png` | drift | T-1042 |
| `church-open` | stop · y | `469.73` | `325.23` | `shots/church-open-pair.png` | drift | T-1042 |
| `church-open` | stop · w | `270` | `392` | `shots/church-open-pair.png` | drift | T-1042 |
| `church-open` | stop · padding | `0px 10px` | `0px 18px` | `shots/church-open-pair.png` | drift | T-1042 |
| `church-open` | stop · background color | `rgba(0, 0, 0, 0)` | `rgb(24, 29, 25)` | `shots/church-open-pair.png` | drift | T-1042 |
| `church-open` | stop · box shadow | `none` | `rgba(24, 29, 25, 0.08) 0px 1px 1px 0px, rgba(24, 29, 25, 0.45) 0px 6px 14px -6px` | `shots/church-open-pair.png` | drift | T-1042 |
| `church-open` | stop · color | `rgb(176, 42, 74)` | `rgb(255, 255, 255)` | `shots/church-open-pair.png` | drift | T-1042 |
| `church-open` | Header | light church identity | ink Everyfield banner | `shots/church-open-pair.png` | drift | T-1042 |
| `church-open` | Recipient | email under title | address absent from `UnsubscribeView` | `shots/church-open-pair.png` | not built yet | deferred |
| `church-open` | Invitations | category switch | only one church-wide unsubscribe flag | `shots/church-open-pair.png` | not built yet | deferred |
| `church-open` | Announcements | category switch | no separate announcement permission here | `shots/church-open-pair.png` | not built yet | deferred |
| `church-open` | Reminders | category switch | no separate reminder permission here | `shots/church-open-pair.png` | not built yet | deferred |
| `church-open` | Save | save choices | no category choices to persist | `shots/church-open-pair.png` | not built yet | deferred |
| `church-open` | Account email | footer disclaimer | explanation before action | `shots/church-open-pair.png` | drift | T-1042 |
| `dark-church-open` | screen · w | `306` | `440` | `shots/dark-church-open-pair.png` | drift | T-1042 |
| `dark-church-open` | screen · h | `656` | `393.23` | `shots/dark-church-open-pair.png` | drift | T-1042 |
| `dark-church-open` | screen · padding | `58px 18px 18px` | `0px` | `shots/dark-church-open-pair.png` | drift | T-1042 |
| `dark-church-open` | screen · background color | `rgb(15, 17, 21)` | `rgb(22, 26, 31)` | `shots/dark-church-open-pair.png` | drift | T-1042 |
| `dark-church-open` | screen · border radius | `38px` | `0px` | `shots/dark-church-open-pair.png` | drift | T-1042 |
| `dark-church-open` | screen · box shadow | `none` | `rgba(255, 255, 255, 0.04) 0px 1px 0px 0px inset, rgba(0, 0, 0, 0.35) 0px 1px 2px 0px, rgba(0, 0, 0, 0.6) 0px 8px 20px -12px` | `shots/dark-church-open-pair.png` | drift | T-1042 |
| `dark-church-open` | brand · x | `18.0` | `24.0` | `shots/dark-church-open-pair.png` | drift | T-1042 |
| `dark-church-open` | brand · y | `58.0` | `56` | `shots/dark-church-open-pair.png` | drift | T-1042 |
| `dark-church-open` | brand · w | `30` | `32` | `shots/dark-church-open-pair.png` | drift | T-1042 |
| `dark-church-open` | brand · h | `30` | `32` | `shots/dark-church-open-pair.png` | drift | T-1042 |
| `dark-church-open` | brand · background color | `rgb(238, 240, 244)` | `rgba(0, 0, 0, 0)` | `shots/dark-church-open-pair.png` | drift | T-1042 |
| `dark-church-open` | brand · font size | `12px` | `14px` | `shots/dark-church-open-pair.png` | drift | T-1042 |
| `dark-church-open` | brand · font weight | `700` | `400` | `shots/dark-church-open-pair.png` | drift | T-1042 |
| `dark-church-open` | brand · line height | `17.4px` | `20.3px` | `shots/dark-church-open-pair.png` | drift | T-1042 |
| `dark-church-open` | brand · color | `rgb(17, 19, 24)` | `rgb(26, 241, 151)` | `shots/dark-church-open-pair.png` | drift | T-1042 |
| `dark-church-open` | title · x | `18.0` | `24.0` | `shots/dark-church-open-pair.png` | drift | T-1042 |
| `dark-church-open` | title · y | `106.0` | `108` | `shots/dark-church-open-pair.png` | drift | T-1042 |
| `dark-church-open` | title · w | `270` | `392` | `shots/dark-church-open-pair.png` | drift | T-1042 |
| `dark-church-open` | title · h | `27.59` | `59.78` | `shots/dark-church-open-pair.png` | drift | T-1042 |
| `dark-church-open` | title · font size | `24px` | `26px` | `shots/dark-church-open-pair.png` | drift | T-1042 |
| `dark-church-open` | title · line height | `27.6px` | `29.9px` | `shots/dark-church-open-pair.png` | drift | T-1042 |
| `dark-church-open` | title · letter spacing | `-0.48px` | `-0.52px` | `shots/dark-church-open-pair.png` | drift | T-1042 |
| `dark-church-open` | title · color | `rgb(236, 238, 242)` | `rgb(246, 240, 233)` | `shots/dark-church-open-pair.png` | drift | T-1042 |
| `dark-church-open` | subtitle · x | `18.0` | `24.0` | `shots/dark-church-open-pair.png` | drift | T-1042 |
| `dark-church-open` | subtitle · y | `141.59` | `244.34` | `shots/dark-church-open-pair.png` | drift | T-1042 |
| `dark-church-open` | subtitle · w | `270` | `392` | `shots/dark-church-open-pair.png` | drift | T-1042 |
| `dark-church-open` | subtitle · h | `37.69` | `60.89` | `shots/dark-church-open-pair.png` | drift | T-1042 |
| `dark-church-open` | subtitle · font size | `13px` | `14px` | `shots/dark-church-open-pair.png` | drift | T-1042 |
| `dark-church-open` | subtitle · line height | `18.85px` | `20.3px` | `shots/dark-church-open-pair.png` | drift | T-1042 |
| `dark-church-open` | stop · x | `18.0` | `24.0` | `shots/dark-church-open-pair.png` | drift | T-1042 |
| `dark-church-open` | stop · y | `469.73` | `325.23` | `shots/dark-church-open-pair.png` | drift | T-1042 |
| `dark-church-open` | stop · w | `270` | `392` | `shots/dark-church-open-pair.png` | drift | T-1042 |
| `dark-church-open` | stop · padding | `0px 10px` | `0px 18px` | `shots/dark-church-open-pair.png` | drift | T-1042 |
| `dark-church-open` | stop · background color | `rgba(0, 0, 0, 0)` | `rgb(238, 240, 244)` | `shots/dark-church-open-pair.png` | drift | T-1042 |
| `dark-church-open` | stop · box shadow | `none` | `rgba(0, 0, 0, 0.4) 0px 1px 1px 0px, rgba(0, 0, 0, 0.6) 0px 6px 14px -6px` | `shots/dark-church-open-pair.png` | drift | T-1042 |
| `dark-church-open` | stop · color | `rgb(255, 169, 182)` | `rgb(17, 19, 24)` | `shots/dark-church-open-pair.png` | drift | T-1042 |
| `dark-church-open` | Header | light church identity | ink Everyfield banner | `shots/dark-church-open-pair.png` | drift | T-1042 |
| `dark-church-open` | Recipient | email under title | address absent from `UnsubscribeView` | `shots/dark-church-open-pair.png` | not built yet | deferred |
| `dark-church-open` | Invitations | category switch | only one church-wide unsubscribe flag | `shots/dark-church-open-pair.png` | not built yet | deferred |
| `dark-church-open` | Announcements | category switch | no separate announcement permission here | `shots/dark-church-open-pair.png` | not built yet | deferred |
| `dark-church-open` | Reminders | category switch | no separate reminder permission here | `shots/dark-church-open-pair.png` | not built yet | deferred |
| `dark-church-open` | Save | save choices | no category choices to persist | `shots/dark-church-open-pair.png` | not built yet | deferred |
| `dark-church-open` | Account email | footer disclaimer | explanation before action | `shots/dark-church-open-pair.png` | drift | T-1042 |
| `design-foundations` | canvas · h | `3458.19` | `4296.05` | `shots/design-foundations-pair.png` | drift | T-1037 |
| `design-foundations` | title · w | `1164.28` | `1293` | `shots/design-foundations-pair.png` | drift | T-1037 |
| `design-foundations` | title · font weight | `500` | `400` | `shots/design-foundations-pair.png` | drift | T-1037 |
| `design-foundations` | intro · w | `1164.28` | `760` | `shots/design-foundations-pair.png` | drift | T-1037 |
| `design-foundations` | Token count | right badge | absent | `shots/design-foundations-pair.png` | drift | T-1037 |
| `design-foundations` | Logo guidance | one line | longer clear-space guidance | `shots/design-foundations-pair.png` | drift | T-1037 |
| `dark-design-foundations` | canvas · h | `3458.19` | `4296.05` | `shots/dark-design-foundations-pair.png` | drift | T-1037 |
| `dark-design-foundations` | title · w | `1164.28` | `1293` | `shots/dark-design-foundations-pair.png` | drift | T-1037 |
| `dark-design-foundations` | title · font weight | `500` | `400` | `shots/dark-design-foundations-pair.png` | drift | T-1037 |
| `dark-design-foundations` | title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-design-foundations-pair.png` | drift | T-1037 |
| `dark-design-foundations` | intro · w | `1164.28` | `760` | `shots/dark-design-foundations-pair.png` | drift | T-1037 |
| `dark-design-foundations` | logo · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-design-foundations-pair.png` | drift | T-1037 |
| `dark-design-foundations` | Token count | right badge | absent | `shots/dark-design-foundations-pair.png` | drift | T-1037 |
| `dark-design-foundations` | Logo guidance | one line | longer clear-space guidance | `shots/dark-design-foundations-pair.png` | drift | T-1037 |
| `design-controls` | canvas · h | `7372.73` | `8320.56` | `shots/design-controls-pair.png` | drift | T-1037 |
| `design-controls` | title · w | `650.64` | `795.73` | `shots/design-controls-pair.png` | drift | T-1037 |
| `design-controls` | title · font weight | `500` | `400` | `shots/design-controls-pair.png` | drift | T-1037 |
| `design-controls` | intro · w | `650.64` | `760` | `shots/design-controls-pair.png` | drift | T-1037 |
| `design-controls` | intro · h | `21.75` | `43.5` | `shots/design-controls-pair.png` | drift | T-1037 |
| `design-controls` | filters · x | `972.2` | `925.73` | `shots/design-controls-pair.png` | drift | T-1037 |
| `design-controls` | filters · y | `180.64` | `202.39` | `shots/design-controls-pair.png` | drift | T-1037 |
| `design-controls` | filters · w | `426.8` | `473.27` | `shots/design-controls-pair.png` | drift | T-1037 |
| `design-controls` | all · x | `976.2` | `929.73` | `shots/design-controls-pair.png` | drift | T-1037 |
| `design-controls` | all · y | `184.64` | `206.39` | `shots/design-controls-pair.png` | drift | T-1037 |
| `design-controls` | all · box shadow | `none` | `rgba(0, 0, 0, 0) 0px 0px 0px 1px inset` | `shots/design-controls-pair.png` | drift | T-1037 |
| `design-controls` | inputs · x | `1097.05` | `1143.56` | `shots/design-controls-pair.png` | drift | T-1037 |
| `design-controls` | inputs · y | `184.64` | `206.39` | `shots/design-controls-pair.png` | drift | T-1037 |
| `design-controls` | card · y | `248.64` | `270.39` | `shots/design-controls-pair.png` | drift | T-1037 |
| `design-controls` | card · w | `53` | `57.08` | `shots/design-controls-pair.png` | drift | T-1037 |
| `design-controls` | card · h | `37.69` | `40.59` | `shots/design-controls-pair.png` | drift | T-1037 |
| `design-controls` | card · font size | `26px` | `28px` | `shots/design-controls-pair.png` | drift | T-1037 |
| `design-controls` | card · line height | `37.7px` | `40.6px` | `shots/design-controls-pair.png` | drift | T-1037 |
| `design-controls` | card · letter spacing | `-0.52px` | `-0.56px` | `shots/design-controls-pair.png` | drift | T-1037 |
| `design-controls` | caption · y | `302.33` | `326.98` | `shots/design-controls-pair.png` | drift | T-1037 |
| `design-controls` | panel · y | `360.92` | `383.58` | `shots/design-controls-pair.png` | drift | T-1037 |
| `design-controls` | Header | Components | Controls | `shots/design-controls-pair.png` | drift | T-1037 |
| `design-controls` | Filter names | Layout, Inputs, Data, Overlays, Domain | Surfaces, Actions, Inputs, Overlays, Feedback | `shots/design-controls-pair.png` | drift | T-1037 |
| `design-controls` | Stat example | meter below value | different composition | `shots/design-controls-pair.png` | drift | T-1037 |
| `design-controls` | Insight sample | fills fourth card | more whitespace and narrower heading | `shots/design-controls-pair.png` | drift | T-1037 |
| `dark-design-controls` | canvas · h | `7372.73` | `8320.56` | `shots/dark-design-controls-pair.png` | drift | T-1037 |
| `dark-design-controls` | title · w | `650.64` | `795.73` | `shots/dark-design-controls-pair.png` | drift | T-1037 |
| `dark-design-controls` | title · font weight | `500` | `400` | `shots/dark-design-controls-pair.png` | drift | T-1037 |
| `dark-design-controls` | title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-design-controls-pair.png` | drift | T-1037 |
| `dark-design-controls` | intro · w | `650.64` | `760` | `shots/dark-design-controls-pair.png` | drift | T-1037 |
| `dark-design-controls` | intro · h | `21.75` | `43.5` | `shots/dark-design-controls-pair.png` | drift | T-1037 |
| `dark-design-controls` | filters · x | `972.2` | `925.73` | `shots/dark-design-controls-pair.png` | drift | T-1037 |
| `dark-design-controls` | filters · y | `180.64` | `202.39` | `shots/dark-design-controls-pair.png` | drift | T-1037 |
| `dark-design-controls` | filters · w | `426.8` | `473.27` | `shots/dark-design-controls-pair.png` | drift | T-1037 |
| `dark-design-controls` | all · x | `976.2` | `929.73` | `shots/dark-design-controls-pair.png` | drift | T-1037 |
| `dark-design-controls` | all · y | `184.64` | `206.39` | `shots/dark-design-controls-pair.png` | drift | T-1037 |
| `dark-design-controls` | all · box shadow | `none` | `rgba(0, 0, 0, 0) 0px 0px 0px 1px inset` | `shots/dark-design-controls-pair.png` | drift | T-1037 |
| `dark-design-controls` | inputs · x | `1097.05` | `1143.56` | `shots/dark-design-controls-pair.png` | drift | T-1037 |
| `dark-design-controls` | inputs · y | `184.64` | `206.39` | `shots/dark-design-controls-pair.png` | drift | T-1037 |
| `dark-design-controls` | card · y | `248.64` | `270.39` | `shots/dark-design-controls-pair.png` | drift | T-1037 |
| `dark-design-controls` | card · w | `53` | `57.08` | `shots/dark-design-controls-pair.png` | drift | T-1037 |
| `dark-design-controls` | card · h | `37.69` | `40.59` | `shots/dark-design-controls-pair.png` | drift | T-1037 |
| `dark-design-controls` | card · font size | `26px` | `28px` | `shots/dark-design-controls-pair.png` | drift | T-1037 |
| `dark-design-controls` | card · line height | `37.7px` | `40.6px` | `shots/dark-design-controls-pair.png` | drift | T-1037 |
| `dark-design-controls` | card · letter spacing | `-0.52px` | `-0.56px` | `shots/dark-design-controls-pair.png` | drift | T-1037 |
| `dark-design-controls` | card · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-design-controls-pair.png` | drift | T-1037 |
| `dark-design-controls` | caption · y | `302.33` | `326.98` | `shots/dark-design-controls-pair.png` | drift | T-1037 |
| `dark-design-controls` | panel · y | `360.92` | `383.58` | `shots/dark-design-controls-pair.png` | drift | T-1037 |
| `dark-design-controls` | Header | Components | Controls | `shots/dark-design-controls-pair.png` | drift | T-1037 |
| `dark-design-controls` | Filter names | Layout, Inputs, Data, Overlays, Domain | Surfaces, Actions, Inputs, Overlays, Feedback | `shots/dark-design-controls-pair.png` | drift | T-1037 |
| `dark-design-controls` | Stat example | meter below value | different composition | `shots/dark-design-controls-pair.png` | drift | T-1037 |
| `dark-design-controls` | Insight sample | fills fourth card | more whitespace and narrower heading | `shots/dark-design-controls-pair.png` | drift | T-1037 |
| `app-buttons` | card · h | `152` | `342.56` | `shots/app-buttons-pair.png` | drift | T-1037 |
| `app-buttons` | card · padding | `22px` | `24px` | `shots/app-buttons-pair.png` | drift | T-1037 |
| `app-buttons` | card · border top | `1px solid rgb(255, 255, 255)` | `none` | `shots/app-buttons-pair.png` | drift | T-1037 |
| `app-buttons` | card · border bottom | `1px solid rgb(255, 255, 255)` | `none` | `shots/app-buttons-pair.png` | drift | T-1037 |
| `app-buttons` | row · x | `23` | `24` | `shots/app-buttons-pair.png` | drift | T-1037 |
| `app-buttons` | row · y | `23.0` | `24.0` | `shots/app-buttons-pair.png` | drift | T-1037 |
| `app-buttons` | row · w | `1247` | `1245` | `shots/app-buttons-pair.png` | drift | T-1037 |
| `app-buttons` | primary · x | `23` | `24` | `shots/app-buttons-pair.png` | drift | T-1037 |
| `app-buttons` | primary · y | `23.0` | `24.0` | `shots/app-buttons-pair.png` | drift | T-1037 |
| `app-buttons` | icon · x | `41` | `42` | `shots/app-buttons-pair.png` | drift | T-1037 |
| `app-buttons` | icon · y | `36.0` | `37.0` | `shots/app-buttons-pair.png` | drift | T-1037 |
| `app-buttons` | icon · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/app-buttons-pair.png` | drift | T-1037 |
| `app-buttons` | icon · font size | `18px` | `15px` | `shots/app-buttons-pair.png` | drift | T-1037 |
| `app-buttons` | icon · line height | `18px` | `21.75px` | `shots/app-buttons-pair.png` | drift | T-1037 |
| `app-buttons` | commit · x | `179.09` | `180.09` | `shots/app-buttons-pair.png` | drift | T-1037 |
| `app-buttons` | commit · y | `23.0` | `24.0` | `shots/app-buttons-pair.png` | drift | T-1037 |
| `app-buttons` | commit · box shadow | `rgba(3, 125, 76, 0.6) 0px 4px 10px -6px` | `rgba(24, 29, 25, 0.06) 0px 1px 2px 0px, rgba(24, 29, 25, 0.1) 0px 4px 12px -4px` | `shots/app-buttons-pair.png` | drift | T-1037 |
| `app-buttons` | share · x | `383.55` | `384.55` | `shots/app-buttons-pair.png` | drift | T-1037 |
| `app-buttons` | share · y | `23.0` | `24.0` | `shots/app-buttons-pair.png` | drift | T-1037 |
| `app-buttons` | export · x | `497.7` | `498.7` | `shots/app-buttons-pair.png` | drift | T-1037 |
| `app-buttons` | export · y | `23.0` | `24.0` | `shots/app-buttons-pair.png` | drift | T-1037 |
| `app-buttons` | cancel · x | `618.36` | `619.36` | `shots/app-buttons-pair.png` | drift | T-1037 |
| `app-buttons` | cancel · y | `23.0` | `24.0` | `shots/app-buttons-pair.png` | drift | T-1037 |
| `app-buttons` | retire · x | `699.36` | `700.36` | `shots/app-buttons-pair.png` | drift | T-1037 |
| `app-buttons` | retire · y | `23.0` | `24.0` | `shots/app-buttons-pair.png` | drift | T-1037 |
| `app-buttons` | Second row | icon group in compact sample | extra variants | `shots/app-buttons-pair.png` | drift | T-1037 |
| `app-buttons` | Inverse sample | absent | ink band | `shots/app-buttons-pair.png` | drift | T-1037 |
| `app-buttons` | Pointer examples | absent | separate disabled controls panel | `shots/app-buttons-pair.png` | drift | T-1037 |
| `dark-app-buttons` | card · h | `152` | `342.56` | `shots/dark-app-buttons-pair.png` | drift | T-1037 |
| `dark-app-buttons` | card · padding | `22px` | `24px` | `shots/dark-app-buttons-pair.png` | drift | T-1037 |
| `dark-app-buttons` | card · border top | `1px solid rgb(255, 255, 255)` | `none` | `shots/dark-app-buttons-pair.png` | drift | T-1037 |
| `dark-app-buttons` | card · border bottom | `1px solid rgb(255, 255, 255)` | `none` | `shots/dark-app-buttons-pair.png` | drift | T-1037 |
| `dark-app-buttons` | row · x | `23` | `24` | `shots/dark-app-buttons-pair.png` | drift | T-1037 |
| `dark-app-buttons` | row · y | `23.0` | `24.0` | `shots/dark-app-buttons-pair.png` | drift | T-1037 |
| `dark-app-buttons` | row · w | `1247` | `1245` | `shots/dark-app-buttons-pair.png` | drift | T-1037 |
| `dark-app-buttons` | primary · x | `23` | `24` | `shots/dark-app-buttons-pair.png` | drift | T-1037 |
| `dark-app-buttons` | primary · y | `23.0` | `24.0` | `shots/dark-app-buttons-pair.png` | drift | T-1037 |
| `dark-app-buttons` | icon · x | `41` | `42` | `shots/dark-app-buttons-pair.png` | drift | T-1037 |
| `dark-app-buttons` | icon · y | `36.0` | `37.0` | `shots/dark-app-buttons-pair.png` | drift | T-1037 |
| `dark-app-buttons` | icon · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/dark-app-buttons-pair.png` | drift | T-1037 |
| `dark-app-buttons` | icon · font size | `18px` | `15px` | `shots/dark-app-buttons-pair.png` | drift | T-1037 |
| `dark-app-buttons` | icon · line height | `18px` | `21.75px` | `shots/dark-app-buttons-pair.png` | drift | T-1037 |
| `dark-app-buttons` | commit · x | `179.09` | `180.09` | `shots/dark-app-buttons-pair.png` | drift | T-1037 |
| `dark-app-buttons` | commit · y | `23.0` | `24.0` | `shots/dark-app-buttons-pair.png` | drift | T-1037 |
| `dark-app-buttons` | commit · box shadow | `rgba(3, 125, 76, 0.6) 0px 4px 10px -6px` | `rgba(0, 0, 0, 0.4) 0px 1px 2px 0px, rgba(0, 0, 0, 0.45) 0px 4px 12px -4px` | `shots/dark-app-buttons-pair.png` | drift | T-1037 |
| `dark-app-buttons` | share · x | `383.55` | `384.55` | `shots/dark-app-buttons-pair.png` | drift | T-1037 |
| `dark-app-buttons` | share · y | `23.0` | `24.0` | `shots/dark-app-buttons-pair.png` | drift | T-1037 |
| `dark-app-buttons` | export · x | `497.7` | `498.7` | `shots/dark-app-buttons-pair.png` | drift | T-1037 |
| `dark-app-buttons` | export · y | `23.0` | `24.0` | `shots/dark-app-buttons-pair.png` | drift | T-1037 |
| `dark-app-buttons` | cancel · x | `618.36` | `619.36` | `shots/dark-app-buttons-pair.png` | drift | T-1037 |
| `dark-app-buttons` | cancel · y | `23.0` | `24.0` | `shots/dark-app-buttons-pair.png` | drift | T-1037 |
| `dark-app-buttons` | retire · x | `699.36` | `700.36` | `shots/dark-app-buttons-pair.png` | drift | T-1037 |
| `dark-app-buttons` | retire · y | `23.0` | `24.0` | `shots/dark-app-buttons-pair.png` | drift | T-1037 |
| `dark-app-buttons` | Second row | icon group in compact sample | extra variants | `shots/dark-app-buttons-pair.png` | drift | T-1037 |
| `dark-app-buttons` | Inverse sample | absent | ink band | `shots/dark-app-buttons-pair.png` | drift | T-1037 |
| `dark-app-buttons` | Pointer examples | absent | separate disabled controls panel | `shots/dark-app-buttons-pair.png` | drift | T-1037 |
| `app-inputs` | card · h | `336.53` | `414.25` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | card · padding | `22px` | `24px` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | card · border top | `1px solid rgb(255, 255, 255)` | `none` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | card · border bottom | `1px solid rgb(255, 255, 255)` | `none` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | label · x | `23` | `24` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | label · y | `23.0` | `24.0` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | label · w | `371.66` | `369.66` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | label · h | `18.84` | `18.56` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | label · line height | `18.85px` | `18.5714px` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | name · x | `23` | `24` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | name · y | `47.84` | `48.56` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | name · w | `371.66` | `369.66` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | text · x | `37` | `38` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | text · y | `58.69` | `48.56` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | text · w | `343.66` | `341.66` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | text · h | `22.3` | `44` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | text · padding | `1px 2px` | `0px` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | email label · x | `23` | `24` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | email label · y | `107.84` | `108.56` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | email label · w | `371.66` | `369.66` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | email label · h | `18.84` | `18.56` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | email label · line height | `18.85px` | `18.5714px` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | email · x | `23` | `24` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | email · y | `132.69` | `133.12` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | email · w | `371.66` | `369.66` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | email · box shadow | `rgb(24, 29, 25) 0px 0px 0px 1px, rgba(106, 174, 255, 0.2) 0px 0px 0px 4px` | `rgba(22, 30, 46, 0.13) 0px 0px 0px 1px` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | mail icon · x | `37` | `38` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | mail icon · y | `145.69` | `146.12` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | mail icon · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | mail icon · font size | `18px` | `14px` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | mail icon · line height | `18px` | `20.3px` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | hint · x | `23` | `24` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | hint · y | `182.69` | `183.12` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | hint · w | `371.66` | `369.66` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | hint · h | `17.39` | `16` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | hint · line height | `17.4px` | `16px` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | phone · x | `23` | `24` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | phone · y | `240.92` | `239.69` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | phone · w | `371.66` | `369.66` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | phone · box shadow | `rgb(242, 114, 138) 0px 0px 0px 1px, rgba(242, 114, 138, 0.15) 0px 0px 0px 4px` | `rgb(242, 114, 138) 0px 0px 0px 1px, color(srgb 0.94902 0.447059 0.541176 / 0.18) 0px 0px 0px 4px` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | phone icon · x | `37` | `38` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | phone icon · y | `253.92` | `252.69` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | phone icon · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | phone icon · font size | `18px` | `14px` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | phone icon · line height | `18px` | `20.3px` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | error · x | `23` | `24` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | error · y | `290.92` | `289.69` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | error · w | `371.66` | `369.66` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | error · h | `17.39` | `16` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | error · font weight | `400` | `500` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | error · line height | `17.4px` | `16px` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | search label · x | `460.66` | `461.66` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | search label · y | `23.0` | `24.0` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | search label · w | `371.67` | `369.67` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | search label · h | `18.84` | `18.56` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | search label · line height | `18.85px` | `18.5714px` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | search · x | `460.66` | `461.66` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | search · y | `47.84` | `48.56` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | search · w | `371.67` | `369.67` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | search icon · x | `474.66` | `475.66` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | search icon · y | `60.84` | `61.56` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | search icon · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | search icon · font size | `18px` | `14px` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | search icon · line height | `18px` | `20.3px` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | shortcut · x | `785.92` | `784.92` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | shortcut · y | `58.14` | `59.56` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | shortcut · h | `23.39` | `22` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | shortcut · line height | `17.4px` | `16px` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | stage · x | `460.66` | `461.66` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | stage · y | `132.69` | `133.12` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | stage · w | `371.67` | `369.67` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | chevron · x | `800.33` | `801.33` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | chevron · y | `145.69` | `147.12` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | chevron · w | `18` | `16` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | chevron · h | `18` | `16` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | chevron · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | chevron · font size | `18px` | `14px` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | chevron · line height | `18px` | `20.3px` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | note · x | `460.66` | `461.66` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | note · y | `217.53` | `217.69` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | note · w | `371.67` | `369.67` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | note · gap | `10px` | `0px` | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | Email state | fixed focused sample | neutral until focus, see focus-email | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | Nickname | absent | disabled fourth field | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | Notes helper | absent | visible to owners and admins | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | Third column | selection controls | combobox and filter chips | `shots/app-inputs-pair.png` | drift | T-1037 |
| `app-inputs` | Select tag | colored with clear affordance | plain selected stage | `shots/app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | card · h | `336.53` | `414.25` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | card · padding | `22px` | `24px` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | card · border top | `1px solid rgb(255, 255, 255)` | `none` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | card · border bottom | `1px solid rgb(255, 255, 255)` | `none` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | label · x | `23` | `24` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | label · y | `23.0` | `24.0` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | label · w | `371.66` | `369.66` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | label · h | `18.84` | `18.56` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | label · line height | `18.85px` | `18.5714px` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | name · x | `23` | `24` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | name · y | `47.84` | `48.56` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | name · w | `371.66` | `369.66` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | text · x | `37` | `38` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | text · y | `58.69` | `48.56` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | text · w | `343.66` | `341.66` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | text · h | `22.3` | `44` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | text · padding | `1px 2px` | `0px` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | email label · x | `23` | `24` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | email label · y | `107.84` | `108.56` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | email label · w | `371.66` | `369.66` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | email label · h | `18.84` | `18.56` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | email label · line height | `18.85px` | `18.5714px` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | email · x | `23` | `24` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | email · y | `132.69` | `133.12` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | email · w | `371.66` | `369.66` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | email · box shadow | `rgb(238, 240, 244) 0px 0px 0px 1px, rgba(106, 174, 255, 0.2) 0px 0px 0px 4px` | `rgba(255, 255, 255, 0.13) 0px 0px 0px 1px` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | mail icon · x | `37` | `38` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | mail icon · y | `145.69` | `146.12` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | mail icon · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | mail icon · font size | `18px` | `14px` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | mail icon · line height | `18px` | `20.3px` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | hint · x | `23` | `24` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | hint · y | `182.69` | `183.12` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | hint · w | `371.66` | `369.66` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | hint · h | `17.39` | `16` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | hint · line height | `17.4px` | `16px` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | phone · x | `23` | `24` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | phone · y | `240.92` | `239.69` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | phone · w | `371.66` | `369.66` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | phone · box shadow | `rgb(242, 114, 138) 0px 0px 0px 1px, rgba(242, 114, 138, 0.15) 0px 0px 0px 4px` | `rgb(242, 114, 138) 0px 0px 0px 1px, color(srgb 0.94902 0.447059 0.541176 / 0.18) 0px 0px 0px 4px` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | phone icon · x | `37` | `38` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | phone icon · y | `253.92` | `252.69` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | phone icon · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | phone icon · font size | `18px` | `14px` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | phone icon · line height | `18px` | `20.3px` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | error · x | `23` | `24` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | error · y | `290.92` | `289.69` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | error · w | `371.66` | `369.66` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | error · h | `17.39` | `16` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | error · font weight | `400` | `500` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | error · line height | `17.4px` | `16px` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | search label · x | `460.66` | `461.66` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | search label · y | `23.0` | `24.0` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | search label · w | `371.67` | `369.67` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | search label · h | `18.84` | `18.56` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | search label · line height | `18.85px` | `18.5714px` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | search · x | `460.66` | `461.66` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | search · y | `47.84` | `48.56` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | search · w | `371.67` | `369.67` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | search icon · x | `474.66` | `475.66` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | search icon · y | `60.84` | `61.56` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | search icon · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | search icon · font size | `18px` | `14px` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | search icon · line height | `18px` | `20.3px` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | shortcut · x | `785.92` | `784.92` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | shortcut · y | `58.14` | `59.56` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | shortcut · h | `23.39` | `22` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | shortcut · line height | `17.4px` | `16px` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | stage · x | `460.66` | `461.66` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | stage · y | `132.69` | `133.12` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | stage · w | `371.67` | `369.67` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | chevron · x | `800.33` | `801.33` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | chevron · y | `145.69` | `147.12` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | chevron · w | `18` | `16` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | chevron · h | `18` | `16` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | chevron · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | chevron · font size | `18px` | `14px` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | chevron · line height | `18px` | `20.3px` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | note · x | `460.66` | `461.66` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | note · y | `217.53` | `217.69` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | note · w | `371.67` | `369.67` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | note · gap | `10px` | `0px` | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | Email state | fixed focused sample | neutral until focus, see focus-email | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | Nickname | absent | disabled fourth field | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | Notes helper | absent | visible to owners and admins | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | Third column | selection controls | combobox and filter chips | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `dark-app-inputs` | Select tag | colored with clear affordance | plain selected stage | `shots/dark-app-inputs-pair.png` | drift | T-1037 |
| `app-selection` | card · h | `336.53` | `342.88` | `shots/app-selection-pair.png` | drift | T-1037 |
| `app-selection` | card · padding | `22px` | `24px` | `shots/app-selection-pair.png` | drift | T-1037 |
| `app-selection` | card · gap | `16px` | `0px` | `shots/app-selection-pair.png` | drift | T-1037 |
| `app-selection` | card · border top | `1px solid rgb(255, 255, 255)` | `none` | `shots/app-selection-pair.png` | drift | T-1037 |
| `app-selection` | card · border bottom | `1px solid rgb(255, 255, 255)` | `none` | `shots/app-selection-pair.png` | drift | T-1037 |
| `app-selection` | checkbox · x | `23.0` | `24` | `shots/app-selection-pair.png` | drift | T-1037 |
| `app-selection` | checkbox · y | `23.14` | `70.56` | `shots/app-selection-pair.png` | drift | T-1037 |
| `app-selection` | mixed · x | `342.66` | `24` | `shots/app-selection-pair.png` | drift | T-1037 |
| `app-selection` | mixed · y | `23.14` | `114.86` | `shots/app-selection-pair.png` | drift | T-1037 |
| `app-selection` | radio · x | `23.0` | `24` | `shots/app-selection-pair.png` | drift | T-1037 |
| `app-selection` | radio · y | `59.44` | `286.58` | `shots/app-selection-pair.png` | drift | T-1037 |
| `app-selection` | radio · border radius | `50%` | `3.35544e+07px` | `shots/app-selection-pair.png` | drift | T-1037 |
| `app-selection` | weekly · x | `153.78` | `168.38` | `shots/app-selection-pair.png` | drift | T-1037 |
| `app-selection` | weekly · y | `59.44` | `286.58` | `shots/app-selection-pair.png` | drift | T-1037 |
| `app-selection` | weekly · border radius | `50%` | `3.35544e+07px` | `shots/app-selection-pair.png` | drift | T-1037 |
| `app-selection` | weekly · box shadow | `rgba(22, 30, 46, 0.13) 0px 0px 0px 1.5px inset` | `rgb(102, 108, 120) 0px 0px 0px 1.5px inset` | `shots/app-selection-pair.png` | drift | T-1037 |
| `app-selection` | daily · x | `23.0` | `461.66` | `shots/app-selection-pair.png` | drift | T-1037 |
| `app-selection` | daily · y | `95.59` | `65.56` | `shots/app-selection-pair.png` | drift | T-1037 |
| `app-selection` | daily · w | `138.31` | `76.69` | `shots/app-selection-pair.png` | drift | T-1037 |
| `app-selection` | daily · h | `20.3` | `18` | `shots/app-selection-pair.png` | drift | T-1037 |
| `app-selection` | help · x | `23.0` | `461.66` | `shots/app-selection-pair.png` | drift | T-1037 |
| `app-selection` | help · y | `115.89` | `86.86` | `shots/app-selection-pair.png` | drift | T-1037 |
| `app-selection` | help · w | `138.31` | `305.67` | `shots/app-selection-pair.png` | drift | T-1037 |
| `app-selection` | help · h | `18.84` | `18.56` | `shots/app-selection-pair.png` | drift | T-1037 |
| `app-selection` | help · line height | `18.85px` | `18.5714px` | `shots/app-selection-pair.png` | drift | T-1037 |
| `app-selection` | switch · x | `346.66` | `783.33` | `shots/app-selection-pair.png` | drift | T-1037 |
| `app-selection` | switch · y | `101.16` | `70.98` | `shots/app-selection-pair.png` | drift | T-1037 |
| `app-selection` | switch · box shadow | `rgba(24, 29, 25, 0.08) 0px 1px 2px 0px inset` | `rgb(11, 92, 56) 0px 0px 0px 1px inset` | `shots/app-selection-pair.png` | drift | T-1037 |
| `app-selection` | Grouping | one column with inputs | separate three-column section | `shots/app-selection-pair.png` | drift | T-1037 |
| `app-selection` | Checkbox labels | compact glyphs | labeled rows and mixed-state helper | `shots/app-selection-pair.png` | drift | T-1037 |
| `app-selection` | Radio choices | two | three with disabled monthly | `shots/app-selection-pair.png` | drift | T-1037 |
| `app-selection` | Switch examples | two compact rows | stacked on, off and disabled | `shots/app-selection-pair.png` | drift | T-1037 |
| `app-selection` | Tabs | inline examples | own specimen | `shots/app-selection-pair.png` | drift | T-1037 |
| `dark-app-selection` | card · h | `336.53` | `342.88` | `shots/dark-app-selection-pair.png` | drift | T-1037 |
| `dark-app-selection` | card · padding | `22px` | `24px` | `shots/dark-app-selection-pair.png` | drift | T-1037 |
| `dark-app-selection` | card · gap | `16px` | `0px` | `shots/dark-app-selection-pair.png` | drift | T-1037 |
| `dark-app-selection` | card · border top | `1px solid rgb(255, 255, 255)` | `none` | `shots/dark-app-selection-pair.png` | drift | T-1037 |
| `dark-app-selection` | card · border bottom | `1px solid rgb(255, 255, 255)` | `none` | `shots/dark-app-selection-pair.png` | drift | T-1037 |
| `dark-app-selection` | checkbox · x | `23.0` | `24` | `shots/dark-app-selection-pair.png` | drift | T-1037 |
| `dark-app-selection` | checkbox · y | `23.14` | `70.56` | `shots/dark-app-selection-pair.png` | drift | T-1037 |
| `dark-app-selection` | mixed · x | `342.66` | `24` | `shots/dark-app-selection-pair.png` | drift | T-1037 |
| `dark-app-selection` | mixed · y | `23.14` | `114.86` | `shots/dark-app-selection-pair.png` | drift | T-1037 |
| `dark-app-selection` | radio · x | `23.0` | `24` | `shots/dark-app-selection-pair.png` | drift | T-1037 |
| `dark-app-selection` | radio · y | `59.44` | `286.58` | `shots/dark-app-selection-pair.png` | drift | T-1037 |
| `dark-app-selection` | radio · background color | `rgb(255, 255, 255)` | `rgb(28, 32, 38)` | `shots/dark-app-selection-pair.png` | drift | T-1037 |
| `dark-app-selection` | radio · border radius | `50%` | `3.35544e+07px` | `shots/dark-app-selection-pair.png` | drift | T-1037 |
| `dark-app-selection` | weekly · x | `153.78` | `168.38` | `shots/dark-app-selection-pair.png` | drift | T-1037 |
| `dark-app-selection` | weekly · y | `59.44` | `286.58` | `shots/dark-app-selection-pair.png` | drift | T-1037 |
| `dark-app-selection` | weekly · background color | `rgb(255, 255, 255)` | `rgb(28, 32, 38)` | `shots/dark-app-selection-pair.png` | drift | T-1037 |
| `dark-app-selection` | weekly · border radius | `50%` | `3.35544e+07px` | `shots/dark-app-selection-pair.png` | drift | T-1037 |
| `dark-app-selection` | weekly · box shadow | `rgba(255, 255, 255, 0.13) 0px 0px 0px 1.5px inset` | `rgb(138, 145, 158) 0px 0px 0px 1.5px inset` | `shots/dark-app-selection-pair.png` | drift | T-1037 |
| `dark-app-selection` | daily · x | `23.0` | `461.66` | `shots/dark-app-selection-pair.png` | drift | T-1037 |
| `dark-app-selection` | daily · y | `95.59` | `65.56` | `shots/dark-app-selection-pair.png` | drift | T-1037 |
| `dark-app-selection` | daily · w | `138.31` | `76.69` | `shots/dark-app-selection-pair.png` | drift | T-1037 |
| `dark-app-selection` | daily · h | `20.3` | `18` | `shots/dark-app-selection-pair.png` | drift | T-1037 |
| `dark-app-selection` | daily · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-app-selection-pair.png` | drift | T-1037 |
| `dark-app-selection` | help · x | `23.0` | `461.66` | `shots/dark-app-selection-pair.png` | drift | T-1037 |
| `dark-app-selection` | help · y | `115.89` | `86.86` | `shots/dark-app-selection-pair.png` | drift | T-1037 |
| `dark-app-selection` | help · w | `138.31` | `305.67` | `shots/dark-app-selection-pair.png` | drift | T-1037 |
| `dark-app-selection` | help · h | `18.84` | `18.56` | `shots/dark-app-selection-pair.png` | drift | T-1037 |
| `dark-app-selection` | help · line height | `18.85px` | `18.5714px` | `shots/dark-app-selection-pair.png` | drift | T-1037 |
| `dark-app-selection` | switch · x | `346.66` | `783.33` | `shots/dark-app-selection-pair.png` | drift | T-1037 |
| `dark-app-selection` | switch · y | `101.16` | `70.98` | `shots/dark-app-selection-pair.png` | drift | T-1037 |
| `dark-app-selection` | switch · box shadow | `rgba(24, 29, 25, 0.08) 0px 1px 2px 0px inset` | `rgb(178, 247, 205) 0px 0px 0px 1px inset` | `shots/dark-app-selection-pair.png` | drift | T-1037 |
| `dark-app-selection` | Grouping | one column with inputs | separate three-column section | `shots/dark-app-selection-pair.png` | drift | T-1037 |
| `dark-app-selection` | Checkbox labels | compact glyphs | labeled rows and mixed-state helper | `shots/dark-app-selection-pair.png` | drift | T-1037 |
| `dark-app-selection` | Radio choices | two | three with disabled monthly | `shots/dark-app-selection-pair.png` | drift | T-1037 |
| `dark-app-selection` | Switch examples | two compact rows | stacked on, off and disabled | `shots/dark-app-selection-pair.png` | drift | T-1037 |
| `dark-app-selection` | Tabs | inline examples | own specimen | `shots/dark-app-selection-pair.png` | drift | T-1037 |
| `control-move` | dialog · h | `402.27` | `402` | `shots/control-move-pair.png` | drift | T-1037 |
| `control-move` | dialog · padding | `26px 28px` | `0px` | `shots/control-move-pair.png` | drift | T-1037 |
| `control-move` | glyph · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/control-move-pair.png` | drift | T-1037 |
| `control-move` | glyph · font size | `20px` | `14px` | `shots/control-move-pair.png` | drift | T-1037 |
| `control-move` | glyph · line height | `20px` | `20.3px` | `shots/control-move-pair.png` | drift | T-1037 |
| `control-move` | close · padding | `1px 6px` | `0px` | `shots/control-move-pair.png` | drift | T-1037 |
| `control-move` | group · h | `158.98` | `158.72` | `shots/control-move-pair.png` | drift | T-1037 |
| `control-move` | group · background color | `rgb(250, 251, 252)` | `rgb(255, 255, 255)` | `shots/control-move-pair.png` | drift | T-1037 |
| `control-move` | group · box shadow | `rgba(24, 29, 25, 0.04) 0px 1px 2px 0px` | `rgba(22, 30, 46, 0.075) 0px 1px 2px 0px` | `shots/control-move-pair.png` | drift | T-1037 |
| `control-move` | label · w | `100.58` | `77.12` | `shots/control-move-pair.png` | drift | T-1037 |
| `control-move` | label · h | `18.84` | `18.56` | `shots/control-move-pair.png` | drift | T-1037 |
| `control-move` | label · line height | `18.85px` | `18.5714px` | `shots/control-move-pair.png` | drift | T-1037 |
| `control-move` | current · y | `194.12` | `191.84` | `shots/control-move-pair.png` | drift | T-1037 |
| `control-move` | current · w | `100.58` | `77.12` | `shots/control-move-pair.png` | drift | T-1037 |
| `control-move` | current · h | `26` | `20.3` | `shots/control-move-pair.png` | drift | T-1037 |
| `control-move` | current · padding | `0px 10px` | `0px` | `shots/control-move-pair.png` | drift | T-1037 |
| `control-move` | current · gap | `6px` | `0px` | `shots/control-move-pair.png` | drift | T-1037 |
| `control-move` | current · background color | `rgb(249, 228, 225)` | `rgba(0, 0, 0, 0)` | `shots/control-move-pair.png` | drift | T-1037 |
| `control-move` | current · font size | `12px` | `14px` | `shots/control-move-pair.png` | drift | T-1037 |
| `control-move` | current · font weight | `600` | `500` | `shots/control-move-pair.png` | drift | T-1037 |
| `control-move` | current · line height | `17.4px` | `20.3px` | `shots/control-move-pair.png` | drift | T-1037 |
| `control-move` | current · color | `rgb(130, 93, 87)` | `rgb(24, 29, 25)` | `shots/control-move-pair.png` | drift | T-1037 |
| `control-move` | mentor · y | `251.12` | `244.14` | `shots/control-move-pair.png` | drift | T-1037 |
| `control-move` | mentor · w | `240.11` | `126.94` | `shots/control-move-pair.png` | drift | T-1037 |
| `control-move` | mentor · h | `20.3` | `18` | `shots/control-move-pair.png` | drift | T-1037 |
| `control-move` | description · y | `271.42` | `265.44` | `shots/control-move-pair.png` | drift | T-1037 |
| `control-move` | description · w | `240.11` | `400` | `shots/control-move-pair.png` | drift | T-1037 |
| `control-move` | description · h | `18.84` | `18.56` | `shots/control-move-pair.png` | drift | T-1037 |
| `control-move` | description · line height | `18.85px` | `18.5714px` | `shots/control-move-pair.png` | drift | T-1037 |
| `control-move` | toggle · y | `256.69` | `249.56` | `shots/control-move-pair.png` | drift | T-1037 |
| `control-move` | toggle · box shadow | `rgba(24, 29, 25, 0.08) 0px 1px 2px 0px inset` | `rgb(11, 92, 56) 0px 0px 0px 1px inset` | `shots/control-move-pair.png` | drift | T-1037 |
| `control-move` | cancel · y | `332.27` | `332` | `shots/control-move-pair.png` | drift | T-1037 |
| `control-move` | confirm · y | `332.27` | `332` | `shots/control-move-pair.png` | drift | T-1037 |
| `control-move` | Presentation | embedded dialog sample | centered over scrim | `shots/control-move-pair.png` | drift | T-1037 |
| `control-move` | Stage indicators | colored removable chips | plain labels | `shots/control-move-pair.png` | drift | T-1037 |
| `control-move` | Proposed handoff | third orange chip | absent | `shots/control-move-pair.png` | drift | T-1037 |
| `control-move` | Footer border | beneath inset panel | edge to edge | `shots/control-move-pair.png` | drift | T-1037 |
| `dark-control-move` | dialog · h | `402.27` | `402` | `shots/dark-control-move-pair.png` | drift | T-1037 |
| `dark-control-move` | dialog · padding | `26px 28px` | `0px` | `shots/dark-control-move-pair.png` | drift | T-1037 |
| `dark-control-move` | glyph · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/dark-control-move-pair.png` | drift | T-1037 |
| `dark-control-move` | glyph · font size | `20px` | `14px` | `shots/dark-control-move-pair.png` | drift | T-1037 |
| `dark-control-move` | glyph · line height | `20px` | `20.3px` | `shots/dark-control-move-pair.png` | drift | T-1037 |
| `dark-control-move` | title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-control-move-pair.png` | drift | T-1037 |
| `dark-control-move` | close · padding | `1px 6px` | `0px` | `shots/dark-control-move-pair.png` | drift | T-1037 |
| `dark-control-move` | group · h | `158.98` | `158.72` | `shots/dark-control-move-pair.png` | drift | T-1037 |
| `dark-control-move` | group · background color | `rgb(22, 26, 31)` | `rgb(28, 32, 38)` | `shots/dark-control-move-pair.png` | drift | T-1037 |
| `dark-control-move` | group · box shadow | `rgba(24, 29, 25, 0.04) 0px 1px 2px 0px` | `rgba(255, 255, 255, 0.07) 0px 1px 2px 0px` | `shots/dark-control-move-pair.png` | drift | T-1037 |
| `dark-control-move` | label · w | `100.58` | `77.12` | `shots/dark-control-move-pair.png` | drift | T-1037 |
| `dark-control-move` | label · h | `18.84` | `18.56` | `shots/dark-control-move-pair.png` | drift | T-1037 |
| `dark-control-move` | label · line height | `18.85px` | `18.5714px` | `shots/dark-control-move-pair.png` | drift | T-1037 |
| `dark-control-move` | current · y | `194.12` | `191.84` | `shots/dark-control-move-pair.png` | drift | T-1037 |
| `dark-control-move` | current · w | `100.58` | `77.12` | `shots/dark-control-move-pair.png` | drift | T-1037 |
| `dark-control-move` | current · h | `26` | `20.3` | `shots/dark-control-move-pair.png` | drift | T-1037 |
| `dark-control-move` | current · padding | `0px 10px` | `0px` | `shots/dark-control-move-pair.png` | drift | T-1037 |
| `dark-control-move` | current · gap | `6px` | `0px` | `shots/dark-control-move-pair.png` | drift | T-1037 |
| `dark-control-move` | current · background color | `rgb(54, 35, 32)` | `rgba(0, 0, 0, 0)` | `shots/dark-control-move-pair.png` | drift | T-1037 |
| `dark-control-move` | current · font size | `12px` | `14px` | `shots/dark-control-move-pair.png` | drift | T-1037 |
| `dark-control-move` | current · font weight | `600` | `500` | `shots/dark-control-move-pair.png` | drift | T-1037 |
| `dark-control-move` | current · line height | `17.4px` | `20.3px` | `shots/dark-control-move-pair.png` | drift | T-1037 |
| `dark-control-move` | current · color | `rgb(234, 198, 192)` | `rgb(238, 240, 244)` | `shots/dark-control-move-pair.png` | drift | T-1037 |
| `dark-control-move` | mentor · y | `251.12` | `244.14` | `shots/dark-control-move-pair.png` | drift | T-1037 |
| `dark-control-move` | mentor · w | `240.11` | `126.94` | `shots/dark-control-move-pair.png` | drift | T-1037 |
| `dark-control-move` | mentor · h | `20.3` | `18` | `shots/dark-control-move-pair.png` | drift | T-1037 |
| `dark-control-move` | mentor · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-control-move-pair.png` | drift | T-1037 |
| `dark-control-move` | description · y | `271.42` | `265.44` | `shots/dark-control-move-pair.png` | drift | T-1037 |
| `dark-control-move` | description · w | `240.11` | `400` | `shots/dark-control-move-pair.png` | drift | T-1037 |
| `dark-control-move` | description · h | `18.84` | `18.56` | `shots/dark-control-move-pair.png` | drift | T-1037 |
| `dark-control-move` | description · line height | `18.85px` | `18.5714px` | `shots/dark-control-move-pair.png` | drift | T-1037 |
| `dark-control-move` | toggle · y | `256.69` | `249.56` | `shots/dark-control-move-pair.png` | drift | T-1037 |
| `dark-control-move` | toggle · box shadow | `rgba(24, 29, 25, 0.08) 0px 1px 2px 0px inset` | `rgb(178, 247, 205) 0px 0px 0px 1px inset` | `shots/dark-control-move-pair.png` | drift | T-1037 |
| `dark-control-move` | cancel · y | `332.27` | `332` | `shots/dark-control-move-pair.png` | drift | T-1037 |
| `dark-control-move` | confirm · y | `332.27` | `332` | `shots/dark-control-move-pair.png` | drift | T-1037 |
| `dark-control-move` | Presentation | embedded dialog sample | centered over scrim | `shots/dark-control-move-pair.png` | drift | T-1037 |
| `dark-control-move` | Stage indicators | colored removable chips | plain labels | `shots/dark-control-move-pair.png` | drift | T-1037 |
| `dark-control-move` | Proposed handoff | third orange chip | absent | `shots/dark-control-move-pair.png` | drift | T-1037 |
| `dark-control-move` | Footer border | beneath inset panel | edge to edge | `shots/dark-control-move-pair.png` | drift | T-1037 |
| `app-feedback` | card · w | `476.5` | `417.66` | `shots/app-feedback-pair.png` | drift | T-1037 |
| `app-feedback` | empty · w | `418.5` | `359.66` | `shots/app-feedback-pair.png` | drift | T-1037 |
| `app-feedback` | tile · x | `202.25` | `172.83` | `shots/app-feedback-pair.png` | drift | T-1037 |
| `app-feedback` | icon · x | `223.25` | `193.83` | `shots/app-feedback-pair.png` | drift | T-1037 |
| `app-feedback` | icon · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/app-feedback-pair.png` | drift | T-1037 |
| `app-feedback` | icon · font size | `30px` | `14px` | `shots/app-feedback-pair.png` | drift | T-1037 |
| `app-feedback` | icon · line height | `30px` | `20.3px` | `shots/app-feedback-pair.png` | drift | T-1037 |
| `app-feedback` | title · x | `153.41` | `123.98` | `shots/app-feedback-pair.png` | drift | T-1037 |
| `app-feedback` | body · x | `88.25` | `53` | `shots/app-feedback-pair.png` | drift | T-1037 |
| `app-feedback` | body · w | `300` | `311.66` | `shots/app-feedback-pair.png` | drift | T-1037 |
| `app-feedback` | action · x | `162.55` | `133.12` | `shots/app-feedback-pair.png` | drift | T-1037 |
| `app-feedback` | action · line height | `18.85px` | `18.5714px` | `shots/app-feedback-pair.png` | drift | T-1037 |
| `app-feedback` | Columns | empty, skeleton and sidebar | empty, skeleton and alerts | `shots/app-feedback-pair.png` | drift | T-1037 |
| `app-feedback` | Skeleton | short sample | extra lines and loading caption | `shots/app-feedback-pair.png` | drift | T-1037 |
| `app-feedback` | Error | separate page state | error card below samples | `shots/app-feedback-pair.png` | drift | T-1037 |
| `dark-app-feedback` | card · w | `476.5` | `417.66` | `shots/dark-app-feedback-pair.png` | drift | T-1037 |
| `dark-app-feedback` | empty · w | `418.5` | `359.66` | `shots/dark-app-feedback-pair.png` | drift | T-1037 |
| `dark-app-feedback` | tile · x | `202.25` | `172.83` | `shots/dark-app-feedback-pair.png` | drift | T-1037 |
| `dark-app-feedback` | icon · x | `223.25` | `193.83` | `shots/dark-app-feedback-pair.png` | drift | T-1037 |
| `dark-app-feedback` | icon · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/dark-app-feedback-pair.png` | drift | T-1037 |
| `dark-app-feedback` | icon · font size | `30px` | `14px` | `shots/dark-app-feedback-pair.png` | drift | T-1037 |
| `dark-app-feedback` | icon · line height | `30px` | `20.3px` | `shots/dark-app-feedback-pair.png` | drift | T-1037 |
| `dark-app-feedback` | title · x | `153.41` | `123.98` | `shots/dark-app-feedback-pair.png` | drift | T-1037 |
| `dark-app-feedback` | title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-app-feedback-pair.png` | drift | T-1037 |
| `dark-app-feedback` | body · x | `88.25` | `53` | `shots/dark-app-feedback-pair.png` | drift | T-1037 |
| `dark-app-feedback` | body · w | `300` | `311.66` | `shots/dark-app-feedback-pair.png` | drift | T-1037 |
| `dark-app-feedback` | action · x | `162.55` | `133.12` | `shots/dark-app-feedback-pair.png` | drift | T-1037 |
| `dark-app-feedback` | action · line height | `18.85px` | `18.5714px` | `shots/dark-app-feedback-pair.png` | drift | T-1037 |
| `dark-app-feedback` | Columns | empty, skeleton and sidebar | empty, skeleton and alerts | `shots/dark-app-feedback-pair.png` | drift | T-1037 |
| `dark-app-feedback` | Skeleton | short sample | extra lines and loading caption | `shots/dark-app-feedback-pair.png` | drift | T-1037 |
| `dark-app-feedback` | Error | separate page state | error card below samples | `shots/dark-app-feedback-pair.png` | drift | T-1037 |
| `mail0` | message · h | `491.28` | `556.48` | `shots/mail0-pair.png` | drift | T-1042 |
| `mail0` | message · padding | `22px 18px 26px` | `0px` | `shots/mail0-pair.png` | drift | T-1042 |
| `mail0` | masthead · x | `18.0` | `0` | `shots/mail0-pair.png` | drift | T-1042 |
| `mail0` | masthead · y | `22.0` | `0` | `shots/mail0-pair.png` | drift | T-1042 |
| `mail0` | masthead · w | `564` | `600` | `shots/mail0-pair.png` | drift | T-1042 |
| `mail0` | masthead · h | `40` | `46.39` | `shots/mail0-pair.png` | drift | T-1042 |
| `mail0` | masthead · gap | `10px` | `0px` | `shots/mail0-pair.png` | drift | T-1042 |
| `mail0` | masthead · font family | `DM Sans` | `DM Serif Display` | `shots/mail0-pair.png` | drift | T-1042 |
| `mail0` | masthead · font size | `14px` | `22px` | `shots/mail0-pair.png` | drift | T-1042 |
| `mail0` | masthead · line height | `20.3px` | `26.4px` | `shots/mail0-pair.png` | drift | T-1042 |
| `mail0` | card · x | `18.0` | `0` | `shots/mail0-pair.png` | drift | T-1042 |
| `mail0` | card · y | `62.0` | `46.39` | `shots/mail0-pair.png` | drift | T-1042 |
| `mail0` | card · w | `564` | `600` | `shots/mail0-pair.png` | drift | T-1042 |
| `mail0` | card · h | `325.28` | `452.09` | `shots/mail0-pair.png` | drift | T-1042 |
| `mail0` | title · x | `48.0` | `30` | `shots/mail0-pair.png` | drift | T-1042 |
| `mail0` | title · y | `92.0` | `76.39` | `shots/mail0-pair.png` | drift | T-1042 |
| `mail0` | title · w | `504` | `540` | `shots/mail0-pair.png` | drift | T-1042 |
| `mail0` | intro · x | `48.0` | `30` | `shots/mail0-pair.png` | drift | T-1042 |
| `mail0` | intro · y | `168.38` | `152.77` | `shots/mail0-pair.png` | drift | T-1042 |
| `mail0` | intro · w | `504` | `540` | `shots/mail0-pair.png` | drift | T-1042 |
| `mail0` | intro · font family | `DM Sans` | `-apple-system` | `shots/mail0-pair.png` | drift | T-1042 |
| `mail0` | action · x | `48.0` | `30` | `shots/mail0-pair.png` | drift | T-1042 |
| `mail0` | action · y | `240.75` | `367.7` | `shots/mail0-pair.png` | drift | T-1042 |
| `mail0` | action · w | `168.53` | `164.62` | `shots/mail0-pair.png` | drift | T-1042 |
| `mail0` | action · h | `47.75` | `46` | `shots/mail0-pair.png` | drift | T-1042 |
| `mail0` | action · font family | `DM Sans` | `-apple-system` | `shots/mail0-pair.png` | drift | T-1042 |
| `mail0` | action · line height | `21.75px` | `20px` | `shots/mail0-pair.png` | drift | T-1042 |
| `mail0` | expiry · x | `48.0` | `30` | `shots/mail0-pair.png` | drift | T-1042 |
| `mail0` | expiry · y | `300.5` | `425.7` | `shots/mail0-pair.png` | drift | T-1042 |
| `mail0` | expiry · w | `504` | `540` | `shots/mail0-pair.png` | drift | T-1042 |
| `mail0` | expiry · font family | `DM Sans` | `-apple-system` | `shots/mail0-pair.png` | drift | T-1042 |
| `mail0` | footer · x | `18.0` | `0` | `shots/mail0-pair.png` | drift | T-1042 |
| `mail0` | footer · y | `387.28` | `498.48` | `shots/mail0-pair.png` | drift | T-1042 |
| `mail0` | footer · w | `564` | `600` | `shots/mail0-pair.png` | drift | T-1042 |
| `mail0` | footer · h | `78` | `58` | `shots/mail0-pair.png` | drift | T-1042 |
| `mail0` | footer · font family | `DM Sans` | `-apple-system` | `shots/mail0-pair.png` | drift | T-1042 |
| `mail0` | Sender logo | vector lockup | text Everyfield | `shots/mail0-pair.png` | drift | T-1042 |
| `mail0` | Footer links | Email preferences | notification settings or no category link | `shots/mail0-pair.png` | drift | T-1042 |
| `mail0` | Role | bold inline | separate paragraph | `shots/mail0-pair.png` | drift | T-1042 |
| `mail0` | Code | none | large invitation code | `shots/mail0-pair.png` | drift | T-1042 |
| `mail0` | Expiry | short date | date, time and zone | `shots/mail0-pair.png` | drift | T-1042 |
| `mail0` | Footer | tagline | single reason line | `shots/mail0-pair.png` | drift | T-1042 |
| `mail1` | message · h | `619.05` | `460.75` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | message · padding | `22px 18px 26px` | `0px` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | masthead · x | `18.0` | `0` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | masthead · y | `22.0` | `0` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | masthead · w | `564` | `600` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | masthead · gap | `10px` | `0px` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | masthead · font family | `DM Sans` | `-apple-system` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | masthead · font size | `14px` | `16px` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | masthead · line height | `20.3px` | `normal` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | card · x | `18.0` | `0` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | card · y | `76.0` | `54` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | card · w | `564` | `600` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | card · h | `439.05` | `348.75` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | initials · x | `24.0` | `6` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | initials · y | `26.0` | `4` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | initials · font family | `DM Sans` | `-apple-system` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | initials · line height | `18.85px` | `normal` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | church · x | `68.0` | `40` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | church · y | `32.12` | `4` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | church · w | `153.09` | `162.66` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | church · h | `21.75` | `34` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | church · padding | `0px` | `0px 0px 0px 10px` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | church · font family | `DM Sans` | `-apple-system` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | church · line height | `21.75px` | `normal` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | title · x | `48.0` | `30` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | title · y | `106.0` | `84` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | title · w | `504` | `540` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | title · font family | `DM Serif Display` | `-apple-system` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | title · letter spacing | `-0.56px` | `0px` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | question · x | `48.0` | `30` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | question · y | `363.31` | `279.16` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | question · w | `504` | `540` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | question · font family | `DM Sans` | `-apple-system` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | question · font weight | `600` | `400` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | action · x | `48.0` | `30` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | action · y | `406.91` | `322.75` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | action · w | `134.48` | `205.23` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | action · h | `47.75` | `46` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | action · font family | `DM Sans` | `-apple-system` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | action · line height | `21.75px` | `20px` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | footer · x | `18.0` | `0` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | footer · y | `515.05` | `402.75` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | footer · w | `564` | `600` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | footer · h | `78` | `58` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | footer · font family | `DM Sans` | `-apple-system` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | preferences · x | `207.03` | `395.88` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | preferences · y | `575.05` | `422.75` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | preferences · w | `103.98` | `104.8` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | preferences · h | `16` | `15` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | preferences · font family | `DM Sans` | `-apple-system` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | preferences · color | `rgb(77, 83, 97)` | `rgb(102, 106, 100)` | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | Detail group | tinted inset | plain paragraphs | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | When | bold label | plain date | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | Where | bold label | plain location | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | Host | bold label | plain names | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | Answer flow | direct choices | one RSVP link | `shots/mail1-pair.png` | drift | T-1042 |
| `mail1` | Maybe | choice | no tentative `rsvpAnswer` | `shots/mail1-pair.png` | not built yet | deferred |
| `mail1` | Calendar link | separate action | not part of Communication merge fields | `shots/mail1-pair.png` | not built yet | deferred |
| `mail2` | message · h | `571.09` | `444.75` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | message · padding | `22px 18px 26px` | `0px` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | masthead · x | `18.0` | `0` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | masthead · y | `22.0` | `0` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | masthead · w | `564` | `600` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | masthead · gap | `10px` | `0px` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | masthead · font family | `DM Sans` | `-apple-system` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | masthead · font size | `14px` | `16px` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | masthead · line height | `20.3px` | `normal` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | card · x | `18.0` | `0` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | card · y | `76.0` | `54` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | card · w | `564` | `600` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | card · h | `391.09` | `332.75` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | initials · x | `24.0` | `6` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | initials · y | `26.0` | `4` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | initials · font family | `DM Sans` | `-apple-system` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | initials · line height | `18.85px` | `normal` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | church · x | `68.0` | `40` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | church · y | `32.12` | `4` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | church · w | `153.09` | `162.66` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | church · h | `21.75` | `34` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | church · padding | `0px` | `0px 0px 0px 10px` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | church · font family | `DM Sans` | `-apple-system` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | church · line height | `21.75px` | `normal` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | greeting · x | `48.0` | `30` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | greeting · y | `106.0` | `84` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | greeting · w | `504` | `540` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | greeting · h | `27.19` | `25.59` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | greeting · font family | `DM Sans` | `-apple-system` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | greeting · font size | `17px` | `16px` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | greeting · line height | `27.2px` | `25.6px` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | greeting · color | `rgb(24, 29, 25)` | `rgb(58, 63, 59)` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | news · x | `48.0` | `30` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | news · y | `147.19` | `123.59` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | news · w | `504` | `540` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | news · h | `76.78` | `51.19` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | news · font family | `DM Sans` | `-apple-system` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | thanks · x | `48.0` | `30` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | thanks · y | `237.97` | `188.78` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | thanks · w | `504` | `540` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | thanks · h | `76.78` | `51.19` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | thanks · font family | `DM Sans` | `-apple-system` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | cta · x | `48.0` | `30` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | cta · y | `332.75` | `256.97` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | cta · w | `199.66` | `157.83` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | cta · h | `47.75` | `18` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | cta · padding | `13px 22px` | `0px` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | cta · background color | `rgb(24, 29, 25)` | `rgba(0, 0, 0, 0)` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | cta · font family | `DM Sans` | `-apple-system` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | cta · font size | `15px` | `16px` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | cta · font weight | `600` | `400` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | cta · line height | `21.75px` | `25.6px` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | cta · color | `rgb(255, 255, 255)` | `rgb(24, 29, 25)` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | signature · x | `48.0` | `30` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | signature · y | `398.5` | `293.56` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | signature · w | `504` | `540` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | signature · h | `40.59` | `51.19` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | signature · gap | `12px` | `0px` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | signature · font family | `DM Sans` | `-apple-system` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | signature · font size | `14px` | `16px` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | signature · line height | `20.3px` | `25.6px` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | signature · color | `rgb(24, 29, 25)` | `rgb(58, 63, 59)` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | footer · x | `18.0` | `0` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | footer · y | `467.09` | `386.75` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | footer · w | `564` | `600` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | footer · h | `78` | `58` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | footer · font family | `DM Sans` | `-apple-system` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | preferences · x | `207.03` | `395.88` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | preferences · y | `527.09` | `406.75` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | preferences · w | `103.98` | `104.8` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | preferences · h | `16` | `15` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | preferences · font family | `DM Sans` | `-apple-system` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | preferences · color | `rgb(77, 83, 97)` | `rgb(102, 106, 100)` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | unsubscribe · x | `320.2` | `511.31` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | unsubscribe · y | `527.09` | `406.75` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | unsubscribe · w | `72.75` | `73.83` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | unsubscribe · h | `16` | `15` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | unsubscribe · font family | `DM Sans` | `-apple-system` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | unsubscribe · color | `rgb(77, 83, 97)` | `rgb(102, 106, 100)` | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | Signature image | DR avatar | plain text | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | Launch date | bold | plain fixture date | `shots/mail2-pair.png` | drift | T-1042 |
| `mail2` | CTA treatment | filled button | underlined link | `shots/mail2-pair.png` | drift | T-1042 |
| `mail3` | message · h | `531.53` | `323.77` | `shots/mail3-pair.png` | drift | T-1042 |
| `mail3` | message · padding | `22px 18px 26px` | `0px` | `shots/mail3-pair.png` | drift | T-1042 |
| `mail3` | masthead · x | `18.0` | `0` | `shots/mail3-pair.png` | drift | T-1042 |
| `mail3` | masthead · y | `22.0` | `0` | `shots/mail3-pair.png` | drift | T-1042 |
| `mail3` | masthead · w | `564` | `600` | `shots/mail3-pair.png` | drift | T-1042 |
| `mail3` | masthead · h | `40` | `46.39` | `shots/mail3-pair.png` | drift | T-1042 |
| `mail3` | masthead · gap | `10px` | `0px` | `shots/mail3-pair.png` | drift | T-1042 |
| `mail3` | masthead · font family | `DM Sans` | `DM Serif Display` | `shots/mail3-pair.png` | drift | T-1042 |
| `mail3` | masthead · font size | `14px` | `22px` | `shots/mail3-pair.png` | drift | T-1042 |
| `mail3` | masthead · line height | `20.3px` | `26.4px` | `shots/mail3-pair.png` | drift | T-1042 |
| `mail3` | card · x | `18.0` | `0` | `shots/mail3-pair.png` | drift | T-1042 |
| `mail3` | card · y | `62.0` | `46.39` | `shots/mail3-pair.png` | drift | T-1042 |
| `mail3` | card · w | `564` | `600` | `shots/mail3-pair.png` | drift | T-1042 |
| `mail3` | card · h | `365.53` | `199.38` | `shots/mail3-pair.png` | drift | T-1042 |
| `mail3` | title · x | `48.0` | `30` | `shots/mail3-pair.png` | drift | T-1042 |
| `mail3` | title · y | `92.0` | `76.39` | `shots/mail3-pair.png` | drift | T-1042 |
| `mail3` | title · w | `504` | `540` | `shots/mail3-pair.png` | drift | T-1042 |
| `mail3` | body · x | `48.0` | `30` | `shots/mail3-pair.png` | drift | T-1042 |
| `mail3` | body · y | `136.19` | `120.58` | `shots/mail3-pair.png` | drift | T-1042 |
| `mail3` | body · w | `504` | `540` | `shots/mail3-pair.png` | drift | T-1042 |
| `mail3` | body · h | `25.59` | `27.19` | `shots/mail3-pair.png` | drift | T-1042 |
| `mail3` | body · font family | `DM Sans` | `-apple-system` | `shots/mail3-pair.png` | drift | T-1042 |
| `mail3` | body · font size | `16px` | `17px` | `shots/mail3-pair.png` | drift | T-1042 |
| `mail3` | body · line height | `25.6px` | `27.2px` | `shots/mail3-pair.png` | drift | T-1042 |
| `mail3` | body · color | `rgb(58, 63, 59)` | `rgb(24, 29, 25)` | `shots/mail3-pair.png` | drift | T-1042 |
| `mail3` | action · x | `48.0` | `30` | `shots/mail3-pair.png` | drift | T-1042 |
| `mail3` | action · y | `345.78` | `165.77` | `shots/mail3-pair.png` | drift | T-1042 |
| `mail3` | action · w | `164.75` | `158.59` | `shots/mail3-pair.png` | drift | T-1042 |
| `mail3` | action · h | `47.75` | `46` | `shots/mail3-pair.png` | drift | T-1042 |
| `mail3` | action · font family | `DM Sans` | `-apple-system` | `shots/mail3-pair.png` | drift | T-1042 |
| `mail3` | action · line height | `21.75px` | `20px` | `shots/mail3-pair.png` | drift | T-1042 |
| `mail3` | footer · x | `18.0` | `0` | `shots/mail3-pair.png` | drift | T-1042 |
| `mail3` | footer · y | `427.53` | `245.77` | `shots/mail3-pair.png` | drift | T-1042 |
| `mail3` | footer · w | `564` | `600` | `shots/mail3-pair.png` | drift | T-1042 |
| `mail3` | footer · font family | `DM Sans` | `-apple-system` | `shots/mail3-pair.png` | drift | T-1042 |
| `mail3` | Sender logo | vector lockup | text Everyfield | `shots/mail3-pair.png` | drift | T-1042 |
| `mail3` | Footer links | Email preferences | notification settings or no category link | `shots/mail3-pair.png` | drift | T-1042 |
| `mail3` | Task list | three avatar rows | single notification paragraph | `shots/mail3-pair.png` | drift | T-1042 |
| `mail3` | Delay | red overdue labels | no per-item lateness in `noticeContent` text payload | `shots/mail3-pair.png` | drift | T-1042 |
| `mail4` | message · h | `690.95` | `406.14` | `shots/mail4-pair.png` | drift | T-1042 |
| `mail4` | message · padding | `22px 18px 26px` | `0px` | `shots/mail4-pair.png` | drift | T-1042 |
| `mail4` | masthead · x | `18.0` | `0` | `shots/mail4-pair.png` | drift | T-1042 |
| `mail4` | masthead · y | `22.0` | `0` | `shots/mail4-pair.png` | drift | T-1042 |
| `mail4` | masthead · w | `564` | `600` | `shots/mail4-pair.png` | drift | T-1042 |
| `mail4` | masthead · h | `40` | `46.39` | `shots/mail4-pair.png` | drift | T-1042 |
| `mail4` | masthead · gap | `10px` | `0px` | `shots/mail4-pair.png` | drift | T-1042 |
| `mail4` | masthead · font family | `DM Sans` | `DM Serif Display` | `shots/mail4-pair.png` | drift | T-1042 |
| `mail4` | masthead · font size | `14px` | `22px` | `shots/mail4-pair.png` | drift | T-1042 |
| `mail4` | masthead · line height | `20.3px` | `26.4px` | `shots/mail4-pair.png` | drift | T-1042 |
| `mail4` | card · x | `18.0` | `0` | `shots/mail4-pair.png` | drift | T-1042 |
| `mail4` | card · y | `62.0` | `46.39` | `shots/mail4-pair.png` | drift | T-1042 |
| `mail4` | card · w | `564` | `600` | `shots/mail4-pair.png` | drift | T-1042 |
| `mail4` | card · h | `524.95` | `281.75` | `shots/mail4-pair.png` | drift | T-1042 |
| `mail4` | title · x | `48.0` | `30` | `shots/mail4-pair.png` | drift | T-1042 |
| `mail4` | title · y | `120.39` | `76.39` | `shots/mail4-pair.png` | drift | T-1042 |
| `mail4` | title · w | `504` | `540` | `shots/mail4-pair.png` | drift | T-1042 |
| `mail4` | action · x | `48.0` | `30` | `shots/mail4-pair.png` | drift | T-1042 |
| `mail4` | action · y | `505.2` | `248.14` | `shots/mail4-pair.png` | drift | T-1042 |
| `mail4` | action · w | `183.56` | `157.88` | `shots/mail4-pair.png` | drift | T-1042 |
| `mail4` | action · h | `47.75` | `46` | `shots/mail4-pair.png` | drift | T-1042 |
| `mail4` | action · font family | `DM Sans` | `-apple-system` | `shots/mail4-pair.png` | drift | T-1042 |
| `mail4` | action · line height | `21.75px` | `20px` | `shots/mail4-pair.png` | drift | T-1042 |
| `mail4` | footer · x | `18.0` | `0` | `shots/mail4-pair.png` | drift | T-1042 |
| `mail4` | footer · y | `586.95` | `328.14` | `shots/mail4-pair.png` | drift | T-1042 |
| `mail4` | footer · w | `564` | `600` | `shots/mail4-pair.png` | drift | T-1042 |
| `mail4` | footer · font family | `DM Sans` | `-apple-system` | `shots/mail4-pair.png` | drift | T-1042 |
| `mail4` | Sender logo | vector lockup | text Everyfield | `shots/mail4-pair.png` | drift | T-1042 |
| `mail4` | Footer links | Email preferences | notification settings or no category link | `shots/mail4-pair.png` | drift | T-1042 |
| `mail4` | Week | eyebrow date | absent | `shots/mail4-pair.png` | drift | T-1042 |
| `mail4` | Core group | stat tile | plain text digest | `shots/mail4-pair.png` | drift | T-1042 |
| `mail4` | RSVP | stat tile | no tile | `shots/mail4-pair.png` | drift | T-1042 |
| `mail4` | Follow-ups | stat tile | plain text | `shots/mail4-pair.png` | drift | T-1042 |
| `mail4` | Coming up | rows with icons | plain text | `shots/mail4-pair.png` | drift | T-1042 |
| `mail4` | Evry | tinted note | no Evry content in notification fixture | `shots/mail4-pair.png` | drift | T-1042 |
| `fixture-pload` | tabs · x | `344.75` | `321.5` | `shots/fixture-pload-pair.png` | drift | T-1038 |
| `fixture-pload` | tabs · w | `490.3` | `586.8` | `shots/fixture-pload-pair.png` | drift | T-1038 |
| `fixture-pload` | tabs · gap | `2px` | `0px` | `shots/fixture-pload-pair.png` | drift | T-1038 |
| `fixture-pload` | card · y | `218.34` | `146` | `shots/fixture-pload-pair.png` | drift | T-1042 |
| `fixture-pload` | card · h | `544.23` | `490` | `shots/fixture-pload-pair.png` | drift | T-1042 |
| `fixture-pload` | card · gap | `0px` | `16px` | `shots/fixture-pload-pair.png` | drift | T-1042 |
| `fixture-pload` | filters · y | `245.34` | `173` | `shots/fixture-pload-pair.png` | drift | T-1042 |
| `fixture-pload` | filters · h | `44` | `14` | `shots/fixture-pload-pair.png` | drift | T-1042 |
| `fixture-pload` | search · y | `245.34` | `173` | `shots/fixture-pload-pair.png` | drift | T-1042 |
| `fixture-pload` | search · h | `44` | `14` | `shots/fixture-pload-pair.png` | drift | T-1042 |
| `fixture-pload` | filter 1 · y | `245.34` | `173` | `shots/fixture-pload-pair.png` | drift | T-1042 |
| `fixture-pload` | filter 1 · w | `110` | `112` | `shots/fixture-pload-pair.png` | drift | T-1042 |
| `fixture-pload` | filter 1 · h | `44` | `14` | `shots/fixture-pload-pair.png` | drift | T-1042 |
| `fixture-pload` | filter 2 · x | `589` | `591` | `shots/fixture-pload-pair.png` | drift | T-1042 |
| `fixture-pload` | filter 2 · y | `245.34` | `173` | `shots/fixture-pload-pair.png` | drift | T-1042 |
| `fixture-pload` | filter 2 · w | `110` | `112` | `shots/fixture-pload-pair.png` | drift | T-1042 |
| `fixture-pload` | filter 2 · h | `44` | `14` | `shots/fixture-pload-pair.png` | drift | T-1042 |
| `fixture-pload` | table · y | `307.34` | `203` | `shots/fixture-pload-pair.png` | drift | T-1042 |
| `fixture-pload` | table · h | `396.84` | `406` | `shots/fixture-pload-pair.png` | drift | T-1042 |
| `fixture-pload` | Page heading | People | skeleton | `shots/fixture-pload-pair.png` | drift | T-1042 |
| `fixture-pload` | Actions | Import CSV and Add person | absent while loading | `shots/fixture-pload-pair.png` | drift | T-1042 |
| `fixture-pload` | Table | labeled column headers | single placeholder strip | `shots/fixture-pload-pair.png` | drift | T-1042 |
| `fixture-pload` | Body | column grid | six stacked avatar rows | `shots/fixture-pload-pair.png` | drift | T-1042 |
| `dark-fixture-pload` | tabs · x | `344.75` | `321.5` | `shots/dark-fixture-pload-pair.png` | drift | T-1038 |
| `dark-fixture-pload` | tabs · w | `490.3` | `586.8` | `shots/dark-fixture-pload-pair.png` | drift | T-1038 |
| `dark-fixture-pload` | tabs · gap | `2px` | `0px` | `shots/dark-fixture-pload-pair.png` | drift | T-1038 |
| `dark-fixture-pload` | card · y | `218.34` | `146` | `shots/dark-fixture-pload-pair.png` | drift | T-1042 |
| `dark-fixture-pload` | card · h | `544.23` | `490` | `shots/dark-fixture-pload-pair.png` | drift | T-1042 |
| `dark-fixture-pload` | card · gap | `0px` | `16px` | `shots/dark-fixture-pload-pair.png` | drift | T-1042 |
| `dark-fixture-pload` | filters · y | `245.34` | `173` | `shots/dark-fixture-pload-pair.png` | drift | T-1042 |
| `dark-fixture-pload` | filters · h | `44` | `14` | `shots/dark-fixture-pload-pair.png` | drift | T-1042 |
| `dark-fixture-pload` | search · y | `245.34` | `173` | `shots/dark-fixture-pload-pair.png` | drift | T-1042 |
| `dark-fixture-pload` | search · h | `44` | `14` | `shots/dark-fixture-pload-pair.png` | drift | T-1042 |
| `dark-fixture-pload` | filter 1 · y | `245.34` | `173` | `shots/dark-fixture-pload-pair.png` | drift | T-1042 |
| `dark-fixture-pload` | filter 1 · w | `110` | `112` | `shots/dark-fixture-pload-pair.png` | drift | T-1042 |
| `dark-fixture-pload` | filter 1 · h | `44` | `14` | `shots/dark-fixture-pload-pair.png` | drift | T-1042 |
| `dark-fixture-pload` | filter 2 · x | `589` | `591` | `shots/dark-fixture-pload-pair.png` | drift | T-1042 |
| `dark-fixture-pload` | filter 2 · y | `245.34` | `173` | `shots/dark-fixture-pload-pair.png` | drift | T-1042 |
| `dark-fixture-pload` | filter 2 · w | `110` | `112` | `shots/dark-fixture-pload-pair.png` | drift | T-1042 |
| `dark-fixture-pload` | filter 2 · h | `44` | `14` | `shots/dark-fixture-pload-pair.png` | drift | T-1042 |
| `dark-fixture-pload` | table · y | `307.34` | `203` | `shots/dark-fixture-pload-pair.png` | drift | T-1042 |
| `dark-fixture-pload` | table · h | `396.84` | `406` | `shots/dark-fixture-pload-pair.png` | drift | T-1042 |
| `dark-fixture-pload` | Page heading | People | skeleton | `shots/dark-fixture-pload-pair.png` | drift | T-1042 |
| `dark-fixture-pload` | Actions | Import CSV and Add person | absent while loading | `shots/dark-fixture-pload-pair.png` | drift | T-1042 |
| `dark-fixture-pload` | Table | labeled column headers | single placeholder strip | `shots/dark-fixture-pload-pair.png` | drift | T-1042 |
| `dark-fixture-pload` | Body | column grid | six stacked avatar rows | `shots/dark-fixture-pload-pair.png` | drift | T-1042 |
| `fixture-oload` | canvas · h | `938.34` | `928` | `shots/fixture-oload-pair.png` | drift | T-1037 |
| `fixture-oload` | tabs · x | `344.75` | `321.5` | `shots/fixture-oload-pair.png` | drift | T-1038 |
| `fixture-oload` | tabs · w | `490.3` | `586.8` | `shots/fixture-oload-pair.png` | drift | T-1038 |
| `fixture-oload` | tabs · gap | `2px` | `0px` | `shots/fixture-oload-pair.png` | drift | T-1038 |
| `fixture-oload` | grid · y | `218.34` | `142` | `shots/fixture-oload-pair.png` | drift | T-1042 |
| `fixture-oload` | grid · h | `624` | `150` | `shots/fixture-oload-pair.png` | drift | T-1042 |
| `fixture-oload` | metric · y | `218.54` | `142` | `shots/fixture-oload-pair.png` | drift | T-1042 |
| `fixture-oload` | metric · w | `406.81` | `308.25` | `shots/fixture-oload-pair.png` | drift | T-1042 |
| `fixture-oload` | metric · h | `222.0` | `150` | `shots/fixture-oload-pair.png` | drift | T-1042 |
| `fixture-oload` | metric · padding | `26px 28px` | `0px` | `shots/fixture-oload-pair.png` | drift | T-1042 |
| `fixture-oload` | metric · gap | `12px` | `0px` | `shots/fixture-oload-pair.png` | drift | T-1042 |
| `fixture-oload` | metric · background color | `rgb(250, 251, 252)` | `rgba(0, 0, 0, 0)` | `shots/fixture-oload-pair.png` | drift | T-1042 |
| `fixture-oload` | metric · border top | `1px solid rgba(255, 255, 255, 0.85)` | `none` | `shots/fixture-oload-pair.png` | drift | T-1042 |
| `fixture-oload` | metric · border bottom | `1px solid rgba(255, 255, 255, 0.85)` | `none` | `shots/fixture-oload-pair.png` | drift | T-1042 |
| `fixture-oload` | metric · box shadow | `rgba(255, 255, 255, 0.9) 0px 1px 0px 0px inset, rgba(24, 29, 25, 0.04) 0px 1px 2px 0px, rgba(24, 29, 25, 0.1) 0px 6px 18px -10px` | `none` | `shots/fixture-oload-pair.png` | drift | T-1042 |
| `fixture-oload` | metric · opacity | `0.986296` | `1` | `shots/fixture-oload-pair.png` | drift | T-1042 |
| `fixture-oload` | lower · y | `460.54` | `312` | `shots/fixture-oload-pair.png` | drift | T-1042 |
| `fixture-oload` | lower · w | `406.81` | `763.8` | `shots/fixture-oload-pair.png` | drift | T-1042 |
| `fixture-oload` | lower · h | `204` | `520` | `shots/fixture-oload-pair.png` | drift | T-1042 |
| `fixture-oload` | lower · padding | `26px 28px` | `0px` | `shots/fixture-oload-pair.png` | drift | T-1042 |
| `fixture-oload` | lower · gap | `12px` | `0px` | `shots/fixture-oload-pair.png` | drift | T-1042 |
| `fixture-oload` | lower · background color | `rgb(250, 251, 252)` | `rgba(0, 0, 0, 0)` | `shots/fixture-oload-pair.png` | drift | T-1042 |
| `fixture-oload` | lower · border top | `1px solid rgba(255, 255, 255, 0.85)` | `none` | `shots/fixture-oload-pair.png` | drift | T-1042 |
| `fixture-oload` | lower · border bottom | `1px solid rgba(255, 255, 255, 0.85)` | `none` | `shots/fixture-oload-pair.png` | drift | T-1042 |
| `fixture-oload` | lower · box shadow | `rgba(255, 255, 255, 0.9) 0px 1px 0px 0px inset, rgba(24, 29, 25, 0.04) 0px 1px 2px 0px, rgba(24, 29, 25, 0.1) 0px 6px 18px -10px` | `none` | `shots/fixture-oload-pair.png` | drift | T-1042 |
| `fixture-oload` | lower · opacity | `0.986296` | `1` | `shots/fixture-oload-pair.png` | drift | T-1042 |
| `fixture-oload` | side · x | `532.81` | `889.8` | `shots/fixture-oload-pair.png` | drift | T-1042 |
| `fixture-oload` | side · y | `218.54` | `312` | `shots/fixture-oload-pair.png` | drift | T-1042 |
| `fixture-oload` | side · w | `406.81` | `509.2` | `shots/fixture-oload-pair.png` | drift | T-1042 |
| `fixture-oload` | side · h | `366.0` | `320` | `shots/fixture-oload-pair.png` | drift | T-1042 |
| `fixture-oload` | side · padding | `26px 28px` | `0px` | `shots/fixture-oload-pair.png` | drift | T-1042 |
| `fixture-oload` | side · gap | `12px` | `0px` | `shots/fixture-oload-pair.png` | drift | T-1042 |
| `fixture-oload` | side · background color | `rgb(250, 251, 252)` | `rgba(0, 0, 0, 0)` | `shots/fixture-oload-pair.png` | drift | T-1042 |
| `fixture-oload` | side · border top | `1px solid rgba(255, 255, 255, 0.85)` | `none` | `shots/fixture-oload-pair.png` | drift | T-1042 |
| `fixture-oload` | side · border bottom | `1px solid rgba(255, 255, 255, 0.85)` | `none` | `shots/fixture-oload-pair.png` | drift | T-1042 |
| `fixture-oload` | side · box shadow | `rgba(255, 255, 255, 0.9) 0px 1px 0px 0px inset, rgba(24, 29, 25, 0.04) 0px 1px 2px 0px, rgba(24, 29, 25, 0.1) 0px 6px 18px -10px` | `none` | `shots/fixture-oload-pair.png` | drift | T-1042 |
| `fixture-oload` | side · opacity | `0.986296` | `1` | `shots/fixture-oload-pair.png` | drift | T-1042 |
| `fixture-oload` | Greeting | visible | skeleton | `shots/fixture-oload-pair.png` | drift | T-1042 |
| `fixture-oload` | Columns | three vertical stacks | four metrics then two panels | `shots/fixture-oload-pair.png` | drift | T-1042 |
| `fixture-oload` | Skeleton detail | multiple short lines per card | solid blocks | `shots/fixture-oload-pair.png` | drift | T-1042 |
| `dark-fixture-oload` | canvas · h | `938.34` | `928` | `shots/dark-fixture-oload-pair.png` | drift | T-1037 |
| `dark-fixture-oload` | tabs · x | `344.75` | `321.5` | `shots/dark-fixture-oload-pair.png` | drift | T-1038 |
| `dark-fixture-oload` | tabs · w | `490.3` | `586.8` | `shots/dark-fixture-oload-pair.png` | drift | T-1038 |
| `dark-fixture-oload` | tabs · gap | `2px` | `0px` | `shots/dark-fixture-oload-pair.png` | drift | T-1038 |
| `dark-fixture-oload` | grid · y | `218.34` | `142` | `shots/dark-fixture-oload-pair.png` | drift | T-1042 |
| `dark-fixture-oload` | grid · h | `624` | `150` | `shots/dark-fixture-oload-pair.png` | drift | T-1042 |
| `dark-fixture-oload` | metric · y | `218.54` | `142` | `shots/dark-fixture-oload-pair.png` | drift | T-1042 |
| `dark-fixture-oload` | metric · w | `406.81` | `308.25` | `shots/dark-fixture-oload-pair.png` | drift | T-1042 |
| `dark-fixture-oload` | metric · h | `222.0` | `150` | `shots/dark-fixture-oload-pair.png` | drift | T-1042 |
| `dark-fixture-oload` | metric · padding | `26px 28px` | `0px` | `shots/dark-fixture-oload-pair.png` | drift | T-1042 |
| `dark-fixture-oload` | metric · gap | `12px` | `0px` | `shots/dark-fixture-oload-pair.png` | drift | T-1042 |
| `dark-fixture-oload` | metric · background color | `rgb(22, 26, 31)` | `rgba(0, 0, 0, 0)` | `shots/dark-fixture-oload-pair.png` | drift | T-1042 |
| `dark-fixture-oload` | metric · border top | `1px solid rgba(255, 255, 255, 0.05)` | `none` | `shots/dark-fixture-oload-pair.png` | drift | T-1042 |
| `dark-fixture-oload` | metric · border bottom | `1px solid rgba(255, 255, 255, 0.05)` | `none` | `shots/dark-fixture-oload-pair.png` | drift | T-1042 |
| `dark-fixture-oload` | metric · box shadow | `rgba(255, 255, 255, 0.04) 0px 1px 0px 0px inset, rgba(0, 0, 0, 0.35) 0px 1px 2px 0px, rgba(0, 0, 0, 0.6) 0px 8px 20px -12px` | `none` | `shots/dark-fixture-oload-pair.png` | drift | T-1042 |
| `dark-fixture-oload` | metric · opacity | `0.986153` | `1` | `shots/dark-fixture-oload-pair.png` | drift | T-1042 |
| `dark-fixture-oload` | lower · y | `460.54` | `312` | `shots/dark-fixture-oload-pair.png` | drift | T-1042 |
| `dark-fixture-oload` | lower · w | `406.81` | `763.8` | `shots/dark-fixture-oload-pair.png` | drift | T-1042 |
| `dark-fixture-oload` | lower · h | `204` | `520` | `shots/dark-fixture-oload-pair.png` | drift | T-1042 |
| `dark-fixture-oload` | lower · padding | `26px 28px` | `0px` | `shots/dark-fixture-oload-pair.png` | drift | T-1042 |
| `dark-fixture-oload` | lower · gap | `12px` | `0px` | `shots/dark-fixture-oload-pair.png` | drift | T-1042 |
| `dark-fixture-oload` | lower · background color | `rgb(22, 26, 31)` | `rgba(0, 0, 0, 0)` | `shots/dark-fixture-oload-pair.png` | drift | T-1042 |
| `dark-fixture-oload` | lower · border top | `1px solid rgba(255, 255, 255, 0.05)` | `none` | `shots/dark-fixture-oload-pair.png` | drift | T-1042 |
| `dark-fixture-oload` | lower · border bottom | `1px solid rgba(255, 255, 255, 0.05)` | `none` | `shots/dark-fixture-oload-pair.png` | drift | T-1042 |
| `dark-fixture-oload` | lower · box shadow | `rgba(255, 255, 255, 0.04) 0px 1px 0px 0px inset, rgba(0, 0, 0, 0.35) 0px 1px 2px 0px, rgba(0, 0, 0, 0.6) 0px 8px 20px -12px` | `none` | `shots/dark-fixture-oload-pair.png` | drift | T-1042 |
| `dark-fixture-oload` | lower · opacity | `0.986153` | `1` | `shots/dark-fixture-oload-pair.png` | drift | T-1042 |
| `dark-fixture-oload` | side · x | `532.81` | `889.8` | `shots/dark-fixture-oload-pair.png` | drift | T-1042 |
| `dark-fixture-oload` | side · y | `218.54` | `312` | `shots/dark-fixture-oload-pair.png` | drift | T-1042 |
| `dark-fixture-oload` | side · w | `406.81` | `509.2` | `shots/dark-fixture-oload-pair.png` | drift | T-1042 |
| `dark-fixture-oload` | side · h | `366` | `320` | `shots/dark-fixture-oload-pair.png` | drift | T-1042 |
| `dark-fixture-oload` | side · padding | `26px 28px` | `0px` | `shots/dark-fixture-oload-pair.png` | drift | T-1042 |
| `dark-fixture-oload` | side · gap | `12px` | `0px` | `shots/dark-fixture-oload-pair.png` | drift | T-1042 |
| `dark-fixture-oload` | side · background color | `rgb(22, 26, 31)` | `rgba(0, 0, 0, 0)` | `shots/dark-fixture-oload-pair.png` | drift | T-1042 |
| `dark-fixture-oload` | side · border top | `1px solid rgba(255, 255, 255, 0.05)` | `none` | `shots/dark-fixture-oload-pair.png` | drift | T-1042 |
| `dark-fixture-oload` | side · border bottom | `1px solid rgba(255, 255, 255, 0.05)` | `none` | `shots/dark-fixture-oload-pair.png` | drift | T-1042 |
| `dark-fixture-oload` | side · box shadow | `rgba(255, 255, 255, 0.04) 0px 1px 0px 0px inset, rgba(0, 0, 0, 0.35) 0px 1px 2px 0px, rgba(0, 0, 0, 0.6) 0px 8px 20px -12px` | `none` | `shots/dark-fixture-oload-pair.png` | drift | T-1042 |
| `dark-fixture-oload` | side · opacity | `0.986153` | `1` | `shots/dark-fixture-oload-pair.png` | drift | T-1042 |
| `dark-fixture-oload` | Greeting | visible | skeleton | `shots/dark-fixture-oload-pair.png` | drift | T-1042 |
| `dark-fixture-oload` | Columns | three vertical stacks | four metrics then two panels | `shots/dark-fixture-oload-pair.png` | drift | T-1042 |
| `dark-fixture-oload` | Skeleton detail | multiple short lines per card | solid blocks | `shots/dark-fixture-oload-pair.png` | drift | T-1042 |
| `fixture-plock` | tabs · x | `344.75` | `321.5` | `shots/fixture-plock-pair.png` | drift | T-1038 |
| `fixture-plock` | tabs · w | `490.3` | `586.8` | `shots/fixture-plock-pair.png` | drift | T-1038 |
| `fixture-plock` | tabs · gap | `2px` | `0px` | `shots/fixture-plock-pair.png` | drift | T-1038 |
| `fixture-plock` | title · w | `332.88` | `1293` | `shots/fixture-plock-pair.png` | drift | T-1042 |
| `fixture-plock` | title · font weight | `500` | `400` | `shots/fixture-plock-pair.png` | drift | T-1042 |
| `fixture-plock` | card · y | `218.34` | `188.59` | `shots/fixture-plock-pair.png` | drift | T-1042 |
| `fixture-plock` | card · h | `425.28` | `338.98` | `shots/fixture-plock-pair.png` | drift | T-1042 |
| `fixture-plock` | state · y | `245.34` | `215.59` | `shots/fixture-plock-pair.png` | drift | T-1042 |
| `fixture-plock` | state · h | `371.28` | `284.98` | `shots/fixture-plock-pair.png` | drift | T-1042 |
| `fixture-plock` | tile · y | `309.34` | `279.59` | `shots/fixture-plock-pair.png` | drift | T-1042 |
| `fixture-plock` | icon · x | `738.5` | `738.7` | `shots/fixture-plock-pair.png` | drift | T-1042 |
| `fixture-plock` | icon · y | `327.34` | `297.79` | `shots/fixture-plock-pair.png` | drift | T-1042 |
| `fixture-plock` | icon · w | `28` | `27.6` | `shots/fixture-plock-pair.png` | drift | T-1042 |
| `fixture-plock` | icon · h | `28` | `27.6` | `shots/fixture-plock-pair.png` | drift | T-1042 |
| `fixture-plock` | icon · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/fixture-plock-pair.png` | drift | T-1042 |
| `fixture-plock` | icon · font size | `28px` | `14px` | `shots/fixture-plock-pair.png` | drift | T-1042 |
| `fixture-plock` | icon · line height | `28px` | `20.3px` | `shots/fixture-plock-pair.png` | drift | T-1042 |
| `fixture-plock` | heading · x | `592.39` | `615.89` | `shots/fixture-plock-pair.png` | drift | T-1042 |
| `fixture-plock` | heading · y | `389.34` | `359.59` | `shots/fixture-plock-pair.png` | drift | T-1042 |
| `fixture-plock` | heading · w | `320.2` | `273.2` | `shots/fixture-plock-pair.png` | drift | T-1042 |
| `fixture-plock` | body · y | `425.73` | `395.98` | `shots/fixture-plock-pair.png` | drift | T-1042 |
| `fixture-plock` | body · h | `60.89` | `40.59` | `shots/fixture-plock-pair.png` | drift | T-1042 |
| `fixture-plock` | Access request | Ask for access | no direct request workflow on seat gate | `shots/fixture-plock-pair.png` | not built yet | deferred |
| `fixture-plock` | Back | Back to overview | no CTA despite /overview route | `shots/fixture-plock-pair.png` | wiring-only | T-1042 |
| `fixture-plock` | Actions | Import CSV | absent | `shots/fixture-plock-pair.png` | drift | T-1042 |
| `fixture-plock` | Add person | visible | absent | `shots/fixture-plock-pair.png` | drift | T-1042 |
| `dark-fixture-plock` | tabs · x | `344.75` | `321.5` | `shots/dark-fixture-plock-pair.png` | drift | T-1038 |
| `dark-fixture-plock` | tabs · w | `490.3` | `586.8` | `shots/dark-fixture-plock-pair.png` | drift | T-1038 |
| `dark-fixture-plock` | tabs · gap | `2px` | `0px` | `shots/dark-fixture-plock-pair.png` | drift | T-1038 |
| `dark-fixture-plock` | title · w | `332.88` | `1293` | `shots/dark-fixture-plock-pair.png` | drift | T-1042 |
| `dark-fixture-plock` | title · font weight | `500` | `400` | `shots/dark-fixture-plock-pair.png` | drift | T-1042 |
| `dark-fixture-plock` | title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-fixture-plock-pair.png` | drift | T-1042 |
| `dark-fixture-plock` | card · y | `218.34` | `188.59` | `shots/dark-fixture-plock-pair.png` | drift | T-1042 |
| `dark-fixture-plock` | card · h | `425.28` | `338.98` | `shots/dark-fixture-plock-pair.png` | drift | T-1042 |
| `dark-fixture-plock` | state · y | `245.34` | `215.59` | `shots/dark-fixture-plock-pair.png` | drift | T-1042 |
| `dark-fixture-plock` | state · h | `371.28` | `284.98` | `shots/dark-fixture-plock-pair.png` | drift | T-1042 |
| `dark-fixture-plock` | tile · y | `309.34` | `279.59` | `shots/dark-fixture-plock-pair.png` | drift | T-1042 |
| `dark-fixture-plock` | icon · x | `738.5` | `738.7` | `shots/dark-fixture-plock-pair.png` | drift | T-1042 |
| `dark-fixture-plock` | icon · y | `327.34` | `297.79` | `shots/dark-fixture-plock-pair.png` | drift | T-1042 |
| `dark-fixture-plock` | icon · w | `28` | `27.6` | `shots/dark-fixture-plock-pair.png` | drift | T-1042 |
| `dark-fixture-plock` | icon · h | `28` | `27.6` | `shots/dark-fixture-plock-pair.png` | drift | T-1042 |
| `dark-fixture-plock` | icon · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/dark-fixture-plock-pair.png` | drift | T-1042 |
| `dark-fixture-plock` | icon · font size | `28px` | `14px` | `shots/dark-fixture-plock-pair.png` | drift | T-1042 |
| `dark-fixture-plock` | icon · line height | `28px` | `20.3px` | `shots/dark-fixture-plock-pair.png` | drift | T-1042 |
| `dark-fixture-plock` | heading · x | `592.39` | `615.89` | `shots/dark-fixture-plock-pair.png` | drift | T-1042 |
| `dark-fixture-plock` | heading · y | `389.34` | `359.59` | `shots/dark-fixture-plock-pair.png` | drift | T-1042 |
| `dark-fixture-plock` | heading · w | `320.2` | `273.2` | `shots/dark-fixture-plock-pair.png` | drift | T-1042 |
| `dark-fixture-plock` | heading · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-fixture-plock-pair.png` | drift | T-1042 |
| `dark-fixture-plock` | body · y | `425.73` | `395.98` | `shots/dark-fixture-plock-pair.png` | drift | T-1042 |
| `dark-fixture-plock` | body · h | `60.89` | `40.59` | `shots/dark-fixture-plock-pair.png` | drift | T-1042 |
| `dark-fixture-plock` | Access request | Ask for access | no direct request workflow on seat gate | `shots/dark-fixture-plock-pair.png` | not built yet | deferred |
| `dark-fixture-plock` | Back | Back to overview | no CTA despite /overview route | `shots/dark-fixture-plock-pair.png` | wiring-only | T-1042 |
| `dark-fixture-plock` | Actions | Import CSV | absent | `shots/dark-fixture-plock-pair.png` | drift | T-1042 |
| `dark-fixture-plock` | Add person | visible | absent | `shots/dark-fixture-plock-pair.png` | drift | T-1042 |
| `fixture-olock` | tabs · x | `344.75` | `321.5` | `shots/fixture-olock-pair.png` | drift | T-1038 |
| `fixture-olock` | tabs · w | `490.3` | `586.8` | `shots/fixture-olock-pair.png` | drift | T-1038 |
| `fixture-olock` | tabs · gap | `2px` | `0px` | `shots/fixture-olock-pair.png` | drift | T-1038 |
| `fixture-olock` | state · x | `135` | `106` | `shots/fixture-olock-pair.png` | drift | T-1042 |
| `fixture-olock` | state · y | `245.53` | `108` | `shots/fixture-olock-pair.png` | drift | T-1042 |
| `fixture-olock` | state · w | `1235` | `1293` | `shots/fixture-olock-pair.png` | drift | T-1042 |
| `fixture-olock` | state · h | `371.28` | `305.28` | `shots/fixture-olock-pair.png` | drift | T-1042 |
| `fixture-olock` | tile · y | `309.53` | `172` | `shots/fixture-olock-pair.png` | drift | T-1042 |
| `fixture-olock` | glyph · x | `738.5` | `738.7` | `shots/fixture-olock-pair.png` | drift | T-1042 |
| `fixture-olock` | glyph · y | `327.53` | `190.2` | `shots/fixture-olock-pair.png` | drift | T-1042 |
| `fixture-olock` | glyph · w | `28` | `27.6` | `shots/fixture-olock-pair.png` | drift | T-1042 |
| `fixture-olock` | glyph · h | `28.0` | `27.6` | `shots/fixture-olock-pair.png` | drift | T-1042 |
| `fixture-olock` | glyph · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/fixture-olock-pair.png` | drift | T-1042 |
| `fixture-olock` | glyph · font size | `28px` | `14px` | `shots/fixture-olock-pair.png` | drift | T-1042 |
| `fixture-olock` | glyph · line height | `28px` | `20.3px` | `shots/fixture-olock-pair.png` | drift | T-1042 |
| `fixture-olock` | heading · y | `389.53` | `252` | `shots/fixture-olock-pair.png` | drift | T-1042 |
| `fixture-olock` | body · y | `425.92` | `288.39` | `shots/fixture-olock-pair.png` | drift | T-1042 |
| `fixture-olock` | Page header | retained | absent | `shots/fixture-olock-pair.png` | drift | T-1042 |
| `fixture-olock` | Panel | card container | standalone state | `shots/fixture-olock-pair.png` | drift | T-1042 |
| `fixture-olock` | Switch | Switch church | no multi-plant chooser in access gate | `shots/fixture-olock-pair.png` | not built yet | deferred |
| `fixture-olock` | Account fallback | alternate sign-in CTA | missing despite `SessionActions`.`signOut` and /signin | `shots/fixture-olock-pair.png` | wiring-only | T-1042 |
| `dark-fixture-olock` | tabs · x | `344.75` | `321.5` | `shots/dark-fixture-olock-pair.png` | drift | T-1038 |
| `dark-fixture-olock` | tabs · w | `490.3` | `586.8` | `shots/dark-fixture-olock-pair.png` | drift | T-1038 |
| `dark-fixture-olock` | tabs · gap | `2px` | `0px` | `shots/dark-fixture-olock-pair.png` | drift | T-1038 |
| `dark-fixture-olock` | state · x | `135` | `106` | `shots/dark-fixture-olock-pair.png` | drift | T-1042 |
| `dark-fixture-olock` | state · y | `245.61` | `108` | `shots/dark-fixture-olock-pair.png` | drift | T-1042 |
| `dark-fixture-olock` | state · w | `1235` | `1293` | `shots/dark-fixture-olock-pair.png` | drift | T-1042 |
| `dark-fixture-olock` | state · h | `371.28` | `305.28` | `shots/dark-fixture-olock-pair.png` | drift | T-1042 |
| `dark-fixture-olock` | tile · y | `309.61` | `172` | `shots/dark-fixture-olock-pair.png` | drift | T-1042 |
| `dark-fixture-olock` | glyph · x | `738.5` | `738.7` | `shots/dark-fixture-olock-pair.png` | drift | T-1042 |
| `dark-fixture-olock` | glyph · y | `327.61` | `190.2` | `shots/dark-fixture-olock-pair.png` | drift | T-1042 |
| `dark-fixture-olock` | glyph · w | `28` | `27.6` | `shots/dark-fixture-olock-pair.png` | drift | T-1042 |
| `dark-fixture-olock` | glyph · h | `28.0` | `27.6` | `shots/dark-fixture-olock-pair.png` | drift | T-1042 |
| `dark-fixture-olock` | glyph · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/dark-fixture-olock-pair.png` | drift | T-1042 |
| `dark-fixture-olock` | glyph · font size | `28px` | `14px` | `shots/dark-fixture-olock-pair.png` | drift | T-1042 |
| `dark-fixture-olock` | glyph · line height | `28px` | `20.3px` | `shots/dark-fixture-olock-pair.png` | drift | T-1042 |
| `dark-fixture-olock` | heading · y | `389.61` | `252` | `shots/dark-fixture-olock-pair.png` | drift | T-1042 |
| `dark-fixture-olock` | heading · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-fixture-olock-pair.png` | drift | T-1042 |
| `dark-fixture-olock` | body · y | `426.0` | `288.39` | `shots/dark-fixture-olock-pair.png` | drift | T-1042 |
| `dark-fixture-olock` | Page header | retained | absent | `shots/dark-fixture-olock-pair.png` | drift | T-1042 |
| `dark-fixture-olock` | Panel | card container | standalone state | `shots/dark-fixture-olock-pair.png` | drift | T-1042 |
| `dark-fixture-olock` | Switch | Switch church | no multi-plant chooser in access gate | `shots/dark-fixture-olock-pair.png` | not built yet | deferred |
| `dark-fixture-olock` | Account fallback | alternate sign-in CTA | missing despite `SessionActions`.`signOut` and /signin | `shots/dark-fixture-olock-pair.png` | wiring-only | T-1042 |
| `fixture-frame` | tabs · x | `344.75` | `321.5` | `shots/fixture-frame-pair.png` | drift | T-1038 |
| `fixture-frame` | tabs · w | `490.3` | `586.8` | `shots/fixture-frame-pair.png` | drift | T-1038 |
| `fixture-frame` | tabs · gap | `2px` | `0px` | `shots/fixture-frame-pair.png` | drift | T-1038 |
| `fixture-frame` | card · y | `218.54` | `108` | `shots/fixture-frame-pair.png` | drift | T-1042 |
| `fixture-frame` | card · h | `438.38` | `436.98` | `shots/fixture-frame-pair.png` | drift | T-1042 |
| `fixture-frame` | card · opacity | `0.986121` | `1` | `shots/fixture-frame-pair.png` | drift | T-1042 |
| `fixture-frame` | state · y | `245.54` | `135` | `shots/fixture-frame-pair.png` | drift | T-1042 |
| `fixture-frame` | state · h | `384.38` | `382.98` | `shots/fixture-frame-pair.png` | drift | T-1042 |
| `fixture-frame` | tile · y | `309.54` | `199` | `shots/fixture-frame-pair.png` | drift | T-1042 |
| `fixture-frame` | icon · x | `738.5` | `738.7` | `shots/fixture-frame-pair.png` | drift | T-1042 |
| `fixture-frame` | icon · y | `327.54` | `217.2` | `shots/fixture-frame-pair.png` | drift | T-1042 |
| `fixture-frame` | icon · w | `28` | `27.6` | `shots/fixture-frame-pair.png` | drift | T-1042 |
| `fixture-frame` | icon · h | `28` | `27.6` | `shots/fixture-frame-pair.png` | drift | T-1042 |
| `fixture-frame` | icon · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/fixture-frame-pair.png` | drift | T-1042 |
| `fixture-frame` | icon · font size | `28px` | `14px` | `shots/fixture-frame-pair.png` | drift | T-1042 |
| `fixture-frame` | icon · line height | `28px` | `20.3px` | `shots/fixture-frame-pair.png` | drift | T-1042 |
| `fixture-frame` | title · x | `601.47` | `644.61` | `shots/fixture-frame-pair.png` | drift | T-1042 |
| `fixture-frame` | title · y | `389.54` | `279` | `shots/fixture-frame-pair.png` | drift | T-1042 |
| `fixture-frame` | title · w | `302.06` | `215.77` | `shots/fixture-frame-pair.png` | drift | T-1042 |
| `fixture-frame` | body · y | `425.93` | `315.39` | `shots/fixture-frame-pair.png` | drift | T-1042 |
| `fixture-frame` | retry · x | `614.12` | `639.11` | `shots/fixture-frame-pair.png` | drift | T-1042 |
| `fixture-frame` | retry · y | `488.52` | `377.98` | `shots/fixture-frame-pair.png` | drift | T-1042 |
| `fixture-frame` | retry · w | `125.72` | `99.72` | `shots/fixture-frame-pair.png` | drift | T-1042 |
| `fixture-frame` | Page subtitle | retained | absent in boundary | `shots/fixture-frame-pair.png` | drift | T-1042 |
| `fixture-frame` | Retry glyph | refresh | text only | `shots/fixture-frame-pair.png` | drift | T-1042 |
| `fixture-frame` | Report shortcut | secondary button | absent despite shell Send feedback opener (`FeedbackDialog`) | `shots/fixture-frame-pair.png` | wiring-only | T-1042 |
| `fixture-frame` | Header | personalized dashboard heading | no page header | `shots/fixture-frame-pair.png` | drift | T-1042 |
| `fixture-frame` | Recovery | last loaded information | digest reference instead | `shots/fixture-frame-pair.png` | drift | T-1042 |
| `fixture-frame` | Secondary action | Report a problem | Go to home | `shots/fixture-frame-pair.png` | drift | T-1042 |
| `dark-fixture-frame` | tabs · x | `344.75` | `321.5` | `shots/dark-fixture-frame-pair.png` | drift | T-1038 |
| `dark-fixture-frame` | tabs · w | `490.3` | `586.8` | `shots/dark-fixture-frame-pair.png` | drift | T-1038 |
| `dark-fixture-frame` | tabs · gap | `2px` | `0px` | `shots/dark-fixture-frame-pair.png` | drift | T-1038 |
| `dark-fixture-frame` | card · y | `218.57` | `108` | `shots/dark-fixture-frame-pair.png` | drift | T-1042 |
| `dark-fixture-frame` | card · h | `438.38` | `436.98` | `shots/dark-fixture-frame-pair.png` | drift | T-1042 |
| `dark-fixture-frame` | card · opacity | `0.983918` | `1` | `shots/dark-fixture-frame-pair.png` | drift | T-1042 |
| `dark-fixture-frame` | state · y | `245.57` | `135` | `shots/dark-fixture-frame-pair.png` | drift | T-1042 |
| `dark-fixture-frame` | state · h | `384.38` | `382.98` | `shots/dark-fixture-frame-pair.png` | drift | T-1042 |
| `dark-fixture-frame` | tile · y | `309.57` | `199` | `shots/dark-fixture-frame-pair.png` | drift | T-1042 |
| `dark-fixture-frame` | icon · x | `738.5` | `738.7` | `shots/dark-fixture-frame-pair.png` | drift | T-1042 |
| `dark-fixture-frame` | icon · y | `327.57` | `217.2` | `shots/dark-fixture-frame-pair.png` | drift | T-1042 |
| `dark-fixture-frame` | icon · w | `28` | `27.6` | `shots/dark-fixture-frame-pair.png` | drift | T-1042 |
| `dark-fixture-frame` | icon · h | `28` | `27.6` | `shots/dark-fixture-frame-pair.png` | drift | T-1042 |
| `dark-fixture-frame` | icon · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/dark-fixture-frame-pair.png` | drift | T-1042 |
| `dark-fixture-frame` | icon · font size | `28px` | `14px` | `shots/dark-fixture-frame-pair.png` | drift | T-1042 |
| `dark-fixture-frame` | icon · line height | `28px` | `20.3px` | `shots/dark-fixture-frame-pair.png` | drift | T-1042 |
| `dark-fixture-frame` | title · x | `601.47` | `644.61` | `shots/dark-fixture-frame-pair.png` | drift | T-1042 |
| `dark-fixture-frame` | title · y | `389.57` | `279` | `shots/dark-fixture-frame-pair.png` | drift | T-1042 |
| `dark-fixture-frame` | title · w | `302.06` | `215.77` | `shots/dark-fixture-frame-pair.png` | drift | T-1042 |
| `dark-fixture-frame` | title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-fixture-frame-pair.png` | drift | T-1042 |
| `dark-fixture-frame` | body · y | `425.96` | `315.39` | `shots/dark-fixture-frame-pair.png` | drift | T-1042 |
| `dark-fixture-frame` | retry · x | `614.12` | `639.11` | `shots/dark-fixture-frame-pair.png` | drift | T-1042 |
| `dark-fixture-frame` | retry · y | `488.55` | `377.98` | `shots/dark-fixture-frame-pair.png` | drift | T-1042 |
| `dark-fixture-frame` | retry · w | `125.72` | `99.72` | `shots/dark-fixture-frame-pair.png` | drift | T-1042 |
| `dark-fixture-frame` | Page subtitle | retained | absent in boundary | `shots/dark-fixture-frame-pair.png` | drift | T-1042 |
| `dark-fixture-frame` | Retry glyph | refresh | text only | `shots/dark-fixture-frame-pair.png` | drift | T-1042 |
| `dark-fixture-frame` | Report shortcut | secondary button | absent despite shell Send feedback opener (`FeedbackDialog`) | `shots/dark-fixture-frame-pair.png` | wiring-only | T-1042 |
| `dark-fixture-frame` | Header | personalized dashboard heading | no page header | `shots/dark-fixture-frame-pair.png` | drift | T-1042 |
| `dark-fixture-frame` | Recovery | last loaded information | digest reference instead | `shots/dark-fixture-frame-pair.png` | drift | T-1042 |
| `dark-fixture-frame` | Secondary action | Report a problem | Go to home | `shots/dark-fixture-frame-pair.png` | drift | T-1042 |
| `owner-settings` | canvas · h | `1739.17` | `900` | `shots/owner-settings-pair.png` | drift | T-1037 |
| `owner-settings` | logo · gap | `12px` | `0px` | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | tabs · x | `344.75` | `321.47` | `shots/owner-settings-pair.png` | drift | T-1038 |
| `owner-settings` | tabs · w | `490.3` | `586.86` | `shots/owner-settings-pair.png` | drift | T-1038 |
| `owner-settings` | tabs · gap | `2px` | `0px` | `shots/owner-settings-pair.png` | drift | T-1038 |
| `owner-settings` | overview · x | `352.75` | `329.47` | `shots/owner-settings-pair.png` | drift | T-1038 |
| `owner-settings` | overview · w | `90.36` | `90.39` | `shots/owner-settings-pair.png` | drift | T-1038 |
| `owner-settings` | overview · background color | `rgb(24, 29, 25)` | `rgba(0, 0, 0, 0)` | `shots/owner-settings-pair.png` | drift | T-1038 |
| `owner-settings` | overview · box shadow | `rgba(24, 29, 25, 0.14) 0px 1px 2px 0px, rgba(24, 29, 25, 0.16) 0px 2px 5px -2px` | `none` | `shots/owner-settings-pair.png` | drift | T-1038 |
| `owner-settings` | overview · line height | `21.75px` | `18px` | `shots/owner-settings-pair.png` | drift | T-1038 |
| `owner-settings` | overview · color | `rgb(255, 255, 255)` | `rgb(52, 56, 67)` | `shots/owner-settings-pair.png` | drift | T-1038 |
| `owner-settings` | people · x | `445.11` | `421.86` | `shots/owner-settings-pair.png` | drift | T-1038 |
| `owner-settings` | people · w | `72.97` | `72.94` | `shots/owner-settings-pair.png` | drift | T-1038 |
| `owner-settings` | people · line height | `21.75px` | `18px` | `shots/owner-settings-pair.png` | drift | T-1038 |
| `owner-settings` | meetings · x | `520.08` | `496.8` | `shots/owner-settings-pair.png` | drift | T-1038 |
| `owner-settings` | meetings · w | `89.38` | `89.39` | `shots/owner-settings-pair.png` | drift | T-1038 |
| `owner-settings` | meetings · line height | `21.75px` | `18px` | `shots/owner-settings-pair.png` | drift | T-1038 |
| `owner-settings` | tasks · x | `611.45` | `684.67` | `shots/owner-settings-pair.png` | drift | T-1038 |
| `owner-settings` | tasks · line height | `21.75px` | `18px` | `shots/owner-settings-pair.png` | drift | T-1038 |
| `owner-settings` | ministries · x | `677.11` | `750.33` | `shots/owner-settings-pair.png` | drift | T-1038 |
| `owner-settings` | ministries · w | `92.67` | `92.72` | `shots/owner-settings-pair.png` | drift | T-1038 |
| `owner-settings` | ministries · line height | `21.75px` | `18px` | `shots/owner-settings-pair.png` | drift | T-1038 |
| `owner-settings` | wiki · x | `771.78` | `845.05` | `shots/owner-settings-pair.png` | drift | T-1038 |
| `owner-settings` | wiki · w | `55.27` | `55.28` | `shots/owner-settings-pair.png` | drift | T-1038 |
| `owner-settings` | wiki · line height | `21.75px` | `18px` | `shots/owner-settings-pair.png` | drift | T-1038 |
| `owner-settings` | utilities · x | `968.69` | `1018.69` | `shots/owner-settings-pair.png` | drift | T-1038 |
| `owner-settings` | utilities · w | `227.52` | `177.52` | `shots/owner-settings-pair.png` | drift | T-1038 |
| `owner-settings` | sections · y | `325` | `344.5` | `shots/owner-settings-pair.png` | drift | T-1038 |
| `owner-settings` | sections · h | `222` | `170` | `shots/owner-settings-pair.png` | drift | T-1038 |
| `owner-settings` | scrim · padding | `40px` | `0px` | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | scrim · background color | `rgba(24, 29, 25, 0.32)` | `oklab(0.224023 -0.00936822 0.00514576 / 0.28)` | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | panel · box shadow | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px, rgba(255, 255, 255, 0.85) 0px 0px 0px 1px inset` | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px` | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | church · outline | `none` | `2px solid rgb(28, 91, 181)` | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | seats · y | `207.89` | `251.89` | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | notifications · y | `251.89` | `295.89` | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | sharing · y | `295.89` | `339.89` | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | account · y | `339.89` | `427.89` | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | note · y | `753.22` | `756` | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | note · h | `34.78` | `32` | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | note · line height | `17.4px` | `16px` | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | close · x | `1166.5` | `1170.5` | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | close · padding | `1px 6px` | `0px` | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | title · x | `464.5` | `460.5` | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | title · y | `116` | `112` | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | title · w | `736` | `160.33` | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | title · h | `37.69` | `36` | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | title · line height | `37.7px` | `29.9px` | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | subtitle · x | `464.5` | `460.5` | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | subtitle · y | `161.69` | `149.89` | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | subtitle · w | `736` | `644` | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | subtitle · color | `rgb(77, 83, 97)` | `rgb(102, 108, 120)` | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | first row · y | `205.98` | `194.19` | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | first row · w | `736` | `721` | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | first row · h | `80` | `86` | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | label · y | `223.98` | `212.19` | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | hint · y | `248.28` | `236.48` | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | name · y | `223.98` | `218.19` | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | name · w | `492` | `477` | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | text · y | `234.83` | `218.19` | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | text · w | `464` | `449` | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | text · h | `22.3` | `44` | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | text · padding | `1px 2px` | `0px` | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | cancel · x | `1064.2` | `1064.19` | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | save · x | `1143.2` | `1143.19` | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | save · w | `69.3` | `69.31` | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | save · opacity | `1` | `0.45` | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | footer · y | `737` | `738` | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | footer · h | `73` | `72` | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | footer · background color | `rgb(250, 251, 252)` | `rgba(0, 0, 0, 0)` | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | footer · border top | `1px solid rgba(22, 30, 46, 0.075)` | `none` | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | Top tab sequence | Meetings then Tasks | Messages inserted after Meetings | `shots/owner-settings-pair.png` | drift | T-1038 |
| `owner-settings` | Utility search | magnifier before bell | no magnifier for this viewer | `shots/owner-settings-pair.png` | drift | T-1038 |
| `owner-settings` | Left group order | Intelligence before Launch | Launch before Intelligence | `shots/owner-settings-pair.png` | drift | T-1038 |
| `owner-settings` | Sidebar icons | Hugeicons font | SVG paths in icon wrapper | `shots/owner-settings-pair.png` | drift | T-1038 |
| `owner-settings` | Profile disclosure | prototype glyph | SVG chevron | `shots/owner-settings-pair.png` | drift | T-1038 |
| `owner-settings` | Sidebar slot 2 | Seats | Brand kit inserted | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | Sidebar before account | Sharing directly above | Wiki sources inserted | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | Secondary header action | none | Guide beside close | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | Dismiss icon | font cross | SVG cross | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | Changes indicator | amber unsaved dot and discard hint | clean state starts without amber warning | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | Backdrop content | Overview cards behind scrim | direct route leaves blank workspace | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | Current section outline | raised white tab only | keyboard focus stroke also visible | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | Area label | Area | Address | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | First address field | planting area | street | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | City | paired with area | below street | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | Region field | no state field in row | state or province | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | Country | absent | separate control | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | Lead planter | absent | readout before address | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | Reporting region | absent | region chooser | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | Attestation | dated inline area badge | no badge in profile | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | Time zone | visible select | Change time zone below address | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | Inactive threshold | four segmented choices | numeric days below fold | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | Warning threshold | absent | extra numeric input | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | Digest delivery | time and cadence on one row | off, daily, weekly and weekday controls below fold | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | Danger zone | absent | owner deletion action at bottom | `shots/owner-settings-pair.png` | drift | T-1042 |
| `owner-settings` | Save | active against dirty example | disabled before editing | `shots/owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | canvas · h | `1739.17` | `900` | `shots/dark-owner-settings-pair.png` | drift | T-1037 |
| `dark-owner-settings` | logo · gap | `12px` | `0px` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | tabs · x | `344.75` | `321.47` | `shots/dark-owner-settings-pair.png` | drift | T-1038 |
| `dark-owner-settings` | tabs · w | `490.3` | `586.86` | `shots/dark-owner-settings-pair.png` | drift | T-1038 |
| `dark-owner-settings` | tabs · gap | `2px` | `0px` | `shots/dark-owner-settings-pair.png` | drift | T-1038 |
| `dark-owner-settings` | overview · x | `352.75` | `329.47` | `shots/dark-owner-settings-pair.png` | drift | T-1038 |
| `dark-owner-settings` | overview · w | `90.36` | `90.39` | `shots/dark-owner-settings-pair.png` | drift | T-1038 |
| `dark-owner-settings` | overview · background color | `rgb(238, 240, 244)` | `rgba(0, 0, 0, 0)` | `shots/dark-owner-settings-pair.png` | drift | T-1038 |
| `dark-owner-settings` | overview · box shadow | `rgba(0, 0, 0, 0.45) 0px 1px 2px 0px, rgba(0, 0, 0, 0.4) 0px 2px 5px -2px` | `none` | `shots/dark-owner-settings-pair.png` | drift | T-1038 |
| `dark-owner-settings` | overview · line height | `21.75px` | `18px` | `shots/dark-owner-settings-pair.png` | drift | T-1038 |
| `dark-owner-settings` | overview · color | `rgb(17, 19, 24)` | `rgb(205, 210, 218)` | `shots/dark-owner-settings-pair.png` | drift | T-1038 |
| `dark-owner-settings` | people · x | `445.11` | `421.86` | `shots/dark-owner-settings-pair.png` | drift | T-1038 |
| `dark-owner-settings` | people · w | `72.97` | `72.94` | `shots/dark-owner-settings-pair.png` | drift | T-1038 |
| `dark-owner-settings` | people · line height | `21.75px` | `18px` | `shots/dark-owner-settings-pair.png` | drift | T-1038 |
| `dark-owner-settings` | meetings · x | `520.08` | `496.8` | `shots/dark-owner-settings-pair.png` | drift | T-1038 |
| `dark-owner-settings` | meetings · w | `89.38` | `89.39` | `shots/dark-owner-settings-pair.png` | drift | T-1038 |
| `dark-owner-settings` | meetings · line height | `21.75px` | `18px` | `shots/dark-owner-settings-pair.png` | drift | T-1038 |
| `dark-owner-settings` | tasks · x | `611.45` | `684.67` | `shots/dark-owner-settings-pair.png` | drift | T-1038 |
| `dark-owner-settings` | tasks · line height | `21.75px` | `18px` | `shots/dark-owner-settings-pair.png` | drift | T-1038 |
| `dark-owner-settings` | ministries · x | `677.11` | `750.33` | `shots/dark-owner-settings-pair.png` | drift | T-1038 |
| `dark-owner-settings` | ministries · w | `92.67` | `92.72` | `shots/dark-owner-settings-pair.png` | drift | T-1038 |
| `dark-owner-settings` | ministries · line height | `21.75px` | `18px` | `shots/dark-owner-settings-pair.png` | drift | T-1038 |
| `dark-owner-settings` | wiki · x | `771.78` | `845.05` | `shots/dark-owner-settings-pair.png` | drift | T-1038 |
| `dark-owner-settings` | wiki · w | `55.27` | `55.28` | `shots/dark-owner-settings-pair.png` | drift | T-1038 |
| `dark-owner-settings` | wiki · line height | `21.75px` | `18px` | `shots/dark-owner-settings-pair.png` | drift | T-1038 |
| `dark-owner-settings` | utilities · x | `968.69` | `1018.69` | `shots/dark-owner-settings-pair.png` | drift | T-1038 |
| `dark-owner-settings` | utilities · w | `227.52` | `177.52` | `shots/dark-owner-settings-pair.png` | drift | T-1038 |
| `dark-owner-settings` | sections · y | `325` | `344.5` | `shots/dark-owner-settings-pair.png` | drift | T-1038 |
| `dark-owner-settings` | sections · h | `222` | `170` | `shots/dark-owner-settings-pair.png` | drift | T-1038 |
| `dark-owner-settings` | scrim · padding | `40px` | `0px` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | scrim · background color | `rgba(24, 29, 25, 0.32)` | `oklab(0.224023 -0.00936822 0.00514576 / 0.28)` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | panel · box shadow | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px, rgba(255, 255, 255, 0.05) 0px 0px 0px 1px inset` | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | heading · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | church · outline | `none` | `2px solid rgb(169, 207, 255)` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | seats · y | `207.89` | `251.89` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | notifications · y | `251.89` | `295.89` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | sharing · y | `295.89` | `339.89` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | account · y | `339.89` | `427.89` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | note · y | `753.22` | `756` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | note · h | `34.78` | `32` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | note · line height | `17.4px` | `16px` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | close · x | `1166.5` | `1170.5` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | close · padding | `1px 6px` | `0px` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | title · x | `464.5` | `460.5` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | title · y | `116` | `112` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | title · w | `736` | `160.33` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | title · h | `37.69` | `36` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | title · line height | `37.7px` | `29.9px` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | subtitle · x | `464.5` | `460.5` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | subtitle · y | `161.69` | `149.89` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | subtitle · w | `736` | `644` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | subtitle · color | `rgb(177, 183, 194)` | `rgb(138, 145, 158)` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | first row · y | `205.98` | `194.19` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | first row · w | `736` | `721` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | first row · h | `80` | `86` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | first row · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | label · y | `223.98` | `212.19` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | label · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | hint · y | `248.28` | `236.48` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | name · y | `223.98` | `218.19` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | name · w | `492` | `477` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | text · y | `234.83` | `218.19` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | text · w | `464` | `449` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | text · h | `22.3` | `44` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | text · padding | `1px 2px` | `0px` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | cancel · x | `1064.2` | `1064.19` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | save · x | `1143.2` | `1143.19` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | save · w | `69.3` | `69.31` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | save · opacity | `1` | `0.45` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | footer · y | `737` | `738` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | footer · h | `73` | `72` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | footer · background color | `rgb(22, 26, 31)` | `rgba(0, 0, 0, 0)` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | footer · border top | `1px solid rgba(255, 255, 255, 0.07)` | `none` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | footer · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | Top tab sequence | Meetings then Tasks | Messages inserted after Meetings | `shots/dark-owner-settings-pair.png` | drift | T-1038 |
| `dark-owner-settings` | Utility search | magnifier before bell | no magnifier for this viewer | `shots/dark-owner-settings-pair.png` | drift | T-1038 |
| `dark-owner-settings` | Left group order | Intelligence before Launch | Launch before Intelligence | `shots/dark-owner-settings-pair.png` | drift | T-1038 |
| `dark-owner-settings` | Sidebar icons | Hugeicons font | SVG paths in icon wrapper | `shots/dark-owner-settings-pair.png` | drift | T-1038 |
| `dark-owner-settings` | Profile disclosure | prototype glyph | SVG chevron | `shots/dark-owner-settings-pair.png` | drift | T-1038 |
| `dark-owner-settings` | Sidebar slot 2 | Seats | Brand kit inserted | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | Sidebar before account | Sharing directly above | Wiki sources inserted | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | Secondary header action | none | Guide beside close | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | Dismiss icon | font cross | SVG cross | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | Changes indicator | amber unsaved dot and discard hint | clean state starts without amber warning | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | Backdrop content | Overview cards behind scrim | direct route leaves blank workspace | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | Current section outline | raised white tab only | keyboard focus stroke also visible | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | Area label | Area | Address | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | First address field | planting area | street | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | City | paired with area | below street | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | Region field | no state field in row | state or province | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | Country | absent | separate control | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | Lead planter | absent | readout before address | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | Reporting region | absent | region chooser | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | Attestation | dated inline area badge | no badge in profile | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | Time zone | visible select | Change time zone below address | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | Inactive threshold | four segmented choices | numeric days below fold | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | Warning threshold | absent | extra numeric input | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | Digest delivery | time and cadence on one row | off, daily, weekly and weekday controls below fold | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | Danger zone | absent | owner deletion action at bottom | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `dark-owner-settings` | Save | active against dirty example | disabled before editing | `shots/dark-owner-settings-pair.png` | drift | T-1042 |
| `admin-church` | canvas · h | `1739.17` | `900` | `shots/admin-church-pair.png` | drift | T-1037 |
| `admin-church` | logo · gap | `12px` | `0px` | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | tabs · x | `344.75` | `332.05` | `shots/admin-church-pair.png` | drift | T-1038 |
| `admin-church` | tabs · w | `490.3` | `586.86` | `shots/admin-church-pair.png` | drift | T-1038 |
| `admin-church` | tabs · gap | `2px` | `0px` | `shots/admin-church-pair.png` | drift | T-1038 |
| `admin-church` | overview · x | `352.75` | `340.05` | `shots/admin-church-pair.png` | drift | T-1038 |
| `admin-church` | overview · w | `90.36` | `90.39` | `shots/admin-church-pair.png` | drift | T-1038 |
| `admin-church` | overview · background color | `rgb(24, 29, 25)` | `rgba(0, 0, 0, 0)` | `shots/admin-church-pair.png` | drift | T-1038 |
| `admin-church` | overview · box shadow | `rgba(24, 29, 25, 0.14) 0px 1px 2px 0px, rgba(24, 29, 25, 0.16) 0px 2px 5px -2px` | `none` | `shots/admin-church-pair.png` | drift | T-1038 |
| `admin-church` | overview · line height | `21.75px` | `18px` | `shots/admin-church-pair.png` | drift | T-1038 |
| `admin-church` | overview · color | `rgb(255, 255, 255)` | `rgb(52, 56, 67)` | `shots/admin-church-pair.png` | drift | T-1038 |
| `admin-church` | people · x | `445.11` | `432.44` | `shots/admin-church-pair.png` | drift | T-1038 |
| `admin-church` | people · w | `72.97` | `72.94` | `shots/admin-church-pair.png` | drift | T-1038 |
| `admin-church` | people · line height | `21.75px` | `18px` | `shots/admin-church-pair.png` | drift | T-1038 |
| `admin-church` | meetings · x | `520.08` | `507.38` | `shots/admin-church-pair.png` | drift | T-1038 |
| `admin-church` | meetings · w | `89.38` | `89.39` | `shots/admin-church-pair.png` | drift | T-1038 |
| `admin-church` | meetings · line height | `21.75px` | `18px` | `shots/admin-church-pair.png` | drift | T-1038 |
| `admin-church` | tasks · x | `611.45` | `695.25` | `shots/admin-church-pair.png` | drift | T-1038 |
| `admin-church` | tasks · line height | `21.75px` | `18px` | `shots/admin-church-pair.png` | drift | T-1038 |
| `admin-church` | ministries · x | `677.11` | `760.91` | `shots/admin-church-pair.png` | drift | T-1038 |
| `admin-church` | ministries · w | `92.67` | `92.72` | `shots/admin-church-pair.png` | drift | T-1038 |
| `admin-church` | ministries · line height | `21.75px` | `18px` | `shots/admin-church-pair.png` | drift | T-1038 |
| `admin-church` | wiki · x | `771.78` | `855.62` | `shots/admin-church-pair.png` | drift | T-1038 |
| `admin-church` | wiki · w | `55.27` | `55.28` | `shots/admin-church-pair.png` | drift | T-1038 |
| `admin-church` | wiki · line height | `21.75px` | `18px` | `shots/admin-church-pair.png` | drift | T-1038 |
| `admin-church` | utilities · x | `968.69` | `1039.83` | `shots/admin-church-pair.png` | drift | T-1038 |
| `admin-church` | utilities · w | `227.52` | `177.52` | `shots/admin-church-pair.png` | drift | T-1038 |
| `admin-church` | sections · y | `325` | `344.5` | `shots/admin-church-pair.png` | drift | T-1038 |
| `admin-church` | sections · h | `222` | `170` | `shots/admin-church-pair.png` | drift | T-1038 |
| `admin-church` | scrim · padding | `40px` | `0px` | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | scrim · background color | `rgba(24, 29, 25, 0.32)` | `oklab(0.224023 -0.00936822 0.00514576 / 0.28)` | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | panel · box shadow | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px, rgba(255, 255, 255, 0.85) 0px 0px 0px 1px inset` | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px` | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | church · outline | `none` | `2px solid rgb(28, 91, 181)` | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | seats · y | `207.89` | `251.89` | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | notifications · y | `251.89` | `295.89` | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | sharing · y | `295.89` | `339.89` | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | account · y | `339.89` | `427.89` | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | note · y | `753.22` | `756` | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | note · h | `34.78` | `32` | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | note · line height | `17.4px` | `16px` | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | close · x | `1166.5` | `1170.5` | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | close · padding | `1px 6px` | `0px` | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | title · x | `464.5` | `460.5` | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | title · y | `116` | `112` | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | title · w | `736` | `160.33` | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | title · h | `37.69` | `36` | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | title · line height | `37.7px` | `29.9px` | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | subtitle · x | `464.5` | `460.5` | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | subtitle · y | `161.69` | `149.89` | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | subtitle · w | `736` | `644` | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | subtitle · color | `rgb(77, 83, 97)` | `rgb(102, 108, 120)` | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | first row · y | `205.98` | `194.19` | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | first row · w | `736` | `721` | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | first row · h | `80` | `86` | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | label · y | `223.98` | `212.19` | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | hint · y | `248.28` | `236.48` | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | name · y | `223.98` | `218.19` | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | name · w | `492` | `477` | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | text · y | `234.83` | `218.19` | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | text · w | `464` | `449` | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | text · h | `22.3` | `44` | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | text · padding | `1px 2px` | `0px` | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | cancel · x | `1064.2` | `1064.19` | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | save · x | `1143.2` | `1143.19` | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | save · w | `69.3` | `69.31` | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | save · opacity | `1` | `0.45` | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | footer · y | `737` | `738` | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | footer · h | `73` | `72` | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | footer · background color | `rgb(250, 251, 252)` | `rgba(0, 0, 0, 0)` | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | footer · border top | `1px solid rgba(22, 30, 46, 0.075)` | `none` | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | Top tab sequence | Meetings then Tasks | Messages inserted after Meetings | `shots/admin-church-pair.png` | drift | T-1038 |
| `admin-church` | Utility search | magnifier before bell | no magnifier for this viewer | `shots/admin-church-pair.png` | drift | T-1038 |
| `admin-church` | Left group order | Intelligence before Launch | Launch before Intelligence | `shots/admin-church-pair.png` | drift | T-1038 |
| `admin-church` | Sidebar icons | Hugeicons font | SVG paths in icon wrapper | `shots/admin-church-pair.png` | drift | T-1038 |
| `admin-church` | Profile disclosure | prototype glyph | SVG chevron | `shots/admin-church-pair.png` | drift | T-1038 |
| `admin-church` | Sidebar slot 2 | Seats | Brand kit inserted | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | Sidebar before account | Sharing directly above | Wiki sources inserted | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | Secondary header action | none | Guide beside close | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | Dismiss icon | font cross | SVG cross | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | Changes indicator | amber unsaved dot and discard hint | clean state starts without amber warning | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | Backdrop content | Overview cards behind scrim | direct route leaves blank workspace | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | Current section outline | raised white tab only | keyboard focus stroke also visible | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | Area label | Area | Address | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | First address field | planting area | street | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | City | paired with area | below street | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | Region field | no state field in row | state or province | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | Country | absent | separate control | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | Lead planter | absent | readout before address | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | Reporting region | absent | region chooser | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | Attestation | dated inline area badge | no badge in profile | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | Time zone | visible select | Change time zone below address | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | Inactive threshold | four segmented choices | numeric days below fold | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | Warning threshold | absent | extra numeric input | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | Digest delivery | time and cadence on one row | off, daily, weekly and weekday controls below fold | `shots/admin-church-pair.png` | drift | T-1042 |
| `admin-church` | Save | active against dirty example | disabled before editing | `shots/admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | canvas · h | `1739.17` | `900` | `shots/dark-admin-church-pair.png` | drift | T-1037 |
| `dark-admin-church` | logo · gap | `12px` | `0px` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | tabs · x | `344.75` | `332.05` | `shots/dark-admin-church-pair.png` | drift | T-1038 |
| `dark-admin-church` | tabs · w | `490.3` | `586.86` | `shots/dark-admin-church-pair.png` | drift | T-1038 |
| `dark-admin-church` | tabs · gap | `2px` | `0px` | `shots/dark-admin-church-pair.png` | drift | T-1038 |
| `dark-admin-church` | overview · x | `352.75` | `340.05` | `shots/dark-admin-church-pair.png` | drift | T-1038 |
| `dark-admin-church` | overview · w | `90.36` | `90.39` | `shots/dark-admin-church-pair.png` | drift | T-1038 |
| `dark-admin-church` | overview · background color | `rgb(238, 240, 244)` | `rgba(0, 0, 0, 0)` | `shots/dark-admin-church-pair.png` | drift | T-1038 |
| `dark-admin-church` | overview · box shadow | `rgba(0, 0, 0, 0.45) 0px 1px 2px 0px, rgba(0, 0, 0, 0.4) 0px 2px 5px -2px` | `none` | `shots/dark-admin-church-pair.png` | drift | T-1038 |
| `dark-admin-church` | overview · line height | `21.75px` | `18px` | `shots/dark-admin-church-pair.png` | drift | T-1038 |
| `dark-admin-church` | overview · color | `rgb(17, 19, 24)` | `rgb(205, 210, 218)` | `shots/dark-admin-church-pair.png` | drift | T-1038 |
| `dark-admin-church` | people · x | `445.11` | `432.44` | `shots/dark-admin-church-pair.png` | drift | T-1038 |
| `dark-admin-church` | people · w | `72.97` | `72.94` | `shots/dark-admin-church-pair.png` | drift | T-1038 |
| `dark-admin-church` | people · line height | `21.75px` | `18px` | `shots/dark-admin-church-pair.png` | drift | T-1038 |
| `dark-admin-church` | meetings · x | `520.08` | `507.38` | `shots/dark-admin-church-pair.png` | drift | T-1038 |
| `dark-admin-church` | meetings · w | `89.38` | `89.39` | `shots/dark-admin-church-pair.png` | drift | T-1038 |
| `dark-admin-church` | meetings · line height | `21.75px` | `18px` | `shots/dark-admin-church-pair.png` | drift | T-1038 |
| `dark-admin-church` | tasks · x | `611.45` | `695.25` | `shots/dark-admin-church-pair.png` | drift | T-1038 |
| `dark-admin-church` | tasks · line height | `21.75px` | `18px` | `shots/dark-admin-church-pair.png` | drift | T-1038 |
| `dark-admin-church` | ministries · x | `677.11` | `760.91` | `shots/dark-admin-church-pair.png` | drift | T-1038 |
| `dark-admin-church` | ministries · w | `92.67` | `92.72` | `shots/dark-admin-church-pair.png` | drift | T-1038 |
| `dark-admin-church` | ministries · line height | `21.75px` | `18px` | `shots/dark-admin-church-pair.png` | drift | T-1038 |
| `dark-admin-church` | wiki · x | `771.78` | `855.62` | `shots/dark-admin-church-pair.png` | drift | T-1038 |
| `dark-admin-church` | wiki · w | `55.27` | `55.28` | `shots/dark-admin-church-pair.png` | drift | T-1038 |
| `dark-admin-church` | wiki · line height | `21.75px` | `18px` | `shots/dark-admin-church-pair.png` | drift | T-1038 |
| `dark-admin-church` | utilities · x | `968.69` | `1039.83` | `shots/dark-admin-church-pair.png` | drift | T-1038 |
| `dark-admin-church` | utilities · w | `227.52` | `177.52` | `shots/dark-admin-church-pair.png` | drift | T-1038 |
| `dark-admin-church` | sections · y | `325` | `344.5` | `shots/dark-admin-church-pair.png` | drift | T-1038 |
| `dark-admin-church` | sections · h | `222` | `170` | `shots/dark-admin-church-pair.png` | drift | T-1038 |
| `dark-admin-church` | scrim · padding | `40px` | `0px` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | scrim · background color | `rgba(24, 29, 25, 0.32)` | `oklab(0.224023 -0.00936822 0.00514576 / 0.28)` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | panel · box shadow | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px, rgba(255, 255, 255, 0.05) 0px 0px 0px 1px inset` | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | heading · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | church · outline | `none` | `2px solid rgb(169, 207, 255)` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | seats · y | `207.89` | `251.89` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | notifications · y | `251.89` | `295.89` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | sharing · y | `295.89` | `339.89` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | account · y | `339.89` | `427.89` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | note · y | `753.22` | `756` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | note · h | `34.78` | `32` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | note · line height | `17.4px` | `16px` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | close · x | `1166.5` | `1170.5` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | close · padding | `1px 6px` | `0px` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | title · x | `464.5` | `460.5` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | title · y | `116` | `112` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | title · w | `736` | `160.33` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | title · h | `37.69` | `36` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | title · line height | `37.7px` | `29.9px` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | subtitle · x | `464.5` | `460.5` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | subtitle · y | `161.69` | `149.89` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | subtitle · w | `736` | `644` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | subtitle · color | `rgb(177, 183, 194)` | `rgb(138, 145, 158)` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | first row · y | `205.98` | `194.19` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | first row · w | `736` | `721` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | first row · h | `80` | `86` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | first row · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | label · y | `223.98` | `212.19` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | label · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | hint · y | `248.28` | `236.48` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | name · y | `223.98` | `218.19` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | name · w | `492` | `477` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | text · y | `234.83` | `218.19` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | text · w | `464` | `449` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | text · h | `22.3` | `44` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | text · padding | `1px 2px` | `0px` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | cancel · x | `1064.2` | `1064.19` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | save · x | `1143.2` | `1143.19` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | save · w | `69.3` | `69.31` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | save · opacity | `1` | `0.45` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | footer · y | `737` | `738` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | footer · h | `73` | `72` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | footer · background color | `rgb(22, 26, 31)` | `rgba(0, 0, 0, 0)` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | footer · border top | `1px solid rgba(255, 255, 255, 0.07)` | `none` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | footer · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | Top tab sequence | Meetings then Tasks | Messages inserted after Meetings | `shots/dark-admin-church-pair.png` | drift | T-1038 |
| `dark-admin-church` | Utility search | magnifier before bell | no magnifier for this viewer | `shots/dark-admin-church-pair.png` | drift | T-1038 |
| `dark-admin-church` | Left group order | Intelligence before Launch | Launch before Intelligence | `shots/dark-admin-church-pair.png` | drift | T-1038 |
| `dark-admin-church` | Sidebar icons | Hugeicons font | SVG paths in icon wrapper | `shots/dark-admin-church-pair.png` | drift | T-1038 |
| `dark-admin-church` | Profile disclosure | prototype glyph | SVG chevron | `shots/dark-admin-church-pair.png` | drift | T-1038 |
| `dark-admin-church` | Sidebar slot 2 | Seats | Brand kit inserted | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | Sidebar before account | Sharing directly above | Wiki sources inserted | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | Secondary header action | none | Guide beside close | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | Dismiss icon | font cross | SVG cross | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | Changes indicator | amber unsaved dot and discard hint | clean state starts without amber warning | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | Backdrop content | Overview cards behind scrim | direct route leaves blank workspace | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | Current section outline | raised white tab only | keyboard focus stroke also visible | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | Area label | Area | Address | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | First address field | planting area | street | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | City | paired with area | below street | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | Region field | no state field in row | state or province | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | Country | absent | separate control | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | Lead planter | absent | readout before address | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | Reporting region | absent | region chooser | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | Attestation | dated inline area badge | no badge in profile | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | Time zone | visible select | Change time zone below address | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | Inactive threshold | four segmented choices | numeric days below fold | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | Warning threshold | absent | extra numeric input | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | Digest delivery | time and cadence on one row | off, daily, weekly and weekday controls below fold | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `dark-admin-church` | Save | active against dirty example | disabled before editing | `shots/dark-admin-church-pair.png` | drift | T-1042 |
| `admin-account` | canvas · h | `1739.17` | `900` | `shots/admin-account-pair.png` | drift | T-1037 |
| `admin-account` | logo · gap | `12px` | `0px` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | tabs · x | `344.75` | `332.05` | `shots/admin-account-pair.png` | drift | T-1038 |
| `admin-account` | tabs · w | `490.3` | `586.86` | `shots/admin-account-pair.png` | drift | T-1038 |
| `admin-account` | tabs · gap | `2px` | `0px` | `shots/admin-account-pair.png` | drift | T-1038 |
| `admin-account` | overview · x | `352.75` | `340.05` | `shots/admin-account-pair.png` | drift | T-1038 |
| `admin-account` | overview · w | `90.36` | `90.39` | `shots/admin-account-pair.png` | drift | T-1038 |
| `admin-account` | overview · background color | `rgb(24, 29, 25)` | `rgba(0, 0, 0, 0)` | `shots/admin-account-pair.png` | drift | T-1038 |
| `admin-account` | overview · box shadow | `rgba(24, 29, 25, 0.14) 0px 1px 2px 0px, rgba(24, 29, 25, 0.16) 0px 2px 5px -2px` | `none` | `shots/admin-account-pair.png` | drift | T-1038 |
| `admin-account` | overview · line height | `21.75px` | `18px` | `shots/admin-account-pair.png` | drift | T-1038 |
| `admin-account` | overview · color | `rgb(255, 255, 255)` | `rgb(52, 56, 67)` | `shots/admin-account-pair.png` | drift | T-1038 |
| `admin-account` | people · x | `445.11` | `432.44` | `shots/admin-account-pair.png` | drift | T-1038 |
| `admin-account` | people · w | `72.97` | `72.94` | `shots/admin-account-pair.png` | drift | T-1038 |
| `admin-account` | people · line height | `21.75px` | `18px` | `shots/admin-account-pair.png` | drift | T-1038 |
| `admin-account` | meetings · x | `520.08` | `507.38` | `shots/admin-account-pair.png` | drift | T-1038 |
| `admin-account` | meetings · w | `89.38` | `89.39` | `shots/admin-account-pair.png` | drift | T-1038 |
| `admin-account` | meetings · line height | `21.75px` | `18px` | `shots/admin-account-pair.png` | drift | T-1038 |
| `admin-account` | tasks · x | `611.45` | `695.25` | `shots/admin-account-pair.png` | drift | T-1038 |
| `admin-account` | tasks · line height | `21.75px` | `18px` | `shots/admin-account-pair.png` | drift | T-1038 |
| `admin-account` | ministries · x | `677.11` | `760.91` | `shots/admin-account-pair.png` | drift | T-1038 |
| `admin-account` | ministries · w | `92.67` | `92.72` | `shots/admin-account-pair.png` | drift | T-1038 |
| `admin-account` | ministries · line height | `21.75px` | `18px` | `shots/admin-account-pair.png` | drift | T-1038 |
| `admin-account` | wiki · x | `771.78` | `855.62` | `shots/admin-account-pair.png` | drift | T-1038 |
| `admin-account` | wiki · w | `55.27` | `55.28` | `shots/admin-account-pair.png` | drift | T-1038 |
| `admin-account` | wiki · line height | `21.75px` | `18px` | `shots/admin-account-pair.png` | drift | T-1038 |
| `admin-account` | utilities · x | `968.69` | `1039.83` | `shots/admin-account-pair.png` | drift | T-1038 |
| `admin-account` | utilities · w | `227.52` | `177.52` | `shots/admin-account-pair.png` | drift | T-1038 |
| `admin-account` | sections · y | `325` | `344.5` | `shots/admin-account-pair.png` | drift | T-1038 |
| `admin-account` | sections · h | `222` | `170` | `shots/admin-account-pair.png` | drift | T-1038 |
| `admin-account` | scrim · padding | `40px` | `0px` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | scrim · background color | `rgba(24, 29, 25, 0.32)` | `oklab(0.224023 -0.00936822 0.00514576 / 0.28)` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | panel · box shadow | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px, rgba(255, 255, 255, 0.85) 0px 0px 0px 1px inset` | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | seats · y | `207.89` | `251.89` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | notifications · y | `251.89` | `295.89` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | sharing · y | `295.89` | `339.89` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | account · y | `339.89` | `427.89` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | account · outline | `none` | `2px solid rgb(28, 91, 181)` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | note · y | `753.22` | `756` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | note · h | `34.78` | `32` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | note · line height | `17.4px` | `16px` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | close · x | `1166.5` | `1170.5` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | close · padding | `1px 6px` | `0px` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | title · x | `464.5` | `460.5` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | title · y | `116` | `112` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | title · w | `736` | `144.41` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | title · h | `37.69` | `36` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | title · line height | `37.7px` | `29.9px` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | subtitle · x | `464.5` | `460.5` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | subtitle · y | `161.69` | `149.89` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | subtitle · w | `736` | `644` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | subtitle · color | `rgb(77, 83, 97)` | `rgb(102, 108, 120)` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | photo row · y | `205.98` | `194.19` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | photo row · w | `736` | `721` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | photo row · h | `100` | `116.83` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | photo label · y | `223.98` | `212.19` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | avatar · y | `223.98` | `212.19` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | avatar · border radius | `50%` | `3.35544e+07px` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | cancel · x | `1064.2` | `1064.19` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | save · x | `1143.2` | `1143.19` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | save · w | `69.3` | `69.31` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | save · opacity | `1` | `0.45` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | footer · y | `737` | `738` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | footer · h | `73` | `72` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | footer · background color | `rgb(250, 251, 252)` | `rgba(0, 0, 0, 0)` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | footer · border top | `1px solid rgba(22, 30, 46, 0.075)` | `none` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | password action · y | `423.97` | `516` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | password action · w | `133.47` | `133.23` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | password action · line height | `18.85px` | `18.5714px` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | password row · y | `404.97` | `497` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | password row · w | `736` | `721` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | change email · x | `1129.83` | `942.3` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | change email · y | `329.98` | `417.02` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | change email · w | `70.67` | `70.61` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | change email · line height | `18.85px` | `18.5714px` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | name field · x | `788.5` | `708.5` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | name field · y | `233.98` | `336.02` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | name field · w | `285.62` | `477` | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | Top tab sequence | Meetings then Tasks | Messages inserted after Meetings | `shots/admin-account-pair.png` | drift | T-1038 |
| `admin-account` | Utility search | magnifier before bell | no magnifier for this viewer | `shots/admin-account-pair.png` | drift | T-1038 |
| `admin-account` | Left group order | Intelligence before Launch | Launch before Intelligence | `shots/admin-account-pair.png` | drift | T-1038 |
| `admin-account` | Sidebar icons | Hugeicons font | SVG paths in icon wrapper | `shots/admin-account-pair.png` | drift | T-1038 |
| `admin-account` | Profile disclosure | prototype glyph | SVG chevron | `shots/admin-account-pair.png` | drift | T-1038 |
| `admin-account` | Sidebar slot 2 | Seats | Brand kit inserted | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | Sidebar before account | Sharing directly above | Wiki sources inserted | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | Secondary header action | none | Guide beside close | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | Dismiss icon | font cross | SVG cross | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | Changes indicator | amber unsaved dot and discard hint | clean state starts without amber warning | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | Backdrop content | Overview cards behind scrim | direct route leaves blank workspace | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | Current section outline | raised white tab only | keyboard focus stroke also visible | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | Profile arrangement | photo and name share a line | two separate rows | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | Avatar action | Change photo | Add photo with format guidance | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | Email value | boxed field | plain text | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | Time zone | absent | personal zone row | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | Sessions | absent | sign out controls | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | Wiki | absent | default source control below fold | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | Save | active | disabled until edited | `shots/admin-account-pair.png` | drift | T-1042 |
| `admin-account` | Zone state | no personal time row | no zone chosen, prompt beside button | `shots/admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | canvas · h | `1739.17` | `900` | `shots/dark-admin-account-pair.png` | drift | T-1037 |
| `dark-admin-account` | logo · gap | `12px` | `0px` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | tabs · x | `344.75` | `332.05` | `shots/dark-admin-account-pair.png` | drift | T-1038 |
| `dark-admin-account` | tabs · w | `490.3` | `586.86` | `shots/dark-admin-account-pair.png` | drift | T-1038 |
| `dark-admin-account` | tabs · gap | `2px` | `0px` | `shots/dark-admin-account-pair.png` | drift | T-1038 |
| `dark-admin-account` | overview · x | `352.75` | `340.05` | `shots/dark-admin-account-pair.png` | drift | T-1038 |
| `dark-admin-account` | overview · w | `90.36` | `90.39` | `shots/dark-admin-account-pair.png` | drift | T-1038 |
| `dark-admin-account` | overview · background color | `rgb(238, 240, 244)` | `rgba(0, 0, 0, 0)` | `shots/dark-admin-account-pair.png` | drift | T-1038 |
| `dark-admin-account` | overview · box shadow | `rgba(0, 0, 0, 0.45) 0px 1px 2px 0px, rgba(0, 0, 0, 0.4) 0px 2px 5px -2px` | `none` | `shots/dark-admin-account-pair.png` | drift | T-1038 |
| `dark-admin-account` | overview · line height | `21.75px` | `18px` | `shots/dark-admin-account-pair.png` | drift | T-1038 |
| `dark-admin-account` | overview · color | `rgb(17, 19, 24)` | `rgb(205, 210, 218)` | `shots/dark-admin-account-pair.png` | drift | T-1038 |
| `dark-admin-account` | people · x | `445.11` | `432.44` | `shots/dark-admin-account-pair.png` | drift | T-1038 |
| `dark-admin-account` | people · w | `72.97` | `72.94` | `shots/dark-admin-account-pair.png` | drift | T-1038 |
| `dark-admin-account` | people · line height | `21.75px` | `18px` | `shots/dark-admin-account-pair.png` | drift | T-1038 |
| `dark-admin-account` | meetings · x | `520.08` | `507.38` | `shots/dark-admin-account-pair.png` | drift | T-1038 |
| `dark-admin-account` | meetings · w | `89.38` | `89.39` | `shots/dark-admin-account-pair.png` | drift | T-1038 |
| `dark-admin-account` | meetings · line height | `21.75px` | `18px` | `shots/dark-admin-account-pair.png` | drift | T-1038 |
| `dark-admin-account` | tasks · x | `611.45` | `695.25` | `shots/dark-admin-account-pair.png` | drift | T-1038 |
| `dark-admin-account` | tasks · line height | `21.75px` | `18px` | `shots/dark-admin-account-pair.png` | drift | T-1038 |
| `dark-admin-account` | ministries · x | `677.11` | `760.91` | `shots/dark-admin-account-pair.png` | drift | T-1038 |
| `dark-admin-account` | ministries · w | `92.67` | `92.72` | `shots/dark-admin-account-pair.png` | drift | T-1038 |
| `dark-admin-account` | ministries · line height | `21.75px` | `18px` | `shots/dark-admin-account-pair.png` | drift | T-1038 |
| `dark-admin-account` | wiki · x | `771.78` | `855.62` | `shots/dark-admin-account-pair.png` | drift | T-1038 |
| `dark-admin-account` | wiki · w | `55.27` | `55.28` | `shots/dark-admin-account-pair.png` | drift | T-1038 |
| `dark-admin-account` | wiki · line height | `21.75px` | `18px` | `shots/dark-admin-account-pair.png` | drift | T-1038 |
| `dark-admin-account` | utilities · x | `968.69` | `1039.83` | `shots/dark-admin-account-pair.png` | drift | T-1038 |
| `dark-admin-account` | utilities · w | `227.52` | `177.52` | `shots/dark-admin-account-pair.png` | drift | T-1038 |
| `dark-admin-account` | sections · y | `325` | `344.5` | `shots/dark-admin-account-pair.png` | drift | T-1038 |
| `dark-admin-account` | sections · h | `222` | `170` | `shots/dark-admin-account-pair.png` | drift | T-1038 |
| `dark-admin-account` | scrim · padding | `40px` | `0px` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | scrim · background color | `rgba(24, 29, 25, 0.32)` | `oklab(0.224023 -0.00936822 0.00514576 / 0.28)` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | panel · box shadow | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px, rgba(255, 255, 255, 0.05) 0px 0px 0px 1px inset` | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | heading · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | seats · y | `207.89` | `251.89` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | notifications · y | `251.89` | `295.89` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | sharing · y | `295.89` | `339.89` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | account · y | `339.89` | `427.89` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | account · outline | `none` | `2px solid rgb(169, 207, 255)` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | note · y | `753.22` | `756` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | note · h | `34.78` | `32` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | note · line height | `17.4px` | `16px` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | close · x | `1166.5` | `1170.5` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | close · padding | `1px 6px` | `0px` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | title · x | `464.5` | `460.5` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | title · y | `116` | `112` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | title · w | `736` | `144.41` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | title · h | `37.69` | `36` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | title · line height | `37.7px` | `29.9px` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | subtitle · x | `464.5` | `460.5` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | subtitle · y | `161.69` | `149.89` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | subtitle · w | `736` | `644` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | subtitle · color | `rgb(177, 183, 194)` | `rgb(138, 145, 158)` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | photo row · y | `205.98` | `194.19` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | photo row · w | `736` | `721` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | photo row · h | `100` | `116.83` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | photo row · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | photo label · y | `223.98` | `212.19` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | photo label · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | avatar · y | `223.98` | `212.19` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | avatar · border radius | `50%` | `3.35544e+07px` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | cancel · x | `1064.2` | `1064.19` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | save · x | `1143.2` | `1143.19` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | save · w | `69.3` | `69.31` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | save · opacity | `1` | `0.45` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | footer · y | `737` | `738` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | footer · h | `73` | `72` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | footer · background color | `rgb(22, 26, 31)` | `rgba(0, 0, 0, 0)` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | footer · border top | `1px solid rgba(255, 255, 255, 0.07)` | `none` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | footer · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | password action · y | `423.97` | `516` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | password action · w | `133.47` | `133.23` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | password action · line height | `18.85px` | `18.5714px` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | password row · y | `404.97` | `497` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | password row · w | `736` | `721` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | password row · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | change email · x | `1129.83` | `942.3` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | change email · y | `329.98` | `417.02` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | change email · w | `70.67` | `70.61` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | change email · line height | `18.85px` | `18.5714px` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | name field · x | `788.5` | `708.5` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | name field · y | `233.98` | `336.02` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | name field · w | `285.62` | `477` | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | Top tab sequence | Meetings then Tasks | Messages inserted after Meetings | `shots/dark-admin-account-pair.png` | drift | T-1038 |
| `dark-admin-account` | Utility search | magnifier before bell | no magnifier for this viewer | `shots/dark-admin-account-pair.png` | drift | T-1038 |
| `dark-admin-account` | Left group order | Intelligence before Launch | Launch before Intelligence | `shots/dark-admin-account-pair.png` | drift | T-1038 |
| `dark-admin-account` | Sidebar icons | Hugeicons font | SVG paths in icon wrapper | `shots/dark-admin-account-pair.png` | drift | T-1038 |
| `dark-admin-account` | Profile disclosure | prototype glyph | SVG chevron | `shots/dark-admin-account-pair.png` | drift | T-1038 |
| `dark-admin-account` | Sidebar slot 2 | Seats | Brand kit inserted | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | Sidebar before account | Sharing directly above | Wiki sources inserted | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | Secondary header action | none | Guide beside close | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | Dismiss icon | font cross | SVG cross | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | Changes indicator | amber unsaved dot and discard hint | clean state starts without amber warning | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | Backdrop content | Overview cards behind scrim | direct route leaves blank workspace | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | Current section outline | raised white tab only | keyboard focus stroke also visible | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | Profile arrangement | photo and name share a line | two separate rows | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | Avatar action | Change photo | Add photo with format guidance | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | Email value | boxed field | plain text | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | Time zone | absent | personal zone row | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | Sessions | absent | sign out controls | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | Wiki | absent | default source control below fold | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | Save | active | disabled until edited | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `dark-admin-account` | Zone state | no personal time row | no zone chosen, prompt beside button | `shots/dark-admin-account-pair.png` | drift | T-1042 |
| `admin-seats` | canvas · h | `1739.17` | `1020.59` | `shots/admin-seats-pair.png` | drift | T-1037 |
| `admin-seats` | logo · gap | `12px` | `0px` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | tabs · x | `344.75` | `332.09` | `shots/admin-seats-pair.png` | drift | T-1038 |
| `admin-seats` | tabs · w | `490.3` | `586.8` | `shots/admin-seats-pair.png` | drift | T-1038 |
| `admin-seats` | tabs · gap | `2px` | `0px` | `shots/admin-seats-pair.png` | drift | T-1038 |
| `admin-seats` | overview · x | `352.75` | `340.09` | `shots/admin-seats-pair.png` | drift | T-1038 |
| `admin-seats` | overview · background color | `rgb(24, 29, 25)` | `rgba(0, 0, 0, 0)` | `shots/admin-seats-pair.png` | drift | T-1038 |
| `admin-seats` | overview · box shadow | `rgba(24, 29, 25, 0.14) 0px 1px 2px 0px, rgba(24, 29, 25, 0.16) 0px 2px 5px -2px` | `none` | `shots/admin-seats-pair.png` | drift | T-1038 |
| `admin-seats` | overview · line height | `21.75px` | `18px` | `shots/admin-seats-pair.png` | drift | T-1038 |
| `admin-seats` | overview · color | `rgb(255, 255, 255)` | `rgb(52, 56, 67)` | `shots/admin-seats-pair.png` | drift | T-1038 |
| `admin-seats` | people · x | `445.11` | `432.45` | `shots/admin-seats-pair.png` | drift | T-1038 |
| `admin-seats` | people · line height | `21.75px` | `18px` | `shots/admin-seats-pair.png` | drift | T-1038 |
| `admin-seats` | meetings · x | `520.08` | `507.42` | `shots/admin-seats-pair.png` | drift | T-1038 |
| `admin-seats` | meetings · line height | `21.75px` | `18px` | `shots/admin-seats-pair.png` | drift | T-1038 |
| `admin-seats` | tasks · x | `611.45` | `695.3` | `shots/admin-seats-pair.png` | drift | T-1038 |
| `admin-seats` | tasks · line height | `21.75px` | `18px` | `shots/admin-seats-pair.png` | drift | T-1038 |
| `admin-seats` | ministries · x | `677.11` | `760.95` | `shots/admin-seats-pair.png` | drift | T-1038 |
| `admin-seats` | ministries · line height | `21.75px` | `18px` | `shots/admin-seats-pair.png` | drift | T-1038 |
| `admin-seats` | wiki · x | `771.78` | `855.62` | `shots/admin-seats-pair.png` | drift | T-1038 |
| `admin-seats` | wiki · line height | `21.75px` | `18px` | `shots/admin-seats-pair.png` | drift | T-1038 |
| `admin-seats` | utilities · x | `968.69` | `1039.88` | `shots/admin-seats-pair.png` | drift | T-1038 |
| `admin-seats` | utilities · w | `227.52` | `177.52` | `shots/admin-seats-pair.png` | drift | T-1038 |
| `admin-seats` | sections · y | `325` | `344.5` | `shots/admin-seats-pair.png` | drift | T-1038 |
| `admin-seats` | sections · h | `222` | `170` | `shots/admin-seats-pair.png` | drift | T-1038 |
| `admin-seats` | content · x | `432.5` | `312.5` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | content · y | `90` | `108` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | content · w | `800` | `880` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | content · h | `720` | `816.59` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | content · gap | `0px` | `24px` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | title · x | `464.5` | `312.5` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | title · y | `116` | `108` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | title · w | `721` | `880` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | title · h | `37.69` | `42` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | title · font size | `26px` | `40px` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | title · line height | `37.7px` | `42px` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | title · letter spacing | `-0.52px` | `-0.8px` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | subtitle · x | `464.5` | `312.5` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | subtitle · y | `161.69` | `158` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | subtitle · w | `721` | `760` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | subtitle · h | `20.3` | `21.75` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | subtitle · font size | `14px` | `15px` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | subtitle · line height | `20.3px` | `21.75px` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | invite · x | `464.5` | `312.5` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | invite · y | `205.98` | `229.75` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | invite · w | `721` | `880` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | invite · h | `80` | `184.45` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | invite · padding | `18px 20px` | `26px 28px` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | invite · background color | `rgb(237, 240, 244)` | `rgb(250, 251, 252)` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | invite · border top | `none` | `1px solid rgba(255, 255, 255, 0.85)` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | invite · border bottom | `none` | `1px solid rgba(255, 255, 255, 0.85)` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | invite · box shadow | `rgba(24, 29, 25, 0.04) 0px 1px 2px 0px` | `rgba(255, 255, 255, 0.9) 0px 1px 0px 0px inset, rgba(24, 29, 25, 0.04) 0px 1px 2px 0px, rgba(24, 29, 25, 0.1) 0px 6px 18px -10px` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | email · x | `484.5` | `341.5` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | email · y | `223.98` | `343.2` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | email · w | `365.22` | `506.22` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | envelope · x | `498.5` | `355.5` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | envelope · y | `236.98` | `356.2` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | envelope · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | envelope · font size | `18px` | `14px` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | envelope · line height | `18px` | `20.3px` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | text · x | `526.5` | `383.5` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | text · y | `234.83` | `343.2` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | text · w | `309.22` | `450.22` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | text · h | `22.3` | `44` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | text · padding | `1px 2px` | `0px` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | role · x | `861.72` | `859.72` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | role · y | `223.98` | `343.2` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | send · x | `1023.72` | `1021.72` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | send · y | `223.98` | `340.64` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | avatar · x | `464.5` | `341.5` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | avatar · y | `324` | `517.19` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | avatar · background color | `rgb(202, 251, 220)` | `rgb(230, 239, 249)` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | avatar · border radius | `50%` | `3.35544e+07px` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | avatar · line height | `17.4px` | `16px` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | avatar · color | `rgb(11, 92, 56)` | `rgb(42, 98, 150)` | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | Top tab sequence | Meetings then Tasks | Messages inserted after Meetings | `shots/admin-seats-pair.png` | drift | T-1038 |
| `admin-seats` | Utility search | magnifier before bell | no magnifier for this viewer | `shots/admin-seats-pair.png` | drift | T-1038 |
| `admin-seats` | Left group order | Intelligence before Launch | Launch before Intelligence | `shots/admin-seats-pair.png` | drift | T-1038 |
| `admin-seats` | Sidebar icons | Hugeicons font | SVG paths in icon wrapper | `shots/admin-seats-pair.png` | drift | T-1038 |
| `admin-seats` | Profile disclosure | prototype glyph | SVG chevron | `shots/admin-seats-pair.png` | drift | T-1038 |
| `admin-seats` | Viewport layering | scrim over Overview | dedicated page | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | Section navigation | 240px section column | absent on full page | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | Close button | top right | absent | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | Footer | persistent change status | absent | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | Cancel | footer action | absent | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | Save | footer action | per-action updates | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | Invite heading | none | Invite someone | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | Invite description | none | duration guidance | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | Field caption | placeholder only | email address label | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | Role caption | no caption | Role | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | Seat grouping | continuous list | separate card | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | Seat count | implicit | count in header | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | Remove | no inline control | one per eligible row | `shots/admin-seats-pair.png` | drift | T-1042 |
| `admin-seats` | Pending | inline rows | Waiting for an answer card below fold | `shots/admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | canvas · h | `1739.17` | `1020.59` | `shots/dark-admin-seats-pair.png` | drift | T-1037 |
| `dark-admin-seats` | logo · gap | `12px` | `0px` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | tabs · x | `344.75` | `332.09` | `shots/dark-admin-seats-pair.png` | drift | T-1038 |
| `dark-admin-seats` | tabs · w | `490.3` | `586.8` | `shots/dark-admin-seats-pair.png` | drift | T-1038 |
| `dark-admin-seats` | tabs · gap | `2px` | `0px` | `shots/dark-admin-seats-pair.png` | drift | T-1038 |
| `dark-admin-seats` | overview · x | `352.75` | `340.09` | `shots/dark-admin-seats-pair.png` | drift | T-1038 |
| `dark-admin-seats` | overview · background color | `rgb(238, 240, 244)` | `rgba(0, 0, 0, 0)` | `shots/dark-admin-seats-pair.png` | drift | T-1038 |
| `dark-admin-seats` | overview · box shadow | `rgba(0, 0, 0, 0.45) 0px 1px 2px 0px, rgba(0, 0, 0, 0.4) 0px 2px 5px -2px` | `none` | `shots/dark-admin-seats-pair.png` | drift | T-1038 |
| `dark-admin-seats` | overview · line height | `21.75px` | `18px` | `shots/dark-admin-seats-pair.png` | drift | T-1038 |
| `dark-admin-seats` | overview · color | `rgb(17, 19, 24)` | `rgb(205, 210, 218)` | `shots/dark-admin-seats-pair.png` | drift | T-1038 |
| `dark-admin-seats` | people · x | `445.11` | `432.45` | `shots/dark-admin-seats-pair.png` | drift | T-1038 |
| `dark-admin-seats` | people · line height | `21.75px` | `18px` | `shots/dark-admin-seats-pair.png` | drift | T-1038 |
| `dark-admin-seats` | meetings · x | `520.08` | `507.42` | `shots/dark-admin-seats-pair.png` | drift | T-1038 |
| `dark-admin-seats` | meetings · line height | `21.75px` | `18px` | `shots/dark-admin-seats-pair.png` | drift | T-1038 |
| `dark-admin-seats` | tasks · x | `611.45` | `695.3` | `shots/dark-admin-seats-pair.png` | drift | T-1038 |
| `dark-admin-seats` | tasks · line height | `21.75px` | `18px` | `shots/dark-admin-seats-pair.png` | drift | T-1038 |
| `dark-admin-seats` | ministries · x | `677.11` | `760.95` | `shots/dark-admin-seats-pair.png` | drift | T-1038 |
| `dark-admin-seats` | ministries · line height | `21.75px` | `18px` | `shots/dark-admin-seats-pair.png` | drift | T-1038 |
| `dark-admin-seats` | wiki · x | `771.78` | `855.62` | `shots/dark-admin-seats-pair.png` | drift | T-1038 |
| `dark-admin-seats` | wiki · line height | `21.75px` | `18px` | `shots/dark-admin-seats-pair.png` | drift | T-1038 |
| `dark-admin-seats` | utilities · x | `968.69` | `1039.88` | `shots/dark-admin-seats-pair.png` | drift | T-1038 |
| `dark-admin-seats` | utilities · w | `227.52` | `177.52` | `shots/dark-admin-seats-pair.png` | drift | T-1038 |
| `dark-admin-seats` | sections · y | `325` | `344.5` | `shots/dark-admin-seats-pair.png` | drift | T-1038 |
| `dark-admin-seats` | sections · h | `222` | `170` | `shots/dark-admin-seats-pair.png` | drift | T-1038 |
| `dark-admin-seats` | content · x | `432.5` | `312.5` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | content · y | `90` | `108` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | content · w | `800` | `880` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | content · h | `720` | `816.59` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | content · gap | `0px` | `24px` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | title · x | `464.5` | `312.5` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | title · y | `116` | `108` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | title · w | `721` | `880` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | title · h | `37.69` | `42` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | title · font size | `26px` | `40px` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | title · line height | `37.7px` | `42px` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | title · letter spacing | `-0.52px` | `-0.8px` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | subtitle · x | `464.5` | `312.5` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | subtitle · y | `161.69` | `158` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | subtitle · w | `721` | `760` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | subtitle · h | `20.3` | `21.75` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | subtitle · font size | `14px` | `15px` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | subtitle · line height | `20.3px` | `21.75px` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | invite · x | `464.5` | `312.5` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | invite · y | `205.98` | `229.75` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | invite · w | `721` | `880` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | invite · h | `80` | `184.45` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | invite · padding | `18px 20px` | `26px 28px` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | invite · background color | `rgb(33, 38, 45)` | `rgb(22, 26, 31)` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | invite · border top | `none` | `1px solid rgba(255, 255, 255, 0.05)` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | invite · border bottom | `none` | `1px solid rgba(255, 255, 255, 0.05)` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | invite · box shadow | `rgba(24, 29, 25, 0.04) 0px 1px 2px 0px` | `rgba(255, 255, 255, 0.04) 0px 1px 0px 0px inset, rgba(0, 0, 0, 0.35) 0px 1px 2px 0px, rgba(0, 0, 0, 0.6) 0px 8px 20px -12px` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | email · x | `484.5` | `341.5` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | email · y | `223.98` | `343.2` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | email · w | `365.22` | `506.22` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | envelope · x | `498.5` | `355.5` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | envelope · y | `236.98` | `356.2` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | envelope · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | envelope · font size | `18px` | `14px` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | envelope · line height | `18px` | `20.3px` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | text · x | `526.5` | `383.5` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | text · y | `234.83` | `343.2` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | text · w | `309.22` | `450.22` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | text · h | `22.3` | `44` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | text · padding | `1px 2px` | `0px` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | role · x | `861.72` | `859.72` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | role · y | `223.98` | `343.2` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | send · x | `1023.72` | `1021.72` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | send · y | `223.98` | `340.64` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | avatar · x | `464.5` | `341.5` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | avatar · y | `324` | `517.19` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | avatar · background color | `rgb(17, 49, 32)` | `rgb(27, 41, 55)` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | avatar · border radius | `50%` | `3.35544e+07px` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | avatar · line height | `17.4px` | `16px` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | avatar · color | `rgb(178, 247, 205)` | `rgb(179, 207, 237)` | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | Top tab sequence | Meetings then Tasks | Messages inserted after Meetings | `shots/dark-admin-seats-pair.png` | drift | T-1038 |
| `dark-admin-seats` | Utility search | magnifier before bell | no magnifier for this viewer | `shots/dark-admin-seats-pair.png` | drift | T-1038 |
| `dark-admin-seats` | Left group order | Intelligence before Launch | Launch before Intelligence | `shots/dark-admin-seats-pair.png` | drift | T-1038 |
| `dark-admin-seats` | Sidebar icons | Hugeicons font | SVG paths in icon wrapper | `shots/dark-admin-seats-pair.png` | drift | T-1038 |
| `dark-admin-seats` | Profile disclosure | prototype glyph | SVG chevron | `shots/dark-admin-seats-pair.png` | drift | T-1038 |
| `dark-admin-seats` | Viewport layering | scrim over Overview | dedicated page | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | Section navigation | 240px section column | absent on full page | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | Close button | top right | absent | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | Footer | persistent change status | absent | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | Cancel | footer action | absent | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | Save | footer action | per-action updates | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | Invite heading | none | Invite someone | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | Invite description | none | duration guidance | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | Field caption | placeholder only | email address label | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | Role caption | no caption | Role | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | Seat grouping | continuous list | separate card | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | Seat count | implicit | count in header | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | Remove | no inline control | one per eligible row | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `dark-admin-seats` | Pending | inline rows | Waiting for an answer card below fold | `shots/dark-admin-seats-pair.png` | drift | T-1042 |
| `admin-sharing` | canvas · h | `1739.17` | `3252.14` | `shots/admin-sharing-pair.png` | drift | T-1037 |
| `admin-sharing` | logo · gap | `12px` | `0px` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | tabs · x | `344.75` | `332.09` | `shots/admin-sharing-pair.png` | drift | T-1038 |
| `admin-sharing` | tabs · w | `490.3` | `586.8` | `shots/admin-sharing-pair.png` | drift | T-1038 |
| `admin-sharing` | tabs · gap | `2px` | `0px` | `shots/admin-sharing-pair.png` | drift | T-1038 |
| `admin-sharing` | overview · x | `352.75` | `340.09` | `shots/admin-sharing-pair.png` | drift | T-1038 |
| `admin-sharing` | overview · background color | `rgb(24, 29, 25)` | `rgba(0, 0, 0, 0)` | `shots/admin-sharing-pair.png` | drift | T-1038 |
| `admin-sharing` | overview · box shadow | `rgba(24, 29, 25, 0.14) 0px 1px 2px 0px, rgba(24, 29, 25, 0.16) 0px 2px 5px -2px` | `none` | `shots/admin-sharing-pair.png` | drift | T-1038 |
| `admin-sharing` | overview · line height | `21.75px` | `18px` | `shots/admin-sharing-pair.png` | drift | T-1038 |
| `admin-sharing` | overview · color | `rgb(255, 255, 255)` | `rgb(52, 56, 67)` | `shots/admin-sharing-pair.png` | drift | T-1038 |
| `admin-sharing` | people · x | `445.11` | `432.45` | `shots/admin-sharing-pair.png` | drift | T-1038 |
| `admin-sharing` | people · line height | `21.75px` | `18px` | `shots/admin-sharing-pair.png` | drift | T-1038 |
| `admin-sharing` | meetings · x | `520.08` | `507.42` | `shots/admin-sharing-pair.png` | drift | T-1038 |
| `admin-sharing` | meetings · line height | `21.75px` | `18px` | `shots/admin-sharing-pair.png` | drift | T-1038 |
| `admin-sharing` | tasks · x | `611.45` | `695.3` | `shots/admin-sharing-pair.png` | drift | T-1038 |
| `admin-sharing` | tasks · line height | `21.75px` | `18px` | `shots/admin-sharing-pair.png` | drift | T-1038 |
| `admin-sharing` | ministries · x | `677.11` | `760.95` | `shots/admin-sharing-pair.png` | drift | T-1038 |
| `admin-sharing` | ministries · line height | `21.75px` | `18px` | `shots/admin-sharing-pair.png` | drift | T-1038 |
| `admin-sharing` | wiki · x | `771.78` | `855.62` | `shots/admin-sharing-pair.png` | drift | T-1038 |
| `admin-sharing` | wiki · line height | `21.75px` | `18px` | `shots/admin-sharing-pair.png` | drift | T-1038 |
| `admin-sharing` | utilities · x | `968.69` | `1039.88` | `shots/admin-sharing-pair.png` | drift | T-1038 |
| `admin-sharing` | utilities · w | `227.52` | `177.52` | `shots/admin-sharing-pair.png` | drift | T-1038 |
| `admin-sharing` | sections · y | `325` | `344.5` | `shots/admin-sharing-pair.png` | drift | T-1038 |
| `admin-sharing` | sections · h | `222` | `170` | `shots/admin-sharing-pair.png` | drift | T-1038 |
| `admin-sharing` | content · x | `432.5` | `312.5` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | content · y | `90` | `108` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | content · w | `800` | `880` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | content · h | `720` | `3048.14` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | content · gap | `0px` | `24px` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | title · x | `464.5` | `312.5` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | title · y | `116` | `108` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | title · w | `736` | `880` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | title · h | `37.69` | `42` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | title · font size | `26px` | `40px` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | title · line height | `37.7px` | `42px` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | title · letter spacing | `-0.52px` | `-0.8px` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | subtitle · x | `464.5` | `312.5` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | subtitle · y | `161.69` | `158` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | subtitle · w | `736` | `760` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | subtitle · h | `20.3` | `21.75` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | subtitle · font size | `14px` | `15px` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | subtitle · line height | `20.3px` | `21.75px` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | card · x | `464.5` | `312.5` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | card · y | `205.98` | `229.75` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | card · w | `736` | `880` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | card · h | `441.7` | `2926.39` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | card · padding | `20px 22px` | `26px 28px` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | connection · x | `487.5` | `341.5` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | connection · y | `226.98` | `365.44` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | connection · w | `690` | `822` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | connection · h | `44` | `38.86` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | icon · x | `487.5` | `341.5` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | icon · y | `226.98` | `366.86` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | icon · w | `44` | `36` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | icon · h | `44` | `36` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | glyph · x | `499.5` | `351.5` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | glyph · y | `238.98` | `376.86` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | glyph · w | `20` | `16` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | glyph · h | `20` | `16` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | glyph · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | glyph · font size | `20px` | `14px` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | glyph · line height | `20px` | `20.3px` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | name · x | `543.5` | `389.5` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | name · y | `229.41` | `365.44` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | name · w | `562.47` | `702.47` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | detail · x | `543.5` | `389.5` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | detail · y | `249.7` | `385.73` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | detail · w | `562.47` | `702.47` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | detail · h | `18.84` | `18.56` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | detail · line height | `18.85px` | `18.5714px` | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | Top tab sequence | Meetings then Tasks | Messages inserted after Meetings | `shots/admin-sharing-pair.png` | drift | T-1038 |
| `admin-sharing` | Utility search | magnifier before bell | no magnifier for this viewer | `shots/admin-sharing-pair.png` | drift | T-1038 |
| `admin-sharing` | Left group order | Intelligence before Launch | Launch before Intelligence | `shots/admin-sharing-pair.png` | drift | T-1038 |
| `admin-sharing` | Sidebar icons | Hugeicons font | SVG paths in icon wrapper | `shots/admin-sharing-pair.png` | drift | T-1038 |
| `admin-sharing` | Profile disclosure | prototype glyph | SVG chevron | `shots/admin-sharing-pair.png` | drift | T-1038 |
| `admin-sharing` | Viewport layering | scrim over Overview | dedicated page | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | Section navigation | 240px section column | absent on full page | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | Close button | top right | absent | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | Footer | persistent change status | absent | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | Cancel | footer action | absent | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | Save | footer action | per-action updates | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | Connection grouping | individual network panel | church and network groups | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | Connect action | absent | black action at section header | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | Relationship | dated attestation | no attestation shown | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | Sharing unit | phase and launch date | no equivalent switch on this card | `shots/admin-sharing-pair.png` | not built yet | deferred |
| `admin-sharing` | Core group size | individual privacy switch | no equivalent individual scope | `shots/admin-sharing-pair.png` | not built yet | deferred |
| `admin-sharing` | People | locked private row | aggregate sharing toggle with detail | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | Meetings | absent | toggle row | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | Tasks | absent | toggle row | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | Ministry teams | absent | toggle row | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | Wiki | absent | toggle row | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | Activity | absent | toggle row | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `admin-sharing` | Field status | switch alone | green Shared chip beside switch | `shots/admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | canvas · h | `1739.17` | `3252.14` | `shots/dark-admin-sharing-pair.png` | drift | T-1037 |
| `dark-admin-sharing` | logo · gap | `12px` | `0px` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | tabs · x | `344.75` | `332.09` | `shots/dark-admin-sharing-pair.png` | drift | T-1038 |
| `dark-admin-sharing` | tabs · w | `490.3` | `586.8` | `shots/dark-admin-sharing-pair.png` | drift | T-1038 |
| `dark-admin-sharing` | tabs · gap | `2px` | `0px` | `shots/dark-admin-sharing-pair.png` | drift | T-1038 |
| `dark-admin-sharing` | overview · x | `352.75` | `340.09` | `shots/dark-admin-sharing-pair.png` | drift | T-1038 |
| `dark-admin-sharing` | overview · background color | `rgb(238, 240, 244)` | `rgba(0, 0, 0, 0)` | `shots/dark-admin-sharing-pair.png` | drift | T-1038 |
| `dark-admin-sharing` | overview · box shadow | `rgba(0, 0, 0, 0.45) 0px 1px 2px 0px, rgba(0, 0, 0, 0.4) 0px 2px 5px -2px` | `none` | `shots/dark-admin-sharing-pair.png` | drift | T-1038 |
| `dark-admin-sharing` | overview · line height | `21.75px` | `18px` | `shots/dark-admin-sharing-pair.png` | drift | T-1038 |
| `dark-admin-sharing` | overview · color | `rgb(17, 19, 24)` | `rgb(205, 210, 218)` | `shots/dark-admin-sharing-pair.png` | drift | T-1038 |
| `dark-admin-sharing` | people · x | `445.11` | `432.45` | `shots/dark-admin-sharing-pair.png` | drift | T-1038 |
| `dark-admin-sharing` | people · line height | `21.75px` | `18px` | `shots/dark-admin-sharing-pair.png` | drift | T-1038 |
| `dark-admin-sharing` | meetings · x | `520.08` | `507.42` | `shots/dark-admin-sharing-pair.png` | drift | T-1038 |
| `dark-admin-sharing` | meetings · line height | `21.75px` | `18px` | `shots/dark-admin-sharing-pair.png` | drift | T-1038 |
| `dark-admin-sharing` | tasks · x | `611.45` | `695.3` | `shots/dark-admin-sharing-pair.png` | drift | T-1038 |
| `dark-admin-sharing` | tasks · line height | `21.75px` | `18px` | `shots/dark-admin-sharing-pair.png` | drift | T-1038 |
| `dark-admin-sharing` | ministries · x | `677.11` | `760.95` | `shots/dark-admin-sharing-pair.png` | drift | T-1038 |
| `dark-admin-sharing` | ministries · line height | `21.75px` | `18px` | `shots/dark-admin-sharing-pair.png` | drift | T-1038 |
| `dark-admin-sharing` | wiki · x | `771.78` | `855.62` | `shots/dark-admin-sharing-pair.png` | drift | T-1038 |
| `dark-admin-sharing` | wiki · line height | `21.75px` | `18px` | `shots/dark-admin-sharing-pair.png` | drift | T-1038 |
| `dark-admin-sharing` | utilities · x | `968.69` | `1039.88` | `shots/dark-admin-sharing-pair.png` | drift | T-1038 |
| `dark-admin-sharing` | utilities · w | `227.52` | `177.52` | `shots/dark-admin-sharing-pair.png` | drift | T-1038 |
| `dark-admin-sharing` | sections · y | `325` | `344.5` | `shots/dark-admin-sharing-pair.png` | drift | T-1038 |
| `dark-admin-sharing` | sections · h | `222` | `170` | `shots/dark-admin-sharing-pair.png` | drift | T-1038 |
| `dark-admin-sharing` | content · x | `432.5` | `312.5` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | content · y | `90` | `108` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | content · w | `800` | `880` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | content · h | `720` | `3048.14` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | content · gap | `0px` | `24px` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | title · x | `464.5` | `312.5` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | title · y | `116` | `108` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | title · w | `736` | `880` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | title · h | `37.69` | `42` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | title · font size | `26px` | `40px` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | title · line height | `37.7px` | `42px` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | title · letter spacing | `-0.52px` | `-0.8px` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | subtitle · x | `464.5` | `312.5` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | subtitle · y | `161.69` | `158` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | subtitle · w | `736` | `760` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | subtitle · h | `20.3` | `21.75` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | subtitle · font size | `14px` | `15px` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | subtitle · line height | `20.3px` | `21.75px` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | card · x | `464.5` | `312.5` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | card · y | `205.98` | `229.75` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | card · w | `736` | `880` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | card · h | `441.7` | `2926.39` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | card · padding | `20px 22px` | `26px 28px` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | connection · x | `487.5` | `341.5` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | connection · y | `226.98` | `365.44` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | connection · w | `690` | `822` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | connection · h | `44` | `38.86` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | icon · x | `487.5` | `341.5` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | icon · y | `226.98` | `366.86` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | icon · w | `44` | `36` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | icon · h | `44` | `36` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | glyph · x | `499.5` | `351.5` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | glyph · y | `238.98` | `376.86` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | glyph · w | `20` | `16` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | glyph · h | `20` | `16` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | glyph · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | glyph · font size | `20px` | `14px` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | glyph · line height | `20px` | `20.3px` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | name · x | `543.5` | `389.5` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | name · y | `229.41` | `365.44` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | name · w | `562.47` | `702.47` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | name · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | detail · x | `543.5` | `389.5` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | detail · y | `249.7` | `385.73` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | detail · w | `562.47` | `702.47` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | detail · h | `18.84` | `18.56` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | detail · line height | `18.85px` | `18.5714px` | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | Top tab sequence | Meetings then Tasks | Messages inserted after Meetings | `shots/dark-admin-sharing-pair.png` | drift | T-1038 |
| `dark-admin-sharing` | Utility search | magnifier before bell | no magnifier for this viewer | `shots/dark-admin-sharing-pair.png` | drift | T-1038 |
| `dark-admin-sharing` | Left group order | Intelligence before Launch | Launch before Intelligence | `shots/dark-admin-sharing-pair.png` | drift | T-1038 |
| `dark-admin-sharing` | Sidebar icons | Hugeicons font | SVG paths in icon wrapper | `shots/dark-admin-sharing-pair.png` | drift | T-1038 |
| `dark-admin-sharing` | Profile disclosure | prototype glyph | SVG chevron | `shots/dark-admin-sharing-pair.png` | drift | T-1038 |
| `dark-admin-sharing` | Viewport layering | scrim over Overview | dedicated page | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | Section navigation | 240px section column | absent on full page | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | Close button | top right | absent | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | Footer | persistent change status | absent | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | Cancel | footer action | absent | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | Save | footer action | per-action updates | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | Connection grouping | individual network panel | church and network groups | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | Connect action | absent | black action at section header | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | Relationship | dated attestation | no attestation shown | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | Sharing unit | phase and launch date | no equivalent switch on this card | `shots/dark-admin-sharing-pair.png` | not built yet | deferred |
| `dark-admin-sharing` | Core group size | individual privacy switch | no equivalent individual scope | `shots/dark-admin-sharing-pair.png` | not built yet | deferred |
| `dark-admin-sharing` | People | locked private row | aggregate sharing toggle with detail | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | Meetings | absent | toggle row | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | Tasks | absent | toggle row | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | Ministry teams | absent | toggle row | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | Wiki | absent | toggle row | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | Activity | absent | toggle row | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `dark-admin-sharing` | Field status | switch alone | green Shared chip beside switch | `shots/dark-admin-sharing-pair.png` | drift | T-1042 |
| `entry-account` | canvas · h | `1739.17` | `2751.02` | `shots/entry-account-pair.png` | drift | T-1037 |
| `entry-account` | logo · gap | `12px` | `0px` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | tabs · x | `344.75` | `321.47` | `shots/entry-account-pair.png` | drift | T-1038 |
| `entry-account` | tabs · w | `490.3` | `586.86` | `shots/entry-account-pair.png` | drift | T-1038 |
| `entry-account` | tabs · gap | `2px` | `0px` | `shots/entry-account-pair.png` | drift | T-1038 |
| `entry-account` | overview · x | `352.75` | `329.47` | `shots/entry-account-pair.png` | drift | T-1038 |
| `entry-account` | overview · w | `90.36` | `90.39` | `shots/entry-account-pair.png` | drift | T-1038 |
| `entry-account` | overview · background color | `rgb(24, 29, 25)` | `rgba(0, 0, 0, 0)` | `shots/entry-account-pair.png` | drift | T-1038 |
| `entry-account` | overview · box shadow | `rgba(24, 29, 25, 0.14) 0px 1px 2px 0px, rgba(24, 29, 25, 0.16) 0px 2px 5px -2px` | `none` | `shots/entry-account-pair.png` | drift | T-1038 |
| `entry-account` | overview · line height | `21.75px` | `18px` | `shots/entry-account-pair.png` | drift | T-1038 |
| `entry-account` | overview · color | `rgb(255, 255, 255)` | `rgb(52, 56, 67)` | `shots/entry-account-pair.png` | drift | T-1038 |
| `entry-account` | people · x | `445.11` | `421.86` | `shots/entry-account-pair.png` | drift | T-1038 |
| `entry-account` | people · w | `72.97` | `72.94` | `shots/entry-account-pair.png` | drift | T-1038 |
| `entry-account` | people · line height | `21.75px` | `18px` | `shots/entry-account-pair.png` | drift | T-1038 |
| `entry-account` | meetings · x | `520.08` | `496.8` | `shots/entry-account-pair.png` | drift | T-1038 |
| `entry-account` | meetings · w | `89.38` | `89.39` | `shots/entry-account-pair.png` | drift | T-1038 |
| `entry-account` | meetings · line height | `21.75px` | `18px` | `shots/entry-account-pair.png` | drift | T-1038 |
| `entry-account` | tasks · x | `611.45` | `684.67` | `shots/entry-account-pair.png` | drift | T-1038 |
| `entry-account` | tasks · line height | `21.75px` | `18px` | `shots/entry-account-pair.png` | drift | T-1038 |
| `entry-account` | ministries · x | `677.11` | `750.33` | `shots/entry-account-pair.png` | drift | T-1038 |
| `entry-account` | ministries · w | `92.67` | `92.72` | `shots/entry-account-pair.png` | drift | T-1038 |
| `entry-account` | ministries · line height | `21.75px` | `18px` | `shots/entry-account-pair.png` | drift | T-1038 |
| `entry-account` | wiki · x | `771.78` | `845.05` | `shots/entry-account-pair.png` | drift | T-1038 |
| `entry-account` | wiki · w | `55.27` | `55.28` | `shots/entry-account-pair.png` | drift | T-1038 |
| `entry-account` | wiki · line height | `21.75px` | `18px` | `shots/entry-account-pair.png` | drift | T-1038 |
| `entry-account` | utilities · x | `968.69` | `1018.69` | `shots/entry-account-pair.png` | drift | T-1038 |
| `entry-account` | utilities · w | `227.52` | `177.52` | `shots/entry-account-pair.png` | drift | T-1038 |
| `entry-account` | sections · y | `325` | `344.5` | `shots/entry-account-pair.png` | drift | T-1038 |
| `entry-account` | sections · h | `222` | `170` | `shots/entry-account-pair.png` | drift | T-1038 |
| `entry-account` | scrim · padding | `40px` | `0px` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | scrim · background color | `rgba(24, 29, 25, 0.32)` | `oklab(0.224023 -0.00936822 0.00514576 / 0.28)` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | panel · box shadow | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px, rgba(255, 255, 255, 0.85) 0px 0px 0px 1px inset` | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | seats · y | `207.89` | `251.89` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | notifications · y | `251.89` | `295.89` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | sharing · y | `295.89` | `339.89` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | account · y | `339.89` | `427.89` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | note · y | `753.22` | `756` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | note · h | `34.78` | `32` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | note · line height | `17.4px` | `16px` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | close · x | `1166.5` | `1170.5` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | close · padding | `1px 6px` | `0px` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | title · x | `464.5` | `460.5` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | title · y | `116` | `112` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | title · w | `736` | `144.41` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | title · h | `37.69` | `36` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | title · line height | `37.7px` | `29.9px` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | subtitle · x | `464.5` | `460.5` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | subtitle · y | `161.69` | `149.89` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | subtitle · w | `736` | `644` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | subtitle · color | `rgb(77, 83, 97)` | `rgb(102, 108, 120)` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | photo row · y | `205.98` | `194.19` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | photo row · w | `736` | `721` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | photo row · h | `100` | `116.83` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | photo label · y | `223.98` | `212.19` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | avatar · y | `223.98` | `212.19` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | avatar · border radius | `50%` | `3.35544e+07px` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | cancel · x | `1064.2` | `1064.19` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | save · x | `1143.2` | `1143.19` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | save · w | `69.3` | `69.31` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | save · opacity | `1` | `0.45` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | footer · y | `737` | `738` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | footer · h | `73` | `72` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | footer · background color | `rgb(250, 251, 252)` | `rgba(0, 0, 0, 0)` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | footer · border top | `1px solid rgba(22, 30, 46, 0.075)` | `none` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | password action · y | `423.97` | `516` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | password action · w | `133.47` | `133.23` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | password action · line height | `18.85px` | `18.5714px` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | password row · y | `404.97` | `497` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | password row · w | `736` | `721` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | change email · x | `1129.83` | `941.91` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | change email · y | `329.98` | `417.02` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | change email · w | `70.67` | `70.61` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | change email · line height | `18.85px` | `18.5714px` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | name field · x | `788.5` | `708.5` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | name field · y | `233.98` | `336.02` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | name field · w | `285.62` | `477` | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | Top tab sequence | Meetings then Tasks | Messages inserted after Meetings | `shots/entry-account-pair.png` | drift | T-1038 |
| `entry-account` | Utility search | magnifier before bell | no magnifier for this viewer | `shots/entry-account-pair.png` | drift | T-1038 |
| `entry-account` | Left group order | Intelligence before Launch | Launch before Intelligence | `shots/entry-account-pair.png` | drift | T-1038 |
| `entry-account` | Sidebar icons | Hugeicons font | SVG paths in icon wrapper | `shots/entry-account-pair.png` | drift | T-1038 |
| `entry-account` | Profile disclosure | prototype glyph | SVG chevron | `shots/entry-account-pair.png` | drift | T-1038 |
| `entry-account` | Sidebar slot 2 | Seats | Brand kit inserted | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | Sidebar before account | Sharing directly above | Wiki sources inserted | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | Secondary header action | none | Guide beside close | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | Dismiss icon | font cross | SVG cross | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | Changes indicator | amber unsaved dot and discard hint | clean state starts without amber warning | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | Profile arrangement | photo and name share a line | two separate rows | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | Avatar action | Change photo | Add photo with format guidance | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | Email value | boxed field | plain text | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | Time zone | absent | personal zone row | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | Sessions | absent | sign out controls | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | Wiki | absent | default source control below fold | `shots/entry-account-pair.png` | drift | T-1042 |
| `entry-account` | Save | active | disabled until edited | `shots/entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | canvas · h | `1739.17` | `2751.02` | `shots/dark-entry-account-pair.png` | drift | T-1037 |
| `dark-entry-account` | logo · gap | `12px` | `0px` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | tabs · x | `344.75` | `321.47` | `shots/dark-entry-account-pair.png` | drift | T-1038 |
| `dark-entry-account` | tabs · w | `490.3` | `586.86` | `shots/dark-entry-account-pair.png` | drift | T-1038 |
| `dark-entry-account` | tabs · gap | `2px` | `0px` | `shots/dark-entry-account-pair.png` | drift | T-1038 |
| `dark-entry-account` | overview · x | `352.75` | `329.47` | `shots/dark-entry-account-pair.png` | drift | T-1038 |
| `dark-entry-account` | overview · w | `90.36` | `90.39` | `shots/dark-entry-account-pair.png` | drift | T-1038 |
| `dark-entry-account` | overview · background color | `rgb(238, 240, 244)` | `rgba(0, 0, 0, 0)` | `shots/dark-entry-account-pair.png` | drift | T-1038 |
| `dark-entry-account` | overview · box shadow | `rgba(0, 0, 0, 0.45) 0px 1px 2px 0px, rgba(0, 0, 0, 0.4) 0px 2px 5px -2px` | `none` | `shots/dark-entry-account-pair.png` | drift | T-1038 |
| `dark-entry-account` | overview · line height | `21.75px` | `18px` | `shots/dark-entry-account-pair.png` | drift | T-1038 |
| `dark-entry-account` | overview · color | `rgb(17, 19, 24)` | `rgb(205, 210, 218)` | `shots/dark-entry-account-pair.png` | drift | T-1038 |
| `dark-entry-account` | people · x | `445.11` | `421.86` | `shots/dark-entry-account-pair.png` | drift | T-1038 |
| `dark-entry-account` | people · w | `72.97` | `72.94` | `shots/dark-entry-account-pair.png` | drift | T-1038 |
| `dark-entry-account` | people · line height | `21.75px` | `18px` | `shots/dark-entry-account-pair.png` | drift | T-1038 |
| `dark-entry-account` | meetings · x | `520.08` | `496.8` | `shots/dark-entry-account-pair.png` | drift | T-1038 |
| `dark-entry-account` | meetings · w | `89.38` | `89.39` | `shots/dark-entry-account-pair.png` | drift | T-1038 |
| `dark-entry-account` | meetings · line height | `21.75px` | `18px` | `shots/dark-entry-account-pair.png` | drift | T-1038 |
| `dark-entry-account` | tasks · x | `611.45` | `684.67` | `shots/dark-entry-account-pair.png` | drift | T-1038 |
| `dark-entry-account` | tasks · line height | `21.75px` | `18px` | `shots/dark-entry-account-pair.png` | drift | T-1038 |
| `dark-entry-account` | ministries · x | `677.11` | `750.33` | `shots/dark-entry-account-pair.png` | drift | T-1038 |
| `dark-entry-account` | ministries · w | `92.67` | `92.72` | `shots/dark-entry-account-pair.png` | drift | T-1038 |
| `dark-entry-account` | ministries · line height | `21.75px` | `18px` | `shots/dark-entry-account-pair.png` | drift | T-1038 |
| `dark-entry-account` | wiki · x | `771.78` | `845.05` | `shots/dark-entry-account-pair.png` | drift | T-1038 |
| `dark-entry-account` | wiki · w | `55.27` | `55.28` | `shots/dark-entry-account-pair.png` | drift | T-1038 |
| `dark-entry-account` | wiki · line height | `21.75px` | `18px` | `shots/dark-entry-account-pair.png` | drift | T-1038 |
| `dark-entry-account` | utilities · x | `968.69` | `1018.69` | `shots/dark-entry-account-pair.png` | drift | T-1038 |
| `dark-entry-account` | utilities · w | `227.52` | `177.52` | `shots/dark-entry-account-pair.png` | drift | T-1038 |
| `dark-entry-account` | sections · y | `325` | `344.5` | `shots/dark-entry-account-pair.png` | drift | T-1038 |
| `dark-entry-account` | sections · h | `222` | `170` | `shots/dark-entry-account-pair.png` | drift | T-1038 |
| `dark-entry-account` | scrim · padding | `40px` | `0px` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | scrim · background color | `rgba(24, 29, 25, 0.32)` | `oklab(0.224023 -0.00936822 0.00514576 / 0.28)` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | panel · box shadow | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px, rgba(255, 255, 255, 0.05) 0px 0px 0px 1px inset` | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | heading · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | seats · y | `207.89` | `251.89` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | notifications · y | `251.89` | `295.89` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | sharing · y | `295.89` | `339.89` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | account · y | `339.89` | `427.89` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | note · y | `753.22` | `756` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | note · h | `34.78` | `32` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | note · line height | `17.4px` | `16px` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | close · x | `1166.5` | `1170.5` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | close · padding | `1px 6px` | `0px` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | title · x | `464.5` | `460.5` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | title · y | `116` | `112` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | title · w | `736` | `144.41` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | title · h | `37.69` | `36` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | title · line height | `37.7px` | `29.9px` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | subtitle · x | `464.5` | `460.5` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | subtitle · y | `161.69` | `149.89` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | subtitle · w | `736` | `644` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | subtitle · color | `rgb(177, 183, 194)` | `rgb(138, 145, 158)` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | photo row · y | `205.98` | `194.19` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | photo row · w | `736` | `721` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | photo row · h | `100` | `116.83` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | photo row · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | photo label · y | `223.98` | `212.19` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | photo label · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | avatar · y | `223.98` | `212.19` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | avatar · border radius | `50%` | `3.35544e+07px` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | cancel · x | `1064.2` | `1064.19` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | save · x | `1143.2` | `1143.19` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | save · w | `69.3` | `69.31` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | save · opacity | `1` | `0.45` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | footer · y | `737` | `738` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | footer · h | `73` | `72` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | footer · background color | `rgb(22, 26, 31)` | `rgba(0, 0, 0, 0)` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | footer · border top | `1px solid rgba(255, 255, 255, 0.07)` | `none` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | footer · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | password action · y | `423.97` | `516` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | password action · w | `133.47` | `133.23` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | password action · line height | `18.85px` | `18.5714px` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | password row · y | `404.97` | `497` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | password row · w | `736` | `721` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | password row · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | change email · x | `1129.83` | `941.91` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | change email · y | `329.98` | `417.02` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | change email · w | `70.67` | `70.61` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | change email · line height | `18.85px` | `18.5714px` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | name field · x | `788.5` | `708.5` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | name field · y | `233.98` | `336.02` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | name field · w | `285.62` | `477` | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | Top tab sequence | Meetings then Tasks | Messages inserted after Meetings | `shots/dark-entry-account-pair.png` | drift | T-1038 |
| `dark-entry-account` | Utility search | magnifier before bell | no magnifier for this viewer | `shots/dark-entry-account-pair.png` | drift | T-1038 |
| `dark-entry-account` | Left group order | Intelligence before Launch | Launch before Intelligence | `shots/dark-entry-account-pair.png` | drift | T-1038 |
| `dark-entry-account` | Sidebar icons | Hugeicons font | SVG paths in icon wrapper | `shots/dark-entry-account-pair.png` | drift | T-1038 |
| `dark-entry-account` | Profile disclosure | prototype glyph | SVG chevron | `shots/dark-entry-account-pair.png` | drift | T-1038 |
| `dark-entry-account` | Sidebar slot 2 | Seats | Brand kit inserted | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | Sidebar before account | Sharing directly above | Wiki sources inserted | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | Secondary header action | none | Guide beside close | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | Dismiss icon | font cross | SVG cross | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | Changes indicator | amber unsaved dot and discard hint | clean state starts without amber warning | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | Profile arrangement | photo and name share a line | two separate rows | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | Avatar action | Change photo | Add photo with format guidance | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | Email value | boxed field | plain text | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | Time zone | absent | personal zone row | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | Sessions | absent | sign out controls | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | Wiki | absent | default source control below fold | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `dark-entry-account` | Save | active | disabled until edited | `shots/dark-entry-account-pair.png` | drift | T-1042 |
| `entry-church` | canvas · h | `1739.17` | `2751.02` | `shots/entry-church-pair.png` | drift | T-1037 |
| `entry-church` | logo · gap | `12px` | `0px` | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | tabs · x | `344.75` | `321.47` | `shots/entry-church-pair.png` | drift | T-1038 |
| `entry-church` | tabs · w | `490.3` | `586.86` | `shots/entry-church-pair.png` | drift | T-1038 |
| `entry-church` | tabs · gap | `2px` | `0px` | `shots/entry-church-pair.png` | drift | T-1038 |
| `entry-church` | overview · x | `352.75` | `329.47` | `shots/entry-church-pair.png` | drift | T-1038 |
| `entry-church` | overview · w | `90.36` | `90.39` | `shots/entry-church-pair.png` | drift | T-1038 |
| `entry-church` | overview · background color | `rgb(24, 29, 25)` | `rgba(0, 0, 0, 0)` | `shots/entry-church-pair.png` | drift | T-1038 |
| `entry-church` | overview · box shadow | `rgba(24, 29, 25, 0.14) 0px 1px 2px 0px, rgba(24, 29, 25, 0.16) 0px 2px 5px -2px` | `none` | `shots/entry-church-pair.png` | drift | T-1038 |
| `entry-church` | overview · line height | `21.75px` | `18px` | `shots/entry-church-pair.png` | drift | T-1038 |
| `entry-church` | overview · color | `rgb(255, 255, 255)` | `rgb(52, 56, 67)` | `shots/entry-church-pair.png` | drift | T-1038 |
| `entry-church` | people · x | `445.11` | `421.86` | `shots/entry-church-pair.png` | drift | T-1038 |
| `entry-church` | people · w | `72.97` | `72.94` | `shots/entry-church-pair.png` | drift | T-1038 |
| `entry-church` | people · line height | `21.75px` | `18px` | `shots/entry-church-pair.png` | drift | T-1038 |
| `entry-church` | meetings · x | `520.08` | `496.8` | `shots/entry-church-pair.png` | drift | T-1038 |
| `entry-church` | meetings · w | `89.38` | `89.39` | `shots/entry-church-pair.png` | drift | T-1038 |
| `entry-church` | meetings · line height | `21.75px` | `18px` | `shots/entry-church-pair.png` | drift | T-1038 |
| `entry-church` | tasks · x | `611.45` | `684.67` | `shots/entry-church-pair.png` | drift | T-1038 |
| `entry-church` | tasks · line height | `21.75px` | `18px` | `shots/entry-church-pair.png` | drift | T-1038 |
| `entry-church` | ministries · x | `677.11` | `750.33` | `shots/entry-church-pair.png` | drift | T-1038 |
| `entry-church` | ministries · w | `92.67` | `92.72` | `shots/entry-church-pair.png` | drift | T-1038 |
| `entry-church` | ministries · line height | `21.75px` | `18px` | `shots/entry-church-pair.png` | drift | T-1038 |
| `entry-church` | wiki · x | `771.78` | `845.05` | `shots/entry-church-pair.png` | drift | T-1038 |
| `entry-church` | wiki · w | `55.27` | `55.28` | `shots/entry-church-pair.png` | drift | T-1038 |
| `entry-church` | wiki · line height | `21.75px` | `18px` | `shots/entry-church-pair.png` | drift | T-1038 |
| `entry-church` | utilities · x | `968.69` | `1018.69` | `shots/entry-church-pair.png` | drift | T-1038 |
| `entry-church` | utilities · w | `227.52` | `177.52` | `shots/entry-church-pair.png` | drift | T-1038 |
| `entry-church` | sections · y | `325` | `344.5` | `shots/entry-church-pair.png` | drift | T-1038 |
| `entry-church` | sections · h | `222` | `170` | `shots/entry-church-pair.png` | drift | T-1038 |
| `entry-church` | scrim · padding | `40px` | `0px` | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | scrim · background color | `rgba(24, 29, 25, 0.32)` | `oklab(0.224023 -0.00936822 0.00514576 / 0.28)` | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | panel · box shadow | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px, rgba(255, 255, 255, 0.85) 0px 0px 0px 1px inset` | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px` | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | seats · y | `207.89` | `251.89` | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | notifications · y | `251.89` | `295.89` | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | sharing · y | `295.89` | `339.89` | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | account · y | `339.89` | `427.89` | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | note · y | `753.22` | `756` | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | note · h | `34.78` | `32` | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | note · line height | `17.4px` | `16px` | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | close · x | `1166.5` | `1170.5` | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | close · padding | `1px 6px` | `0px` | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | title · x | `464.5` | `460.5` | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | title · y | `116` | `112` | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | title · w | `736` | `160.33` | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | title · h | `37.69` | `36` | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | title · line height | `37.7px` | `29.9px` | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | subtitle · x | `464.5` | `460.5` | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | subtitle · y | `161.69` | `149.89` | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | subtitle · w | `736` | `644` | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | subtitle · color | `rgb(77, 83, 97)` | `rgb(102, 108, 120)` | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | first row · y | `205.98` | `194.19` | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | first row · w | `736` | `721` | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | first row · h | `80` | `86` | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | label · y | `223.98` | `212.19` | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | hint · y | `248.28` | `236.48` | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | name · y | `223.98` | `218.19` | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | name · w | `492` | `477` | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | text · y | `234.83` | `218.19` | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | text · w | `464` | `449` | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | text · h | `22.3` | `44` | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | text · padding | `1px 2px` | `0px` | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | cancel · x | `1064.2` | `1064.19` | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | save · x | `1143.2` | `1143.19` | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | save · w | `69.3` | `69.31` | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | save · opacity | `1` | `0.45` | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | footer · y | `737` | `738` | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | footer · h | `73` | `72` | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | footer · background color | `rgb(250, 251, 252)` | `rgba(0, 0, 0, 0)` | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | footer · border top | `1px solid rgba(22, 30, 46, 0.075)` | `none` | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | Top tab sequence | Meetings then Tasks | Messages inserted after Meetings | `shots/entry-church-pair.png` | drift | T-1038 |
| `entry-church` | Utility search | magnifier before bell | no magnifier for this viewer | `shots/entry-church-pair.png` | drift | T-1038 |
| `entry-church` | Left group order | Intelligence before Launch | Launch before Intelligence | `shots/entry-church-pair.png` | drift | T-1038 |
| `entry-church` | Sidebar icons | Hugeicons font | SVG paths in icon wrapper | `shots/entry-church-pair.png` | drift | T-1038 |
| `entry-church` | Profile disclosure | prototype glyph | SVG chevron | `shots/entry-church-pair.png` | drift | T-1038 |
| `entry-church` | Sidebar slot 2 | Seats | Brand kit inserted | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | Sidebar before account | Sharing directly above | Wiki sources inserted | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | Secondary header action | none | Guide beside close | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | Dismiss icon | font cross | SVG cross | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | Changes indicator | amber unsaved dot and discard hint | clean state starts without amber warning | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | Area label | Area | Address | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | First address field | planting area | street | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | City | paired with area | below street | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | Region field | no state field in row | state or province | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | Country | absent | separate control | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | Lead planter | absent | readout before address | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | Reporting region | absent | region chooser | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | Attestation | dated inline area badge | no badge in profile | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | Time zone | visible select | Change time zone below address | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | Inactive threshold | four segmented choices | numeric days below fold | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | Warning threshold | absent | extra numeric input | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | Digest delivery | time and cadence on one row | off, daily, weekly and weekday controls below fold | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | Danger zone | absent | owner deletion action at bottom | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | Save | active against dirty example | disabled before editing | `shots/entry-church-pair.png` | drift | T-1042 |
| `entry-church` | Backdrop | live populated dashboard | seeded first-week checklist remains visible | `shots/entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | canvas · h | `1739.17` | `2751.02` | `shots/dark-entry-church-pair.png` | drift | T-1037 |
| `dark-entry-church` | logo · gap | `12px` | `0px` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | tabs · x | `344.75` | `321.47` | `shots/dark-entry-church-pair.png` | drift | T-1038 |
| `dark-entry-church` | tabs · w | `490.3` | `586.86` | `shots/dark-entry-church-pair.png` | drift | T-1038 |
| `dark-entry-church` | tabs · gap | `2px` | `0px` | `shots/dark-entry-church-pair.png` | drift | T-1038 |
| `dark-entry-church` | overview · x | `352.75` | `329.47` | `shots/dark-entry-church-pair.png` | drift | T-1038 |
| `dark-entry-church` | overview · w | `90.36` | `90.39` | `shots/dark-entry-church-pair.png` | drift | T-1038 |
| `dark-entry-church` | overview · background color | `rgb(238, 240, 244)` | `rgba(0, 0, 0, 0)` | `shots/dark-entry-church-pair.png` | drift | T-1038 |
| `dark-entry-church` | overview · box shadow | `rgba(0, 0, 0, 0.45) 0px 1px 2px 0px, rgba(0, 0, 0, 0.4) 0px 2px 5px -2px` | `none` | `shots/dark-entry-church-pair.png` | drift | T-1038 |
| `dark-entry-church` | overview · line height | `21.75px` | `18px` | `shots/dark-entry-church-pair.png` | drift | T-1038 |
| `dark-entry-church` | overview · color | `rgb(17, 19, 24)` | `rgb(205, 210, 218)` | `shots/dark-entry-church-pair.png` | drift | T-1038 |
| `dark-entry-church` | people · x | `445.11` | `421.86` | `shots/dark-entry-church-pair.png` | drift | T-1038 |
| `dark-entry-church` | people · w | `72.97` | `72.94` | `shots/dark-entry-church-pair.png` | drift | T-1038 |
| `dark-entry-church` | people · line height | `21.75px` | `18px` | `shots/dark-entry-church-pair.png` | drift | T-1038 |
| `dark-entry-church` | meetings · x | `520.08` | `496.8` | `shots/dark-entry-church-pair.png` | drift | T-1038 |
| `dark-entry-church` | meetings · w | `89.38` | `89.39` | `shots/dark-entry-church-pair.png` | drift | T-1038 |
| `dark-entry-church` | meetings · line height | `21.75px` | `18px` | `shots/dark-entry-church-pair.png` | drift | T-1038 |
| `dark-entry-church` | tasks · x | `611.45` | `684.67` | `shots/dark-entry-church-pair.png` | drift | T-1038 |
| `dark-entry-church` | tasks · line height | `21.75px` | `18px` | `shots/dark-entry-church-pair.png` | drift | T-1038 |
| `dark-entry-church` | ministries · x | `677.11` | `750.33` | `shots/dark-entry-church-pair.png` | drift | T-1038 |
| `dark-entry-church` | ministries · w | `92.67` | `92.72` | `shots/dark-entry-church-pair.png` | drift | T-1038 |
| `dark-entry-church` | ministries · line height | `21.75px` | `18px` | `shots/dark-entry-church-pair.png` | drift | T-1038 |
| `dark-entry-church` | wiki · x | `771.78` | `845.05` | `shots/dark-entry-church-pair.png` | drift | T-1038 |
| `dark-entry-church` | wiki · w | `55.27` | `55.28` | `shots/dark-entry-church-pair.png` | drift | T-1038 |
| `dark-entry-church` | wiki · line height | `21.75px` | `18px` | `shots/dark-entry-church-pair.png` | drift | T-1038 |
| `dark-entry-church` | utilities · x | `968.69` | `1018.69` | `shots/dark-entry-church-pair.png` | drift | T-1038 |
| `dark-entry-church` | utilities · w | `227.52` | `177.52` | `shots/dark-entry-church-pair.png` | drift | T-1038 |
| `dark-entry-church` | sections · y | `325` | `344.5` | `shots/dark-entry-church-pair.png` | drift | T-1038 |
| `dark-entry-church` | sections · h | `222` | `170` | `shots/dark-entry-church-pair.png` | drift | T-1038 |
| `dark-entry-church` | scrim · padding | `40px` | `0px` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | scrim · background color | `rgba(24, 29, 25, 0.32)` | `oklab(0.224023 -0.00936822 0.00514576 / 0.28)` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | panel · box shadow | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px, rgba(255, 255, 255, 0.05) 0px 0px 0px 1px inset` | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | heading · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | seats · y | `207.89` | `251.89` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | notifications · y | `251.89` | `295.89` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | sharing · y | `295.89` | `339.89` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | account · y | `339.89` | `427.89` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | note · y | `753.22` | `756` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | note · h | `34.78` | `32` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | note · line height | `17.4px` | `16px` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | close · x | `1166.5` | `1170.5` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | close · padding | `1px 6px` | `0px` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | title · x | `464.5` | `460.5` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | title · y | `116` | `112` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | title · w | `736` | `160.33` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | title · h | `37.69` | `36` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | title · line height | `37.7px` | `29.9px` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | subtitle · x | `464.5` | `460.5` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | subtitle · y | `161.69` | `149.89` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | subtitle · w | `736` | `644` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | subtitle · color | `rgb(177, 183, 194)` | `rgb(138, 145, 158)` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | first row · y | `205.98` | `194.19` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | first row · w | `736` | `721` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | first row · h | `80` | `86` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | first row · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | label · y | `223.98` | `212.19` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | label · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | hint · y | `248.28` | `236.48` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | name · y | `223.98` | `218.19` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | name · w | `492` | `477` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | text · y | `234.83` | `218.19` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | text · w | `464` | `449` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | text · h | `22.3` | `44` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | text · padding | `1px 2px` | `0px` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | cancel · x | `1064.2` | `1064.19` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | save · x | `1143.2` | `1143.19` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | save · w | `69.3` | `69.31` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | save · opacity | `1` | `0.45` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | footer · y | `737` | `738` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | footer · h | `73` | `72` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | footer · background color | `rgb(22, 26, 31)` | `rgba(0, 0, 0, 0)` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | footer · border top | `1px solid rgba(255, 255, 255, 0.07)` | `none` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | footer · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | Top tab sequence | Meetings then Tasks | Messages inserted after Meetings | `shots/dark-entry-church-pair.png` | drift | T-1038 |
| `dark-entry-church` | Utility search | magnifier before bell | no magnifier for this viewer | `shots/dark-entry-church-pair.png` | drift | T-1038 |
| `dark-entry-church` | Left group order | Intelligence before Launch | Launch before Intelligence | `shots/dark-entry-church-pair.png` | drift | T-1038 |
| `dark-entry-church` | Sidebar icons | Hugeicons font | SVG paths in icon wrapper | `shots/dark-entry-church-pair.png` | drift | T-1038 |
| `dark-entry-church` | Profile disclosure | prototype glyph | SVG chevron | `shots/dark-entry-church-pair.png` | drift | T-1038 |
| `dark-entry-church` | Sidebar slot 2 | Seats | Brand kit inserted | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | Sidebar before account | Sharing directly above | Wiki sources inserted | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | Secondary header action | none | Guide beside close | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | Dismiss icon | font cross | SVG cross | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | Changes indicator | amber unsaved dot and discard hint | clean state starts without amber warning | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | Area label | Area | Address | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | First address field | planting area | street | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | City | paired with area | below street | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | Region field | no state field in row | state or province | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | Country | absent | separate control | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | Lead planter | absent | readout before address | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | Reporting region | absent | region chooser | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | Attestation | dated inline area badge | no badge in profile | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | Time zone | visible select | Change time zone below address | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | Inactive threshold | four segmented choices | numeric days below fold | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | Warning threshold | absent | extra numeric input | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | Digest delivery | time and cadence on one row | off, daily, weekly and weekday controls below fold | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | Danger zone | absent | owner deletion action at bottom | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | Save | active against dirty example | disabled before editing | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `dark-entry-church` | Backdrop | live populated dashboard | seeded first-week checklist remains visible | `shots/dark-entry-church-pair.png` | drift | T-1042 |
| `entry-notifications` | canvas · h | `1739.17` | `2751.02` | `shots/entry-notifications-pair.png` | drift | T-1037 |
| `entry-notifications` | logo · gap | `12px` | `0px` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | tabs · x | `344.75` | `321.47` | `shots/entry-notifications-pair.png` | drift | T-1038 |
| `entry-notifications` | tabs · w | `490.3` | `586.86` | `shots/entry-notifications-pair.png` | drift | T-1038 |
| `entry-notifications` | tabs · gap | `2px` | `0px` | `shots/entry-notifications-pair.png` | drift | T-1038 |
| `entry-notifications` | overview · x | `352.75` | `329.47` | `shots/entry-notifications-pair.png` | drift | T-1038 |
| `entry-notifications` | overview · w | `90.36` | `90.39` | `shots/entry-notifications-pair.png` | drift | T-1038 |
| `entry-notifications` | overview · background color | `rgb(24, 29, 25)` | `rgba(0, 0, 0, 0)` | `shots/entry-notifications-pair.png` | drift | T-1038 |
| `entry-notifications` | overview · box shadow | `rgba(24, 29, 25, 0.14) 0px 1px 2px 0px, rgba(24, 29, 25, 0.16) 0px 2px 5px -2px` | `none` | `shots/entry-notifications-pair.png` | drift | T-1038 |
| `entry-notifications` | overview · line height | `21.75px` | `18px` | `shots/entry-notifications-pair.png` | drift | T-1038 |
| `entry-notifications` | overview · color | `rgb(255, 255, 255)` | `rgb(52, 56, 67)` | `shots/entry-notifications-pair.png` | drift | T-1038 |
| `entry-notifications` | people · x | `445.11` | `421.86` | `shots/entry-notifications-pair.png` | drift | T-1038 |
| `entry-notifications` | people · w | `72.97` | `72.94` | `shots/entry-notifications-pair.png` | drift | T-1038 |
| `entry-notifications` | people · line height | `21.75px` | `18px` | `shots/entry-notifications-pair.png` | drift | T-1038 |
| `entry-notifications` | meetings · x | `520.08` | `496.8` | `shots/entry-notifications-pair.png` | drift | T-1038 |
| `entry-notifications` | meetings · w | `89.38` | `89.39` | `shots/entry-notifications-pair.png` | drift | T-1038 |
| `entry-notifications` | meetings · line height | `21.75px` | `18px` | `shots/entry-notifications-pair.png` | drift | T-1038 |
| `entry-notifications` | tasks · x | `611.45` | `684.67` | `shots/entry-notifications-pair.png` | drift | T-1038 |
| `entry-notifications` | tasks · line height | `21.75px` | `18px` | `shots/entry-notifications-pair.png` | drift | T-1038 |
| `entry-notifications` | ministries · x | `677.11` | `750.33` | `shots/entry-notifications-pair.png` | drift | T-1038 |
| `entry-notifications` | ministries · w | `92.67` | `92.72` | `shots/entry-notifications-pair.png` | drift | T-1038 |
| `entry-notifications` | ministries · line height | `21.75px` | `18px` | `shots/entry-notifications-pair.png` | drift | T-1038 |
| `entry-notifications` | wiki · x | `771.78` | `845.05` | `shots/entry-notifications-pair.png` | drift | T-1038 |
| `entry-notifications` | wiki · w | `55.27` | `55.28` | `shots/entry-notifications-pair.png` | drift | T-1038 |
| `entry-notifications` | wiki · line height | `21.75px` | `18px` | `shots/entry-notifications-pair.png` | drift | T-1038 |
| `entry-notifications` | utilities · x | `968.69` | `1018.69` | `shots/entry-notifications-pair.png` | drift | T-1038 |
| `entry-notifications` | utilities · w | `227.52` | `177.52` | `shots/entry-notifications-pair.png` | drift | T-1038 |
| `entry-notifications` | sections · y | `325` | `344.5` | `shots/entry-notifications-pair.png` | drift | T-1038 |
| `entry-notifications` | sections · h | `222` | `170` | `shots/entry-notifications-pair.png` | drift | T-1038 |
| `entry-notifications` | scrim · padding | `40px` | `0px` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | scrim · background color | `rgba(24, 29, 25, 0.32)` | `oklab(0.224023 -0.00936822 0.00514576 / 0.28)` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | panel · box shadow | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px, rgba(255, 255, 255, 0.85) 0px 0px 0px 1px inset` | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | seats · y | `207.89` | `251.89` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | notifications · y | `251.89` | `295.89` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | sharing · y | `295.89` | `339.89` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | account · y | `339.89` | `427.89` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | note · y | `753.22` | `756` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | note · h | `34.78` | `32` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | note · line height | `17.4px` | `16px` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | close · x | `1151.5` | `1170.5` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | close · padding | `1px 6px` | `0px` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | title · x | `464.5` | `460.5` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | title · y | `116` | `112` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | title · w | `721` | `140.75` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | title · h | `37.69` | `36` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | title · line height | `37.7px` | `29.9px` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | subtitle · x | `464.5` | `460.5` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | subtitle · y | `161.69` | `149.89` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | subtitle · w | `721` | `644` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | subtitle · color | `rgb(77, 83, 97)` | `rgb(102, 108, 120)` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | table · y | `205.98` | `331.05` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | table · h | `349.55` | `28.56` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | what · y | `205.98` | `331.05` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | what · w | `501` | `481` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | what · h | `29.34` | `28.56` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | what · padding | `0px 8px 10px` | `0px 0px 10px` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | what · line height | `18.85px` | `18.5714px` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | in app · x | `965.5` | `945.5` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | in app · y | `205.98` | `331.05` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | in app · w | `110` | `120` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | in app · h | `29.34` | `28.56` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | in app · padding | `0px 8px 10px` | `0px 0px 10px` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | in app · line height | `18.85px` | `18.5714px` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | email · x | `1075.5` | `1065.5` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | email · y | `205.98` | `331.05` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | email · w | `110` | `120` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | email · h | `29.34` | `28.56` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | email · padding | `0px 8px 10px` | `0px 0px 10px` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | email · line height | `18.85px` | `18.5714px` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | row · y | `235.33` | `360.11` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | row · h | `64.14` | `63.86` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | row · border top | `none` | `1px solid rgba(22, 30, 46, 0.075)` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | category · x | `472.5` | `464.5` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | category · y | `247.83` | `372.61` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | category · w | `485` | `473` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | hint · x | `472.5` | `464.5` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | hint · y | `268.12` | `392.91` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | hint · w | `485` | `473` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | hint · h | `18.84` | `18.56` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | hint · line height | `18.85px` | `18.5714px` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | switch · x | `996.5` | `969.5` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | switch · y | `250.75` | `375.39` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | switch · box shadow | `rgba(24, 29, 25, 0.08) 0px 1px 2px 0px inset` | `rgb(11, 92, 56) 0px 0px 0px 1px inset` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | mail switch · x | `1106.5` | `1089.5` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | mail switch · y | `250.75` | `375.39` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | mail switch · box shadow | `rgba(24, 29, 25, 0.08) 0px 1px 2px 0px inset` | `rgb(11, 92, 56) 0px 0px 0px 1px inset` | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | Top tab sequence | Meetings then Tasks | Messages inserted after Meetings | `shots/entry-notifications-pair.png` | drift | T-1038 |
| `entry-notifications` | Utility search | magnifier before bell | no magnifier for this viewer | `shots/entry-notifications-pair.png` | drift | T-1038 |
| `entry-notifications` | Left group order | Intelligence before Launch | Launch before Intelligence | `shots/entry-notifications-pair.png` | drift | T-1038 |
| `entry-notifications` | Sidebar icons | Hugeicons font | SVG paths in icon wrapper | `shots/entry-notifications-pair.png` | drift | T-1038 |
| `entry-notifications` | Profile disclosure | prototype glyph | SVG chevron | `shots/entry-notifications-pair.png` | drift | T-1038 |
| `entry-notifications` | Sidebar slot 2 | Seats | Brand kit inserted | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | Sidebar before account | Sharing directly above | Wiki sources inserted | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | Secondary header action | none | Guide beside close | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | Dismiss icon | font cross | SVG cross | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | Changes indicator | amber unsaved dot and discard hint | clean state starts without amber warning | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | First block | matrix | device reminder opt-in | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | Due and overdue | one preference row | two rows | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | Meeting announcements | absent | additional row | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | Meeting reminder | second row | below announcement | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | New guests | single RSVP and guest category | no equivalent category in CATEGORY_TEXT | `shots/entry-notifications-pair.png` | not built yet | deferred |
| `entry-notifications` | Digest | absent | cadence selector within matrix | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | Connections | absent | additional switch pair | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | Milestones | one launch row | phase and launch rows | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `entry-notifications` | Footer | Cancel and Save | switch changes individually | `shots/entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | canvas · h | `1739.17` | `2751.02` | `shots/dark-entry-notifications-pair.png` | drift | T-1037 |
| `dark-entry-notifications` | logo · gap | `12px` | `0px` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | tabs · x | `344.75` | `321.47` | `shots/dark-entry-notifications-pair.png` | drift | T-1038 |
| `dark-entry-notifications` | tabs · w | `490.3` | `586.86` | `shots/dark-entry-notifications-pair.png` | drift | T-1038 |
| `dark-entry-notifications` | tabs · gap | `2px` | `0px` | `shots/dark-entry-notifications-pair.png` | drift | T-1038 |
| `dark-entry-notifications` | overview · x | `352.75` | `329.47` | `shots/dark-entry-notifications-pair.png` | drift | T-1038 |
| `dark-entry-notifications` | overview · w | `90.36` | `90.39` | `shots/dark-entry-notifications-pair.png` | drift | T-1038 |
| `dark-entry-notifications` | overview · background color | `rgb(238, 240, 244)` | `rgba(0, 0, 0, 0)` | `shots/dark-entry-notifications-pair.png` | drift | T-1038 |
| `dark-entry-notifications` | overview · box shadow | `rgba(0, 0, 0, 0.45) 0px 1px 2px 0px, rgba(0, 0, 0, 0.4) 0px 2px 5px -2px` | `none` | `shots/dark-entry-notifications-pair.png` | drift | T-1038 |
| `dark-entry-notifications` | overview · line height | `21.75px` | `18px` | `shots/dark-entry-notifications-pair.png` | drift | T-1038 |
| `dark-entry-notifications` | overview · color | `rgb(17, 19, 24)` | `rgb(205, 210, 218)` | `shots/dark-entry-notifications-pair.png` | drift | T-1038 |
| `dark-entry-notifications` | people · x | `445.11` | `421.86` | `shots/dark-entry-notifications-pair.png` | drift | T-1038 |
| `dark-entry-notifications` | people · w | `72.97` | `72.94` | `shots/dark-entry-notifications-pair.png` | drift | T-1038 |
| `dark-entry-notifications` | people · line height | `21.75px` | `18px` | `shots/dark-entry-notifications-pair.png` | drift | T-1038 |
| `dark-entry-notifications` | meetings · x | `520.08` | `496.8` | `shots/dark-entry-notifications-pair.png` | drift | T-1038 |
| `dark-entry-notifications` | meetings · w | `89.38` | `89.39` | `shots/dark-entry-notifications-pair.png` | drift | T-1038 |
| `dark-entry-notifications` | meetings · line height | `21.75px` | `18px` | `shots/dark-entry-notifications-pair.png` | drift | T-1038 |
| `dark-entry-notifications` | tasks · x | `611.45` | `684.67` | `shots/dark-entry-notifications-pair.png` | drift | T-1038 |
| `dark-entry-notifications` | tasks · line height | `21.75px` | `18px` | `shots/dark-entry-notifications-pair.png` | drift | T-1038 |
| `dark-entry-notifications` | ministries · x | `677.11` | `750.33` | `shots/dark-entry-notifications-pair.png` | drift | T-1038 |
| `dark-entry-notifications` | ministries · w | `92.67` | `92.72` | `shots/dark-entry-notifications-pair.png` | drift | T-1038 |
| `dark-entry-notifications` | ministries · line height | `21.75px` | `18px` | `shots/dark-entry-notifications-pair.png` | drift | T-1038 |
| `dark-entry-notifications` | wiki · x | `771.78` | `845.05` | `shots/dark-entry-notifications-pair.png` | drift | T-1038 |
| `dark-entry-notifications` | wiki · w | `55.27` | `55.28` | `shots/dark-entry-notifications-pair.png` | drift | T-1038 |
| `dark-entry-notifications` | wiki · line height | `21.75px` | `18px` | `shots/dark-entry-notifications-pair.png` | drift | T-1038 |
| `dark-entry-notifications` | utilities · x | `968.69` | `1018.69` | `shots/dark-entry-notifications-pair.png` | drift | T-1038 |
| `dark-entry-notifications` | utilities · w | `227.52` | `177.52` | `shots/dark-entry-notifications-pair.png` | drift | T-1038 |
| `dark-entry-notifications` | sections · y | `325` | `344.5` | `shots/dark-entry-notifications-pair.png` | drift | T-1038 |
| `dark-entry-notifications` | sections · h | `222` | `170` | `shots/dark-entry-notifications-pair.png` | drift | T-1038 |
| `dark-entry-notifications` | scrim · padding | `40px` | `0px` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | scrim · background color | `rgba(24, 29, 25, 0.32)` | `oklab(0.224023 -0.00936822 0.00514576 / 0.28)` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | panel · box shadow | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px, rgba(255, 255, 255, 0.05) 0px 0px 0px 1px inset` | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | heading · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | seats · y | `207.89` | `251.89` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | notifications · y | `251.89` | `295.89` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | sharing · y | `295.89` | `339.89` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | account · y | `339.89` | `427.89` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | note · y | `753.22` | `756` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | note · h | `34.78` | `32` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | note · line height | `17.4px` | `16px` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | close · x | `1151.5` | `1170.5` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | close · padding | `1px 6px` | `0px` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | title · x | `464.5` | `460.5` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | title · y | `116` | `112` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | title · w | `721` | `140.75` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | title · h | `37.69` | `36` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | title · line height | `37.7px` | `29.9px` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | subtitle · x | `464.5` | `460.5` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | subtitle · y | `161.69` | `149.89` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | subtitle · w | `721` | `644` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | subtitle · color | `rgb(177, 183, 194)` | `rgb(138, 145, 158)` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | table · y | `205.98` | `331.05` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | table · h | `349.55` | `28.56` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | what · y | `205.98` | `331.05` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | what · w | `501` | `481` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | what · h | `29.34` | `28.56` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | what · padding | `0px 8px 10px` | `0px 0px 10px` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | what · line height | `18.85px` | `18.5714px` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | in app · x | `965.5` | `945.5` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | in app · y | `205.98` | `331.05` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | in app · w | `110` | `120` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | in app · h | `29.34` | `28.56` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | in app · padding | `0px 8px 10px` | `0px 0px 10px` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | in app · line height | `18.85px` | `18.5714px` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | email · x | `1075.5` | `1065.5` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | email · y | `205.98` | `331.05` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | email · w | `110` | `120` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | email · h | `29.34` | `28.56` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | email · padding | `0px 8px 10px` | `0px 0px 10px` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | email · line height | `18.85px` | `18.5714px` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | row · y | `235.33` | `360.11` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | row · h | `64.14` | `63.86` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | row · border top | `none` | `1px solid rgba(255, 255, 255, 0.07)` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | category · x | `472.5` | `464.5` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | category · y | `247.83` | `372.61` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | category · w | `485` | `473` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | category · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | hint · x | `472.5` | `464.5` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | hint · y | `268.12` | `392.91` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | hint · w | `485` | `473` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | hint · h | `18.84` | `18.56` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | hint · line height | `18.85px` | `18.5714px` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | switch · x | `996.5` | `969.5` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | switch · y | `250.75` | `375.39` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | switch · box shadow | `rgba(24, 29, 25, 0.08) 0px 1px 2px 0px inset` | `rgb(178, 247, 205) 0px 0px 0px 1px inset` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | switch · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | mail switch · x | `1106.5` | `1089.5` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | mail switch · y | `250.75` | `375.39` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | mail switch · box shadow | `rgba(24, 29, 25, 0.08) 0px 1px 2px 0px inset` | `rgb(178, 247, 205) 0px 0px 0px 1px inset` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | mail switch · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | Top tab sequence | Meetings then Tasks | Messages inserted after Meetings | `shots/dark-entry-notifications-pair.png` | drift | T-1038 |
| `dark-entry-notifications` | Utility search | magnifier before bell | no magnifier for this viewer | `shots/dark-entry-notifications-pair.png` | drift | T-1038 |
| `dark-entry-notifications` | Left group order | Intelligence before Launch | Launch before Intelligence | `shots/dark-entry-notifications-pair.png` | drift | T-1038 |
| `dark-entry-notifications` | Sidebar icons | Hugeicons font | SVG paths in icon wrapper | `shots/dark-entry-notifications-pair.png` | drift | T-1038 |
| `dark-entry-notifications` | Profile disclosure | prototype glyph | SVG chevron | `shots/dark-entry-notifications-pair.png` | drift | T-1038 |
| `dark-entry-notifications` | Sidebar slot 2 | Seats | Brand kit inserted | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | Sidebar before account | Sharing directly above | Wiki sources inserted | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | Secondary header action | none | Guide beside close | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | Dismiss icon | font cross | SVG cross | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | Changes indicator | amber unsaved dot and discard hint | clean state starts without amber warning | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | First block | matrix | device reminder opt-in | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | Due and overdue | one preference row | two rows | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | Meeting announcements | absent | additional row | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | Meeting reminder | second row | below announcement | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | New guests | single RSVP and guest category | no equivalent category in CATEGORY_TEXT | `shots/dark-entry-notifications-pair.png` | not built yet | deferred |
| `dark-entry-notifications` | Digest | absent | cadence selector within matrix | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | Connections | absent | additional switch pair | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | Milestones | one launch row | phase and launch rows | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `dark-entry-notifications` | Footer | Cancel and Save | switch changes individually | `shots/dark-entry-notifications-pair.png` | drift | T-1042 |
| `member-settings` | canvas · h | `1739.17` | `900` | `shots/member-settings-pair.png` | drift | T-1037 |
| `member-settings` | tabs · x | `344.75` | `378.41` | `shots/member-settings-pair.png` | drift | T-1038 |
| `member-settings` | tabs · w | `490.3` | `490.38` | `shots/member-settings-pair.png` | drift | T-1038 |
| `member-settings` | tabs · gap | `2px` | `0px` | `shots/member-settings-pair.png` | drift | T-1038 |
| `member-settings` | panel · box shadow | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px, rgba(255, 255, 255, 0.85) 0px 0px 0px 1px inset` | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px` | `shots/member-settings-pair.png` | drift | T-1042 |
| `member-settings` | panel · opacity | `1` | `0.997308` | `shots/member-settings-pair.png` | drift | T-1042 |
| `member-settings` | close · x | `1151.5` | `1170.5` | `shots/member-settings-pair.png` | drift | T-1042 |
| `member-settings` | close · padding | `1px 6px` | `0px` | `shots/member-settings-pair.png` | drift | T-1042 |
| `member-settings` | title · x | `464.5` | `460.5` | `shots/member-settings-pair.png` | drift | T-1042 |
| `member-settings` | title · y | `116` | `112` | `shots/member-settings-pair.png` | drift | T-1042 |
| `member-settings` | title · w | `721` | `140.75` | `shots/member-settings-pair.png` | drift | T-1042 |
| `member-settings` | title · h | `37.69` | `36` | `shots/member-settings-pair.png` | drift | T-1042 |
| `member-settings` | title · line height | `37.7px` | `29.9px` | `shots/member-settings-pair.png` | drift | T-1042 |
| `member-settings` | subtitle · x | `464.5` | `460.5` | `shots/member-settings-pair.png` | drift | T-1042 |
| `member-settings` | subtitle · y | `161.69` | `149.89` | `shots/member-settings-pair.png` | drift | T-1042 |
| `member-settings` | subtitle · w | `721` | `644` | `shots/member-settings-pair.png` | drift | T-1042 |
| `member-settings` | subtitle · color | `rgb(77, 83, 97)` | `rgb(102, 108, 120)` | `shots/member-settings-pair.png` | drift | T-1042 |
| `member-settings` | notifications · y | `251.89` | `163.89` | `shots/member-settings-pair.png` | drift | T-1042 |
| `member-settings` | notifications · outline | `none` | `2px solid rgb(28, 91, 181)` | `shots/member-settings-pair.png` | drift | T-1042 |
| `member-settings` | sharing and privacy · y | `295.89` | `207.89` | `shots/member-settings-pair.png` | drift | T-1042 |
| `member-settings` | your account · y | `339.89` | `251.89` | `shots/member-settings-pair.png` | drift | T-1042 |
| `member-settings` | what · y | `205.98` | `210.19` | `shots/member-settings-pair.png` | drift | T-1042 |
| `member-settings` | what · w | `501` | `481` | `shots/member-settings-pair.png` | drift | T-1042 |
| `member-settings` | what · h | `29.34` | `28.56` | `shots/member-settings-pair.png` | drift | T-1042 |
| `member-settings` | what · padding | `0px 8px 10px` | `0px 0px 10px` | `shots/member-settings-pair.png` | drift | T-1042 |
| `member-settings` | what · line height | `18.85px` | `18.5714px` | `shots/member-settings-pair.png` | drift | T-1042 |
| `member-settings` | in app · x | `965.5` | `945.5` | `shots/member-settings-pair.png` | drift | T-1042 |
| `member-settings` | in app · y | `205.98` | `210.19` | `shots/member-settings-pair.png` | drift | T-1042 |
| `member-settings` | in app · w | `110` | `120` | `shots/member-settings-pair.png` | drift | T-1042 |
| `member-settings` | in app · h | `29.34` | `28.56` | `shots/member-settings-pair.png` | drift | T-1042 |
| `member-settings` | in app · padding | `0px 8px 10px` | `0px 0px 10px` | `shots/member-settings-pair.png` | drift | T-1042 |
| `member-settings` | in app · line height | `18.85px` | `18.5714px` | `shots/member-settings-pair.png` | drift | T-1042 |
| `member-settings` | email · x | `1075.5` | `1065.5` | `shots/member-settings-pair.png` | drift | T-1042 |
| `member-settings` | email · y | `205.98` | `210.19` | `shots/member-settings-pair.png` | drift | T-1042 |
| `member-settings` | email · w | `110` | `120` | `shots/member-settings-pair.png` | drift | T-1042 |
| `member-settings` | email · h | `29.34` | `28.56` | `shots/member-settings-pair.png` | drift | T-1042 |
| `member-settings` | email · padding | `0px 8px 10px` | `0px 0px 10px` | `shots/member-settings-pair.png` | drift | T-1042 |
| `member-settings` | email · line height | `18.85px` | `18.5714px` | `shots/member-settings-pair.png` | drift | T-1042 |
| `member-settings` | Heading actions | close only | Guide and Close | `shots/member-settings-pair.png` | drift | T-1042 |
| `member-settings` | Sidebar | five universal items | restricted section set for viewer | `shots/member-settings-pair.png` | drift | T-1042 |
| `member-settings` | Background | populated Overview | direct route shell | `shots/member-settings-pair.png` | drift | T-1042 |
| `member-settings` | Categories | five prototype rows | viewer-specific rows | `shots/member-settings-pair.png` | drift | T-1042 |
| `member-settings` | Footer actions | batch Save and Cancel | per-channel switches | `shots/member-settings-pair.png` | drift | T-1042 |
| `dark-member-settings` | canvas · h | `1739.17` | `900` | `shots/dark-member-settings-pair.png` | drift | T-1037 |
| `dark-member-settings` | tabs · x | `344.75` | `378.41` | `shots/dark-member-settings-pair.png` | drift | T-1038 |
| `dark-member-settings` | tabs · w | `490.3` | `490.38` | `shots/dark-member-settings-pair.png` | drift | T-1038 |
| `dark-member-settings` | tabs · gap | `2px` | `0px` | `shots/dark-member-settings-pair.png` | drift | T-1038 |
| `dark-member-settings` | panel · box shadow | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px, rgba(255, 255, 255, 0.05) 0px 0px 0px 1px inset` | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px` | `shots/dark-member-settings-pair.png` | drift | T-1042 |
| `dark-member-settings` | heading · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-member-settings-pair.png` | drift | T-1042 |
| `dark-member-settings` | close · x | `1151.5` | `1170.5` | `shots/dark-member-settings-pair.png` | drift | T-1042 |
| `dark-member-settings` | close · padding | `1px 6px` | `0px` | `shots/dark-member-settings-pair.png` | drift | T-1042 |
| `dark-member-settings` | title · x | `464.5` | `460.5` | `shots/dark-member-settings-pair.png` | drift | T-1042 |
| `dark-member-settings` | title · y | `116` | `112` | `shots/dark-member-settings-pair.png` | drift | T-1042 |
| `dark-member-settings` | title · w | `721` | `140.75` | `shots/dark-member-settings-pair.png` | drift | T-1042 |
| `dark-member-settings` | title · h | `37.69` | `36` | `shots/dark-member-settings-pair.png` | drift | T-1042 |
| `dark-member-settings` | title · line height | `37.7px` | `29.9px` | `shots/dark-member-settings-pair.png` | drift | T-1042 |
| `dark-member-settings` | title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-member-settings-pair.png` | drift | T-1042 |
| `dark-member-settings` | subtitle · x | `464.5` | `460.5` | `shots/dark-member-settings-pair.png` | drift | T-1042 |
| `dark-member-settings` | subtitle · y | `161.69` | `149.89` | `shots/dark-member-settings-pair.png` | drift | T-1042 |
| `dark-member-settings` | subtitle · w | `721` | `644` | `shots/dark-member-settings-pair.png` | drift | T-1042 |
| `dark-member-settings` | subtitle · color | `rgb(177, 183, 194)` | `rgb(138, 145, 158)` | `shots/dark-member-settings-pair.png` | drift | T-1042 |
| `dark-member-settings` | notifications · y | `251.89` | `163.89` | `shots/dark-member-settings-pair.png` | drift | T-1042 |
| `dark-member-settings` | notifications · outline | `none` | `2px solid rgb(169, 207, 255)` | `shots/dark-member-settings-pair.png` | drift | T-1042 |
| `dark-member-settings` | sharing and privacy · y | `295.89` | `207.89` | `shots/dark-member-settings-pair.png` | drift | T-1042 |
| `dark-member-settings` | your account · y | `339.89` | `251.89` | `shots/dark-member-settings-pair.png` | drift | T-1042 |
| `dark-member-settings` | what · y | `205.98` | `210.19` | `shots/dark-member-settings-pair.png` | drift | T-1042 |
| `dark-member-settings` | what · w | `501` | `481` | `shots/dark-member-settings-pair.png` | drift | T-1042 |
| `dark-member-settings` | what · h | `29.34` | `28.56` | `shots/dark-member-settings-pair.png` | drift | T-1042 |
| `dark-member-settings` | what · padding | `0px 8px 10px` | `0px 0px 10px` | `shots/dark-member-settings-pair.png` | drift | T-1042 |
| `dark-member-settings` | what · line height | `18.85px` | `18.5714px` | `shots/dark-member-settings-pair.png` | drift | T-1042 |
| `dark-member-settings` | in app · x | `965.5` | `945.5` | `shots/dark-member-settings-pair.png` | drift | T-1042 |
| `dark-member-settings` | in app · y | `205.98` | `210.19` | `shots/dark-member-settings-pair.png` | drift | T-1042 |
| `dark-member-settings` | in app · w | `110` | `120` | `shots/dark-member-settings-pair.png` | drift | T-1042 |
| `dark-member-settings` | in app · h | `29.34` | `28.56` | `shots/dark-member-settings-pair.png` | drift | T-1042 |
| `dark-member-settings` | in app · padding | `0px 8px 10px` | `0px 0px 10px` | `shots/dark-member-settings-pair.png` | drift | T-1042 |
| `dark-member-settings` | in app · line height | `18.85px` | `18.5714px` | `shots/dark-member-settings-pair.png` | drift | T-1042 |
| `dark-member-settings` | email · x | `1075.5` | `1065.5` | `shots/dark-member-settings-pair.png` | drift | T-1042 |
| `dark-member-settings` | email · y | `205.98` | `210.19` | `shots/dark-member-settings-pair.png` | drift | T-1042 |
| `dark-member-settings` | email · w | `110` | `120` | `shots/dark-member-settings-pair.png` | drift | T-1042 |
| `dark-member-settings` | email · h | `29.34` | `28.56` | `shots/dark-member-settings-pair.png` | drift | T-1042 |
| `dark-member-settings` | email · padding | `0px 8px 10px` | `0px 0px 10px` | `shots/dark-member-settings-pair.png` | drift | T-1042 |
| `dark-member-settings` | email · line height | `18.85px` | `18.5714px` | `shots/dark-member-settings-pair.png` | drift | T-1042 |
| `dark-member-settings` | Heading actions | close only | Guide and Close | `shots/dark-member-settings-pair.png` | drift | T-1042 |
| `dark-member-settings` | Sidebar | five universal items | restricted section set for viewer | `shots/dark-member-settings-pair.png` | drift | T-1042 |
| `dark-member-settings` | Background | populated Overview | direct route shell | `shots/dark-member-settings-pair.png` | drift | T-1042 |
| `dark-member-settings` | Categories | five prototype rows | viewer-specific rows | `shots/dark-member-settings-pair.png` | drift | T-1042 |
| `dark-member-settings` | Footer actions | batch Save and Cancel | per-channel switches | `shots/dark-member-settings-pair.png` | drift | T-1042 |
| `member-settings-sharing` | canvas · h | `1739.17` | `1412.44` | `shots/member-settings-sharing-pair.png` | drift | T-1037 |
| `member-settings-sharing` | tabs · x | `344.75` | `378.47` | `shots/member-settings-sharing-pair.png` | drift | T-1038 |
| `member-settings-sharing` | tabs · gap | `2px` | `0px` | `shots/member-settings-sharing-pair.png` | drift | T-1038 |
| `member-settings-sharing` | content · x | `432.5` | `312.5` | `shots/member-settings-sharing-pair.png` | drift | T-1042 |
| `member-settings-sharing` | content · y | `90` | `170.3` | `shots/member-settings-sharing-pair.png` | drift | T-1042 |
| `member-settings-sharing` | content · w | `800` | `880` | `shots/member-settings-sharing-pair.png` | drift | T-1042 |
| `member-settings-sharing` | content · h | `720` | `1146.14` | `shots/member-settings-sharing-pair.png` | drift | T-1042 |
| `member-settings-sharing` | content · gap | `0px` | `24px` | `shots/member-settings-sharing-pair.png` | drift | T-1042 |
| `member-settings-sharing` | title · x | `464.5` | `312.5` | `shots/member-settings-sharing-pair.png` | drift | T-1042 |
| `member-settings-sharing` | title · y | `116` | `170.3` | `shots/member-settings-sharing-pair.png` | drift | T-1042 |
| `member-settings-sharing` | title · w | `736` | `880` | `shots/member-settings-sharing-pair.png` | drift | T-1042 |
| `member-settings-sharing` | title · h | `37.69` | `42` | `shots/member-settings-sharing-pair.png` | drift | T-1042 |
| `member-settings-sharing` | title · font size | `26px` | `40px` | `shots/member-settings-sharing-pair.png` | drift | T-1042 |
| `member-settings-sharing` | title · line height | `37.7px` | `42px` | `shots/member-settings-sharing-pair.png` | drift | T-1042 |
| `member-settings-sharing` | title · letter spacing | `-0.52px` | `-0.8px` | `shots/member-settings-sharing-pair.png` | drift | T-1042 |
| `member-settings-sharing` | subtitle · x | `464.5` | `312.5` | `shots/member-settings-sharing-pair.png` | drift | T-1042 |
| `member-settings-sharing` | subtitle · y | `161.69` | `220.3` | `shots/member-settings-sharing-pair.png` | drift | T-1042 |
| `member-settings-sharing` | subtitle · w | `736` | `760` | `shots/member-settings-sharing-pair.png` | drift | T-1042 |
| `member-settings-sharing` | subtitle · h | `20.3` | `21.75` | `shots/member-settings-sharing-pair.png` | drift | T-1042 |
| `member-settings-sharing` | subtitle · font size | `14px` | `15px` | `shots/member-settings-sharing-pair.png` | drift | T-1042 |
| `member-settings-sharing` | subtitle · line height | `20.3px` | `21.75px` | `shots/member-settings-sharing-pair.png` | drift | T-1042 |
| `member-settings-sharing` | card · x | `464.5` | `312.5` | `shots/member-settings-sharing-pair.png` | drift | T-1042 |
| `member-settings-sharing` | card · y | `205.98` | `292.05` | `shots/member-settings-sharing-pair.png` | drift | T-1042 |
| `member-settings-sharing` | card · w | `736` | `880` | `shots/member-settings-sharing-pair.png` | drift | T-1042 |
| `member-settings-sharing` | card · h | `441.7` | `1024.39` | `shots/member-settings-sharing-pair.png` | drift | T-1042 |
| `member-settings-sharing` | card · padding | `20px 22px` | `26px 28px` | `shots/member-settings-sharing-pair.png` | drift | T-1042 |
| `member-settings-sharing` | Container | Settings overlay | standalone page | `shots/member-settings-sharing-pair.png` | drift | T-1042 |
| `member-settings-sharing` | Sidebar | visible | absent | `shots/member-settings-sharing-pair.png` | drift | T-1042 |
| `member-settings-sharing` | Footer | persistent actions | absent | `shots/member-settings-sharing-pair.png` | drift | T-1042 |
| `member-settings-sharing` | Access | interactive switches | read-only member list | `shots/member-settings-sharing-pair.png` | drift | T-1042 |
| `member-settings-sharing` | Viewer banner | no banner | read-only explanation above title | `shots/member-settings-sharing-pair.png` | drift | T-1042 |
| `dark-member-settings-sharing` | canvas · h | `1739.17` | `1412.44` | `shots/dark-member-settings-sharing-pair.png` | drift | T-1037 |
| `dark-member-settings-sharing` | tabs · x | `344.75` | `378.47` | `shots/dark-member-settings-sharing-pair.png` | drift | T-1038 |
| `dark-member-settings-sharing` | tabs · gap | `2px` | `0px` | `shots/dark-member-settings-sharing-pair.png` | drift | T-1038 |
| `dark-member-settings-sharing` | content · x | `432.5` | `312.5` | `shots/dark-member-settings-sharing-pair.png` | drift | T-1042 |
| `dark-member-settings-sharing` | content · y | `90` | `170.3` | `shots/dark-member-settings-sharing-pair.png` | drift | T-1042 |
| `dark-member-settings-sharing` | content · w | `800` | `880` | `shots/dark-member-settings-sharing-pair.png` | drift | T-1042 |
| `dark-member-settings-sharing` | content · h | `720` | `1146.14` | `shots/dark-member-settings-sharing-pair.png` | drift | T-1042 |
| `dark-member-settings-sharing` | content · gap | `0px` | `24px` | `shots/dark-member-settings-sharing-pair.png` | drift | T-1042 |
| `dark-member-settings-sharing` | title · x | `464.5` | `312.5` | `shots/dark-member-settings-sharing-pair.png` | drift | T-1042 |
| `dark-member-settings-sharing` | title · y | `116` | `170.3` | `shots/dark-member-settings-sharing-pair.png` | drift | T-1042 |
| `dark-member-settings-sharing` | title · w | `736` | `880` | `shots/dark-member-settings-sharing-pair.png` | drift | T-1042 |
| `dark-member-settings-sharing` | title · h | `37.69` | `42` | `shots/dark-member-settings-sharing-pair.png` | drift | T-1042 |
| `dark-member-settings-sharing` | title · font size | `26px` | `40px` | `shots/dark-member-settings-sharing-pair.png` | drift | T-1042 |
| `dark-member-settings-sharing` | title · line height | `37.7px` | `42px` | `shots/dark-member-settings-sharing-pair.png` | drift | T-1042 |
| `dark-member-settings-sharing` | title · letter spacing | `-0.52px` | `-0.8px` | `shots/dark-member-settings-sharing-pair.png` | drift | T-1042 |
| `dark-member-settings-sharing` | title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-member-settings-sharing-pair.png` | drift | T-1042 |
| `dark-member-settings-sharing` | subtitle · x | `464.5` | `312.5` | `shots/dark-member-settings-sharing-pair.png` | drift | T-1042 |
| `dark-member-settings-sharing` | subtitle · y | `161.69` | `220.3` | `shots/dark-member-settings-sharing-pair.png` | drift | T-1042 |
| `dark-member-settings-sharing` | subtitle · w | `736` | `760` | `shots/dark-member-settings-sharing-pair.png` | drift | T-1042 |
| `dark-member-settings-sharing` | subtitle · h | `20.3` | `21.75` | `shots/dark-member-settings-sharing-pair.png` | drift | T-1042 |
| `dark-member-settings-sharing` | subtitle · font size | `14px` | `15px` | `shots/dark-member-settings-sharing-pair.png` | drift | T-1042 |
| `dark-member-settings-sharing` | subtitle · line height | `20.3px` | `21.75px` | `shots/dark-member-settings-sharing-pair.png` | drift | T-1042 |
| `dark-member-settings-sharing` | card · x | `464.5` | `312.5` | `shots/dark-member-settings-sharing-pair.png` | drift | T-1042 |
| `dark-member-settings-sharing` | card · y | `205.98` | `292.05` | `shots/dark-member-settings-sharing-pair.png` | drift | T-1042 |
| `dark-member-settings-sharing` | card · w | `736` | `880` | `shots/dark-member-settings-sharing-pair.png` | drift | T-1042 |
| `dark-member-settings-sharing` | card · h | `441.7` | `1024.39` | `shots/dark-member-settings-sharing-pair.png` | drift | T-1042 |
| `dark-member-settings-sharing` | card · padding | `20px 22px` | `26px 28px` | `shots/dark-member-settings-sharing-pair.png` | drift | T-1042 |
| `dark-member-settings-sharing` | Container | Settings overlay | standalone page | `shots/dark-member-settings-sharing-pair.png` | drift | T-1042 |
| `dark-member-settings-sharing` | Sidebar | visible | absent | `shots/dark-member-settings-sharing-pair.png` | drift | T-1042 |
| `dark-member-settings-sharing` | Footer | persistent actions | absent | `shots/dark-member-settings-sharing-pair.png` | drift | T-1042 |
| `dark-member-settings-sharing` | Access | interactive switches | read-only member list | `shots/dark-member-settings-sharing-pair.png` | drift | T-1042 |
| `dark-member-settings-sharing` | Viewer banner | no banner | read-only explanation above title | `shots/dark-member-settings-sharing-pair.png` | drift | T-1042 |
| `network-settings-account` | canvas · h | `1739.17` | `900` | `shots/network-settings-account-pair.png` | drift | T-1037 |
| `network-settings-account` | tabs · x | `344.75` | `442.22` | `shots/network-settings-account-pair.png` | drift | T-1038 |
| `network-settings-account` | tabs · w | `490.3` | `353.25` | `shots/network-settings-account-pair.png` | drift | T-1038 |
| `network-settings-account` | tabs · gap | `2px` | `0px` | `shots/network-settings-account-pair.png` | drift | T-1038 |
| `network-settings-account` | panel · box shadow | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px, rgba(255, 255, 255, 0.85) 0px 0px 0px 1px inset` | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px` | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | close · x | `1166.5` | `1170.5` | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | close · padding | `1px 6px` | `0px` | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | title · x | `464.5` | `460.5` | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | title · y | `116` | `112` | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | title · w | `736` | `144.41` | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | title · h | `37.69` | `36` | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | title · line height | `37.7px` | `29.9px` | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | subtitle · x | `464.5` | `460.5` | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | subtitle · y | `161.69` | `149.89` | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | subtitle · w | `736` | `644` | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | subtitle · color | `rgb(77, 83, 97)` | `rgb(102, 108, 120)` | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | your account · y | `339.89` | `295.89` | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | your account · outline | `none` | `2px solid rgb(28, 91, 181)` | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | photo row · y | `205.98` | `194.19` | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | photo row · w | `736` | `721` | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | photo row · h | `100` | `116.83` | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | avatar · y | `223.98` | `212.19` | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | avatar · border radius | `50%` | `3.35544e+07px` | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | cancel · x | `1064.2` | `1064.19` | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | save · x | `1143.2` | `1143.19` | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | save · w | `69.3` | `69.31` | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | save · opacity | `1` | `0.45` | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | footer · y | `737` | `738` | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | footer · h | `73` | `72` | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | footer · background color | `rgb(250, 251, 252)` | `rgba(0, 0, 0, 0)` | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | footer · border top | `1px solid rgba(22, 30, 46, 0.075)` | `none` | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | password action · y | `423.97` | `516` | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | password action · w | `133.47` | `133.23` | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | password action · line height | `18.85px` | `18.5714px` | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | password row · y | `404.97` | `497` | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | password row · w | `736` | `721` | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | change email · x | `1129.83` | `1003.61` | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | change email · y | `329.98` | `417.02` | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | change email · w | `70.67` | `70.61` | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | change email · line height | `18.85px` | `18.5714px` | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | name field · x | `788.5` | `708.5` | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | name field · y | `233.98` | `336.02` | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | name field · w | `285.62` | `477` | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | Heading actions | close only | Guide and Close | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | Sidebar | five universal items | restricted section set for viewer | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | Background | populated Overview | direct route shell | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | Profile | combined photo and name | separate rows | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | Personal time zone | absent | change control | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | Session actions | absent | sign-out choices | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-account` | Zone state | no personal time row | no zone chosen, prompt beside button | `shots/network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | canvas · h | `1739.17` | `900` | `shots/dark-network-settings-account-pair.png` | drift | T-1037 |
| `dark-network-settings-account` | tabs · x | `344.75` | `442.22` | `shots/dark-network-settings-account-pair.png` | drift | T-1038 |
| `dark-network-settings-account` | tabs · w | `490.3` | `353.25` | `shots/dark-network-settings-account-pair.png` | drift | T-1038 |
| `dark-network-settings-account` | tabs · gap | `2px` | `0px` | `shots/dark-network-settings-account-pair.png` | drift | T-1038 |
| `dark-network-settings-account` | panel · box shadow | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px, rgba(255, 255, 255, 0.05) 0px 0px 0px 1px inset` | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | heading · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | close · x | `1166.5` | `1170.5` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | close · padding | `1px 6px` | `0px` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | title · x | `464.5` | `460.5` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | title · y | `116` | `112` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | title · w | `736` | `144.41` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | title · h | `37.69` | `36` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | title · line height | `37.7px` | `29.9px` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | subtitle · x | `464.5` | `460.5` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | subtitle · y | `161.69` | `149.89` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | subtitle · w | `736` | `644` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | subtitle · color | `rgb(177, 183, 194)` | `rgb(138, 145, 158)` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | your account · y | `339.89` | `295.89` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | your account · outline | `none` | `2px solid rgb(169, 207, 255)` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | photo row · y | `205.98` | `194.19` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | photo row · w | `736` | `721` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | photo row · h | `100` | `116.83` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | photo row · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | avatar · y | `223.98` | `212.19` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | avatar · border radius | `50%` | `3.35544e+07px` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | cancel · x | `1064.2` | `1064.19` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | save · x | `1143.2` | `1143.19` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | save · w | `69.3` | `69.31` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | save · opacity | `1` | `0.45` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | footer · y | `737` | `738` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | footer · h | `73` | `72` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | footer · background color | `rgb(22, 26, 31)` | `rgba(0, 0, 0, 0)` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | footer · border top | `1px solid rgba(255, 255, 255, 0.07)` | `none` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | footer · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | password action · y | `423.97` | `516` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | password action · w | `133.47` | `133.23` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | password action · line height | `18.85px` | `18.5714px` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | password row · y | `404.97` | `497` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | password row · w | `736` | `721` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | password row · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | change email · x | `1129.83` | `1003.61` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | change email · y | `329.98` | `417.02` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | change email · w | `70.67` | `70.61` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | change email · line height | `18.85px` | `18.5714px` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | name field · x | `788.5` | `708.5` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | name field · y | `233.98` | `336.02` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | name field · w | `285.62` | `477` | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | Heading actions | close only | Guide and Close | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | Sidebar | five universal items | restricted section set for viewer | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | Background | populated Overview | direct route shell | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | Profile | combined photo and name | separate rows | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | Personal time zone | absent | change control | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | Session actions | absent | sign-out choices | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `dark-network-settings-account` | Zone state | no personal time row | no zone chosen, prompt beside button | `shots/dark-network-settings-account-pair.png` | drift | T-1042 |
| `network-settings-notifications` | canvas · h | `1739.17` | `900` | `shots/network-settings-notifications-pair.png` | drift | T-1037 |
| `network-settings-notifications` | tabs · x | `344.75` | `442.22` | `shots/network-settings-notifications-pair.png` | drift | T-1038 |
| `network-settings-notifications` | tabs · w | `490.3` | `353.25` | `shots/network-settings-notifications-pair.png` | drift | T-1038 |
| `network-settings-notifications` | tabs · gap | `2px` | `0px` | `shots/network-settings-notifications-pair.png` | drift | T-1038 |
| `network-settings-notifications` | panel · box shadow | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px, rgba(255, 255, 255, 0.85) 0px 0px 0px 1px inset` | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px` | `shots/network-settings-notifications-pair.png` | drift | T-1042 |
| `network-settings-notifications` | close · x | `1151.5` | `1170.5` | `shots/network-settings-notifications-pair.png` | drift | T-1042 |
| `network-settings-notifications` | close · padding | `1px 6px` | `0px` | `shots/network-settings-notifications-pair.png` | drift | T-1042 |
| `network-settings-notifications` | title · x | `464.5` | `460.5` | `shots/network-settings-notifications-pair.png` | drift | T-1042 |
| `network-settings-notifications` | title · y | `116` | `112` | `shots/network-settings-notifications-pair.png` | drift | T-1042 |
| `network-settings-notifications` | title · w | `721` | `140.75` | `shots/network-settings-notifications-pair.png` | drift | T-1042 |
| `network-settings-notifications` | title · h | `37.69` | `36` | `shots/network-settings-notifications-pair.png` | drift | T-1042 |
| `network-settings-notifications` | title · line height | `37.7px` | `29.9px` | `shots/network-settings-notifications-pair.png` | drift | T-1042 |
| `network-settings-notifications` | subtitle · x | `464.5` | `460.5` | `shots/network-settings-notifications-pair.png` | drift | T-1042 |
| `network-settings-notifications` | subtitle · y | `161.69` | `149.89` | `shots/network-settings-notifications-pair.png` | drift | T-1042 |
| `network-settings-notifications` | subtitle · w | `721` | `644` | `shots/network-settings-notifications-pair.png` | drift | T-1042 |
| `network-settings-notifications` | subtitle · color | `rgb(77, 83, 97)` | `rgb(102, 108, 120)` | `shots/network-settings-notifications-pair.png` | drift | T-1042 |
| `network-settings-notifications` | notifications · outline | `none` | `2px solid rgb(28, 91, 181)` | `shots/network-settings-notifications-pair.png` | drift | T-1042 |
| `network-settings-notifications` | your account · y | `339.89` | `295.89` | `shots/network-settings-notifications-pair.png` | drift | T-1042 |
| `network-settings-notifications` | what · y | `205.98` | `210.19` | `shots/network-settings-notifications-pair.png` | drift | T-1042 |
| `network-settings-notifications` | what · w | `501` | `481` | `shots/network-settings-notifications-pair.png` | drift | T-1042 |
| `network-settings-notifications` | what · h | `29.34` | `28.56` | `shots/network-settings-notifications-pair.png` | drift | T-1042 |
| `network-settings-notifications` | what · padding | `0px 8px 10px` | `0px 0px 10px` | `shots/network-settings-notifications-pair.png` | drift | T-1042 |
| `network-settings-notifications` | what · line height | `18.85px` | `18.5714px` | `shots/network-settings-notifications-pair.png` | drift | T-1042 |
| `network-settings-notifications` | in app · x | `965.5` | `945.5` | `shots/network-settings-notifications-pair.png` | drift | T-1042 |
| `network-settings-notifications` | in app · y | `205.98` | `210.19` | `shots/network-settings-notifications-pair.png` | drift | T-1042 |
| `network-settings-notifications` | in app · w | `110` | `120` | `shots/network-settings-notifications-pair.png` | drift | T-1042 |
| `network-settings-notifications` | in app · h | `29.34` | `28.56` | `shots/network-settings-notifications-pair.png` | drift | T-1042 |
| `network-settings-notifications` | in app · padding | `0px 8px 10px` | `0px 0px 10px` | `shots/network-settings-notifications-pair.png` | drift | T-1042 |
| `network-settings-notifications` | in app · line height | `18.85px` | `18.5714px` | `shots/network-settings-notifications-pair.png` | drift | T-1042 |
| `network-settings-notifications` | email · x | `1075.5` | `1065.5` | `shots/network-settings-notifications-pair.png` | drift | T-1042 |
| `network-settings-notifications` | email · y | `205.98` | `210.19` | `shots/network-settings-notifications-pair.png` | drift | T-1042 |
| `network-settings-notifications` | email · w | `110` | `120` | `shots/network-settings-notifications-pair.png` | drift | T-1042 |
| `network-settings-notifications` | email · h | `29.34` | `28.56` | `shots/network-settings-notifications-pair.png` | drift | T-1042 |
| `network-settings-notifications` | email · padding | `0px 8px 10px` | `0px 0px 10px` | `shots/network-settings-notifications-pair.png` | drift | T-1042 |
| `network-settings-notifications` | email · line height | `18.85px` | `18.5714px` | `shots/network-settings-notifications-pair.png` | drift | T-1042 |
| `network-settings-notifications` | Heading actions | close only | Guide and Close | `shots/network-settings-notifications-pair.png` | drift | T-1042 |
| `network-settings-notifications` | Sidebar | five universal items | restricted section set for viewer | `shots/network-settings-notifications-pair.png` | drift | T-1042 |
| `network-settings-notifications` | Background | populated Overview | direct route shell | `shots/network-settings-notifications-pair.png` | drift | T-1042 |
| `network-settings-notifications` | Categories | five prototype rows | viewer-specific rows | `shots/network-settings-notifications-pair.png` | drift | T-1042 |
| `network-settings-notifications` | Footer actions | batch Save and Cancel | per-channel switches | `shots/network-settings-notifications-pair.png` | drift | T-1042 |
| `dark-network-settings-notifications` | canvas · h | `1739.17` | `900` | `shots/dark-network-settings-notifications-pair.png` | drift | T-1037 |
| `dark-network-settings-notifications` | tabs · x | `344.75` | `442.22` | `shots/dark-network-settings-notifications-pair.png` | drift | T-1038 |
| `dark-network-settings-notifications` | tabs · w | `490.3` | `353.25` | `shots/dark-network-settings-notifications-pair.png` | drift | T-1038 |
| `dark-network-settings-notifications` | tabs · gap | `2px` | `0px` | `shots/dark-network-settings-notifications-pair.png` | drift | T-1038 |
| `dark-network-settings-notifications` | panel · box shadow | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px, rgba(255, 255, 255, 0.05) 0px 0px 0px 1px inset` | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px` | `shots/dark-network-settings-notifications-pair.png` | drift | T-1042 |
| `dark-network-settings-notifications` | heading · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-network-settings-notifications-pair.png` | drift | T-1042 |
| `dark-network-settings-notifications` | close · x | `1151.5` | `1170.5` | `shots/dark-network-settings-notifications-pair.png` | drift | T-1042 |
| `dark-network-settings-notifications` | close · padding | `1px 6px` | `0px` | `shots/dark-network-settings-notifications-pair.png` | drift | T-1042 |
| `dark-network-settings-notifications` | title · x | `464.5` | `460.5` | `shots/dark-network-settings-notifications-pair.png` | drift | T-1042 |
| `dark-network-settings-notifications` | title · y | `116` | `112` | `shots/dark-network-settings-notifications-pair.png` | drift | T-1042 |
| `dark-network-settings-notifications` | title · w | `721` | `140.75` | `shots/dark-network-settings-notifications-pair.png` | drift | T-1042 |
| `dark-network-settings-notifications` | title · h | `37.69` | `36` | `shots/dark-network-settings-notifications-pair.png` | drift | T-1042 |
| `dark-network-settings-notifications` | title · line height | `37.7px` | `29.9px` | `shots/dark-network-settings-notifications-pair.png` | drift | T-1042 |
| `dark-network-settings-notifications` | title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-network-settings-notifications-pair.png` | drift | T-1042 |
| `dark-network-settings-notifications` | subtitle · x | `464.5` | `460.5` | `shots/dark-network-settings-notifications-pair.png` | drift | T-1042 |
| `dark-network-settings-notifications` | subtitle · y | `161.69` | `149.89` | `shots/dark-network-settings-notifications-pair.png` | drift | T-1042 |
| `dark-network-settings-notifications` | subtitle · w | `721` | `644` | `shots/dark-network-settings-notifications-pair.png` | drift | T-1042 |
| `dark-network-settings-notifications` | subtitle · color | `rgb(177, 183, 194)` | `rgb(138, 145, 158)` | `shots/dark-network-settings-notifications-pair.png` | drift | T-1042 |
| `dark-network-settings-notifications` | notifications · outline | `none` | `2px solid rgb(169, 207, 255)` | `shots/dark-network-settings-notifications-pair.png` | drift | T-1042 |
| `dark-network-settings-notifications` | your account · y | `339.89` | `295.89` | `shots/dark-network-settings-notifications-pair.png` | drift | T-1042 |
| `dark-network-settings-notifications` | what · y | `205.98` | `210.19` | `shots/dark-network-settings-notifications-pair.png` | drift | T-1042 |
| `dark-network-settings-notifications` | what · w | `501` | `481` | `shots/dark-network-settings-notifications-pair.png` | drift | T-1042 |
| `dark-network-settings-notifications` | what · h | `29.34` | `28.56` | `shots/dark-network-settings-notifications-pair.png` | drift | T-1042 |
| `dark-network-settings-notifications` | what · padding | `0px 8px 10px` | `0px 0px 10px` | `shots/dark-network-settings-notifications-pair.png` | drift | T-1042 |
| `dark-network-settings-notifications` | what · line height | `18.85px` | `18.5714px` | `shots/dark-network-settings-notifications-pair.png` | drift | T-1042 |
| `dark-network-settings-notifications` | in app · x | `965.5` | `945.5` | `shots/dark-network-settings-notifications-pair.png` | drift | T-1042 |
| `dark-network-settings-notifications` | in app · y | `205.98` | `210.19` | `shots/dark-network-settings-notifications-pair.png` | drift | T-1042 |
| `dark-network-settings-notifications` | in app · w | `110` | `120` | `shots/dark-network-settings-notifications-pair.png` | drift | T-1042 |
| `dark-network-settings-notifications` | in app · h | `29.34` | `28.56` | `shots/dark-network-settings-notifications-pair.png` | drift | T-1042 |
| `dark-network-settings-notifications` | in app · padding | `0px 8px 10px` | `0px 0px 10px` | `shots/dark-network-settings-notifications-pair.png` | drift | T-1042 |
| `dark-network-settings-notifications` | in app · line height | `18.85px` | `18.5714px` | `shots/dark-network-settings-notifications-pair.png` | drift | T-1042 |
| `dark-network-settings-notifications` | email · x | `1075.5` | `1065.5` | `shots/dark-network-settings-notifications-pair.png` | drift | T-1042 |
| `dark-network-settings-notifications` | email · y | `205.98` | `210.19` | `shots/dark-network-settings-notifications-pair.png` | drift | T-1042 |
| `dark-network-settings-notifications` | email · w | `110` | `120` | `shots/dark-network-settings-notifications-pair.png` | drift | T-1042 |
| `dark-network-settings-notifications` | email · h | `29.34` | `28.56` | `shots/dark-network-settings-notifications-pair.png` | drift | T-1042 |
| `dark-network-settings-notifications` | email · padding | `0px 8px 10px` | `0px 0px 10px` | `shots/dark-network-settings-notifications-pair.png` | drift | T-1042 |
| `dark-network-settings-notifications` | email · line height | `18.85px` | `18.5714px` | `shots/dark-network-settings-notifications-pair.png` | drift | T-1042 |
| `dark-network-settings-notifications` | Heading actions | close only | Guide and Close | `shots/dark-network-settings-notifications-pair.png` | drift | T-1042 |
| `dark-network-settings-notifications` | Sidebar | five universal items | restricted section set for viewer | `shots/dark-network-settings-notifications-pair.png` | drift | T-1042 |
| `dark-network-settings-notifications` | Background | populated Overview | direct route shell | `shots/dark-network-settings-notifications-pair.png` | drift | T-1042 |
| `dark-network-settings-notifications` | Categories | five prototype rows | viewer-specific rows | `shots/dark-network-settings-notifications-pair.png` | drift | T-1042 |
| `dark-network-settings-notifications` | Footer actions | batch Save and Cancel | per-channel switches | `shots/dark-network-settings-notifications-pair.png` | drift | T-1042 |
| `network-settings-seats` | canvas · h | `1739.17` | `900` | `shots/network-settings-seats-pair.png` | drift | T-1037 |
| `network-settings-seats` | tabs · x | `344.75` | `442.3` | `shots/network-settings-seats-pair.png` | drift | T-1038 |
| `network-settings-seats` | tabs · w | `490.3` | `353.11` | `shots/network-settings-seats-pair.png` | drift | T-1038 |
| `network-settings-seats` | tabs · gap | `2px` | `0px` | `shots/network-settings-seats-pair.png` | drift | T-1038 |
| `network-settings-seats` | content · x | `432.5` | `312.5` | `shots/network-settings-seats-pair.png` | drift | T-1042 |
| `network-settings-seats` | content · y | `90` | `108` | `shots/network-settings-seats-pair.png` | drift | T-1042 |
| `network-settings-seats` | content · w | `800` | `880` | `shots/network-settings-seats-pair.png` | drift | T-1042 |
| `network-settings-seats` | content · h | `720` | `613.02` | `shots/network-settings-seats-pair.png` | drift | T-1042 |
| `network-settings-seats` | content · gap | `0px` | `24px` | `shots/network-settings-seats-pair.png` | drift | T-1042 |
| `network-settings-seats` | title · x | `464.5` | `312.5` | `shots/network-settings-seats-pair.png` | drift | T-1042 |
| `network-settings-seats` | title · y | `116` | `108` | `shots/network-settings-seats-pair.png` | drift | T-1042 |
| `network-settings-seats` | title · w | `721` | `880` | `shots/network-settings-seats-pair.png` | drift | T-1042 |
| `network-settings-seats` | title · h | `37.69` | `42` | `shots/network-settings-seats-pair.png` | drift | T-1042 |
| `network-settings-seats` | title · font size | `26px` | `40px` | `shots/network-settings-seats-pair.png` | drift | T-1042 |
| `network-settings-seats` | title · line height | `37.7px` | `42px` | `shots/network-settings-seats-pair.png` | drift | T-1042 |
| `network-settings-seats` | title · letter spacing | `-0.52px` | `-0.8px` | `shots/network-settings-seats-pair.png` | drift | T-1042 |
| `network-settings-seats` | subtitle · x | `464.5` | `312.5` | `shots/network-settings-seats-pair.png` | drift | T-1042 |
| `network-settings-seats` | subtitle · y | `161.69` | `158` | `shots/network-settings-seats-pair.png` | drift | T-1042 |
| `network-settings-seats` | subtitle · w | `721` | `760` | `shots/network-settings-seats-pair.png` | drift | T-1042 |
| `network-settings-seats` | subtitle · h | `20.3` | `21.75` | `shots/network-settings-seats-pair.png` | drift | T-1042 |
| `network-settings-seats` | subtitle · font size | `14px` | `15px` | `shots/network-settings-seats-pair.png` | drift | T-1042 |
| `network-settings-seats` | subtitle · line height | `20.3px` | `21.75px` | `shots/network-settings-seats-pair.png` | drift | T-1042 |
| `network-settings-seats` | card · x | `464.5` | `312.5` | `shots/network-settings-seats-pair.png` | drift | T-1042 |
| `network-settings-seats` | card · y | `205.98` | `229.75` | `shots/network-settings-seats-pair.png` | drift | T-1042 |
| `network-settings-seats` | card · w | `721` | `880` | `shots/network-settings-seats-pair.png` | drift | T-1042 |
| `network-settings-seats` | card · h | `80` | `184.45` | `shots/network-settings-seats-pair.png` | drift | T-1042 |
| `network-settings-seats` | card · padding | `18px 20px` | `26px 28px` | `shots/network-settings-seats-pair.png` | drift | T-1042 |
| `network-settings-seats` | card · background color | `rgb(237, 240, 244)` | `rgb(250, 251, 252)` | `shots/network-settings-seats-pair.png` | drift | T-1042 |
| `network-settings-seats` | card · border top | `none` | `1px solid rgba(255, 255, 255, 0.85)` | `shots/network-settings-seats-pair.png` | drift | T-1042 |
| `network-settings-seats` | card · border bottom | `none` | `1px solid rgba(255, 255, 255, 0.85)` | `shots/network-settings-seats-pair.png` | drift | T-1042 |
| `network-settings-seats` | card · box shadow | `rgba(24, 29, 25, 0.04) 0px 1px 2px 0px` | `rgba(255, 255, 255, 0.9) 0px 1px 0px 0px inset, rgba(24, 29, 25, 0.04) 0px 1px 2px 0px, rgba(24, 29, 25, 0.1) 0px 6px 18px -10px` | `shots/network-settings-seats-pair.png` | drift | T-1042 |
| `network-settings-seats` | email · x | `484.5` | `341.5` | `shots/network-settings-seats-pair.png` | drift | T-1042 |
| `network-settings-seats` | email · y | `223.98` | `343.2` | `shots/network-settings-seats-pair.png` | drift | T-1042 |
| `network-settings-seats` | email · w | `365.22` | `506.22` | `shots/network-settings-seats-pair.png` | drift | T-1042 |
| `network-settings-seats` | role · x | `861.72` | `859.72` | `shots/network-settings-seats-pair.png` | drift | T-1042 |
| `network-settings-seats` | role · y | `223.98` | `343.2` | `shots/network-settings-seats-pair.png` | drift | T-1042 |
| `network-settings-seats` | send · x | `1023.72` | `1021.72` | `shots/network-settings-seats-pair.png` | drift | T-1042 |
| `network-settings-seats` | send · y | `223.98` | `340.64` | `shots/network-settings-seats-pair.png` | drift | T-1042 |
| `network-settings-seats` | Container | Settings overlay | standalone page | `shots/network-settings-seats-pair.png` | drift | T-1042 |
| `network-settings-seats` | Sidebar | visible | absent | `shots/network-settings-seats-pair.png` | drift | T-1042 |
| `network-settings-seats` | Footer | persistent actions | absent | `shots/network-settings-seats-pair.png` | drift | T-1042 |
| `network-settings-seats` | Invite | compact strip | separate panel | `shots/network-settings-seats-pair.png` | drift | T-1042 |
| `network-settings-seats` | Roster | inline | own card | `shots/network-settings-seats-pair.png` | drift | T-1042 |
| `dark-network-settings-seats` | canvas · h | `1739.17` | `900` | `shots/dark-network-settings-seats-pair.png` | drift | T-1037 |
| `dark-network-settings-seats` | tabs · x | `344.75` | `442.3` | `shots/dark-network-settings-seats-pair.png` | drift | T-1038 |
| `dark-network-settings-seats` | tabs · w | `490.3` | `353.11` | `shots/dark-network-settings-seats-pair.png` | drift | T-1038 |
| `dark-network-settings-seats` | tabs · gap | `2px` | `0px` | `shots/dark-network-settings-seats-pair.png` | drift | T-1038 |
| `dark-network-settings-seats` | content · x | `432.5` | `312.5` | `shots/dark-network-settings-seats-pair.png` | drift | T-1042 |
| `dark-network-settings-seats` | content · y | `90` | `108` | `shots/dark-network-settings-seats-pair.png` | drift | T-1042 |
| `dark-network-settings-seats` | content · w | `800` | `880` | `shots/dark-network-settings-seats-pair.png` | drift | T-1042 |
| `dark-network-settings-seats` | content · h | `720` | `613.02` | `shots/dark-network-settings-seats-pair.png` | drift | T-1042 |
| `dark-network-settings-seats` | content · gap | `0px` | `24px` | `shots/dark-network-settings-seats-pair.png` | drift | T-1042 |
| `dark-network-settings-seats` | title · x | `464.5` | `312.5` | `shots/dark-network-settings-seats-pair.png` | drift | T-1042 |
| `dark-network-settings-seats` | title · y | `116` | `108` | `shots/dark-network-settings-seats-pair.png` | drift | T-1042 |
| `dark-network-settings-seats` | title · w | `721` | `880` | `shots/dark-network-settings-seats-pair.png` | drift | T-1042 |
| `dark-network-settings-seats` | title · h | `37.69` | `42` | `shots/dark-network-settings-seats-pair.png` | drift | T-1042 |
| `dark-network-settings-seats` | title · font size | `26px` | `40px` | `shots/dark-network-settings-seats-pair.png` | drift | T-1042 |
| `dark-network-settings-seats` | title · line height | `37.7px` | `42px` | `shots/dark-network-settings-seats-pair.png` | drift | T-1042 |
| `dark-network-settings-seats` | title · letter spacing | `-0.52px` | `-0.8px` | `shots/dark-network-settings-seats-pair.png` | drift | T-1042 |
| `dark-network-settings-seats` | title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-network-settings-seats-pair.png` | drift | T-1042 |
| `dark-network-settings-seats` | subtitle · x | `464.5` | `312.5` | `shots/dark-network-settings-seats-pair.png` | drift | T-1042 |
| `dark-network-settings-seats` | subtitle · y | `161.69` | `158` | `shots/dark-network-settings-seats-pair.png` | drift | T-1042 |
| `dark-network-settings-seats` | subtitle · w | `721` | `760` | `shots/dark-network-settings-seats-pair.png` | drift | T-1042 |
| `dark-network-settings-seats` | subtitle · h | `20.3` | `21.75` | `shots/dark-network-settings-seats-pair.png` | drift | T-1042 |
| `dark-network-settings-seats` | subtitle · font size | `14px` | `15px` | `shots/dark-network-settings-seats-pair.png` | drift | T-1042 |
| `dark-network-settings-seats` | subtitle · line height | `20.3px` | `21.75px` | `shots/dark-network-settings-seats-pair.png` | drift | T-1042 |
| `dark-network-settings-seats` | card · x | `464.5` | `312.5` | `shots/dark-network-settings-seats-pair.png` | drift | T-1042 |
| `dark-network-settings-seats` | card · y | `205.98` | `229.75` | `shots/dark-network-settings-seats-pair.png` | drift | T-1042 |
| `dark-network-settings-seats` | card · w | `721` | `880` | `shots/dark-network-settings-seats-pair.png` | drift | T-1042 |
| `dark-network-settings-seats` | card · h | `80` | `184.45` | `shots/dark-network-settings-seats-pair.png` | drift | T-1042 |
| `dark-network-settings-seats` | card · padding | `18px 20px` | `26px 28px` | `shots/dark-network-settings-seats-pair.png` | drift | T-1042 |
| `dark-network-settings-seats` | card · background color | `rgb(33, 38, 45)` | `rgb(22, 26, 31)` | `shots/dark-network-settings-seats-pair.png` | drift | T-1042 |
| `dark-network-settings-seats` | card · border top | `none` | `1px solid rgba(255, 255, 255, 0.05)` | `shots/dark-network-settings-seats-pair.png` | drift | T-1042 |
| `dark-network-settings-seats` | card · border bottom | `none` | `1px solid rgba(255, 255, 255, 0.05)` | `shots/dark-network-settings-seats-pair.png` | drift | T-1042 |
| `dark-network-settings-seats` | card · box shadow | `rgba(24, 29, 25, 0.04) 0px 1px 2px 0px` | `rgba(255, 255, 255, 0.04) 0px 1px 0px 0px inset, rgba(0, 0, 0, 0.35) 0px 1px 2px 0px, rgba(0, 0, 0, 0.6) 0px 8px 20px -12px` | `shots/dark-network-settings-seats-pair.png` | drift | T-1042 |
| `dark-network-settings-seats` | email · x | `484.5` | `341.5` | `shots/dark-network-settings-seats-pair.png` | drift | T-1042 |
| `dark-network-settings-seats` | email · y | `223.98` | `343.2` | `shots/dark-network-settings-seats-pair.png` | drift | T-1042 |
| `dark-network-settings-seats` | email · w | `365.22` | `506.22` | `shots/dark-network-settings-seats-pair.png` | drift | T-1042 |
| `dark-network-settings-seats` | role · x | `861.72` | `859.72` | `shots/dark-network-settings-seats-pair.png` | drift | T-1042 |
| `dark-network-settings-seats` | role · y | `223.98` | `343.2` | `shots/dark-network-settings-seats-pair.png` | drift | T-1042 |
| `dark-network-settings-seats` | send · x | `1023.72` | `1021.72` | `shots/dark-network-settings-seats-pair.png` | drift | T-1042 |
| `dark-network-settings-seats` | send · y | `223.98` | `340.64` | `shots/dark-network-settings-seats-pair.png` | drift | T-1042 |
| `dark-network-settings-seats` | Container | Settings overlay | standalone page | `shots/dark-network-settings-seats-pair.png` | drift | T-1042 |
| `dark-network-settings-seats` | Sidebar | visible | absent | `shots/dark-network-settings-seats-pair.png` | drift | T-1042 |
| `dark-network-settings-seats` | Footer | persistent actions | absent | `shots/dark-network-settings-seats-pair.png` | drift | T-1042 |
| `dark-network-settings-seats` | Invite | compact strip | separate panel | `shots/dark-network-settings-seats-pair.png` | drift | T-1042 |
| `dark-network-settings-seats` | Roster | inline | own card | `shots/dark-network-settings-seats-pair.png` | drift | T-1042 |
| `resident-settings` | canvas · h | `1739.17` | `900` | `shots/resident-settings-pair.png` | drift | T-1037 |
| `resident-settings` | tabs · x | `344.75` | `438.28` | `shots/resident-settings-pair.png` | drift | T-1038 |
| `resident-settings` | tabs · w | `490.3` | `369.91` | `shots/resident-settings-pair.png` | drift | T-1038 |
| `resident-settings` | tabs · gap | `2px` | `0px` | `shots/resident-settings-pair.png` | drift | T-1038 |
| `resident-settings` | panel · box shadow | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px, rgba(255, 255, 255, 0.85) 0px 0px 0px 1px inset` | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px` | `shots/resident-settings-pair.png` | drift | T-1042 |
| `resident-settings` | panel · opacity | `1` | `0.998386` | `shots/resident-settings-pair.png` | drift | T-1042 |
| `resident-settings` | close · x | `1151.5` | `1170.5` | `shots/resident-settings-pair.png` | drift | T-1042 |
| `resident-settings` | close · padding | `1px 6px` | `0px` | `shots/resident-settings-pair.png` | drift | T-1042 |
| `resident-settings` | title · x | `464.5` | `460.5` | `shots/resident-settings-pair.png` | drift | T-1042 |
| `resident-settings` | title · y | `116` | `112` | `shots/resident-settings-pair.png` | drift | T-1042 |
| `resident-settings` | title · w | `721` | `140.75` | `shots/resident-settings-pair.png` | drift | T-1042 |
| `resident-settings` | title · h | `37.69` | `36` | `shots/resident-settings-pair.png` | drift | T-1042 |
| `resident-settings` | title · line height | `37.7px` | `29.9px` | `shots/resident-settings-pair.png` | drift | T-1042 |
| `resident-settings` | subtitle · x | `464.5` | `460.5` | `shots/resident-settings-pair.png` | drift | T-1042 |
| `resident-settings` | subtitle · y | `161.69` | `149.89` | `shots/resident-settings-pair.png` | drift | T-1042 |
| `resident-settings` | subtitle · w | `721` | `644` | `shots/resident-settings-pair.png` | drift | T-1042 |
| `resident-settings` | subtitle · color | `rgb(77, 83, 97)` | `rgb(102, 108, 120)` | `shots/resident-settings-pair.png` | drift | T-1042 |
| `resident-settings` | notifications · y | `251.89` | `163.89` | `shots/resident-settings-pair.png` | drift | T-1042 |
| `resident-settings` | notifications · outline | `none` | `2px solid rgb(28, 91, 181)` | `shots/resident-settings-pair.png` | drift | T-1042 |
| `resident-settings` | your account · y | `339.89` | `207.89` | `shots/resident-settings-pair.png` | drift | T-1042 |
| `resident-settings` | what · y | `205.98` | `210.19` | `shots/resident-settings-pair.png` | drift | T-1042 |
| `resident-settings` | what · w | `501` | `496` | `shots/resident-settings-pair.png` | drift | T-1042 |
| `resident-settings` | what · h | `29.34` | `28.56` | `shots/resident-settings-pair.png` | drift | T-1042 |
| `resident-settings` | what · padding | `0px 8px 10px` | `0px 0px 10px` | `shots/resident-settings-pair.png` | drift | T-1042 |
| `resident-settings` | what · line height | `18.85px` | `18.5714px` | `shots/resident-settings-pair.png` | drift | T-1042 |
| `resident-settings` | in app · x | `965.5` | `960.5` | `shots/resident-settings-pair.png` | drift | T-1042 |
| `resident-settings` | in app · y | `205.98` | `210.19` | `shots/resident-settings-pair.png` | drift | T-1042 |
| `resident-settings` | in app · w | `110` | `120` | `shots/resident-settings-pair.png` | drift | T-1042 |
| `resident-settings` | in app · h | `29.34` | `28.56` | `shots/resident-settings-pair.png` | drift | T-1042 |
| `resident-settings` | in app · padding | `0px 8px 10px` | `0px 0px 10px` | `shots/resident-settings-pair.png` | drift | T-1042 |
| `resident-settings` | in app · line height | `18.85px` | `18.5714px` | `shots/resident-settings-pair.png` | drift | T-1042 |
| `resident-settings` | email · x | `1075.5` | `1080.5` | `shots/resident-settings-pair.png` | drift | T-1042 |
| `resident-settings` | email · y | `205.98` | `210.19` | `shots/resident-settings-pair.png` | drift | T-1042 |
| `resident-settings` | email · w | `110` | `120` | `shots/resident-settings-pair.png` | drift | T-1042 |
| `resident-settings` | email · h | `29.34` | `28.56` | `shots/resident-settings-pair.png` | drift | T-1042 |
| `resident-settings` | email · padding | `0px 8px 10px` | `0px 0px 10px` | `shots/resident-settings-pair.png` | drift | T-1042 |
| `resident-settings` | email · line height | `18.85px` | `18.5714px` | `shots/resident-settings-pair.png` | drift | T-1042 |
| `resident-settings` | Heading actions | close only | Guide and Close | `shots/resident-settings-pair.png` | drift | T-1042 |
| `resident-settings` | Sidebar | five universal items | restricted section set for viewer | `shots/resident-settings-pair.png` | drift | T-1042 |
| `resident-settings` | Background | populated Overview | direct route shell | `shots/resident-settings-pair.png` | drift | T-1042 |
| `resident-settings` | Categories | five prototype rows | viewer-specific rows | `shots/resident-settings-pair.png` | drift | T-1042 |
| `resident-settings` | Footer actions | batch Save and Cancel | per-channel switches | `shots/resident-settings-pair.png` | drift | T-1042 |
| `dark-resident-settings` | canvas · h | `1739.17` | `900` | `shots/dark-resident-settings-pair.png` | drift | T-1037 |
| `dark-resident-settings` | tabs · x | `344.75` | `438.28` | `shots/dark-resident-settings-pair.png` | drift | T-1038 |
| `dark-resident-settings` | tabs · w | `490.3` | `369.91` | `shots/dark-resident-settings-pair.png` | drift | T-1038 |
| `dark-resident-settings` | tabs · gap | `2px` | `0px` | `shots/dark-resident-settings-pair.png` | drift | T-1038 |
| `dark-resident-settings` | panel · box shadow | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px, rgba(255, 255, 255, 0.05) 0px 0px 0px 1px inset` | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px` | `shots/dark-resident-settings-pair.png` | drift | T-1042 |
| `dark-resident-settings` | heading · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-resident-settings-pair.png` | drift | T-1042 |
| `dark-resident-settings` | close · x | `1151.5` | `1170.5` | `shots/dark-resident-settings-pair.png` | drift | T-1042 |
| `dark-resident-settings` | close · padding | `1px 6px` | `0px` | `shots/dark-resident-settings-pair.png` | drift | T-1042 |
| `dark-resident-settings` | title · x | `464.5` | `460.5` | `shots/dark-resident-settings-pair.png` | drift | T-1042 |
| `dark-resident-settings` | title · y | `116` | `112` | `shots/dark-resident-settings-pair.png` | drift | T-1042 |
| `dark-resident-settings` | title · w | `721` | `140.75` | `shots/dark-resident-settings-pair.png` | drift | T-1042 |
| `dark-resident-settings` | title · h | `37.69` | `36` | `shots/dark-resident-settings-pair.png` | drift | T-1042 |
| `dark-resident-settings` | title · line height | `37.7px` | `29.9px` | `shots/dark-resident-settings-pair.png` | drift | T-1042 |
| `dark-resident-settings` | title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-resident-settings-pair.png` | drift | T-1042 |
| `dark-resident-settings` | subtitle · x | `464.5` | `460.5` | `shots/dark-resident-settings-pair.png` | drift | T-1042 |
| `dark-resident-settings` | subtitle · y | `161.69` | `149.89` | `shots/dark-resident-settings-pair.png` | drift | T-1042 |
| `dark-resident-settings` | subtitle · w | `721` | `644` | `shots/dark-resident-settings-pair.png` | drift | T-1042 |
| `dark-resident-settings` | subtitle · color | `rgb(177, 183, 194)` | `rgb(138, 145, 158)` | `shots/dark-resident-settings-pair.png` | drift | T-1042 |
| `dark-resident-settings` | notifications · y | `251.89` | `163.89` | `shots/dark-resident-settings-pair.png` | drift | T-1042 |
| `dark-resident-settings` | notifications · outline | `none` | `2px solid rgb(169, 207, 255)` | `shots/dark-resident-settings-pair.png` | drift | T-1042 |
| `dark-resident-settings` | your account · y | `339.89` | `207.89` | `shots/dark-resident-settings-pair.png` | drift | T-1042 |
| `dark-resident-settings` | what · y | `205.98` | `210.19` | `shots/dark-resident-settings-pair.png` | drift | T-1042 |
| `dark-resident-settings` | what · w | `501` | `496` | `shots/dark-resident-settings-pair.png` | drift | T-1042 |
| `dark-resident-settings` | what · h | `29.34` | `28.56` | `shots/dark-resident-settings-pair.png` | drift | T-1042 |
| `dark-resident-settings` | what · padding | `0px 8px 10px` | `0px 0px 10px` | `shots/dark-resident-settings-pair.png` | drift | T-1042 |
| `dark-resident-settings` | what · line height | `18.85px` | `18.5714px` | `shots/dark-resident-settings-pair.png` | drift | T-1042 |
| `dark-resident-settings` | in app · x | `965.5` | `960.5` | `shots/dark-resident-settings-pair.png` | drift | T-1042 |
| `dark-resident-settings` | in app · y | `205.98` | `210.19` | `shots/dark-resident-settings-pair.png` | drift | T-1042 |
| `dark-resident-settings` | in app · w | `110` | `120` | `shots/dark-resident-settings-pair.png` | drift | T-1042 |
| `dark-resident-settings` | in app · h | `29.34` | `28.56` | `shots/dark-resident-settings-pair.png` | drift | T-1042 |
| `dark-resident-settings` | in app · padding | `0px 8px 10px` | `0px 0px 10px` | `shots/dark-resident-settings-pair.png` | drift | T-1042 |
| `dark-resident-settings` | in app · line height | `18.85px` | `18.5714px` | `shots/dark-resident-settings-pair.png` | drift | T-1042 |
| `dark-resident-settings` | email · x | `1075.5` | `1080.5` | `shots/dark-resident-settings-pair.png` | drift | T-1042 |
| `dark-resident-settings` | email · y | `205.98` | `210.19` | `shots/dark-resident-settings-pair.png` | drift | T-1042 |
| `dark-resident-settings` | email · w | `110` | `120` | `shots/dark-resident-settings-pair.png` | drift | T-1042 |
| `dark-resident-settings` | email · h | `29.34` | `28.56` | `shots/dark-resident-settings-pair.png` | drift | T-1042 |
| `dark-resident-settings` | email · padding | `0px 8px 10px` | `0px 0px 10px` | `shots/dark-resident-settings-pair.png` | drift | T-1042 |
| `dark-resident-settings` | email · line height | `18.85px` | `18.5714px` | `shots/dark-resident-settings-pair.png` | drift | T-1042 |
| `dark-resident-settings` | Heading actions | close only | Guide and Close | `shots/dark-resident-settings-pair.png` | drift | T-1042 |
| `dark-resident-settings` | Sidebar | five universal items | restricted section set for viewer | `shots/dark-resident-settings-pair.png` | drift | T-1042 |
| `dark-resident-settings` | Background | populated Overview | direct route shell | `shots/dark-resident-settings-pair.png` | drift | T-1042 |
| `dark-resident-settings` | Categories | five prototype rows | viewer-specific rows | `shots/dark-resident-settings-pair.png` | drift | T-1042 |
| `dark-resident-settings` | Footer actions | batch Save and Cancel | per-channel switches | `shots/dark-resident-settings-pair.png` | drift | T-1042 |
| `resident-settings-account` | canvas · h | `1739.17` | `900` | `shots/resident-settings-account-pair.png` | drift | T-1037 |
| `resident-settings-account` | tabs · x | `344.75` | `438.28` | `shots/resident-settings-account-pair.png` | drift | T-1038 |
| `resident-settings-account` | tabs · w | `490.3` | `369.91` | `shots/resident-settings-account-pair.png` | drift | T-1038 |
| `resident-settings-account` | tabs · gap | `2px` | `0px` | `shots/resident-settings-account-pair.png` | drift | T-1038 |
| `resident-settings-account` | panel · box shadow | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px, rgba(255, 255, 255, 0.85) 0px 0px 0px 1px inset` | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px` | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | close · x | `1166.5` | `1170.5` | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | close · padding | `1px 6px` | `0px` | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | title · x | `464.5` | `460.5` | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | title · y | `116` | `112` | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | title · w | `736` | `144.41` | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | title · h | `37.69` | `36` | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | title · line height | `37.7px` | `29.9px` | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | subtitle · x | `464.5` | `460.5` | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | subtitle · y | `161.69` | `149.89` | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | subtitle · w | `736` | `644` | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | subtitle · color | `rgb(77, 83, 97)` | `rgb(102, 108, 120)` | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | notifications · y | `251.89` | `163.89` | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | your account · y | `339.89` | `207.89` | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | your account · outline | `none` | `2px solid rgb(28, 91, 181)` | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | photo row · y | `205.98` | `194.19` | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | photo row · w | `736` | `721` | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | photo row · h | `100` | `116.83` | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | avatar · y | `223.98` | `212.19` | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | avatar · border radius | `50%` | `3.35544e+07px` | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | cancel · x | `1064.2` | `1064.19` | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | save · x | `1143.2` | `1143.19` | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | save · w | `69.3` | `69.31` | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | save · opacity | `1` | `0.45` | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | footer · y | `737` | `738` | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | footer · h | `73` | `72` | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | footer · background color | `rgb(250, 251, 252)` | `rgba(0, 0, 0, 0)` | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | footer · border top | `1px solid rgba(22, 30, 46, 0.075)` | `none` | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | password action · y | `423.97` | `516` | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | password action · w | `133.47` | `133.23` | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | password action · line height | `18.85px` | `18.5714px` | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | password row · y | `404.97` | `497` | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | password row · w | `736` | `721` | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | change email · x | `1129.83` | `955.97` | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | change email · y | `329.98` | `417.02` | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | change email · w | `70.67` | `70.61` | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | change email · line height | `18.85px` | `18.5714px` | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | name field · x | `788.5` | `708.5` | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | name field · y | `233.98` | `336.02` | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | name field · w | `285.62` | `477` | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | Heading actions | close only | Guide and Close | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | Sidebar | five universal items | restricted section set for viewer | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | Background | populated Overview | direct route shell | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | Profile | combined photo and name | separate rows | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | Personal time zone | absent | change control | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | Session actions | absent | sign-out choices | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-account` | Zone state | no personal time row | no zone chosen, prompt beside button | `shots/resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | canvas · h | `1739.17` | `900` | `shots/dark-resident-settings-account-pair.png` | drift | T-1037 |
| `dark-resident-settings-account` | tabs · x | `344.75` | `438.28` | `shots/dark-resident-settings-account-pair.png` | drift | T-1038 |
| `dark-resident-settings-account` | tabs · w | `490.3` | `369.91` | `shots/dark-resident-settings-account-pair.png` | drift | T-1038 |
| `dark-resident-settings-account` | tabs · gap | `2px` | `0px` | `shots/dark-resident-settings-account-pair.png` | drift | T-1038 |
| `dark-resident-settings-account` | panel · box shadow | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px, rgba(255, 255, 255, 0.05) 0px 0px 0px 1px inset` | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | heading · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | close · x | `1166.5` | `1170.5` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | close · padding | `1px 6px` | `0px` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | title · x | `464.5` | `460.5` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | title · y | `116` | `112` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | title · w | `736` | `144.41` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | title · h | `37.69` | `36` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | title · line height | `37.7px` | `29.9px` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | subtitle · x | `464.5` | `460.5` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | subtitle · y | `161.69` | `149.89` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | subtitle · w | `736` | `644` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | subtitle · color | `rgb(177, 183, 194)` | `rgb(138, 145, 158)` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | notifications · y | `251.89` | `163.89` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | your account · y | `339.89` | `207.89` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | your account · outline | `none` | `2px solid rgb(169, 207, 255)` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | photo row · y | `205.98` | `194.19` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | photo row · w | `736` | `721` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | photo row · h | `100` | `116.83` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | photo row · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | avatar · y | `223.98` | `212.19` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | avatar · border radius | `50%` | `3.35544e+07px` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | cancel · x | `1064.2` | `1064.19` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | save · x | `1143.2` | `1143.19` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | save · w | `69.3` | `69.31` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | save · opacity | `1` | `0.45` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | footer · y | `737` | `738` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | footer · h | `73` | `72` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | footer · background color | `rgb(22, 26, 31)` | `rgba(0, 0, 0, 0)` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | footer · border top | `1px solid rgba(255, 255, 255, 0.07)` | `none` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | footer · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | password action · y | `423.97` | `516` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | password action · w | `133.47` | `133.23` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | password action · line height | `18.85px` | `18.5714px` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | password row · y | `404.97` | `497` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | password row · w | `736` | `721` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | password row · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | change email · x | `1129.83` | `955.97` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | change email · y | `329.98` | `417.02` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | change email · w | `70.67` | `70.61` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | change email · line height | `18.85px` | `18.5714px` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | name field · x | `788.5` | `708.5` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | name field · y | `233.98` | `336.02` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | name field · w | `285.62` | `477` | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | Heading actions | close only | Guide and Close | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | Sidebar | five universal items | restricted section set for viewer | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | Background | populated Overview | direct route shell | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | Profile | combined photo and name | separate rows | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | Personal time zone | absent | change control | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | Session actions | absent | sign-out choices | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `dark-resident-settings-account` | Zone state | no personal time row | no zone chosen, prompt beside button | `shots/dark-resident-settings-account-pair.png` | drift | T-1042 |
| `resident-settings-notifications` | canvas · h | `1739.17` | `900` | `shots/resident-settings-notifications-pair.png` | drift | T-1037 |
| `resident-settings-notifications` | tabs · x | `344.75` | `438.28` | `shots/resident-settings-notifications-pair.png` | drift | T-1038 |
| `resident-settings-notifications` | tabs · w | `490.3` | `369.91` | `shots/resident-settings-notifications-pair.png` | drift | T-1038 |
| `resident-settings-notifications` | tabs · gap | `2px` | `0px` | `shots/resident-settings-notifications-pair.png` | drift | T-1038 |
| `resident-settings-notifications` | panel · box shadow | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px, rgba(255, 255, 255, 0.85) 0px 0px 0px 1px inset` | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px` | `shots/resident-settings-notifications-pair.png` | drift | T-1042 |
| `resident-settings-notifications` | close · x | `1151.5` | `1170.5` | `shots/resident-settings-notifications-pair.png` | drift | T-1042 |
| `resident-settings-notifications` | close · padding | `1px 6px` | `0px` | `shots/resident-settings-notifications-pair.png` | drift | T-1042 |
| `resident-settings-notifications` | title · x | `464.5` | `460.5` | `shots/resident-settings-notifications-pair.png` | drift | T-1042 |
| `resident-settings-notifications` | title · y | `116` | `112` | `shots/resident-settings-notifications-pair.png` | drift | T-1042 |
| `resident-settings-notifications` | title · w | `721` | `140.75` | `shots/resident-settings-notifications-pair.png` | drift | T-1042 |
| `resident-settings-notifications` | title · h | `37.69` | `36` | `shots/resident-settings-notifications-pair.png` | drift | T-1042 |
| `resident-settings-notifications` | title · line height | `37.7px` | `29.9px` | `shots/resident-settings-notifications-pair.png` | drift | T-1042 |
| `resident-settings-notifications` | subtitle · x | `464.5` | `460.5` | `shots/resident-settings-notifications-pair.png` | drift | T-1042 |
| `resident-settings-notifications` | subtitle · y | `161.69` | `149.89` | `shots/resident-settings-notifications-pair.png` | drift | T-1042 |
| `resident-settings-notifications` | subtitle · w | `721` | `644` | `shots/resident-settings-notifications-pair.png` | drift | T-1042 |
| `resident-settings-notifications` | subtitle · color | `rgb(77, 83, 97)` | `rgb(102, 108, 120)` | `shots/resident-settings-notifications-pair.png` | drift | T-1042 |
| `resident-settings-notifications` | notifications · y | `251.89` | `163.89` | `shots/resident-settings-notifications-pair.png` | drift | T-1042 |
| `resident-settings-notifications` | notifications · outline | `none` | `2px solid rgb(28, 91, 181)` | `shots/resident-settings-notifications-pair.png` | drift | T-1042 |
| `resident-settings-notifications` | your account · y | `339.89` | `207.89` | `shots/resident-settings-notifications-pair.png` | drift | T-1042 |
| `resident-settings-notifications` | what · y | `205.98` | `210.19` | `shots/resident-settings-notifications-pair.png` | drift | T-1042 |
| `resident-settings-notifications` | what · w | `501` | `496` | `shots/resident-settings-notifications-pair.png` | drift | T-1042 |
| `resident-settings-notifications` | what · h | `29.34` | `28.56` | `shots/resident-settings-notifications-pair.png` | drift | T-1042 |
| `resident-settings-notifications` | what · padding | `0px 8px 10px` | `0px 0px 10px` | `shots/resident-settings-notifications-pair.png` | drift | T-1042 |
| `resident-settings-notifications` | what · line height | `18.85px` | `18.5714px` | `shots/resident-settings-notifications-pair.png` | drift | T-1042 |
| `resident-settings-notifications` | in app · x | `965.5` | `960.5` | `shots/resident-settings-notifications-pair.png` | drift | T-1042 |
| `resident-settings-notifications` | in app · y | `205.98` | `210.19` | `shots/resident-settings-notifications-pair.png` | drift | T-1042 |
| `resident-settings-notifications` | in app · w | `110` | `120` | `shots/resident-settings-notifications-pair.png` | drift | T-1042 |
| `resident-settings-notifications` | in app · h | `29.34` | `28.56` | `shots/resident-settings-notifications-pair.png` | drift | T-1042 |
| `resident-settings-notifications` | in app · padding | `0px 8px 10px` | `0px 0px 10px` | `shots/resident-settings-notifications-pair.png` | drift | T-1042 |
| `resident-settings-notifications` | in app · line height | `18.85px` | `18.5714px` | `shots/resident-settings-notifications-pair.png` | drift | T-1042 |
| `resident-settings-notifications` | email · x | `1075.5` | `1080.5` | `shots/resident-settings-notifications-pair.png` | drift | T-1042 |
| `resident-settings-notifications` | email · y | `205.98` | `210.19` | `shots/resident-settings-notifications-pair.png` | drift | T-1042 |
| `resident-settings-notifications` | email · w | `110` | `120` | `shots/resident-settings-notifications-pair.png` | drift | T-1042 |
| `resident-settings-notifications` | email · h | `29.34` | `28.56` | `shots/resident-settings-notifications-pair.png` | drift | T-1042 |
| `resident-settings-notifications` | email · padding | `0px 8px 10px` | `0px 0px 10px` | `shots/resident-settings-notifications-pair.png` | drift | T-1042 |
| `resident-settings-notifications` | email · line height | `18.85px` | `18.5714px` | `shots/resident-settings-notifications-pair.png` | drift | T-1042 |
| `resident-settings-notifications` | Heading actions | close only | Guide and Close | `shots/resident-settings-notifications-pair.png` | drift | T-1042 |
| `resident-settings-notifications` | Sidebar | five universal items | restricted section set for viewer | `shots/resident-settings-notifications-pair.png` | drift | T-1042 |
| `resident-settings-notifications` | Background | populated Overview | direct route shell | `shots/resident-settings-notifications-pair.png` | drift | T-1042 |
| `resident-settings-notifications` | Categories | five prototype rows | viewer-specific rows | `shots/resident-settings-notifications-pair.png` | drift | T-1042 |
| `resident-settings-notifications` | Footer actions | batch Save and Cancel | per-channel switches | `shots/resident-settings-notifications-pair.png` | drift | T-1042 |
| `dark-resident-settings-notifications` | canvas · h | `1739.17` | `900` | `shots/dark-resident-settings-notifications-pair.png` | drift | T-1037 |
| `dark-resident-settings-notifications` | tabs · x | `344.75` | `438.28` | `shots/dark-resident-settings-notifications-pair.png` | drift | T-1038 |
| `dark-resident-settings-notifications` | tabs · w | `490.3` | `369.91` | `shots/dark-resident-settings-notifications-pair.png` | drift | T-1038 |
| `dark-resident-settings-notifications` | tabs · gap | `2px` | `0px` | `shots/dark-resident-settings-notifications-pair.png` | drift | T-1038 |
| `dark-resident-settings-notifications` | panel · box shadow | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px, rgba(255, 255, 255, 0.05) 0px 0px 0px 1px inset` | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px` | `shots/dark-resident-settings-notifications-pair.png` | drift | T-1042 |
| `dark-resident-settings-notifications` | heading · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-resident-settings-notifications-pair.png` | drift | T-1042 |
| `dark-resident-settings-notifications` | close · x | `1151.5` | `1170.5` | `shots/dark-resident-settings-notifications-pair.png` | drift | T-1042 |
| `dark-resident-settings-notifications` | close · padding | `1px 6px` | `0px` | `shots/dark-resident-settings-notifications-pair.png` | drift | T-1042 |
| `dark-resident-settings-notifications` | title · x | `464.5` | `460.5` | `shots/dark-resident-settings-notifications-pair.png` | drift | T-1042 |
| `dark-resident-settings-notifications` | title · y | `116` | `112` | `shots/dark-resident-settings-notifications-pair.png` | drift | T-1042 |
| `dark-resident-settings-notifications` | title · w | `721` | `140.75` | `shots/dark-resident-settings-notifications-pair.png` | drift | T-1042 |
| `dark-resident-settings-notifications` | title · h | `37.69` | `36` | `shots/dark-resident-settings-notifications-pair.png` | drift | T-1042 |
| `dark-resident-settings-notifications` | title · line height | `37.7px` | `29.9px` | `shots/dark-resident-settings-notifications-pair.png` | drift | T-1042 |
| `dark-resident-settings-notifications` | title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-resident-settings-notifications-pair.png` | drift | T-1042 |
| `dark-resident-settings-notifications` | subtitle · x | `464.5` | `460.5` | `shots/dark-resident-settings-notifications-pair.png` | drift | T-1042 |
| `dark-resident-settings-notifications` | subtitle · y | `161.69` | `149.89` | `shots/dark-resident-settings-notifications-pair.png` | drift | T-1042 |
| `dark-resident-settings-notifications` | subtitle · w | `721` | `644` | `shots/dark-resident-settings-notifications-pair.png` | drift | T-1042 |
| `dark-resident-settings-notifications` | subtitle · color | `rgb(177, 183, 194)` | `rgb(138, 145, 158)` | `shots/dark-resident-settings-notifications-pair.png` | drift | T-1042 |
| `dark-resident-settings-notifications` | notifications · y | `251.89` | `163.89` | `shots/dark-resident-settings-notifications-pair.png` | drift | T-1042 |
| `dark-resident-settings-notifications` | notifications · outline | `none` | `2px solid rgb(169, 207, 255)` | `shots/dark-resident-settings-notifications-pair.png` | drift | T-1042 |
| `dark-resident-settings-notifications` | your account · y | `339.89` | `207.89` | `shots/dark-resident-settings-notifications-pair.png` | drift | T-1042 |
| `dark-resident-settings-notifications` | what · y | `205.98` | `210.19` | `shots/dark-resident-settings-notifications-pair.png` | drift | T-1042 |
| `dark-resident-settings-notifications` | what · w | `501` | `496` | `shots/dark-resident-settings-notifications-pair.png` | drift | T-1042 |
| `dark-resident-settings-notifications` | what · h | `29.34` | `28.56` | `shots/dark-resident-settings-notifications-pair.png` | drift | T-1042 |
| `dark-resident-settings-notifications` | what · padding | `0px 8px 10px` | `0px 0px 10px` | `shots/dark-resident-settings-notifications-pair.png` | drift | T-1042 |
| `dark-resident-settings-notifications` | what · line height | `18.85px` | `18.5714px` | `shots/dark-resident-settings-notifications-pair.png` | drift | T-1042 |
| `dark-resident-settings-notifications` | in app · x | `965.5` | `960.5` | `shots/dark-resident-settings-notifications-pair.png` | drift | T-1042 |
| `dark-resident-settings-notifications` | in app · y | `205.98` | `210.19` | `shots/dark-resident-settings-notifications-pair.png` | drift | T-1042 |
| `dark-resident-settings-notifications` | in app · w | `110` | `120` | `shots/dark-resident-settings-notifications-pair.png` | drift | T-1042 |
| `dark-resident-settings-notifications` | in app · h | `29.34` | `28.56` | `shots/dark-resident-settings-notifications-pair.png` | drift | T-1042 |
| `dark-resident-settings-notifications` | in app · padding | `0px 8px 10px` | `0px 0px 10px` | `shots/dark-resident-settings-notifications-pair.png` | drift | T-1042 |
| `dark-resident-settings-notifications` | in app · line height | `18.85px` | `18.5714px` | `shots/dark-resident-settings-notifications-pair.png` | drift | T-1042 |
| `dark-resident-settings-notifications` | email · x | `1075.5` | `1080.5` | `shots/dark-resident-settings-notifications-pair.png` | drift | T-1042 |
| `dark-resident-settings-notifications` | email · y | `205.98` | `210.19` | `shots/dark-resident-settings-notifications-pair.png` | drift | T-1042 |
| `dark-resident-settings-notifications` | email · w | `110` | `120` | `shots/dark-resident-settings-notifications-pair.png` | drift | T-1042 |
| `dark-resident-settings-notifications` | email · h | `29.34` | `28.56` | `shots/dark-resident-settings-notifications-pair.png` | drift | T-1042 |
| `dark-resident-settings-notifications` | email · padding | `0px 8px 10px` | `0px 0px 10px` | `shots/dark-resident-settings-notifications-pair.png` | drift | T-1042 |
| `dark-resident-settings-notifications` | email · line height | `18.85px` | `18.5714px` | `shots/dark-resident-settings-notifications-pair.png` | drift | T-1042 |
| `dark-resident-settings-notifications` | Heading actions | close only | Guide and Close | `shots/dark-resident-settings-notifications-pair.png` | drift | T-1042 |
| `dark-resident-settings-notifications` | Sidebar | five universal items | restricted section set for viewer | `shots/dark-resident-settings-notifications-pair.png` | drift | T-1042 |
| `dark-resident-settings-notifications` | Background | populated Overview | direct route shell | `shots/dark-resident-settings-notifications-pair.png` | drift | T-1042 |
| `dark-resident-settings-notifications` | Categories | five prototype rows | viewer-specific rows | `shots/dark-resident-settings-notifications-pair.png` | drift | T-1042 |
| `dark-resident-settings-notifications` | Footer actions | batch Save and Cancel | per-channel switches | `shots/dark-resident-settings-notifications-pair.png` | drift | T-1042 |
| `signup-settings` | canvas · h | `1739.17` | `900` | `shots/signup-settings-pair.png` | drift | T-1037 |
| `signup-settings` | tabs · x | `344.75` | `578.95` | `shots/signup-settings-pair.png` | drift | T-1038 |
| `signup-settings` | tabs · w | `490.3` | `71.28` | `shots/signup-settings-pair.png` | drift | T-1038 |
| `signup-settings` | tabs · gap | `2px` | `0px` | `shots/signup-settings-pair.png` | drift | T-1038 |
| `signup-settings` | panel · box shadow | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px, rgba(255, 255, 255, 0.85) 0px 0px 0px 1px inset` | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px` | `shots/signup-settings-pair.png` | drift | T-1042 |
| `signup-settings` | close · x | `1166.5` | `1170.5` | `shots/signup-settings-pair.png` | drift | T-1042 |
| `signup-settings` | close · padding | `1px 6px` | `0px` | `shots/signup-settings-pair.png` | drift | T-1042 |
| `signup-settings` | title · x | `464.5` | `460.5` | `shots/signup-settings-pair.png` | drift | T-1042 |
| `signup-settings` | title · y | `116` | `112` | `shots/signup-settings-pair.png` | drift | T-1042 |
| `signup-settings` | title · w | `736` | `144.41` | `shots/signup-settings-pair.png` | drift | T-1042 |
| `signup-settings` | title · h | `37.69` | `36` | `shots/signup-settings-pair.png` | drift | T-1042 |
| `signup-settings` | title · line height | `37.7px` | `29.9px` | `shots/signup-settings-pair.png` | drift | T-1042 |
| `signup-settings` | subtitle · x | `464.5` | `460.5` | `shots/signup-settings-pair.png` | drift | T-1042 |
| `signup-settings` | subtitle · y | `161.69` | `149.89` | `shots/signup-settings-pair.png` | drift | T-1042 |
| `signup-settings` | subtitle · w | `736` | `644` | `shots/signup-settings-pair.png` | drift | T-1042 |
| `signup-settings` | subtitle · color | `rgb(77, 83, 97)` | `rgb(102, 108, 120)` | `shots/signup-settings-pair.png` | drift | T-1042 |
| `signup-settings` | your account · y | `339.89` | `163.89` | `shots/signup-settings-pair.png` | drift | T-1042 |
| `signup-settings` | your account · outline | `none` | `2px solid rgb(28, 91, 181)` | `shots/signup-settings-pair.png` | drift | T-1042 |
| `signup-settings` | Heading actions | close only | Guide and Close | `shots/signup-settings-pair.png` | drift | T-1042 |
| `signup-settings` | Sidebar | five universal items | restricted section set for viewer | `shots/signup-settings-pair.png` | drift | T-1042 |
| `signup-settings` | Background | populated Overview | direct route shell | `shots/signup-settings-pair.png` | drift | T-1042 |
| `signup-settings` | Account details | editable fields | pending sign-up readouts | `shots/signup-settings-pair.png` | drift | T-1042 |
| `signup-settings` | Deletion | absent | personal deletion action | `shots/signup-settings-pair.png` | drift | T-1042 |
| `dark-signup-settings` | canvas · h | `1739.17` | `900` | `shots/dark-signup-settings-pair.png` | drift | T-1037 |
| `dark-signup-settings` | tabs · x | `344.75` | `578.95` | `shots/dark-signup-settings-pair.png` | drift | T-1038 |
| `dark-signup-settings` | tabs · w | `490.3` | `71.28` | `shots/dark-signup-settings-pair.png` | drift | T-1038 |
| `dark-signup-settings` | tabs · gap | `2px` | `0px` | `shots/dark-signup-settings-pair.png` | drift | T-1038 |
| `dark-signup-settings` | panel · box shadow | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px, rgba(255, 255, 255, 0.05) 0px 0px 0px 1px inset` | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px` | `shots/dark-signup-settings-pair.png` | drift | T-1042 |
| `dark-signup-settings` | heading · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-signup-settings-pair.png` | drift | T-1042 |
| `dark-signup-settings` | close · x | `1166.5` | `1170.5` | `shots/dark-signup-settings-pair.png` | drift | T-1042 |
| `dark-signup-settings` | close · padding | `1px 6px` | `0px` | `shots/dark-signup-settings-pair.png` | drift | T-1042 |
| `dark-signup-settings` | title · x | `464.5` | `460.5` | `shots/dark-signup-settings-pair.png` | drift | T-1042 |
| `dark-signup-settings` | title · y | `116` | `112` | `shots/dark-signup-settings-pair.png` | drift | T-1042 |
| `dark-signup-settings` | title · w | `736` | `144.41` | `shots/dark-signup-settings-pair.png` | drift | T-1042 |
| `dark-signup-settings` | title · h | `37.69` | `36` | `shots/dark-signup-settings-pair.png` | drift | T-1042 |
| `dark-signup-settings` | title · line height | `37.7px` | `29.9px` | `shots/dark-signup-settings-pair.png` | drift | T-1042 |
| `dark-signup-settings` | title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-signup-settings-pair.png` | drift | T-1042 |
| `dark-signup-settings` | subtitle · x | `464.5` | `460.5` | `shots/dark-signup-settings-pair.png` | drift | T-1042 |
| `dark-signup-settings` | subtitle · y | `161.69` | `149.89` | `shots/dark-signup-settings-pair.png` | drift | T-1042 |
| `dark-signup-settings` | subtitle · w | `736` | `644` | `shots/dark-signup-settings-pair.png` | drift | T-1042 |
| `dark-signup-settings` | subtitle · color | `rgb(177, 183, 194)` | `rgb(138, 145, 158)` | `shots/dark-signup-settings-pair.png` | drift | T-1042 |
| `dark-signup-settings` | your account · y | `339.89` | `163.89` | `shots/dark-signup-settings-pair.png` | drift | T-1042 |
| `dark-signup-settings` | your account · outline | `none` | `2px solid rgb(169, 207, 255)` | `shots/dark-signup-settings-pair.png` | drift | T-1042 |
| `dark-signup-settings` | Heading actions | close only | Guide and Close | `shots/dark-signup-settings-pair.png` | drift | T-1042 |
| `dark-signup-settings` | Sidebar | five universal items | restricted section set for viewer | `shots/dark-signup-settings-pair.png` | drift | T-1042 |
| `dark-signup-settings` | Background | populated Overview | direct route shell | `shots/dark-signup-settings-pair.png` | drift | T-1042 |
| `dark-signup-settings` | Account details | editable fields | pending sign-up readouts | `shots/dark-signup-settings-pair.png` | drift | T-1042 |
| `dark-signup-settings` | Deletion | absent | personal deletion action | `shots/dark-signup-settings-pair.png` | drift | T-1042 |
| `signup-settings-account` | canvas · h | `1739.17` | `900` | `shots/signup-settings-account-pair.png` | drift | T-1037 |
| `signup-settings-account` | tabs · x | `344.75` | `578.95` | `shots/signup-settings-account-pair.png` | drift | T-1038 |
| `signup-settings-account` | tabs · w | `490.3` | `71.28` | `shots/signup-settings-account-pair.png` | drift | T-1038 |
| `signup-settings-account` | tabs · gap | `2px` | `0px` | `shots/signup-settings-account-pair.png` | drift | T-1038 |
| `signup-settings-account` | panel · box shadow | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px, rgba(255, 255, 255, 0.85) 0px 0px 0px 1px inset` | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px` | `shots/signup-settings-account-pair.png` | drift | T-1042 |
| `signup-settings-account` | close · x | `1166.5` | `1170.5` | `shots/signup-settings-account-pair.png` | drift | T-1042 |
| `signup-settings-account` | close · padding | `1px 6px` | `0px` | `shots/signup-settings-account-pair.png` | drift | T-1042 |
| `signup-settings-account` | title · x | `464.5` | `460.5` | `shots/signup-settings-account-pair.png` | drift | T-1042 |
| `signup-settings-account` | title · y | `116` | `112` | `shots/signup-settings-account-pair.png` | drift | T-1042 |
| `signup-settings-account` | title · w | `736` | `144.41` | `shots/signup-settings-account-pair.png` | drift | T-1042 |
| `signup-settings-account` | title · h | `37.69` | `36` | `shots/signup-settings-account-pair.png` | drift | T-1042 |
| `signup-settings-account` | title · line height | `37.7px` | `29.9px` | `shots/signup-settings-account-pair.png` | drift | T-1042 |
| `signup-settings-account` | subtitle · x | `464.5` | `460.5` | `shots/signup-settings-account-pair.png` | drift | T-1042 |
| `signup-settings-account` | subtitle · y | `161.69` | `149.89` | `shots/signup-settings-account-pair.png` | drift | T-1042 |
| `signup-settings-account` | subtitle · w | `736` | `644` | `shots/signup-settings-account-pair.png` | drift | T-1042 |
| `signup-settings-account` | subtitle · color | `rgb(77, 83, 97)` | `rgb(102, 108, 120)` | `shots/signup-settings-account-pair.png` | drift | T-1042 |
| `signup-settings-account` | your account · y | `339.89` | `163.89` | `shots/signup-settings-account-pair.png` | drift | T-1042 |
| `signup-settings-account` | your account · outline | `none` | `2px solid rgb(28, 91, 181)` | `shots/signup-settings-account-pair.png` | drift | T-1042 |
| `signup-settings-account` | Heading actions | close only | Guide and Close | `shots/signup-settings-account-pair.png` | drift | T-1042 |
| `signup-settings-account` | Sidebar | five universal items | restricted section set for viewer | `shots/signup-settings-account-pair.png` | drift | T-1042 |
| `signup-settings-account` | Background | populated Overview | direct route shell | `shots/signup-settings-account-pair.png` | drift | T-1042 |
| `signup-settings-account` | Account details | editable fields | pending sign-up readouts | `shots/signup-settings-account-pair.png` | drift | T-1042 |
| `signup-settings-account` | Deletion | absent | personal deletion action | `shots/signup-settings-account-pair.png` | drift | T-1042 |
| `dark-signup-settings-account` | canvas · h | `1739.17` | `900` | `shots/dark-signup-settings-account-pair.png` | drift | T-1037 |
| `dark-signup-settings-account` | tabs · x | `344.75` | `578.95` | `shots/dark-signup-settings-account-pair.png` | drift | T-1038 |
| `dark-signup-settings-account` | tabs · w | `490.3` | `71.28` | `shots/dark-signup-settings-account-pair.png` | drift | T-1038 |
| `dark-signup-settings-account` | tabs · gap | `2px` | `0px` | `shots/dark-signup-settings-account-pair.png` | drift | T-1038 |
| `dark-signup-settings-account` | panel · box shadow | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px, rgba(255, 255, 255, 0.05) 0px 0px 0px 1px inset` | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px` | `shots/dark-signup-settings-account-pair.png` | drift | T-1042 |
| `dark-signup-settings-account` | heading · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-signup-settings-account-pair.png` | drift | T-1042 |
| `dark-signup-settings-account` | close · x | `1166.5` | `1170.5` | `shots/dark-signup-settings-account-pair.png` | drift | T-1042 |
| `dark-signup-settings-account` | close · padding | `1px 6px` | `0px` | `shots/dark-signup-settings-account-pair.png` | drift | T-1042 |
| `dark-signup-settings-account` | title · x | `464.5` | `460.5` | `shots/dark-signup-settings-account-pair.png` | drift | T-1042 |
| `dark-signup-settings-account` | title · y | `116` | `112` | `shots/dark-signup-settings-account-pair.png` | drift | T-1042 |
| `dark-signup-settings-account` | title · w | `736` | `144.41` | `shots/dark-signup-settings-account-pair.png` | drift | T-1042 |
| `dark-signup-settings-account` | title · h | `37.69` | `36` | `shots/dark-signup-settings-account-pair.png` | drift | T-1042 |
| `dark-signup-settings-account` | title · line height | `37.7px` | `29.9px` | `shots/dark-signup-settings-account-pair.png` | drift | T-1042 |
| `dark-signup-settings-account` | title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-signup-settings-account-pair.png` | drift | T-1042 |
| `dark-signup-settings-account` | subtitle · x | `464.5` | `460.5` | `shots/dark-signup-settings-account-pair.png` | drift | T-1042 |
| `dark-signup-settings-account` | subtitle · y | `161.69` | `149.89` | `shots/dark-signup-settings-account-pair.png` | drift | T-1042 |
| `dark-signup-settings-account` | subtitle · w | `736` | `644` | `shots/dark-signup-settings-account-pair.png` | drift | T-1042 |
| `dark-signup-settings-account` | subtitle · color | `rgb(177, 183, 194)` | `rgb(138, 145, 158)` | `shots/dark-signup-settings-account-pair.png` | drift | T-1042 |
| `dark-signup-settings-account` | your account · y | `339.89` | `163.89` | `shots/dark-signup-settings-account-pair.png` | drift | T-1042 |
| `dark-signup-settings-account` | your account · outline | `none` | `2px solid rgb(169, 207, 255)` | `shots/dark-signup-settings-account-pair.png` | drift | T-1042 |
| `dark-signup-settings-account` | Heading actions | close only | Guide and Close | `shots/dark-signup-settings-account-pair.png` | drift | T-1042 |
| `dark-signup-settings-account` | Sidebar | five universal items | restricted section set for viewer | `shots/dark-signup-settings-account-pair.png` | drift | T-1042 |
| `dark-signup-settings-account` | Background | populated Overview | direct route shell | `shots/dark-signup-settings-account-pair.png` | drift | T-1042 |
| `dark-signup-settings-account` | Account details | editable fields | pending sign-up readouts | `shots/dark-signup-settings-account-pair.png` | drift | T-1042 |
| `dark-signup-settings-account` | Deletion | absent | personal deletion action | `shots/dark-signup-settings-account-pair.png` | drift | T-1042 |
| `control-more` | menu · h | `244.39` | `243` | `shots/control-more-pair.png` | drift | T-1037 |
| `control-more` | person · h | `29.39` | `28` | `shots/control-more-pair.png` | drift | T-1037 |
| `control-more` | person · line height | `17.4px` | `16px` | `shots/control-more-pair.png` | drift | T-1037 |
| `control-more` | edit · y | `35.39` | `34` | `shots/control-more-pair.png` | drift | T-1037 |
| `control-more` | pencil · y | `45.89` | `44` | `shots/control-more-pair.png` | drift | T-1037 |
| `control-more` | pencil · w | `17` | `18` | `shots/control-more-pair.png` | drift | T-1037 |
| `control-more` | pencil · h | `17` | `18` | `shots/control-more-pair.png` | drift | T-1037 |
| `control-more` | pencil · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/control-more-pair.png` | drift | T-1037 |
| `control-more` | pencil · font size | `17px` | `14px` | `shots/control-more-pair.png` | drift | T-1037 |
| `control-more` | pencil · line height | `17px` | `20.3px` | `shots/control-more-pair.png` | drift | T-1037 |
| `control-more` | shortcut · y | `42.69` | `42` | `shots/control-more-pair.png` | drift | T-1037 |
| `control-more` | shortcut · h | `23.39` | `22` | `shots/control-more-pair.png` | drift | T-1037 |
| `control-more` | shortcut · line height | `17.4px` | `16px` | `shots/control-more-pair.png` | drift | T-1037 |
| `control-more` | invite · y | `73.39` | `72` | `shots/control-more-pair.png` | drift | T-1037 |
| `control-more` | create · y | `111.39` | `110` | `shots/control-more-pair.png` | drift | T-1037 |
| `control-more` | merge · y | `149.39` | `148` | `shots/control-more-pair.png` | drift | T-1037 |
| `control-more` | merge · opacity | `1` | `0.45` | `shots/control-more-pair.png` | drift | T-1037 |
| `control-more` | retire · y | `200.39` | `199` | `shots/control-more-pair.png` | drift | T-1037 |
| `control-more` | Position | static panel on specimen | anchored to More actions trigger | `shots/control-more-pair.png` | drift | T-1037 |
| `control-more` | Icon implementation | 17px font icon | 18px SVG | `shots/control-more-pair.png` | drift | T-1037 |
| `dark-control-more` | menu · h | `244.39` | `243` | `shots/dark-control-more-pair.png` | drift | T-1037 |
| `dark-control-more` | menu · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-control-more-pair.png` | drift | T-1037 |
| `dark-control-more` | person · h | `29.39` | `28` | `shots/dark-control-more-pair.png` | drift | T-1037 |
| `dark-control-more` | person · line height | `17.4px` | `16px` | `shots/dark-control-more-pair.png` | drift | T-1037 |
| `dark-control-more` | edit · y | `35.39` | `34` | `shots/dark-control-more-pair.png` | drift | T-1037 |
| `dark-control-more` | edit · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-control-more-pair.png` | drift | T-1037 |
| `dark-control-more` | pencil · y | `45.89` | `44` | `shots/dark-control-more-pair.png` | drift | T-1037 |
| `dark-control-more` | pencil · w | `17` | `18` | `shots/dark-control-more-pair.png` | drift | T-1037 |
| `dark-control-more` | pencil · h | `17` | `18` | `shots/dark-control-more-pair.png` | drift | T-1037 |
| `dark-control-more` | pencil · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/dark-control-more-pair.png` | drift | T-1037 |
| `dark-control-more` | pencil · font size | `17px` | `14px` | `shots/dark-control-more-pair.png` | drift | T-1037 |
| `dark-control-more` | pencil · line height | `17px` | `20.3px` | `shots/dark-control-more-pair.png` | drift | T-1037 |
| `dark-control-more` | shortcut · y | `42.69` | `42` | `shots/dark-control-more-pair.png` | drift | T-1037 |
| `dark-control-more` | shortcut · h | `23.39` | `22` | `shots/dark-control-more-pair.png` | drift | T-1037 |
| `dark-control-more` | shortcut · line height | `17.4px` | `16px` | `shots/dark-control-more-pair.png` | drift | T-1037 |
| `dark-control-more` | invite · y | `73.39` | `72` | `shots/dark-control-more-pair.png` | drift | T-1037 |
| `dark-control-more` | invite · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-control-more-pair.png` | drift | T-1037 |
| `dark-control-more` | create · y | `111.39` | `110` | `shots/dark-control-more-pair.png` | drift | T-1037 |
| `dark-control-more` | create · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-control-more-pair.png` | drift | T-1037 |
| `dark-control-more` | merge · y | `149.39` | `148` | `shots/dark-control-more-pair.png` | drift | T-1037 |
| `dark-control-more` | merge · opacity | `1` | `0.45` | `shots/dark-control-more-pair.png` | drift | T-1037 |
| `dark-control-more` | merge · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-control-more-pair.png` | drift | T-1037 |
| `dark-control-more` | retire · y | `200.39` | `199` | `shots/dark-control-more-pair.png` | drift | T-1037 |
| `dark-control-more` | Position | static panel on specimen | anchored to More actions trigger | `shots/dark-control-more-pair.png` | drift | T-1037 |
| `dark-control-more` | Icon implementation | 17px font icon | 18px SVG | `shots/dark-control-more-pair.png` | drift | T-1037 |
| `control-command` | palette · h | `288.81` | `408.64` | `shots/control-command-pair.png` | drift | T-1037 |
| `control-command` | header · font size | `17px` | `14px` | `shots/control-command-pair.png` | drift | T-1037 |
| `control-command` | header · line height | `24.65px` | `20.3px` | `shots/control-command-pair.png` | drift | T-1037 |
| `control-command` | search · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/control-command-pair.png` | drift | T-1037 |
| `control-command` | search · font size | `20px` | `14px` | `shots/control-command-pair.png` | drift | T-1037 |
| `control-command` | search · line height | `20px` | `20.3px` | `shots/control-command-pair.png` | drift | T-1037 |
| `control-command` | escape · y | `18.62` | `19.31` | `shots/control-command-pair.png` | drift | T-1037 |
| `control-command` | escape · h | `23.39` | `22` | `shots/control-command-pair.png` | drift | T-1037 |
| `control-command` | escape · line height | `17.4px` | `16px` | `shots/control-command-pair.png` | drift | T-1037 |
| `control-command` | results · h | `188.78` | `310` | `shots/control-command-pair.png` | drift | T-1037 |
| `control-command` | people · h | `29.39` | `28` | `shots/control-command-pair.png` | drift | T-1037 |
| `control-command` | people · line height | `17.4px` | `16px` | `shots/control-command-pair.png` | drift | T-1037 |
| `control-command` | maria · y | `99.03` | `97.64` | `shots/control-command-pair.png` | drift | T-1037 |
| `control-command` | maria · h | `38` | `42` | `shots/control-command-pair.png` | drift | T-1037 |
| `control-command` | maria · background color | `rgba(0, 0, 0, 0)` | `rgb(237, 240, 244)` | `shots/control-command-pair.png` | drift | T-1037 |
| `control-command` | avatar · y | `105.03` | `102.64` | `shots/control-command-pair.png` | drift | T-1037 |
| `control-command` | avatar · w | `26` | `32` | `shots/control-command-pair.png` | drift | T-1037 |
| `control-command` | avatar · h | `26` | `32` | `shots/control-command-pair.png` | drift | T-1037 |
| `control-command` | avatar · border radius | `50%` | `3.35544e+07px` | `shots/control-command-pair.png` | drift | T-1037 |
| `control-command` | avatar · box shadow | `rgb(250, 251, 252) 0px 0px 0px 2px` | `none` | `shots/control-command-pair.png` | drift | T-1037 |
| `control-command` | avatar · font size | `11px` | `12px` | `shots/control-command-pair.png` | drift | T-1037 |
| `control-command` | avatar · line height | `15.95px` | `16px` | `shots/control-command-pair.png` | drift | T-1037 |
| `control-command` | status · y | `108.61` | `109.36` | `shots/control-command-pair.png` | drift | T-1037 |
| `control-command` | status · h | `18.84` | `18.56` | `shots/control-command-pair.png` | drift | T-1037 |
| `control-command` | status · line height | `18.85px` | `18.5714px` | `shots/control-command-pair.png` | drift | T-1037 |
| `control-command` | marcus · y | `137.03` | `139.64` | `shots/control-command-pair.png` | drift | T-1037 |
| `control-command` | marcus · h | `38` | `42` | `shots/control-command-pair.png` | drift | T-1037 |
| `control-command` | second · y | `143.03` | `144.64` | `shots/control-command-pair.png` | drift | T-1037 |
| `control-command` | second · w | `26` | `32` | `shots/control-command-pair.png` | drift | T-1037 |
| `control-command` | second · h | `26` | `32` | `shots/control-command-pair.png` | drift | T-1037 |
| `control-command` | second · border radius | `50%` | `3.35544e+07px` | `shots/control-command-pair.png` | drift | T-1037 |
| `control-command` | second · box shadow | `rgb(250, 251, 252) 0px 0px 0px 2px` | `none` | `shots/control-command-pair.png` | drift | T-1037 |
| `control-command` | second · font size | `11px` | `12px` | `shots/control-command-pair.png` | drift | T-1037 |
| `control-command` | second · line height | `15.95px` | `16px` | `shots/control-command-pair.png` | drift | T-1037 |
| `control-command` | group · y | `146.61` | `151.36` | `shots/control-command-pair.png` | drift | T-1037 |
| `control-command` | group · h | `18.84` | `18.56` | `shots/control-command-pair.png` | drift | T-1037 |
| `control-command` | Presentation | inline palette | modal over dimmed surface | `shots/control-command-pair.png` | drift | T-1037 |
| `control-command` | Initial results | Ask Evry after two people | third match and Meetings group | `shots/control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | palette · h | `288.81` | `408.64` | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | palette · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | header · font size | `17px` | `14px` | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | header · line height | `24.65px` | `20.3px` | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | header · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | search · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | search · font size | `20px` | `14px` | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | search · line height | `20px` | `20.3px` | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | query · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | escape · y | `18.62` | `19.31` | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | escape · h | `23.39` | `22` | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | escape · line height | `17.4px` | `16px` | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | results · h | `188.78` | `310` | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | results · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | people · h | `29.39` | `28` | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | people · line height | `17.4px` | `16px` | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | maria · y | `99.03` | `97.64` | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | maria · h | `38` | `42` | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | maria · background color | `rgba(0, 0, 0, 0)` | `rgb(33, 38, 45)` | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | maria · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | avatar · y | `105.03` | `102.64` | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | avatar · w | `26` | `32` | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | avatar · h | `26` | `32` | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | avatar · border radius | `50%` | `3.35544e+07px` | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | avatar · box shadow | `rgb(22, 26, 31) 0px 0px 0px 2px` | `none` | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | avatar · font size | `11px` | `12px` | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | avatar · line height | `15.95px` | `16px` | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | status · y | `108.61` | `109.36` | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | status · h | `18.84` | `18.56` | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | status · line height | `18.85px` | `18.5714px` | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | marcus · y | `137.03` | `139.64` | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | marcus · h | `38` | `42` | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | marcus · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | second · y | `143.03` | `144.64` | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | second · w | `26` | `32` | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | second · h | `26` | `32` | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | second · border radius | `50%` | `3.35544e+07px` | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | second · box shadow | `rgb(22, 26, 31) 0px 0px 0px 2px` | `none` | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | second · font size | `11px` | `12px` | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | second · line height | `15.95px` | `16px` | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | group · y | `146.61` | `151.36` | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | group · h | `18.84` | `18.56` | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | Presentation | inline palette | modal over dimmed surface | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `dark-control-command` | Initial results | Ask Evry after two people | third match and Meetings group | `shots/dark-control-command-pair.png` | drift | T-1037 |
| `control-success` | toast · w | `309.56` | `440` | `shots/control-success-pair.png` | drift | T-1037 |
| `control-success` | toast · padding | `12px 14px 12px 16px` | `12px 12px 12px 16px` | `shots/control-success-pair.png` | drift | T-1037 |
| `control-success` | check · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/control-success-pair.png` | drift | T-1037 |
| `control-success` | check · font size | `16px` | `14px` | `shots/control-success-pair.png` | drift | T-1037 |
| `control-success` | check · line height | `16px` | `20.3px` | `shots/control-success-pair.png` | drift | T-1037 |
| `control-success` | message · w | `175.23` | `229.17` | `shots/control-success-pair.png` | drift | T-1037 |
| `control-success` | action · x | `243.23` | `297.17` | `shots/control-success-pair.png` | drift | T-1037 |
| `control-success` | action · w | `52.33` | `86.83` | `shots/control-success-pair.png` | drift | T-1037 |
| `control-success` | action · gap | `8px` | `0px` | `shots/control-success-pair.png` | drift | T-1037 |
| `control-success` | action · line height | `18.85px` | `18.5714px` | `shots/control-success-pair.png` | drift | T-1037 |
| `control-success` | Action | Undo | View Maria | `shots/control-success-pair.png` | drift | T-1037 |
| `control-success` | Dismiss | absent | close cross | `shots/control-success-pair.png` | drift | T-1037 |
| `dark-control-success` | toast · w | `309.56` | `440` | `shots/dark-control-success-pair.png` | drift | T-1037 |
| `dark-control-success` | toast · padding | `12px 14px 12px 16px` | `12px 12px 12px 16px` | `shots/dark-control-success-pair.png` | drift | T-1037 |
| `dark-control-success` | check · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/dark-control-success-pair.png` | drift | T-1037 |
| `dark-control-success` | check · font size | `16px` | `14px` | `shots/dark-control-success-pair.png` | drift | T-1037 |
| `dark-control-success` | check · line height | `16px` | `20.3px` | `shots/dark-control-success-pair.png` | drift | T-1037 |
| `dark-control-success` | message · w | `175.23` | `229.17` | `shots/dark-control-success-pair.png` | drift | T-1037 |
| `dark-control-success` | action · x | `243.23` | `297.17` | `shots/dark-control-success-pair.png` | drift | T-1037 |
| `dark-control-success` | action · w | `52.33` | `86.83` | `shots/dark-control-success-pair.png` | drift | T-1037 |
| `dark-control-success` | action · gap | `8px` | `0px` | `shots/dark-control-success-pair.png` | drift | T-1037 |
| `dark-control-success` | action · line height | `18.85px` | `18.5714px` | `shots/dark-control-success-pair.png` | drift | T-1037 |
| `dark-control-success` | Action | Undo | View Maria | `shots/dark-control-success-pair.png` | drift | T-1037 |
| `dark-control-success` | Dismiss | absent | close cross | `shots/dark-control-success-pair.png` | drift | T-1037 |
| `rsvp-preview-yes` | screen · w | `306` | `440` | `shots/rsvp-preview-yes-pair.png` | drift | T-1042 |
| `rsvp-preview-yes` | screen · h | `656` | `546.59` | `shots/rsvp-preview-yes-pair.png` | drift | T-1042 |
| `rsvp-preview-yes` | screen · padding | `58px 18px 18px` | `0px` | `shots/rsvp-preview-yes-pair.png` | drift | T-1042 |
| `rsvp-preview-yes` | screen · background color | `rgb(242, 244, 247)` | `rgb(250, 251, 252)` | `shots/rsvp-preview-yes-pair.png` | drift | T-1042 |
| `rsvp-preview-yes` | screen · border radius | `38px` | `0px` | `shots/rsvp-preview-yes-pair.png` | drift | T-1042 |
| `rsvp-preview-yes` | screen · box shadow | `none` | `rgba(255, 255, 255, 0.9) 0px 1px 0px 0px inset, rgba(24, 29, 25, 0.04) 0px 1px 2px 0px, rgba(24, 29, 25, 0.1) 0px 6px 18px -10px` | `shots/rsvp-preview-yes-pair.png` | drift | T-1042 |
| `rsvp-preview-yes` | title · x | `18.0` | `24.0` | `shots/rsvp-preview-yes-pair.png` | drift | T-1042 |
| `rsvp-preview-yes` | title · y | `172.0` | `186.25` | `shots/rsvp-preview-yes-pair.png` | drift | T-1042 |
| `rsvp-preview-yes` | title · w | `270` | `392` | `shots/rsvp-preview-yes-pair.png` | drift | T-1042 |
| `rsvp-preview-yes` | title · h | `34.8` | `29.89` | `shots/rsvp-preview-yes-pair.png` | drift | T-1042 |
| `rsvp-preview-yes` | title · font size | `24px` | `26px` | `shots/rsvp-preview-yes-pair.png` | drift | T-1042 |
| `rsvp-preview-yes` | title · line height | `34.8px` | `29.9px` | `shots/rsvp-preview-yes-pair.png` | drift | T-1042 |
| `rsvp-preview-yes` | title · letter spacing | `-0.48px` | `-0.52px` | `shots/rsvp-preview-yes-pair.png` | drift | T-1042 |
| `rsvp-preview-yes` | title · color | `rgb(24, 29, 25)` | `rgb(246, 240, 233)` | `shots/rsvp-preview-yes-pair.png` | drift | T-1042 |
| `rsvp-preview-yes` | check · x | `127.0` | `196.0` | `shots/rsvp-preview-yes-pair.png` | drift | T-1042 |
| `rsvp-preview-yes` | check · y | `110.0` | `377.73` | `shots/rsvp-preview-yes-pair.png` | drift | T-1042 |
| `rsvp-preview-yes` | check · w | `52` | `48` | `shots/rsvp-preview-yes-pair.png` | drift | T-1042 |
| `rsvp-preview-yes` | check · h | `52` | `48` | `shots/rsvp-preview-yes-pair.png` | drift | T-1042 |
| `rsvp-preview-yes` | check · border radius | `50%` | `3.35544e+07px` | `shots/rsvp-preview-yes-pair.png` | drift | T-1042 |
| `rsvp-preview-yes` | glyph · x | `140.0` | `208.0` | `shots/rsvp-preview-yes-pair.png` | drift | T-1042 |
| `rsvp-preview-yes` | glyph · y | `123.0` | `389.73` | `shots/rsvp-preview-yes-pair.png` | drift | T-1042 |
| `rsvp-preview-yes` | glyph · w | `26` | `24` | `shots/rsvp-preview-yes-pair.png` | drift | T-1042 |
| `rsvp-preview-yes` | glyph · h | `26` | `24` | `shots/rsvp-preview-yes-pair.png` | drift | T-1042 |
| `rsvp-preview-yes` | glyph · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/rsvp-preview-yes-pair.png` | drift | T-1042 |
| `rsvp-preview-yes` | glyph · font size | `26px` | `14px` | `shots/rsvp-preview-yes-pair.png` | drift | T-1042 |
| `rsvp-preview-yes` | glyph · line height | `26px` | `20.3px` | `shots/rsvp-preview-yes-pair.png` | drift | T-1042 |
| `rsvp-preview-yes` | Preview banner | absent | amber guidance strip | `shots/rsvp-preview-yes-pair.png` | drift | T-1042 |
| `rsvp-preview-yes` | Confirmation | tick above title | tick below schedule | `shots/rsvp-preview-yes-pair.png` | drift | T-1042 |
| `rsvp-preview-yes` | Restart | absent | show invitation again | `shots/rsvp-preview-yes-pair.png` | drift | T-1042 |
| `rsvp-preview-yes` | Headcount | adults and children | no counts in token contract | `shots/rsvp-preview-yes-pair.png` | not built yet | deferred |
| `dark-rsvp-preview-yes` | screen · w | `306` | `440` | `shots/dark-rsvp-preview-yes-pair.png` | drift | T-1042 |
| `dark-rsvp-preview-yes` | screen · h | `656` | `546.59` | `shots/dark-rsvp-preview-yes-pair.png` | drift | T-1042 |
| `dark-rsvp-preview-yes` | screen · padding | `58px 18px 18px` | `0px` | `shots/dark-rsvp-preview-yes-pair.png` | drift | T-1042 |
| `dark-rsvp-preview-yes` | screen · background color | `rgb(15, 17, 21)` | `rgb(22, 26, 31)` | `shots/dark-rsvp-preview-yes-pair.png` | drift | T-1042 |
| `dark-rsvp-preview-yes` | screen · border radius | `38px` | `0px` | `shots/dark-rsvp-preview-yes-pair.png` | drift | T-1042 |
| `dark-rsvp-preview-yes` | screen · box shadow | `none` | `rgba(255, 255, 255, 0.04) 0px 1px 0px 0px inset, rgba(0, 0, 0, 0.35) 0px 1px 2px 0px, rgba(0, 0, 0, 0.6) 0px 8px 20px -12px` | `shots/dark-rsvp-preview-yes-pair.png` | drift | T-1042 |
| `dark-rsvp-preview-yes` | title · x | `18.0` | `24.0` | `shots/dark-rsvp-preview-yes-pair.png` | drift | T-1042 |
| `dark-rsvp-preview-yes` | title · y | `172.0` | `186.25` | `shots/dark-rsvp-preview-yes-pair.png` | drift | T-1042 |
| `dark-rsvp-preview-yes` | title · w | `270` | `392` | `shots/dark-rsvp-preview-yes-pair.png` | drift | T-1042 |
| `dark-rsvp-preview-yes` | title · h | `34.8` | `29.89` | `shots/dark-rsvp-preview-yes-pair.png` | drift | T-1042 |
| `dark-rsvp-preview-yes` | title · font size | `24px` | `26px` | `shots/dark-rsvp-preview-yes-pair.png` | drift | T-1042 |
| `dark-rsvp-preview-yes` | title · line height | `34.8px` | `29.9px` | `shots/dark-rsvp-preview-yes-pair.png` | drift | T-1042 |
| `dark-rsvp-preview-yes` | title · letter spacing | `-0.48px` | `-0.52px` | `shots/dark-rsvp-preview-yes-pair.png` | drift | T-1042 |
| `dark-rsvp-preview-yes` | title · color | `rgb(236, 238, 242)` | `rgb(246, 240, 233)` | `shots/dark-rsvp-preview-yes-pair.png` | drift | T-1042 |
| `dark-rsvp-preview-yes` | check · x | `127.0` | `196.0` | `shots/dark-rsvp-preview-yes-pair.png` | drift | T-1042 |
| `dark-rsvp-preview-yes` | check · y | `110.0` | `377.73` | `shots/dark-rsvp-preview-yes-pair.png` | drift | T-1042 |
| `dark-rsvp-preview-yes` | check · w | `52` | `48` | `shots/dark-rsvp-preview-yes-pair.png` | drift | T-1042 |
| `dark-rsvp-preview-yes` | check · h | `52` | `48` | `shots/dark-rsvp-preview-yes-pair.png` | drift | T-1042 |
| `dark-rsvp-preview-yes` | check · border radius | `50%` | `3.35544e+07px` | `shots/dark-rsvp-preview-yes-pair.png` | drift | T-1042 |
| `dark-rsvp-preview-yes` | glyph · x | `140.0` | `208.0` | `shots/dark-rsvp-preview-yes-pair.png` | drift | T-1042 |
| `dark-rsvp-preview-yes` | glyph · y | `123.0` | `389.73` | `shots/dark-rsvp-preview-yes-pair.png` | drift | T-1042 |
| `dark-rsvp-preview-yes` | glyph · w | `26` | `24` | `shots/dark-rsvp-preview-yes-pair.png` | drift | T-1042 |
| `dark-rsvp-preview-yes` | glyph · h | `26` | `24` | `shots/dark-rsvp-preview-yes-pair.png` | drift | T-1042 |
| `dark-rsvp-preview-yes` | glyph · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/dark-rsvp-preview-yes-pair.png` | drift | T-1042 |
| `dark-rsvp-preview-yes` | glyph · font size | `26px` | `14px` | `shots/dark-rsvp-preview-yes-pair.png` | drift | T-1042 |
| `dark-rsvp-preview-yes` | glyph · line height | `26px` | `20.3px` | `shots/dark-rsvp-preview-yes-pair.png` | drift | T-1042 |
| `dark-rsvp-preview-yes` | Preview banner | absent | amber guidance strip | `shots/dark-rsvp-preview-yes-pair.png` | drift | T-1042 |
| `dark-rsvp-preview-yes` | Confirmation | tick above title | tick below schedule | `shots/dark-rsvp-preview-yes-pair.png` | drift | T-1042 |
| `dark-rsvp-preview-yes` | Restart | absent | show invitation again | `shots/dark-rsvp-preview-yes-pair.png` | drift | T-1042 |
| `dark-rsvp-preview-yes` | Headcount | adults and children | no counts in token contract | `shots/dark-rsvp-preview-yes-pair.png` | not built yet | deferred |
| `focus-email` | card · h | `336.53` | `414.25` | `shots/focus-email-pair.png` | drift | T-1037 |
| `focus-email` | card · padding | `22px` | `24px` | `shots/focus-email-pair.png` | drift | T-1037 |
| `focus-email` | card · border top | `1px solid rgb(255, 255, 255)` | `none` | `shots/focus-email-pair.png` | drift | T-1037 |
| `focus-email` | card · border bottom | `1px solid rgb(255, 255, 255)` | `none` | `shots/focus-email-pair.png` | drift | T-1037 |
| `focus-email` | label · x | `23` | `24` | `shots/focus-email-pair.png` | drift | T-1037 |
| `focus-email` | label · y | `107.84` | `108.56` | `shots/focus-email-pair.png` | drift | T-1037 |
| `focus-email` | label · w | `371.66` | `369.66` | `shots/focus-email-pair.png` | drift | T-1037 |
| `focus-email` | label · h | `18.84` | `18.56` | `shots/focus-email-pair.png` | drift | T-1037 |
| `focus-email` | label · line height | `18.85px` | `18.5714px` | `shots/focus-email-pair.png` | drift | T-1037 |
| `focus-email` | field · x | `23` | `24` | `shots/focus-email-pair.png` | drift | T-1037 |
| `focus-email` | field · y | `132.69` | `133.12` | `shots/focus-email-pair.png` | drift | T-1037 |
| `focus-email` | field · w | `371.66` | `369.66` | `shots/focus-email-pair.png` | drift | T-1037 |
| `focus-email` | field · box shadow | `rgb(24, 29, 25) 0px 0px 0px 1px, rgba(106, 174, 255, 0.2) 0px 0px 0px 4px` | `rgb(24, 29, 25) 0px 0px 0px 1px, color(srgb 0.109804 0.356863 0.709804 / 0.28) 0px 0px 0px 4px` | `shots/focus-email-pair.png` | drift | T-1037 |
| `focus-email` | mail · x | `37` | `38` | `shots/focus-email-pair.png` | drift | T-1037 |
| `focus-email` | mail · y | `145.69` | `146.12` | `shots/focus-email-pair.png` | drift | T-1037 |
| `focus-email` | mail · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/focus-email-pair.png` | drift | T-1037 |
| `focus-email` | mail · font size | `18px` | `14px` | `shots/focus-email-pair.png` | drift | T-1037 |
| `focus-email` | mail · line height | `18px` | `20.3px` | `shots/focus-email-pair.png` | drift | T-1037 |
| `focus-email` | input · x | `65` | `66` | `shots/focus-email-pair.png` | drift | T-1037 |
| `focus-email` | input · y | `143.53` | `133.12` | `shots/focus-email-pair.png` | drift | T-1037 |
| `focus-email` | input · w | `315.66` | `313.66` | `shots/focus-email-pair.png` | drift | T-1037 |
| `focus-email` | input · h | `22.3` | `44` | `shots/focus-email-pair.png` | drift | T-1037 |
| `focus-email` | input · padding | `1px 2px` | `0px` | `shots/focus-email-pair.png` | drift | T-1037 |
| `focus-email` | hint · x | `23` | `24` | `shots/focus-email-pair.png` | drift | T-1037 |
| `focus-email` | hint · y | `182.69` | `183.12` | `shots/focus-email-pair.png` | drift | T-1037 |
| `focus-email` | hint · w | `371.66` | `369.66` | `shots/focus-email-pair.png` | drift | T-1037 |
| `focus-email` | hint · h | `17.39` | `16` | `shots/focus-email-pair.png` | drift | T-1037 |
| `focus-email` | hint · line height | `17.4px` | `16px` | `shots/focus-email-pair.png` | drift | T-1037 |
| `dark-focus-email` | card · h | `336.53` | `414.25` | `shots/dark-focus-email-pair.png` | drift | T-1037 |
| `dark-focus-email` | card · padding | `22px` | `24px` | `shots/dark-focus-email-pair.png` | drift | T-1037 |
| `dark-focus-email` | card · border top | `1px solid rgb(255, 255, 255)` | `none` | `shots/dark-focus-email-pair.png` | drift | T-1037 |
| `dark-focus-email` | card · border bottom | `1px solid rgb(255, 255, 255)` | `none` | `shots/dark-focus-email-pair.png` | drift | T-1037 |
| `dark-focus-email` | label · x | `23` | `24` | `shots/dark-focus-email-pair.png` | drift | T-1037 |
| `dark-focus-email` | label · y | `107.84` | `108.56` | `shots/dark-focus-email-pair.png` | drift | T-1037 |
| `dark-focus-email` | label · w | `371.66` | `369.66` | `shots/dark-focus-email-pair.png` | drift | T-1037 |
| `dark-focus-email` | label · h | `18.84` | `18.56` | `shots/dark-focus-email-pair.png` | drift | T-1037 |
| `dark-focus-email` | label · line height | `18.85px` | `18.5714px` | `shots/dark-focus-email-pair.png` | drift | T-1037 |
| `dark-focus-email` | field · x | `23` | `24` | `shots/dark-focus-email-pair.png` | drift | T-1037 |
| `dark-focus-email` | field · y | `132.69` | `133.12` | `shots/dark-focus-email-pair.png` | drift | T-1037 |
| `dark-focus-email` | field · w | `371.66` | `369.66` | `shots/dark-focus-email-pair.png` | drift | T-1037 |
| `dark-focus-email` | field · box shadow | `rgb(238, 240, 244) 0px 0px 0px 1px, rgba(106, 174, 255, 0.2) 0px 0px 0px 4px` | `rgb(238, 240, 244) 0px 0px 0px 1px, color(srgb 0.662745 0.811765 1 / 0.28) 0px 0px 0px 4px` | `shots/dark-focus-email-pair.png` | drift | T-1037 |
| `dark-focus-email` | mail · x | `37` | `38` | `shots/dark-focus-email-pair.png` | drift | T-1037 |
| `dark-focus-email` | mail · y | `145.69` | `146.12` | `shots/dark-focus-email-pair.png` | drift | T-1037 |
| `dark-focus-email` | mail · font family | `hugeicons-stroke-rounded` | `DM Sans` | `shots/dark-focus-email-pair.png` | drift | T-1037 |
| `dark-focus-email` | mail · font size | `18px` | `14px` | `shots/dark-focus-email-pair.png` | drift | T-1037 |
| `dark-focus-email` | mail · line height | `18px` | `20.3px` | `shots/dark-focus-email-pair.png` | drift | T-1037 |
| `dark-focus-email` | input · x | `65` | `66` | `shots/dark-focus-email-pair.png` | drift | T-1037 |
| `dark-focus-email` | input · y | `143.53` | `133.12` | `shots/dark-focus-email-pair.png` | drift | T-1037 |
| `dark-focus-email` | input · w | `315.66` | `313.66` | `shots/dark-focus-email-pair.png` | drift | T-1037 |
| `dark-focus-email` | input · h | `22.3` | `44` | `shots/dark-focus-email-pair.png` | drift | T-1037 |
| `dark-focus-email` | input · padding | `1px 2px` | `0px` | `shots/dark-focus-email-pair.png` | drift | T-1037 |
| `dark-focus-email` | hint · x | `23` | `24` | `shots/dark-focus-email-pair.png` | drift | T-1037 |
| `dark-focus-email` | hint · y | `182.69` | `183.12` | `shots/dark-focus-email-pair.png` | drift | T-1037 |
| `dark-focus-email` | hint · w | `371.66` | `369.66` | `shots/dark-focus-email-pair.png` | drift | T-1037 |
| `dark-focus-email` | hint · h | `17.39` | `16` | `shots/dark-focus-email-pair.png` | drift | T-1037 |
| `dark-focus-email` | hint · line height | `17.4px` | `16px` | `shots/dark-focus-email-pair.png` | drift | T-1037 |
| `renew` | dialog · x | `402.5` | `492.5` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | dialog · y | `233.59` | `150.56` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | dialog · w | `620` | `440` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | dialog · h | `432.81` | `598.88` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | dialog · background color | `rgb(250, 251, 252)` | `rgb(255, 255, 255)` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | dialog · box shadow | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px, rgba(255, 255, 255, 0.85) 0px 0px 0px 1px inset` | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | title · x | `432.5` | `520.5` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | title · y | `259.59` | `176.56` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | title · w | `514` | `334` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | title · h | `34.8` | `26.39` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | title · font family | `DM Serif Display` | `DM Serif Text` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | title · font size | `24px` | `22px` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | title · line height | `34.8px` | `26.4px` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | title · letter spacing | `-0.48px` | `-0.44px` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | help · x | `432.5` | `520.5` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | help · y | `302.39` | `206.95` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | help · w | `514` | `334` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | help · h | `40.59` | `60.89` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | help · color | `rgb(77, 83, 97)` | `rgb(102, 108, 120)` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | close · x | `958.5` | `870.5` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | close · y | `259.59` | `176.56` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | close · padding | `1px 6px` | `0px` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | prayer · x | `432.5` | `520.5` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | prayer · y | `358.98` | `374` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | prayer · w | `560` | `384` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | prayer · h | `70.14` | `91.16` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | prayer · gap | `14px` | `16px` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | prayer · border top | `none` | `1px solid rgba(22, 30, 46, 0.075)` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | prayer · color | `rgb(24, 29, 25)` | `rgb(77, 83, 97)` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | status · x | `432.5` | `520.5` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | status · y | `396.28` | `432.59` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | status · w | `335.67` | `168` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | status · h | `18.84` | `18.56` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | status · line height | `18.85px` | `18.5714px` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | yes · x | `786.17` | `704.5` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | yes · y | `377.05` | `402.08` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | yes · w | `46.39` | `96` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | yes · h | `34` | `36` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | yes · padding | `0px 12px` | `0px` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | yes · gap | `6px` | `8px` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | yes · background color | `rgba(0, 0, 0, 0)` | `rgb(237, 240, 244)` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | yes · font size | `14px` | `13px` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | yes · line height | `20.3px` | `18.5714px` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | yes · color | `rgb(24, 29, 25)` | `rgb(52, 56, 67)` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | not yet · x | `834.56` | `808.5` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | not yet · y | `377.05` | `402.08` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | not yet · w | `72.12` | `96` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | not yet · h | `34` | `36` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | not yet · padding | `0px 12px` | `0px` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | not yet · gap | `6px` | `8px` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | not yet · background color | `rgba(0, 0, 0, 0)` | `rgb(237, 240, 244)` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | not yet · font size | `14px` | `13px` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | not yet · line height | `20.3px` | `18.5714px` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | not yet · color | `rgb(77, 83, 97)` | `rgb(52, 56, 67)` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | rhythm · x | `432.5` | `520.5` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | rhythm · y | `429.12` | `465.16` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | rhythm · w | `560` | `384` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | rhythm · h | `71.14` | `91.16` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | rhythm · gap | `14px` | `16px` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | rhythm · color | `rgb(24, 29, 25)` | `rgb(77, 83, 97)` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | core · x | `432.5` | `520.5` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | core · y | `500.27` | `283.84` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | core · w | `560` | `384` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | core · h | `71.14` | `90.16` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | core · gap | `14px` | `16px` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | core · border top | `1px solid rgba(22, 30, 46, 0.075)` | `none` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | core · color | `rgb(24, 29, 25)` | `rgb(77, 83, 97)` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | footer · x | `402.5` | `492.5` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | footer · y | `593.41` | `601.44` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | footer · w | `620` | `440` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | footer · h | `73` | `148` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | footer · padding | `14px 20px 14px 32px` | `24px 28px 26px` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | footer · background color | `rgb(250, 251, 252)` | `rgba(0, 0, 0, 0)` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | footer · border top | `1px solid rgba(22, 30, 46, 0.075)` | `none` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | date · x | `434.5` | `520.5` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | date · y | `620.98` | `638.16` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | date · w | `347.81` | `199.98` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | date · h | `18.84` | `18.56` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | date · line height | `18.85px` | `18.5714px` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | cancel · x | `792.31` | `819.5` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | cancel · y | `608.41` | `625.44` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | cancel · w | `69` | `85` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | cancel · padding | `0px 10px` | `0px 18px` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | cancel · background color | `rgba(0, 0, 0, 0)` | `rgb(237, 240, 244)` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | save · x | `871.31` | `773.31` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | save · y | `608.41` | `679.44` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | save · opacity | `1` | `0.45` | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | Third response | Not sure | `signalValue` only permits yes and not_yet in contracts/intelligence/signals.ts | `shots/renew-pair.png` | not built yet | deferred |
| `renew` | Row order | corporate prayer first | core group first | `shots/renew-pair.png` | drift | T-1042 |
| `renew` | Helper | current dates in each row | not answered seed and extra selection prompt | `shots/renew-pair.png` | drift | T-1042 |
| `dark-renew` | dialog · x | `402.5` | `492.5` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | dialog · y | `233.59` | `150.56` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | dialog · w | `620` | `440` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | dialog · h | `432.81` | `598.88` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | dialog · background color | `rgb(22, 26, 31)` | `rgb(28, 32, 38)` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | dialog · box shadow | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px, rgba(255, 255, 255, 0.05) 0px 0px 0px 1px inset` | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | title · x | `432.5` | `520.5` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | title · y | `259.59` | `176.56` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | title · w | `514` | `334` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | title · h | `34.8` | `26.39` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | title · font family | `DM Serif Display` | `DM Serif Text` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | title · font size | `24px` | `22px` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | title · line height | `34.8px` | `26.4px` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | title · letter spacing | `-0.48px` | `-0.44px` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | help · x | `432.5` | `520.5` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | help · y | `302.39` | `206.95` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | help · w | `514` | `334` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | help · h | `40.59` | `60.89` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | help · color | `rgb(177, 183, 194)` | `rgb(138, 145, 158)` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | close · x | `958.5` | `870.5` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | close · y | `259.59` | `176.56` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | close · padding | `1px 6px` | `0px` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | prayer · x | `432.5` | `520.5` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | prayer · y | `358.98` | `374` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | prayer · w | `560` | `384` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | prayer · h | `70.14` | `91.16` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | prayer · gap | `14px` | `16px` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | prayer · border top | `none` | `1px solid rgba(255, 255, 255, 0.07)` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | prayer · color | `rgb(236, 238, 242)` | `rgb(177, 183, 194)` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | status · x | `432.5` | `520.5` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | status · y | `396.28` | `432.59` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | status · w | `335.67` | `168` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | status · h | `18.84` | `18.56` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | status · line height | `18.85px` | `18.5714px` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | yes · x | `786.17` | `704.5` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | yes · y | `377.05` | `402.08` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | yes · w | `46.39` | `96` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | yes · h | `34` | `36` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | yes · padding | `0px 12px` | `0px` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | yes · gap | `6px` | `8px` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | yes · background color | `rgba(0, 0, 0, 0)` | `rgb(33, 38, 45)` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | yes · font size | `14px` | `13px` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | yes · line height | `20.3px` | `18.5714px` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | yes · color | `rgb(238, 240, 244)` | `rgb(205, 210, 218)` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | not yet · x | `834.56` | `808.5` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | not yet · y | `377.05` | `402.08` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | not yet · w | `72.12` | `96` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | not yet · h | `34` | `36` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | not yet · padding | `0px 12px` | `0px` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | not yet · gap | `6px` | `8px` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | not yet · background color | `rgba(0, 0, 0, 0)` | `rgb(33, 38, 45)` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | not yet · font size | `14px` | `13px` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | not yet · line height | `20.3px` | `18.5714px` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | not yet · color | `rgb(177, 183, 194)` | `rgb(205, 210, 218)` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | rhythm · x | `432.5` | `520.5` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | rhythm · y | `429.12` | `465.16` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | rhythm · w | `560` | `384` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | rhythm · h | `71.14` | `91.16` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | rhythm · gap | `14px` | `16px` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | rhythm · color | `rgb(236, 238, 242)` | `rgb(177, 183, 194)` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | core · x | `432.5` | `520.5` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | core · y | `500.27` | `283.84` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | core · w | `560` | `384` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | core · h | `71.14` | `90.16` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | core · gap | `14px` | `16px` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | core · border top | `1px solid rgba(255, 255, 255, 0.07)` | `none` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | core · color | `rgb(236, 238, 242)` | `rgb(177, 183, 194)` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | footer · x | `402.5` | `492.5` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | footer · y | `593.41` | `601.44` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | footer · w | `620` | `440` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | footer · h | `73` | `148` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | footer · padding | `14px 20px 14px 32px` | `24px 28px 26px` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | footer · background color | `rgb(22, 26, 31)` | `rgba(0, 0, 0, 0)` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | footer · border top | `1px solid rgba(255, 255, 255, 0.07)` | `none` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | footer · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | date · x | `434.5` | `520.5` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | date · y | `620.98` | `638.16` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | date · w | `347.81` | `199.98` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | date · h | `18.84` | `18.56` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | date · line height | `18.85px` | `18.5714px` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | cancel · x | `792.31` | `819.5` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | cancel · y | `608.41` | `625.44` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | cancel · w | `69` | `85` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | cancel · padding | `0px 10px` | `0px 18px` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | cancel · background color | `rgba(0, 0, 0, 0)` | `rgb(33, 38, 45)` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | save · x | `871.31` | `773.31` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | save · y | `608.41` | `679.44` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | save · opacity | `1` | `0.45` | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | Third response | Not sure | `signalValue` only permits yes and not_yet in contracts/intelligence/signals.ts | `shots/dark-renew-pair.png` | not built yet | deferred |
| `dark-renew` | Row order | corporate prayer first | core group first | `shots/dark-renew-pair.png` | drift | T-1042 |
| `dark-renew` | Helper | current dates in each row | not answered seed and extra selection prompt | `shots/dark-renew-pair.png` | drift | T-1042 |
| `attest` | dialog · x | `402.5` | `432.5` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | dialog · y | `152.61` | `179.69` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | dialog · w | `620` | `560` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | dialog · h | `594.78` | `540.62` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | dialog · background color | `rgb(250, 251, 252)` | `rgb(255, 255, 255)` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | dialog · box shadow | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px, rgba(255, 255, 255, 0.85) 0px 0px 0px 1px inset` | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | title · x | `432.5` | `460.5` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | title · y | `201.45` | `205.69` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | title · w | `514` | `454` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | title · h | `34.8` | `26.39` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | title · font family | `DM Serif Display` | `DM Serif Text` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | title · font size | `24px` | `22px` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | title · line height | `34.8px` | `26.4px` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | title · letter spacing | `-0.48px` | `-0.44px` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | close · x | `958.5` | `930.5` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | close · y | `178.61` | `205.69` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | close · padding | `1px 6px` | `0px` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | answer · x | `432.5` | `460.5` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | answer · y | `286.55` | `272.38` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | answer · w | `560` | `504` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | answer · h | `17.39` | `18.56` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | answer · font size | `12px` | `13px` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | answer · line height | `17.4px` | `18.5714px` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | answer · letter spacing | `0.72px` | `0px` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | answer · color | `rgb(102, 108, 120)` | `rgb(24, 29, 25)` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | choices · x | `432.5` | `460.5` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | choices · y | `309.94` | `298.94` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | choices · w | `560` | `504` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | choices · h | `44.3` | `44` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | choices · color | `rgb(24, 29, 25)` | `rgb(77, 83, 97)` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | yes · x | `432.5` | `460.5` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | yes · y | `309.94` | `298.94` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | yes · w | `181.33` | `248` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | yes · h | `44.3` | `44` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | yes · padding | `12px` | `0px` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | yes · background color | `rgb(255, 255, 255)` | `rgb(237, 240, 244)` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | yes · box shadow | `rgb(24, 29, 25) 0px 0px 0px 1.5px inset, rgba(24, 29, 25, 0.06) 0px 1px 2px 0px, rgba(24, 29, 25, 0.1) 0px 4px 12px -4px` | `none` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | yes · color | `rgb(24, 29, 25)` | `rgb(52, 56, 67)` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | not yet · x | `621.83` | `716.5` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | not yet · y | `309.94` | `298.94` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | not yet · w | `181.33` | `248` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | not yet · h | `44.3` | `44` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | not yet · padding | `12px` | `0px` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | date label · x | `432.5` | `460.5` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | date label · y | `370.23` | `358.94` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | date label · w | `274` | `246` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | date label · h | `18.84` | `18.56` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | date label · line height | `18.85px` | `18.5714px` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | date · x | `432.5` | `460.5` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | date · y | `395.08` | `383.5` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | date · w | `274` | `246` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | detail · y | `395.08` | `383.5` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | detail · w | `274` | `246` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | reference · x | `432.5` | `460.5` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | reference · y | `475.92` | `468.06` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | reference · w | `560` | `504` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | hint · x | `432.5` | `460.5` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | hint · y | `531.92` | `528.06` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | hint · w | `560` | `504` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | hint · h | `18.84` | `37.12` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | hint · line height | `18.85px` | `18.5714px` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | history · x | `432.5` | `460.5` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | history · y | `572.77` | `581.19` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | history · w | `560` | `504` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | history · h | `17.39` | `18.56` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | history · font family | `DM Sans` | `DM Serif Text` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | history · font size | `12px` | `13px` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | history · line height | `17.4px` | `18.5714px` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | history · letter spacing | `0.72px` | `-0.26px` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | history · color | `rgb(102, 108, 120)` | `rgb(24, 29, 25)` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | footer · x | `402.5` | `432.5` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | footer · y | `674.39` | `626.31` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | footer · w | `620` | `560` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | footer · h | `73` | `94` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | footer · padding | `14px 20px 14px 32px` | `24px 28px 26px` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | footer · background color | `rgb(250, 251, 252)` | `rgba(0, 0, 0, 0)` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | footer · border top | `1px solid rgba(22, 30, 46, 0.075)` | `none` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | cancel · x | `799.98` | `745.98` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | cancel · y | `689.39` | `650.31` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | cancel · w | `69` | `85` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | cancel · padding | `0px 10px` | `0px 18px` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | cancel · background color | `rgba(0, 0, 0, 0)` | `rgb(237, 240, 244)` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | save · x | `878.98` | `840.98` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | save · y | `689.39` | `650.31` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | save · opacity | `1` | `0.45` | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | Third response | Not sure | `signalValue` only permits yes and not_yet in contracts/intelligence/signals.ts | `shots/attest-pair.png` | not built yet | deferred |
| `attest` | Response icons | each choice has a glyph | plain text radios | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | Date icon | calendar | native date input | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | Reference icon | leading icon | plain text | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | Recorded date | shown in footer | absent in initial answer | `shots/attest-pair.png` | drift | T-1042 |
| `attest` | Heading detail | explanation | category and question | `shots/attest-pair.png` | drift | T-1042 |
| `dark-attest` | dialog · x | `402.5` | `432.5` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | dialog · y | `152.61` | `179.69` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | dialog · w | `620` | `560` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | dialog · h | `594.78` | `540.62` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | dialog · background color | `rgb(22, 26, 31)` | `rgb(28, 32, 38)` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | dialog · box shadow | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px, rgba(255, 255, 255, 0.05) 0px 0px 0px 1px inset` | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | title · x | `432.5` | `460.5` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | title · y | `201.45` | `205.69` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | title · w | `514` | `454` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | title · h | `34.8` | `26.39` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | title · font family | `DM Serif Display` | `DM Serif Text` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | title · font size | `24px` | `22px` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | title · line height | `34.8px` | `26.4px` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | title · letter spacing | `-0.48px` | `-0.44px` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | close · x | `958.5` | `930.5` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | close · y | `178.61` | `205.69` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | close · padding | `1px 6px` | `0px` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | answer · x | `432.5` | `460.5` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | answer · y | `286.55` | `272.38` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | answer · w | `560` | `504` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | answer · h | `17.39` | `18.56` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | answer · font size | `12px` | `13px` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | answer · line height | `17.4px` | `18.5714px` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | answer · letter spacing | `0.72px` | `0px` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | answer · color | `rgb(138, 145, 158)` | `rgb(238, 240, 244)` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | choices · x | `432.5` | `460.5` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | choices · y | `309.94` | `298.94` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | choices · w | `560` | `504` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | choices · h | `44.3` | `44` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | choices · color | `rgb(236, 238, 242)` | `rgb(177, 183, 194)` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | yes · x | `432.5` | `460.5` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | yes · y | `309.94` | `298.94` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | yes · w | `181.33` | `248` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | yes · h | `44.3` | `44` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | yes · padding | `12px` | `0px` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | yes · background color | `rgb(28, 32, 38)` | `rgb(33, 38, 45)` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | yes · box shadow | `rgb(238, 240, 244) 0px 0px 0px 1.5px inset, rgba(0, 0, 0, 0.4) 0px 1px 2px 0px, rgba(0, 0, 0, 0.45) 0px 4px 12px -4px` | `none` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | yes · color | `rgb(238, 240, 244)` | `rgb(205, 210, 218)` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | not yet · x | `621.83` | `716.5` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | not yet · y | `309.94` | `298.94` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | not yet · w | `181.33` | `248` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | not yet · h | `44.3` | `44` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | not yet · padding | `12px` | `0px` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | date label · x | `432.5` | `460.5` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | date label · y | `370.23` | `358.94` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | date label · w | `274` | `246` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | date label · h | `18.84` | `18.56` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | date label · line height | `18.85px` | `18.5714px` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | date · x | `432.5` | `460.5` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | date · y | `395.08` | `383.5` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | date · w | `274` | `246` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | detail · y | `395.08` | `383.5` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | detail · w | `274` | `246` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | reference · x | `432.5` | `460.5` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | reference · y | `475.92` | `468.06` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | reference · w | `560` | `504` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | hint · x | `432.5` | `460.5` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | hint · y | `531.92` | `528.06` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | hint · w | `560` | `504` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | hint · h | `18.84` | `37.12` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | hint · line height | `18.85px` | `18.5714px` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | history · x | `432.5` | `460.5` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | history · y | `572.77` | `581.19` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | history · w | `560` | `504` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | history · h | `17.39` | `18.56` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | history · font family | `DM Sans` | `DM Serif Text` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | history · font size | `12px` | `13px` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | history · line height | `17.4px` | `18.5714px` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | history · letter spacing | `0.72px` | `-0.26px` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | history · color | `rgb(138, 145, 158)` | `rgb(238, 240, 244)` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | footer · x | `402.5` | `432.5` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | footer · y | `674.39` | `626.31` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | footer · w | `620` | `560` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | footer · h | `73` | `94` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | footer · padding | `14px 20px 14px 32px` | `24px 28px 26px` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | footer · background color | `rgb(22, 26, 31)` | `rgba(0, 0, 0, 0)` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | footer · border top | `1px solid rgba(255, 255, 255, 0.07)` | `none` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | footer · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | cancel · x | `799.98` | `745.98` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | cancel · y | `689.39` | `650.31` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | cancel · w | `69` | `85` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | cancel · padding | `0px 10px` | `0px 18px` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | cancel · background color | `rgba(0, 0, 0, 0)` | `rgb(33, 38, 45)` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | save · x | `878.98` | `840.98` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | save · y | `689.39` | `650.31` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | save · opacity | `1` | `0.45` | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | Third response | Not sure | `signalValue` only permits yes and not_yet in contracts/intelligence/signals.ts | `shots/dark-attest-pair.png` | not built yet | deferred |
| `dark-attest` | Response icons | each choice has a glyph | plain text radios | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | Date icon | calendar | native date input | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | Reference icon | leading icon | plain text | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | Recorded date | shown in footer | absent in initial answer | `shots/dark-attest-pair.png` | drift | T-1042 |
| `dark-attest` | Heading detail | explanation | category and question | `shots/dark-attest-pair.png` | drift | T-1042 |
| `attest-yes` | dialog · x | `402.5` | `432.5` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | dialog · y | `152.61` | `179.69` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | dialog · w | `620` | `560` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | dialog · h | `594.78` | `540.62` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | dialog · background color | `rgb(250, 251, 252)` | `rgb(255, 255, 255)` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | dialog · box shadow | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px, rgba(255, 255, 255, 0.85) 0px 0px 0px 1px inset` | `rgba(24, 29, 25, 0.06) 0px 2px 6px 0px, rgba(24, 29, 25, 0.28) 0px 24px 48px -16px` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | title · x | `432.5` | `460.5` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | title · y | `201.45` | `205.69` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | title · w | `514` | `454` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | title · h | `34.8` | `26.39` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | title · font family | `DM Serif Display` | `DM Serif Text` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | title · font size | `24px` | `22px` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | title · line height | `34.8px` | `26.4px` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | title · letter spacing | `-0.48px` | `-0.44px` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | close · x | `958.5` | `930.5` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | close · y | `178.61` | `205.69` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | close · padding | `1px 6px` | `0px` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | answer · x | `432.5` | `460.5` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | answer · y | `286.55` | `272.38` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | answer · w | `560` | `504` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | answer · h | `17.39` | `18.56` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | answer · font size | `12px` | `13px` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | answer · line height | `17.4px` | `18.5714px` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | answer · letter spacing | `0.72px` | `0px` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | answer · color | `rgb(102, 108, 120)` | `rgb(24, 29, 25)` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | choices · x | `432.5` | `460.5` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | choices · y | `309.94` | `298.94` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | choices · w | `560` | `504` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | choices · h | `44.3` | `44` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | choices · color | `rgb(24, 29, 25)` | `rgb(77, 83, 97)` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | yes · x | `432.5` | `460.5` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | yes · y | `309.94` | `298.94` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | yes · w | `181.33` | `248` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | yes · h | `44.3` | `44` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | yes · padding | `12px` | `0px` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | not yet · x | `621.83` | `716.5` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | not yet · y | `309.94` | `298.94` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | not yet · w | `181.33` | `248` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | not yet · h | `44.3` | `44` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | not yet · padding | `12px` | `0px` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | date label · x | `432.5` | `460.5` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | date label · y | `370.23` | `358.94` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | date label · w | `274` | `246` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | date label · h | `18.84` | `18.56` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | date label · line height | `18.85px` | `18.5714px` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | date · x | `432.5` | `460.5` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | date · y | `395.08` | `383.5` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | date · w | `274` | `246` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | detail · y | `395.08` | `383.5` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | detail · w | `274` | `246` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | reference · x | `432.5` | `460.5` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | reference · y | `475.92` | `468.06` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | reference · w | `560` | `504` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | hint · x | `432.5` | `460.5` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | hint · y | `531.92` | `528.06` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | hint · w | `560` | `504` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | hint · h | `18.84` | `37.12` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | hint · line height | `18.85px` | `18.5714px` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | history · x | `432.5` | `460.5` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | history · y | `572.77` | `581.19` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | history · w | `560` | `504` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | history · h | `17.39` | `18.56` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | history · font family | `DM Sans` | `DM Serif Text` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | history · font size | `12px` | `13px` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | history · line height | `17.4px` | `18.5714px` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | history · letter spacing | `0.72px` | `-0.26px` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | history · color | `rgb(102, 108, 120)` | `rgb(24, 29, 25)` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | footer · x | `402.5` | `432.5` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | footer · y | `674.39` | `626.31` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | footer · w | `620` | `560` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | footer · h | `73` | `94` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | footer · padding | `14px 20px 14px 32px` | `24px 28px 26px` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | footer · background color | `rgb(250, 251, 252)` | `rgba(0, 0, 0, 0)` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | footer · border top | `1px solid rgba(22, 30, 46, 0.075)` | `none` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | cancel · x | `799.98` | `745.98` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | cancel · y | `689.39` | `650.31` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | cancel · w | `69` | `85` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | cancel · padding | `0px 10px` | `0px 18px` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | cancel · background color | `rgba(0, 0, 0, 0)` | `rgb(237, 240, 244)` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | save · x | `878.98` | `840.98` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | save · y | `689.39` | `650.31` | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | Third response | Not sure | `signalValue` only permits yes and not_yet in contracts/intelligence/signals.ts | `shots/attest-yes-pair.png` | not built yet | deferred |
| `attest-yes` | Response icons | each choice has a glyph | plain text radios | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | Date icon | calendar | native date input | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | Reference icon | leading icon | plain text | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | Recorded date | shown in footer | absent in initial answer | `shots/attest-yes-pair.png` | drift | T-1042 |
| `attest-yes` | Heading detail | explanation | category and question | `shots/attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | dialog · x | `402.5` | `432.5` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | dialog · y | `152.61` | `179.69` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | dialog · w | `620` | `560` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | dialog · h | `594.78` | `540.62` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | dialog · background color | `rgb(22, 26, 31)` | `rgb(28, 32, 38)` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | dialog · box shadow | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px, rgba(255, 255, 255, 0.05) 0px 0px 0px 1px inset` | `rgba(0, 0, 0, 0.4) 0px 2px 6px 0px, rgba(0, 0, 0, 0.75) 0px 24px 48px -16px` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | title · x | `432.5` | `460.5` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | title · y | `201.45` | `205.69` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | title · w | `514` | `454` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | title · h | `34.8` | `26.39` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | title · font family | `DM Serif Display` | `DM Serif Text` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | title · font size | `24px` | `22px` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | title · line height | `34.8px` | `26.4px` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | title · letter spacing | `-0.48px` | `-0.44px` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | title · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | close · x | `958.5` | `930.5` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | close · y | `178.61` | `205.69` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | close · padding | `1px 6px` | `0px` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | answer · x | `432.5` | `460.5` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | answer · y | `286.55` | `272.38` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | answer · w | `560` | `504` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | answer · h | `17.39` | `18.56` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | answer · font size | `12px` | `13px` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | answer · line height | `17.4px` | `18.5714px` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | answer · letter spacing | `0.72px` | `0px` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | answer · color | `rgb(138, 145, 158)` | `rgb(238, 240, 244)` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | choices · x | `432.5` | `460.5` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | choices · y | `309.94` | `298.94` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | choices · w | `560` | `504` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | choices · h | `44.3` | `44` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | choices · color | `rgb(236, 238, 242)` | `rgb(177, 183, 194)` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | yes · x | `432.5` | `460.5` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | yes · y | `309.94` | `298.94` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | yes · w | `181.33` | `248` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | yes · h | `44.3` | `44` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | yes · padding | `12px` | `0px` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | not yet · x | `621.83` | `716.5` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | not yet · y | `309.94` | `298.94` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | not yet · w | `181.33` | `248` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | not yet · h | `44.3` | `44` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | not yet · padding | `12px` | `0px` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | date label · x | `432.5` | `460.5` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | date label · y | `370.23` | `358.94` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | date label · w | `274` | `246` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | date label · h | `18.84` | `18.56` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | date label · line height | `18.85px` | `18.5714px` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | date · x | `432.5` | `460.5` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | date · y | `395.08` | `383.5` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | date · w | `274` | `246` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | detail · y | `395.08` | `383.5` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | detail · w | `274` | `246` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | reference · x | `432.5` | `460.5` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | reference · y | `475.92` | `468.06` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | reference · w | `560` | `504` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | hint · x | `432.5` | `460.5` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | hint · y | `531.92` | `528.06` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | hint · w | `560` | `504` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | hint · h | `18.84` | `37.12` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | hint · line height | `18.85px` | `18.5714px` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | history · x | `432.5` | `460.5` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | history · y | `572.77` | `581.19` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | history · w | `560` | `504` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | history · h | `17.39` | `18.56` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | history · font family | `DM Sans` | `DM Serif Text` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | history · font size | `12px` | `13px` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | history · line height | `17.4px` | `18.5714px` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | history · letter spacing | `0.72px` | `-0.26px` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | history · color | `rgb(138, 145, 158)` | `rgb(238, 240, 244)` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | footer · x | `402.5` | `432.5` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | footer · y | `674.39` | `626.31` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | footer · w | `620` | `560` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | footer · h | `73` | `94` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | footer · padding | `14px 20px 14px 32px` | `24px 28px 26px` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | footer · background color | `rgb(22, 26, 31)` | `rgba(0, 0, 0, 0)` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | footer · border top | `1px solid rgba(255, 255, 255, 0.07)` | `none` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | footer · color | `rgb(236, 238, 242)` | `rgb(238, 240, 244)` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | cancel · x | `799.98` | `745.98` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | cancel · y | `689.39` | `650.31` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | cancel · w | `69` | `85` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | cancel · padding | `0px 10px` | `0px 18px` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | cancel · background color | `rgba(0, 0, 0, 0)` | `rgb(33, 38, 45)` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | save · x | `878.98` | `840.98` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | save · y | `689.39` | `650.31` | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | Third response | Not sure | `signalValue` only permits yes and not_yet in contracts/intelligence/signals.ts | `shots/dark-attest-yes-pair.png` | not built yet | deferred |
| `dark-attest-yes` | Response icons | each choice has a glyph | plain text radios | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | Date icon | calendar | native date input | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | Reference icon | leading icon | plain text | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | Recorded date | shown in footer | absent in initial answer | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `dark-attest-yes` | Heading detail | explanation | category and question | `shots/dark-attest-yes-pair.png` | drift | T-1042 |
| `mail5` | Confirmation message | dedicated post-answer mail | no corresponding template found in jobs/templates, jobs/notifications or communication | `shots/ref-mail5.png` | not built yet | deferred |
