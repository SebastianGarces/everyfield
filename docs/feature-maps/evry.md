# Feature map: evry

Generated from [`apps/web/src/features/evry/feature-map.json`](../../apps/web/src/features/evry/feature-map.json) by `node tools/ci/feature-maps.ts --write`. Do not edit by hand.
Personas, sign-in and what the checker cannot catch: [README](README.md).

```mermaid
flowchart LR
  x_onboarding_discovery_home(["onboarding.discovery-home"])
  x_overview_home(["overview.home"])
  s0["evry.panel<br/>no page"]
  x_overview_home -- "button #quot;Ask Evry#quot;" --> s0
  s0 -.- s0_st0(("new-chat"))
  s0 -.- s0_st1(("history"))
  s0 -.- s0_st2(("member"))
  s0 --- s0_b0["ask-and-read<br/>tests + cases + browser behavior"]
  s0 --- s0_b1["stop-and-retry<br/>tests + cases"]
  s0 --- s0_b2["church-changed<br/>tests"]
  s0 --- s0_b3["attach-and-import<br/>tests + cases + browser presence"]
  s1["evry.confirm-email<br/>no page"]
  x_onboarding_discovery_home -- "button #quot;Ask Evry#quot;" --> s1
  s1 -.- s1_st0(("confirm-email-first (manual)"))
  s2["evry.review<br/>no page"]
  s0 -- "button #quot;Send#quot;" --> s2
  s2 -.- s2_st0(("new-chat"))
  s2 --- s2_b0["church-changed<br/>tests"]
  s2 --- s2_b1["approve-change<br/>tests + cases + browser behavior"]
  s2 --- s2_b2["revise-or-cancel<br/>tests + cases"]
  s2 --- s2_b3["photo<br/>tests + cases + browser presence"]
```

## Surfaces

### evry.panel

The Evry panel beside any page: ask in words and see what Evry read as cards of linked rows. Each person has their own chats; Discovery chats go read-only when a church starts. With no provider record, Evry says it is not live. Nothing calls the catalog endpoint.

- Routes: none
- Endpoints: `/api/evry/catalog`, `/api/evry/open`, `/api/evry/conversations`, `/api/evry/conversations/[id]`, `/api/evry/conversations/[id]/attachments`, `/api/evry/conversations/[id]/turns`, `/api/evry/conversations/[id]/stream`, `/api/evry/conversations/[id]/cancel`, `/api/evry/conversations/[id]/retry`, `/api/evry/photos`
- Personas: `owner` write, `member` write, `network` write, `visitor` none
- Catalog: EVR-003, EVR-005, EVR-008, EVR-021, EVR-029

Reach:

- From overview.home as `owner`:

```bash
agent-browser find role button click --name "Ask Evry" --exact
agent-browser wait --load networkidle
```

States:

- **new-chat**: heading "Ask Evry"; button "What needs me this week?"; textbox "Message Evry". As `owner`, on the QA seed:

```bash
agent-browser open "$ORIGIN/overview"
agent-browser wait --load networkidle
agent-browser find role button click --name "Ask Evry" --exact
agent-browser wait --load networkidle
agent-browser find role button click --name "History" --exact
agent-browser wait --load networkidle
agent-browser find role button click --name "New chat" --exact
agent-browser wait --load networkidle
agent-browser find role heading text --name "Ask Evry" --exact
agent-browser find role button text --name "What needs me this week?" --exact
agent-browser find role textbox text --name "Message Evry" --exact
```

- **history**: heading "History"; searchbox "Search conversations"; button "New chat". As `owner`, on the QA seed:

```bash
agent-browser open "$ORIGIN/overview"
agent-browser wait --load networkidle
agent-browser find role button click --name "Ask Evry" --exact
agent-browser wait --load networkidle
agent-browser find role button click --name "History" --exact
agent-browser wait --load networkidle
agent-browser find role heading text --name "History" --exact
agent-browser find role searchbox text --name "Search conversations" --exact
agent-browser find role button text --name "New chat" --exact
```

- **member**: textbox "Message Evry". As `member`, on the QA seed:

```bash
agent-browser open "$ORIGIN/overview"
agent-browser wait --load networkidle
agent-browser find role button click --name "Ask Evry" --exact
agent-browser wait --load networkidle
agent-browser find role textbox text --name "Message Evry" --exact
```

#### evry.panel#ask-and-read

A question runs one turn in the person's own conversation; what Evry read comes back as a card of linked rows from this church only. Owners and Admins copy codes and links on Invitations and Sign-up codes.

- Operations: evry.submitTurn, evry.invokeRead
- Catalog: EVR-003, EVR-005, EVR-008
- Cases: UI45-001
- Test: `tests/evry/runtime/conversations.test.mts`: `AC:UI45-001 AC:UI45-002 AC:INH-REGRESSION-SESSION-NAVIGATION AC:EVRY-RETRY-CANCEL AC:INH-CROSS-08 one private conversation, one turn per request key, one active run, cancel and explicit retry`
- Test: `tests/evry/runtime/conversations.test.mts`: `AC:INH-REGRESSION-FOREIGN-SESSION AC:TEN-002 AC:SEC-02 AC:UI45-006 INV-tenancy: another account or context cannot read, stream, append, cancel or continue a conversation`
- Browser, behavior proof (acts and checks the result), from state new-chat:

```bash
agent-browser find role button click --name "What needs me this week?" --exact
agent-browser wait --load networkidle
agent-browser find role region text --name "Up next and your tasks"
! agent-browser find role heading text --name "Ask Evry" --exact
```

#### evry.panel#stop-and-retry

Stop ends a running turn and keeps what was written; Try again reruns only the last turn that did not finish, and a change that did not confirm can be retried once.

- Operations: evry.cancelTurn, evry.retryTurn, evry.retryUnresolvedEffects
- Catalog: EVR-013, EVR-021, EVR-029
- Cases: EVRY-RETRY-CANCEL
- Test: `tests/evry/runtime/conversations.test.mts`: `AC:UI45-001 AC:UI45-002 AC:INH-REGRESSION-SESSION-NAVIGATION AC:EVRY-RETRY-CANCEL AC:INH-CROSS-08 one private conversation, one turn per request key, one active run, cancel and explicit retry`
- Test: `tests/evry/runtime/streaming.test.mts`: `INV-stream-stop INV-stream-end: Stop keeps the partial text and ends the stream promptly`
- Test: `tests/evry/execution/proposals.test.mts`: `INV-effect-recovery: an approved effect that no worker took within 60 s reads as unconfirmed, not as saving; Try again's job is claimed first and runs it once`

#### evry.panel#church-changed

A moved seat's old-church sends, retries, streams and opens are refused with Reload.

- Operations: evry.submitTurn
- Catalog: EVR-021
- Test: `tests/evry/runtime/conversations.test.mts`: `INV-church-changed: a seat moved to another church refuses the old church's conversation as church_changed and writes nothing`
- Test: `tests/evry/runtime/conversations.test.mts`: `INV-church-changed: a moved seat's retry or read of the old conversation is church_changed`

#### evry.panel#attach-and-import

An Owner or Admin attaches a Word or text file and asks for a church document: Evry shows an import review, refuses what the Documents import refuses in its own words, and saves it only on Approve.

- Operations: documents.importTextOrWord
- Catalog: EVR-021, DOC-016
- Cases: CASE-DOC-016
- Test: `tests/evry/adapters/documents/import.test.mts`: `AC:CASE-DOC-016 AC:GAP-EVR-422 an attached Word file becomes a church document through one review: nothing is in Documents until Approve, then one document with the file's headings and paragraphs, however often it is approved or retried`
- Test: `tests/evry/adapters/documents/import.test.mts`: `AC:CASE-DOC-016 a file larger than the import limit is refused with the import's size message and nothing is written`
- Browser, presence proof only (the control is there; the tests prove the outcome), from state new-chat:

```bash
agent-browser find role button text --name "Attach a file" --exact
```

### evry.confirm-email

Ask Evry for an account whose email is not confirmed: instead of a chat, the panel says to confirm the email first, names the address and says to open the emailed link. Once the email is confirmed, Ask Evry opens the usual panel.

- Routes: none
- Personas: `discovery` read, `visitor` none

Reach:

- From onboarding.discovery-home as `discovery`:

```bash
agent-browser find role button click --name "Ask Evry" --exact
agent-browser wait --load networkidle
```

States:

- **confirm-email-first**: heading "Confirm your email first". Not scripted: a new sign-up stops at onboarding's Confirm your email gate and never reaches the shell; that gate stops only accounts still pending a domain, so the accounts that reach the shell unconfirmed are ones that already hold a church seat or a Discovery home. For the check, set auth_user.email_verified to false for the discovery persona (Jo Rivera), sign in, open /my-discovery and select Ask Evry; set it back to true to see the usual panel.

### evry.review

A change Evry prepared, shown with old and new values: Approve runs it once, Revise replaces it, Cancel ends it. Nothing changes until you approve. Once saved or canceled, a line under it says what happened.

- Routes: none
- Endpoints: `/api/evry/proposals/[id]`, `/api/evry/proposals/[id]/approve`, `/api/evry/proposals/[id]/revise`, `/api/evry/proposals/[id]/cancel`, `/api/evry/proposals/[id]/check`, `/api/evry/proposals/[id]/retry`, `/api/evry/proposals/[id]/photo`
- Personas: `owner` write, `member` write, `network` write, `visitor` none
- Catalog: EVR-011, EVR-012, EVR-013, EVR-014, EVR-025

Reach:

- From evry.panel as `owner`:

```bash
agent-browser find label "Message Evry" fill "Change Maria's city to Dallas"
agent-browser find role button click --name "Send" --exact
agent-browser wait --load networkidle
```

States:

- **new-chat**: heading "Ask Evry"; button "What needs me this week?"; textbox "Message Evry". As `owner`, on the QA seed:

```bash
agent-browser open "$ORIGIN/overview"
agent-browser wait --load networkidle
agent-browser find role button click --name "Ask Evry" --exact
agent-browser wait --load networkidle
agent-browser find role button click --name "History" --exact
agent-browser wait --load networkidle
agent-browser find role button click --name "New chat" --exact
agent-browser wait --load networkidle
agent-browser find role heading text --name "Ask Evry" --exact
agent-browser find role button text --name "What needs me this week?" --exact
agent-browser find role textbox text --name "Message Evry" --exact
```

#### evry.review#church-changed

After a seat moves church, Approve on the old church's change is refused and it stays pending; the card says the church changed and offers Reload.

- Operations: evry.approveProposal
- Catalog: EVR-012
- Test: `tests/evry/execution/proposals.test.mts`: `INV-church-changed: approving the old church's pending proposal after the seat moves church is refused as church_changed and changes nothing`

#### evry.review#approve-change

Approve runs a prepared change once and its page shows the new value. An invite or resend shows its email's delivery; a new invite, resend or sign-up code still open shows its code and link with copy.

- Operations: evry.approveProposal, evry.executeProposal
- Catalog: EVR-012, EVR-013, EVR-014
- Cases: UI45-004
- Test: `tests/evry/execution/proposals.test.mts`: `AC:UI45-004 AC:UI45-003 AC:INH-REGRESSION-REVISED-APPROVAL AC:INH-REGRESSION-TEMPLATE-EDIT AC:INH-REGRESSION-CONFIRM-REPLAY AC:UI45-005 AC:AUDIT-002 INV-budget: nothing changes until the exact current revision is approved; then the change runs once with its own audit row`
- Test: `tests/ui/evry/review.test.mjs`: `AC:INH-REGRESSION-CONFIRM-REPLAY INV-approve-runs-once: a first approval saves its change without any other request; its replay saves nothing again`
- Browser, behavior proof (acts and checks the result), from state new-chat:

```bash
agent-browser find label "Message Evry" fill "Change Maria's city to Dallas"
agent-browser find role button click --name "Send" --exact
agent-browser wait --load networkidle
agent-browser find role heading text --name "Review before saving" --exact
agent-browser find role button click --name "Approve" --exact
agent-browser wait --load networkidle
agent-browser wait --fn "((x,l=[])=>/json/.test(document.contentType)?(JSON.parse(document.body.firstChild.textContent,(k,v)=>(v===Object(v)||l.push(String(v)),v)),l.includes(x)):[...document.querySelectorAll('body *')].some(e=>e.checkVisibility()&&e.innerText?.trim()===x))(\"Approved by you\")"
agent-browser open "$ORIGIN/people"
agent-browser wait --load networkidle
agent-browser find role link click --name "Maria Santos" --exact
agent-browser wait --load networkidle
agent-browser wait --fn "((x,l=[])=>/json/.test(document.contentType)?(JSON.parse(document.body.firstChild.textContent,(k,v)=>(v===Object(v)||l.push(String(v)),v)),l.includes(x)):[...document.querySelectorAll('body *')].some(e=>e.checkVisibility()&&e.innerText?.trim()===x))(\"Dallas\")"
```

#### evry.review#revise-or-cancel

Revise replaces the prepared change and voids the earlier approval; Cancel ends it with nothing saved.

- Operations: evry.reviseProposal, evry.cancelProposal
- Catalog: EVR-011, EVR-012
- Cases: UI45-002
- Test: `tests/ui/evry/review.test.mjs`: `AC:UI45-002 AC:INH-REGRESSION-CONFIRM-REPLAY INV-lost-approval: a revised change saves once (${engine})`
- Test: `tests/evry/execution/proposals.test.mts`: `AC:UI45-004 AC:UI45-003 AC:INH-REGRESSION-REVISED-APPROVAL AC:INH-REGRESSION-TEMPLATE-EDIT AC:INH-REGRESSION-CONFIRM-REPLAY AC:UI45-005 AC:AUDIT-002 INV-budget: nothing changes until the exact current revision is approved; then the change runs once with its own audit row`
- Test: `tests/evry/execution/proposals.test.mts`: `AC:INH-REGRESSION-EXPIRED-APPROVAL AC:UI45-004 AC:SEC-12 an approval at or after expiry, even one that lapses while the effect waits, or a cancelled one, starts nothing`

#### evry.review#photo

A photo attached in the panel's one attach control is staged privately in that conversation; a People photo review shows it only to its owner while the review lasts, approval needs it, and the approved photo is bound to one person once.

- No operation: the panel stages the photo as a conversation attachment (packages/evry/src/attachments/store.ts) and, for the user's own account photo, through the Settings avatar upload (conversation/photoActions.ts); the review card reads it back from packages/evry/src/proposals/store.ts; none is an Evry catalog operation
- Catalog: EVR-025
- Cases: UI45-003
- Test: `tests/evry/adapters/people/commands/commands.test.mts`: `AC:UI45-003 a photo proposal's owner sees the exact attached photo while the review lasts; approval needs it`
- Test: `tests/evry/runtime/photo-attachments.test.mts`: `an Owner's attached photo becomes Priya's People photo only after Approve, and the effect runs once`
- Browser, presence proof only (the control is there; the tests prove the outcome), from state new-chat:

```bash
agent-browser find role button text --name "Attach a file" --exact
```
