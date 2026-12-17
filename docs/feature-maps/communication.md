# Feature map: communication

Generated from [`apps/web/src/features/communication/feature-map.json`](../../apps/web/src/features/communication/feature-map.json) by `node tools/ci/feature-maps.ts --write`. Do not edit by hand.
Personas, sign-in and what the checker cannot catch: [README](README.md).

```mermaid
flowchart LR
  rail(["rail"])
  s0_link1(["link /communication?message={communicationId}"])
  s3_link0(["email unsubscribeUrl"])
  s3_link1(["email preferencesUrl"])
  s4_link0(["link /tmp/mail0.html"])
  s5_link0(["link /tmp/mail1.html"])
  s6_link0(["link /tmp/mail2.html"])
  s7_link0(["link /tmp/mail3.html"])
  s8_link0(["link /tmp/mail4.html"])
  s0["communication.messages<br/>/communication"]
  rail -- "Messages" --> s0
  s0_link1 --> s0
  s0 -.- s0_st0(("history"))
  s0 -.- s0_st1(("member"))
  s0 -.- s0_st2(("no-seat"))
  s0 -.- s0_st3(("signed-out"))
  s0 -.- s0_st4(("address"))
  s0 -.- s0_st5(("locked"))
  s0 --- s0_b0["open-message<br/>tests + cases + browser behavior"]
  s0 --- s0_b1["search<br/>tests + cases + browser behavior"]
  s0 --- s0_b2["restore-address<br/>tests + cases + browser behavior"]
  s1["communication.compose<br/>no page"]
  s0 -- "button #quot;New message#quot;" --> s1
  s1 -.- s1_st0(("who"))
  s1 --- s1_b0["send-now<br/>tests + cases + browser behavior"]
  s1 --- s1_b1["save-draft<br/>tests + cases + browser behavior"]
  s1 --- s1_b2["leave-out-children<br/>tests + cases"]
  s1 --- s1_b3["guardian-routing<br/>tests + cases"]
  s2["communication.templates<br/>no page"]
  s0 -- "button #quot;Templates#quot;" --> s2
  s2 -.- s2_st0(("list"))
  s2 --- s2_b0["create<br/>tests + cases + browser behavior"]
  s2 --- s2_b1["fork<br/>tests + cases + browser behavior"]
  s3["communication.unsubscribe<br/>/unsubscribe/[token] /email-preferences/church/[token]"]
  s3_link0 --> s3
  s3_link1 --> s3
  s3 -.- s3_st0(("invalid"))
  s3 -.- s3_st1(("open (setup)"))
  s3 --- s3_b0["unsubscribe-and-undo<br/>tests + cases + browser behavior"]
  s4["communication.mail0<br/>no page"]
  s4_link0 --> s4
  s4 -.- s4_st0(("received (manual)"))
  s5["communication.mail1<br/>no page"]
  s5_link0 --> s5
  s5 -.- s5_st0(("received (manual)"))
  s6["communication.mail2<br/>no page"]
  s6_link0 --> s6
  s6 -.- s6_st0(("received (manual)"))
  s7["communication.mail3<br/>no page"]
  s7_link0 --> s7
  s7 -.- s7_st0(("received (manual)"))
  s8["communication.mail4<br/>no page"]
  s8_link0 --> s8
  s8 -.- s8_st0(("received (manual)"))
```

## Surfaces

### communication.messages

Messages: the church's sent and draft email, each message's delivery, and your own address.

- Routes: `/communication`
- Personas: `owner` write, `eastOwner` write, `admin` write, `member` none, `triage` none, `visitor` none, `discovery` read, `resident` read
- Catalog: COM-001, COM-002, NTF-011

Reach:

- Rail "Messages" for `owner`, `eastOwner`, `admin`, `discovery`, `resident`
- Link `/communication?message={communicationId}` where `{communicationId}` is the id a message row writes into the address

States:

- **history**: heading "History"; button "New message"; button containing "QA delivery check". As `owner`, on the QA seed:

```bash
agent-browser open "$ORIGIN/communication"
agent-browser wait --load networkidle
agent-browser find role heading text --name "History" --exact
agent-browser find role button text --name "New message" --exact
agent-browser find role button text --name "QA delivery check"
```

- **member**: heading "Your seat can't see Messages"; no heading "History"; no button "New message". As `member`, on the QA seed:

```bash
agent-browser open "$ORIGIN/communication"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Your seat can't see Messages" --exact
! agent-browser find role heading text --name "History" --exact
! agent-browser find role button text --name "New message" --exact
```

- **no-seat**: heading "Messages are not part of your seat". As `triage`, on the QA seed:

```bash
agent-browser open "$ORIGIN/communication"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Messages are not part of your seat" --exact
```

- **signed-out**: URL `/signin?returnTo=%2Fcommunication`. As `visitor`, on the QA seed:

```bash
agent-browser open "$ORIGIN/communication"
agent-browser wait --load networkidle
agent-browser wait --url "**/signin?returnTo=%2Fcommunication"
```

- **address**: heading "Your address"; button "Turn church email back on". As `admin`, on the QA seed:

```bash
agent-browser open "$ORIGIN/communication?view=address"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Your address" --exact
agent-browser find role button text --name "Turn church email back on" --exact
```

- **locked**: heading "Messages opens when you start your church"; link "Start a church". As `discovery`, on the QA seed:

```bash
agent-browser open "$ORIGIN/communication"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Messages opens when you start your church" --exact
agent-browser find role link text --name "Start a church" --exact
```

#### communication.messages#open-message

Choosing a message in History opens its delivery, recipients and preview beside the list.

- Operations: communication.get
- Catalog: COM-001, COM-002
- Cases: CASE-COM-001, CASE-COM-002
- Test: `tests/integration/communication/ui-reads.test.mts`: `AC:CASE-COM-001 history items and detail carry scheduled time, sent time and sender name`
- Test: `tests/integration/communication/history.test.mts`: `AC:CASE-COM-002 AC:CASE-COM-003 detail keeps the sealed delivery address`
- Browser, behavior proof (acts and checks the result), from state history:

```bash
agent-browser find role button click --name "QA delivery check"
agent-browser wait --load networkidle
agent-browser wait --url "**/communication?message=*"
agent-browser find role heading text --name "QA delivery check" --exact
agent-browser find role heading text --name "Recipients" --exact
```

#### communication.messages#search

Searching History by subject or message keeps only the messages that match.

- Operations: communication.list
- Catalog: COM-001
- Cases: CASE-COM-001
- Test: `tests/integration/communication/history.test.mts`: `INV-history-search: history search for an ampersand phrase matches the message body and subject as typed`
- Test: `tests/integration/communication/history.test.mts`: `AC:CASE-COM-001 AC:MAIL51-008 history keeps a zero rate and hides private text`
- Browser, behavior proof (acts and checks the result), from state history:

```bash
agent-browser find label "Subject or message" fill "QA delivery"
agent-browser wait --fn "!document.body.innerText.includes(\"Welcome to Harvest Point\")"
agent-browser wait --text "QA delivery check"
agent-browser find role button text --name "QA delivery check"
```

#### communication.messages#restore-address

A seat whose own address bounced restores it with a reason, and Past restores lists it.

- No operation: emailSuppression.requestRestore is implemented as a property of the communication writer (packages/domain/src/communication/writer.ts:350), which the checker does not take for a declaration
- Catalog: IDN-012, NTF-011
- Cases: CASE-NTF-011
- Test: `tests/integration/communication/restores.test.mts`: `AC:CASE-NTF-011 Your address lists each past restore of the viewer's own address, newest first, in fixed statements`
- Browser, behavior proof (acts and checks the result), from state address:

```bash
agent-browser find label "Reason" fill "Map restore check"
agent-browser find role button click --name "Turn church email back on" --exact
agent-browser wait --load networkidle
agent-browser wait --fn "((x,l=[])=>/json/.test(document.contentType)?(JSON.parse(document.body.firstChild.textContent,(k,v)=>(v===Object(v)||l.push(String(v)),v)),l.includes(x)):[...document.querySelectorAll('body *')].some(e=>e.checkVisibility()&&e.innerText?.trim()===x))(\"Church email reaches this address again. No new email was sent.\")"
agent-browser wait --fn "((x,l=[])=>/json/.test(document.contentType)?(JSON.parse(document.body.firstChild.textContent,(k,v)=>(v===Object(v)||l.push(String(v)),v)),l.includes(x)):[...document.querySelectorAll('body *')].some(e=>e.checkVisibility()&&e.innerText?.trim()===x))(\"Map restore check\")"
```

### communication.compose

New message: Who, Write, then Review and send, each step in the address, ending in Send now or a schedule.

- Routes: none
- Endpoints: `/api/dev/outbox`, `/communication/read`
- Personas: `owner` write, `admin` write, `member` none
- Catalog: COM-003, COM-004, COM-012, NTF-016

Reach:

- From communication.messages as `owner`:

```bash
agent-browser find role button click --name "New message" --exact
agent-browser wait --load networkidle
agent-browser wait --url "**/communication?compose=new&step=who"
```

States:

- **who**: heading "Who is this for?"; combobox "Add a person". As `owner`, on the QA seed:

```bash
agent-browser open "$ORIGIN/communication?compose=new&step=who"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Who is this for?" --exact
agent-browser find role combobox text --name "Add a person" --exact
```

#### communication.compose#send-now

Send now mails each recipient once; the proof slot's capture outbox (/api/dev/outbox) shows the mail.

- Operations: communication.saveDraft, communication.scheduleReviewed
- Catalog: COM-003, COM-004, COM-012
- Cases: CASE-COM-012, CASE-COM-004, CASE-COM-003
- Test: `tests/integration/communication/ui-reads.test.mts`: `AC:CASE-COM-012 the real Send now chain sends once for a double confirm`
- Test: `tests/integration/communication/ui-reads.test.mts`: `AC:CASE-COM-004 recipient search matches word prefixes of the name and the email local part, never the domain`
- Test: `tests/integration/communication/outbox.test.mts`: `AC:CASE-COM-003 a development server records each send and calls no provider`
- Browser, behavior proof (acts and checks the result), from state who:

```bash
agent-browser find label "Add a person" fill "Maria"
agent-browser wait --text "Maria Santos"
agent-browser find role option click --name "Maria Santos"
agent-browser wait --load networkidle
agent-browser find role button click --name "Next" --exact
agent-browser wait --load networkidle
agent-browser find label "Subject" fill "Map send check"
agent-browser find label "Message" fill "Hello from the map."
agent-browser find role button click --name "Next" --exact
agent-browser wait --load networkidle
agent-browser find role button click --name "Send now to"
agent-browser wait --load networkidle
agent-browser find role button click --name "Send now" --exact
agent-browser wait --load networkidle
agent-browser wait --url "**/communication?message=*"
agent-browser open "$ORIGIN/api/dev/outbox"
agent-browser wait --load networkidle
agent-browser find role link text --name "Map send check" --exact
```

#### communication.compose#save-draft

Save draft keeps an unsent message; History lists it as a draft to open again.

- Operations: communication.saveDraft, communication.listDrafts
- Catalog: COM-012
- Cases: CASE-COM-012
- Test: `tests/integration/communication/communication.test.mts`: `AC:CASE-COM-012 AC:CASE-COM-003 drafts save and a reviewed schedule stays inside thirty days`
- Test: `tests/integration/communication/communication.test.mts`: `AC:CASE-COM-012 a draft update that leaves out the subject keeps the stored subject; null clears it`
- Browser, behavior proof (acts and checks the result), from state who:

```bash
agent-browser find label "Add a person" fill "Maria"
agent-browser wait --text "Maria Santos"
agent-browser find role option click --name "Maria Santos"
agent-browser wait --load networkidle
agent-browser find role button click --name "Next" --exact
agent-browser wait --load networkidle
agent-browser find label "Subject" fill "Map draft check"
agent-browser find role button click --name "Save draft" --exact
agent-browser wait --load networkidle
agent-browser open "$ORIGIN/communication"
agent-browser wait --load networkidle
agent-browser find role button text --name "Map draft check"
```

#### communication.compose#leave-out-children

People marked as a child (Adult or child on the Person record) are listed under Left out, and why with "Marked as a child" and never get the email; an audience of only children cannot be sent or scheduled, and the check runs again at the send time. Mark a person as a child on their Person record, then choose them on Who.

- Operations: communication.resolveAudience, communication.scheduleReviewed
- Catalog: NTF-016, COM-004, COM-012
- Cases: CASE-NTF-016-CHILD
- Test: `tests/integration/communication/children.test.mts`: `AC:CASE-NTF-016-CHILD a group email leaves out the people marked as a child with that reason, and everyone else still gets it at the send time`
- Test: `tests/integration/communication/children.test.mts`: `AC:CASE-NTF-016-CHILD a send or schedule only to people marked as a child is refused with that reason, and no email is queued`
- Test: `tests/integration/communication/children.test.mts`: `AC:CASE-NTF-016-CHILD a person marked as a child after the email is scheduled gets nothing at the send time, and staff see them left out as a child`
- Test: `tests/integration/communication/children.test.mts`: `AC:CASE-NTF-016-CHILD a person marked as a child when the email was scheduled and marked as an adult before it goes out receives it, unless something else stops them`

#### communication.compose#guardian-routing

A child whose parent or guardian contact can be emailed is listed in Review under Sent to a parent or guardian instead; each adult gets one copy, checked again at the send time.

- Operations: communication.resolveAudience, communication.scheduleReviewed, communication.sendReviewed
- Catalog: NTF-016, COM-003, COM-004, COM-012
- Cases: CASE-NTF-016-GUARDIAN
- Test: `tests/integration/communication/guardians.test.mts`: `AC:CASE-NTF-016-GUARDIAN a group email goes to each child's parent or guardian contact instead of the child, one copy per adult`
- Test: `tests/integration/communication/guardians.test.mts`: `AC:CASE-NTF-016-GUARDIAN a scheduled email follows the contacts as they are when it goes out`

### communication.templates

Templates: the seven system emails and the church's own; a system template is forked to change a copy.

- Routes: none
- Personas: `owner` write, `admin` write, `member` none
- Catalog: COM-007

Reach:

- From communication.messages as `owner`:

```bash
agent-browser find role button click --name "Templates" --exact
agent-browser wait --load networkidle
agent-browser wait --url "**/communication?view=templates"
```

States:

- **list**: heading "System"; heading "Your church"; button "New template". As `owner`, on the QA seed:

```bash
agent-browser open "$ORIGIN/communication?view=templates"
agent-browser wait --load networkidle
agent-browser find role heading text --name "System" --exact
agent-browser find role heading text --name "Your church" --exact
agent-browser find role button text --name "New template" --exact
```

#### communication.templates#create

New template saves a church template that the Your church list then shows.

- Operations: communication.templates.create
- Catalog: COM-007
- Cases: CASE-COM-007
- Test: `tests/integration/communication/communication.test.mts`: `AC:CASE-COM-007 a plant fork replaces one system source and keeps referenced history`
- Browser, behavior proof (acts and checks the result), from state list:

```bash
agent-browser find role button click --name "New template" --exact
agent-browser wait --load networkidle
agent-browser find label "Name" fill "Map welcome"
agent-browser find label "Subject" fill "Welcome from the map"
agent-browser find label "Message" fill "Glad you came."
agent-browser find role button click --name "Save template" --exact
agent-browser wait --load networkidle
agent-browser find role button click --name "Back to templates" --exact
agent-browser wait --load networkidle
agent-browser find role button text --name "Map welcome"
```

#### communication.templates#fork

Fork template makes an editable church copy of a system template.

- Operations: communication.templates.fork
- Catalog: COM-007
- Cases: CASE-COM-007
- Test: `tests/integration/communication/communication.test.mts`: `AC:CASE-COM-007 a plant fork replaces one system source and keeps referenced history`
- Test: `tests/integration/communication/communication.test.mts`: `AC:CASE-COM-007 forking a source whose church fork is archived brings the fork back with its edits`
- Browser, behavior proof (acts and checks the result), from state list:

```bash
agent-browser find role button click --name "System template"
agent-browser wait --load networkidle
agent-browser find role button click --name "Fork template" --exact
agent-browser wait --load networkidle
agent-browser find role button click --name "Back to templates" --exact
agent-browser wait --load networkidle
agent-browser find role button text --name "Church copy"
```

### communication.unsubscribe

The public page a Messages email's Unsubscribe or Email preferences link opens: it says whether the person gets that church's email, one button stops it, with an hour to undo.

- Routes: `/unsubscribe/[token]`, `/email-preferences/church/[token]`
- Endpoints: `/unsubscribe/[token]/one-click`
- Personas: `visitor` write, `owner` write
- Catalog: NTF-016

Reach:

- Email `unsubscribeUrl` links to `/unsubscribe/{token}` where `{token}` is the token in the Unsubscribe link of a Messages email
- Email `preferencesUrl` links to `/email-preferences/church/{token}` where `{token}` is the token in the Email preferences link of a Messages email

States:

- **invalid**: heading "This link does not work". As `visitor`, on the QA seed:

```bash
agent-browser open "$ORIGIN/unsubscribe/not-a-token"
agent-browser wait --load networkidle
agent-browser find role heading text --name "This link does not work" --exact
```

- **open**: heading containing "Stop email from"; button "Unsubscribe". As `owner`, after the setup steps below, which create what no seed holds:

```bash
agent-browser open "$ORIGIN/communication?compose=new&step=who"
agent-browser wait --load networkidle
agent-browser find label "Add a person" fill "Maria"
agent-browser wait --text "Maria Santos"
agent-browser find role option click --name "Maria Santos"
agent-browser wait --load networkidle
agent-browser find role button click --name "Next" --exact
agent-browser wait --load networkidle
agent-browser find label "Subject" fill "Map unsubscribe check"
agent-browser find label "Message" fill "Hello from the map."
agent-browser find role button click --name "Next" --exact
agent-browser wait --load networkidle
agent-browser find role button click --name "Send now to"
agent-browser wait --load networkidle
agent-browser find role button click --name "Send now" --exact
agent-browser wait --load networkidle
agent-browser wait --url "**/communication?message=*"
agent-browser open "$ORIGIN/api/dev/outbox"
agent-browser wait --load networkidle
agent-browser find role link click --name "Map unsubscribe check" --exact
agent-browser wait --load networkidle
agent-browser find role link click --name "Unsubscribe" --exact
agent-browser wait --load networkidle
agent-browser wait --url "**/unsubscribe/*"
agent-browser find role heading text --name "Stop email from"
agent-browser find role button text --name "Unsubscribe" --exact
```

#### communication.unsubscribe#unsubscribe-and-undo

Unsubscribe stops this church's Messages email to the person, and Undo within the hour takes it back.

- Operations: communication.applyMessagesOptOut, communication.undoMessagesOptOut
- Catalog: NTF-016
- Cases: CASE-NTF-016
- Test: `tests/integration/communication/messages-unsubscribe.test.mts`: `AC:CASE-NTF-016 the page changes nothing until the button; one-click needs its form body; undo works for one hour and is refused after it`
- Test: `tests/integration/communication/messages-unsubscribe.test.mts`: `AC:CASE-NTF-016 a forged, tampered, other-key or wrong-purpose token fails closed and changes nothing`
- Browser, behavior proof (acts and checks the result), from state open:

```bash
agent-browser find role button click --name "Unsubscribe" --exact
agent-browser wait --load networkidle
agent-browser find role heading text --name "You will no longer get email from"
agent-browser find role button click --name "Undo" --exact
agent-browser wait --load networkidle
agent-browser find role heading text --name "You will get email from"
```

### communication.mail0

Seat invitation with the invited role and code

- Routes: none
- Personas: `visitor` read

Reach:

- Link `/tmp/mail0.html`

States:

- **received**: text containing "invitation". Not scripted: From the repository root run `node --conditions=react-server tools/design-fidelity/mail.mjs mail0 > /tmp/mail0.html` and open the local file at 390 and 1440 px. This uses synthetic data without sending. Check for Accept invitation and HARVEST.

### communication.mail1

Meeting invitation with an RSVP action

- Routes: none
- Personas: `visitor` read

Reach:

- Link `/tmp/mail1.html`

States:

- **received**: text containing "Tell us if you can come". Not scripted: From the repository root run `node --conditions=react-server tools/design-fidelity/mail.mjs mail1 > /tmp/mail1.html` and open the local file at 390 and 1440 px. This uses synthetic data without sending. Check for Tell us if you can come.

### communication.mail2

Personalized announcement with the church signature

- Routes: none
- Personas: `visitor` read

Reach:

- Link `/tmp/mail2.html`

States:

- **received**: text containing "Unsubscribe". Not scripted: From the repository root run `node --conditions=react-server tools/design-fidelity/mail.mjs mail2 > /tmp/mail2.html` and open the local file at 390 and 1440 px. This uses synthetic data without sending. Check for Hi Maria and See how you can help.

### communication.mail3

Overdue reminder for the assigned task with a linked guest

- Routes: none
- Personas: `member` read

Reach:

- Link `/tmp/mail3.html`

States:

- **received**: text containing "Overdue". Not scripted: From the repository root run `node --conditions=react-server tools/design-fidelity/mail.mjs mail3 > /tmp/mail3.html` and open the local file at 390 and 1440 px. This uses synthetic data without sending. Check for ML and Follow up with Maria Lopez.

### communication.mail4

Weekly digest with local meeting times and church totals

- Routes: none
- Personas: `owner` read

Reach:

- Link `/tmp/mail4.html`

States:

- **received**: text containing "18:30". Not scripted: From the repository root run `node --conditions=react-server tools/design-fidelity/mail.mjs mail4 > /tmp/mail4.html` and open the local file at 390 and 1440 px. This uses synthetic data without sending. Check for Vision meeting and 18:30.
