# Disketaa — Modular Works

Responsive portfolio, evolved from the selected 02-grid concept. React + TypeScript components render through Vite. Production includes the complete portfolio HTML and inline vector artwork before JavaScript loads; React hydrates that same tree for interactive components. Edit case copy and ordering in `Source/Content/Portfolio.ts`.

```sh
npm ci
npm run dev
npm run check
npm run build
npm run preview
```

Vite HMR updates CSS and case data; the React plugin provides Fast Refresh for TSX components. `index.html` is intentionally lowercase because it is Vite's ordinary root document; standardized tool files, `public`, and `dist` follow tool conventions. All owned source names use PascalCase.

See [Design](Docs/Design.md) and [AGENTS.md](AGENTS.md). Project media are illustrative placeholders for future case studies, not actual videos.

## Commit subjects

`npm ci` installs the repository-local `.githooks` path (`git config --local core.hooksPath .githooks`); GitHub Desktop uses the same repository hook when its Git runtime can find Node on PATH. The hook rejects blank, multiline, lowercase-starting, and Conventional Commit-prefixed subjects. Use `Add portfolio layout`. No global configuration changes.
