# Feature map: early-access

Generated from [`apps/web/src/features/early-access/feature-map.json`](../../apps/web/src/features/early-access/feature-map.json) by `node tools/ci/feature-maps.ts --write`. Do not edit by hand.
Personas, sign-in and what the checker cannot catch: [README](README.md).

```mermaid
flowchart LR
  s0_link0(["link /early-access"])
  s0["early-access.invitations<br/>/early-access"]
  s0_link0 --> s0
  s0 -.- s0_st0(("closed"))
  s0 -.- s0_st1(("staff (manual)"))
  s0 --- s0_b0["create<br/>tests"]
```

## Surfaces

### early-access.invitations

For Everyfield staff: create early-access invitation codes with a use limit and an expiry, copy each code and link, see who used each and when, and revoke one. Everyone else sees one closed page.

- Routes: `/early-access`
- Personas: `owner` none, `visitor` none
- Catalog: IDN-002

Reach:

- Link `/early-access`

States:

- **closed**: heading "Early access"; heading "Early access is for the Everyfield team"; no text "Create invitation". As `owner`, on the QA seed:

```bash
agent-browser open "$ORIGIN/early-access"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Early access" --exact
agent-browser find role heading text --name "Early access is for the Everyfield team" --exact
agent-browser wait --fn "!document.body.innerText.includes(\"Create invitation\")"
```

- **staff**: heading "Create an invitation"; button "Create invitation". Not scripted: sign in as an account whose confirmed email is in EVERYFIELD_STAFF_EMAILS, then open /early-access.

#### early-access.invitations#create

A staff account creates a code with its uses and days; the list shows each use's name, email and time.

- No operation: early-access invitations are staff tooling outside the operation catalog
- Catalog: IDN-002
- Test: `tests/integration/identity/invitation-codes.test.mts`: `an early-access code admits sign-up up to its use limit, each new account still confirms its email, and staff see who used it`
