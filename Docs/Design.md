# Modular Works — design system

The 02-grid concept is the baseline. Editorial chapter structure, a monumental wordmark, warm cream type on coal, gold accent, thin dividers, monochromatic graphic plates, deliberately generous vertical rhythm, and the 4 px/32 px module principle. Existing optical values in the approved concept remain exactly preserved; do not snap the baseline to a new grid or replace an intentional optical offset.

The approved semantic color values are accent `#ffd22e`, foreground `#f7e9ca`, muted `#917f5f`, and divider `#2d2b25`; background remains `#111110`; the approved subtle surface `#1b1a18` is used by timeline badges. Their literal values live in the corresponding primitive tokens in `Tokens.css`.

## Design status: frozen and owner-approved (2026-12-24)

The visual foundation is complete. Future work is content and functional implementation using the existing design. Only the owner decides whether to alter the visual design, including existing token values, typography, spacing, colors, layout, graphics, navigation, and motion. Do not make opportunistic visual adjustments. The existing Design Registry now stores a SHA-256 fingerprint of production CSS declaration and rule order, including Tokens.css; CheckDesign rejects drift even when a changed value uses only approved tokens. Debug-only CSS is excluded and preview changes remain experimental. The fingerprint is a development guardrail, not an access-control boundary: update it only for explicitly approved edits, after visual verification, in the same commit as the approved change.

Owner-approved exception (2026-12-24): the selected Profile route (variant 5, “Не в один промпт”) is now a four-step section before the work index. It uses existing palette, type and spacing roles, a four-column desktop/two-column compact grid and the existing hairline and square marker. The rejected experimental profiles and tool were removed. Each step uses the approved icon, curved line fill, color/scale marker and brief text blur. The cycle stops when the section is outside the viewport or the document is hidden; reduced motion uses the static layout. The design is frozen again; the step copy remains editable content.

Owner-approved Hero update (2026-12-24): the selected editorial spread replaces the old hero illustration, preserving the cream wordmark. The heading emphasizes the designer and developer roles in foreground against muted connective words, with the approved 1.11 leading, exact intro copy, LinkArrow, and right-aligned self-portrait. Portrait uses the existing 4 px scanner grid, fixed Bayer phase, four lossless blink poses (4.4 s), and an integer-cell atlas. The original, independently constructed FloppyDisk.svg rocks in perspective on the same raster grid using a bounded atlas; the decorative layer is disabled on mobile. Stock clipart is excluded from Git and production. Startup waits for page/fonts and prepared atlases before releasing motion; a bounded noninteractive opaque veil fades over 825 ms. The approved visual design remains frozen.

## Reuse and approval

**Переиспользуй существующие либо спроси пользователя.** Check the existing tokens and components before editing. A unique layout does not automatically need a separate component: use the existing component, approved variants, or shared primitives. For a genuinely missing value/variant, state the reason and proposed usage to the owner; after approval, add one named token or extension, document intended scope, migrate matching occurrences where appropriate, and run checks. Avoid duplicating semantics or token values just to name a second one. Token definitions are allow-listed by location, not by arbitrary inline exceptions.

`Tokens.css` is the canonical source of colors, dimensions, typography, spacing, motion and layout values; CSS outside of it uses named variables. The design linter forbids raw dimensional values, raw color literals/functions, new custom-property definitions, and raw typography weights/families/shorthands in style declarations outside it. Media queries are an explicit exception because custom properties cannot replace CSS media-query conditions; SVG artwork has its own illustration palette and geometry. HTML theme color is a browser metadata fallback. The rule is a guardrail, not a substitute for approving a new design.

## Token layers

| Layer     | Naming                                                                         | Purpose                                                                                                                                                               |
| --------- | ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Primitive | `--primitive-*`                                                                | Unique literal palette, size, family, weight, tracking, line-height and duration values. Values are intentionally reusable across roles, not named after a component. |
| Semantic  | `--color-*`, `--spacing-*`, `--layout-*`, `--font-*`, `--text-*`, `--motion-*` | The intent of a value or a shared composition of tokens. CSS consumers use semantic names, never primitives directly.                                                 |

For shared spacing, use the existing 4 px scale (`--spacing-unit`, `--spacing-2` = 8 px, etc.) and `--spacing-module` = 32 px. Chapter/section intervals and fluid editorial layouts have named layout tokens. Do not invent a separate alias for every occurrence or put ordinary CSS layout keywords into the token registry. Reuse an existing role or value when the intent is the same. Motion uses the approved fast color duration (180 ms). Reuse the global .motion-color utility for hover and active color-state transitions; CheckDesign rejects ad-hoc color transitions outside that utility. Keep reduced-motion behavior centralized. Do not introduce unused normal or slow durations. Responsive overrides belong in the same canonical token sheet when they apply to a role everywhere.

### Typography roles

Each role has five centralized parameters: `--text-{role}-family`, `-size`, `-weight`, `-line-height`, `-letter-spacing`. The `--font-{role}` shorthand composes the first four; apply the matching letter-spacing token separately. Existing optical variants reuse inherited/shared parameters instead of inventing five separate aliases per variant. Body, intro and disclosure answers share the actual 14 px Body size; their previous round/clamp expressions always evaluated to 14 px. Intro keeps distinct leading, and detail/practice remain fluid. Variants reuse the primary role tracking. The six primary roles and the independently fixed Timeline remain distinct even where their values coincide.

| Role     | Current assignment                                                        |
| -------- | ------------------------------------------------------------------------- |
| Display  | Onest 800 project, section and contact titles.                            |
| Heading  | Onest 800 hero role, index and contact-link variants.                     |
| Body     | Tinylorder 400 body, including intro/detail/practice and answer variants. |
| Caption  | Body-family navigation, metadata, figure captions and disclosures.        |
| Label    | Emphasized section labels; symbol/arrow/serial variants.                  |
| Wordmark | Onest 900 SVG wordmark text, including its negative tracking.             |

The owner approved Tinylorder and Onest with the local-font typography configuration below.

### Grid and optical exceptions

The regular spacing scale is 4 px, with a 32 px macro module. Existing 1/2 px rules, 3/5/10 px marker/focus/caption details, 17/18 px disclosure/answer offsets, 22 px fluid rail minimum, 230 px section bound and negative marker offsets are optical exceptions rather than new spacing steps. Typography keeps the original non-grid font sizes (including 17/21/22/23/26/54/58/98/150/170/201 px), fractional line heights, letter spacing, and viewport-dependent clamps. The hidden skip link retains -9999 px; text measures in ch, responsive vw values, grid track ratios, angles, aspect ratios and the 680/1000 px breakpoints preserve the approved composition. No layout geometry is rounded merely to satisfy the grid. Tinylorder Body, Caption, Label and ScrollTimeline sizes use the 7 CSS px grid (128/896 font units), with the built-in one-cell letter gap and no additional tracking. Onest Heading/Display and Wordmark use the chosen real variable weights; responsive sizes and line heights retain their established scale.

## Registry and validation

`CheckDesign` parses CSS declarations and contexts using PostCSS. The registry still allow-lists every selector/property pair and token definition, including responsive contexts. Adding an unregistered declaration or token reports "Reuse existing styles or ask the user". Only after owner approval, update the exact entries for the approved change; never regenerate the registry to silence a failure.

- The token graph validates references, detects cycles (including unreachable definitions), duplicate primitive literals (normalized scalar/color/time values), unused definitions reachable from neither CSS nor application references, and direct primitive use outside the canonical sheet.
- Semantic values compose registered tokens, not raw literal colors, dimensions or typography. All six registered typography roles must contain their full five parameters plus the font shorthand.
- `$rawValues` allow-lists existing nonzero structural numeric signatures in the exact stylesheet, selector/at-rule context and property. Zero and structural keywords remain permitted. Changes to numeric signatures require documented approval; ordinary dimensional, motion, color and typography raw values remain forbidden. CSS media predicates, artwork SVG and the HTML theme-color fallback keep their existing separate scope.
- TypeScript/JSX literal token references are inspected using the TypeScript AST; comments do not count as usage. For computed CSSOM token names or template interpolations, register an exact source file, token list, and reason in `$dynamicReferences`. Unknown references, missing files and stale computed-reference declarations fail. This is explicit tracking of runtime-generated names, not an unrestricted wildcard.
- Recheck actual rendering when changing approved token values: the registry cannot judge design taste, all possible runtime-generated names, or whether the owner approved an edit. The frozen production CSS fingerprint catches value and cascade changes; TypeScript, artwork and interaction behavior still require review against the owner-approved design.

## Verification

- Desktop/mobile layouts and all normal fragment navigation.
- Semantic migration verified against `4b55bb9` in production Edge at 1440, 390 and 320 px: both closed and open disclosure states, 6/6 full-page PNGs byte-identical, and 132 inspected DOM nodes per state with matching geometry/computed styles. This is visual parity for those tested states, not a new performance baseline.
- Process disclosure is native HTML details/summary; keyboard and reduced motion remain supported.
- Project plates are original illustrative concepts, not screenshots/videos or evidence of completed products. The featured index currently contains Apricot and Bezdna only.
- `npm run test:design` covers positive and negative guard cases. `npm run check` includes formatting, lint, names, design checks, typecheck and production build. Native browser inspection is required for visual changes.

## React components and future changes

Case data stays independent of TSX. Use text fields for content and declarative React markup; only checked-in SVG artwork may be inlined as trusted markup. Keep native links and disclosure elements. Evaluate React Bits one component at a time. The approved Pixel Scanner background is included by default; its editing controls are development-only.

For future design passes, use the existing semantic roles and optical exceptions. Do not add a new family, scale, spacing step or effect without owner approval.

## React Bits integration workflow

- Official registry: https://reactbits.dev/r/{name}.json; registry-only components.json. No Tailwind, shadcn theme, or sample UI is initialized.
- Search with MCP and inspect the TS-CSS entry. Use `npx --yes shadcn@4.24.1 view @react-bits/Component-TS-CSS` to read full source, files and dependency declarations without installing. Consult the official component page for props and usage.
- Treat imported CSS as a proposal, not an approved style: map it to existing tokens/components and request permission for every genuinely new style/token/dependency. Do not weaken the registry or linter.
- For a future approved visual effect, preserve the current static rendition and prerender safety, support reduced motion, scope pointer/animation listeners, clean up animation loops and verify desktop/mobile actual rendering. Avoid offscreen work and unnecessary runtime dependencies.

## Development design playground

Open the local Vite site with `/?debug`. The collapsible toolbar previews typography directly on the portfolio. Heading includes Display and chapter/contact titles; Body includes introductory copy and the disclosure answer. Caption and Label follow the Body family while retaining their role sizes, spacing and weights. Wordmark is an independent third editor for SVG family, weight, size and tracking; it has no line-height control because the mark is a single SVG text line. Site default and Reset restore its original design. Size and leading scale the existing responsive roles; tracking adds an em offset. Tinylorder size scaling uses nearest multiples of 7 CSS px; tracking stays at its original one-cell sidebearing, with no synthetic weight. Onest roles use their real variable weights.

The approved local families are Tinylorder (Body, Caption, Label and ScrollTimeline, 400) and Onest (Heading/Display 800, Wordmark 900). Only the active prepared local WOFF2 faces are served; originals and applicable license notices are retained in Source/Assets/Fonts. The chosen default keeps the approved responsive role scale and snaps Body sizes to the 7 CSS px glyph grid (minimum 14 CSS px), with one-cell native spacing. Caption and Label use Tinylorder 400; ScrollTimeline is independently pinned at 14 CSS px. All three role selectors offer only the approved local Onest and Tinylorder faces. The ten rejected preview families and their loader have been removed. Existing adjustments are relative to the approved default; Reset restores it. Copy CSS or JSON to review a selection; copying does not modify the design system. Both local faces are preloaded and use font-display:block to suppress fallback-font flashes. The initial wordmark and hero text are concealed before hydration until the controller starts their animations with resolved font metrics; the gate fails open after three seconds and is skipped for reduced motion. Pre-selection experimental configurations are discarded on the first visit to the updated debug menu to expose the approved production defaults. Production makes no Google Fonts requests and includes no Playground modules, even with ?debug.

The Colors tab previews the seven semantic color tokens, including Accent, with native color inputs and live site updates. Each row copies its hex value; Copy CSS and Copy JSON export only the current overrides. Reset restores the original inline values and site defaults. Color selections are stored only in the debug browser profile. The exact runtime token references are registered for the debug controller; no production color token or design value is changed by the picker.

The main portfolio applies the two-face template: Split Text for Tinylorder body text and Blur Text for Onest headings. Its timing and blur values live in the semantic `--motion-text-*` tokens in `Tokens.css`; distance reuses `--spacing-2`. The controller runs in production, waits for local fonts, splits only near the viewport, respects reduced motion, and restores the original text DOM after each run. Onest keeps staggered per-word opacity on inline spans while one shared filter animates the whole text block, preserving line wrapping and reducing filter layers. Offscreen text remains readable; scrolling does not trigger a separate layout-measurement loop. The approved wordmark Shelves reveal uses four fixed horizontal slices, travels alternately 92 SVG units with 12-degree skew, and settles over 1.1 seconds with the approved easing. The original SVG remains the static source; its solid wordmark retains the 12-unit glyph allowance and its enlarged viewBox includes three decorative echoes above it. The former header is removed. The first shelf includes that allowance; the other shelf cuts retain the approved geometry. The four transient clipped layers are removed on completion or cancellation. No experimental Wordmark Effects panel or alternate modes ship. The approved Profile heading reuses the same shelf frames and timing. Three decorative wordmark echoes use the existing scanner pixel pitch, opaque background separation, Bayer coverage of 12.5%, 25% and 50%, and a per-row palette-to-background fade. The low-resolution atlases contain up to 48 integer-cell warp phases; only the images translate via native animation, without per-frame canvas redraw. Geometry and palette are cached to avoid repeated atlas generation at the initial resize; offscreen, hidden and reduced-motion behavior is bounded. The main SVG text stays vector and selectable. The decorative echoes are noninteractive and excluded from accessibility.

The required upstream OFL license texts are excluded individually from source clone detection; this is not an exemption for font code or styles. Knip recognizes the optional Windows Python launcher py as a system binary (not an npm dependency).

## Pixel corner geometry

Use the shared opt-in PixelCorner component for approved orthogonal corner masks rather than introducing new clip-path shapes or rounded approximations. See Docs/PixelCorner.md for the fixed mask contract, border and small-size fallback. Desktop ScrollTimeline badges use the common Radius 1 mask at a 2 px block on the left corners only, matching the icon pixel pitch. The temporary Pixel Radius preview has been removed. The full multi-radius renderer remains a reusable, explicitly registered entry point for future approved consumers.

## Pixel typography rendering

Use the shared `pixel-text` class only on Tinylorder text-only elements. Tinylorder uses sizes snapped to the nearest 7 px and normal tracking: every letter and digit has a built-in one-cell gap. Only Regular 400 is permitted. Onest and the SVG wordmark remain unchanged. See Docs/PixelTypography.md for the measured glyph grid, browser evidence and limitations. Do not filter Onest, painted containers, media or the SVG wordmark.

## Pixel Scanner background

The approved Scanner is a local WebGL2 adaptation of React Bits with the license notice in `Source/Components/PixelScanner.LICENSE.md`. It uses the semantic dark surface, media-placeholder charcoal and divider colors, fixed viewport behind content, a 4 px pixel grid, no edge AA, pixelated scaling, a single offset divider-colored edge and ordered Bayer 4×4 alpha dithering capped at 50% coverage. The per-line and scroll fades reduce cell density without dimming the remaining cells. Defaults: opacity 0.12, speed 0.1, sweep speed 0.06, band density 12; 12% scroll parallax, fade from 30% to 60% of the scroll range, and no animation frames while fully hidden. Reduced motion disables movement; no WebGL2 means no background. Debug-only Pixel Scanner controls support Copy JSON and Reset, with versioned local persistence; a snapshot of previous defaults is persisted, so changed code defaults automatically rebase only the corresponding debug fields while preserving unrelated choices. No new dependencies.
