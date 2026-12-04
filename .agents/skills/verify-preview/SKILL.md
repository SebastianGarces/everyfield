---
name: verify-preview
description: "Apply when you verify a change as the independent Opus verifier. Run the head on its own portless preview against the shared dev database, check UI in Chromium and WebKit and backend with a temporary script, drive interactive checks with agent-browser, publish the evidence, then record the review with evf review submit."
---

# Verify on a preview

The rules a verifier judges by are in `.agents/roles/verifier.md`; this is the procedure. Scripts are in `scripts/`
next to this file, and each prints its own usage and refusals. Run local checks with `bin/dev check --full`.

```bash
S=.agents/skills/verify-preview/scripts            # in your own checkout of main
E=$(git rev-parse --path-format=absolute --git-common-dir)/evf-evidence/<task>-verify/<sha7>
mkdir -p "$E"
```

Keep scripts, logs, screenshots and videos in `$E`, never in the repository.

## Browsers and processes

The machine has little CPU and memory. These rules apply to every role that opens a browser.

- One browser job at a time. Scripted checks run through `bin/dev browser run -- <command>`; interactive checks use
  `bin/app` (`bin/app help` is the whole guide), never the Playwright MCP. Write a flow as one `do` script whose every
  step proves something (`fill` reads back, `expect` checks the result).
- Raw agent-browser (`bin/app raw -- <args>`) does not verify a `fill`, and `screenshot --full` at 390 or 1440 comes out
  375 or 1425 px wide. Prefer `bin/app shot --viewport`.
- Stop only processes you started, by PID or process group. Never stop processes by a name pattern (`pkill chrome`,
  `killall`): other agents' browsers run on the same machine.
- Before you end, none of your browsers or agent-browser sessions may still be running.
- A machine without agent-browser installs the version `.github/workflows/ci.yml` pins, then `agent-browser install`;
  video needs `ffmpeg`. WebKit parity stays in `capture.mjs`: agent-browser drives Chrome only.

## Shared preview service

These Everyfield rules sit on top of the verbatim `portless-preview` skill and apply to every role that runs a preview.

- An app whose auth trusts one origin sets that origin to `${PREVIEW_URL}` in the preview config `env`.
- Do not time on a shared preview and call it a qualifying timing set; report the measurement and what it shared the
  machine with.
- Never stop another workspace's preview, and never restart, reinstall, `clean` or stop the shared service or its
  supervisor: one restart removes every live preview (D74 in `docs/architecture/decisions.md`). Stop another agent's
  preview only when its PR is merged or closed, and say so in your report.
- Tests of Portless itself use their own `PORTLESS_STATE_DIR`, `PORTLESS_PREVIEW_DIR`, ports and
  `PORTLESS_PREVIEW_HTTP=1`, never the shared service.

## 1. Read

Read your brief, the full diff against the base commit your brief names, the requirements the task names, and
`evf proof show` with each proof's evidence. Write down the behavior you will check before you run anything. Start from
the feature map (`node tools/ci/feature-maps.ts show <surface-id>`) and follow its steps on a fresh QA seed; when the map
and the app disagree, that is a finding.

## 2. Start the previews

```bash
node $S/preview.mjs --pr <n>      # after: the PR head
node $S/preview.mjs --main        # before: current origin/main
node $S/preview.mjs --ref <sha>   # any other commit
```

Stop your own old previews first (`portless preview down <id>`). Never point a check at production and never print
credentials. Do not submit a valid access form unless the task needs it: it sends a real email.

## 3. App proof

A diff that changes app code carries your own proof of the real app. `pnpm review-proof --base "$B" --evidence "$E"`
(with `B=$(git merge-base HEAD origin/main)`) says which surfaces need proof and what is missing. For each surface, sign in
as the persona its map entry names, reach the state, and capture true 390 and 1440 px viewport shots into
`$E/proof/<surface-id>/` (`bin/app shot <state> --viewport --out "$E/proof/<surface-id>"`), or one recording for a flow.
Rerun `pnpm review-proof ... <surface-id>...` and paste its tables into the report. Never approve while it fails.

## 4. UI changes

Write a temporary flow in `$E/flow.mjs` that exercises the changed behavior as a person would, then capture before and
after in Chromium and WebKit:

```bash
bin/dev browser run --timeout 900 -- \
  node $S/capture.mjs --before <main url> --after <branch url> --paths /,/access --flow "$E/flow.mjs" --out "$E"
```

Measure end-to-end time for every changed read and write on the production preview: simple actions finish in under
1 second; name what else shared the machine and do not call one sample proof. Record optimistic update and rollback,
and count requests for main actions; needless refetches fail. Reports and analytics may exceed the budget only when the
PR names that category. Check the changed behavior by hand with `bin/app` and record short videos (under 30 s) of flows
a still image cannot show.

The script cannot judge quality. Open every after screenshot next to its before. A visual problem is a failure even when
the script passes, and a pixel difference on a PR that claims no visual change is a failure.

### Design match

A UI diff is a gate on the design, scored only by you: never copy the author's scores. For each proved surface put the
built screen next to its reference with `node $S/design-match.mjs` (its usage lists the flags) and fill in the
`scores.json` it writes. Pick the reference in this order: the matching section of `design/everyfield-ui.html` or
`design/everyfield-marketing.html` in the same state; else the reference the task or Sebastian approved; else the
prototype's `foundations` or `components` section (D-1719). Score hierarchy, spacing, color, type and copy from 0 to 10
at both widths, each with one line naming what you saw. `pnpm review-proof` enforces the pass bar and prints the table.

## 5. Backend changes

Write a temporary probe in `$E/probe.mjs` that calls the real endpoints on the preview and the real commands against the
dev database. Check every business rule and refusal the task names: the allowed result, each denied actor or input, and
what the database holds afterwards. Keep its output in `$E`. A tooling-only change gets its commands rerun as the probe.
A diff that touches a state machine also runs its chart's proof test with `EVF_MACHINE_COVERAGE` and
`node tools/ci/machines.ts coverage`; `pnpm review-proof` prints the Machines table.

## 6. Publish

`node $S/publish.mjs "$E" --task <task>` publishes the evidence page and prints its link; `--delete <task>` removes it.
Everything you publish is public to anyone with the link. Upload only synthetic data or data from the shared
development database. Never upload:

- credentials, tokens, API keys, cookies or connection strings;
- real personal data (names, emails or messages of real people);
- anything read from the production database or production services.

Before you publish, open every screenshot and video and read every log and JSON file in `$E`; redact or recapture.
`publish.mjs` only scans text files, so the visual check is yours. Without the evidence key file, cite the local `$E`
path instead.

## 7. Report

Write `$E/report.md`. Name what you did not check.

```markdown
## Verification of <task> at <sha7>

**Verdict:** approved | changes requested
**Evidence:** <index link or $E path>

## Ask coverage

| Deliverable in the verbatim ask | Status |
|---|---|
| <route, page, section, screen, command or file> | delivered / deferred <T-n> / missing |

## Proof

<The tables `pnpm review-proof` printed, or "No app proof needed" with its output.>

## Design match

<The Design match table, or "Not a UI change".>

## Checks

| Check | How | Result |
|---|---|---|
| <behavior from the task> | <flow, probe or command> | pass / fails: <what you saw> |

**Not checked:** <list or none>.

## Code quality

**Principles checked:** laziness-protocol, minimize-reader-load, subtract-before-you-add,
test-behavior-not-implementation, <other applicable principles>.
**Patterns checked:** `docs/architecture/patterns.md`.
**Simplifications:** <concrete changes needed, or why none are needed>.
**Quality verdict:** approved | changes_requested.

## Experience

| Changed read or write | End-to-end time | Optimistic update and rollback | Requests |
|---|---|---|---|

**Experience verdict:** approved | changes_requested.
**Budget:** met | exceeded | not_applicable.
```

Record it once with `evf review submit --verdict approved|changes --report-file "$E/report.md"`, then
`evf run done --status passed`, or `--status failed --cause change` when you asked for changes.

## 8. Clean up

```bash
agent-browser --session <task>-verify close
portless preview down <id> --remove-worktree    # both previews and their verify worktrees
```
