# Feature map: settings

Generated from [`apps/web/src/features/settings/feature-map.json`](../../apps/web/src/features/settings/feature-map.json) by `node tools/ci/feature-maps.ts --write`. Do not edit by hand.
Personas, sign-in and what the checker cannot catch: [README](README.md).

```mermaid
flowchart LR
  s0_link1(["link /settings/{section}"])
  s3_link0(["link /account-deletion"])
  s3_link1(["link /workspace-deletion"])
  s3_link2(["link /organization-deletion"])
  s3_link3(["link /confirm-email?token={token}"])
  s4_link0(["link /design/settings/{section}"])
  s4_link1(["link /design/restricted/{flow}"])
  x_communication_messages(["communication.messages"])
  s0["settings.dialog<br/>/settings /settings/[section]"]
  x_communication_messages -- "button containing #quot;account menu#quot;, then menuitem #quot;Your account#quot;" --> s0
  s0_link1 --> s0
  s0 -.- s0_st0(("church"))
  s0 -.- s0_st1(("member"))
  s0 -.- s0_st2(("signed-out"))
  s0 -.- s0_st3(("rail-settings"))
  s0 --- s0_b0["section-address<br/>tests + browser behavior"]
  s0 --- s0_b1["church-profile<br/>tests + cases + browser behavior"]
  s0 --- s0_b2["lead-planter<br/>tests"]
  s1["settings.account<br/>no page"]
  s0 -- "link #quot;Your account#quot;" --> s1
  s1 -.- s1_st0(("account"))
  s1 -.- s1_st1(("mail-delayed (manual)"))
  s1 --- s1_b0["rename<br/>tests + browser behavior"]
  s1 --- s1_b1["photo<br/>tests + cases + browser presence"]
  s1 --- s1_b2["mail-delayed<br/>tests"]
  s1 --- s1_b3["wiki-default<br/>tests"]
  s2["settings.brand<br/>no page"]
  s0 -- "link #quot;Brand kit#quot;" --> s2
  s2 -.- s2_st0(("kit"))
  s2 --- s2_b0["primary-color<br/>tests + cases + browser behavior"]
  s2 --- s2_b1["logo<br/>tests + cases + browser presence"]
  s3["settings.restricted<br/>/account-deletion /workspace-deletion /organization-deletion /confirm-email"]
  s3_link0 --> s3
  s3_link1 --> s3
  s3_link2 --> s3
  s3_link3 --> s3
  s3 -.- s3_st0(("account-deletion"))
  s3 -.- s3_st1(("workspace-deletion"))
  s3 -.- s3_st2(("organization-deletion"))
  s3 -.- s3_st3(("confirm-no-token"))
  s3 -.- s3_st4(("confirm-signed-out"))
  s3 --- s3_b0["deletion-proof<br/>tests + cases + browser behavior"]
  s4["settings.design-preview<br/>/design/settings/[[...section]] /design/restricted/[flow]"]
  s4_link0 --> s4
  s4_link1 --> s4
  s4 -.- s4_st0(("settings-section"))
  s4 -.- s4_st1(("restricted-flow"))
```

## Surfaces

### settings.dialog

Settings: a dialog over the page underneath, one address per section, offering the sections this seat may change.

- Routes: `/settings`, `/settings/[section]`
- Endpoints: `/settings/read`
- Personas: `owner` write, `admin` write, `member` write, `resident` write, `visitor` none
- Catalog: IDN-010, IDN-011

Reach:

- From communication.messages as `owner`:

```bash
agent-browser find role button click --name "account menu"
agent-browser wait --load networkidle
agent-browser find role menuitem click --name "Your account" --exact
agent-browser wait --load networkidle
agent-browser wait --url "**/settings/account"
```

- Link `/settings/{section}` where `{section}` is a section key: church, brand, notifications, wiki-sources or account

States:

- **church**: dialog "Church profile"; textbox "Church name"; link "Brand kit"; link "Your account". As `owner`, on the QA seed:

```bash
agent-browser open "$ORIGIN/settings"
agent-browser wait --load networkidle
agent-browser find role dialog text --name "Church profile" --exact
agent-browser find role textbox text --name "Church name" --exact
agent-browser find role link text --name "Brand kit" --exact
agent-browser find role link text --name "Your account" --exact
```

- **member**: dialog "Notifications"; link "Your account"; no link "Church profile"; no link "Brand kit". As `member`, on the QA seed:

```bash
agent-browser open "$ORIGIN/settings"
agent-browser wait --load networkidle
agent-browser find role dialog text --name "Notifications" --exact
agent-browser find role link text --name "Your account" --exact
! agent-browser find role link text --name "Church profile" --exact
! agent-browser find role link text --name "Brand kit" --exact
```

- **signed-out**: URL `/signin?returnTo=%2Fsettings%2Faccount`. As `visitor`, on the QA seed:

```bash
agent-browser open "$ORIGIN/settings/account"
agent-browser wait --load networkidle
agent-browser wait --url "**/signin?returnTo=%2Fsettings%2Faccount"
```

- **rail-settings**: URL `/settings/church`; dialog "Church profile". As `owner`, on the QA seed:

```bash
agent-browser open "$ORIGIN/communication"
agent-browser wait --load networkidle
agent-browser find role link click --name "Settings" --exact
agent-browser wait --load networkidle
agent-browser wait --url "**/settings/church"
agent-browser find role dialog text --name "Church profile" --exact
```

#### settings.dialog#section-address

Each section has its own address; choosing one in the dialog's list writes it.

- No operation: settings.getSection is implemented as a property of the settings reader (packages/domain/src/settings/sections.ts:497), which the checker does not take for a declaration
- Catalog: IDN-010
- Test: `tests/integration/settings/settings.test.mts`: `INV-performance: each settings section reads in one statement on the pool, without a transaction`
- Test: `tests/unit/settings/drafts-model.test.mjs`: `INV-draft-model: random interleavings keep the invariant`
- Browser, behavior proof (acts and checks the result), from state church:

```bash
agent-browser find role link click --name "Your account" --exact
agent-browser wait --load networkidle
agent-browser wait --url "**/settings/account"
agent-browser find role dialog text --name "Your account" --exact
agent-browser find role textbox text --name "Your name" --exact
```

#### settings.dialog#church-profile

An Owner saves the church profile, and the new church name shows across the app.

- Operations: plant.updateProfile
- Catalog: IDN-011
- Cases: TARGET-IDN-010, TARGET-IDN-011
- Test: `tests/integration/settings/settings.test.mts`: `AC:TARGET-IDN-010 AC:TARGET-IDN-011 AC:ROLE43-002 AC:ROLE43-005 scoped settings preserve nullable locality and reject stale or foreign saves`
- Browser, behavior proof (acts and checks the result), from state church:

```bash
agent-browser find label "Church name" fill "Harvest Point (QA) Map"
agent-browser find role button click --name "Save" --exact
agent-browser wait --load networkidle
agent-browser wait --fn "((x,l=[])=>/json/.test(document.contentType)?(JSON.parse(document.body.firstChild.textContent,(k,v)=>(v===Object(v)||l.push(String(v)),v)),l.includes(x)):[...document.querySelectorAll('body *')].some(e=>e.checkVisibility()&&e.innerText?.trim()===x))(\"No unsaved changes.\")"
agent-browser open "$ORIGIN/overview"
agent-browser wait --load networkidle
agent-browser wait --text "Harvest Point (QA) Map"
```

#### settings.dialog#lead-planter

Church profile names the lead planter; the Owner hands the lead role to another live person of the church, and the old holder's tenure ends.

- No operation: settings.setLeadPlanter is an app-native settings command outside the operation catalog, like settings.saveChurch, and stays out of Evry (D-2943)
- Catalog: IDN-014
- Test: `tests/integration/settings/settings.test.mts`: `AC:TARGET-IDN-014 the Owner of a church converted from Discovery hands the lead planter role to another live person in Settings`
- Test: `tests/integration/onboarding/onboarding.test.mts`: `AC:TARGET-IDN-014 AC:TARGET-IDN-016 converting a Discovery names the planter lead planter, and creating a church directly still asks`

### settings.account

Your account: your name, photo, email, password and sessions, and deleting the account.

- Routes: none
- Endpoints: `/api/accounts/[accountId]/avatar/[versionId]`
- Personas: `owner` write, `admin` write, `member` write, `resident` write
- Catalog: IDN-006, IDN-007, IDN-010, WIKI-001

Reach:

- From settings.dialog as `owner`:

```bash
agent-browser find role link click --name "Your account" --exact
agent-browser wait --load networkidle
agent-browser wait --url "**/settings/account"
```

States:

- **account**: dialog "Your account"; textbox "Your name"; button "Add photo"; button "Change password". As `member`, on the QA seed:

```bash
agent-browser open "$ORIGIN/settings/account"
agent-browser wait --load networkidle
agent-browser find role dialog text --name "Your account" --exact
agent-browser find role textbox text --name "Your name" --exact
agent-browser find role button text --name "Add photo" --exact
agent-browser find role button text --name "Change password" --exact
```

- **mail-delayed**: text containing "Its link works for 24 hours from your request". Not scripted: as owner, open /settings/account, choose Change by the email and send a link with the outbound-mail switch off (bin/flag set outbound-mail off --all on the app's own database; turn it back on afterwards).

#### settings.account#rename

Saving Your name changes the name the app shows for you, starting with the account menu.

- Operations: settings.saveSection
- Catalog: IDN-010
- Test: `tests/integration/settings/settings.test.mts`: `INV-account-revision people/peo-3: Your account and notifications share one revision; a save in one moves the other's and the old revision is refused`
- Browser, behavior proof (acts and checks the result), from state account:

```bash
agent-browser find label "Your name" fill "Ruth Map Allen"
agent-browser find role button click --name "Save" --exact
agent-browser wait --load networkidle
agent-browser wait --fn "((x,l=[])=>/json/.test(document.contentType)?(JSON.parse(document.body.firstChild.textContent,(k,v)=>(v===Object(v)||l.push(String(v)),v)),l.includes(x)):[...document.querySelectorAll('body *')].some(e=>e.checkVisibility()&&e.innerText?.trim()===x))(\"No unsaved changes.\")"
agent-browser open "$ORIGIN/overview"
agent-browser wait --load networkidle
agent-browser find role button text --name "Ruth Map Allen"
```

#### settings.account#photo

Add photo uploads a private photo that only seat holders who share a church or a current link can load.

- Operations: account.requestAvatarUpload, account.finalizeAvatar
- Catalog: IDN-006
- Cases: TARGET-IDN-006
- Test: `tests/integration/settings/settings.test.mts`: `AC:TARGET-IDN-006 AC:SEC-07 AC:PROVIDER48-002 avatar verifies private bytes, atomically changes the reference and denies old/foreign versions`
- Test: `tests/integration/settings/settings.test.mts`: `AC:TARGET-IDN-006: seat holders in the same church load each other's current photo; nobody else does`
- Browser, presence proof only (the control is there; the tests prove the outcome), from state account:

```bash
agent-browser find role button text --name "Add photo" --exact
```

#### settings.account#mail-delayed

With email paused, an email change is requested and the result says the email to the new address is delayed.

- No operation: the email change runs through the credential service, which is no catalog command
- Catalog: IDN-010
- Test: `tests/integration/flags/mail-delay.test.mts`: `an email change with mail off says delayed and queues the mail with the same proof; back on it answers as before`

#### settings.account#wiki-default

A seat in a church plant that reads a sending church or network's Wiki picks Your default wiki source under Wiki and saves it; other seats see no setting.

- Operations: wiki.setDefaultSource
- Catalog: WIKI-001
- Test: `tests/integration/wiki/default-source.test.mts`: `INV-wiki-default-source: a seat saves its own default among Everyfield and the organizations sharing Wiki, refusals store nothing, and the plant's order is untouched`
- Test: `tests/integration/wiki/default-source.test.mts`: `INV-wiki-default-source: one account keeps a separate default in each plant it joins, and an account with no plant seat has none`

### settings.brand

Brand kit: logos, colors with their contrast, fonts and letterhead that church documents use.

- Routes: none
- Endpoints: `/api/brand/assets/[id]`
- Personas: `owner` write, `admin` write, `member` none
- Catalog: BRD-001, BRD-002, BRD-003

Reach:

- From settings.dialog as `owner`:

```bash
agent-browser find role link click --name "Brand kit" --exact
agent-browser wait --load networkidle
agent-browser wait --url "**/settings/brand"
```

States:

- **kit**: dialog "Brand kit"; heading "Logos and images"; textbox "Primary color". As `owner`, on the QA seed:

```bash
agent-browser open "$ORIGIN/settings/brand"
agent-browser wait --load networkidle
agent-browser find role dialog text --name "Brand kit" --exact
agent-browser find role heading text --name "Logos and images" --exact
agent-browser find role textbox text --name "Primary color" --exact
```

#### settings.brand#primary-color

A saved primary color stays with its contrast reading when the kit opens again.

- Operations: brand.saveSettings
- Catalog: BRD-003
- Cases: CASE-BRD-003
- Test: `tests/integration/branding/branding.test.mts`: `AC:CASE-BRD-003 colors, contrast, primary required, revision conflict, audit`
- Browser, behavior proof (acts and checks the result), from state kit:

```bash
agent-browser find label "Primary color" fill "#2F6F4E"
agent-browser find role button click --name "Save" --exact
agent-browser wait --load networkidle
agent-browser wait --fn "((x,l=[])=>/json/.test(document.contentType)?(JSON.parse(document.body.firstChild.textContent,(k,v)=>(v===Object(v)||l.push(String(v)),v)),l.includes(x)):[...document.querySelectorAll('body *')].some(e=>e.checkVisibility()&&e.innerText?.trim()===x))(\"No unsaved changes.\")"
agent-browser open "$ORIGIN/settings/brand"
agent-browser wait --load networkidle
agent-browser wait --text "passes text"
```

#### settings.brand#logo

Choose file uploads a logo or image with its alt text; the stored file is a private, trimmed copy that only this church plant's Owner and Admin can load. The tests prove the upload; the browser proof shows the control.

- Operations: brand.uploadAsset
- Catalog: BRD-002
- Cases: CASE-BRD-002
- Test: `tests/integration/branding/branding.test.mts`: `AC:CASE-BRD-002 alt-text-required and unsupported types refuse before anything is stored`
- Test: `tests/integration/branding/branding.test.mts`: `AC:CASE-BRD-002 the 960 x 380 SVG is trimmed and stored as a private PNG with a 3.0 aspect ratio`
- Test: `tests/integration/branding/branding.test.mts`: `AC:CASE-BRD-002 finalize attaches only this church plant's ready brand_asset file`
- Test: `tests/integration/branding/branding.test.mts`: `AC:CASE-BRD-002 a held tag is answered from the authorized read with no storage read, and never for a revoked viewer`
- Browser, presence proof only (the control is there; the tests prove the outcome), from state kit:

```bash
agent-browser find role heading text --name "Logos and images" --exact
agent-browser find role button text --name "Choose file" --exact
```

### settings.restricted

The pages outside the app that a deletion request or an email-change link opens.

- Routes: `/account-deletion`, `/workspace-deletion`, `/organization-deletion`, `/confirm-email`
- Endpoints: `/organization-deletion/read`
- Personas: `visitor` write, `owner` write
- Catalog: IDN-007, IDN-026

Reach:

- Link `/account-deletion`
- Link `/workspace-deletion`
- Link `/organization-deletion`
- Link `/confirm-email?token={token}` where `{token}` is the proof in the email-change message

States:

- **account-deletion**: heading "Your account deletion"; textbox "Email"; button "Continue". As `visitor`, on the QA seed:

```bash
agent-browser open "$ORIGIN/account-deletion"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Your account deletion" --exact
agent-browser find role textbox text --name "Email" --exact
agent-browser find role button text --name "Continue" --exact
```

- **workspace-deletion**: heading "Church plant account deletion"; button "Continue". As `visitor`, on the QA seed:

```bash
agent-browser open "$ORIGIN/workspace-deletion"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Church plant account deletion" --exact
agent-browser find role button text --name "Continue" --exact
```

- **organization-deletion**: heading "Organization deletion"; button "Continue". As `visitor`, on the QA seed:

```bash
agent-browser open "$ORIGIN/organization-deletion"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Organization deletion" --exact
agent-browser find role button text --name "Continue" --exact
```

- **confirm-no-token**: heading "This link does not work"; link "Open Your account". As `owner`, on the QA seed:

```bash
agent-browser open "$ORIGIN/confirm-email"
agent-browser wait --load networkidle
agent-browser find role heading text --name "This link does not work" --exact
agent-browser find role link text --name "Open Your account" --exact
```

- **confirm-signed-out**: URL `/signin?returnTo=%2Fconfirm-email`. As `visitor`, on the QA seed:

```bash
agent-browser open "$ORIGIN/confirm-email"
agent-browser wait --load networkidle
agent-browser wait --url "**/signin?returnTo=%2Fconfirm-email"
```

#### settings.restricted#deletion-proof

The deletion page opens a request only for the email and password of an account scheduled for deletion; anything else gets one refusal.

- No operation: no code is named account.getDeletionStatus; the deletion status read lives in packages/domain/src/settings/deletion.ts
- Catalog: IDN-026
- Cases: TARGET-IDN-026
- Test: `tests/integration/settings/settings.test.mts`: `AC:DEL58-002 INV-performance: a fresh password proof opens only the account's current request; status and cancel stay small`
- Test: `tests/integration/settings/settings.test.mts`: `AC:DEL58-001 AC:DEL58-002 AC:DEL58-003 AC:DEL58-005 AC:TARGET-IDN-026 AC:ROLE43-017 AC:DEL58-004 personal deletion suspends immediately and only fresh exact proof cancels`
- Browser, behavior proof (acts and checks the result), from state account-deletion:

```bash
agent-browser find label "Email" fill "nobody@example.test"
agent-browser find label "Password" fill "not-the-password-1"
agent-browser find role button click --name "Continue" --exact
agent-browser wait --load networkidle
agent-browser wait --text "This email and password do not match an account that is scheduled for deletion."
```

### settings.design-preview

Design previews of the Settings dialog and the restricted pages, with sample data and no database. Production returns 404.

- Routes: `/design/settings/[[...section]]`, `/design/restricted/[flow]`
- Personas: `visitor` read

Reach:

- Link `/design/settings/{section}` where `{section}` is a section key, or nothing for the page with Settings closed
- Link `/design/restricted/{flow}` where `{flow}` is account-deletion, workspace-deletion or confirm-email

States:

- **settings-section**: heading "Church profile"; link "Your account"; textbox "Church name". As `visitor`, on the QA seed:

```bash
agent-browser open "$ORIGIN/design/settings/church"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Church profile" --exact
agent-browser find role link text --name "Your account" --exact
agent-browser find role textbox text --name "Church name" --exact
```

- **restricted-flow**: heading "Your account is scheduled for deletion"; button "Keep my account". As `visitor`, on the QA seed:

```bash
agent-browser open "$ORIGIN/design/restricted/account-deletion"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Your account is scheduled for deletion" --exact
agent-browser find role button text --name "Keep my account" --exact
```

