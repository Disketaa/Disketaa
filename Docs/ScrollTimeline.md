# Scroll timeline

The fixed right-hand navigation is a desktop-only view of the existing portfolio, not a second content catalog. At widths below the existing 1000 px breakpoint the timeline component is not mounted. Only the media-query change subscription remains; its controller and stylesheet are loaded lazily when the desktop view is enabled.

## Sections and icons

Direct rendered sections and the footer of `main.frame` supply order and anchor IDs. The hero uses the existing main #top anchor. Labels come from section metadata (`data-timeline-label`), then its accessible label or heading. Existing chapter titles come from the case model; adding a published chapter with its ID automatically adds the corresponding segment. Local SVG artwork in `Source/Assets/Icons` matches the section slug by case-insensitive normalized filename (the hero #top uses Intro). Optional `data-timeline-icon` with an approved imported URL overrides the lookup. Missing artwork falls back to the label. Monochrome masks render at 14 px in the 16 px slot and use the segment color at 50% opacity when inactive and full color on hover or active; the full label remains visible, and the anchor retains its accessible name and tooltip.

A tab represents its section start for active-state tracking. Its visual height is intrinsic to the full label and icon, independent of the section length. The first includes the header and the last extends through the document end. Native hash navigation honors the existing scroll-padding and reduced-motion styles. Clicking a tab immediately sets aria-current and holds the destination active during a smooth scroll. A click or new active tab pulses its visual badge 4 px right and back over the shared fast duration. Repeated clicks restart from the current transform; a new tab cancels obsolete pulses, the native anchor hit area stays fixed, and reduced motion disables the pulse. Only the current destination can settle; pointerdown inside the navigation and stale scrollend events cannot unlock the latest click. Manual scroll input or movement after arrival returns to position tracking. Scroll position is clamped to the available range; the last section becomes active at the page bottom.

The controller measures section positions only after a layout/structure invalidation. ResizeObserver observes the main container and actual sections; media load, font load, resize and structural mutations schedule the same RAF. A passive scroll listener schedules at most one frame, finds the active interval using cached boundaries, and updates only the active anchor directly without a React render. Desktop unmount removes observers/listeners and cancels pending RAF. No separate scrollbar or pointer interception is used.

The current design removes the progress strip. The inactive badge matches the native scrollbar track; the active badge matches its thumb. The icon follows the segment color; opacity transitions use the shared fast duration. Text and background use the shared color transition. Active and inactive badges share the same horizontal position, flush against the native scrollbar without overlap. Each badge clips only the left corners of its background/content layer using the shared Radius 1 mask at a 2 px pitch; right corners stay square. All badges retain full intrinsic height regardless of active state. The first badge sits at the top; the remaining badges form a bottom-aligned group. Both viewport insets and the minimum gap between badges are 8 px. On short viewports the flexible space collapses and the stack can scroll without a second visible scrollbar.

## Initial verification before content removal and visual refinements (2026-12-24)

Before and after runs used the same v2 quick protocol and browser/environment on base commit 2ff37af; no compatible approved baseline exists. BaselineV1 was not used or changed. The clean pre-change diagnostic is PerfResults/Run-2026-12-24T00-17-10-328Z-4fc9c1e9.json; the post-change diagnostic is PerfResults/Run-2026-12-24T00-22-12-545Z-39e063d0.json. Do not promote either quick run to an approved baseline.

| Profile | P95 before → after | P99 before → after | Frames >33 ms before → after |
| ------- | ------------------ | ------------------ | ---------------------------- |
| Desktop | 5.7 → 5.7 ms       | 5.7 → 8.5 ms       | 3 → 2.5                      |
| Mobile  | 5.7 → 5.7 ms       | 58.4 → 61.1 ms     | 15.5 → 13.5                  |

Explicit diagnostic comparison reported a single Desktop cold-navigation frame P95 warning in one of two repeats; no confirmed regression. CSS gzip 4919 → 5397 bytes (the new desktop-only chunk accounts for the increase), and JS gzip 144040 → 147030 bytes. The original aggregate 5 kB CSS cap was exceeded by 397 bytes; do not silently raise it.

Live Edge tests confirmed native anchors (all eight), keyboard Enter, scroll boundary/fast direction changes, final progress, zero section geometry reads during steady scrolling, dynamic section addition/removal and resizing, no overlap/horizontal overflow at 1440 and 1000 px, and removal of the scroll listener/ResizeObserver/MutationObserver when crossing to 390 px. Fresh mobile production loaded no timeline controller or CSS chunk; both desktop and mobile production hydrated without page errors. The screenshot is .reports/ScrollTimeline.png.

The owner approved a 6 kB aggregate CSS budget, retaining 5 kB for main CSS and allowing 1 kB for the lazy desktop timeline. The performance baseline remains unchanged. The earlier comparison predates removal of Wallpaper Engine and Pixel Studies and the icon/typography design iteration; the final integrated performance run below is a separate diagnostic snapshot.

## Final integrated design

The final six-section timeline omits Wallpaper Engine and Pixel Studies, auto-resolves the seven owner-provided SVG filenames, uses 14 px pixel-art masks and 14 px Tinylorder, pinned independently of Heading and Body, and shows a compact label when the full label cannot fit. A short icon-bearing segment shows the icon alone, retaining the complete label in title/aria-label. Active state uses only the shared color transition; progress-strip UI was intentionally removed by the owner after visual review.

Final integrated quick run: PerfResults/Run-2026-12-24T00-42-40-339Z-f62effb0.json, 43.9 s, exit 0. Desktop P95/P99 5.6/11.1 ms, frames >33 ms 2.5; Mobile 5.7/58.3 ms, frames >33 ms 13.5. JS/CSS gzip 139280/5426 B. This is diagnostic only; the changed page content prevents attributing the difference to ScrollTimeline alone. Full check:push passed in 17.894 s before the final compact-label fallback. Final push gate will recheck the complete committed snapshot.
