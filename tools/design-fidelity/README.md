# Compare a local screen with Everyfield’s HTML design

From the worktree root use Node 24+, installed workspace dependencies, Docker and Chrome. The reference loads Google Fonts and Hugeicons over the network. If Chrome cannot launch, install Chromium with `pnpm --dir apps/web exec playwright install chromium`. The command reports that fallback.

```sh
tools/design-fidelity/run list
bin/app up
tools/design-fidelity/run /people people
tools/design-fidelity/run /overview overview
tools/design-fidelity/run /people people --seed hope --persona hopeAdmin --theme dark
tools/design-fidelity/run /people/import import
tools/design-fidelity/run /settings/account settings/account
```

Run `bin/app up` again after app changes. Only this worktree’s scratch app is used. Supply a final local path including any query, then a listed name or quoted hash such as `'#/people/import'`. Redirects, page locks, errors and unknown names fail without a score. A placeholder opens for inspection only.

- `bin/app personas` lists QA identities. Use `--persona none` for public pages. Seed selects an existing QA church through its persona, without reseeding. Defaults are harvest (owner), hope (hopeOwner), empty (hopeEmpty) and riverside (riverside). Without options you get Harvest Point’s owner. A persona alone selects its own data.
- Both views use 1440 × 900 at 1×, top left, reduced motion and light mode. Use `--theme dark` only on supported pages. The tool checks fonts, idle network and repeated frames. It opens the file router, checks active navigation, uses the Member preview for member seats, First week for that Overview checklist and Empty for hopeEmpty People. Other states default to Owner and Live. Only the prototype’s floating design toolbar is hidden during capture.

With the seeded app running, `node --test tools/design-fidelity/*.test.mjs` checks scoring and route refusals.

## Read the evidence

Each run prints its own directory under `~/dev/everyfield_v3/.notes/design-audit-2026-12-14/fidelity/<screen>/`. Inspect `pair.png` (app left), then `diff.png`. Red marks a goal mismatch, gray a match. Orange and cyan mark those same outcomes where glyphs were masked for the structural comparison. Purple pixels are excluded. The originals are `app.png` and `design.png`.

Both scores are 100 × matching pixels divided by eligible pixels, with no alignment or resizing. Both scores use the same noise rule. Use **structural** for independent QA records and prototype examples. It compares `appLayout.png` with `designLayout.png` after suppressing glyph paint, including names and counts. Pixels underneath still count. Use **raw** with `--comparable` when the content matches and typography should count. Choose before looking at the numbers. Use the unrounded goal in `score.json`, which records inputs, counts, mask CSS and exclusions.

Exclude only functionality with no backing feature. Reviewed exclusions in `reference.mjs` cover People bulk selection and batch interview planning, and Overview search. Remove each when built. For other unbuilt areas pass `--exclude /absolute/path/areas.json` containing an array like `[{"feature":"Example","reason":"No scheduling workflow","rect":[10,20,80,40]}]`. Rectangles are x, y, width, height in viewport pixels. Their union leaves both numerator and denominator. Zero eligible pixels fails. Verify exclusions by eye and list them. Keep wiring gaps such as stage counts (people.readPipelineMetrics), Overview metrics (dashboardReader.readMetrics) and existing Wiki links in scope.

The tool cannot infer feature availability or whether two routes mean the same thing. Text reflow, photos, chart shapes, scrollbars, live data, font and browser differences still count. Structural comparison misses text styling. Large identical surfaces can obscure small problems. Check the pair yourself and record every finding even above 90%.

## Why the dark Overview score changed

On the reported Owner pair the app PNGs and original design PNG stayed identical. In `designLayout.png`, 178,698 gradient pixels changed by at most three levels per RGB channel. Exact equality flipped enough matches to move structural from 82.61% to 96.05%. Raw stayed at 91.31%. The old capture checked the original before and after hiding text but sampled the hidden view only once.

Chrome now runs with GPU rasterization disabled to reduce redraw variation. On each side the tool requires three identical PNGs in a row, sampled 300 ms apart, first with text visible and then with the mask held in place. Each view gets up to nine samples. After removing the mask the original must match again or the tool retries the pair (up to six attempts). Persistent changes stop the run with the affected side and no score. These checks cannot rule out a change after sampling.

### Distinguishing a repaint from a color shift

A gradient can vary even when the entire surface is one level too bright. A local average can also lose that evidence if a single contrasting divider disqualifies every window touching it. Instead, the scorer fits a constant signed RGB difference to each region of the image.

1. Start with the whole image. Estimate the mean app-minus-design offset in each channel using eligible pairs within four levels per channel. That covers a one-level shift plus three levels of noise. Larger differences still count as mismatches and have no vote in the fit. A divider therefore cannot veto the surrounding evidence.
2. Try every horizontal and vertical cut. Take the cut that most reduces the sum of squared RGB errors around the means and repeat in each half. To avoid fitting individual bands, require a reduction greater than the square root of the image area. That is the cost of a one-level error along one side of an equal-area square.
3. Count changes in the signed RGB difference from the left and upper neighbors among the sampled pairs. A rectangular patch alone can produce two crossings per row and column. Unless the count exceeds twice the region's width plus twice its height, compare RGB exactly.
4. In a region with repeated variation, require every channel's mean offset to be less than 0.7 levels in magnitude. This allows one-level bands covering 60% of a gradient and rejects a uniform one-level offset. In a shifted region even individual chance agreements count as mismatches. Otherwise pixels match within three levels per channel.

The archived pairs now score 96.26% and 96.05% structural. Adding a one-level offset across a 500 × 300 patch of the same design, with or without a contrasting divider, scores 88.41% against either render. Frame settlement and glyph mask diagnostics still use exact equality.

The fit is an estimate. A small change can be absorbed into a larger noisy region. In particular, the pixels alone cannot distinguish a gradient with +1 green noise on six columns out of ten from a deliberate +1 green shift with −1 noise on the other four. The clean comparisons score 100% and 0% respectively. Both repaints give identical bytes and score 100% against the original gradient. Inspect the pair and check source colors when the distinction matters.

## Design fix loop

Reach at least 90% pixel fidelity to the matching design/everyfield-ui.html screen at 1440 wide for functionality that already exists; keep iterating (fix, screenshot, diff, look) until met or until the remaining gap is only 'not built yet' design elements.
