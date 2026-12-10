# Feature map: identity

Generated from [`apps/web/src/features/identity/feature-map.json`](../../apps/web/src/features/identity/feature-map.json) by `node tools/ci/feature-maps.ts --write`. Do not edit by hand.
Personas, sign-in and what the checker cannot catch: [README](README.md).

```mermaid
flowchart LR
  s0_link0(["link /signin"])
  s10_link0(["link /settings/seats"])
  s1_link0(["link /home"])
  s3_link0(["link /join/{code}"])
  s4_link0(["link /recover-password"])
  s5_link0(["email password_reset"])
  s6_link0(["email email_verification"])
  s7_link0(["email seat_invitation"])
  s8_link0(["link /home"])
  s9_link1(["link /settings/seats"])
  x_people_list(["people.list"])
  s0["identity.signin<br/>/signin"]
  s0_link0 --> s0
  s0 -.- s0_st0(("form"))
  s0 -.- s0_st1(("invited (manual)"))
  s0 --- s0_b0["wrong-password<br/>tests + cases + browser behavior"]
  s0 --- s0_b1["landing<br/>tests + cases + browser behavior"]
  s0 --- s0_b2["safe-return<br/>tests + cases"]
  s1["identity.home<br/>/home"]
  s1_link0 --> s1
  s1 -.- s1_st0(("signed-out"))
  s1 -.- s1_st1(("plant-seat"))
  s1 -.- s1_st2(("triage-without-seat"))
  s1 --- s1_b0["redirect<br/>tests + cases"]
  s2["identity.register<br/>/register"]
  s0 -- "link #quot;Start your church#quot;" --> s2
  s2 -.- s2_st0(("form"))
  s2 --- s2_b0["register<br/>tests + cases"]
  s2 --- s2_b1["confirmation-mail<br/>tests + cases"]
  s2 --- s2_b2["invite-only<br/>tests"]
  s2 --- s2_b3["kinds<br/>tests"]
  s2 --- s2_b4["pending<br/>tests"]
  s2 --- s2_b5["one-request<br/>tests"]
  s2 --- s2_b6["confirm-help<br/>tests"]
  s3["identity.join<br/>/join/[code]"]
  s3_link0 --> s3
  s3 -.- s3_st0(("invalid"))
  s3 -.- s3_st1(("early-access (manual)"))
  s3 -.- s3_st2(("team (manual)"))
  s3 -.- s3_st3(("organization (manual)"))
  s3 -.- s3_st4(("organization-signed-in (manual)"))
  s3 --- s3_b0["code-sign-up<br/>tests"]
  s3 --- s3_b1["organization-code<br/>tests"]
  s4["identity.recover<br/>/recover-password"]
  s4_link0 --> s4
  s4 -.- s4_st0(("form"))
  s4 -.- s4_st1(("mail-delayed (manual)"))
  s4 --- s4_b0["request-link<br/>tests + cases + browser behavior"]
  s4 --- s4_b1["mail-delayed<br/>tests"]
  s5["identity.reset<br/>/reset-password"]
  s5_link0 --> s5
  s5 -.- s5_st0(("no-token"))
  s5 --- s5_b0["reset<br/>tests + cases"]
  s6["identity.verify-email<br/>/verify-email"]
  s6_link0 --> s6
  s6 -.- s6_st0(("no-token"))
  s6 -.- s6_st1(("already-confirmed (manual)"))
  s6 -.- s6_st2(("expired-resend (manual)"))
  s6 -.- s6_st3(("unreadable (manual)"))
  s6 --- s6_b0["verify<br/>tests"]
  s6 --- s6_b1["next<br/>tests"]
  s6 --- s6_b2["used-link<br/>tests"]
  s6 --- s6_b3["expired-link<br/>tests"]
  s7["identity.invitation<br/>/invitation"]
  s7_link0 --> s7
  s7 -.- s7_st0(("no-proof"))
  s7 -.- s7_st1(("mail-delayed (manual)"))
  s7 -.- s7_st2(("expired (manual)"))
  s7 -.- s7_st3(("other-account (manual)"))
  s7 -.- s7_st4(("seated (manual)"))
  s7 -.- s7_st5(("linked (manual)"))
  s7 --- s7_b0["accept<br/>tests + cases"]
  s7 --- s7_b1["mail-delayed<br/>tests"]
  s7 --- s7_b2["join-address<br/>tests"]
  s7 --- s7_b3["link-states<br/>tests"]
  s8["identity.invitation-offer<br/>/invitation/offer"]
  s8_link0 --> s8
  s8 -.- s8_st0(("offer (manual)"))
  s8 -.- s8_st1(("offer-discovery (manual)"))
  s8 -.- s8_st2(("offer-linked (manual)"))
  s8 --- s8_b0["accept-offered<br/>tests"]
  s9["identity.seats<br/>/settings/seats"]
  x_people_list -- "button containing #quot;account menu#quot;, then menuitem #quot;Seats and invitations#quot;" --> s9
  s9_link1 --> s9
  s9 -.- s9_st0(("manage"))
  s9 -.- s9_st1(("member"))
  s9 -.- s9_st2(("mail-delayed (manual)"))
  s9 -.- s9_st3(("resent (manual)"))
  s9 -.- s9_st4(("expired-invitation (manual)"))
  s9 -.- s9_st5(("delivery-not-sent (manual)"))
  s9 --- s9_b0["invite<br/>tests + cases + browser behavior"]
  s9 --- s9_b1["roles-and-removal<br/>tests + cases + browser presence"]
  s9 --- s9_b2["mail-delayed<br/>tests"]
  s9 --- s9_b3["invitation-times<br/>tests"]
  s9 --- s9_b4["delivery<br/>tests"]
  s10["identity.first-task-offer<br/>no page"]
  s10_link0 --> s10
  s10 -.- s10_st0(("manage"))
  s10 --- s10_b0["first-task-offer<br/>tests + browser behavior"]
```

## Surfaces

### identity.signin

Sign in with email and password, then land where the seat and a safe return address say.

- Routes: `/signin`
- Endpoints: `/api/auth/[...path]`
- Personas: `visitor` write, `owner` write, `signup` write
- Catalog: IDN-001, IDN-028

Reach:

- Link `/signin`

States:

- **form**: heading "Welcome back"; button "Sign in". As `visitor`, on the QA seed:

```bash
agent-browser open "$ORIGIN/signin"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Welcome back" --exact
agent-browser find role button text --name "Sign in" --exact
```

- **invited**: heading "You’re signed in"; link "See your invitation". Not scripted: register from a seat invitation link, confirm the email from its message, then open /signin while still signed in.

#### identity.signin#wrong-password

A wrong password and an unknown address get the same answer.

- No operation: sign-in, recovery and verification run through the Better Auth handler at /api/auth; the catalog's auth.* names are not used in code
- Catalog: IDN-001
- Cases: TARGET-IDN-001
- Test: `tests/integration/identity/identity.test.mts`: `AC:TARGET-IDN-001 INV-nonenumeration: sign-in refuses a wrong password and an unknown address alike, and a deleting account gets no session but is sent to its deletion status`
- Browser, behavior proof (acts and checks the result), from state form:

```bash
agent-browser find label "Email" fill "nobody@example.test"
agent-browser find label "Password" fill "not-the-password-1"
agent-browser find role button click --name "Sign in" --exact
agent-browser wait --load networkidle
agent-browser wait --fn "((x,l=[])=>/json/.test(document.contentType)?(JSON.parse(document.body.firstChild.textContent,(k,v)=>(v===Object(v)||l.push(String(v)),v)),l.includes(x)):[...document.querySelectorAll('body *')].some(e=>e.checkVisibility()&&e.innerText?.trim()===x))(\"Email or password is incorrect.\")"
```

#### identity.signin#landing

An Owner whose setup is finished lands on Overview; an unfinished setup or a new account lands on onboarding.

- No operation: sign-in, recovery and verification run through the Better Auth handler at /api/auth; the catalog's auth.* names are not used in code
- Catalog: IDN-001
- Cases: TARGET-IDN-001
- Test: `tests/ui/identity/landing.test.mjs`: `AC:TARGET-IDN-001 (${name}): an owner whose setup is finished lands on /overview`
- Test: `tests/ui/identity/landing.test.mjs`: `AC:TARGET-IDN-001 (${name}): a new account lands on /onboarding`
- Browser, behavior proof (acts and checks the result), from state form:

```bash
agent-browser find label "Email" fill "<QA_LOGINS.owner>"
agent-browser find label "Password" fill "<QA_PASSWORD>"
agent-browser find role button click --name "Sign in" --exact
agent-browser wait --load networkidle
agent-browser wait --url "**/overview"
agent-browser find role link text --name "Overview" --exact
```

#### identity.signin#safe-return

A safe local return address wins over the landing rule; an unsafe one is ignored and never leaves the site.

- No operation: sign-in, recovery and verification run through the Better Auth handler at /api/auth; the catalog's auth.* names are not used in code
- Catalog: IDN-028
- Cases: TARGET-IDN-028, CASE-ADM-004
- Test: `tests/ui/identity/landing.test.mjs`: `AC:TARGET-IDN-028 INV-safe-return (${name}): an unsafe returnTo is ignored and never leaves the origin`
- Test: `packages/contracts/src/identity/identity.test.mts`: `AC:TARGET-IDN-028 AC:CASE-ADM-004 landingFor sends a finished seat to a safe returnTo, else its home, and setup never skips`

### identity.home

The landing address every home and post-sign-in link uses; it only redirects: a seatless feedback triager to feedback triage, and a seatless account with a pending seat invitation to its own address to the invitation offer. A session cookie whose session is gone is cleared at /home/signed-out, which then opens the signed-out page (/ or /register) the person asked for.

- Routes: `/home`
- Endpoints: `/home/signed-out`
- Personas: `visitor` read, `owner` read, `triage` read
- Catalog: IDN-001

Reach:

- Link `/home`

States:

- **signed-out**: URL `/signin?returnTo=%2Fhome`. As `visitor`, on the QA seed:

```bash
agent-browser open "$ORIGIN/home"
agent-browser wait --load networkidle
agent-browser wait --url "**/signin?returnTo=%2Fhome"
```

- **plant-seat**: URL `/overview`. As `owner`, on the QA seed:

```bash
agent-browser open "$ORIGIN/home"
agent-browser wait --load networkidle
agent-browser wait --url "**/overview"
```

- **triage-without-seat**: URL `/feedback/triage`. As `triage`, on the QA seed:

```bash
agent-browser open "$ORIGIN/home"
agent-browser wait --load networkidle
agent-browser wait --url "**/feedback/triage"
```

#### identity.home#redirect

Signed out goes to sign in with /home to come back to, without a loop.

- No operation: sign-in, recovery and verification run through the Better Auth handler at /api/auth; the catalog's auth.* names are not used in code
- Catalog: IDN-001
- Cases: TARGET-IDN-001
- Test: `tests/ui/identity/landing.test.mjs`: `AC:TARGET-IDN-001 INV-session (${name}): a signed-out visitor to /home goes to /signin with /home as returnTo, without a loop`

### identity.register

Sign-up is invite-only: with no code it asks for an invitation code and links to Request early access; a valid code from a link or typed in opens Create your account.

- Routes: `/register`
- Personas: `visitor` write
- Catalog: IDN-002, IDN-003

Reach:

- From identity.signin as `visitor`:

```bash
agent-browser find role link click --name "Start your church" --exact
agent-browser wait --load networkidle
```

States:

- **form**: heading "Enter your invitation code"; link "Request early access"; no text "Create account". As `visitor`, on the QA seed:

```bash
agent-browser open "$ORIGIN/register"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Enter your invitation code" --exact
agent-browser find role link text --name "Request early access" --exact
agent-browser wait --fn "!document.body.innerText.includes(\"Create account\")"
```

#### identity.register#register

Registration reveals no account or church, and a repeated registration ends in one account.

- No operation: sign-in, recovery and verification run through the Better Auth handler at /api/auth; the catalog's auth.* names are not used in code
- Catalog: IDN-002
- Cases: TARGET-IDN-030
- Test: `tests/integration/identity/identity.test.mts`: `AC:TARGET-IDN-030 AC:WP005-API-STAGED INV-nonenumeration: pending credentials reveal no account or tenant authority, duplicate registration converges, authenticated self resumes`

#### identity.register#confirmation-mail

A new registration, by sign-up or by invitation, queues one confirmation email; registering again with an address that has an account queues none.

- No operation: sign-in, recovery and verification run through the Better Auth handler at /api/auth; the catalog's auth.* names are not used in code
- Catalog: IDN-002, IDN-003
- Cases: TARGET-IDN-030
- Test: `tests/integration/identity/identity.test.mts`: `AC:TARGET-IDN-030 INV-identity: sign-up queues one confirmation email, a resend queues one more, a resend past the reset budget queues none, and the link confirms the account`
- Test: `tests/integration/identity/invitations.test.mts`: `AC:TARGET-IDN-002 AC:TARGET-IDN-003 AC:TARGET-IDN-030 AC:SEC-03 native invitation signup, sign-in and exact resume never activate from email equality`

#### identity.register#invite-only

Without a valid code no path creates an account; a wrong, used-up, revoked or expired code gets one answer, and repeated wrong codes from one network are refused.

- No operation: sign-in, recovery and verification run through the Better Auth handler at /api/auth; the catalog's auth.* names are not used in code
- Catalog: IDN-002, IDN-003
- Test: `tests/integration/identity/invitation-codes.test.mts`: `a wrong, used-up, revoked or expired code gets the same answer, for early-access and team codes alike`
- Test: `tests/integration/identity/invitation-codes.test.mts`: `repeated wrong codes from one network are refused, even a valid one, until the hour passes, and another network is unaffected`
- Test: `tests/integration/identity/invitations.test.mts`: `AC:TARGET-IDN-003 invite-only sign-up admits only a live invitation code, and never says whether an account exists`

#### identity.register#kinds

Who is signing up? lists “I’m exploring (Discovery, free)” right after “I’m planting a church”.

- No operation: sign-in, recovery and verification run through the Better Auth handler at /api/auth; the catalog's auth.* names are not used in code
- Catalog: IDN-002
- Test: `tests/unit/identity/first-steps.test.mts`: `sign-up names the exploring option with Discovery and lists it right after planting a church`

#### identity.register#pending

Create account reads “Creating your account…” and stays disabled until the answer comes back; a second press sends nothing.

- No operation: sign-in, recovery and verification run through the Better Auth handler at /api/auth; the catalog's auth.* names are not used in code
- Catalog: IDN-002
- Test: `tests/unit/identity/first-steps.test.mts`: `a second Create account press while the first is pending sends no second request and the button says it is working`

#### identity.register#one-request

Create account makes the account and signs it in within one request, then opens Confirm your email first directly, in at most 18 statements; an address that already has an account and a different password gets Sign in to continue with the address filled in.

- No operation: sign-in, recovery and verification run through the Better Auth handler at /api/auth; the catalog's auth.* names are not used in code
- Catalog: IDN-002
- Test: `tests/integration/identity/registration-statements.test.mts`: `INV-census: one new-address registration reaches its signed-in pending session in one request and at most 18 statements`
- Test: `tests/unit/identity/refusals.test.mts`: `INV-account-privacy: a sign-up whose first sign-in is refused says nothing about the account beyond refusalMessage`

#### identity.register#confirm-help

After sign-up, Confirm your email first names the sender, says to check spam and that the link lasts 1 hour, and Wrong address? signs out, frees the invitation code the unconfirmed account used and opens Create your account with that code filled in.

- No operation: sign-in, recovery and verification run through the Better Auth handler at /api/auth; the catalog's auth.* names are not used in code
- Catalog: IDN-002
- Test: `tests/unit/onboarding/confirm-email.test.mts`: `Confirm your email first names the sender, the spam folder and the hour the link lasts`
- Test: `tests/unit/onboarding/confirm-email.test.mts`: `Wrong address on Confirm your email first signs the account out and opens the sign-up form of the freed invitation code`
- Test: `tests/unit/onboarding/confirm-email.test.mts`: `Wrong address on Confirm your email first signs the account out and opens Create your account when no code was used`
- Test: `tests/integration/identity/invitation-codes.test.mts`: `Wrong address frees the unconfirmed account's early-access use and hands back the code, and a confirmed account keeps its use`

### identity.join

An invitation link /join/CODE fills the code in: early access opens Create your account, a team code says who invited you to which church plant, and an organization code says which organization the new church plant or Discovery account joins.

- Routes: `/join/[code]`
- Personas: `visitor` write, `owner` write
- Catalog: IDN-002, IDN-003, IDN-017

Reach:

- Link `/join/{code}` where `{code}` is the code in the invitation email, on the early-access page or in an organization's Sharing and privacy

States:

- **invalid**: heading "Enter your invitation code"; textbox "Invitation code". As `visitor`, on the QA seed:

```bash
agent-browser open "$ORIGIN/join/ZZZZZZ"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Enter your invitation code" --exact
agent-browser find role textbox text --name "Invitation code" --exact
```

- **early-access**: text "You’re invited to Everyfield early access."; heading "Create your account". Not scripted: as a staff account, create an invitation on /early-access, then open its link signed out.
- **team**: button "I already have an account". Not scripted: as owner, invite an address on /settings/seats, then open the invitation's link signed out.
- **organization**: heading "Create your account"; radio containing "I’m planting a church". Not scripted: as network, create a sign-up code on /settings/sharing, then open its link signed out.
- **organization-signed-in**: text containing "This code is for new accounts."; link "Sharing and privacy". Not scripted: as owner, open an organization sign-up code's link.

#### identity.join#code-sign-up

A code admits sign-up up to its use limit and only until it expires or is revoked; each new account still confirms its email.

- No operation: sign-in, recovery and verification run through the Better Auth handler at /api/auth; the catalog's auth.* names are not used in code
- Catalog: IDN-002, IDN-003
- Test: `tests/integration/identity/invitation-codes.test.mts`: `an early-access code admits sign-up up to its use limit, each new account still confirms its email, and staff see who used it`
- Test: `tests/integration/identity/invitation-codes.test.mts`: `a team code admits a new account with any address, and re-inviting the address or revoking stops the old code at once`

#### identity.join#organization-code

An organization code admits new accounts up to its limit, only as a church plant or Discovery account, and one racing for the last use gets the invalid-code line.

- No operation: sign-up runs through the Better Auth handler at /api/auth; the catalog's accounts.register name is not used in code
- Catalog: IDN-020
- Test: `tests/integration/identity/organization-codes.test.mts`: `a used-up, expired, revoked or wrong organization code gets the same answer as a wrong code, and revoking keeps earlier connections`
- Test: `tests/integration/identity/organization-codes.test.mts`: `two sign-ups racing for the last use of an organization code make exactly one account`

### identity.recover

Ask for a password reset link by email; the answer never says whether the address has an account.

- Routes: `/recover-password`
- Personas: `visitor` write
- Catalog: IDN-009

Reach:

- Link `/recover-password`

States:

- **form**: heading "Reset your password"; button "Send reset link". As `visitor`, on the QA seed:

```bash
agent-browser open "$ORIGIN/recover-password"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Reset your password" --exact
agent-browser find role button text --name "Send reset link" --exact
```

- **mail-delayed**: heading "Reset emails are delayed". Not scripted: as a visitor, send a reset link with the outbound-mail switch off (bin/flag set outbound-mail off --all on the app's own database; turn it back on afterwards).

#### identity.recover#request-link

Send reset link always answers Check your email, for a known or an unknown address.

- No operation: sign-in, recovery and verification run through the Better Auth handler at /api/auth; the catalog's auth.* names are not used in code
- Catalog: IDN-009
- Cases: TARGET-IDN-009
- Test: `tests/integration/identity/identity.test.mts`: `AC:TARGET-IDN-009 INV-nonenumeration INV-identity: recovery is nonenumerating through outbox failure and unknown provider acceptance; tokens never reach security diagnostics`
- Browser, behavior proof (acts and checks the result), from state form:

```bash
agent-browser find label "Email" fill "nobody@example.test"
agent-browser find role button click --name "Send reset link" --exact
agent-browser wait --load networkidle
agent-browser find role heading text --name "Check your email" --exact
```

#### identity.recover#mail-delayed

With email paused, Send reset link and Send another link say reset emails are delayed, for a known or an unknown address.

- No operation: sign-in, recovery and verification run through the Better Auth handler at /api/auth; the catalog's auth.* names are not used in code
- Catalog: IDN-009
- Test: `tests/integration/flags/mail-delay.test.mts`: `a password reset with mail off says delayed for a known and an unknown address alike and queues the mail; back on it answers as before`

### identity.reset

Choose a new password from the emailed link; the link works once and ends every other session.

- Routes: `/reset-password`
- Personas: `visitor` write
- Catalog: IDN-009

Reach:

- Email `password_reset` links to `/reset-password?token={token}` where `{token}` is the proof in the reset email

States:

- **no-token**: heading "This link is incomplete"; link "Ask for a new link". As `visitor`, on the QA seed:

```bash
agent-browser open "$ORIGIN/reset-password"
agent-browser wait --load networkidle
agent-browser find role heading text --name "This link is incomplete" --exact
agent-browser find role link text --name "Ask for a new link" --exact
```

#### identity.reset#reset

A real reset consumes one proof, refuses an expired or used one and signs out every earlier session.

- No operation: sign-in, recovery and verification run through the Better Auth handler at /api/auth; the catalog's auth.* names are not used in code
- Catalog: IDN-009
- Cases: TARGET-IDN-009
- Test: `tests/integration/identity/identity.test.mts`: `AC:TARGET-IDN-009 AC:WP005-API-RESET INV-proof-link: real single-use reset consumes one proof, rejects unchanged/expired/consumed proof, revokes every prior session and reports failure truthfully`

### identity.verify-email

Confirm an email address from the emailed link. A link works once: opened again after the address is confirmed it says so, and an expired link offers to send a new one.

- Routes: `/verify-email`
- Personas: `visitor` write
- Catalog: IDN-002

Reach:

- Email `email_verification` links to `/verify-email?token={token}` where `{token}` is the proof in the confirmation email

States:

- **no-token**: heading "This link is incomplete". As `visitor`, on the QA seed:

```bash
agent-browser open "$ORIGIN/verify-email"
agent-browser wait --load networkidle
agent-browser find role heading text --name "This link is incomplete" --exact
```

- **already-confirmed**: heading "Already confirmed"; link "Sign in". Not scripted: open a confirmation link again after it confirmed the address (the same link a second time, or an older link after a newer one was used); the page shows this on load, with nothing to press.
- **expired-resend**: heading "This link has expired"; button "Send the link again". Not scripted: open a confirmation link more than 1 hour after it was sent, while the account's email is still unconfirmed; Send the link again mails a new link to the account's address, signed in or not.
- **unreadable**: heading "This link has expired"; link "Sign in". Not scripted: open /verify-email?token= with a cut-off or altered token value; the address cannot be read, so the page offers sign-in and no resend.

#### identity.verify-email#verify

Confirming the address records it with its security event and mail together.

- No operation: sign-in, recovery and verification run through the Better Auth handler at /api/auth; the catalog's auth.* names are not used in code
- Catalog: IDN-002
- Test: `tests/integration/identity/identity.test.mts`: `AC:TARGET-IDN-030 INV-identity: interruption after credentials preserves authenticated resumption, email verification and successful reset append event and outbox together`

#### identity.verify-email#next

After Confirm email, a signed-in person continues straight to where they start (Discovery, church setup or their invitation, through /home); a signed-out person is offered Sign in, which lands in the same place.

- No operation: sign-in, recovery and verification run through the Better Auth handler at /api/auth; the catalog's auth.* names are not used in code
- Catalog: IDN-002
- Test: `tests/unit/identity/first-steps.test.mts`: `a person who confirms their email while signed in goes straight on to where they start`
- Test: `tests/unit/identity/first-steps.test.mts`: `a person who confirms their email while signed out is offered Sign in`

#### identity.verify-email#used-link

A link used again answers already confirmed and writes no event, audit row or mail.

- No operation: verification runs through the Better Auth handler at /api/auth; the catalog's auth.* names are not used in code
- Catalog: IDN-002
- Test: `tests/integration/identity/link-proof.test.mts`: `INV-proof-link: a confirmation link used a second time answers already confirmed and writes nothing`

#### identity.verify-email#expired-link

An expired link offers a resend while the account is unconfirmed, says already confirmed once it is, and offers nothing when the link cannot be read.

- No operation: verification and resend run through the Better Auth handler at /api/auth; the catalog's auth.* names are not used in code
- Catalog: IDN-002
- Test: `tests/integration/identity/link-proof.test.mts`: `INV-proof-link: an expired confirmation link offers a resend only while the account is unconfirmed, and an unreadable link offers none`

### identity.invitation

Accept or decline a seat or residency invitation from its emailed link, signing in or creating an account on the way.

- Routes: `/invitation`
- Endpoints: `/api/invitation`
- Personas: `visitor` write, `owner` write
- Catalog: IDN-003, IDN-017

Reach:

- Email `seat_invitation` links to `/invitation#proof={proof}` where `{proof}` is the proof in the invitation email

States:

- **no-proof**: heading "This page is not available". As `visitor`, on the QA seed:

```bash
agent-browser open "$ORIGIN/invitation"
agent-browser wait --load networkidle
agent-browser find role heading text --name "This page is not available" --exact
```

- **mail-delayed**: text containing "Confirmation email is delayed.". Not scripted: join from a seat invitation with an unconfirmed address with the outbound-mail switch off (bin/flag set outbound-mail off --all on the app's own database; turn it back on afterwards).
- **expired**: heading "This invitation has expired"; text containing "the Owner of". Not scripted: as owner, invite an address from /settings/seats, move that invitation's created_at back 31 days in the app's database, then open its emailed link signed out or signed in.
- **other-account**: heading "This invitation is for another email"; button "Sign out and switch accounts". Not scripted: as a network owner, send a residency link to an address, then open it signed in as another account.
- **seated**: heading "Your account already has a seat"; text containing "one seat at a time". Not scripted: as owner, invite the address of an account that already holds a seat in another church, then open the emailed link signed in as that account.
- **linked**: heading "End your current link to join". Not scripted: as owner, invite the discovery persona's address from /settings/seats, then open its emailed link signed in as discovery.

#### identity.invitation#accept

Accepting activates one seat and Person even when two tabs accept at once, and never from email equality alone.

- Operations: seats.acceptInvitation
- Catalog: IDN-017
- Cases: TARGET-IDN-002, TARGET-IDN-003, TARGET-IDN-030
- Test: `tests/integration/identity/invitations.test.mts`: `AC:TARGET-IDN-002 AC:TARGET-IDN-030 AC:SCHEMA-002 INV-acceptance: concurrent same-intent claim activates one seat, Person, receipt and security intent`
- Test: `tests/integration/identity/invitations.test.mts`: `AC:TARGET-IDN-002 AC:TARGET-IDN-003 AC:TARGET-IDN-030 AC:SEC-03 native invitation signup, sign-in and exact resume never activate from email equality`

#### identity.invitation#mail-delayed

With email paused, Confirm your email to join says confirmation email is delayed before and after sending the link again.

- No operation: sign-in, recovery and verification run through the Better Auth handler at /api/auth; the catalog's auth.* names are not used in code
- Catalog: IDN-017
- Test: `tests/integration/flags/mail-delay.test.mts`: `a confirmation email with mail off says delayed for a known and an unknown address alike and queues the mail; back on it answers as before`

#### identity.invitation#join-address

Joining from an invitation shows the invited address read-only and registers with it.

- No operation: sign-in, recovery and verification run through the Better Auth handler at /api/auth; the catalog's auth.* names are not used in code
- Catalog: IDN-017
- Test: `tests/unit/identity/first-steps.test.mts`: `the invitation join form shows the invited address read-only and creates the account with that address`
- Test: `tests/integration/identity/invitations.test.mts`: `AC:TARGET-IDN-017 AC:TARGET-IDN-003 AC:ROLE43-006 ordinary invitation hides account resolution and persists hashed expiring proof`

#### identity.invitation#link-states

An expired link says so and names the inviter and the Owner; a residency link opened under another account names the invited email and offers to switch, and accepting there stays refused; a team code joins any account, and one that already holds a seat is told one seat per account.

- Operations: seats.acceptInvitation
- Catalog: IDN-017
- Test: `tests/integration/identity/invitation-landing.test.mts`: `INV-expiry: an expired link says so and names its inviter and Owner, the Owner's list shows it expired, and a revoked link stays unavailable`
- Test: `tests/integration/identity/invitation-landing.test.mts`: `INV-claim: a team code is not tied to the invited address, so a different signed-in account joins with it, while an account that already holds a seat is told one seat per account`
- Test: `tests/integration/identity/invitation-landing.test.mts`: `INV-tenancy: an account with a live organization link is shown its pending seat invitation as linked, and accepting it stays refused`

### identity.invitation-offer

After sign-in, a seatless account (new, pending or Discovery) whose verified email has a pending seat invitation is offered it (church, role, inviter, expiry) instead of create-a-church or My Discovery. Accept and join gives the invited seat with no emailed proof; Start a new church instead (or Not now, go to Discovery) leaves the invitation pending. An account with a live organization link sees the invitation with a note to end that link first, and no Accept and join.

- Routes: `/invitation/offer`
- Personas: `signup` write, `owner` none
- Catalog: IDN-017

Reach:

- Link `/home`

States:

- **offer**: button "Accept and join"; link "Start a new church instead". Not scripted: as owner, invite the signup persona's address (delivered+qa-signup@resend.dev) from /settings/seats, then sign in as signup and open /home.
- **offer-discovery**: button "Accept and join"; link "Not now, go to Discovery". Not scripted: as owner, invite the discovery persona's address from /settings/seats, then sign in as that Discovery account.
- **offer-linked**: heading "End your current link to join"; no text "Accept and join". Not scripted: as owner, invite the discovery persona's address (it holds a link to Grace Church (QA)) from /settings/seats, then sign in as discovery.

#### identity.invitation-offer#accept-offered

Only a pending, unexpired seat invitation to the account's own verified email is offered or accepted this way; another account, an unverified address or a revoked invitation gets nothing.

- Operations: seats.acceptInvitation
- Catalog: IDN-017
- Test: `tests/integration/identity/invitation-offer.test.mts`: `INV-invitations: a signed-in account is offered only the pending seat invitation sent to its own verified email, never its proof`
- Test: `tests/integration/identity/invitation-offer.test.mts`: `INV-acceptance: the offered seat invitation is accepted by its addressee without the proof, and by no one else`
- Test: `tests/integration/identity/invitation-offer.test.mts`: `INV-invitations: a revoked seat invitation is no longer offered`
- Test: `tests/integration/identity/invitation-landing.test.mts`: `INV-invitations: a new invitee who signs up from the link and confirms the email is offered that invitation and ends seated in its plant`
- Test: `tests/integration/identity/invitation-landing.test.mts`: `INV-invitations: a seatless Discovery account is offered a pending seat invitation to its email and accepts it`
- Test: `tests/integration/identity/invitation-landing.test.mts`: `INV-tenancy: an account with a live organization link is shown its pending seat invitation as linked, and accepting it stays refused`

### identity.seats

Seats and invitations: who can sign in to the church, pending invitations with their code, link and whether each email went out, who joined with an invitation, roles and removal.

- Routes: `/settings/seats`
- Endpoints: `/settings/seats/read`
- Personas: `owner` write, `admin` write, `member` none
- Catalog: IDN-017, IDN-019

Reach:

- From people.list as `owner`:

```bash
agent-browser find role button click --name "account menu"
agent-browser wait --load networkidle
agent-browser find role menuitem click --name "Seats and invitations" --exact
agent-browser wait --load networkidle
```

- Link `/settings/seats`

States:

- **manage**: heading "Seats and invitations"; button "Send invitation". As `owner`, on the QA seed:

```bash
agent-browser open "$ORIGIN/settings/seats"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Seats and invitations" --exact
agent-browser find role button text --name "Send invitation" --exact
```

- **member**: heading "Your seat can't see Seats and invitations"; no text "Send invitation"; no region "Seats". As `member`, on the QA seed:

```bash
agent-browser open "$ORIGIN/settings/seats"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Your seat can't see Seats and invitations" --exact
agent-browser wait --fn "!document.body.innerText.includes(\"Send invitation\")"
! agent-browser find role region text --name "Seats" --exact
```

- **mail-delayed**: text containing "but its email is delayed.". Not scripted: as owner, send or resend an invitation on /settings/seats with outbound-mail off (bin/flag on the app's database; turn it back on after).
- **resent**: text containing "Sent again to"; text containing "· sent". Not scripted: as owner, press Resend on an invitation over a minute old.
- **expired-invitation**: text containing "Invite them again above". Not scripted: as owner, set a pending invitation's created_at 31 days back.
- **delivery-not-sent**: text containing "Not sent"; button containing "Resend". Not scripted: as owner, invite an address on /settings/seats, then make its mail fail (refusal, bounce or block) and run the mail job.

#### identity.seats#invite

Send invitation queues an email with a code and link that work once for 30 days, shows both to copy, and lists it as Sending under Waiting for an answer until mail is decided. Roles show a hint.

- Operations: seats.invite, seats.listInvitations
- Catalog: IDN-017
- Cases: TARGET-IDN-017, ROLE43-006
- Test: `tests/integration/identity/invitations.test.mts`: `AC:TARGET-IDN-017 AC:TARGET-IDN-003 AC:ROLE43-006 ordinary invitation hides account resolution and persists hashed expiring proof`
- Test: `tests/integration/identity/invitations.test.mts`: `AC:ROLE43-006 INV-settings-member INV-invitations: pending and Member actors cannot send or list administrative invitations`
- Test: `tests/integration/identity/invitation-codes.test.mts`: `the team invitation list shows who joined with a code and when`
- Browser, behavior proof (acts and checks the result), from state manage:

```bash
agent-browser find label "Email address" fill "map-proof@example.test"
agent-browser find role button click --name "Send invitation" --exact
agent-browser wait --load networkidle
agent-browser wait --text "Invitation created for"
agent-browser wait --fn "((x,l=[])=>/json/.test(document.contentType)?(JSON.parse(document.body.firstChild.textContent,(k,v)=>(v===Object(v)||l.push(String(v)),v)),l.includes(x)):[...document.querySelectorAll('body *')].some(e=>e.checkVisibility()&&e.innerText?.trim()===x))(\"map-proof@example.test\")"
```

#### identity.seats#roles-and-removal

An Owner changes roles and removes a seat after handing over its open duties; the Owner seat stays.

- Operations: seats.changeOrdinaryRole, seats.appointAdmin, seats.demote, seats.remove
- Catalog: IDN-019
- Cases: TARGET-IDN-019
- Test: `tests/integration/identity/invitations.test.mts`: `AC:TARGET-IDN-019 AC:ROLE43-009 AC:ROLE43-017 roster and ordinary role changes preserve Owner and exact tenant`
- Test: `tests/integration/identity/invitations.test.mts`: `AC:TARGET-IDN-019 INV-removal: exact open-duty handoff retains Person and closed work while revoking all sessions`
- Browser, presence proof only (the control is there; the tests prove the outcome), from state manage:

```bash
agent-browser find role combobox text --name "Role for"
```

#### identity.seats#mail-delayed

With email paused, an invitation and a resend are saved and the status says the email is delayed.

- Operations: seats.invite, seats.resendInvitation
- Catalog: IDN-017
- Test: `tests/integration/flags/mail-delay.test.mts`: `a seat invitation and its resend succeed with mail off and say delayed; back on they and a replay of the off command do not`

#### identity.seats#invitation-times

Resend confirms its sent time, also shown on the row; an expired invitation shows Expired.

- Operations: seats.resendInvitation
- Catalog: IDN-017
- Test: `tests/integration/identity/invitation-landing.test.mts`: `INV-invitations: a resend returns its sent time, which the Owner's list shows`
- Test: `tests/integration/identity/invitation-landing.test.mts`: `INV-expiry: an expired link says so and names its inviter and Owner, the Owner's list shows it expired, and a revoked link stays unavailable`

#### identity.seats#delivery

Each pending invitation shows whether its latest email is Sending, Sent, Delayed or Not sent with a reason; the list re-reads each minute while one is Sending or Delayed; Resend on such a row skips the resend wait, not the 3-in-30-days limit.

- Operations: seats.listInvitations, seats.resendInvitation
- Catalog: IDN-017
- Test: `tests/integration/identity/invitation-delivery.test.mts`: `INV-invitation-delivery: a new invitation reads Sending until the mail job runs, then Sent at the provider's accept time`
- Test: `tests/integration/identity/invitation-delivery.test.mts`: `INV-invitation-delivery: Resend on a Not sent row skips the resend wait, reads Sending again, and the 4th send to the address is refused by the 3-in-30-days limit`

### identity.first-task-offer

The Give them a first task offer in Seats' confirmation after a church plant's Owner or Admin sends a Member invitation.

- Routes: none
- Personas: `owner` write, `admin` write, `member` none, `signup` none, `visitor` none
- Catalog: IDN-017

Reach:

- Link `/settings/seats`

States:

- **manage**: button "Send invitation". As `owner`, on the QA seed:

```bash
agent-browser open "$ORIGIN/settings/seats"
agent-browser wait --load networkidle
agent-browser find role button text --name "Send invitation" --exact
```

#### identity.first-task-offer#first-task-offer

After a Member invitation from a church plant's Seats, the confirmation offers Give them a first task, which opens New task in Tasks for that invitee. An Admin invitation, or an organization's, offers none. There is no personal note.

- Operations: seats.invite
- Catalog: IDN-017, TSK-002
- Test: `tests/unit/identity/seats-leave-hold.test.mts`: `after an Owner or Admin sends a Member invitation from a church plant's Seats, they are offered a first task for that invitee; an Admin invitation offers none`
- Browser, behavior proof (acts and checks the result), from state manage:

```bash
agent-browser find label "Email address" fill "map-first-task@example.test"
agent-browser find role button click --name "Send invitation" --exact
agent-browser wait --load networkidle
agent-browser find role link text --name "Give them a first task" --exact
agent-browser wait --fn "((x,l=[])=>/json/.test(document.contentType)?(JSON.parse(document.body.firstChild.textContent,(k,v)=>(v===Object(v)||l.push(String(v)),v)),l.includes(x)):[...document.querySelectorAll('body *')].some(e=>e.checkVisibility()&&e.innerText?.trim()===x))(\"It becomes theirs when they join.\")"
```
