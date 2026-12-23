# Disketaa portfolio

- Architecture: Vite, React + TypeScript (TSX), CSS, static SVG. Render the same component tree to HTML at build time and hydrate it on the client. React Bits is an option for future approved interactions, not a default dependency.
- Keep content in `Source/Content/Portfolio.ts`, reusable markup in `Source/Components`, design tokens in `Source/Styles/Tokens.css`, and static SVG illustrations in `Source/Assets`.
- **Переиспользуй существующие либо спроси пользователя.** Before introducing a component, style, token, or variant, check existing ones. If no approved option fits, ask the user before adding it. Do not silently proliferate near-duplicates.
- Read `Docs/Design.md` before editing the UI. Preserve the selected #02 composition and responsive reading order unless the user approves a design change.
- Use PascalCase for owned file and folder names; standard tool entry points/configs are exceptions.
- Run `npm run check` after changes; do not claim design correctness from lint/build alone. Check the real page at representative desktop and mobile widths.
- Preserve unrelated work. Do not change global Git settings. Commit only task-owned files.
