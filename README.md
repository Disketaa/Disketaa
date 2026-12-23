# Disketaa — Modular Works

Responsive portfolio, evolved from the selected 02-grid concept. Vite renders reusable TypeScript components into static HTML at build time. The page itself ships no runtime framework or required application JavaScript. Illustrations are static SVG assets embedded in the generated HTML at build time to preserve vector layout, with no runtime JS.

```sh
npm ci
npm run dev
npm run check
npm run build
npm run preview
```

CSS updates use Vite HMR; content/component changes regenerate the static HTML through the Vite config/plugin and refresh the page. `index.html` is intentionally lowercase because it is Vite's ordinary root document; standardized tool files, `public`, and `dist` follow tool conventions. All owned source names use PascalCase.

See [Design](Docs/Design.md) and [AGENTS.md](AGENTS.md). Project media are illustrative placeholders for future case studies, not actual videos.

## Commit subjects

`npm ci` installs the repository-local `.githooks` path (`git config --local core.hooksPath .githooks`); GitHub Desktop uses the same repository hook when its Git runtime can find Node on PATH. The hook rejects blank, multiline, lowercase-starting, and Conventional Commit-prefixed subjects. Use `Add portfolio layout`. No global configuration changes.
