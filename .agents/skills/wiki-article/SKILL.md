---
name: wiki-article
description: Research, draft, fact-check or revise an Everyfield Wiki article using primary sources, JSON drafts, rendered screenshots and independent Opus review before human approval.
---

# Writing a Wiki article

Readers act on these articles, so every factual claim needs evidence before human approval, and a fresh Opus session
reviews it. Drafts are JSON rows with MDX in `content`, never separate MDX files.
Read [the draft shape](../../../docs/reference/wiki/README.md) and the assigned item in
`docs/reference/wiki/backlog.json`.

## Scope and approval

- Tier A: research and draft. Sebastian approves.
- Tier B: first put a stance memo in the task note with options, practical tradeoffs and fit with
  the Playbook. Draft after Bryan or Sebastian records a ruling. Bryan or Sebastian approves.
- Tier C: collect sources and a neutral summary for the human author. Do not draft or promote.
- Tier F: fact-check the named existing article and propose exact corrections, retaining its id.
  Sebastian approves the correction; route methodology or theology choices to the content owner.

Never copy or closely paraphrase PlanterPlan, Passion for Planting or another product's text.
PlanterPlan identifies missing topics; it is not a source. Never copy text from the NAMB reference
books. Write original text and cite the source in the
research metadata. Keep source quotations short and within the publisher's permission limits.

Do not decide theology, pastoral care or methodology. Record the question in `draft.rulings` and
the task note; resolve it before review. Do not contradict `docs/reference/playbook.md` or change
methodology to reconcile an article. Apply Bryan's rubric rulings, including the 50 to 100 adult
benchmark rather than a gate (C03) and not calling the core group factor "Unity" (C04), from
`docs/reference/bryan-comments-review.md`. Everyfield does not provide finance, coaching or
background checks in the app (`docs/product/scope.md`); articles must not imply that it does.

## Procedure

1. In the task note, restate the backlog id, tier, topic, section, phase, content type and items
   closed. Read the nearest published articles in the seed and note what they already cover.
   Choose up to four related published article slugs.
2. For tier B, obtain the stance ruling above. Keep research questions and the outline in the
   task note. Ask from the planter's, treasurer's, network leader's and risk reviewer's viewpoints.
3. Research before writing. Keep `{claim, url, publisher, quote, accessed, kind}` entries in
   `draft.sources`, where kind is `primary`, `secondary` or `vendor`. Prefer agencies, statutes
   and the publisher's own product documentation. Use named secondary sources such as ECFA,
   Barna or Lifeway where no primary source exists. Skip content farms, unattributed listicles
   and AI summaries. Every number, fee, deadline, form name and threshold needs a primary source
   or it comes out. Match each outline section to its source claims.
4. Write `docs/reference/wiki/drafts/<slug>.json`. Copy the seed row shape, set `status` to `draft`
   and `published_at` to null, and add `draft` metadata. New articles get a UUID v4. Edits retain
   the existing id in both `id` and `draft.replaces_id`. Put review details in the JSON and task
   note, rather than adding Markdown collaboration files. Do not edit published seed rows by hand.
5. Look up scripture one verse at a time on [lsbible.org](https://lsbible.org/). Never bulk-download
   or scrape LSB text. Quote exactly, never from memory, with `(LSB)` after every reference:

   ```md
   <Callout type="scripture">
   *"verse text"* — Book 1:2 (LSB)
   </Callout>
   ```

   The preview includes the full LSB copyright notice once at its foot. Keep that notice intact.
6. Run `bin/wiki lint`, `render` and `shot` (desktop and `--mobile`) from the task worktree, writing HTML and screenshots
   outside the repository, and post the screenshots with `bin/wiki pr-images <pr> <png>... --update-body`. Fix errors and
   explain remaining warnings in the task note. Never split an article to satisfy a size limit.
7. Hand the draft, sources and screenshots over for an independent Opus review. Report open rulings, contradictions,
   volatile facts with their as-of date, lint warnings and anything omitted. The writer cannot approve their own claims or publication.

## House style

Aim near 1,100 words, eight H2 sections and four callouts. Open with two short paragraphs about
why this matters to a planter, then `---`. Separate sections with `---`; use H3s as needed.
Address the reader as "you". Prefer short sentences. Use tables for comparisons and `- [ ]`
checklists for procedures. Include common mistakes where real failure modes warrant them.
Related articles belong in `related_article_slugs`, without a duplicate body section.

Only `<Callout type="tip|insight|warning|important|scripture">` is allowed, and at least one scripture callout
(`bin/wiki lint` enforces the MDX shape). Volatile facts get an important callout asking the reader to confirm the
current figure with the named agency. Keep external sources in `draft.sources`.

## Diagrams

Draw a diagram only as a fenced `diagram <type>` block, never ASCII art (`bin/wiki lint` refuses both a malformed block
and ASCII art, naming each fault and line). The first line is `title: <text>`, an optional `loop: <text>` follows for
`flow` and `cycle`, then 1 to 12 node lines `- label | detail | note`, plain text only.

| Type | Use it for | Rules |
|---|---|---|
| `flow` | A sequence of steps, one leading to the next | A loop draws a return path |
| `stages` | Ordered phases, each a distinct period | Numbered cards; no loop |
| `cycle` | A loop that repeats, such as a weekly rhythm | 2 nodes or more |
| `hierarchy` | Structure: who leads whom, what contains what | One root; indent children two spaces per level, up to 3 levels |
| `timeline` | A dated plan | The note is the time label, such as "Week 1" |

````
```diagram flow
title: How a guest becomes a member
loop: Each new guest starts again at the first visit
- First visit | Greeted at the door | Week 1
- Connect card | A personal follow-up within 48 hours
- Newcomers lunch
```
````

Lint errors cover only extremes; warnings are editorial prompts.

Use the Wiki's terms: Core Group, Launch Team, Vision Meeting, Launch Sunday, Senior Pastor,
the 4 Pillars, Worship/Walk/Work/Witness. Avoid PlanterPlan terms such as "Opening Day",
"Vision Frame" and "Launch Strategy" unless the brief requires them.

## Review

Work in a fresh context. Read every source URL again, rather than trusting the writer's quoted excerpt.
Match every factual sentence against `draft.sources`; mark unsupported or changed claims and
return them for correction. Verify every scripture quote word for word on lsbible.org, one
verse at a time. Check the full desktop and mobile screenshots for missing content, broken
rendering, unreadable tables or checklists, and the LSB notice. Re-run lint.

Record the check with `bin/wiki claim-check`, and the verdict with the reviewed commit and the source, verse and
rendering findings. A passed Opus review still needs Sebastian's approval for A/F, or Bryan's or Sebastian's approval
for B, in chat or a PR comment.

## Promotion after approval

Promote only after the human approves the reviewed draft, at the reviewed PR head, which the file must still match byte
for byte:

```sh
bin/wiki promote docs/reference/wiki/drafts/<slug>.json --approved-by Sebastian --pr <n> --reviewed-sha <full-sha>
bin/wiki check-seed
node packages/reference/src/starter/manifest/pin.mjs --write   # the app installs the living seed through these pins
```

Use Bryan for a tier B approval by Bryan. Commit the generated changes in the same article PR. Changed draft bytes
require another review and approval. The `wiki` owner class in `evf.toml` holds the PR for Sebastian.
Report the PR and wait.
