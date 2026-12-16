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

With the seeded app running, `node --test tools/design-fidelity/*.test.mjs` checks scoring, frame settlement and route refusals.

## Read the evidence

Each run prints its own directory under `~/dev/everyfield_v3/.notes/design-audit-2026-12-14/fidelity/<screen>/`. Inspect `pair.png` (app left), then `diff.png`. Red marks a goal mismatch, gray a match. Orange and cyan mark those same outcomes where glyphs were masked for the structural comparison. Purple pixels are excluded. The originals are `app.png` and `design.png`.

Both scores are 100 × matching pixels divided by eligible pixels, with no alignment or resizing. Both scores use the same noise rule. Use **structural** for independent QA records and prototype examples. It compares `appLayout.png` with `designLayout.png` after suppressing glyph paint, including names and counts. Pixels underneath still count. Use **raw** with `--comparable` when the content matches and typography should count. Choose before looking at the numbers. Use the unrounded goal in `score.json`, which records inputs, counts, mask CSS and exclusions.

Exclude only functionality with no backing feature. Reviewed exclusions in `reference.mjs` cover People bulk selection and batch interview planning, and Overview search. Remove each when built. For other unbuilt areas pass `--exclude /absolute/path/areas.json` containing an array like `[{"feature":"Example","reason":"No scheduling workflow","rect":[10,20,80,40]}]`. Rectangles are x, y, width, height in viewport pixels. Their union leaves both numerator and denominator. Zero eligible pixels fails. Verify exclusions by eye and list them. Keep wiring gaps such as stage counts (people.readPipelineMetrics), Overview metrics (dashboardReader.readMetrics) and existing Wiki links in scope.

The tool cannot infer feature availability or whether two routes mean the same thing. Text reflow, photos, chart shapes, scrollbars, live data, font and browser differences still count. Structural comparison misses text styling. Large identical surfaces can obscure small problems. Check the pair yourself and record every finding even above 90%.

## Why the dark Overview score changed

On the reported Owner pair the app PNGs and original design PNG stayed identical. In `designLayout.png`, 178,698 gradient pixels changed by at most three levels per RGB channel. Exact equality flipped enough matches to move structural from 82.61% to 96.05%. Raw stayed at 91.31%. The old capture checked the original before and after hiding text but sampled the hidden view only once.

Chrome uses software rasterization and compositing. With GPU compositing, one-level redraw differences on light Settings could move the displayed score by 0.0001 percentage points. Switching compositors can change rendered colors, so recapture earlier baselines for direct comparisons.

### How frames settle

On each side the tool requires three identical PNGs in a row, sampled 300 ms apart, first with text visible and then with the mask held in place. Each view gets up to nine samples.

After removing the glyph mask, the tool compares one restored screenshot with the settled original from the same side. Only this recheck allows up to 0.04% of pixels (518 at 1440 × 900, rounded down) to change, with a maximum difference of five levels in any RGB channel. Light Settings redrew 439 of 1,296,000 pixels (0.0339%) by up to five levels. Rounding the affected fraction up to the next hundredth of a percent leaves room for small variations in that redraw.

Exceeding either limit retries the pair. After six failed attempts the tool names the affected side and stops without a score. A real change within both limits or a change after sampling can escape detection.

### What counts as a match

Under D-4197, raw and structural compare each eligible pixel independently. A pixel matches when red, green and blue each differ by at most three levels on the 0–255 scale. Four levels in any one channel count as a mismatch. This covers the observed gradient noise regardless of its pattern. A deliberate shift within that tolerance also matches, even across an entire surface. The restored screenshot never enters either score. Glyph mask diagnostics still use exact equality.

The limit applies to the final app and design colors. If a channel already differs by two levels, a repaint adding another two can cross the cutoff. Check the pair and source colors when small differences matter.

Replaying the two archived captures gives 97.2354% and 97.2402% structural and 92.9577% raw for both.

## Design fix loop

Reach at least 90% pixel fidelity to the matching design/everyfield-ui.html screen at 1440 wide for functionality that already exists; keep iterating (fix, screenshot, diff, look) until met or until the remaining gap is only 'not built yet' design elements.
