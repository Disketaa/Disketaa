# Modular Works — design system

The 02-grid concept is the baseline. Editorial chapter structure, a monumental wordmark, off-white type on black, signal red, thin dividers, monochromatic graphic plates, deliberately generous vertical rhythm, and the 4 px/32 px module principle. Existing optical values in the approved concept remain exactly preserved; do not snap the baseline to a new grid or replace an intentional optical offset.

## Reuse and approval

**Переиспользуй существующие либо спроси пользователя.** Check the existing tokens and components before editing. A unique layout does not automatically need a separate component: use the existing component, approved variants, or shared primitives. For a genuinely missing value/variant, state the reason and proposed usage to the owner; after approval, add one named token or extension, document intended scope, migrate matching occurrences where appropriate, and run checks. Avoid duplicating semantics or token values just to name a second one. Token definitions are allow-listed by location, not by arbitrary inline exceptions.

`Tokens.css` is the canonical source of colors, dimensions, typography, spacing, motion and layout values; CSS outside of it uses named variables. The design linter forbids raw dimensional values, raw color literals/functions, new custom-property definitions, and raw typography weights/families/shorthands in style declarations outside it. Media queries are an explicit exception because custom properties cannot replace CSS media-query conditions; SVG artwork has its own illustration palette and geometry. HTML theme color is a browser metadata fallback. The rule is a guardrail, not a substitute for approving a new design.

## Verification

- Desktop/mobile layouts and all normal fragment navigation.
- Process disclosure is native HTML details/summary; keyboard and reduced motion remain supported.
- Project plates are original illustrative concepts, not screenshots/videos or evidence of completed products. Wallpaper Engine integration is explicitly planned.
- `npm run test:design` covers positive and negative guard cases. `npm run check` includes formatting, lint, names, design checks, typecheck and production build. Native browser inspection is required for visual changes.

The checked-in DesignRegistry.json records each approved CSS selector/property pair and token name (including responsive contexts). An added style or token fails with “Reuse existing styles or ask the user”; removing or changing an existing property to an approved token remains possible. Only after owner approval, update the exact registry entry for the approved addition; never regenerate it merely to silence a lint failure.

## React components and future changes

Case data stays independent of TSX. Use text fields for content and declarative React markup; only checked-in SVG artwork may be inlined as trusted markup. Keep native links and disclosure elements. Evaluate React Bits one component at a time; no effects are included by default.

For a later, separately approved design pass, prefer semantic spacing and motion aliases, and align structural geometry to the 4 px grid. Keep optical typography exceptions explicit. The registry tracks approved declarations, not the semantic correctness of changed token values; review changes against the visual baseline.

## React Bits integration workflow

- Official registry: https://reactbits.dev/r/{name}.json; registry-only components.json. No Tailwind, shadcn theme, or sample UI is initialized.
- Search with MCP and inspect the TS-CSS entry. Use `npx --yes shadcn@4.24.1 view @react-bits/Component-TS-CSS` to read full source, files and dependency declarations without installing. Consult the official component page for props and usage.
- Treat imported CSS as a proposal, not an approved style: map it to existing tokens/components and request permission for every genuinely new style/token/dependency. Do not weaken the registry or linter.
- For a future approved visual effect, preserve the current static rendition and prerender safety, support reduced motion, scope pointer/animation listeners, clean up animation loops and verify desktop/mobile actual rendering. Avoid offscreen work and unnecessary runtime dependencies.
