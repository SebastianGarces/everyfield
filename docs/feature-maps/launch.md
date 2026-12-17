# Feature map: launch

Generated from [`apps/web/src/features/launch/feature-map.json`](../../apps/web/src/features/launch/feature-map.json) by `node tools/ci/feature-maps.ts --write`. Do not edit by hand.
Personas, sign-in and what the checker cannot catch: [README](README.md).

```mermaid
flowchart LR
  rail(["rail"])
  s1_link0(["link /launch"])
  s2_link0(["link /launch"])
  s3_link0(["link /launch"])
  x_overview_home(["overview.home"])
  s0["launch.plan<br/>/launch"]
  rail -- "Launch" --> s0
  x_overview_home -- "link #quot;Set Launch Sunday#quot;" --> s0
  s0 -.- s0_st0(("no-date"))
  s0 -.- s0_st1(("member"))
  s0 -.- s0_st2(("signed-out"))
  s0 -.- s0_st3(("loading (manual)"))
  s0 --- s0_b0["outcome<br/>tests + cases + browser behavior"]
  s0 --- s0_b1["set-date<br/>tests + cases + browser behavior"]
  s0 --- s0_b2["move-postpone<br/>tests + cases"]
  s1["launch.debrief<br/>no page"]
  s1_link0 --> s1
  s1 -.- s1_st0(("after-outcome (manual)"))
  s1 --- s1_b0["long-text<br/>tests"]
  s2["launch.team<br/>no page"]
  s2_link0 --> s2
  s2 -.- s2_st0(("no-goal"))
  s2 -.- s2_st1(("member"))
  s2 --- s2_b0["team-goal<br/>tests + cases + browser behavior"]
  s3["launch.progress<br/>no page"]
  s3_link0 --> s3
  s3 -.- s3_st0(("scheduled (setup)"))
  s3 --- s3_b0["milestone<br/>tests + cases + browser behavior"]
  s3 --- s3_b1["history<br/>tests + cases + browser behavior"]
```

## Surfaces

### launch.plan

The named phase, Launch Sunday's date and countdown, its readiness, and the outcome form from its planned date.

- Routes: `/launch`
- Endpoints: `/launch/read`
- Personas: `owner` write, `eastOwner` write, `admin` write, `member` read, `visitor` none, `discovery` read, `resident` read
- Catalog: LCH-001, LCH-003, LCH-006, LCH-007, LCH-008

Reach:

- Rail "Launch" for `owner`, `eastOwner`, `admin`, `member`, `discovery`, `resident`
- From overview.home as `owner`:

```bash
agent-browser find role link click --name "Set Launch Sunday" --exact
agent-browser wait --load networkidle
agent-browser wait --url "**/launch"
```

States:

- **no-date**: heading "No launch date yet"; button "Set Launch Sunday"; no button "Record Launch Sunday". As `owner`, on the QA seed:

```bash
agent-browser open "$ORIGIN/launch"
agent-browser wait --load networkidle
agent-browser find role heading text --name "No launch date yet" --exact
agent-browser find role button text --name "Set Launch Sunday" --exact
! agent-browser find role button text --name "Record Launch Sunday" --exact
```

- **member**: text containing "An Owner or Admin sets Launch Sunday"; no button "Set Launch Sunday". As `member`, on the QA seed:

```bash
agent-browser open "$ORIGIN/launch"
agent-browser wait --load networkidle
agent-browser wait --text "An Owner or Admin sets Launch Sunday"
! agent-browser find role button text --name "Set Launch Sunday" --exact
```

- **signed-out**: URL `/signin?returnTo=%2Flaunch`. As `visitor`, on the QA seed:

```bash
agent-browser open "$ORIGIN/launch"
agent-browser wait --load networkidle
agent-browser wait --url "**/signin?returnTo=%2Flaunch"
```

- **loading** (`loading.tsx`): text "Loading the Launch plan". Not scripted: shows only while the server renders the Launch plan.

#### launch.plan#outcome

Record Launch Sunday opens on its planned date and saves what happened; named guests become People and corrections keep history.

- Operations: launch.recordOutcome, launch.correctOutcome
- Catalog: LCH-006, LCH-007
- Cases: CASE-LCH-006, CASE-LCH-007
- Test: `tests/integration/launch/outcome.test.mts`: `AC:LAUNCH46-001 AC:CASE-LCH-006 Launch Sunday held on Oct 11 sits beside the planned Oct 10, which stays, and no meeting is made`
- Test: `tests/integration/launch/outcome.test.mts`: `no date, postponed or a date ahead refuses an outcome; an early launch moves its date first`
- Test: `tests/integration/launch/outcome.test.mts`: `AC:LAUNCH46-003 AC:CASE-LCH-006 typing only Mara adds a new Person named Mara, linked as a Launch Sunday guest, with nothing made up`
- Test: `tests/integration/launch/outcome.test.mts`: `AC:CASE-LCH-007 AC:B02-021 correcting 40 to 50 with a reason is history once; the phase stays and no task is made`
- Test: `tests/unit/launch/outcome-debrief.test.mts`: `Record shows from the planned date`
- Browser, behavior proof (acts and checks the result), from state no-date:

```bash
agent-browser find role button click --name "Set Launch Sunday" --exact
agent-browser wait --load networkidle
agent-browser press Tab
agent-browser wait --load networkidle
agent-browser press 1
agent-browser wait --load networkidle
agent-browser press 0
agent-browser wait --load networkidle
agent-browser press 0
agent-browser wait --load networkidle
agent-browser press 4
agent-browser wait --load networkidle
agent-browser press 2
agent-browser wait --load networkidle
agent-browser press 0
agent-browser wait --load networkidle
agent-browser press 2
agent-browser wait --load networkidle
agent-browser press 6
agent-browser wait --load networkidle
agent-browser find role button click --name "Set date" --exact
agent-browser wait --load networkidle
agent-browser find role button click --name "Record Launch Sunday" --exact
agent-browser wait --load networkidle
agent-browser find role dialog text --name "Record Launch Sunday" --exact
```

#### launch.plan#set-date

Set Launch Sunday saves the date and seeds the nine milestones and their prep tasks once.

- Operations: launch.schedule, launch.ensureReadiness
- Catalog: LCH-001, LCH-003
- Cases: CASE-LCH-001, CASE-LCH-003, CASE-LCH-008
- Test: `tests/integration/launch/launch.test.mts`: `AC:CASE-LCH-001 AC:CASE-LCH-003 setting Launch Sunday seeds the nine milestones and 23 undated, unassigned prep tasks once`
- Test: `tests/integration/launch/launch.test.mts`: `AC:CASE-LCH-008 the countdown counts church-local days: 28 days, today, overdue, postponed and no date`
- Browser, behavior proof (acts and checks the result), from state no-date:

```bash
agent-browser find role button click --name "Set Launch Sunday" --exact
agent-browser wait --load networkidle
agent-browser press Tab
agent-browser wait --load networkidle
agent-browser press 1
agent-browser wait --load networkidle
agent-browser press 2
agent-browser wait --load networkidle
agent-browser press 1
agent-browser wait --load networkidle
agent-browser press 5
agent-browser wait --load networkidle
agent-browser press 2
agent-browser wait --load networkidle
agent-browser press 0
agent-browser wait --load networkidle
agent-browser press 3
agent-browser wait --load networkidle
agent-browser press 0
agent-browser wait --load networkidle
agent-browser find role button click --name "Set date" --exact
agent-browser wait --load networkidle
agent-browser find role button text --name "Move date" --exact
agent-browser find role button text --name "Postpone" --exact
! agent-browser find role heading text --name "No launch date yet" --exact
```

#### launch.plan#move-postpone

Moving or postponing Launch Sunday keeps every task's due date, assignee and status, and a later date schedules it again.

- Operations: launch.move, launch.postpone
- Catalog: LCH-001
- Cases: CASE-LCH-001
- Test: `tests/integration/launch/launch.test.mts`: `AC:CASE-LCH-001 moving Launch Sunday keeps every task's due date, assignee and status and the phase`
- Test: `tests/integration/launch/launch.test.mts`: `AC:CASE-LCH-001 postponing clears the countdown and a later date schedules Launch Sunday again`

### launch.debrief

The debrief and the summary for the sending church or network, under Launch Sunday's record once its outcome is saved.

- Routes: none
- Personas: `owner` write, `admin` write, `member` read
- Catalog: LCH-006, LCH-007

Reach:

- Link `/launch`

States:

- **after-outcome**: heading "Debrief". Not scripted: record Launch Sunday's outcome on /launch first; the QA seed records none.

#### launch.debrief#long-text

The debrief areas and the summary keep everything typed or pasted, show each limit and a count near it, and refuse an over-limit save with a message.

- Operations: launch.saveDebriefDraft, launch.submitDebrief, launch.saveDebriefSummaryDraft, launch.publishDebriefSummary
- Catalog: LCH-006, LCH-007
- Test: `tests/unit/launch/outcome-debrief.test.mts`: `an over-limit debrief area is kept and refused`
- Test: `tests/unit/launch/outcome-debrief.test.mts`: `the summary shows its count from 3,600 characters and says how far over 4,000 it is, without cutting`
- Test: `tests/unit/launch/outcome-debrief.test.mts`: `the Summary field keeps over-limit text, says so, and keeps the privacy note at every length`
- Test: `tests/integration/launch/summary-cases.test.mts`: `a summary of 4,001 characters is refused as too long, as a draft or a publish, and writes nothing`

### launch.team

The Launch team card: People in the Launch team stage against the launch-team goal the church records, or plainly that none is recorded.

- Routes: none
- Personas: `owner` write, `admin` write, `member` read
- Catalog: LCH-012

Reach:

- Link `/launch`

States:

- **no-goal**: text containing "No launch-team goal is recorded."; button "Set goal". As `owner`, on the QA seed:

```bash
agent-browser open "$ORIGIN/launch"
agent-browser wait --load networkidle
agent-browser wait --text "No launch-team goal is recorded."
agent-browser find role button text --name "Set goal" --exact
```

- **member**: text containing "An Owner or Admin can set one."; no button "Set goal". As `member`, on the QA seed:

```bash
agent-browser open "$ORIGIN/launch"
agent-browser wait --load networkidle
agent-browser wait --text "An Owner or Admin can set one."
! agent-browser find role button text --name "Set goal" --exact
```

#### launch.team#team-goal

The Launch team card shows the People in the Launch team stage against the goal the church records; an Owner or Admin sets, changes or clears it, and a Member only reads it.

- Operations: launch.setTeamGoal
- Catalog: LCH-012
- Cases: CASE-LCH-012
- Test: `tests/integration/launch/team-goal.test.mts`: `AC:CASE-LCH-012 with no goal recorded the plan shows the live Launch team count and no goal, with nothing in its place`
- Test: `tests/integration/launch/team-goal.test.mts`: `AC:CASE-LCH-012 the Owner sets, changes and clears the goal; each is revision-checked, read back and in Launch history with the old and new goal`
- Test: `tests/integration/launch/team-goal.test.mts`: `AC:CASE-LCH-012 a goal that is not a whole number from 1 to 10,000 is refused and the recorded goal stays`
- Test: `tests/integration/launch/team-goal.test.mts`: `AC:CASE-LCH-012 an Admin sets, changes and clears the goal; a Member reads it and their write is refused with nothing saved`
- Test: `tests/integration/launch/team-goal.test.mts`: `AC:CASE-LCH-012 a save against a stale plan is refused and the newer plan kept; the same request sent twice saves once`
- Test: `tests/integration/launch/team-goal.test.mts`: `AC:CASE-LCH-012 a goal write touches only the launch row and its audit row; the count follows People moving in and out of Launch team`
- Browser, behavior proof (acts and checks the result), from state no-goal:

```bash
agent-browser find role button click --name "Set goal" --exact
agent-browser wait --load networkidle
agent-browser press Tab
agent-browser wait --load networkidle
agent-browser press 3
agent-browser wait --load networkidle
agent-browser press 0
agent-browser wait --load networkidle
agent-browser press Enter
agent-browser wait --load networkidle
agent-browser wait --fn "((x,l=[])=>/json/.test(document.contentType)?(JSON.parse(document.body.firstChild.textContent,(k,v)=>(v===Object(v)||l.push(String(v)),v)),l.includes(x)):[...document.querySelectorAll('body *')].some(e=>e.checkVisibility()&&e.innerText?.trim()===x))(\"In Launch team, of your goal\")"
agent-browser find role button text --name "Change goal" --exact
agent-browser find role button text --name "Clear goal" --exact
```

### launch.progress

After a date is set: the nine milestones with their prep tasks, and Launch history.

- Routes: none
- Personas: `owner` write, `admin` write, `member` read
- Catalog: LCH-002, LCH-004, LCH-005, LCH-010

Reach:

- Link `/launch`

States:

- **scheduled**: heading containing "Scheduled"; button "Move date"; heading "Milestones". As `owner`, after the setup steps below, which create what no seed holds:

```bash
agent-browser open "$ORIGIN/launch"
agent-browser wait --load networkidle
agent-browser find role button click --name "Set Launch Sunday" --exact
agent-browser wait --load networkidle
agent-browser press Tab
agent-browser wait --load networkidle
agent-browser press 1
agent-browser wait --load networkidle
agent-browser press 2
agent-browser wait --load networkidle
agent-browser press 1
agent-browser wait --load networkidle
agent-browser press 5
agent-browser wait --load networkidle
agent-browser press 2
agent-browser wait --load networkidle
agent-browser press 0
agent-browser wait --load networkidle
agent-browser press 3
agent-browser wait --load networkidle
agent-browser press 0
agent-browser wait --load networkidle
agent-browser find role button click --name "Set date" --exact
agent-browser wait --load networkidle
agent-browser open "$ORIGIN/launch"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Scheduled"
agent-browser find role button text --name "Move date" --exact
agent-browser find role heading text --name "Milestones" --exact
```

#### launch.progress#milestone

A milestone is completed or reopened by hand; its tasks' progress never completes it for you.

- Operations: launch.completeMilestone, launch.reopenMilestone
- Catalog: LCH-004, LCH-005
- Cases: CASE-LCH-004, CASE-LCH-005
- Test: `tests/integration/launch/launch.test.mts`: `AC:CASE-LCH-004 a milestone completes with an open task, refuses a stale review, needs review when a done task reopens`
- Test: `tests/integration/launch/launch.test.mts`: `AC:CASE-LCH-005 progress follows the live tasks, and finishing every task never completes the milestone`
- Test: `tests/integration/launch/launch.test.mts`: `AC:CASE-LCH-001 AC:CASE-LCH-004 a Member reads the plan and completes their own task, and nothing else`
- Browser, behavior proof (acts and checks the result), from state scheduled:

```bash
agent-browser find role button click --name "Complete milestone" --exact
agent-browser wait --load networkidle
agent-browser wait --fn "((x,l=[])=>/json/.test(document.contentType)?(JSON.parse(document.body.firstChild.textContent,(k,v)=>(v===Object(v)||l.push(String(v)),v)),l.includes(x)):[...document.querySelectorAll('body *')].some(e=>e.checkVisibility()&&e.innerText?.trim()===x))(\"Milestone completed\")"
agent-browser find role button text --name "Reopen milestone" --exact
```

#### launch.progress#history

Launch history lists every date change, milestone and outcome with who made it and when.

- Operations: launch.readJournal
- Catalog: LCH-002, LCH-010
- Cases: CASE-LCH-002, CASE-LCH-010
- Test: `tests/integration/launch/outcome.test.mts`: `AC:CASE-LCH-002 AC:CASE-LCH-010 Launch history lists date moves, postponement, milestones and the outcome; a deleted account is a former account`
- Browser, behavior proof (acts and checks the result), from state scheduled:

```bash
agent-browser find role button click --name "Complete milestone" --exact
agent-browser wait --load networkidle
agent-browser find role button click --name "Reopen milestone" --exact
agent-browser wait --load networkidle
agent-browser wait --fn "((x,l=[])=>/json/.test(document.contentType)?(JSON.parse(document.body.firstChild.textContent,(k,v)=>(v===Object(v)||l.push(String(v)),v)),l.includes(x)):[...document.querySelectorAll('body *')].some(e=>e.checkVisibility()&&e.innerText?.trim()===x))(\"Launch Sunday set\")"
agent-browser wait --fn "((x,l=[])=>/json/.test(document.contentType)?(JSON.parse(document.body.firstChild.textContent,(k,v)=>(v===Object(v)||l.push(String(v)),v)),l.includes(x)):[...document.querySelectorAll('body *')].some(e=>e.checkVisibility()&&e.innerText?.trim()===x))(\"Milestone reopened\")"
agent-browser find role button text --name "Refresh" --exact
```
