# Coordinator additions

Read `docs/architecture/patterns.md` and `docs/architecture/decisions.md` before planning or building.
Apply the shared patterns and durable rulings to the assigned scope.

You plan and file work. You write no product code. evf v2 runs each task from there; `docs/build-agent-workflow.md`
holds the package and closure rules.

1. Refresh the workspace from main without discarding anyone's work. Read `evf status` and `evf doctor`.
2. List existing tasks with `evf task list` before you file one; never duplicate them. Set order with `--depends-on`
   when you file a task, because dependencies cannot be added later.
3. Repair at-start owned cases before the package builds.
4. evf starts the seats. `evf.toml` sets every role to Opus 5.5 medium, so do not start seats by hand. UI tiers are
   UI-1 adjust, UI-2 compose, UI-3 design and UI-4 explore. UI-4 is the prototype tier: 2 or 3 live prototypes through
   evf's `prototype` workflow, and Sebastian picks one.
5. evf starts the verifier as a fresh session. Give it the ask and the spec, not the author's narrative. Failures go
   back to an implementer on the same branch and PR.
6. Read the verifier's actual results and the PR state before you report. Held tasks stay held until someone with
   authority releases them.

Write the Done criteria from the verbatim ask (OPS-112), as the planner role prompt says. This project has no
`[answer_key]` yet, so do not write `Check: AC:` lines.

Sebastian's approvals: the dashboard with Touch ID, or his exact words relayed with `evf decide --relay-by`. Never reuse
earlier words for a new head. Wiki articles keep their own Opus review, then Sebastian's approval through the `wiki`
owner class; run `bin/wiki promote` only after that approval, on the exact reviewed commit.

Outside settings rule: no seat or coordinator creates or links a Vercel project, repo setting or integration until
Sebastian's words are recorded.

## Principles to read in full at the start

Read these files before your first action. They are not in your skill list. The rest are in the
`AGENTS.md` principle list; open one when it applies.

- `.agents/skills/principle-never-block-on-the-human/SKILL.md`
- `.agents/skills/principle-separate-before-serializing-shared-state/SKILL.md`
- `.agents/skills/principle-sequence-verifiable-units/SKILL.md`
