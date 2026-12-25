/** Shared ordered 4 by 4 matrix, with the original bottom-origin phase. */
export const bayer4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5] as const;
export const bayerThresholdGlsl = `
float bayerThreshold(vec2 coord, vec2 grid) {
  const int bayer[16] = int[16](${bayer4.join(', ')});
  ivec2 cell=ivec2(mod(floor(coord/grid),vec2(4.0)));
  return (float(bayer[cell.y*4+cell.x])+.5)/16.;
}
`;
