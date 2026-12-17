# Feature map: intelligence

Generated from [`apps/web/src/features/intelligence/feature-map.json`](../../apps/web/src/features/intelligence/feature-map.json) by `node tools/ci/feature-maps.ts --write`. Do not edit by hand.
Personas, sign-in and what the checker cannot catch: [README](README.md).

```mermaid
flowchart LR
  rail(["rail"])
  s3_link1(["link /me/check-in"])
  s0["intelligence.assessment<br/>/intelligence"]
  rail -- "Plant Intelligence" --> s0
  s0 -.- s0_st0(("cold-start"))
  s0 -.- s0_st1(("out-of-date (manual)"))
  s0 -.- s0_st2(("member"))
  s0 -.- s0_st3(("signed-out"))
  s0 -.- s0_st4(("loading (manual)"))
  s0 -.- s0_st5(("locked"))
  s0 --- s0_b0["out-of-date<br/>tests"]
  s0 --- s0_b1["cold-start-guidance<br/>tests + cases + browser presence"]
  s1["intelligence.trends<br/>/intelligence/trends"]
  s0 -- "link #quot;Trends#quot;" --> s1
  s1 -.- s1_st0(("empty"))
  s1 -.- s1_st1(("loading (manual)"))
  s1 -.- s1_st2(("loading-intelligence (manual)"))
  s1 --- s1_b0["history<br/>tests"]
  s1 --- s1_b1["alerts<br/>tests"]
  s2["intelligence.attestations<br/>/intelligence/attestations"]
  s0 -- "link containing #quot;Attestations#quot;" --> s2
  s2 -.- s2_st0(("unanswered"))
  s2 -.- s2_st1(("loading (manual)"))
  s2 -.- s2_st2(("loading-intelligence (manual)"))
  s2 --- s2_b0["answer<br/>tests + browser behavior"]
  s3["intelligence.check-in<br/>/me/check-in"]
  s0 -- "button containing #quot;account menu#quot;, then menuitem containing #quot;My weekly check-in#quot;" --> s3
  s3_link1 --> s3
  s3 -.- s3_st0(("this-week"))
  s3 -.- s3_st1(("member"))
  s3 -.- s3_st2(("loading (manual)"))
  s3 --- s3_b0["save-week<br/>tests + browser behavior"]
```

## Surfaces

### intelligence.assessment

Plant Intelligence: the church's latest assessment, marked when records changed since, or what to record first while none is prepared.

- Routes: `/intelligence`
- Personas: `owner` write, `eastOwner` write, `admin` write, `member` none, `visitor` none, `discovery` read, `resident` read
- Catalog: PI-021, PI-024, PI-025, PI-034, PI-037

Reach:

- Rail "Plant Intelligence" for `owner`, `eastOwner`, `admin`, `discovery`, `resident`

States:

- **cold-start**: region "Next steps from your records"; link "Trends". As `owner`, on the QA seed:

```bash
agent-browser open "$ORIGIN/intelligence"
agent-browser wait --load networkidle
agent-browser find role region text --name "Next steps from your records" --exact
agent-browser find role link text --name "Trends" --exact
```

- **out-of-date**: text "This assessment is out of date"; button "Refresh". Not scripted: prepare an assessment with the scheduled tick, then change a record it used, such as a commitment.
- **member**: heading "Plant Intelligence is for Owners and Admins". As `member`, on the QA seed:

```bash
agent-browser open "$ORIGIN/intelligence"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Plant Intelligence is for Owners and Admins" --exact
```

- **signed-out**: URL `/signin?returnTo=%2Fintelligence`. As `visitor`, on the QA seed:

```bash
agent-browser open "$ORIGIN/intelligence"
agent-browser wait --load networkidle
agent-browser wait --url "**/signin?returnTo=%2Fintelligence"
```

- **loading** (`loading.tsx`): text "Loading Plant Intelligence". Not scripted: shows only while the server renders the page.
- **locked**: heading "Plant Intelligence opens when you start your church"; link "Start a church". As `discovery`, on the QA seed:

```bash
agent-browser open "$ORIGIN/intelligence"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Plant Intelligence opens when you start your church" --exact
agent-browser find role link text --name "Start a church" --exact
```

#### intelligence.assessment#out-of-date

The About card names the records that mark it out of date; a change to one marks it out of date with a Refresh button, and other edits leave it fresh; Refresh shows that a new assessment is being prepared and queues one run.

- Operations: intelligence.requestRefresh
- Catalog: PI-021, PI-037
- Test: `tests/integration/intelligence/freshness.test.mts`: `INV-freshness: an attendance mark, a commitment stage move, an imported person's commitment, a correction, a merge and a removal each mark the assessment out of date before any new run`
- Test: `tests/integration/intelligence/freshness.test.mts`: `INV-freshness: a new contact, a Prospect-to-Attendee move, a later Vision Meeting and a notes edit leave it fresh; a sooner Vision Meeting or the contact's commitment marks it`
- Test: `tests/integration/intelligence/orchestration.test.mts`: `an Owner's or Admin's fresh-assessment request reads being prepared and then the new assessment; a repeated id queues one run; a Member is refused and nothing is queued`

#### intelligence.assessment#cold-start-guidance

With no assessment yet, the page lists next steps from the church's own records, each a link to where to record it.

- Operations: intelligence.readColdStartGuidance
- Catalog: PI-034
- Cases: PI-CASE-025
- Test: `tests/unit/intelligence/assessment-model.test.mjs`: `AC:PI-CASE-025 cold start says not prepared, on its way or couldn't be prepared, never a result`
- Browser, presence proof only (the control is there; the tests prove the outcome), from state cold-start:

```bash
agent-browser find role region text --name "Next steps from your records" --exact
```

### intelligence.trends

Trends: the latest twelve complete assessments, newest first.

- Routes: `/intelligence/trends`
- Personas: `owner` read, `admin` read, `member` none
- Catalog: PI-029

Reach:

- From intelligence.assessment as `owner`:

```bash
agent-browser find role link click --name "Trends" --exact
agent-browser wait --load networkidle
agent-browser wait --url "**/intelligence/trends"
```

States:

- **empty**: heading "Trends"; heading "No assessments yet". As `owner`, on the QA seed:

```bash
agent-browser open "$ORIGIN/intelligence/trends"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Trends" --exact
agent-browser find role heading text --name "No assessments yet" --exact
```

- **loading** (`loading.tsx`): text "Loading Plant Intelligence". Not scripted: shows only while the server renders the page.
- **loading-intelligence** (`loading.tsx`): text "Loading Plant Intelligence". Not scripted: the Plant Intelligence loading screen of the parent route.

#### intelligence.trends#history

Trends shows each complete assessment, dated; a fact an older one did not have reads Not measured.

- No operation: intelligence.readAssessmentHistory is implemented under a shorter name (packages/domain/src/intelligence/assessment.ts:409), a name that differs from the catalog id
- Catalog: PI-029
- Test: `tests/integration/intelligence/views.test.mts`: `trends show the latest twelve complete assessments, newest first and dated; a fact an older snapshot did not have reads Not measured, never zero`

#### intelligence.trends#alerts

Each assessment lists the alerts it raised when published, with standing, value and source; one published before alerts were kept says they were not recorded.

- No operation: intelligence.readAssessmentHistory is implemented under a shorter name (packages/domain/src/intelligence/assessment.ts:394), a name that differs from the catalog id
- Catalog: PI-029
- Test: `tests/integration/intelligence/history-alerts.test.mts`: `AC:PI-CASE-020 INV-alerts: a published run stores the alerts its own facts raised with its snapshot, source and formula; a correction and a new run never rewrite them, and a run without stored alerts reads not recorded`

### intelligence.attestations

Attestations: the seven answers only the church can give, dated and with history, and leadership candidates.

- Routes: `/intelligence/attestations`
- Personas: `owner` write, `admin` write, `member` none
- Catalog: PI-014, PI-015

Reach:

- From intelligence.assessment as `owner`:

```bash
agent-browser find role link click --name "Attestations"
agent-browser wait --load networkidle
agent-browser wait --url "**/intelligence/attestations"
```

States:

- **unanswered**: region "Prayer"; text "Answer"; button "Record a candidate"; no button containing "Update". As `owner`, on the QA seed:

```bash
agent-browser open "$ORIGIN/intelligence/attestations"
agent-browser wait --load networkidle
agent-browser find role region text --name "Prayer" --exact
agent-browser wait --fn "((x,l=[])=>/json/.test(document.contentType)?(JSON.parse(document.body.firstChild.textContent,(k,v)=>(v===Object(v)||l.push(String(v)),v)),l.includes(x)):[...document.querySelectorAll('body *')].some(e=>e.checkVisibility()&&e.innerText?.trim()===x))(\"Answer\")"
agent-browser find role button text --name "Record a candidate" --exact
! agent-browser find role button text --name "Update"
```

- **loading** (`loading.tsx`): text "Loading the attestations". Not scripted: shows only while the server renders the page.
- **loading-intelligence** (`loading.tsx`): text "Loading Plant Intelligence". Not scripted: the Plant Intelligence loading screen of the parent route.

#### intelligence.attestations#answer

Answering a signal saves a dated statement; the signal then offers Update.

- Operations: signals.attest
- Catalog: PI-015
- Test: `tests/integration/intelligence/signals.test.mts`: `AC:PI-015 AC:REQ-KNOW-050 a signal is answered with its name and date; detail and reference are never required; a retry replays`
- Browser, behavior proof (acts and checks the result), from state unanswered:

```bash
agent-browser find text "Answer" click --exact
agent-browser wait --load networkidle
agent-browser find role radio click --name "Yes" --exact
agent-browser wait --load networkidle
agent-browser find role button click --name "Save answer" --exact
agent-browser wait --load networkidle
agent-browser find role button text --name "Update"
agent-browser wait --text "Answer saved."
```

### intelligence.check-in

My weekly check-in: four private answers each week, only the author sees them, with a twelve-week strip to correct.

- Routes: `/me/check-in`
- Endpoints: `/me/check-in/read`
- Personas: `owner` write, `admin` write, `member` none
- Catalog: PI-038, PI-039, PI-040, PI-041

Reach:

- From intelligence.assessment as `owner`:

```bash
agent-browser find role button click --name "account menu"
agent-browser wait --load networkidle
agent-browser find role menuitem click --name "My weekly check-in"
agent-browser wait --load networkidle
agent-browser wait --url "**/me/check-in"
```

- Link `/me/check-in`

States:

- **this-week**: heading "This week"; radiogroup "Spiritually"; button "Save check-in"; heading "Your last 12 weeks". As `owner`, on the QA seed:

```bash
agent-browser open "$ORIGIN/me/check-in"
agent-browser wait --load networkidle
agent-browser find role heading text --name "This week" --exact
agent-browser find role radiogroup text --name "Spiritually" --exact
agent-browser find role button text --name "Save check-in" --exact
agent-browser find role heading text --name "Your last 12 weeks" --exact
```

- **member**: heading "The weekly check-in is for Owners and Admins". As `member`, on the QA seed:

```bash
agent-browser open "$ORIGIN/me/check-in"
agent-browser wait --load networkidle
agent-browser find role heading text --name "The weekly check-in is for Owners and Admins" --exact
```

- **loading** (`loading.tsx`): text "Loading your check-in". Not scripted: shows only while the server renders the page.

#### intelligence.check-in#save-week

Saving four answers records this week, which then offers a correction in the strip.

- Operations: privateCare.save
- Catalog: PI-038, PI-041
- Test: `tests/integration/intelligence/care.test.mts`: `AC:B03-024 AC:PI-CARE-001 a save changes this week only, a same answer adds nothing and a key replays`
- Test: `tests/integration/intelligence/care.test.mts`: `AC:B03-026 a correction keeps the week, its zone and author and the earlier answer`
- Browser, behavior proof (acts and checks the result), from state this-week:

```bash
agent-browser find role radio click --name "Steady" --exact
agent-browser wait --load networkidle
agent-browser press Tab
agent-browser wait --load networkidle
agent-browser press Space
agent-browser wait --load networkidle
agent-browser press Tab
agent-browser wait --load networkidle
agent-browser press Space
agent-browser wait --load networkidle
agent-browser press Tab
agent-browser wait --load networkidle
agent-browser press Space
agent-browser wait --load networkidle
agent-browser find label "A note for yourself" fill "Map week note"
agent-browser find role button click --name "Save check-in" --exact
agent-browser wait --load networkidle
agent-browser wait --text "Saved"
agent-browser find role button text --name "Correct the week of"
```
