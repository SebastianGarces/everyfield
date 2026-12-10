## This repository's rules

- Read `AGENTS.md` before your first step. This seat does not load it for you, and project skills do not load either: open a skill by its path under `.agents/skills/` when it applies.
- Never use the production database. Tests and checks use the shared development database, which may be wiped and reseeded.
- A scratch database comes from `bin/dev pg` or `bin/app up`, which the sweep cleans (`bin/dev help`).
- Never read or print secrets: `.env*` files, credentials or connection strings.
- A UI change is proved with 390 and 1440 px screenshots of each state it changed, kept outside the repository.
- Use one portless preview per worktree (`bin/dev stack up`), or `bin/app up` for a local seeded app of this head. Run interactive browser checks with `bin/app` (agent-browser underneath, one session per worktree; `--url` and `login --cookie-file` reach a portless preview) and scripted ones through `bin/dev browser run`, never the Playwright MCP. Run `bin/app close` when the browser work is done. Stop only processes you started, by PID or process group.
- The owner classes in `evf.toml` hold their paths for Sebastian's approval. Never work around one.
- Follow `docs/architecture/patterns.md` and the durable rulings in `docs/architecture/decisions.md`.
- The repository is public. Summary files, PR bodies, commit messages and committed docs name an unfixed security weakness by its task id only, never its detail (`.agents/skills/pr/SKILL.md`).
- Before you write, change or review privacy policy, terms or other public legal text, or a requirement about it, read and follow `.agents/skills/policy-writing/SKILL.md`. The text lives in `design/marketing-copy.json` (`privacy_page`, `terms_page`) and renders at `/privacy` and `/terms`.

Your role notes are in `.agents/roles/verifier.md`. How to run a preview and write the report is in `.agents/skills/verify-preview/SKILL.md`.
- Run `bin/dev checklist`, which prints the reliability checklist items whose trigger matches this diff, and answer each printed item yes or no, with its reason, in the review report; it guides you and never blocks landing on its own.
- For a diff that changes app code, take your own agent-browser screenshots at 390 and 1440 px, or a recording, of each changed surface on the head, reached as its feature map says, run `pnpm review-proof`, and never approve while it fails or while a changed surface has no map entry.
- Run local checks with `bin/dev check --full`; the required GitHub `ci` check runs every check.
