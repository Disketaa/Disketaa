# Performance regression testing

Measure production, not Vite HMR. Standard commands run the project's own production build and prerender, serve it on a temporary loopback port, and drive an isolated headless Chromium-family browser with Playwright and CDP. They do not use your interactive browser, project dev server, accounts or extensions.

| Command                 | When                                                                                                                                                                   |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run check`         | Normal static checks, format, tests, production build; no browser benchmark.                                                                                           |
| `npm run perf:quick`    | After motion, scroll, React Bits, Canvas, WebGL, video or other interactive/heavy changes. Desktop + Mobile.                                                           |
| `npm run perf`          | All four profiles before release or after significant performance work. The first full run is the candidate for the initial baseline.                                  |
| `npm run perf:compare`  | Compare the latest saved run to the checked-in baseline without rebuilding or starting a browser.                                                                      |
| `npm run perf:baseline` | Explicitly promote the latest eligible full run after reviewing it; commit the baseline with its rationale. Does not rerun and never happens during normal benchmarks. |
| `npm run size`          | Independently check built JavaScript against its absolute Size Limit budget.                                                                                           |

Use Node 24, project dependencies from the lock file and installed Microsoft Edge on Windows. Outside Windows install Playwright's matching Chromium with `npx playwright install chromium`. Override the channel with `PERF_BROWSER_CHANNEL` only when intentionally measuring a different environment. Use the same computer, browser version, power mode and a comparable background workload for comparisons. On battery or with concurrent builds/scans the results may not be representative.

## What runs

`Tools/Performance/Config.ts` defines profiles, durations, repetitions, history and thresholds. Desktop: 1440 × 900, 1× CPU; LowEnd: 1280 × 720, 2×; Mobile: 390 × 844, 4×; Stress: 360 × 800, 6×. Mobile profiles enable mobile layout and touch. DPR is 1. CDP CPU throttling is **not** emulation of GPU, memory bandwidth, battery, thermal throttling or native phone input latency. Traffic is loopback, not a mobile network.

Each profile gets one discarded warmup. Quick measures two iterations, full measures three. Every iteration uses a fresh browser context with a cold document cache; the browser process, OS cache and GPU may be warm. The same timing window across modes makes comparison to a full baseline meaningful. The runner closes its own page contexts, browser and preview; the normal dev server stays untouched. Target budgets: check 10 seconds, quick 10–20 seconds, full 1–2 minutes. Report overruns; do not skip safety checks or reduce measured quality to meet a target.

Scenario sequence (protocol v2): cold document load; slow down, fast down and back up through the actual scrolling document; separately measure preparation of the desktop hover or mobile tap target (`*-prepare`, including Playwright auto-scroll and stabilization), then direct interaction while the target is visible; prepare/open a same-origin case and return; prepare and repeat disclosure interactions as separate phases; idle and recheck resources. Preparation ends after position stabilization/hit testing; action is dispatched only to the visible target, without locator auto-scroll. Evidence includes scroll position before/after each phase. Fragment-only chapters are not separate case pages: these scenarios are **skipped** with the reason, not counted as successful navigation. Existing semantic links and disclosures are used; future cases can expose a single stable case hook rather than per-case tests. Scroll uses document movement driven by animation frames; this is rendering responsiveness, not end-to-end mouse latency.

## Metrics, evidence and interpretation

- **Frame time:** consecutive requestAnimationFrame timestamps, nearest-rank P50/P95/P99/max in milliseconds; FPS = observed frame intervals / total observed seconds. Counts use strictly greater than 33.3 and 50 ms. These are main-document callbacks, not hardware-presented frames. Full-iteration frame percentiles use pooled intervals, not a mean of scenario percentiles.
- **Long Tasks:** PerformanceObserver counts and sums reported main-thread long tasks. Evidence stores bounded worst frames, timestamps relative to document time origin, overlapping long tasks, and Long Animation Frame script URLs/functions when the browser exposes them. Overlap indicates correlation, not causation. Raw stacks are unavailable for many operations; page errors include available stacks.
- **JavaScript, layout and style:** differences between CDP Performance counters (ScriptDuration, LayoutDuration and RecalcStyleDuration), converted from seconds to milliseconds. Counters that reset or are unavailable are null. Paint and Composite are **N/A** for the cheap measurement; use a Chrome trace to inspect available timeline events rather than inventing CPU/GPU totals.
- **Memory/DOM:** JSHeapUsedSize (bytes) and Nodes at scenario end; stabilization also compares snapshots before/after idle without forcing GC. This short window is not a leak detector. Navigation Timing reports loadEventEnd, DOMContentLoaded end and responseStart relative to navigation start. Browser console errors and uncaught exceptions are collected, bounded per iteration. A verified 404 for the browser’s implicit same-origin favicon stays in diagnostics but does not disqualify an otherwise valid baseline. A resource-cache warmup or local page load does not predict first-load network performance.
- **Bundle:** total bytes and gzip level-9 bytes summed per emitted JS/CSS file in dist, excluding maps; not actual network transfer or total image/video weight. Size Limit enforces the separate 175 kB absolute JS budget only. The owner removed the absolute CSS size gates on 2026-12-24; CSS bytes remain measured and reported.
- **N/A** is JSON null, not zero; skipped scenarios carry reasons. Per-profile terminal values are medians, with an absolute/percentage P95 delta. The full JSON contains per-scenario measurements, all samples, medians/deltas, evidence and the comparison verdict.

## Comparison rules

The exact machine fingerprint, CPU, browser channel/version, OS, detected GPU/driver, Playwright, Node and protocol/geometry must match. A mismatch prints a warning and blocks the comparison, not the measurement. Capture a separately reviewed baseline for a new environment. Dirty worktree measurements are marked and cannot be promoted. Compare saved reports explicitly with `npm run perf:compare -- --result PerfResults/<run>.json --baseline <baseline>.json`.

Only metrics in `Config.ts → thresholds` gate results. Examples: P95 must worsen by **more than both 12 ms and 45%**, P99 by **20 ms and 55%**; FPS must fall by **9 and 20%**; >33.3 ms count must grow by **3 and 65%**. Bundle bytes/gzip have independent relative and absolute allowances. The effective allowance is the maximum of the configured absolute change, relative change and three baseline median absolute deviations. Both the median and a majority of measured iterations (minimum two) must breach. An isolated spike is a warning only when it breaches the allowance and is worse than the worst observed baseline sample; its reported change is tail-to-tail rather than median-to-median. Repeated regression findings still compare medians. An unchanged baseline compared to itself has no findings. A deterministic artifact size is not a timing sample and need not repeat. Do not paper over regressions by adjusting a threshold or approving a baseline. Inspect profile/scenario, repeat under quiet conditions, then check evidence and compare the candidate code; do not weaken the design without permission.

Exit **0**: completed without a confirmed regression (including warnings or pending first baseline). **1**: confirmed regression. **2**: infrastructure, missing/invalid input or incomparable environment. Build and preview failures do not count as a measurement.

## Storage and diagnostics

`Tools/Performance/Baseline.json` is the reviewed, versioned baseline for the **current** protocol. The original v1 baseline is archived byte-for-byte as `Tools/Performance/BaselineV1.json` (SHA-256 `207F5157B82C9A0F3895F27E00A6FB71AC51BDD6655D9E3AC4C631C1614FFB85`). The change to `disketaa-interactions-v2` splits target preparation/scroll from actual input. V2 results and v1 results are methodologically incomparable; `perf:compare` rejects a protocol mismatch. There is intentionally no approved v2 baseline until a clean full measurement is reviewed and explicitly promoted. Each normal run writes `PerfResults/Run-*.json`; six latest reports and two latest Chrome traces are kept locally, never checked in. The report stores commit, dirty state, protocol and environment. The compact baseline keeps individual measured metrics but not heavy event evidence. Actual attribution and browser errors remain in the local run JSON.

A confirmed runtime regression triggers one extra diagnostic iteration for the affected profile; that iteration is excluded from all measured statistics. To explicitly collect a trace, run `npm run perf:quick -- --trace`; open the saved Trace JSON in Chrome/Edge DevTools Performance. If no stack/event identifies a culprit, say so. A trace collected during a rerun is supporting evidence, not necessarily the same spike.

For a **temporary diagnostic only**, `npm run perf:quick -- --reuse-dist` serves an already prepared production dist without rebuilding it, e.g. to validate a synthetic slowdown on a disposable build. Restore any diagnostic changes afterwards. Such reports cannot become the baseline. Do not use this option for normal validation. Do not build a parallel benchmark for every new component, require full runs for copy-only changes, or change production behavior to make tests pass.

## Deferred performance work — after case media and final design

The Mobile 4x audit of the old protocol (2026-12-24, HEAD 12f15b4, trace `PerfResults/MobileAudit-12f15b4.Trace.json`) is historical evidence, not a v2 baseline. Preserve these findings rather than applying speculative fixes now:

- **P1 / media representation:** cold `v8.evaluateModule` ~450 ms, `UpdateLayoutTree` ~512 ms and `Layout` ~567 ms at about 6,000 DOM nodes; ~5,712 are static inline SVG artwork elements. Raw SVGs (~411 KB) are present in both prerendered HTML and the eager JS module. Re-evaluate the Media component with real case assets, use external static media and progressive loading when the design permits. Prove appearance is unchanged; do not remove React or lower image quality based on this evidence. Estimated 2-3 h including visual verification.
- **P2 / disclosure paint scope:** in-place repeated native details toggles correlated with #document Paint 117 ms and Layerize 41 ms (clip nearly full page, not proof all pixels rasterized). Revisit repaint isolation and offscreen work after real media/design. Estimated 1-2 h. No confirmed culprit CSS rule.
- **P3 / intermittent scroll:** the three untraced Mobile v1 repetitions had zero frames >50 ms in normal slow/fast/up scroll; one instrumented trace showed a 344.5 ms fast-scroll RAF gap with no corresponding Long Task or major trace event. Cause unknown; do not rewrite scroll or optimize speculatively. Repeat controlled tests and real-device input after final interactive media; estimated 30-60 min if it recurs.
- **Measurement limitation (addressed in v2):** v1 first tap combined auto-positioning from scrollY 0 to ~3959 and actual interaction. V2 measures those separately. Aggregate RAF P99 includes cold load and is not a GPU-present FPS or isolated scroll score; CPU throttling does not emulate a physical mobile GPU, memory or thermals. Paint/composite remain N/A in ordinary metrics, trace has limited categories; do not ascribe a gap to React hydration or GPU without direct evidence.

React Bits was not installed at the time of this audit. Preserve the existing visual effects and SVG/CSS until case media and design are finalized. Reprofile after approved changes; never approve a new baseline just to hide a regression.

## Profile and wordmark finalization (2026-12-24)

Two quick runs on the same Windows/Edge machine compared the approved dirty design before and after the atlas optimization; neither is an approved baseline. The first run used the approved visuals with a TypeScript-only narrowing fix. Three atlases are encoded once at initial load (verified in production at 1440, 390 and 320 px); redundant initial ResizeObserver encoding is skipped. Packed RGBA output preserves cell colors and geometry, and the 48-frame warp remains native animation.

| Metric         | Desktop before → after | Mobile 4× before → after |
| -------------- | ---------------------- | ------------------------ |
| P95 frame time | 19.6 → 11.1 ms         | 47.3 → 47.2 ms           |
| P99 frame time | 69.4 → 30.5 ms         | 133.3 → 111.1 ms         |
| Frames >33 ms  | 10.5 → 4.5             | 37 → 45.5                |
| Script time    | 415.6 → 170.7 ms       | 844 → 724.3 ms           |

These two measured repetitions per profile are useful directional evidence, not proof of a stable regression or a general mobile speedup. Mobile slow/fast-scroll tails remain a concern; no change to the benchmark or approved baseline. Reports: `Run-2026-12-24T16-40-00-028Z-eee4cde1.json` and `Run-2026-12-24T16-42-52-743Z-89963269.json` in PerfResults.

## Hero portrait, perspective disk and startup gate (2026-12-24)

Quick run `Run-2026-12-24T17-45-28-684Z-718c5a26.json`: the approved new Hero is not identical to the earlier design. Desktop P95/P99 11.2/63.8 ms, 7 frames >33 ms; Mobile 4x 52.8/208.3 ms, 42.5 frames >33 ms. The previous dirty quick was Desktop 11.1/30.5 and Mobile 47.2/111.1. Tail latency is worse with the feature set, especially cold/mobile; not an approved baseline or a stable regression verdict. Production JS gzip 157,662 B is within the 175,000 B budget, CSS 7,256 B (no size cap). The check is before pixel-identical final SVG compression. Keep baseline unchanged and revisit cold/mobile trace after content/design work. The startup gate delays motion clocks until initial preparation rather than pretending to eliminate all frame stalls.

## Startup atlas optimization (2026-12-24)

Edge dev, 2048×902, three F5 samples before/after. Reused the three horizontal shift raster rows instead of computing them per phase, cached source shade samples for projection, and eliminated per-pixel allocation in edge detection. All five PNG/data hashes (three wordmark echoes, floppy and portrait) matched exactly. Warm startup-ready 0.91–1.02 → 0.60–0.64 s; fully faded viewport 1.75–1.87 → 1.45–1.48 s; cold 2.75 → 2.52 s (one sample each). The owner then requested the veil start at full opacity, preserving the 825ms duration. Mobile keeps the floppy layer disabled. The baseline is unchanged.

Final quick `Run-2026-12-24T17-56-16-256Z-1948d57d.json`: Desktop P95/P99 11.2/33.5ms (previous 11.2/63.8), Mobile 4x 50/149.9ms (previous 52.8/208.3), >33ms counts 7 and 43.5. Directional results only; the baseline is unchanged.

## Counter layout isolation (2026-12-25)

In the frozen de23ac1 build, Mobile 4x Chrome/Edge invalidation tracing linked repeated whole-document layout to the five Activity counters replacing text nodes on every animation frame. Keep the final-value reserve in normal flow, position the visible count over it with layout containment (not paint containment), and update the existing text node only when its integer changes. This retains the original count-up curve, frame cap, blur, accessible final value and reduced-motion behavior. In an alternating two-run local Mobile 4x Activity-entry diagnostic, the original animation had not completed at the 16 s limit (layout 12.12/12.13 s); the isolated count completed in 3.58/3.72 s (layout 0.67/0.62 s) with zero text-node replacements. All five final glyph and element rectangles matched at 1440, 390 and 320 px. This diagnostic is not an official baseline or a whole-page release comparison.

## Calendar shimmer invalidation scope (2026-12-25)

After counter layout isolation, scroll invalidation tracing showed the chart-level motion attribute invalidating 385 span elements although only seven level-4 cells shimmer. Toggle the attribute directly on those seven ink spans instead; keep the same visibility gate, animation, delays and selectors for selection/hover. Alternating Mobile 4x diagnostic of eight isolated on/off transitions reduced style recalculation from 184/277 ms to 38/42 ms; whole-page scroll timings were mixed, not a demonstrated global speedup. At 1440/390/320 px the reduced-motion chart screenshots and geometry matched exactly, with zero animations; all seven normal-motion animation delays, durations, colors and computed opacity at the same phase matched, and animations disappeared offscreen. Hover and latest-day selection were unchanged.
