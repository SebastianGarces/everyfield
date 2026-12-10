# Feature map: tasks

Generated from [`apps/web/src/features/tasks/feature-map.json`](../../apps/web/src/features/tasks/feature-map.json) by `node tools/ci/feature-maps.ts --write`. Do not edit by hand.
Personas, sign-in and what the checker cannot catch: [README](README.md).

```mermaid
flowchart LR
  rail(["rail"])
  s1_link0(["link /tasks"])
  s2_link1(["link /tasks?view=all&task={taskId}"])
  s0["tasks.list<br/>/tasks"]
  rail -- "Tasks" --> s0
  s0 -.- s0_st0(("all"))
  s0 -.- s0_st1(("member"))
  s0 -.- s0_st2(("seatless"))
  s0 -.- s0_st3(("signed-out"))
  s0 -.- s0_st4(("loading (manual)"))
  s0 -.- s0_st5(("load-failed (manual)"))
  s0 -.- s0_st6(("empty-new-plant (manual)"))
  s0 -.- s0_st7(("discovery-steps"))
  s0 --- s0_b0["search<br/>tests + cases + browser behavior"]
  s0 --- s0_b1["create<br/>tests + cases + browser behavior"]
  s0 --- s0_b2["bulk-complete<br/>tests + cases + browser behavior"]
  s0 --- s0_b3["reminders<br/>tests + cases"]
  s0 --- s0_b4["discovery-steps<br/>tests + cases"]
  s1["tasks.first-task<br/>no page"]
  s1_link0 --> s1
  s1 -.- s1_st0(("form (manual)"))
  s1 --- s1_b0["first-task-for-invitee<br/>tests"]
  s2["tasks.panel<br/>no page"]
  s0 -- "button #quot;Order welcome cards#quot;" --> s2
  s2_link1 --> s2
  s2 -.- s2_st0(("open"))
  s2 --- s2_b0["structure<br/>tests + cases + browser presence"]
  s2 --- s2_b1["complete<br/>tests + cases + browser behavior"]
  s3["tasks.checklists<br/>no page"]
  s0 -- "button #quot;Phase checklists#quot;" --> s3
  s3 -.- s3_st0(("browse"))
  s3 --- s3_b0["checklists<br/>tests + cases"]
```

## Surfaces

### tasks.list

The church's tasks: yours or everyone's, searched, filtered and changed in bulk. Steps added from Up next or Catch up arrive as undated tasks.

- Routes: `/tasks`
- Endpoints: `/tasks/read`
- Personas: `owner` write, `admin` write, `member` write, `signup` none, `visitor` none, `discovery` write, `resident` read
- Catalog: TSK-001, TSK-002, TSK-008, TSK-014, TSK-016

Reach:

- Rail "Tasks" for `owner`, `admin`, `member`, `discovery`, `resident`

States:

- **all**: heading "All tasks"; button "New task"; button "Draft the first-year budget". As `owner`, on the QA seed:

```bash
agent-browser open "$ORIGIN/tasks?view=all"
agent-browser wait --load networkidle
agent-browser find role heading text --name "All tasks" --exact
agent-browser find role button text --name "New task" --exact
agent-browser find role button text --name "Draft the first-year budget" --exact
```

- **member**: heading "What your Member seat can do"; no button "New task". As `member`, on the QA seed:

```bash
agent-browser open "$ORIGIN/tasks"
agent-browser wait --load networkidle
agent-browser find role heading text --name "What your Member seat can do" --exact
! agent-browser find role button text --name "New task" --exact
```

- **seatless**: heading "Tasks are not part of your seat". As `signup`, on the QA seed:

```bash
agent-browser open "$ORIGIN/tasks"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Tasks are not part of your seat" --exact
```

- **signed-out**: URL `/signin?returnTo=%2Ftasks`. As `visitor`, on the QA seed:

```bash
agent-browser open "$ORIGIN/tasks"
agent-browser wait --load networkidle
agent-browser wait --url "**/signin?returnTo=%2Ftasks"
```

- **loading** (`loading.tsx`): text "Loading tasks". Not scripted: shows only while the server renders the list.
- **load-failed**: heading "We could not load your tasks". Not scripted: renders only when the list read fails on the server.
- **empty-new-plant**: heading "Nothing on your list"; link "See suggested steps". Not scripted: the Owner of a church plant that just finished setup and has no tasks; open Tasks.
- **discovery-steps**: heading "Starter steps"; no button "New task". As `discovery`, on the QA seed:

```bash
agent-browser open "$ORIGIN/tasks"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Starter steps" --exact
! agent-browser find role button text --name "New task" --exact
```

#### tasks.list#search

Searching by title narrows the list and lives in the address.

- Operations: tasks.list
- Catalog: TSK-001
- Cases: TARGET-TSK-001
- Test: `tests/integration/tasks/tasks.test.mts`: `AC:TARGET-TSK-001 AC:B03-001 AC:B03-002 AC:B03-003 views, stable pages, counts and due state`
- Test: `tests/unit/tasks/model.test.mjs`: `AC:TARGET-TSK-001 INV-url: filters live in the address, reset the page and keep their siblings`
- Browser, behavior proof (acts and checks the result), from state all:

```bash
agent-browser find label "Search tasks by title" fill "budget"
agent-browser wait --url "**/tasks?view=all&q=budget"
agent-browser find role button text --name "Draft the first-year budget" --exact
! agent-browser find role button text --name "Order welcome cards" --exact
```

#### tasks.list#create

New task adds a task with only a title; it joins the list at once.

- Operations: tasks.create
- Catalog: TSK-002, TSK-016
- Cases: TARGET-TSK-002, TARGET-TSK-016
- Test: `tests/integration/tasks/tasks.test.mts`: `AC:TARGET-TSK-002 AC:B03-007 AC:B03-008 AC:B03-009 AC:TARGET-TSK-018 create, edit and delete keep a valid task or change nothing`
- Test: `tests/integration/tasks/templates.test.mts`: `AC:TARGET-TSK-016 create, edit and import keep the typed text, drop unsafe links and clear an empty description`
- Browser, behavior proof (acts and checks the result), from state all:

```bash
agent-browser find role button click --name "New task" --exact
agent-browser wait --load networkidle
agent-browser find label "Title" fill "Map new task"
agent-browser find role button click --name "Add task" --exact
agent-browser wait --load networkidle
agent-browser find role button text --name "Map new task" --exact
```

#### tasks.list#bulk-complete

Selecting tasks offers Complete and Reschedule for all of them in one write.

- Operations: tasks.bulkComplete, tasks.bulkReschedule
- Catalog: TSK-008
- Cases: TARGET-TSK-008
- Test: `tests/integration/tasks/tasks.test.mts`: `AC:TARGET-TSK-008 bulk changes report each task, commit all valid tasks or none, and never repeat on retry`
- Test: `tests/unit/tasks/model.test.mjs`: `AC:TARGET-TSK-008 INV-bulk-actions: complete and reschedule apply only to open tasks`
- Browser, behavior proof (acts and checks the result), from state all:

```bash
agent-browser find role checkbox click --name "Book the school gym for launch Sunday"
agent-browser wait --load networkidle
agent-browser find role button click --name "Complete" --exact
agent-browser wait --load networkidle
agent-browser wait --text "Completed"
agent-browser find role heading text --name "Closed"
```

#### tasks.list#reminders

A due or overdue task reminds each current assignee, and stops once the task is settled.

- Operations: notifications.syncTaskReminders
- Catalog: TSK-014
- Cases: TARGET-TSK-014
- Test: `tests/integration/tasks/tasks.test.mts`: `AC:TARGET-TSK-014 due and overdue reminders follow the current assignee and stop when settled`
- Test: `tests/integration/tasks/tasks.test.mts`: `AC:TARGET-TSK-014 each assignee gets their own reminders, and removing one withdraws only theirs`

#### tasks.list#discovery-steps

A Discovery planter ticks, unticks or reads the article of a starter step.

- Operations: discovery.setStep
- Catalog: IDN-016, TSK-009
- Cases: TARGET-IDN-016
- Test: `tests/integration/onboarding/discovery-steps.test.mts`: `AC:TARGET-IDN-016 a step ticks and unticks; a retry, a stale revision and an unknown key change nothing`
- Test: `tests/integration/onboarding/discovery-steps.test.mts`: `AC:TARGET-IDN-016 a Discovery planter reads the six Phase 0 steps, all open, with their catalog titles`

### tasks.first-task

New task for a pending Member invitee, opened from Seats' Give them a first task, and the saved task waiting for them to join.

- Routes: none
- Personas: `owner` write, `admin` write, `member` none, `signup` none, `visitor` none
- Catalog: TSK-002

Reach:

- Link `/tasks`

States:

- **form**: heading "New task"; text containing "Waiting for them to join.". Not scripted: as an Owner, send a Member invitation from Settings, Seats and invitations, then choose Give them a first task; it opens /tasks?invitee=<invitation id>.

#### tasks.first-task#first-task-for-invitee

Opened from Give them a first task (/tasks?invitee=<invitation>), New task shows the invitee's email as Assigned to, waiting for them to join, with the usual fields and no note. Saved, the task reads "Assigned to <email> once they join" to Owners and Admins and is assigned to no one; accepting that Member invitation (also after a resend) assigns it in the same accept. Revoked, replaced or expired, it stays unassigned. Only Owners and Admins can make one, for their own church's pending Member invitation.

- Operations: tasks.create, seats.acceptInvitation
- Catalog: TSK-002, IDN-017
- Test: `tests/integration/identity/first-task.test.mts`: `an Owner's first task waits for the invitee by email, assigned to no one, and accepting the invitation assigns it in the same accept`
- Test: `tests/integration/identity/first-task.test.mts`: `an expired invitation stops showing its invitee on the first task, and no later accept assigns it`
- Test: `tests/integration/identity/first-task.test.mts`: `a resent invitation keeps its first task, which is assigned when the resent invitation is accepted`
- Test: `tests/integration/identity/first-task.test.mts`: `a Member cannot give an invitee a task or see its address, and nobody can wait a task on another church's or an Admin invitation`
- Test: `tests/unit/tasks/first-task-form.test.mts`: `Give them a first task opens New task with the invitee as the waiting assignee, the usual fields and no note field`

### tasks.panel

One task in a side panel over the list: mark it done or reopen it, its steps, blockers, repeat rule and status history.

- Routes: none
- Personas: `owner` write, `admin` write, `member` write
- Catalog: TSK-003, TSK-005, TSK-006, TSK-007, TSK-015

Reach:

- From tasks.list as `owner`:

```bash
agent-browser find role button click --name "Order welcome cards" --exact
agent-browser wait --load networkidle
agent-browser wait --url "**/tasks?view=all&task=*"
```

- Link `/tasks?view=all&task={taskId}` where `{taskId}` is the id in an open task panel's address

States:

- **open**: heading "Order welcome cards"; button "Mark done"; button "Add a step". As `owner`, on the QA seed:

```bash
agent-browser open "$ORIGIN/tasks?view=all"
agent-browser wait --load networkidle
agent-browser find role button click --name "Order welcome cards" --exact
agent-browser wait --load networkidle
agent-browser wait --url "**/tasks?view=all&task=*"
agent-browser find role heading text --name "Order welcome cards" --exact
agent-browser find role button text --name "Mark done" --exact
agent-browser find role button text --name "Add a step" --exact
```

#### tasks.panel#structure

The panel holds one level of steps, the tasks this one waits for and a repeat rule that makes the next task.

- Operations: tasks.createSubtask, tasks.replacePrerequisites, tasks.configureRecurrence
- Catalog: TSK-005, TSK-006, TSK-007
- Cases: TARGET-TSK-005, TARGET-TSK-006, TARGET-TSK-007
- Test: `tests/integration/tasks/tasks.test.mts`: `AC:TARGET-TSK-005 AC:EVRY-REAL-CHILD-TASK-PARITY checklist rows are one-level tasks with their own assignee and history`
- Test: `tests/integration/tasks/tasks.test.mts`: `AC:TARGET-TSK-006 prerequisites never form a cycle, even proposed at once, and settled or deleted ones stop blocking`
- Test: `tests/integration/tasks/tasks.test.mts`: `AC:TARGET-TSK-007 AC:TARGET-TSK-018 completing a recurring task creates exactly one next task with a fresh checklist`
- Browser, presence proof only (the control is there; the tests prove the outcome), from state open:

```bash
agent-browser find role button text --name "Add a step" --exact
agent-browser find role button text --name "Add a task" --exact
agent-browser find role button text --name "Make it repeat" --exact
```

#### tasks.panel#complete

Mark done in the task panel closes the task; Reopen takes it back, and both land in its status history.

- Operations: tasks.complete, tasks.reopen
- Catalog: TSK-003, TSK-015
- Cases: TARGET-TSK-003, TARGET-TSK-015
- Test: `tests/integration/tasks/tasks.test.mts`: `AC:TARGET-TSK-003 AC:TARGET-TSK-015 own-duty completion, one result per request, reopen and history`
- Browser, behavior proof (acts and checks the result), from state open:

```bash
agent-browser find role button click --name "Mark done" --exact
agent-browser wait --load networkidle
agent-browser find role button text --name "Reopen" --exact
```

### tasks.checklists

The Playbook's checklists by phase, each addable in full from Tasks.

- Routes: none
- Personas: `owner` write, `admin` write, `member` none
- Catalog: TSK-009

Reach:

- From tasks.list as `owner`:

```bash
agent-browser find role button click --name "Phase checklists" --exact
agent-browser wait --load networkidle
```

States:

- **browse**: dialog "Phase checklists"; text containing "Current phase". As `owner`, on the QA seed:

```bash
agent-browser open "$ORIGIN/tasks?view=all"
agent-browser wait --load networkidle
agent-browser find role button click --name "Phase checklists" --exact
agent-browser wait --load networkidle
agent-browser find role dialog text --name "Phase checklists" --exact
agent-browser wait --text "Current phase"
```

#### tasks.checklists#checklists

Phase checklists lists the Playbook checklists by phase; an import adds the previewed tasks not already in the list.

- Operations: tasks.listTemplates, tasks.previewTemplate, tasks.importTemplate
- Catalog: TSK-009
- Cases: TARGET-TSK-009
- Test: `tests/integration/tasks/templates.test.mts`: `AC:TARGET-TSK-009 an Owner or Admin browses all 20 checklists with the current phase; a Member is refused`
- Test: `tests/integration/tasks/templates.test.mts`: `AC:TARGET-TSK-009 an import adds exactly the previewed tasks; a retry replays it and a new import skips every step already in the tasks`
