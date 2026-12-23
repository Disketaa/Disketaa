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
