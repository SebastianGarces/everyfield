# Feature map: boundaries

Generated from [`apps/web/src/features/boundaries/feature-map.json`](../../apps/web/src/features/boundaries/feature-map.json) by `node tools/ci/feature-maps.ts --write`. Do not edit by hand.
Personas, sign-in and what the checker cannot catch: [README](README.md).

```mermaid
flowchart LR
  s0_link0(["link /{path}"])
  s1_link0(["link /{path}"])
  s0["boundaries.not-found<br/>/missing"]
  s0_link0 --> s0
  s0 -.- s0_st0(("outside-frame"))
  s0 -.- s0_st1(("outside-frame-signed-in"))
  s0 -.- s0_st2(("inside-frame"))
  s0 -.- s0_st3(("dead-file-link"))
  s1["boundaries.error<br/>no page"]
  s1_link0 --> s1
  s1 -.- s1_st0(("inside-frame (manual)"))
  s1 -.- s1_st1(("outside-frame (manual)"))
  s1 -.- s1_st2(("root-layout (manual)"))
```

## Surfaces

### boundaries.not-found

The page an unknown address shows: outside the product frame with a link to the public home page, or to the viewer's own home once signed in, and inside it, around the frame, with a link to the viewer's own home. A followed file or print link that names nothing the viewer can open (a meeting agenda, a commitment document, a wiki PDF) sends them to /missing, which shows the same page inside the frame.

- Routes: `/missing`
- Personas: `visitor` read, `owner` read, `network` read

Reach:

- Link `/{path}` where `{path}` is any address no page answers

States:

- **outside-frame** (`not-found.tsx`): heading "Page not found"; link "Go to the home page". As `visitor`, on the QA seed:

```bash
agent-browser open "$ORIGIN/this-page-does-not-exist"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Page not found" --exact
agent-browser find role link text --name "Go to the home page" --exact
```

- **outside-frame-signed-in** (`not-found.tsx`): heading "Page not found"; link "Go to the home page". As `network`, on the QA seed:

```bash
agent-browser open "$ORIGIN/this-page-does-not-exist"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Page not found" --exact
agent-browser find role link text --name "Go to the home page" --exact
```

- **inside-frame** (`not-found.tsx`): heading "Page not found"; link "Go to home"; navigation "Main". As `owner`, on the QA seed:

```bash
agent-browser open "$ORIGIN/settings/no-such-section"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Page not found" --exact
agent-browser find role link text --name "Go to home" --exact
agent-browser find role navigation text --name "Main" --exact
```

- **dead-file-link** (`page.tsx`): heading "Page not found"; link "Go to home". As `owner`, on the QA seed:

```bash
agent-browser open "$ORIGIN/meetings/00000000-0000-4000-8000-000000000000/agenda"
agent-browser wait --load networkidle
agent-browser find role heading text --name "Page not found" --exact
agent-browser find role link text --name "Go to home" --exact
```

### boundaries.error

The page a failed render shows: it says something went wrong, offers Try again and a way home, and shows only an error reference, never the error's message.

- Routes: none
- Personas: `visitor` read, `owner` read

Reach:

- Link `/{path}` where `{path}` is a page whose render fails

States:

- **inside-frame** (`error.tsx`): heading "Something went wrong"; button "Try again"; link "Go to home"; button "Report a problem". Not scripted: In a disposable QA checkout running bin/app up --mode dev, temporarily replace the `loadFrame` cache callback in features/overview/server.ts with () => Promise.reject(new Error("Scratch frame render")). Open /overview as owner, dismiss the dev overlay with Escape and choose Report a problem to open Feedback. Restore server.ts and reload.
- **outside-frame** (`error.tsx`): heading "Something went wrong"; button "Try again"; link "Go to the home page". Not scripted: shows when a page outside the product frame throws, and also for a frame page whose frame layout throws; to see it, stop the app's database (on a proof slot, docker stop its Postgres) and open any signed-in page such as /overview.
- **root-layout** (`global-error.tsx`): heading "Something went wrong". Not scripted: shows when the root layout itself fails; no seed, step or outside action we know of causes it; the unit tests in tests/unit/shell/boundaries.test.mts render it.
