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

Both scores are 100 × matching pixels divided by eligible pixels, with no alignment or resizing. The same local noise rule applies to both. Use **structural** for independent QA records and prototype examples. It compares `appLayout.png` with `designLayout.png` after suppressing glyph paint, including names and counts. Pixels underneath still count. Use **raw** with `--comparable` when the content matches and typography should count. Choose before looking at the numbers. Use the unrounded goal in `score.json`, which records inputs, counts, mask CSS and exclusions.

Exclude only functionality with no backing feature. Reviewed exclusions in `reference.mjs` cover People bulk selection and batch interview planning, and Overview search. Remove each when built. For other unbuilt areas pass `--exclude /absolute/path/areas.json` containing an array like `[{"feature":"Example","reason":"No scheduling workflow","rect":[10,20,80,40]}]`. Rectangles are x, y, width, height in viewport pixels. Their union leaves both numerator and denominator. Zero eligible pixels fails. Verify exclusions by eye and list them. Keep wiring gaps such as stage counts (people.readPipelineMetrics), Overview metrics (dashboardReader.readMetrics) and existing Wiki links in scope.

The tool cannot infer feature availability or whether two routes mean the same thing. Text reflow, photos, chart shapes, scrollbars, live data, font and browser differences still count. Structural comparison misses text styling. Large identical surfaces can obscure small problems. Check the pair yourself and record every finding even above 90%.

## Why the dark Overview score changed

On the reported Owner pair the app PNGs and original design PNG stayed identical. In `designLayout.png`, 178,698 gradient pixels changed by at most three levels per RGB channel. Exact equality flipped enough matches to move structural from 82.61% to 96.05%. Raw stayed at 91.31%. The old capture checked the original before and after hiding text but sampled the hidden view only once.

Chrome now runs with GPU rasterization disabled to reduce redraw variation. On each side the tool requires three identical PNGs in a row, sampled 300 ms apart, first with text visible and then with the mask held in place. Each view gets up to nine samples. After removing the mask the original must match again or the tool retries the pair (up to three attempts). Persistent changes stop the run with the affected side and no score. These checks cannot rule out a change after sampling.

Noise can vary across a surface that is already one level too bright. Counting distinct colors alone would forgive that shift. The scorer first averages the signed app-minus-design differences in each channel, then takes their magnitudes. Opposing changes cancel while a persistent offset remains. A 36 px radius spans several noise bands. It shrinks to at most a sixth of the shorter image dimension on small inputs. The check needs a full window within the image of eligible pixels with differences up to four levels (one level of shift plus three of noise).

The scorer flags a shift when the three magnitudes average over half a level, or when one exceeds half a level while another stays below a quarter. If all differences are within one level and only one channel has a nonzero mean, the threshold is three quarters of a level to allow repeated one-level bands. In a shifted window a chance exact match only counts if its four direct neighbors also match exactly.

Elsewhere, equal RGB values match. A difference of up to three levels per channel can also match under either rule below. Both rules use only eligible neighbors where the two sides differ by at most three levels per channel and each side stays within six levels of its own center pixel (the span from −3 to +3).

- In a textured gradient, look for six distinct app/design color pairs within a centered 9 × 9 window. The RGB difference must vary among those pairs. Requiring several pairs limits false matches near edges.
- A smooth gradient can have just two pairs across a whole band of noise. Look for exact matches within six pixels horizontally and vertically (a 13 × 13 window). The center must lie inside or on the bounding box of those matches. This reaches both edges of a six-pixel band even from its first column. A single matching edge off to one side is insufficient.

A consistent one-level shift across a flat surface or gradient still counts. These thresholds are heuristics. Small intentional marks can resemble noise, and an isolated agreement can disappear inside a shifted surface. Inspect the pair alongside the diff.

Replaying the two archived pairs now gives 95.99% and 96.28% structural. The local rules apply only to scoring. Frame stability and the glyph mask diagnostic still use exact equality.

## Design fix loop

Reach at least 90% pixel fidelity to the matching design/everyfield-ui.html screen at 1440 wide for functionality that already exists; keep iterating (fix, screenshot, diff, look) until met or until the remaining gap is only 'not built yet' design elements.
