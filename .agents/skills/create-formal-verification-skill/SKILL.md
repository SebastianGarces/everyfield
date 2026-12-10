---
name: create-formal-verification-skill
description: "Apply when a high-cost subsystem (permissions or billing, nothing else) needs a formal check: make one project-local formal-<subsystem> skill with a TLA+ model checked by TLC, a map to the code, a conformance test and a trace replay against Postgres and CI wiring."
---

# Create a formal verification skill

Formal checks cost a model, a map, a conformance test and a trace replay to keep current, so Everyfield spends them only where a
bug costs the most: **permissions and billing** (ruling D93). Do not model another subsystem; ask the owner first.

- Permissions has its skill: `.agents/skills/formal-permissions/`. Read it as the worked example of every step below.
- **Billing is next**, once billing code exists (`git grep -il billing -- packages apps tools`).

Every subsystem uses TLA+ with TLC, the pinned `tla2tools.jar` and the one command `bin/dev formal`. No Lean and no
second tool.

`bin/dev formal` (`tools/formal/formal.ts`) finds every `formal/*/` model and `.agents/skills/formal-*/map.json` by
itself; follow the permissions files for the layout. Only trace generation needs a code change: a `SIMULATIONS` entry
(step 7).

## Steps

1. **Pick the properties.** Read the subsystem's requirement JSON in `docs/catalog/requirements/*.json` and the
   rulings in `docs/architecture/decisions.md`. Write each property as one sentence a bug would break, with the
   requirement or decision id it comes from. Prefer the properties whose failure leaks data, grants authority or
   moves money. List them, lettered, in the subsystem skill.
2. **Write the model.** State is what the code persists (rows, their state columns, sessions). One action per
   operation the code exposes, guarded as the code checks it at commit time. Put each permission or price rule in a
   named operator (`MayChangeSeat`, `LiveCheck`) that both the actions and the outcome table use, so neither keeps a
   second copy. Model a request that reads first and writes later as two steps (resolve, run) with any steps between.
   - Invariants for state facts; action properties `[][P]_vars` for "no step does X". Record the step just taken in
     a `last` variable that no action reads, and leave it out of the `VIEW` so it adds no states.
   - Bound everything (accounts, slots, revisions) so TLC finishes in under a minute on two cores. Shrink the
     constants or fix the initial state before you weaken a property.
   - End the module with `ASSUME PrintT(<<"outcomes", Rows>>)`: a set of string tuples, one per case the
     conformance test runs, whose last element is `"allow"` or `"refuse"` from the rule operators.
3. **Write the TLC config** `MC<Name>.cfg` (exactly one per model) and run `bin/dev formal --write`; every property must
   pass and `outcomes.json` appears.
4. **Prove each key property can fail.** For the costliest properties, find the one-line edit that reintroduces the
   bug the property guards (drop a guard, trust a stale value). Add it to the mutation list in
   `tests/workflow/formal.test.ts`, which applies it to a scratch copy and expects TLC to name that property and print
   a trace. Document each edit and its expected failure in the subsystem skill.
5. **Map the model to the code** in `map.json`, in the permissions map's shape, with each entry's requirement or
   decision ids. `bin/dev formal` names whatever is unmapped, missing or unknown.
6. **Add the conformance test.** It reads `outcomes.json` and runs every row against the real operations on Postgres,
   seeding through `tests/support/fixture.mts`, and asserts the code's allow or refuse equals the row. One test must
   fail on a row kind it does not run. Name tests `INV-<area>: ...`. Classify only the subsystem's own refusal errors
   as "refuse" and rethrow anything else, so a broken setup fails instead of passing as a refusal. Check the
   statement census for the operations it calls (`.agents/skills/test-standard/SKILL.md`, part 4).
7. **Add the trace replay.** Give the model a `SIMULATIONS` entry in `tools/formal/formal.ts`, keyed by the
   `MC<Name>` module: the trace count, depth and seed, a `step` function that names each step's action and arguments
   from the state it made (record the step in `last`), and the coverage list (each action of `Next`, and each variant
   that matters, such as each statement kind admitted and refused). Run `bin/dev formal --write`; it must report that
   the traces cover everything, in well under 3 minutes for the whole command. Then write the replay test, as
   `tests/integration/access/formal-replay.test.mts` does: seed the starting state through `tests/support/fixture.mts`,
   run each step through the real operation the map names, with no stand-in for the code under test, and after every
   step compare the code's result and the persisted state with the model's, field by field. Stop at the first
   difference and print the behavior, seed, step, action, arguments and both sides; fail on an action with no handler;
   read `FORMAL_TRACES=<dir>` for a fresh seed. Find one code edit and one model edit the replay catches and document
   both in the subsystem skill.
8. **Wire it into the one command and CI.** `bin/dev formal` already finds the model and map. Add the subsystem's
   property names to `tests/workflow/formal.test.ts`, which runs in `pnpm test:workflow` (the required `ci` tooling
   job). Put the conformance and replay tests under a glob in `tests/integration/writes/suites.json` so the domain census
   runs them, within `tests/integration/writes/limits.json`.
   A change under `.github/` goes through the `workflow-gates` owner gate; avoid one when an existing job can run the
   check.
9. **Write the subsystem skill** at `.agents/skills/formal-<subsystem>/SKILL.md` with: scope (and what is not
   modeled), how to run, the lettered properties, the demonstrations, the conformance test, the trace replay (its
   file, test, fresh-seed command and demonstrations), and a pointer to
   `.agents/skills/maintain-formal-verification/SKILL.md`. Add it to the `AGENTS.md` need table.

If TLC, the conformance test or the replay finds a real code weakness, file an evf task for it and continue: do not fix or
describe it in committed text (`.agents/skills/maintain-formal-verification/SKILL.md`, "A real weakness").
