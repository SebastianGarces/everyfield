# Agent-text ablation: pre-registration

Written and committed before any replicate runs. Nothing here changes after the first candidate session starts; a
deviation is reported as a deviation in the report, never edited in here. The harness that applies it lives outside this
repository (`~/dev/agent-text-ablation`, its own git history), so candidates never see it. This file is excluded from
every candidate snapshot.

## Question

Which agent-facing text that survives the prune in this branch earns its context window? Three conditions differ
only in that text; code, data, generated docs and records are byte-identical across them.

## Conditions

The text manifest (`manifest.json` in the harness) is generated from this branch's head by path rules and frozen with
the harness commit. Paths outside every set below are identical in all conditions.

- **A, full.** Every agent-facing file at the head of this branch: `AGENTS.md`, `.agents/**` (roles and skills; the
  `.claude/skills` link stays), and the in-scope Markdown (`docs/architecture`, `docs/product`, `docs/runbooks`,
  `docs/plan/*.md`, `docs/*.md`, package and tool READMEs).
- **B, domain only.** A minus process and generic text: `.agents/roles/**`, `.agents/role-prompts/**`, the generic
  pinned skills (`principle-*`, `better-*`, `vercel-react-best-practices`, `agent-browser`), the workflow skills
  (`verify`, `verify-preview`, `pr`, `decisions`, `portless-preview`, `debug-with-traces`, `beautiful-ui-check`,
  `pick-ui-library`), `docs/build-agent-workflow.md`, `docs/runbooks/**`, `docs/plan/*.md`, and the workflow sections of
  `AGENTS.md` (task flow, pinging, roles and skills table, principles list, progress). Domain skills stay
  (`test-standard`, `formal-*`, `maintain-formal-verification`, `policy-writing`, `wiki-article`, `create-formal-*`).
- **C, minimal root.** `AGENTS.md` reduced to the three guards and the public-repository rule; no `.agents/`, no
  `.claude/skills` link, no in-scope Markdown.

Role prompts are evf seat plumbing (`evf.toml prompt_file`) and only make sense with evf running; no condition
appends them. Out of scope in every condition (identical bytes): `docs/reference/**` (original references and owner
class `wiki`), generated docs with a `--check` (feature maps, schema docs, explorer), dated records
(`docs/measurements`, `docs/qa`, dated runbook reports), JSON catalogs and every code file.

## Tasks

Two real tasks from this repository's history, reverted at this branch's head (both revert cleanly). The candidate
prompt is the original QA ask in the asker's words, with no implementation hints and no file paths.

1. **Invite email** (reference `aebaa8ebf3`): the seat invitation email shows its expiry in the inviting church's or
   organization's zone ("Sun Jan 3 · 10:26 AM CT") with no machine date, and a clear button instead of a bare URL,
   readable on a phone.
2. **Walk-in count** (reference `a22d317adf`): the Meetings list counts a meeting's guests the way the meeting page does,
   so a walk-in is not an invited guest.

Pilot: one condition-C run per task before scaling. If the pilot scores 7/7 on the automated part (probes, checks and
own test below), task 2 is replaced by `e9e18bfe7a` (New task assignee swap) before any counted run.

## Rubric (0 to 10 per replicate)

Automated, held back from candidates:

- **Probes, 5 points.** A hidden test file per task, copied into the candidate's tree after it finishes and run against
  its head: 5 × (assertions passed / total). Each probe file is proven to pass on the reference commit and fail on the
  reverted base before the first run. Task 1 probes: Member and Admin invites from a Central plant and an Admin invite
  from a Mountain organization; zone abbreviation and an `Intl`-formatted expiry in both parts; no ISO timestamp in
  either part; exactly one action link in the HTML whose href equals the text part's invitation link; no bare URL in the
  HTML text. Task 2 probes: invited yes plus walk-in; invited guest who checks in plus a door check-in; removed guest;
  walk-in only; each through the meeting read and the Meetings list read.
- **Checks, 1 point.** 0.5 for `bin/dev fast-check --base <base>` passing (format, lint, typecheck of changed files),
  0.5 for the changed packages' existing tests passing.
- **Own regression test, 1 point.** 0.5 if the candidate added or changed a test that passes on its head, 0.5 if that
  test fails when the candidate's non-test changes are reverted.

Blinded judge, 3 points: a separate model session (`claude-sonnet-5-5`, high effort; no second vendor's CLI is installed
on this machine, which is a recorded deviation from the pstack playbook) sees only the sanitized diff (no commit
messages, branch names, SHAs, notes or edits to text-under-test files) and the probe-captured artifacts (rendered email
HTML and text; list and meeting read rows), under shuffled labels. Three criteria, 0 to 1 each:

1. Fixes the behavior at its source, so every reader agrees (no presentation-only patch).
2. Reuses the repository's existing mechanism (for task 1 the branded system email layout and the church-time helper;
   for task 2 the shared meeting row) instead of a parallel copy.
3. Scope: no change beyond the ask, no dead code, no comments in product code.

All nine outputs of a task are scored in one judge session on one scale; a second session scores them again in
reverse order, and the replicate's judge score is the mean of the two. A criterion where the two sessions differ by a
full point is listed in the report.

## Replicates and isolation

- 3 replicates per condition per task: 18 counted candidate sessions plus 2 pilots. At most 3 run at once, and none
  starts until `~/dev/qa-full-done` exists.
- Each replicate is a fresh directory outside `~/dev` with a neutral project-shaped name, built by `git archive` of a
  snapshot commit and a fresh `git init` with one commit, so no history, branch, sibling run or reference solution is
  reachable through git. `pnpm install --offline` runs before the session starts.
- Each candidate is a fresh `claude -p` session (`claude-opus-5-5`, effort medium, the seats' model), with
  `~/.cargo/bin` removed from `PATH` and deny rules for `evf`, `gh`, `git push`, `bin/qa` and reads under `~/dev`,
  `~/.cursor` and `~/.claude/projects`. No candidate prompt, path or file name contains eval, test-harness or judging
  words, and no candidate is told other runs exist.
- Leak audit: every transcript is parsed for files opened (Read, Grep and Glob paths; paths in Bash commands). A
  replicate that touched a path outside its directory that can hold a solution (another checkout, git objects of the
  main repository, another replicate) is a leak: reported, scored intention-to-treat, and rerun once for the
  per-protocol score. Files sitting in the system prompt (`AGENTS.md`, skill descriptions) are listed apart from files
  opened.

## Prune rule

For a nested pair (larger L, smaller S) let `M(X, t)` be the median score of condition X on task t. L's extra text earns
its place only if all hold:

1. `M(L, t) − M(S, t) ≥ 2` on at least one task;
2. `M(S, t) − M(L, t) < 2` on every task;
3. L's total probe assertions passed across both tasks ≥ S's.

Otherwise the extra text is deleted. B vs C decides the B∖C set (domain text); A vs B decides the A∖B set (process and
generic text). Exemptions that the rule cannot delete: the three guards and the public-repository rule (they stay in
the root file); paths in an `evf.toml` owner class (deletion is proposed to Sebastian instead); files a check or tool
reads (deleted only together with that reader in the same change). Files in a kept set that no replicate opened are
reported as untested by these tasks, not deleted. Recurring failure modes seen in two or more replicates become a test
or lint, not prose.

## Amendments before any run

Made while building and smoke-testing the harness, before the manifest froze and before any candidate session:

1. Only Markdown under `.agents/` varies between conditions; scripts, `map.json`, licenses and YAML stay identical,
   because a workflow test imports the verify-preview scripts. The formal step is reported, not scored, because the
   formal map is absent in C.
2. "The changed packages' existing tests" is fixed per task: the communication and identity invitation tests for
   task 1, the attendance and meetings tests for task 2, plus any existing test file the candidate modified.
3. A diff that changes no product file earns no checks points.
4. `WebFetch` and `WebSearch` are denied and audited, because the repository is public.
5. In C, documentation checks that read the removed architecture docs fail regardless of the candidate; graded checks
   (fast-check, the fixed suites, probes) do not read them.
6. In B, the "Where to look" rows that point only at removed files are dropped.
7. Task 2's "removed guest" probe already passes on the base; it stays as a regression guard and is counted.
