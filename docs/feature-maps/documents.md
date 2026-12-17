# Feature map: documents

Generated from [`apps/web/src/features/documents/feature-map.json`](../../apps/web/src/features/documents/feature-map.json) by `node tools/ci/feature-maps.ts --write`. Do not edit by hand.
Personas, sign-in and what the checker cannot catch: [README](README.md).

```mermaid
flowchart LR
  rail(["rail"])
  s4_link1(["link /documents/church/{documentId}"])
  s7_link0(["link /design/documents/templates"])
  s0["documents.library<br/>/documents"]
  rail -- "Documents" --> s0
  s0 -.- s0_st0(("templates"))
  s0 -.- s0_st1(("account"))
  s0 -.- s0_st2(("signed-out"))
  s0 -.- s0_st3(("loading (manual)"))
  s0 -.- s0_st4(("error (manual)"))
  s0 --- s0_b0["save-for-church<br/>tests + cases + browser behavior"]
  s0 --- s0_b1["use-for-church<br/>tests + cases + browser behavior"]
  s0 --- s0_b2["filter<br/>tests + cases + browser behavior"]
  s1["documents.meeting-print<br/>no page"]
  s0 -- "button #quot;Vision Meeting Agenda#quot;" --> s1
  s1 -.- s1_st0(("picked"))
  s1 --- s1_b0["meeting-picker<br/>tests + cases + browser presence"]
  s2["documents.church-library<br/>/documents/church /documents/church/archived"]
  s0 -- "link #quot;Church documents#quot;" --> s2
  s2 -.- s2_st0(("library"))
  s2 -.- s2_st1(("empty"))
  s2 -.- s2_st2(("archived-empty"))
  s2 -.- s2_st3(("member-archived"))
  s2 -.- s2_st4(("no-seat"))
  s2 -.- s2_st5(("archived (setup)"))
  s2 -.- s2_st6(("loading (manual)"))
  s2 -.- s2_st7(("loading-documents (manual)"))
  s2 -.- s2_st8(("error (manual)"))
  s2 --- s2_b0["new-from-template<br/>tests + cases + browser behavior"]
  s2 --- s2_b1["restore<br/>tests + browser behavior"]
  s3["documents.church-upload<br/>no page"]
  s2 -- "button #quot;Upload a file#quot;" --> s3
  s3 -.- s3_st0(("button"))
  s3 --- s3_b0["upload<br/>tests + browser presence"]
  s4["documents.church-document<br/>/documents/church/[documentId]"]
  s2 -- "link containing #quot;Bylaws#quot;" --> s4
  s4_link1 --> s4
  s4 -.- s4_st0(("bylaws (setup)"))
  s4 -.- s4_st1(("loading (manual)"))
  s4 -.- s4_st2(("loading-documents (manual)"))
  s4 -.- s4_st3(("error (manual)"))
  s4 --- s4_b0["save<br/>tests + browser presence"]
  s4 --- s4_b1["archive<br/>tests + browser behavior"]
  s4 --- s4_b2["export<br/>tests + cases + browser presence"]
  s5["documents.written<br/>/documents/written/[documentId]"]
  s0 -- "link #quot;New document#quot;" --> s5
  s0 -- "link #quot;QA welcome letter#quot;" --> s5
  s5 -.- s5_st0(("new"))
  s5 -.- s5_st1(("loading (manual)"))
  s5 -.- s5_st2(("loading-documents (manual)"))
  s5 -.- s5_st3(("error (manual)"))
  s5 --- s5_b0["write-and-save<br/>tests + cases + browser behavior"]
  s5 --- s5_b1["import<br/>tests + cases + browser presence"]
  s6["documents.written-own<br/>no page"]
  s0 -- "link #quot;Notes on my calling#quot;" --> s6
  s6 -.- s6_st0(("own"))
  s6 --- s6_b0["preview-own<br/>tests + browser behavior"]
  s6 --- s6_b1["download-own<br/>tests + browser presence"]
  s6 --- s6_b2["versions-own<br/>tests + browser behavior"]
  s7["documents.template-picker-preview<br/>/design/documents/templates"]
  s7_link0 --> s7
  s7 -.- s7_st0(("picker"))
```

## Surfaces

### documents.library

Documents: fill a template and download or save it, and open what was written for the church or for you.

- Routes: `/documents`
- Endpoints: `/documents/files/[documentId]`, `/documents/preview`, `/documents/read`
- Personas: `owner` write, `eastOwner` write, `admin` write, `member` write, `resident` write, `signup` none, `triage` write, `visitor` none, `discovery` write
- Catalog: DOC-001, DOC-002, DOC-003, DOC-016

Reach:

- Rail "Documents" for `owner`, `eastOwner`, `admin`, `member`, `resident`, `triage`, `discovery`

States:

- **templates**: text containing "QA welcome letter"; button "Save for your church"; link "QA welcome letter"; link "Church documents". As `owner`, on the QA seed:

```bash
agent-browser open "$ORIGIN/documents"
agent-browser wait --load networkidle
agent-browser wait --text "QA welcome letter"
agent-browser find role button text --name "Save for your church" --exact
agent-browser find role link text --name "QA welcome letter" --exact
agent-browser find role link text --name "Church documents" --exact
```

- **account**: text containing "Your documents"; link "New document"; no button "Save for your church"; no link "Church documents". As `resident`, on the QA seed:

```bash
agent-browser open "$ORIGIN/documents"
agent-browser wait --load networkidle
agent-browser wait --text "Your documents"
agent-browser find role link text --name "New document" --exact
! agent-browser find role button text --name "Save for your church" --exact
! agent-browser find role link text --name "Church documents" --exact
```

- **signed-out**: URL `/signin?returnTo=%2Fdocuments`. As `visitor`, on the QA seed:

```bash
agent-browser open "$ORIGIN/documents"
agent-browser wait --load networkidle
agent-browser wait --url "**/signin?returnTo=%2Fdocuments"
```

- **loading** (`loading.tsx`): text "Loading documents". Not scripted: shows only while the server renders the page.
- **error** (`error.tsx`): heading "We could not load documents"; button "Try again". Not scripted: renders only when the page throws while rendering.

#### documents.library#save-for-church

Save for your church keeps the filled template as a saved file in Saved for your church.

- Operations: documents.generate
- Catalog: DOC-002, DOC-003
- Cases: CASE-DOC-003
- Test: `tests/integration/documents/church.test.mts`: `AC:DOC-003 Save for your church makes one saved file of each text template and no Church Document`
- Test: `tests/integration/documents/owned.test.mts`: `AC:CASE-DOC-003 AC:CASE-DOC-015 AC:PROVIDER48-002 AC:PROVIDER48-003 AC:TEN-004 saved renders match the preview and keep a private key`
- Browser, behavior proof (acts and checks the result), from state templates:

```bash
agent-browser find role button click --name "Save for your church" --exact
agent-browser wait --load networkidle
agent-browser wait --fn "!document.body.innerText.includes(\"Nothing saved for your church yet.\")"
agent-browser wait --text "for your church."
```

#### documents.library#use-for-church

Use for this church copies one of your own documents, including one written in Discovery before you started the church, into the church as a new document; the original stays private in Your documents. No other seat can copy, find or export that original.

- Operations: documents.useForChurch, documents.listOwned
- Catalog: DOC-016
- Cases: CASE-DOC-016
- Test: `tests/integration/documents/discovery.test.mts`: `INV-tenancy AC:CASE-DOC-016: after a Discovery planter starts a church, Use for this church copies one Discovery document and leaves the original private`
- Test: `tests/integration/target/wp-056/roles-discovery.test.mts`: `INV-roles AC:CASE-DOC-016: after a Discovery planter starts a church, the church's Member finds none of the planter's Discovery documents in any search, Evry read or count`
- Test: `tests/integration/target/wp-056/roles-discovery.test.mts`: `INV-roles AC:CASE-DOC-016: after a Discovery planter starts a church, the sending director finds none of the planter's Discovery documents in any search, Evry read or count`
- Test: `tests/integration/target/wp-056/roles-discovery.test.mts`: `INV-roles AC:CASE-DOC-016: after a Discovery planter starts a church, no export the church's Member can run carries the planter's Discovery documents, and one that names them is refused`
- Test: `tests/integration/target/wp-056/roles-discovery.test.mts`: `INV-roles AC:CASE-DOC-016: after a Discovery planter starts a church, no export the sending director can run carries the planter's Discovery documents, and one that names them is refused`
- Browser, behavior proof (acts and checks the result), from state templates:

```bash
agent-browser find role button click --name "Use for this church" --exact
agent-browser wait --load networkidle
agent-browser wait --text "The original stays in Your documents"
```

#### documents.library#filter

The Category choice narrows the template list to that kind of template; Administrative keeps Bylaws and Budget Worksheet and drops the Vision meeting templates. The narrowing runs in the page, and no test covers it; the test proves the list it narrows.

- Operations: documents.templates.list
- Catalog: DOC-001
- Cases: CASE-DOC-001
- Test: `tests/integration/documents/documents.test.mts`: `AC:CASE-DOC-001 the library lists 13 templates and 13 formats, and a retired id does not resolve`
- Browser, behavior proof (acts and checks the result), from state templates:

```bash
agent-browser find role radio click --name "Administrative" --exact
agent-browser wait --load networkidle
agent-browser wait --fn "!document.body.innerText.includes(\"Guest Sign-in Sheet\")"
agent-browser wait --fn "!document.body.innerText.includes(\"Vision Meeting Agenda\")"
agent-browser wait --text "Budget Worksheet"
agent-browser find role button text --name "Bylaws" --exact
agent-browser find role button text --name "Budget Worksheet" --exact
```

### documents.meeting-print

An agenda or guest sign-in sheet on Documents printed for one of the church's meetings, picked in its Meeting choice.

- Routes: none
- Personas: `owner` write, `admin` write, `member` read
- Catalog: DOC-006, DOC-007, DOC-011

Reach:

- From documents.library as `owner`:

```bash
agent-browser find role button click --name "Vision Meeting Agenda" --exact
agent-browser wait --load networkidle
```

States:

- **picked**: combobox "Meeting". As `owner`, on the QA seed:

```bash
agent-browser open "$ORIGIN/documents?template=vision-meeting-agenda"
agent-browser wait --load networkidle
agent-browser find role combobox text --name "Meeting" --exact
```

#### documents.meeting-print#meeting-picker

The Meeting choice lists the church's meetings of that kind, the next upcoming one first, and a blank version. The preview and download print the picked meeting in church time with its zone. With no such meeting, one line says so and the blank version stays.

- Operations: documents.preview
- Catalog: DOC-006, DOC-007, DOC-011
- Cases: CASE-DOC-006, CASE-DOC-007
- Test: `tests/integration/documents/agenda.test.mts`: `AC:DOC-007 AC:DOC-011 AC:CASE-DOC-007 the agenda before and after the spring clock change prints CST, then CDT, at the planned clock time`
- Test: `tests/integration/documents/agenda.test.mts`: `AC:DOC-006 AC:CASE-DOC-006 the guest sign-in sheet for a meeting fills its date, time with zone, number and name`
- Browser, presence proof only (the control is there; the tests prove the outcome), from state picked:

```bash
agent-browser find role combobox text --name "Meeting" --exact
```

### documents.church-library

Church documents: the church plant's own editable copies of templates, the files it uploaded, and the archived ones.

- Routes: `/documents/church`, `/documents/church/archived`
- Personas: `owner` write, `admin` write, `member` read, `resident` none
- Catalog: DOC-022

Reach:

- From documents.library as `owner`:

```bash
agent-browser find role link click --name "Church documents" --exact
agent-browser wait --load networkidle
agent-browser wait --url "**/documents/church"
```

States:

- **library**: heading "Church documents"; button "New from template"; link "Archived documents". As `owner`, on the QA seed:

```bash
agent-browser open "$ORIGIN/documents/church"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Church documents" --exact
agent-browser find role button text --name "New from template" --exact
agent-browser find role link text --name "Archived documents" --exact
```

- **empty**: heading "No church documents yet"; button "New from template". As `owner`, on the QA seed:

```bash
agent-browser open "$ORIGIN/documents/church"
agent-browser wait --load networkidle
agent-browser find role heading text --name "No church documents yet" --exact
agent-browser find role button text --name "New from template" --exact
```

- **archived-empty**: heading "No archived documents"; link "Back to Church documents". As `owner`, on the QA seed:

```bash
agent-browser open "$ORIGIN/documents/church/archived"
agent-browser wait --load networkidle
agent-browser find role heading text --name "No archived documents" --exact
agent-browser find role link text --name "Back to Church documents" --exact
```

- **member-archived**: heading "This page is not available". As `member`, on the QA seed:

```bash
agent-browser open "$ORIGIN/documents/church/archived"
agent-browser wait --load networkidle
agent-browser find role heading text --name "This page is not available" --exact
```

- **no-seat**: heading "Church documents need a church plant seat". As `resident`, on the QA seed:

```bash
agent-browser open "$ORIGIN/documents/church"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Church documents need a church plant seat" --exact
```

- **archived**: heading "Archived documents"; button containing "Restore". As `owner`, after the setup steps below, which create what no seed holds:

```bash
agent-browser open "$ORIGIN/documents/church"
agent-browser wait --load networkidle
agent-browser find role button click --name "New from template" --exact
agent-browser wait --load networkidle
agent-browser find role button click --name "Bylaws"
agent-browser wait --load networkidle
agent-browser wait --url "**/documents/church/*"
agent-browser find role button click --name "Archive" --exact
agent-browser wait --load networkidle
agent-browser find role button click --name "Archive document" --exact
agent-browser wait --load networkidle
agent-browser wait --url "**/documents/church?archived=1"
agent-browser open "$ORIGIN/documents/church/archived"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Archived documents" --exact
agent-browser find role button text --name "Restore"
```

- **loading** (`loading.tsx`): status "Loading". Not scripted: shows only while the server renders the page.
- **loading-documents** (`loading.tsx`): text "Loading documents". Not scripted: the Documents loading screen, shown while a page under /documents renders and no nearer loading screen applies.
- **error** (`error.tsx`): heading "We could not load documents". Not scripted: renders only when the page throws while rendering.

#### documents.church-library#new-from-template

New from template makes the church plant's own editable copy and opens it.

- Operations: documents.createFromTemplate
- Catalog: DOC-022
- Cases: CASE-DOC-022
- Test: `tests/integration/documents/church.test.mts`: `AC:CASE-DOC-022 New from template forks the policy, records its origin and freezes the church and brand kit values`
- Browser, behavior proof (acts and checks the result), from state library:

```bash
agent-browser find role button click --name "New from template" --exact
agent-browser wait --load networkidle
agent-browser find role button click --name "Bylaws"
agent-browser wait --load networkidle
agent-browser wait --url "**/documents/church/*"
agent-browser find role heading text --name "Bylaws" --exact
agent-browser find role button text --name "Download PDF" --exact
```

#### documents.church-library#restore

Restore puts an archived document back in the library, editable again.

- Operations: documents.restoreChurch
- Catalog: DOC-022
- Test: `tests/integration/documents/church-restore.test.mts`: `AC:DOC-016 only an Owner or Admin restores, only an archived document, once, with one audit row`
- Test: `tests/integration/documents/church-restore.test.mts`: `AC:DOC-023 revisions and saved exports are unchanged by archive and restore, and the document is live again`
- Browser, behavior proof (acts and checks the result), from state archived:

```bash
agent-browser find role button click --name "Restore"
agent-browser wait --load networkidle
agent-browser find role button click --name "Restore document" --exact
agent-browser wait --load networkidle
agent-browser wait --url "**/documents/church?restored=1"
agent-browser wait --fn "((x,l=[])=>/json/.test(document.contentType)?(JSON.parse(document.body.firstChild.textContent,(k,v)=>(v===Object(v)||l.push(String(v)),v)),l.includes(x)):[...document.querySelectorAll('body *')].some(e=>e.checkVisibility()&&e.innerText?.trim()===x))(\"The document was restored. It is back in the library.\")"
agent-browser find role link text --name "Bylaws"
```

### documents.church-upload

An uploaded file as a church document: the Upload a file dialog, and the page with its type, size, uploader and Download.

- Routes: none
- Endpoints: `/documents/church/[documentId]/download`
- Personas: `owner` write, `admin` write, `member` read
- Catalog: DOC-016

Reach:

- From documents.church-library as `owner`:

```bash
agent-browser find role button click --name "Upload a file" --exact
agent-browser wait --load networkidle
```

States:

- **button**: button "Upload a file". As `owner`, on the QA seed:

```bash
agent-browser open "$ORIGIN/documents/church"
agent-browser wait --load networkidle
agent-browser find role button text --name "Upload a file" --exact
```

#### documents.church-upload#upload

Upload a file keeps a PDF, Word (.docx), Excel (.xlsx), JPEG or PNG file up to 10 MB exactly as it is, as a church document that every seat opens and downloads; any other file is refused with the reason. The tests prove the upload; the browser proof shows the control and what it accepts.

- Operations: documents.saveChurchUpload
- Catalog: DOC-016
- Test: `tests/integration/documents/church-uploads.test.mts`: `AC:DOC-016 an Owner or Admin uploads each accepted type, and every seat downloads the same bytes under the document's name`
- Test: `tests/integration/documents/church-uploads.test.mts`: `AC:DOC-016 a file that is empty, too large, unsupported, with macros or not what its name says is refused, and nothing is added`
- Test: `tests/integration/documents/church-uploads.test.mts`: `AC:DOC-016 an upload that did not arrive or cannot be read saves nothing, and the same request saves one document`
- Test: `tests/integration/documents/church-uploads.test.mts`: `INV-tenancy: only an Owner or Admin of the church plant uploads, and another church plant cannot tell an upload from an unknown id`
- Test: `tests/integration/documents/church-uploads.test.mts`: `AC:DOC-016 an archived upload leaves the library and still downloads, a restored one comes back, and a deleted one opens for no one`
- Browser, presence proof only (the control is there; the tests prove the outcome), from state button:

```bash
agent-browser find role button click --name "Upload a file" --exact
agent-browser wait --load networkidle
agent-browser find role heading text --name "Upload a file" --exact
agent-browser find role button text --name "Choose a file"
```

### documents.church-document

One church document: edit it, see its revisions, download it as PDF or Word, archive or delete it. An uploaded file shows its details and downloads as it was uploaded.

- Routes: `/documents/church/[documentId]`
- Endpoints: `/documents/church/[documentId]/exports`, `/documents/church/[documentId]/exports/[exportId]`, `/documents/church/[documentId]/file`
- Personas: `owner` write, `admin` write, `member` read
- Catalog: DOC-022, DOC-023

Reach:

- From documents.church-library as `owner`:

```bash
agent-browser find role link click --name "Bylaws"
agent-browser wait --load networkidle
agent-browser wait --url "**/documents/church/*"
```

- Link `/documents/church/{documentId}` where `{documentId}` is the id in a church document's link

States:

- **bylaws**: heading "Bylaws"; button "Download PDF"; button "Download Word"; heading "Revisions". As `owner`, after the setup steps below, which create what no seed holds:

```bash
agent-browser open "$ORIGIN/documents/church"
agent-browser wait --load networkidle
agent-browser find role button click --name "New from template" --exact
agent-browser wait --load networkidle
agent-browser find role button click --name "Bylaws"
agent-browser wait --load networkidle
agent-browser wait --url "**/documents/church/*"
agent-browser find role heading text --name "Bylaws" --exact
agent-browser find role button text --name "Download PDF" --exact
agent-browser find role button text --name "Download Word" --exact
agent-browser find role heading text --name "Revisions" --exact
```

- **loading** (`loading.tsx`): status "Loading". Not scripted: shows only while the server renders the page.
- **loading-documents** (`loading.tsx`): text "Loading documents". Not scripted: the Documents loading screen, shown while a page under /documents renders and no nearer loading screen applies.
- **error** (`error.tsx`): heading "We could not load documents". Not scripted: renders only when the page throws while rendering.

#### documents.church-document#save

Save stores the body as a new revision, listed first under Revisions with the time and who saved it.

- Operations: documents.saveNative
- Catalog: DOC-016, DOC-022
- Test: `tests/integration/documents/church.test.mts`: `AC:DOC-016 a body the editor builds saves as one revision; a Member's save writes nothing`
- Browser, presence proof only (the control is there; the tests prove the outcome), from state bylaws:

```bash
agent-browser find role button text --name "Save" --exact
agent-browser find role list text --name "Revisions, newest first" --exact
```

#### documents.church-document#archive

Archive takes the document out of the library; its revisions and saved exports stay readable.

- No operation: the church archive write it calls has no catalog entry; documents.archive in the catalog archives a written document
- Catalog: DOC-022
- Test: `tests/integration/documents/church-archive.test.mts`: `AC:DOC-022 an archived document leaves the library for every seat and every write refuses it`
- Browser, behavior proof (acts and checks the result), from state bylaws:

```bash
agent-browser find role button click --name "Archive" --exact
agent-browser wait --load networkidle
agent-browser find role button click --name "Archive document" --exact
agent-browser wait --load networkidle
agent-browser wait --url "**/documents/church?archived=1"
agent-browser wait --fn "((x,l=[])=>/json/.test(document.contentType)?(JSON.parse(document.body.firstChild.textContent,(k,v)=>(v===Object(v)||l.push(String(v)),v)),l.includes(x)):[...document.querySelectorAll('body *')].some(e=>e.checkVisibility()&&e.innerText?.trim()===x))(\"The document was archived. Its link still opens it, and Archived documents lists it.\")"
```

#### documents.church-document#export

Download PDF and Download Word export the current revision; the preview, the download and the saved export are the same bytes.

- Operations: documents.exportNative
- Catalog: DOC-023
- Cases: CASE-DOC-023
- Test: `tests/integration/documents/church.test.mts`: `AC:CASE-DOC-023 the preview, Download PDF and the saved export of one revision have the same sha256`
- Browser, presence proof only (the control is there; the tests prove the outcome), from state bylaws:

```bash
agent-browser find role button text --name "Download PDF" --exact
agent-browser find role button text --name "Download Word" --exact
```

### documents.written

A written document: write or import text, save it, and use it for the church.

- Routes: `/documents/written/[documentId]`
- Endpoints: `/documents/written/import`
- Personas: `owner` write, `admin` write, `member` read, `resident` write, `signup` none, `triage` write, `discovery` write
- Catalog: DOC-016

Reach:

- From documents.library as `resident`:

```bash
agent-browser find role link click --name "New document" --exact
agent-browser wait --load networkidle
agent-browser wait --url "**/documents/written/new"
```

- From documents.library as `owner`:

```bash
agent-browser find role link click --name "QA welcome letter" --exact
agent-browser wait --load networkidle
agent-browser wait --url "**/documents/written/*"
```

States:

- **new**: heading "New document"; textbox "Title"; button "Import a text or Word file". As `resident`, on the QA seed:

```bash
agent-browser open "$ORIGIN/documents/written/new"
agent-browser wait --load networkidle
agent-browser find role heading text --name "New document" --exact
agent-browser find role textbox text --name "Title" --exact
agent-browser find role button text --name "Import a text or Word file" --exact
```

- **loading** (`loading.tsx`): status "Loading". Not scripted: shows only while the server renders the page.
- **loading-documents** (`loading.tsx`): text "Loading documents". Not scripted: the Documents loading screen, shown while a page under /documents renders and no nearer loading screen applies.
- **error** (`error.tsx`): heading "We could not load documents". Not scripted: renders only when the page throws while rendering.

#### documents.written#write-and-save

Save stores a new document under its own address with its title.

- Operations: documents.saveNative
- Catalog: DOC-016
- Cases: CASE-DOC-016
- Test: `tests/integration/documents/owned.test.mts`: `AC:CASE-DOC-016 INV-documents: a native body is checked at the boundary, old text opens intact, and Use for this church writes one copy`
- Browser, behavior proof (acts and checks the result), from state new:

```bash
agent-browser find label "Title" fill "Map residency notes"
agent-browser find label "Document text" fill "Notes from the map."
agent-browser find role button click --name "Save" --exact
agent-browser wait --load networkidle
agent-browser wait --url "**/documents/written/*"
agent-browser find role heading text --name "Map residency notes" --exact
agent-browser find role button text --name "More actions" --exact
```

#### documents.written#import

Import a text or Word file turns a UTF-8 text or modern Word file into the document's text, keeping headings, lists, links and tables, and refuses unsafe or oversized files. The tests prove the import; the browser proof shows the control.

- Operations: documents.importTextOrWord
- Catalog: DOC-016
- Cases: CASE-DOC-016
- Test: `tests/integration/documents/owned.test.mts`: `AC:CASE-DOC-016 AC:SCHEMA-008 AC:WIKI52-003 one owner, unsafe imports stay out, and the church copy survives purge`
- Test: `tests/integration/documents/owned.test.mts`: `AC:CASE-DOC-016 a Word entry that declares 10 bytes and inflates past 40 MiB is refused without inflating past its declared size`
- Test: `tests/integration/documents/owned.test.mts`: `AC:CASE-DOC-016 a Word file keeps its headings, lists and links as native nodes`
- Test: `tests/integration/documents/owned.test.mts`: `AC:CASE-DOC-016: a Word table imports as a native table of text columns`
- Browser, presence proof only (the control is there; the tests prove the outcome), from state new:

```bash
agent-browser find role button text --name "Import a text or Word file" --exact
```

### documents.written-own

An account's own written document: preview it, download it as PDF or Word, and read its saved versions.

- Routes: none
- Endpoints: `/documents/written/[documentId]/file`
- Personas: `owner` read, `admin` read, `member` read, `resident` read, `signup` none, `triage` read, `discovery` read
- Catalog: DOC-016

Reach:

- From documents.library as `discovery`:

```bash
agent-browser find role link click --name "Notes on my calling" --exact
agent-browser wait --load networkidle
agent-browser wait --url "**/documents/written/*"
```

States:

- **own**: button "Document view"; button "Download". As `discovery`, on the QA seed:

```bash
agent-browser open "$ORIGIN/documents"
agent-browser wait --load networkidle
agent-browser find role link click --name "Notes on my calling" --exact
agent-browser wait --load networkidle
agent-browser find role button text --name "Document view" --exact
agent-browser find role button text --name "Download" --exact
```

#### documents.written-own#preview-own

Preview shows the pages of the last saved version as the PDF prints them, in the neutral Everyfield theme. Unsaved edits stay in the editor and a line says they are not in the preview. The controls show only on an account's own saved document, also after it is archived or the account takes a church seat.

- No operation: a plain read of the account's own saved version, with no catalog entry
- Catalog: DOC-016
- Test: `tests/integration/documents/own-versions.test.mts`: `headings, lists, links and tables, Hebrew and emoji reach both files`
- Test: `tests/integration/documents/own-versions.test.mts`: `an archived own document keeps its versions and downloads, and counts no new version`
- Browser, behavior proof (acts and checks the result), from state own:

```bash
agent-browser find role button click --name "Document view" --exact
agent-browser wait --load networkidle
agent-browser find role menuitem click --name "Preview" --exact
agent-browser wait --load networkidle
agent-browser find role region text --name "Preview" --exact
```

#### documents.written-own#download-own

Download PDF and Download Word save the last saved version as a file named after the document. Nothing is stored. Any other account gets the answer of an unknown document.

- No operation: a plain read of the account's own saved version, with no catalog entry
- Catalog: DOC-016
- Test: `tests/integration/documents/own-versions.test.mts`: `an earlier version reads and downloads its own text and leaves the current document alone`
- Test: `tests/integration/documents/own-versions.test.mts`: `INV-tenancy: every other account, and an unknown version, gets the answer of an unknown document`
- Browser, presence proof only (the control is there; the tests prove the outcome), from state own:

```bash
agent-browser find role button click --name "Download" --exact
agent-browser wait --load networkidle
agent-browser find role menuitem text --name "Download PDF" --exact
agent-browser find role menuitem text --name "Download Word" --exact
```

#### documents.written-own#versions-own

Version history lists the saved versions, newest first, with the time in the viewer's zone and the current one marked. Choosing one shows its text read-only and downloads that version. A list over 1,000 versions says it shows only the newest.

- No operation: a plain read of the account's own saved version, with no catalog entry
- Catalog: DOC-016
- Test: `tests/integration/documents/own-versions.test.mts`: `a planter's own document lists every saved version, newest first, with the stored times`
- Test: `tests/integration/documents/own-versions.test.mts`: `a long history lists the newest versions and says it is cut short`
- Browser, behavior proof (acts and checks the result), from state own:

```bash
agent-browser find role button click --name "Document view" --exact
agent-browser wait --load networkidle
agent-browser find role menuitem click --name "Version history" --exact
agent-browser wait --load networkidle
agent-browser find role region text --name "Version history" --exact
agent-browser wait --fn "((x,l=[])=>/json/.test(document.contentType)?(JSON.parse(document.body.firstChild.textContent,(k,v)=>(v===Object(v)||l.push(String(v)),v)),l.includes(x)):[...document.querySelectorAll('body *')].some(e=>e.checkVisibility()&&e.innerText?.trim()===x))(\"Saved versions\")"
```

### documents.template-picker-preview

A design preview of New from template with 60 invented templates, to check search and paging. No database; every deployed app returns 404.

- Routes: `/design/documents/templates`
- Personas: `visitor` read, `owner` read

Reach:

- Link `/design/documents/templates`

States:

- **picker**: searchbox "Search templates"; button containing "Volunteer Application"; button "Next page". As `visitor`, on the QA seed:

```bash
agent-browser open "$ORIGIN/design/documents/templates"
agent-browser wait --load networkidle
agent-browser find role button click --name "New from template" --exact
agent-browser wait --load networkidle
agent-browser find role searchbox text --name "Search templates" --exact
agent-browser find role button text --name "Volunteer Application"
agent-browser find role button text --name "Next page" --exact
```

