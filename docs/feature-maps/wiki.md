# Feature map: wiki

Generated from [`apps/web/src/features/wiki/feature-map.json`](../../apps/web/src/features/wiki/feature-map.json) by `node tools/ci/feature-maps.ts --write`. Do not edit by hand.
Personas, sign-in and what the checker cannot catch: [README](README.md).

```mermaid
flowchart LR
  rail(["rail"])
  s0_link1(["link /wiki/{slug}"])
  s0["wiki.reader<br/>/wiki/[[...slug]]"]
  rail -- "Wiki" --> s0
  s0_link1 --> s0
  s0 -.- s0_st0(("home"))
  s0 -.- s0_st1(("unavailable"))
  s0 -.- s0_st2(("account"))
  s0 -.- s0_st3(("signed-out"))
  s0 -.- s0_st4(("load-failed (manual)"))
  s0 -.- s0_st5(("no-church"))
  s0 --- s0_b0["search<br/>tests + cases + browser behavior"]
  s0 --- s0_b1["progress<br/>tests"]
  s0 --- s0_b2["foundations-first<br/>tests"]
  s0 --- s0_b3["phone-layout<br/>tests"]
  s1["wiki.article<br/>no page"]
  s0 -- "link containing #quot;Grace Fellowship (QA)#quot;" --> s1
  s1 -.- s1_st0(("article"))
  s1 -.- s1_st1(("suggested"))
  s1 --- s1_b0["rate<br/>tests + cases + browser behavior"]
  s1 --- s1_b1["export<br/>tests + cases + browser presence"]
  s1 --- s1_b2["versions<br/>tests + cases"]
  s1 --- s1_b3["default-source<br/>tests"]
  s1 --- s1_b4["bookmark<br/>tests + browser behavior"]
  s1 --- s1_b5["suggested-tasks<br/>tests + cases + browser behavior"]
```

## Surfaces

### wiki.reader

The Playbook wiki: a home with what to read next, search, and every article's address.

- Routes: `/wiki/[[...slug]]`
- Endpoints: `/api/wiki/progress`, `/api/wiki/read`
- Personas: `owner` write, `eastOwner` write, `admin` write, `member` write, `resident` write, `signup` none, `triage` write, `visitor` none, `discovery` read
- Catalog: WIKI-001, WIKI-002, WIKI-003, WIKI-004, WIKI-011

Reach:

- Rail "Wiki" for `owner`, `eastOwner`, `admin`, `member`, `resident`, `triage`, `discovery`
- Link `/wiki/{slug}` where `{slug}` is an article's path, as in its link in the wiki's navigation

States:

- **home**: heading "Continue reading"; heading "Recent"; link containing "Updated since you read it". As `owner`, on the QA seed:

```bash
agent-browser open "$ORIGIN/wiki"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Continue reading" --exact
agent-browser find role heading text --name "Recent" --exact
agent-browser find role link text --name "Updated since you read it"
```

- **unavailable**: heading "This article is not available". As `owner`, on the QA seed:

```bash
agent-browser open "$ORIGIN/wiki/no-such-article"
agent-browser wait --load networkidle
agent-browser find role heading text --name "This article is not available" --exact
```

- **account**: heading "Suggested". As `triage`, on the QA seed:

```bash
agent-browser open "$ORIGIN/wiki"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Suggested" --exact
```

- **signed-out**: URL `/signin?returnTo=%2Fwiki`. As `visitor`, on the QA seed:

```bash
agent-browser open "$ORIGIN/wiki"
agent-browser wait --load networkidle
agent-browser wait --url "**/signin?returnTo=%2Fwiki"
```

- **load-failed**: heading "We could not load the wiki". Not scripted: renders only when the wiki read fails on the server.
- **no-church**: URL `/signin?returnTo=%2Fwiki`. As `signup`, on the QA seed:

```bash
agent-browser open "$ORIGIN/wiki"
agent-browser wait --load networkidle
agent-browser wait --url "**/signin?returnTo=%2Fwiki"
```

#### wiki.reader#search

Search finds articles by their words: a second query drops the church version the first one found.

- Operations: wiki.search
- Catalog: WIKI-003
- Cases: CASE-WIKI-003
- Test: `tests/integration/wiki/wiki.test.mts`: `AC:CASE-WIKI-003 search finds an organization article by the word its last edit wrote, not the word it replaced`
- Test: `tests/integration/wiki/wiki.test.mts`: `BUG-63e46c879 AC:CASE-WIKI-003 search snippets are plain whole words with each match in <b>`
- Browser, behavior proof (acts and checks the result), from state home:

```bash
agent-browser find role searchbox click --name "Search the wiki" --exact
agent-browser wait --load networkidle
agent-browser find label "Search words" fill "cash"
agent-browser press Enter
agent-browser wait --load networkidle
agent-browser find role option text --name "Grace Fellowship (QA)"
agent-browser find label "Search words" fill "Designated"
agent-browser press Enter
agent-browser wait --load networkidle
agent-browser find role option text --name "Designated"
! agent-browser find role option text --name "Grace Fellowship (QA)"
```

#### wiki.reader#progress

Reading records progress; the home resumes it and marks an article changed since it was read.

- Operations: wiki.reading.updateProgress, wiki.reading.recordView
- Catalog: WIKI-004
- Test: `tests/integration/wiki/wiki.test.mts`: `two tabs write progress and views from stale revisions without a conflict; bookmark still works`

#### wiki.reader#foundations-first

A Discovery planter's article list starts with the six Foundation articles in Foundation order, then the rest of the phase.

- Operations: wiki.navigation
- Catalog: WIKI-002
- Test: `tests/integration/wiki/discovery-suggestions.test.mts`: `a Discovery planter's article list starts with the six foundations in foundations order, then the rest of the phase`

#### wiki.reader#phone-layout

On a phone the article's text starts on the first screen: On this page is one closed button that opens the headings, choosing a heading jumps there and closes the list, and the source bar is the Source menu alone, with Published and the tags inside the menu.

- No operation: layout only: the reader shows headings and sources it already read
- Catalog: WIKI-002
- Test: `tests/unit/wiki/contents-toggle.test.mts`: `the phone contents start as one closed On this page button that names the list it controls`
- Test: `tests/unit/wiki/contents-toggle.test.mts`: `pressing On this page opens the article's headings below it and pressing it again closes them`
- Test: `tests/unit/wiki/contents-toggle.test.mts`: `choosing a heading closes the list before the page jumps, so the section lands in view`

### wiki.article

One article: versions and order, rating, bookmark, print, PDF, suggested tasks.

- Routes: none
- Endpoints: `/api/wiki/pdf`
- Personas: `owner` write, `admin` write, `member` write, `resident` write, `triage` write
- Catalog: WIKI-001, WIKI-005, WIKI-006, WIKI-007

Reach:

- From wiki.reader as `owner`:

```bash
agent-browser find role link click --name "Grace Fellowship (QA)"
agent-browser wait --load networkidle
agent-browser wait --url "**/wiki/*"
```

States:

- **article**: heading containing "Grace Fellowship (QA)"; button "Download PDF"; button "Helpful". As `owner`, on the QA seed:

```bash
agent-browser open "$ORIGIN/wiki"
agent-browser wait --load networkidle
agent-browser find role link click --name "Grace Fellowship (QA)"
agent-browser wait --load networkidle
agent-browser wait --url "**/wiki/*"
agent-browser find role heading text --name "Grace Fellowship (QA)"
agent-browser find role button text --name "Download PDF" --exact
agent-browser find role button text --name "Helpful" --exact
```

- **suggested**: heading "Suggested tasks"; button containing "Add to my tasks". As `owner`, on the QA seed:

```bash
agent-browser open "$ORIGIN/wiki/discovery/is-church-planting-your-calling"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Suggested tasks" --exact
agent-browser find role button text --name "Add to my tasks"
```

#### wiki.article#rate

One rating per reader; without a church seat it is personal, not a church vote.

- Operations: wiki.feedback.setMine, wiki.feedback.getMine
- Catalog: WIKI-006
- Cases: CASE-WIKI-006
- Test: `tests/integration/wiki/wiki.test.mts`: `AC:CASE-WIKI-006 INV-tenancy: a rating without a church seat is its reader's alone`
- Browser, behavior proof (acts and checks the result), from state article:

```bash
agent-browser find role button click --name "Helpful" --exact
agent-browser wait --load networkidle
agent-browser wait --fn "((x,l=[])=>/json/.test(document.contentType)?(JSON.parse(document.body.firstChild.textContent,(k,v)=>(v===Object(v)||l.push(String(v)),v)),l.includes(x)):[...document.querySelectorAll('body *')].some(e=>e.checkVisibility()&&e.innerText?.trim()===x))(\"Marked as helpful.\")"
```

#### wiki.article#export

Print and Download PDF render the visible text, diagrams as text, code verbatim, a human credit.

- Operations: wiki.article.exportPdf
- Catalog: WIKI-007
- Cases: CASE-WIKI-007
- Test: `tests/integration/wiki/wiki.test.mts`: `AC:CASE-WIKI-007 PDF and print export render diagrams as text and code fences verbatim in Courier`
- Test: `tests/integration/wiki/wiki.test.mts`: `AC:CASE-WIKI-007 the export footer shows a human credit and never a source path or digest`
- Browser, presence proof only (the control is there; the tests prove the outcome), from state article:

```bash
agent-browser find role button text --name "Download PDF" --exact
agent-browser find role button text --name "Print" --exact
```

#### wiki.article#versions

Churches and networks sharing the wiki publish their own versions; the reader picks which comes first.

- Operations: wiki.setSourceOrder
- Catalog: WIKI-001
- Cases: CASE-WIKI-001
- Test: `tests/integration/wiki/wiki.test.mts`: `AC:CASE-WIKI-001 organization draft edit and hide keep every prior revision`
- Test: `tests/unit/wiki/preferred-source.test.mts`: `INV-wiki-prefer-head: setting church C preferred stores C, A, B and leaves the networks as they were`

#### wiki.article#default-source

A reader's own default wiki source opens each article that has its copy, a line names it when the article falls back, and Back to your default returns to it; other readers keep the church plant's order.

- Operations: wiki.setDefaultSource
- Catalog: WIKI-001
- Test: `tests/unit/wiki/default-source.test.mts`: `INV-wiki-default-source: an article opens on the default only when that Source has a published copy`
- Test: `tests/unit/wiki/default-source.test.mts`: `INV-wiki-default-source: a named Source still marks the default when the article has its copy`
- Test: `tests/unit/wiki/source-bar.test.mts`: `INV-wiki-default-source: the bar tags the reader's default and returns to it after a switch`
- Test: `tests/unit/wiki/source-bar.test.mts`: `INV-wiki-default-source: the fallback line shows only while the reader is on the Source their default fell back to`
- Test: `tests/integration/wiki/default-source.test.mts`: `INV-wiki-default-source: a seat saves its own default among Everyfield and the organizations sharing Wiki, refusals store nothing, and the plant's order is untouched`

#### wiki.article#bookmark

Bookmark keeps an article in Bookmarks; Remove bookmark takes it out.

- Operations: wiki.bookmarks.set
- Catalog: WIKI-005
- Test: `tests/integration/wiki/wiki.test.mts`: `two tabs write progress and views from stale revisions without a conflict; bookmark still works`
- Browser, behavior proof (acts and checks the result), from state article:

```bash
agent-browser find role button click --name "Bookmark" --exact
agent-browser wait --load networkidle
agent-browser find role button text --name "Remove bookmark" --exact
```

#### wiki.article#suggested-tasks

Adds the shown version's suggested steps to Tasks, never twice.

- Operations: tasks.addSteps, tasks.readStepStates, tasks.readStepOrigin, tasks.readArticleSteps
- Catalog: TSK-009
- Cases: TARGET-TSK-009
- Test: `tests/integration/tasks/suggested-steps.test.mts`: `AC:TARGET-TSK-009 INV-idempotency an Owner or Admin adds one step: an undated task for themselves with its subtasks underneath, and a retry, a second click or two clicks at once add nothing more`
- Browser, behavior proof (acts and checks the result), from state suggested:

```bash
agent-browser find role button click --name "Add to my tasks"
agent-browser wait --load networkidle
agent-browser wait --fn "((x,l=[])=>/json/.test(document.contentType)?(JSON.parse(document.body.firstChild.textContent,(k,v)=>(v===Object(v)||l.push(String(v)),v)),l.includes(x)):[...document.querySelectorAll('body *')].some(e=>e.checkVisibility()&&e.innerText?.trim()===x))(\"Added to your tasks.\")"
```
