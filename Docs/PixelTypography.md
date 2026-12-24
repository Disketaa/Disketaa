# Silkscreen pixel rendering

## Evidence and decision

Audit 2026-12-24 on Windows 11 / Edge (Chromium). Used the existing `.venv-fonts` FontTools, local Silkscreen Regular TTF and prepared WOFF2, without altering either. Both have 1000 units per em, orthogonal contours, 125-unit principal cell and advances divisible by 125. Most contour coordinates lie on that cell, but intentional 5-unit optical deviations exist (e.g. the counter of O); true coordinate GCD is 5, not 125. The fonts include hinting tables. The already approved integer-size CSS is not equivalent to integer physical glyph cells: a nominal cell is font-size / 8, and tracking, line height, fractional grid/flex positioning, rotation, DPR and zoom affect rasterization.

Controlled Edge matrix: 5 DPR (1, 1.25, 1.5, 2, 3) × 4 CSS zoom factors (100%, 125%, 150%, 200%) × 3 real-role sample sizes (129, 43, 16 px) × 4 variants = 240 samples. CSS zoom was used as a controlled scale proxy, not asserted to be native browser zoom or Windows display scaling. No Playwright Firefox/WebKit/Chromium package browsers were installed; Edge was available. No other engines or physical mobile devices were tested. Compared native approved sizes, native rounded-to-nearest-8 sizes plus integer CSS tracking/alignment, the unchanged size with alpha threshold, and the combination. Percentage below is mean intermediate RGB pixels among non-background pixels, not a perceptual score:

| Sample           | Native | Grid only | Threshold | Grid + threshold |
| ---------------- | -----: | --------: | --------: | ---------------: |
| Desktop display  |  9.43% |     8.96% |     2.24% |            2.15% |
| Mobile display   | 18.12% |    20.47% |     5.04% |            3.75% |
| 16 px navigation | 38.30% |    44.96% |     7.55% |            5.26% |

Grid-only was insufficient and changes approved responsive sizes/spacing. Choose the alpha threshold with unchanged typography: one inline SVG filter using sRGB and only `feFuncA type="discrete" tableValues="0 1"`, used by the shared `.pixel-text` class. Do not apply to a background, media, the SVG wordmark, or Onest. The contact link has a text-only child so its border and focus outline remain unfiltered. Debug's independent Onest heading experiment disables the filter. Font synthesis is disabled only for the filtered Silkscreen roles. Browser compositing, fractional rotation and scaling can still create intermediate RGB at glyph edges; the filter is not a guarantee of absolute pixel identity.

## Real-page comparison

Actual Apricot title on the current design, same geometry and background, normal native rendering versus temporary filter in Edge:

| View              | Intermediate RGB pixels native → threshold | Weighted foreground area native → threshold |
| ----------------- | -----------------------------------------: | ------------------------------------------: |
| 1440 × 900, DPR 1 |                        2381 → 489 (−79.5%) |                   17475.0 → 17690.6 (+1.2%) |
| 390 × 844, DPR 2  |                        1923 → 285 (−85.2%) |                     8013.1 → 7980.8 (−0.4%) |

All fully opaque foreground pixels retained the approved text color. The two nearest-neighbor comparison images show clearer orthogonal outlines and preserved glyph shapes without changing the approved size. Local diagnostic files: `.reports/Silkscreen/Matrix.json`, `ControlledComparison.png`, `Actual-1440-Comparison.png`, `Actual-390-Comparison.png`, `ActualTrace.json`. These are untracked diagnostics, not versioned baselines.

A/B scroll trace (180 requestAnimationFrame-driven steps each, one diagnostic pass per variant, real local page; do not infer statistically significant improvements): Desktop native/filtered Paint 331.88/333.13 ms, RasterTask 47.00/45.80 ms, Layerize 268.80/285.59 ms, RAF P95 11.2/11.2 ms. No `CompositeLayers` complete events were available; composite time cannot be inferred. There was one native frame >33.4 ms and zero filtered in this run. Mobile paint/composite events were absent in the sampled scroll range, RasterTask 2.13/1.79 ms, RAF P95 5.6/5.6 ms. These measurements do not measure displayed GPU FPS or physical mobile performance. No persistent frame callbacks, canvas or JS rendering are introduced by this change.

## Reuse

Apply `pixel-text` exclusively to semantic Silkscreen text elements without a painted background. Use the existing Heading/Display typography tokens; the filter definition is emitted once by `Portfolio` and prerendered/hydrated with the same tree. Do not recreate the filter, apply it to a whole card, or manually rasterize HTML text. Keep selection, anchor navigation, accessible labels, focus, and fallback fonts. Where a link also has borders or backgrounds, apply the class to its text-only child and retain the native link as the hit target. No global shader, bitmap replacement, or changes to the WOFF2 assets are required.

Final integrated live check: 1440 × 900 and 390 × 844 at all five DPR combinations (10/10) passed: exactly one SVG definition, all 14 desktop / 8 mobile Silkscreen roles scoped, native Onest unaffected, contact link unfiltered, selection retained, actual keyboard focus-visible solid, no horizontal overflow or page errors. Final screenshots of the Apricot heading match the temporary threshold reference byte-for-byte in decoded pixels at 1440 DPR 1 and 390 DPR 2.

## Follow-up: pixel-proportional title sizes

The owner approved a small change in title sizes after spotting uneven strokes in the work index. The earlier threshold-only decision is superseded for canonical Silkscreen sizes: nearest multiples of 8 CSS px, nearest integer CSS-pixel tracking, explicit normal weight and no synthesis. The index uses a neutral text span instead of `strong`. The threshold remains because grid-only did not remove all rasterization artifacts. At 1440 px, index 22 → 24 px (nominal glyph cell 2.75 → 3 px), chapter 129 → 128 px, intro 41 → 40 px; at 1000/680/390/320 px all tested pixel-text roles had multiple-of-8 sizes, 400 weight, integer tracking or normal, no horizontal overflow or page errors. Onest roles and wordmark unchanged. Fractional DPR/zoom can still introduce uneven physical pixel cells.

## Author font and Russian localization

The owner supplied his own Tinylorder Regular TTF from Pixel-Portfolio to replace the Latin-only Silkscreen. Tinylorder supports all 66 Russian alphabet characters and the full Latin alphabet, has UPEM 896, grid 128 (1/7 em), orthogonal contours, and exactly one intrinsic cell of spacing between each pair of letters/digits (128 inspected glyphs; left sidebearing = 128, right sidebearing = 0, no kern/GPOS). The final Body roles use nearest multiples of 7 CSS px (minimum 14 px for reading text); timeline 14 px matches the 14 px icons at a 2 px cell. Onest 800 is the title/display family and Onest 900 is the wordmark; legacy Silkscreen and trial fonts were removed. Tracking is normal, not the previous Silkscreen negative tracking. The shared text alpha threshold remains scoped to the pixel face; Onest is the fallback for reviewed punctuation. Historical Silkscreen measurements above are not Tinylorder benchmarks.
