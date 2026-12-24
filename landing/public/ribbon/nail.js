// The CSS transform that lays a box of `w` by `h` pixels on four points of the screen, given as
// its left and right top corners and its left and right bottom ones.
export function nail(w, h, [[x0, y0], [x1, y1], [x2, y2], [x3, y3]]) {
  const dx1 = x1 - x3, dx2 = x2 - x3, sx = x0 - x1 + x3 - x2, dy1 = y1 - y3, dy2 = y2 - y3, sy = y0 - y1 + y3 - y2;
  const d = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / d, k = (dx1 * sy - sx * dy1) / d;
  const m = [(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x2 - x0 + k * x2) / h, (y2 - y0 + k * y2) / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1];
  return `matrix3d(${m.map(value => value.toFixed(9)).join()})`;
}
