# Performance regression testing

Measure production, not Vite HMR. Standard commands run the project's own production build and prerender, serve it on a temporary loopback port, and drive an isolated headless Chromium-family browser with Playwright and CDP. They do not use your interactive browser, project dev server, accounts or extensions.

| Command                 | When                                                                                                                                                                   |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run check`         | Normal static checks, format, tests, production build; no browser benchmark.                                                                                           |
| `npm run perf:quick`    | After motion, scroll, React Bits, Canvas, WebGL, video or other interactive/heavy changes. Desktop + Mobile.                                                           |
| `npm run perf`          | All four profiles before release or after significant performance work. The first full run is the candidate for the initial baseline.                                  |
| `npm run perf:compare`  | Compare the latest saved run to the checked-in baseline without rebuilding or starting a browser.                                                                      |
| `npm run perf:baseline` | Explicitly promote the latest eligible full run after reviewing it; commit the baseline with its rationale. Does not rerun and never happens during normal benchmarks. |
| `npm run size`          | Independently check the built JS/CSS against the absolute Size Limit budgets.                                                                                          |

Use Node 24, project dependencies from the lock file and installed Microsoft Edge on Windows. Outside Windows install Playwright's matching Chromium with `npx playwright install chromium`. Override the channel with `PERF_BROWSER_CHANNEL` only when intentionally measuring a different environment. Use the same computer, browser version, power mode and a comparable background workload for comparisons. On battery or with concurrent builds/scans the results may not be representative.

## What runs

`Tools/Performance/Config.ts` defines profiles, durations, repetitions, history and thresholds. Desktop: 1440 × 900, 1× CPU; LowEnd: 1280 × 720, 2×; Mobile: 390 × 844, 4×; Stress: 360 × 800, 6×. Mobile profiles enable mobile layout and touch. DPR is 1. CDP CPU throttling is **not** emulation of GPU, memory bandwidth, battery, thermal throttling or native phone input latency. Traffic is loopback, not a mobile network.

Each profile gets one discarded warmup. Quick measures two iterations, full measures three. Every iteration uses a fresh browser context with a cold document cache; the browser process, OS cache and GPU may be warm. The same timing window across modes makes comparison to a full baseline meaningful. The runner closes its own page contexts, browser and preview; the normal dev server stays untouched. Target budgets: check 10 seconds, quick 10–20 seconds, full 1–2 minutes. Report overruns; do not skip safety checks or reduce measured quality to meet a target.

Scenario sequence: cold document load; slow down, fast down and back up through the actual scrolling document; hover a navigation link on desktop or tap a disclosure on mobile; open a same-origin case and return; repeat a disclosure interaction; idle and recheck resources. Fragment-only chapters are not separate case pages: these scenarios are **skipped** with the reason, not counted as successful navigation. Existing semantic links and disclosures are used; future cases can expose a single stable case hook rather than per-case tests. Scroll uses document movement driven by animation frames; this is rendering responsiveness, not end-to-end mouse latency.

## Metrics, evidence and interpretation

- **Frame time:** consecutive requestAnimationFrame timestamps, nearest-rank P50/P95/P99/max in milliseconds; FPS = observed frame intervals / total observed seconds. Counts use strictly greater than 33.3 and 50 ms. These are main-document callbacks, not hardware-presented frames. Full-iteration frame percentiles use pooled intervals, not a mean of scenario percentiles.
- **Long Tasks:** PerformanceObserver counts and sums reported main-thread long tasks. Evidence stores bounded worst frames, timestamps relative to document time origin, overlapping long tasks, and Long Animation Frame script URLs/functions when the browser exposes them. Overlap indicates correlation, not causation. Raw stacks are unavailable for many operations; page errors include available stacks.
- **JavaScript, layout and style:** differences between CDP Performance counters (ScriptDuration, LayoutDuration and RecalcStyleDuration), converted from seconds to milliseconds. Counters that reset or are unavailable are null. Paint and Composite are **N/A** for the cheap measurement; use a Chrome trace to inspect available timeline events rather than inventing CPU/GPU totals.
- **Memory/DOM:** JSHeapUsedSize (bytes) and Nodes at scenario end; stabilization also compares snapshots before/after idle without forcing GC. This short window is not a leak detector. Navigation Timing reports loadEventEnd, DOMContentLoaded end and responseStart relative to navigation start. Browser console errors and uncaught exceptions are collected, bounded per iteration. A verified 404 for the browser’s implicit same-origin favicon stays in diagnostics but does not disqualify an otherwise valid baseline. A resource-cache warmup or local page load does not predict first-load network performance.
- **Bundle:** total bytes and gzip level-9 bytes summed per emitted JS/CSS file in dist, excluding maps; not actual network transfer or total image/video weight. Size Limit provides a separate absolute budget.
- **N/A** is JSON null, not zero; skipped scenarios carry reasons. Per-profile terminal values are medians, with an absolute/percentage P95 delta. The full JSON contains per-scenario measurements, all samples, medians/deltas, evidence and the comparison verdict.

## Comparison rules

The exact machine fingerprint, CPU, browser channel/version, OS, detected GPU/driver, Playwright, Node and protocol/geometry must match. A mismatch prints a warning and blocks the comparison, not the measurement. Capture a separately reviewed baseline for a new environment. Dirty worktree measurements are marked and cannot be promoted. Compare saved reports explicitly with `npm run perf:compare -- --result PerfResults/<run>.json --baseline <baseline>.json`.

Only metrics in `Config.ts → thresholds` gate results. Examples: P95 must worsen by **more than both 12 ms and 45%**, P99 by **20 ms and 55%**; FPS must fall by **9 and 20%**; >33.3 ms count must grow by **3 and 65%**. Bundle bytes/gzip have independent relative and absolute allowances. The effective allowance is the maximum of the configured absolute change, relative change and three baseline median absolute deviations. Both the median and a majority of measured iterations (minimum two) must breach. One outlier is reported as a warning. A deterministic artifact size is not a timing sample and need not repeat. Do not paper over regressions by adjusting a threshold or approving a baseline. Inspect profile/scenario, repeat under quiet conditions, then check evidence and compare the candidate code; do not weaken the design without permission.

Exit **0**: completed without a confirmed regression (including warnings or pending first baseline). **1**: confirmed regression. **2**: infrastructure, missing/invalid input or incomparable environment. Build and preview failures do not count as a measurement.

## Storage and diagnostics

`Tools/Performance/Baseline.json` is the reviewed, versioned baseline derived from the first or a subsequently approved full measurement. Each normal run writes `PerfResults/Run-*.json`; six latest reports and two latest Chrome traces are kept locally, never checked in. The report stores commit, dirty state, protocol and environment. The compact baseline keeps individual measured metrics but not heavy event evidence. Actual attribution and browser errors remain in the local run JSON.

A confirmed runtime regression triggers one extra diagnostic iteration for the affected profile; that iteration is excluded from all measured statistics. To explicitly collect a trace, run `npm run perf:quick -- --trace`; open the saved Trace JSON in Chrome/Edge DevTools Performance. If no stack/event identifies a culprit, say so. A trace collected during a rerun is supporting evidence, not necessarily the same spike.

For a **temporary diagnostic only**, `npm run perf:quick -- --reuse-dist` serves an already prepared production dist without rebuilding it, e.g. to validate a synthetic slowdown on a disposable build. Restore any diagnostic changes afterwards. Such reports cannot become the baseline. Do not use this option for normal validation. Do not build a parallel benchmark for every new component, require full runs for copy-only changes, or change production behavior to make tests pass.
