export const stackExpanded = [0, 140, 280, 420] as const;
export const diagramSide = 112;
export const diagramWidth = 440;
export const diagramHeight = 552;
export const diagramDepth = 12;
export const plateTopFill = 'color-mix(in srgb, var(--color-divider), currentcolor 16%)';
const leftFill = 'color-mix(in srgb, var(--color-media-placeholder), currentcolor 10%)';
const rightFill = 'color-mix(in srgb, var(--color-surface-subtle), currentcolor 6%)';

// Artwork colors are relative to the registered semantic palette and layer currentColor.
export function plateSideFill(tone: number) {
  return tone === 1
    ? leftFill
    : tone === 0
      ? rightFill
      : 'color-mix(in srgb, ' + leftFill + ' ' + String(tone * 100) + '%, ' + rightFill + ')';
}
const center = diagramWidth / 2;
const axis = Math.sqrt(3) / 2;
const half = diagramSide / 2;
const placementOffset = center - diagramSide * axis;
export const diagramPlacement = 'translate(' + String(placementOffset) + ' 0)';

type Point = readonly [number, number];
const coordinates = (point: Point, depth = 0) => String(point[0]) + ' ' + String(point[1] + depth);

/** Rotate in the horizontal plane, then project XY and vertical Z into isometric view. */
export function projectPlate(yaw = 0, depth = diagramDepth) {
  const rad = ((yaw % 360) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const a = axis * (cos - sin);
  const b = (cos + sin) / 2;
  const c = -axis * (cos + sin);
  const d = (cos - sin) / 2;
  const e = center - (a + c) * half;
  const f = half - (b + d) * half;
  const left: Point = [c * diagramSide + e, d * diagramSide + f];
  const right: Point = [a * diagramSide + e, b * diagramSide + f];
  const bottom: Point = [(a + c) * diagramSide + e, (b + d) * diagramSide + f];
  const corners: readonly Point[] = [[e, f], right, bottom, left];
  const faces = corners.map((start, index) => {
    const end = corners[(index + 1) % corners.length] ?? start;
    const dx = start[0] - end[0];
    const visible = dx > 0.0001;
    const slope = (end[1] - start[1]) / Math.max(dx, 0.0001);
    const shade = (1 - Math.max(-1, Math.min(1, slope * Math.sqrt(3)))) / 2;
    return {
      path:
        'M' +
        coordinates(start) +
        ' L' +
        coordinates(end) +
        ' L' +
        coordinates(end, depth) +
        ' L' +
        coordinates(start, depth) +
        ' Z',
      opacity: visible ? 1 : 0,
      tone: shade,
    };
  });
  return { plane: 'matrix(' + [a, b, c, d, e, f].join(', ') + ')', faces };
}

const quarterTurnFraction = 0.295;

function quarterTurnYaw(progress: number) {
  return 45 * (1 - Math.cos(Math.PI * Math.max(0, Math.min(1, progress / quarterTurnFraction))));
}

export function quarterYawAt(offset: number) {
  const cycle = offset * 4;
  const turn = Math.floor(cycle);
  return turn * 90 + quarterTurnYaw(cycle - turn);
}
