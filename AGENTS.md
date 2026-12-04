# Everyfield v3: agent instructions

Packages and dependencies live in `docs/plan/dag.json`; requirements and cases in `docs/catalog/index.json`. Requirement
JSON is the behavior authority. A test caps this file's size: put task-specific detail in a skill or role note.

## Task flow

evf v2 (the `evf` in `~/.cargo/bin`) runs the work. A seat's brief and role prompt (`.agents/role-prompts/`, set in
`evf.toml`) give each step. Commit in your worktree; never push or open a PR: evf runs the checks, the PR, the review
by a fresh session (D82), CI, the owner gate and the landing. A path in an `evf.toml` owner class also waits for
Sebastian. Decide reversible things yourself and record them with `evf rule`; ask with `evf ask owner` when only
Sebastian can settle it. evf numbers tasks T-<n>; WP-, FB- and OPS- ids are labels.

Outside a seat, when you need Jonah, run `evf ping need --kind <kind> --msg "<1-2 sentences>"` and wait; when done,
`evf ping done --kind <kind> --msg "<what finished>" --link <PR or file>` (`evf ping --help`). In a seat, evf pings him.

## Rules

- Three guards hold. Everything else is your judgment.
  1. Never use the production database. Tests and checks use the shared development database, which may be wiped and
     reseeded.
  2. Only evf lands work. Never push to main, force-push or merge by hand.
  3. Never read or print secrets: `.env*` files, credentials or connection strings.
- The repository is public. PR bodies, commit messages and committed docs name an unfixed security weakness by its task
  id only, never its route, field, input or trigger. The detail stays in the evf task.
- Read `.agents/skills/policy-writing/SKILL.md` before you change public legal text (privacy, terms).
- Never work around an owner class. Changes to `.claude/settings.json`, `evf.toml`, `.github/` and the lint survivors
  wait for Sebastian.
- Never start a database container by hand; use `bin/dev pg` or `bin/app up`. Use one portless preview per worktree
  (`bin/dev stack up`) and no Vercel preview deployments except `bin/qa` (`docs/runbooks/qa-preview.md`).
- Follow `docs/architecture/patterns.md` and `docs/architecture/decisions.md`. Lint errors name their own fix.
- Put shared workflow rules in `evf.toml`, a role prompt or a skill, never a second host-specific hook.
- Documentation status grants no implementation or spending approval.

## Standing rulings

- "Playbook" is approved product language in the signed-in app, always capitalized, never on a screen before sign-in
  (D-3521).

## Where to look

| Need | Read |
|---|---|
| Product contract and package context | `docs/START-HERE.md`, `docs/package-context.py` |
| Architecture | `docs/architecture/README.md` |
| Tests | `.agents/skills/test-standard/SKILL.md` |
| Local checks | `bin/dev help`, `python3 docs/check-all.py` |
| Interactive browser checks, local seeded app | `bin/app help` |
| Verify a change as the independent verifier | `.agents/skills/verify-preview/SKILL.md` |
| PR bodies | `.agents/skills/pr/SKILL.md` |
| Permissions model and formal checks | `.agents/skills/formal-permissions/SKILL.md`, `maintain-formal-verification` |
| UI quality | `.agents/roles/ui-designer.md`, `beautiful-ui-check`, `pick-ui-library` |
| Build progress and package closure | `docs/build-agent-workflow.md` |

## Principles

Each name maps to `.agents/skills/principle-<name>/SKILL.md`, a verbatim upstream copy pinned by `skills-lock.json`.
Role notes name the ones to read first; open another when it applies: attack-the-premise, boundary-discipline,
build-the-lever, encode-lessons-in-structure, exhaust-the-design-space, experience-first, explain-the-number,
fix-root-causes, foundational-thinking, guard-the-context-window, laziness-protocol, make-operations-idempotent,
migrate-callers-then-delete-legacy-apis, minimize-reader-load, model-the-domain, never-block-on-the-human,
outcome-oriented-execution, prove-it-works, redesign-from-first-principles, separate-before-serializing-shared-state,
sequence-verifiable-units, subtract-before-you-add, test-behavior-not-implementation, type-system-discipline.
