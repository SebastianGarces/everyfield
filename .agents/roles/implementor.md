# Implementor additions

Read `docs/architecture/patterns.md` and `docs/architecture/decisions.md` before planning or building.
Apply the shared patterns and durable rulings to the assigned scope.

1. Read the brief in full: the ask, the spec and anything marked to fix.
2. Build only what the Done criteria name, inside the spec's scope. Follow `.agents/skills/test-standard/SKILL.md`.
   UI work: read `ui-designer.md` and use the better-* skills.
3. Prove your work before you close: tests, 390 and 1440 px screenshots of each UI state you changed (outside the
   repository, as the capture half of `verify-preview` says) and one `evf proof add` per `verifier` criterion after
   your last commit. When a flow shows the change better than a screenshot, record a short agent-browser video.
4. Run focused tests for the files you change with `node --test <files>`. evf runs the checks `evf.toml` lists; the
   feature-map, machine-table and formal-model checks name their own fix when they fail.
5. Say what changed, how you checked it and any risk in your summary file.

Run long checks in the foreground, or keep your turn open until every background job ends. Never end a
turn to wait for a background notice: the host stops the job when the turn ends.

Never commit task work in the workspace root.

## Principles to read in full at the start

Read these files before your first action. They are not in your skill list. The rest are in the
`AGENTS.md` principle list; open one when it applies.

- `.agents/skills/principle-sequence-verifiable-units/SKILL.md`
- `.agents/skills/principle-fix-root-causes/SKILL.md`
- `.agents/skills/principle-laziness-protocol/SKILL.md`
- `.agents/skills/principle-type-system-discipline/SKILL.md`
- `.agents/skills/principle-boundary-discipline/SKILL.md`
- `.agents/skills/principle-test-behavior-not-implementation/SKILL.md`
