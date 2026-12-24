# Pixel Corner Radius

This opt-in renderer provides exact orthogonal stair-step corners. The temporary development preview was removed after the owner selected the desired timeline design. The desktop ScrollTimeline badges explicitly opt into Radius 1; other production surfaces remain unchanged.

## Geometry

Each radius is an explicit corner mask measured in square blocks, not a sampled circle. Read rows from the top of the upper-left corner; each number is the count of removed blocks on that row. The three other corners mirror the same shape:

| Radius | Removed blocks by row | Corner extent |
| ------ | --------------------- | ------------- |
| 0      | none                  | 0             |
| 1      | 1                     | 1 block       |
| 2      | 2, 1                  | 2 blocks      |
| 3      | 4, 2, 1, 1            | 4 blocks      |

The same pre-defined orthogonal polygon clips both the outer paint layer and the inner surface. Insetting the inner layer by the chosen border width produces the same width along the horizontal and vertical steps. The outer wrapper itself is not clipped, so native buttons retain a rectangular hit area and focus-visible outline. The CSS masks never generate arcs, diagonals or procedural geometry. Exact hard edges apply at integer CSS pixels with DPR 1; fractional placements/device scaling can introduce browser rasterization differences.

## Reuse

Import `PixelCorner` from `Source/Components/PixelCorner.tsx`:

```tsx
<PixelCorner radius={3} block={4} border={1}>
  <span>Content</span>
</PixelCorner>
```

Supported block sizes are 1, 2, 4 and 8 CSS px; default playground and renderer block is 4. The renderer defaults to no border. Border widths are 0, 1, 2 and 4 CSS px. For an interactive element use `as="button"`, `onClick` and an accessible name when necessary. Use an approved component class for layout or surface presentation. The renderer sets the shared `--pixel-corner-block` and `--pixel-corner-border` tokens from existing approved dimensions. The requested radius remains in `data-radius`; `data-effective-radius` selects the mask after measuring the usable inset surface.

If the inner width or height cannot fit two mirrored corner extents, the renderer lowers only the effective radius until the shape fits, ultimately using square corners. The requested radius is restored automatically when the surface grows. SSR starts square; ResizeObserver updates the effective attribute only on actual layout changes, without any scroll or per-frame work.

The preview was verified against all 64 radius/block/border combinations in Edge at integer CSS pixels and DPR 1 (1,048,576 pixels, zero mismatches). Desktop ScrollTimeline imports only the shared Radius 1 mask from PixelCornerRadius1.css and opts into `.pixel-corner-mask-1` with a 2 px block. This exactly matches the pitch of the 7×7 artwork rendered at 14×14 CSS px. Its right cut is zero through `--pixel-corner-block-right`, so only the left corners are cut. The generic renderer explicitly sets both block variables equally, preserving the symmetric shape. No extra component or observer is created per badge.

The full renderer remains a supported opt-in entry point, explicitly listed in Knip and covered by the focused geometry/SSR tests. No Pixel Radius tool or preview CSS is shipped.
