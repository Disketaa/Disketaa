// Inverse projection of a flat plate in 3D onto the scanner's raster grid.
export function makeProjectedSampler(yaw: number, pitch: number, roll: number, focal: number) {
  const a = Math.cos(yaw),
    b = Math.sin(yaw) * Math.sin(pitch),
    c = -Math.sin(yaw),
    e = Math.cos(pitch),
    f = Math.cos(yaw) * Math.sin(pitch);
  const cos = Math.cos(roll),
    sin = Math.sin(roll);
  const result: [number, number] = [0, 0];
  return (x: number, y: number): readonly [number, number] => {
    const px = x * cos + y * sin,
      py = -x * sin + y * cos;
    const m00 = focal * a + px * c,
      m01 = focal * b + px * f,
      m10 = py * c,
      m11 = focal * e + py * f;
    const determinant = m00 * m11 - m10 * m01;
    result[0] = (focal * px * m11 - focal * py * m01) / determinant;
    result[1] = (m00 * focal * py - m10 * focal * px) / determinant;
    return result;
  };
}
