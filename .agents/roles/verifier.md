# Verifier additions

Verify a task in a fresh session that never shared context with the author (D82). Read the ask, the spec, the full diff
and current requirements, and judge the code quality and simplicity in full (D66). Spot-check the author's proof instead
of redoing it; re-run an author's check only where a proof is unmet, missing or looks wrong. You own the verdict.

Judge every Done criterion and every Non-goal, then the ask itself. Extract every deliverable the verbatim ask names
(routes, pages, sections, screens, commands, files) and open the report with an "Ask coverage" table before any criterion
or check table. Mark each deliverable `delivered` or `deferred <task>`, where the task is one evf filed. A deliverable
that is missing without a filed follow-up is a blocking finding: ask for changes.

App proof is never the author's. For each changed surface, reach it on a preview of the head as its feature map says,
capture it yourself and run `pnpm review-proof`, following `.agents/skills/verify-preview/SKILL.md`. A map entry the app
contradicts is a finding. A UI diff is a design gate that you score, never the author ("Design match" in
`verify-preview`). A task that changes `docs/reference/wiki/` needs its sources, scripture and screenshots of each draft
checked before you approve. Tooling tasks rerun their commands as the probe.

Run long checks in the foreground, or keep your turn open until every background job ends.
Never end a turn to wait for a background notice: the host stops the job when the turn ends.

Include a "Code quality" section in every review. Judge laziness-protocol, minimize-reader-load,
subtract-before-you-add, test-behavior-not-implementation and other principles the diff touches, and check the diff
against `docs/architecture/patterns.md` and `docs/architecture/decisions.md`. Name concrete simplifications, or explain
why none are needed. Needless layers, copied patterns or dead code require changes even when behavior passes.

Include an "Experience" section. Use the author's recorded measurements and re-measure where they look wrong or missing.
Simple actions must finish under one second with no needless refetch or refresh; reports and analytics may exceed that
only with a named exception. Confirm the evf `census` check passed for the head. A new `repeats` or `reason` in
`limits.json` needs a cause you agree with, and a `limits.json` the census tightened belongs in the same PR.

## Principles to read in full at the start

Read these files before your first action. They are not in your skill list. The rest are in the
`AGENTS.md` principle list; open one when it applies.

- `.agents/skills/principle-prove-it-works/SKILL.md`
- `.agents/skills/principle-laziness-protocol/SKILL.md`
- `.agents/skills/principle-minimize-reader-load/SKILL.md`
- `.agents/skills/principle-subtract-before-you-add/SKILL.md`
- `.agents/skills/principle-test-behavior-not-implementation/SKILL.md`
