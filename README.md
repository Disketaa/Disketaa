# Disketaa — Modular Works

Responsive portfolio, evolved from the selected 02-grid concept. React + TypeScript components render through Vite. Production includes the complete portfolio HTML and inline vector artwork before JavaScript loads; React hydrates that same tree for interactive components. Edit case copy and ordering in `Source/Content/Portfolio.ts`.

```sh
npm ci
npm run dev
npm run check
npm run build
npm run preview
```

On Windows, `npm run dev` restarts only a previously verified Disketaa Vite process registered in the project's Vite lock directory; it leaves other Node processes untouched. The default URL is http://127.0.0.1:5178/. Pass Vite options after `npm run dev --` (for example `--port 5180`); if an unrelated process holds the port or a previous process cannot be verified, the command fails without killing it. On other platforms close a previous dev terminal first. The Vite lock remains enabled.

Vite HMR updates CSS and case data; the React plugin provides Fast Refresh for TSX components. The source document is `Index.html`; Vite serves it at `/` and production emits conventional lowercase `dist/index.html`. PascalCheck enforces exact case for owned file and folder names, with only explicit tool configuration exceptions.

See [Design](Docs/Design.md) and [AGENTS.md](AGENTS.md). Project media are illustrative placeholders for future case studies, not actual videos.

## Validation and timing

During edits, use the relevant granular command (for example `npm run lint:ts`, `npm run lint:css`, `npm run typecheck`, or `npm run test:design`). Use `npm run check:fast` for format, all lint checks, TypeScript and the regression suite. Before committing, run `npm run check`: the same checks plus Vite production build, prerender and size guard. Standalone `npm run build` still checks types.

The composite commands `check`, `check:fast`, `check:static` and `check:push` use `Tools/Check.mjs`. The cross-platform runner invokes local CLIs directly, runs independent static stages concurrently, prints each stage duration and preserves every failing exit code. Build, prerender and Size Limit always remain sequential. `check:push` additionally runs Knip and jscpd concurrently with the independent static stages.

ESLint, Prettier and Stylelint use content-aware caches in `.cache`; TypeScript uses `.cache/tsconfig.tsbuildinfo`. A fingerprint of source and configuration files invalidates formatter/linter caches when dependent files or configs change. `.cache` is excluded from Git, Prettier, ESLint and PascalCheck. GitHub Actions restores and saves the same directory through `actions/cache`.

`npm run check:push` is the mandatory push/CI pipeline: format, ESLint/Stylelint/design checks, TypeScript, Knip, jscpd, tests, production build and size guard. Use `npm run deadcode` and `npm run duplicates` separately for focused analysis. Knip entry points cover the Vite/React entry, npm scripts, prerender and tests. jscpd scans TS, TSX, JavaScript, CSS and Python, ignores dependencies/build/generated/React Bits directories, and fails on clones absent from `.jscpd-baseline.json`.

Keep meaningful regression tests for real high-risk failures and key invariants, parameterizing equivalent scenarios rather than copying cases to increase coverage. Measure command wall times; aim for tests within 5 seconds, warm `npm run check` within 10 seconds, and full `npm run check:push` within 30 seconds. Cold cache runs may take longer; if targets are exceeded, explain and profile rather than removing checks. In the current Windows/Node 24 environment, three post-optimization cold runs took 15.3–18.3 seconds and three warm runs took 7.5–8.0 seconds, compared with 25.4–27.6 seconds before optimization. Verify visual behavior separately in the browser.

## Commit subjects

`npm ci` installs the repository-local `.githooks` path (`git config --local core.hooksPath .githooks`); GitHub Desktop uses the same repository hook when its Git runtime can find Node on PATH. The hook rejects blank, multiline, lowercase-starting, and Conventional Commit-prefixed subjects. Use `Add portfolio layout`. No global configuration changes.

## Push checks

The repository-local `.githooks/pre-push` hook rejects branch pushes when the outgoing commit is not the checked-out HEAD or `npm run check:push` fails. Dirty working-tree changes are allowed; the hook installs locked dependencies in a temporary detached worktree and runs the same full gate against the exact outgoing commit, not another agent's edits. If a clean checkout changes during validation, it repeats checks against the isolated snapshot. The temporary worktree is removed without force; if removal fails, it reports the retained path. A cold isolated push may take longer than a warm check. Install dependencies through `npm ci` (which also enables the hooks) and ensure Node.js/npm are on PATH for GitHub Desktop and terminals. Any nonzero check exit code rejects the push; do not use `--no-verify`.

This guard checks the outgoing branch snapshot; tag-only pushes and ref removals are outside that scope. It is local protection, not GitHub server-side enforcement: a clone without installed hooks or a push with `--no-verify` can bypass it. The `Quality / check:push` GitHub Actions workflow runs the same pipeline after `npm ci` on every branch push and on pull requests targeting `main`.

GitHub branch protection for `main` now requires one approving pull request review and the `Quality / check:push` status check, with up-to-date branches required. Force pushes and deletions are disabled; administrator enforcement is off. The same settings are available under **Settings → Branches → Branch protection rules** if they need to be inspected or changed.

## Deployment

See [GitHub Pages deployment](Docs/Deployment.md) for the manual release workflow and the owner-approved publishing steps.

## Performance regression testing

See [Performance](Docs/Performance.md) for profiles, measurement methods, thresholds and reliable comparisons. `npm run perf:quick` checks Desktop and Mobile (target 10–20 s); `npm run perf` runs all four profiles (target 1–2 min); `npm run perf:compare` compares saved results; `npm run perf:baseline` is an explicit baseline update, not a routine step. Use the existing installed Microsoft Edge through Playwright on Windows; no browser downloads are requested by npm install. The Size Limit guard (npm run size, requires a production build) enforces the 175 kB gzip JavaScript budget. The owner removed all absolute CSS size limits on 2026-12-24; CSS sizes remain measured in performance reports, and visual design and performance regression checks remain in force. No browser benchmark runs in the regular check or push hook.

## Font preparation

`npm run fonts` analyzes characters in the React/CSS/SVG sources. Put reviewed TTF/OTF originals in `Source/Assets/Fonts/Originals` and record the license plus explicit modification/redistribution permission in `Source/Assets/Fonts/LICENSES.md`. The command creates an isolated `.venv-fonts` environment when needed and writes WOFF2 files to `Source/Assets/Fonts/Prepared`; originals are never overwritten. It preserves Latin, Cyrillic, digits, common interface ranges and all OpenType layout features. Font processing is manual, not part of `check:push`.

`npm run react:diagnose` runs static React Doctor checks with telemetry and supply-chain scanning disabled. It does not add a runtime overlay or diagnostic code to the production bundle. React Scan's visual rerender diagnostics remain optional development tooling, not a push requirement.

## Media preparation

See [Media pipeline](Docs/Media.md) for the reviewed `Originals → Prepared` workflow. `npm run media` processes explicitly configured or discovered media with local FFmpeg/FFprobe, Sharp, and SVGO; `npm run media:check` is read-only and checks cache freshness, output hashes, formats, streams, and weight limits. Content and processing parameters drive the cache in `.cache/media`. Repository media are never processed by a normal build, check, push hook, or CI run; regression tests use only temporary fixtures, and current inline portfolio illustrations are not replaced.
