export type PixelRadius = 0 | 1 | 2 | 3;
export type PixelBlock = 1 | 2 | 4 | 8;
export type PixelBorder = 0 | 1 | 2 | 4;

const extent: Record<PixelRadius, number> = { 0: 0, 1: 1, 2: 2, 3: 4 };

/** Dimensions belong to the inset surface (including its padding, excluding the outline). */
export function effectivePixelRadius(
  radius: PixelRadius,
  block: PixelBlock,
  width: number,
  height: number,
): PixelRadius {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) return 0;
  const shortestSide = Math.min(width, height);
  if (radius === 3 && shortestSide >= 2 * extent[3] * block) return 3;
  if (radius >= 2 && shortestSide >= 2 * extent[2] * block) return 2;
  if (radius >= 1 && shortestSide >= 2 * extent[1] * block) return 1;
  return 0;
}

const blockTokens: Record<PixelBlock, string> = {
  1: 'var(--layout-border-hairline)',
  2: 'var(--layout-border-emphasis)',
  4: 'var(--spacing-unit)',
  8: 'var(--spacing-2)',
};

export function pixelBlockToken(block: PixelBlock): string {
  return blockTokens[block];
}

export function pixelBorderToken(border: PixelBorder): string {
  return border === 0 ? 'var(--pixel-corner-border-none)' : pixelBlockToken(border);
}
