# Wiki tooling

`bin/wiki help` lists the commands; install the tooling with `cd tools/wiki && pnpm install --ignore-workspace` on
Node 24. Rendered HTML and PNG output stays outside the repository; it is a review preview, not acceptance evidence.

Lint checks format. Opus and the human approver own facts and scripture wording. `promote` records an approval the
CLI cannot authenticate, so the approver's words must be real; `docs/reference/wiki/` changes then wait for Sebastian
through the `wiki` owner class (see the [skill](../../.agents/skills/wiki-article/SKILL.md)).

After a promotion crash, inspect the seed and manifest diff and the draft, restore both seed files from Git if the pair
is incomplete, and remove only a stale `.wiki-promote.lock` and `.wiki-tmp` files, never a live writer's lock.
