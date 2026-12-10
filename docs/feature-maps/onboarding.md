# Feature map: onboarding

Generated from [`apps/web/src/features/onboarding/feature-map.json`](../../apps/web/src/features/onboarding/feature-map.json) by `node tools/ci/feature-maps.ts --write`. Do not edit by hand.
Personas, sign-in and what the checker cannot catch: [README](README.md).

```mermaid
flowchart LR
  rail(["rail"])
  s0_link2(["link /onboarding"])
  s1_link0(["link /onboarding"])
  s2_link0(["link /onboarding"])
  s4_link0(["link /design/onboarding"])
  x_overview_home(["overview.home"])
  s0["onboarding.setup<br/>/onboarding"]
  rail -- "Set up your church" --> s0
  x_overview_home -- "path" --> s0
  s0_link2 --> s0
  s0 -.- s0_st0(("create-church"))
  s0 -.- s0_st1(("choose-start"))
  s0 -.- s0_st2(("member"))
  s0 -.- s0_st3(("organization"))
  s0 -.- s0_st4(("signed-out"))
  s0 -.- s0_st5(("confirm-email (manual)"))
  s0 -.- s0_st6(("org-name (manual)"))
  s0 -.- s0_st7(("mail-delayed (manual)"))
  s0 --- s0_b0["create-church<br/>tests + cases + browser behavior"]
  s0 --- s0_b1["discovery<br/>tests + cases + browser behavior"]
  s0 --- s0_b2["confirm-resend<br/>tests"]
  s0 --- s0_b3["mail-delayed<br/>tests"]
  s1["onboarding.code-connection<br/>no page"]
  s1_link0 --> s1
  s1 -.- s1_st0(("code-disclosure (manual)"))
  s1 --- s1_b0["code-connection<br/>tests"]
  s2["onboarding.closed-church<br/>no page"]
  s2_link0 --> s2
  s2 -.- s2_st0(("church-deletion (manual)"))
  s2 --- s2_b0["signs-in-to-account<br/>tests"]
  s3["onboarding.steps<br/>no page"]
  s0 -- "path" --> s3
  s3 -.- s3_st0(("journey (setup)"))
  s3 -.- s3_st1(("owner-finished"))
  s3 --- s3_b0["journey<br/>tests + cases + browser behavior"]
  s3 --- s3_b1["lead<br/>tests + cases"]
  s3 --- s3_b2["finish-and-resume<br/>tests + cases + browser presence"]
  s4["onboarding.design-preview<br/>/design/onboarding"]
  s4_link0 --> s4
  s4 -.- s4_st0(("new-planter"))
  s5["onboarding.discovery-home<br/>/my-discovery"]
  rail -- "Home" --> s5
  s5 -.- s5_st0(("linked"))
  s5 -.- s5_st1(("seat"))
  s5 --- s5_b0["starter-steps<br/>tests + cases + browser behavior"]
  s5 --- s5_b1["start-church<br/>tests + cases"]
  s5 --- s5_b2["steps-carried<br/>tests + cases"]
  s5 --- s5_b3["steps-private<br/>tests + cases"]
```

## Surfaces

### onboarding.setup

The account's way into a church: create one, or explore first in a private Discovery space. A member, an organization seat and a signed-out visitor are each sent elsewhere.

- Routes: `/onboarding`
- Endpoints: `/onboarding/read`
- Personas: `signup` write, `triage` write, `resident` write, `owner` write, `member` read, `network` none, `visitor` none
- Catalog: IDN-013, IDN-016

Reach:

- Rail "Set up your church" for `signup`
- From overview.home as `signup`:

```bash
agent-browser open "$ORIGIN/overview"
agent-browser wait --load networkidle
```

- Link `/onboarding`

States:

- **create-church**: URL `/onboarding?step=church`; heading "Start your church"; textbox "Church name"; combobox "Time zone"; button "Create church". As `signup`, on the QA seed:

```bash
agent-browser open "$ORIGIN/onboarding"
agent-browser wait --load networkidle
agent-browser wait --url "**/onboarding?step=church"
agent-browser find role heading text --name "Start your church" --exact
agent-browser find role textbox text --name "Church name" --exact
agent-browser find role combobox text --name "Time zone" --exact
agent-browser find role button text --name "Create church" --exact
```

- **choose-start**: heading "How do you want to start?"; radio containing "Start a church"; radio containing "Explore in Discovery". As `triage`, on the QA seed:

```bash
agent-browser open "$ORIGIN/onboarding"
agent-browser wait --load networkidle
agent-browser find role heading text --name "How do you want to start?" --exact
agent-browser find role radio text --name "Start a church"
agent-browser find role radio text --name "Explore in Discovery"
```

- **member**: heading "Setup belongs to the Owner"; link "Go to your church". As `member`, on the QA seed:

```bash
agent-browser open "$ORIGIN/onboarding"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Setup belongs to the Owner" --exact
agent-browser find role link text --name "Go to your church" --exact
```

- **organization**: URL `/network`; no text "Start your church". As `network`, on the QA seed:

```bash
agent-browser open "$ORIGIN/onboarding"
agent-browser wait --load networkidle
agent-browser wait --url "**/network"
agent-browser wait --fn "!document.body.innerText.includes(\"Start your church\")"
```

- **signed-out**: URL `/signin?returnTo=%2Fonboarding`. As `visitor`, on the QA seed:

```bash
agent-browser open "$ORIGIN/onboarding"
agent-browser wait --load networkidle
agent-browser wait --url "**/signin?returnTo=%2Fonboarding"
```

- **confirm-email**: heading "Confirm your email first"; button "I’ve confirmed it"; button "Send the link again". Not scripted: sign up on /register, sign in and open /onboarding before opening the confirmation link.
- **org-name**: textbox "Church name". Not scripted: confirmed legacy church.
- **mail-delayed**: text containing "Confirmation email is delayed.". Not scripted: sign up with an unconfirmed address and open /onboarding with the outbound-mail switch off (bin/flag set outbound-mail off --all on the app's own database; turn it back on afterwards).

#### onboarding.setup#create-church

A name, a time zone (filled from the browser) and the self-setup box create the church in Phase 1, with you as Owner.

- Operations: onboarding.createPlant
- Catalog: IDN-013
- Cases: TARGET-IDN-013
- Test: `tests/integration/onboarding/onboarding.test.mts`: `AC:TARGET-IDN-011 AC:TARGET-IDN-013 AC:ROLE43-003 AC:ROLE43-014 AC:DC-021 AC:DC-027 AC:DC-029 AC:DC-031 creation is atomic, ungated, leader bootstrap and replay never demote`
- Browser, behavior proof (acts and checks the result), from state create-church:

```bash
agent-browser find label "Church name" fill "Map Test Church"
agent-browser find role checkbox click --name "I’m setting up this church myself" --exact
agent-browser wait --load networkidle
agent-browser find role button click --name "Create church" --exact
agent-browser wait --load networkidle
agent-browser find role heading text --name "Where is"
agent-browser open "$ORIGIN/onboarding?step=church"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Map Test Church"
agent-browser find role heading text --name "Church created" --exact
```

#### onboarding.setup#discovery

An account that is not ready to plant opens Discovery, a private space with no church and no seat, and comes back to it on the next visit.

- Operations: discovery.create
- Catalog: IDN-016
- Cases: TARGET-IDN-016
- Test: `tests/integration/onboarding/onboarding.test.mts`: `AC:TARGET-IDN-016 AC:AF-012 AC:DC-001 Discovery is explicit and seatless; conversion transfers only selected current pairs`
- Browser, behavior proof (acts and checks the result), from state choose-start:

```bash
agent-browser find role radio click --name "Explore in Discovery"
agent-browser wait --load networkidle
agent-browser find role button click --name "Continue" --exact
agent-browser wait --load networkidle
agent-browser find role heading text --name "Explore before you plant" --exact
agent-browser find role button click --name "Open Discovery" --exact
agent-browser wait --load networkidle
agent-browser open "$ORIGIN/onboarding"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Discovery" --exact
agent-browser find role button text --name "Start your church" --exact
```

#### onboarding.setup#confirm-resend

Confirm your email first names the address and sends the link again, under the limit of other identity mail.

- No operation: the resend runs through the Better Auth handler at /api/auth
- Catalog: IDN-013
- Test: `tests/integration/identity/identity.test.mts`: `AC:TARGET-IDN-030 INV-identity: sign-up queues one confirmation email, a resend queues one more, a resend past the reset budget queues none, and the link confirms the account`

#### onboarding.setup#mail-delayed

With email paused, Confirm your email first says confirmation email is delayed.

- No operation: reads the mail switch while it renders; no command runs
- Catalog: IDN-013
- Test: `tests/integration/flags/mail-delay.test.mts`: `a refused reply is not read as delayed, and the waiting screens follow the switch on each request`

### onboarding.code-connection

Setup for an account made with an organization's sign-up code: church plant setup shows what that organization can see once connected, and the plant or Discovery account is connected when it is created.

- Routes: none
- Personas: `signup` write
- Catalog: IDN-013, IDN-016, IDN-020

Reach:

- Link `/onboarding`

States:

- **code-disclosure**: region containing "can see once connected"; button "Create church". Not scripted: sign up as a church plant with an organization's sign-up code, confirm the email, then open /onboarding.

#### onboarding.code-connection#code-connection

An account made with an organization code is connected to that organization when it creates its church plant, sharing every category, or when Discovery starts, with foundations sharing off.

- Operations: onboarding.createPlant, discovery.create
- Catalog: IDN-013, IDN-016, IDN-020
- Test: `tests/integration/identity/organization-codes.test.mts`: `a new account made with an organization code confirms its email, sets up a church plant and is connected at once, sharing every category`
- Test: `tests/integration/identity/organization-codes.test.mts`: `a new account made with an organization code that picks Discovery is connected when Discovery starts, with foundations sharing off`

### onboarding.closed-church

On the same page, an account whose only church is pending deletion or closed: no setup, only Your account and, while the deletion can be cancelled, the cancel page.

- Routes: none
- Personas: `owner` none, `visitor` none

Reach:

- Link `/onboarding`

States:

- **church-deletion**: heading "Your church is scheduled for deletion"; link "Review or cancel the deletion"; link "Your account". Not scripted: as an Owner, delete the church in Settings > Church profile, then sign in again.

#### onboarding.closed-church#signs-in-to-account

A seat on a church pending deletion signs in to its own account, with Your account and the cancel page.

- No operation: reads the entry while it renders; no command runs
- Catalog: IDN-013
- Test: `tests/integration/settings/deletion-cases.test.mts`: `an Owner whose church is pending deletion signs back in to their own account and deletes it, with no way back into the church`

### onboarding.steps

After the church exists, the Owner's setup steps on the same page: where the church is today, when it launches, who leads it, then Finish.

- Routes: none
- Personas: `signup` write, `owner` write, `member` none
- Catalog: IDN-014, IDN-015

Reach:

- From onboarding.setup as `signup`:

```bash
agent-browser open "$ORIGIN/onboarding?step=journey"
agent-browser wait --load networkidle
```

States:

- **journey**: heading containing "Where is"; radio containing "Launch team formation"; button "Skip for now". As `signup`, after the setup steps below, which create what no seed holds:

```bash
agent-browser open "$ORIGIN/onboarding"
agent-browser wait --load networkidle
agent-browser find label "Church name" fill "Map Onboarding Church"
agent-browser find role checkbox click --name "I’m setting up this church myself" --exact
agent-browser wait --load networkidle
agent-browser find role button click --name "Create church" --exact
agent-browser wait --load networkidle
agent-browser find role heading text --name "Where is"
agent-browser open "$ORIGIN/onboarding?step=journey"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Where is"
agent-browser find role radio text --name "Launch team formation"
agent-browser find role button text --name "Skip for now" --exact
```

- **owner-finished**: URL `/onboarding?step=finish`; heading containing "Welcome to"; heading containing "Phase "; link "See all of Up next"; link "Go to Overview". As `owner`, on the QA seed:

```bash
agent-browser open "$ORIGIN/onboarding"
agent-browser wait --load networkidle
agent-browser wait --url "**/onboarding?step=finish"
agent-browser find role heading text --name "Welcome to"
agent-browser find role heading text --name "Phase "
agent-browser find role link text --name "See all of Up next" --exact
agent-browser find role link text --name "Go to Overview" --exact
```

#### onboarding.steps#journey

Creating the church opens Where you are. Continue on Where you are saves that answer on its own and Launch date saves its answer after; a declared phase then shows as declared and cannot be picked again here.

- Operations: onboarding.declareJourney
- Catalog: IDN-015
- Cases: DC-022, TARGET-IDN-015
- Test: `tests/integration/onboarding/onboarding.test.mts`: `AC:DC-022 AC:DC-032 explicit journey allows 0..6 once with fixed reason; launch and phase commit together`
- Test: `tests/integration/onboarding/onboarding.test.mts`: `AC:TARGET-IDN-015 Where you are saves on its own and Launch date stays unanswered until the Owner answers it`
- Test: `tests/integration/onboarding/onboarding.test.mts`: `AC:TARGET-IDN-015 AC:DC-030 unsure, discerning and skip preserve phase and launch; finish preserves real gaps`
- Test: `tests/unit/onboarding/model.test.mjs`: `Creating the church goes straight to Where you are, with no church-is-set-up step between`
- Browser, behavior proof (acts and checks the result), from state journey:

```bash
agent-browser find role radio click --name "Launch team formation"
agent-browser wait --load networkidle
agent-browser find role button click --name "Continue" --exact
agent-browser wait --load networkidle
agent-browser find role radio click --name "No date yet"
agent-browser wait --load networkidle
agent-browser find role button click --name "Save and continue" --exact
agent-browser wait --load networkidle
agent-browser find role heading text --name "Will you lead"
agent-browser open "$ORIGIN/onboarding?step=journey"
agent-browser wait --load networkidle
agent-browser find role heading text --name "You declared Phase"
! agent-browser find role radio text --name "Launch team formation"
```

#### onboarding.steps#lead

Yes, I lead it adds one lead role and gives it to the planter; No assigns nothing; a role someone already holds is kept.

- Operations: identity.answerLeadOnboarding
- Catalog: IDN-014
- Cases: TARGET-IDN-014
- Test: `tests/integration/onboarding/onboarding.test.mts`: `AC:TARGET-IDN-014 AC:ROLE43-004 AC:ROLE43-005 lead answer uses the linked Owner, ordinary role only, and occupied roles conflict`
- Test: `tests/integration/onboarding/onboarding.test.mts`: `AC:TARGET-IDN-014 the Senior pastor fill is off by default and only a Yes answer can carry it`

#### onboarding.steps#finish-and-resume

Finish setup records completion and keeps real gaps; the one closing screen is headed Welcome to the church, shows its phase, the Launch Sunday countdown and the first three Up next steps, then the answers and Go to Overview; a returning Owner picks up at the first unanswered step.

- Operations: onboarding.complete, onboarding.getResume
- Catalog: IDN-015
- Cases: TARGET-IDN-015
- Test: `tests/integration/onboarding/onboarding.test.mts`: `AC:TARGET-IDN-015 AC:DC-030 unsure, discerning and skip preserve phase and launch; finish preserves real gaps`
- Test: `tests/integration/onboarding/onboarding.test.mts`: `AC:DC-001 AC:DC-027 account drafts stay private through conversion; resume uses only actual current plant values`
- Browser, presence proof only (the control is there; the tests prove the outcome), from state owner-finished:

```bash
agent-browser find role button text --name "Review answers" --exact
```

### onboarding.design-preview

A design preview of the onboarding screens with sample accounts and no database. Production returns 404.

- Routes: `/design/onboarding`
- Personas: `visitor` read

Reach:

- Link `/design/onboarding`

States:

- **new-planter**: heading "Start your church"; combobox "Preview account". As `visitor`, on the QA seed:

```bash
agent-browser open "$ORIGIN/design/onboarding"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Start your church" --exact
agent-browser find role combobox text --name "Preview account" --exact
```

### onboarding.discovery-home

The Discovery home for a planter with no seat: the foundations with what is read, the starter steps with how many are done, the Wiki, private documents, Evry, the sending church or network by name, and Start a church.

- Routes: `/my-discovery`
- Personas: `discovery` write, `resident` read, `owner` none, `visitor` none
- Catalog: IDN-016

Reach:

- Rail "Home" for `discovery`, `resident`

States:

- **linked**: heading "Foundations"; link "Open Tasks"; link "Open the Wiki"; link "Start a church". As `discovery`, on the QA seed:

```bash
agent-browser open "$ORIGIN/my-discovery"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Foundations" --exact
agent-browser find role link text --name "Open Tasks" --exact
agent-browser find role link text --name "Open the Wiki" --exact
agent-browser find role link text --name "Start a church" --exact
```

- **seat**: URL `/overview`. As `owner`, on the QA seed:

```bash
agent-browser open "$ORIGIN/my-discovery"
agent-browser wait --load networkidle
agent-browser wait --url "**/overview"
```

#### onboarding.discovery-home#starter-steps

The starter steps card says how many of the six are done and opens Tasks.

- No operation: The card shows the steps the planter already has, and its link only opens Tasks.
- Catalog: IDN-016
- Cases: TARGET-IDN-016
- Test: `tests/integration/onboarding/discovery-steps.test.mts`: `AC:TARGET-IDN-016 a Discovery planter reads the six Phase 0 steps, all open, with their catalog titles`
- Browser, behavior proof (acts and checks the result), from state linked:

```bash
agent-browser find role link click --name "Open Tasks" --exact
agent-browser wait --load networkidle
agent-browser wait --url "**/tasks"
agent-browser find role heading text --name "Starter steps" --exact
```

#### onboarding.discovery-home#start-church

Start a church names each sending church or network, asks for the time zone the church and its carried tasks use, keeps every link unless the planter ends it, and says who can cover the seat.

- Operations: discovery.convertToPlant
- Catalog: IDN-016
- Cases: TARGET-IDN-016
- Test: `tests/integration/onboarding/onboarding.test.mts`: `AC:TARGET-IDN-016 INV-conversion: a link ends only when the request names it, and a kept link turns on no sharing`

#### onboarding.discovery-home#steps-carried

Starting a church, natively or through Evry, brings every step into the church's Tasks once, as ordinary tasks assigned to the planter: checked-off steps complete with their time and the planter in the history, open ones undated.

- Operations: discovery.convertToPlant
- Catalog: IDN-016
- Cases: TARGET-IDN-016
- Test: `tests/integration/onboarding/discovery-steps.test.mts`: `AC:TARGET-IDN-016 AC:TARGET-TSK-015 conversion carries every step into the church as an ordinary task, once`
- Test: `tests/integration/onboarding/discovery-steps.test.mts`: `AC:TARGET-IDN-016 a conversion that fails carries no task and keeps the steps`
- Test: `tests/evry/adapters/documents/account.test.mts`: `AC:TARGET-IDN-016 INV-discovery-steps: a church started through Evry carries the planter's starter steps as tasks, the done ones complete`

#### onboarding.discovery-home#steps-private

Only the planter reads or changes their starter steps. Another account, a seat and a sending church or network director are refused on the server, whatever the foundations switch says.

- Operations: discovery.setStep
- Catalog: IDN-016
- Cases: TARGET-IDN-016
- Test: `tests/integration/onboarding/discovery-steps.test.mts`: `AC:TARGET-IDN-016 INV-privacy: only the planter reads or changes their steps; a director never sees them`
