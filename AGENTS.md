# Disketaa portfolio

- Architecture: Vite, React + TypeScript (TSX), CSS, static SVG. Render the same component tree to HTML at build time and hydrate it on the client. React Bits is an option for future approved interactions, not a default dependency.
- Keep content in `Source/Content/Portfolio.ts`, reusable markup in `Source/Components`, design tokens in `Source/Styles/Tokens.css`, and static SVG illustrations in `Source/Assets`.
- **Переиспользуй существующие либо спроси пользователя.** Before introducing a component, style, token, or variant, check existing ones. If no approved option fits, ask the user before adding it. Do not silently proliferate near-duplicates.
- Read `Docs/Design.md` before editing the UI. Preserve the selected #02 composition and responsive reading order unless the user approves a design change.
- Use PascalCase for owned file and folder names; the exact exceptions are in `Tools/PascalCheck.mjs`. The source HTML entry is `Index.html`; production emits conventional `dist/index.html`. Run `npm run lint:names` for the case-sensitive check.
- During iteration, run the focused checks for the files changed; use `npm run check:fast` for the whole validation suite without a build. Run `npm run check` once before committing. Do not claim design correctness from lint/build alone; check the real page at representative desktop and mobile widths.
- Add regression tests for demonstrated high-risk failures and key invariants, not for coverage counts. Parameterize equivalent cases rather than cloning tests. Track actual wall time: target tests within 5 seconds, ordinary `npm run check` within 10 seconds, and full `npm run check:push` within 30 seconds. When a budget is exceeded, explain and profile the bottleneck; do not remove necessary checks to meet a target.
- Before branch push, the local pre-push hook requires the outgoing commit to be checked out and passing `npm run check:push`. Dirty working-tree changes are allowed: the hook checks an isolated detached worktree of the outgoing commit, leaving other agents' work untouched. A clean checkout is rechecked in isolation if it changes while checks run. Do not bypass the hook.
- Use `npm run check` for ordinary checks, `npm run deadcode` for Knip, `npm run duplicates` for jscpd, `npm run fonts` for reviewed font preparation, and `npm run react:diagnose` for static React Doctor diagnostics. FontTools and React Scan GUI are not push checks.
- Composite checks use `Tools/Check.mjs`: independent static stages run concurrently, build → prerender → Size Limit stays sequential, and any failed stage returns nonzero. Do not disable type-aware ESLint, strictTypeChecked, stylisticTypeChecked, reactPerf or other existing checks for speed.
- ESLint, Prettier and Stylelint caches live in ignored `.cache`; TypeScript uses `.cache/tsconfig.tsbuildinfo`. The runner invalidates formatter/linter caches when source or configuration fingerprints change. GitHub Actions caches `.cache`; do not commit cache files.
- Preserve unrelated work. Do not change global Git settings. Commit only task-owned files.

## Approved design freeze (2026-12-24)

- The owner considers the design complete. Do not autonomously change appearance, typography, spacing, palette, composition, icons, scrollbar, animation, background, or responsive visual behavior, even by replacing an existing token. Propose the exact change and obtain explicit owner approval first. Content/case work may reuse the approved components and styles; nonvisual engineering fixes must preserve appearance.
- The production CSS and token values are protected by the frozen fingerprint in the existing Design Registry. Never refresh or remove that fingerprint to make an unapproved change pass. An owner-approved visual change must be narrowly scoped, verified in a real browser, and update the registry fingerprint in the same commit. Dev-only experiments do not authorize production changes. The owner explicitly approved the Profile route (variant 5) on 2026-12-24; the design is frozen again with that localized addition.

## React Bits registry workflow

- Use the official shadcn MCP for read-only registry discovery. Prefer the TS-CSS variant (TypeScript with plain CSS), not Tailwind. For complete source use the read-only CLI view command if MCP returns only metadata.
- Before installing or copying a component, review its source, dependencies, SSR/hydration, cleanup, reduced-motion and performance. Present the proposed integration and obtain the owner's approval before adding source, dependencies, styles or tokens. Do not execute generated add commands, shadcn init, or install a demo without approval.
- Reuse the approved design registry and tokens, keep new permitted names PascalCase, and run the existing checks. See Docs/Design.md. The components.json registry entry is for discovery; this is not a shadcn UI/Tailwind project.

## Performance regression testing

- Read `Docs/Performance.md`. Reuse the centralized Playwright/CDP scenarios, profiles and thresholds rather than building new benchmark tools.
- Run `npm run perf:quick` after animation, scrolling, Canvas, WebGL, video, React Bits or other potentially expensive UI changes; run `npm run perf` before releases and after substantial performance changes. Ordinary text/static styling does not require the full benchmark.
- Investigate confirmed regressions; never conceal them by changing thresholds or overwriting baseline. Update the versioned baseline explicitly only once the owner approves. Preserve visual quality and avoid per-component performance tests without evidence.
- `npm run check` remains browser-free, including production build/size guard. Target <=10 seconds check, 10–20 seconds quick, 1–2 minutes full; report measured overruns, never reduce required checks or falsify measurements to meet a target. Generated results stay in ignored `PerfResults/`.
