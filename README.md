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

During edits, use the relevant granular command (for example `npm run lint:ts`, `npm run lint:css`, `npm run typecheck`, or `npm run test:design`). Use `npm run check:fast` for format, all lint checks, TypeScript and the regression suite. Before committing, run `npm run check`: the same checks plus Vite production build and prerender, with TypeScript checked once. Standalone `npm run build` still checks types.

Keep meaningful regression tests for real high-risk failures and key invariants, parameterizing equivalent scenarios rather than copying cases to increase coverage. Measure command wall times; aim for tests within 5 seconds and full check within 10 seconds. If these targets are exceeded, explain and profile first rather than removing necessary tests or validation. Verify visual behavior separately in the browser.

## Commit subjects

`npm ci` installs the repository-local `.githooks` path (`git config --local core.hooksPath .githooks`); GitHub Desktop uses the same repository hook when its Git runtime can find Node on PATH. The hook rejects blank, multiline, lowercase-starting, and Conventional Commit-prefixed subjects. Use `Add portfolio layout`. No global configuration changes.

## Push checks

The repository-local `.githooks/pre-push` hook rejects branch pushes when the outgoing commit is not the checked-out HEAD, the checkout is dirty, or format/lint checks fail. It reports the failing stage and a recovery command without modifying files. Install dependencies through `npm ci` (which also enables the hooks) and ensure Node.js/npm are on PATH for GitHub Desktop and terminals. Run the full check before committing; the push hook does not repeat the build or test suite.

This guard checks branch snapshots from the current checkout; tag-only pushes and ref removals are outside that scope. It is local protection, not GitHub server-side enforcement: a clone without installed hooks or a push with `--no-verify` can bypass it.

## Performance regression testing

See [Performance](Docs/Performance.md) for profiles, measurement methods, thresholds and reliable comparisons. `npm run perf:quick` checks Desktop and Mobile (target 10–20 s); `npm run perf` runs all four profiles (target 1–2 min); `npm run perf:compare` compares saved results; `npm run perf:baseline` is an explicit baseline update, not a routine step. Use the existing installed Microsoft Edge through Playwright on Windows; no browser downloads are requested by npm install. The Size Limit guard (`npm run size`, requires a production build) checks gzip totals against 175 kB JS and 5 kB CSS caps. These are absolute starting limits, not permission to increase the budget without investigation. No browser benchmark runs in the regular check or push hook.
