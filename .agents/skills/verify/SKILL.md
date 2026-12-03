---
name: verify
description: Run local checks and independently verify the actual task behavior at the exact branch head.
---

# Verify

Read the task brief and selected requirements and cases. Follow detail links as needed.
Name the scope you actually verify. A producer or split part does not complete a whole package.

Include current main and commit. evf runs the repo's checks for the task in its own check slot, with up to 6 slots
configured to run in parallel (evf runs 3 today, evf-v2 T-37), each an isolated checkout (`evf.toml`, `full-check`).
Those checks do not replace green GitHub CI or independent real verification. In a seat, run only focused tests for the files you change,
with the language's own runner (`node --test <files>`), or `bin/dev check`: it runs the checks and test files your
diff touches, runs everything when in doubt, and prints the path of its checks.json record (T-41). It also runs the
selected packages' database tests (`test:db`) on a throwaway local Postgres: CI's image in Docker, migrated by the
head's own `pnpm db:migrate` and removed when the run ends, never the shared development database. So it needs Docker,
and without it `test:db` fails. The statement census (`@everyfield/domain` `test:db`) is not part of `bin/dev check`
or `--full`. The evf `census` check runs the whole census for every check set on the slot's own Postgres, with a
45-minute timeout (T-474). Locally it is `bin/dev census`, which runs for a diff that
touches backend or database code (the "backend or database code" rule in `tools/ci/select.ts`), or always with `--all`, on a production build and its
own throwaway Postgres, and writes a census.json record next to checks.json. An over-budget write or request, an N+1 or a missing budget fails it;
slack only tightens `tests/integration/writes/limits.json` in the worktree, so commit that file (T-479).

Never start a database container by hand; use `bin/dev pg` or `bin/app up`, which the sweep cleans. `bin/dev pg up`
starts a scratch Postgres for this worktree, `bin/dev pg run -- <cmd>` runs a command with its settings, and `bin/dev pg
down` removes it. `bin/dev containers sweep` removes the containers of ended tasks and gone worktrees: a LaunchAgent
runs it every 5 minutes (`bin/dev containers install`), and so do `bin/app up` and `bin/dev check` when they start.

Format, lint and typecheck fail fast on your own machine. `pnpm install` points this repo's `core.hooksPath` at
`tools/git-hooks` (or run `bin/dev hooks install`). Its `pre-push` hook runs `bin/dev fast-check` on each push of a task
branch (`refs/heads/evf/*`) and refuses the push when it fails. The check covers only the files changed since the merge
base of `origin/main`, needs no database or stack, and prints the exact fix command. Run it by hand with
`bin/dev fast-check` (`--json` for each step's status, files and time). Its steps are `format`, `lint`, `typecheck` and
`formal`: the `formal` step fails a branch that changes a code file named in a `.agents/skills/formal-*/map.json`
without changing that map or its model folder, and points at
[maintain-formal-verification](../maintain-formal-verification/SKILL.md); a branch commit with the trailer
`Formal-model: unchanged` passes it. The trailer must be in the last paragraph of the message, with the other trailers
and no blank line between them, or git does not read it as a trailer:

```
Formal-model: unchanged
Co-Authored-By: <name> <email>
```

Fast-check skips the non-ESLint parts of `apps/web` lint and every file the branch did not change, so GitHub CI's
full run stays required.

Independent verification of a PR uses [verify-preview](../verify-preview/SKILL.md): a fresh Opus
verifier session runs the exact PR head on its own preview, publishes the evidence and records
its review with `evf review submit`. Tooling tests establish tooling behavior only.

At package start, write or repair owned cases named by `case_requirements_at_start` before building.
Run `python3 docs/acceptance/check.py --package WP-NNN` and
`python3 docs/package-context.py WP-NNN --check-case-actions`. Actions take real domain inputs;
expected results stay outside them. Every owned requirement needs an owned passing case before
closure. Use `AC:<case-id>` in passing test names or annotations when a report is supplied.
Regression tests follow `test-standard`; broad current verification stays outside the repository.
