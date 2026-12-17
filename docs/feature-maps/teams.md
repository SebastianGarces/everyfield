# Feature map: teams

Generated from [`apps/web/src/features/teams/feature-map.json`](../../apps/web/src/features/teams/feature-map.json) by `node tools/ci/feature-maps.ts --write`. Do not edit by hand.
Personas, sign-in and what the checker cannot catch: [README](README.md).

```mermaid
flowchart LR
  rail(["rail"])
  s1_link1(["link /ministries/{teamId}"])
  s0["teams.list<br/>/ministries"]
  rail -- "Ministries" --> s0
  s0 -.- s0_st0(("populated"))
  s0 -.- s0_st1(("member"))
  s0 -.- s0_st2(("signed-out"))
  s0 -.- s0_st3(("loading (manual)"))
  s0 -.- s0_st4(("error (manual)"))
  s0 -.- s0_st5(("locked"))
  s0 --- s0_b0["create<br/>tests + cases + browser behavior"]
  s0 --- s0_b1["setup-responsibilities<br/>tests + browser presence"]
  s0 --- s0_b2["organization-view<br/>tests + cases + browser behavior"]
  s1["teams.ministry<br/>/ministries/[teamId]"]
  s0 -- "link containing #quot;Worship#quot;" --> s1
  s1_link1 --> s1
  s1 -.- s1_st0(("worship"))
  s1 -.- s1_st1(("kids"))
  s1 -.- s1_st2(("not-found"))
  s1 -.- s1_st3(("error (manual)"))
  s1 --- s1_b0["add-role<br/>tests + cases + browser behavior"]
  s1 --- s1_b1["playbook-responsibility<br/>tests + browser presence"]
  s1 --- s1_b2["ministry-documents<br/>tests + cases + browser behavior"]
  s1 --- s1_b3["appoint-leader<br/>tests + cases + browser presence"]
```

## Surfaces

### teams.list

Ministries: every team with its state, leader and how many serve, and the organization chart.

- Routes: `/ministries`
- Endpoints: `/ministries/read`
- Personas: `owner` write, `eastOwner` write, `admin` write, `member` read, `visitor` none, `discovery` read, `resident` read
- Catalog: TEAM-001, TEAM-012

Reach:

- Rail "Ministries" for `owner`, `eastOwner`, `admin`, `member`, `discovery`, `resident`

States:

- **populated**: heading "Ministries"; link containing "Worship"; button "New ministry"; button "Set up from templates". As `owner`, on the QA seed:

```bash
agent-browser open "$ORIGIN/ministries"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Ministries" --exact
agent-browser find role link text --name "Worship"
agent-browser find role button text --name "New ministry" --exact
agent-browser find role button text --name "Set up from templates" --exact
```

- **member**: heading "Ministries"; link containing "Worship"; no button "New ministry". As `member`, on the QA seed:

```bash
agent-browser open "$ORIGIN/ministries"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Ministries" --exact
agent-browser find role link text --name "Worship"
! agent-browser find role button text --name "New ministry" --exact
```

- **signed-out**: URL `/signin?returnTo=%2Fministries`. As `visitor`, on the QA seed:

```bash
agent-browser open "$ORIGIN/ministries"
agent-browser wait --load networkidle
agent-browser wait --url "**/signin?returnTo=%2Fministries"
```

- **loading** (`loading.tsx`): text "Loading ministries". Not scripted: shows only while the server renders the list.
- **error** (`error.tsx`): heading "We could not load ministries". Not scripted: renders only when the page throws while rendering.
- **locked**: heading "Ministries opens when you start your church"; link "Start a church". As `discovery`, on the QA seed:

```bash
agent-browser open "$ORIGIN/ministries"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Ministries opens when you start your church" --exact
agent-browser find role link text --name "Start a church" --exact
```

#### teams.list#create

New ministry creates a team and opens its page.

- Operations: teams.create
- Catalog: TEAM-001
- Cases: TARGET-TEAM-001
- Test: `tests/integration/teams/ministry.test.mts`: `AC:TARGET-TEAM-001 the ministries list carries each leader's name, and a stale write reads the revision alone`
- Browser, behavior proof (acts and checks the result), from state populated:

```bash
agent-browser find role button click --name "New ministry" --exact
agent-browser wait --load networkidle
agent-browser find label "Name" fill "Map Outreach"
agent-browser find role button click --name "Create ministry" --exact
agent-browser wait --load networkidle
agent-browser wait --url "**/ministries/*"
agent-browser find role heading text --name "Map Outreach"
agent-browser find role button text --name "More actions" --exact
```

#### teams.list#setup-responsibilities

Set up from templates lists each ministry's Playbook responsibilities to read before setup, and adds none of them.

- Operations: teams.listImportTemplates
- Catalog: TEAM-003, TEAM-007
- Test: `tests/integration/teams/responsibilities/responsibilities.test.mts`: `INV-setup-catalog the setup dialog's catalog lists each ministry's lines as its offer does, stores nothing and leaves the template list alone`
- Browser, presence proof only (the control is there; the tests prove the outcome), from state populated:

```bash
agent-browser find role button click --name "Set up from templates" --exact
agent-browser wait --load networkidle
agent-browser find role heading text --name "Set up ministries" --exact
agent-browser wait --fn "((x,l=[])=>/json/.test(document.contentType)?(JSON.parse(document.body.firstChild.textContent,(k,v)=>(v===Object(v)||l.push(String(v)),v)),l.includes(x)):[...document.querySelectorAll('body *')].some(e=>e.checkVisibility()&&e.innerText?.trim()===x))(\"Responsibilities are listed here to read. Setup does not add them. Choose them afterwards on the Responsibilities tab of each ministry.\")"
```

#### teams.list#organization-view

Organization view draws the teams as a chart that downloads as SVG or PDF.

- Operations: teams.orgChart
- Catalog: TEAM-012
- Cases: TARGET-TEAM-012
- Test: `tests/integration/teams/teams.test.mts`: `AC:TARGET-TEAM-012 the org chart and its PDF use the same wrapped lines`
- Test: `tests/integration/teams/teams.test.mts`: `AC:TARGET-TEAM-012 a chart of 60 ministries fits every line inside the PDF pages and the SVG`
- Browser, behavior proof (acts and checks the result), from state populated:

```bash
agent-browser find role radio click --name "Organization view" --exact
agent-browser wait --load networkidle
agent-browser wait --url "**/ministries?view=chart"
agent-browser find role region text --name "Organization view" --exact
agent-browser find role button text --name "Download PDF" --exact
! agent-browser find role region text --name "Current ministries" --exact
```

### teams.ministry

One ministry: its roles and who fills them, responsibilities, people, training, history, leader, team meetings, and the documents and templates that belong to it.

- Routes: `/ministries/[teamId]`
- Personas: `owner` write, `admin` write, `member` read
- Catalog: TEAM-001, TEAM-004, TEAM-005

Reach:

- From teams.list as `owner`:

```bash
agent-browser find role link click --name "Worship"
agent-browser wait --load networkidle
agent-browser wait --url "**/ministries/*"
```

- Link `/ministries/{teamId}` where `{teamId}` is the id in a ministry row's link

States:

- **worship**: heading containing "Worship"; tab containing "Roles"; button "More actions"; button "Add role". As `owner`, on the QA seed:

```bash
agent-browser open "$ORIGIN/ministries"
agent-browser wait --load networkidle
agent-browser find role link click --name "Worship"
agent-browser wait --load networkidle
agent-browser wait --url "**/ministries/*"
agent-browser find role heading text --name "Worship"
agent-browser find role tab text --name "Roles"
agent-browser find role button text --name "More actions" --exact
agent-browser find role button text --name "Add role" --exact
```

- **kids**: heading containing "Kids"; heading "No roles yet"; button "Add role". As `owner`, on the QA seed:

```bash
agent-browser open "$ORIGIN/ministries"
agent-browser wait --load networkidle
agent-browser find role link click --name "Kids"
agent-browser wait --load networkidle
agent-browser wait --url "**/ministries/*"
agent-browser find role heading text --name "Kids"
agent-browser find role heading text --name "No roles yet" --exact
agent-browser find role button text --name "Add role" --exact
```

- **not-found** (`not-found.tsx`): heading "This ministry is not here"; link "Ministries". As `owner`, on the QA seed:

```bash
agent-browser open "$ORIGIN/ministries/00000000-0000-4000-8000-000000000000"
agent-browser wait --load networkidle
agent-browser find role heading text --name "This ministry is not here" --exact
agent-browser find role link text --name "Ministries" --exact
```

- **error** (`error.tsx`): heading "We could not load ministries". Not scripted: renders only when the page throws while rendering.

#### teams.ministry#add-role

Add role, then New blank role, adds a role the ministry can fill.

- Operations: teams.createRole
- Catalog: TEAM-005
- Cases: TARGET-TEAM-005
- Test: `tests/integration/teams/teams.test.mts`: `AC:TARGET-TEAM-005 AC:TARGET-TEAM-006 AC:GAP-TEAM-014 AC:TARGET-TEAM-014 a role has one live person, and lists hide safety fields`
- Browser, behavior proof (acts and checks the result), from state kids:

```bash
agent-browser find role button click --name "Add role" --exact
agent-browser wait --load networkidle
agent-browser find role menuitem click --name "New blank role" --exact
agent-browser wait --load networkidle
agent-browser find label "Name" fill "Map greeter"
agent-browser find role button click --name "Add role" --exact
agent-browser wait --load networkidle
agent-browser find role button text --name "Map greeter"
! agent-browser find role heading text --name "No roles yet" --exact
```

#### teams.ministry#playbook-responsibility

A role's Playbook responsibility ties it to one of the eight Playbook ministry responsibilities, and the role row names it.

- Operations: teams.createRole, teams.editRole
- Catalog: TEAM-005
- Test: `tests/integration/teams/role-responsibility.test.mts`: `a hand-made role stores, changes and clears its Playbook responsibility, and each change is audited`
- Browser, presence proof only (the control is there; the tests prove the outcome), from state kids:

```bash
agent-browser find role button click --name "Add role" --exact
agent-browser wait --load networkidle
agent-browser find role menuitem click --name "New blank role" --exact
agent-browser wait --load networkidle
agent-browser find role combobox text --name "Playbook responsibility"
```

#### teams.ministry#ministry-documents

The Documents card links the templates mapped to the ministry and the church documents made from them, and the full libraries.

- Operations: documents.templates.contextual
- Catalog: DOC-001
- Cases: CASE-DOC-001
- Test: `tests/integration/documents/ministry-documents.test.mts`: `INV-tenancy: a ministry lists only its own church's live documents made from its templates`
- Test: `tests/integration/documents/ministry-documents.test.mts`: `AC:CASE-DOC-001 a renamed ministry keeps its templates, and a ministry the church made with a predefined name gets none`
- Browser, behavior proof (acts and checks the result), from state worship:

```bash
agent-browser find role link click --name "Church documents" --exact
agent-browser wait --load networkidle
agent-browser wait --url "**/documents/church"
agent-browser find role heading text --name "Church documents" --exact
```

#### teams.ministry#appoint-leader

Appoint leader names the ministry's leader from the church's people.

- Operations: teams.appointLeader
- Catalog: TEAM-004
- Cases: TARGET-TEAM-004
- Test: `tests/integration/teams/ministry.test.mts`: `AC:TARGET-TEAM-004 turning leadership on a role fills an empty leader from its occupant and never replaces one`
- Browser, presence proof only (the control is there; the tests prove the outcome), from state worship:

```bash
agent-browser find role button click --name "More actions" --exact
agent-browser wait --load networkidle
agent-browser find role menuitem click --name "Appoint leader" --exact
agent-browser wait --load networkidle
agent-browser find role heading text --name "Appoint a leader for"
agent-browser find role button text --name "Cancel" --exact
```
