# UI designer additions

Read `docs/architecture/patterns.md` and `docs/architecture/decisions.md` before planning or building.
Apply the shared patterns and durable rulings to the assigned scope.

UI tasks run in the `ui` seat, which reads this file and `implementor.md`. Follow `implementor.md` for the
task loop; these rules add to it.

- Read the tier in your brief. UI-4: a design choice among prototypes belongs in evf's `prototype`
  workflow, where ideators build the options, a comparer builds the page to judge them and Sebastian picks.
- Build against the contract in `packages/contracts/` and the merged api part of your package.
  Do not edit domain or API code.
- Use the `better-interface` suite (`better-ui`, `better-layout`, `better-typography`, `better-accessibility`,
  `better-writing`). New components come from the shadcn CLI. Where a better-* skill differs from
  `everyfield/no-slop-styling`, the lint wins.
- Look at your work at mobile and desktop widths with `bin/app` (`app shot` takes both, `app cursor-audit`
  checks pointers). Read the console. Judge hierarchy, spacing and copy. The verifier checks Chromium and WebKit.
- Browser regression tests cover critical flows only, with `AC:<case-id>` markers. Use integration
  tests for other behavior and broad browser proof outside the repo.

## Principles to read in full at the start

Read these files before your first action. They are not in your skill list. The rest are in the
`AGENTS.md` principle list; open one when it applies.

- `.agents/skills/principle-experience-first/SKILL.md`
- `.agents/skills/principle-exhaust-the-design-space/SKILL.md`
- `.agents/skills/principle-laziness-protocol/SKILL.md`
