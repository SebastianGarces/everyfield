# Feature map: overview

Generated from [`apps/web/src/features/overview/feature-map.json`](../../apps/web/src/features/overview/feature-map.json) by `node tools/ci/feature-maps.ts --write`. Do not edit by hand.
Personas, sign-in and what the checker cannot catch: [README](README.md).

```mermaid
flowchart LR
  rail(["rail"])
  s0_link1(["link /overview"])
  s1_link0(["link /overview"])
  s2_link0(["link /overview"])
  s3_link0(["link /overview/catch-up"])
  s0["overview.home<br/>/overview"]
  rail -- "Overview" --> s0
  s0_link1 --> s0
  s0 -.- s0_st0(("owner"))
  s0 -.- s0_st1(("member"))
  s0 -.- s0_st2(("no-church"))
  s0 -.- s0_st3(("signed-out"))
  s0 -.- s0_st4(("loading (manual)"))
  s0 -.- s0_st5(("seat-changed (manual)"))
  s0 --- s0_b0["numbers-and-activity<br/>tests + cases + browser presence"]
  s0 --- s0_b1["add-person<br/>tests + cases + browser behavior"]
  s0 --- s0_b2["home-routing<br/>tests + cases"]
  s0 --- s0_b3["up-next<br/>tests + cases + browser presence"]
  s1["overview.member-welcome<br/>no page"]
  s1_link0 --> s1
  s1 -.- s1_st0(("member"))
  s1 --- s1_b0["member-welcome<br/>tests + browser presence"]
  s2["overview.get-started<br/>no page"]
  s2_link0 --> s2
  s2 -.- s2_st0(("invite-not-sent (manual)"))
  s2 --- s2_b0["dismiss-prompt<br/>tests + cases"]
  s2 --- s2_b1["invite-not-sent<br/>tests"]
  s3["overview.catch-up<br/>/overview/catch-up"]
  s3_link0 --> s3
  s3 -.- s3_st0(("list (manual)"))
  s3 -.- s3_st1(("all-handled (manual)"))
  s3 -.- s3_st2(("member"))
  s3 -.- s3_st3(("nothing-due"))
  s3 -.- s3_st4(("loading (manual)"))
  s3 -.- s3_st5(("overview-loading (manual)"))
  s3 --- s3_b0["intro<br/>tests + cases"]
  s3 --- s3_b1["bulk-answer<br/>tests + cases"]
  s3 --- s3_b2["add<br/>tests + cases"]
  s3 --- s3_b3["earlier-phases<br/>tests + cases"]
  s3 --- s3_b4["member-refused<br/>tests + cases"]
```

## Surfaces

### overview.home

Church home with first-week steps, Up next for Owners and Admins, four key numbers, recent changes, the Launch Sunday card and quick actions.

- Routes: `/overview`
- Personas: `owner` write, `eastOwner` write, `admin` write, `member` read, `signup` none, `visitor` none
- Catalog: ADM-004, ADM-005, LCH-008, TSK-010

Reach:

- Rail "Overview" for `owner`, `eastOwner`, `admin`, `member`
- Link `/overview`

States:

- **owner**: heading "Your first week"; heading "Up next"; region "Key numbers"; heading "Recent changes"; heading "Quick actions". As `owner`, on the QA seed:

```bash
agent-browser open "$ORIGIN/overview"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Your first week" --exact
agent-browser find role heading text --name "Up next" --exact
agent-browser find role region text --name "Key numbers" --exact
agent-browser find role heading text --name "Recent changes" --exact
agent-browser find role heading text --name "Quick actions" --exact
```

- **member**: heading "What you can do here"; no text "Quick actions"; no text "Up next". As `member`, on the QA seed:

```bash
agent-browser open "$ORIGIN/overview"
agent-browser wait --load networkidle
agent-browser find role heading text --name "What you can do here" --exact
agent-browser wait --fn "!document.body.innerText.includes(\"Quick actions\")"
agent-browser wait --fn "!document.body.innerText.includes(\"Up next\")"
```

- **no-church**: URL `/onboarding?step=church`. As `signup`, on the QA seed:

```bash
agent-browser open "$ORIGIN/overview"
agent-browser wait --load networkidle
agent-browser wait --url "**/onboarding?step=church"
```

- **signed-out**: URL `/signin?returnTo=%2Foverview`. As `visitor`, on the QA seed:

```bash
agent-browser open "$ORIGIN/overview"
agent-browser wait --load networkidle
agent-browser wait --url "**/signin?returnTo=%2Foverview"
```

- **loading** (`loading.tsx`): text "Loading your overview". Not scripted: shows only while the server renders Overview.
- **seat-changed**: heading "You do not have access to this church"; button "Sign in with another account". Not scripted: On scratch QA, pause admin at dashboardReader.readAvailableActions on /overview. As Owner change that Admin to Member, then resume. The frame denies the stale role but the seat remains active. Choose alternate sign-in and verify /signin on revisit.

#### overview.home#numbers-and-activity

Recruited, People, My overdue tasks and Vision Meetings count what the church holds; Recent changes shows the newest twenty.

- Operations: dashboard.metrics, dashboard.activity
- Catalog: ADM-005
- Cases: CASE-ADM-005
- Test: `tests/integration/dashboard/dashboard.test.mts`: `AC:CASE-ADM-005 four counts: recruited without the church's own logins, live People, my overdue, held Vision Meetings`
- Test: `tests/integration/dashboard/dashboard.test.mts`: `AC:CASE-ADM-005 the activity feed: 20 newest, who and when, corrections as corrections, only what the viewer can open`
- Test: `tests/unit/overview/cards.test.mts`: `AC:CASE-ADM-005 a card whose read failed says so, with no zero or empty feed in its place`
- Browser, presence proof only (the control is there; the tests prove the outcome), from state owner:

```bash
agent-browser find role link text --name "My overdue tasks"
agent-browser find role link text --name "added to People"
```

#### overview.home#add-person

Quick action Add person creates a Person from a name alone and opens their page.

- Operations: people.createPerson
- Catalog: ADM-005, PPL-002
- Cases: TARGET-PPL-002
- Test: `tests/integration/people/people.test.mts`: `AC:TARGET-PPL-002 AC:LAUNCH46-003 AC:SEC-02 AC:TEN-002 minimal contact, explicit null, current tenancy and atomic retry`
- Browser, behavior proof (acts and checks the result), from state owner:

```bash
agent-browser find role button click --name "Add person" --exact
agent-browser wait --load networkidle
agent-browser find label "Name" fill "Map Overview Person"
agent-browser press Enter
agent-browser wait --load networkidle
agent-browser wait --url "**/people/*"
agent-browser find role heading text --name "Map Overview Person" --exact
```

#### overview.home#home-routing

A seat lands here only when its church's setup is done; an account with no church goes to onboarding.

- Operations: dashboard.resolveHome
- Catalog: ADM-004
- Cases: CASE-ADM-004
- Test: `tests/integration/dashboard/dashboard.test.mts`: `AC:CASE-ADM-004 home comes from the seat and the saved setup, never from the address`

#### overview.home#up-next

Up next lists released steps with their reason and article, steps for a Plant Intelligence lens at Attention or Watch first, linking that lens; Add (its toast offers Undo and View), Later and Not for us answer one, a phase-ready card links the Journey page and Ask Evry about these steps opens Evry. Saved for later opens to read and add.

- Operations: tasks.readUpNext, tasks.answerUpNext, tasks.dismissPhaseReady
- Catalog: TSK-010
- Cases: TARGET-TSK-010, UPNEXT-FIND-005, UPNEXT-FIND-006
- Test: `tests/integration/tasks/up-next.test.mts`: `AC:TARGET-TSK-010 a plant in a phase gets that phase's steps in article order, never more than 3 new in 7 days, and each Owner and Admin one notice per release`
- Test: `tests/integration/tasks/up-next.test.mts`: `AC:TARGET-TSK-010 INV-idempotency Add makes one undated task for whoever clicked, and Add, Not for us or a deleted task keep a step out of Up next for good`
- Test: `tests/integration/tasks/up-next.test.mts`: `AC:TARGET-TSK-010 a Member sees no Up next and every Up next command refuses them with nothing changed`
- Test: `tests/integration/tasks/up-next.test.mts`: `AC:UPNEXT-FIND-005 Up next lists Attention steps first, then Watch, then the rest as released`
- Test: `tests/integration/tasks/up-next.test.mts`: `AC:UPNEXT-FIND-006 a brought-forward row names its lens and standing; article-order rows carry no finding`
- Browser, presence proof only (the control is there; the tests prove the outcome), from state owner:

```bash
agent-browser find role heading text --name "Up next" --exact
```

### overview.member-welcome

The top of a Member's Overview: who invited them to which church, one line on what a Member does, then What you can do here.

- Routes: none
- Personas: `owner` none, `admin` none, `member` read, `signup` none, `visitor` none
- Catalog: ADM-005

Reach:

- Link `/overview`

States:

- **member**: text containing "Your Member seat lets you work on your own tasks"; heading "What you can do here". As `member`, on the QA seed:

```bash
agent-browser open "$ORIGIN/overview"
agent-browser wait --load networkidle
agent-browser wait --text "Your Member seat lets you work on your own tasks"
agent-browser find role heading text --name "What you can do here" --exact
```

#### overview.member-welcome#member-welcome

A Member's first screen opens with "<inviter> invited you to <church>" from the Member invitation they accepted, or a plain "Welcome to <church>" when there is none or the inviter's account is gone, then one line on what a Member does and What you can do here.

- Operations: dashboard.availableActions
- Catalog: ADM-005
- Test: `tests/integration/identity/first-task.test.mts`: `a new Member's Overview names who invited them and the church; without an accepted Member invitation it names no one`
- Test: `tests/unit/overview/member-start.test.mts`: `a new Member's first screen opens with who invited them to which church and one line on what a Member does`
- Test: `tests/unit/overview/member-start.test.mts`: `a Member with no accepted Member invitation, or whose inviter is gone, gets a plain welcome and no empty inviter`
- Browser, presence proof only (the control is there; the tests prove the outcome), from state member:

```bash
agent-browser wait --text "Your Member seat lets you work on your own tasks"
```

### overview.get-started

Overview's getting-started card for Owners and Admins: Your first week, then Next steps with the open prompted steps; the invite step notes invitations whose email was not sent.

- Routes: none
- Personas: `owner` write, `admin` write, `member` none, `signup` none, `visitor` none
- Catalog: ADM-005

Reach:

- Link `/overview`

States:

- **invite-not-sent**: text "Your invitation was not sent. You can resend it from"; link "Seats and invitations". Not scripted: an Owner or Admin of a church with a pending seat invitation that Settings, Seats and invitations shows as Not sent (for example invite an address, then set that invitation's mail row to state 'failed' in the scratch database); open Overview. In the first week the note is in Your first week, later in Next steps.

#### overview.get-started#dismiss-prompt

After the first week, an optional prompt can be dismissed for this person in every browser, changing no number.

- Operations: dashboard.promptState
- Catalog: ADM-005
- Cases: CASE-ADM-005
- Test: `tests/integration/dashboard/dashboard.test.mts`: `AC:CASE-ADM-005 a dismissed prompt stays dismissed for that person and changes no number or setup step`

#### overview.get-started#invite-not-sent

When a pending seat invitation's latest email is Not sent, Owners and Admins see the invite step open with a note counting those invitations and linking Seats and invitations, even after dismissing its prompt; the note leaves after a resend or a revoke.

- Operations: dashboard.availableActions
- Catalog: ADM-005
- Test: `tests/integration/dashboard/invite-not-sent.test.mts`: `INV-overview-invite-not-sent: each Not sent reason counts once on the Overview, the same as on Seats`
- Test: `tests/integration/dashboard/invite-not-sent.test.mts`: `INV-overview-invite-not-sent: after a resend or a revoke the count drops to zero`
- Test: `tests/unit/overview/invite-not-sent.test.mts`: `past the first week the noted invite item shows in Next steps even when its prompt was dismissed, with no dismiss control`

### overview.catch-up

Catch up: the steps of phases a church plant never worked in Everyfield, grouped by phase, to mark Already done, set aside as Not for us or add as undated tasks, one at a time or in bulk. Owners and Admins only.

- Routes: `/overview/catch-up`
- Personas: `owner` write, `admin` write, `member` none, `signup` none, `visitor` none
- Catalog: TSK-010

Reach:

- Link `/overview/catch-up`

States:

- **list**: heading "Catch up"; text "Steps from earlier phases, in case you want them. All optional. Mark what's done, skip what doesn't fit, or add anything you still want to do."; button "Close Catch up". Not scripted: an Owner or Admin of a church plant declared at a later phase in onboarding (or moved forward past a phase); open Overview and choose Open Catch up, or Catch up on earlier phases, in Up next.
- **all-handled**: text "You're all caught up. Nothing left from earlier phases.". Not scripted: as for list, after every step is marked, set aside or added.
- **member**: heading "Catch up is for Owners and Admins"; link "Back to Overview"; no text "Close Catch up". As `member`, on the QA seed:

```bash
agent-browser open "$ORIGIN/overview/catch-up"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Catch up is for Owners and Admins" --exact
agent-browser find role link text --name "Back to Overview" --exact
agent-browser wait --fn "!document.body.innerText.includes(\"Close Catch up\")"
```

- **nothing-due**: heading "Nothing to catch up on"; link "Back to Overview"; no text "Close Catch up". As `owner`, on the QA seed:

```bash
agent-browser open "$ORIGIN/overview/catch-up"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Nothing to catch up on" --exact
agent-browser find role link text --name "Back to Overview" --exact
agent-browser wait --fn "!document.body.innerText.includes(\"Close Catch up\")"
```

- **loading** (`loading.tsx`): text "Loading Catch up". Not scripted: shows only while the server renders Catch up.
- **overview-loading** (`loading.tsx`): text "Loading your overview". Not scripted: the Overview loading boundary also wraps Catch up; Catch up's own loading state normally shows first.

#### overview.catch-up#intro

For a church plant that started partway through, Up next opens with a Catch up intro card until Not now, Close Catch up or a first answer in Catch up; after that a Catch up on earlier phases link stays at the bottom. A plant that started at its first phase and never skipped one sees neither.

- Operations: tasks.readUpNext, tasks.dismissCatchUp
- Catalog: TSK-010
- Cases: TARGET-TSK-010
- Test: `tests/unit/overview/catch-up.test.mts`: `Up next shows the Catch up intro once, and Not now leaves the permanent link`
- Test: `tests/integration/tasks/catch-up.test.mts`: `AC:TARGET-TSK-010 Not now hides the intro for every Owner and Admin, writes no task or answer, and Catch up stays reachable`
- Test: `tests/integration/tasks/catch-up.test.mts`: `AC:TARGET-TSK-010 a plant that started at its first phase and moved one phase at a time has no Catch up`
- Test: `tests/integration/tasks/catch-up.test.mts`: `AC:TARGET-TSK-010 marking or adding one step in Catch up hides the Starting partway intro for good, and the Catch up link stays`

#### overview.catch-up#bulk-answer

Ticked steps, by row or Select all in a phase, are marked Already done or set aside as Not for us in one go, with Undo; no task is created and the phase does not change, and they never appear in Up next.

- Operations: tasks.readCatchUp, tasks.answerCatchUp
- Catalog: TSK-010
- Cases: TARGET-TSK-010
- Test: `tests/integration/tasks/catch-up.test.mts`: `AC:TARGET-TSK-010 Already done marks several steps in one go, creates no task, keeps the phase, and Undo brings them back`
- Test: `tests/integration/tasks/catch-up.test.mts`: `AC:TARGET-TSK-010 Not for us sets steps aside, Undo restores them, and a set-aside step can still be added from its article`
- Test: `tests/integration/tasks/catch-up.test.mts`: `AC:TARGET-TSK-010 steps answered in Catch up never reach Up next, even if the plant later moves into their phase`
- Test: `tests/unit/overview/catch-up.test.mts`: `Catch up groups earlier steps by phase, and Already done on a whole phase marks them in one go with Undo`

#### overview.catch-up#add

Add on a row, or Add to tasks for the ticked steps, makes ordinary undated tasks with the step's subtasks, and the steps leave Catch up.

- Operations: tasks.answerCatchUp
- Catalog: TSK-010
- Cases: TARGET-TSK-010
- Test: `tests/integration/tasks/catch-up.test.mts`: `AC:TARGET-TSK-010 Add makes ordinary undated tasks with the step's subtasks, one or several at a time, and they leave Catch up for good`
- Test: `tests/unit/overview/catch-up.test.mts`: `Not for us and Add on single steps use the one-step copy, and Add offers View on the new task`

#### overview.catch-up#earlier-phases

Steps of phases below the declared one, or skipped by a forward move, never enter Up next or Tasks on their own; an emptied phase group is hidden.

- Operations: tasks.readCatchUp, tasks.readUpNext
- Catalog: TSK-010
- Cases: TARGET-TSK-010
- Test: `tests/integration/tasks/catch-up.test.mts`: `AC:TARGET-TSK-010 a plant declared at Phase 3 gets no Phase 0-2 steps in Up next or Tasks, and Catch up lists them by phase`
- Test: `tests/integration/tasks/catch-up.test.mts`: `AC:TARGET-TSK-010 a forward move past phases keeps the skipped phases' steps out of Up next through every later release`
- Test: `tests/integration/tasks/catch-up.test.mts`: `AC:TARGET-TSK-010 Catch up hides an emptied phase group and is all caught up once every step is answered`

#### overview.catch-up#member-refused

A Member cannot open Catch up, and every Catch up command refuses them with nothing changed.

- Operations: tasks.readCatchUp, tasks.answerCatchUp, tasks.dismissCatchUp
- Catalog: TSK-010
- Cases: TARGET-TSK-010
- Test: `tests/integration/tasks/catch-up.test.mts`: `AC:TARGET-TSK-010 a Member cannot read Catch up and every Catch up command refuses them with nothing changed`
