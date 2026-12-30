/** The same outline for the page's own canvas, in pixels of the tube. */
export function barrelPath(w: number, h: number): Path2D {
  const path = new Path2D();
  const q = (a: number, b: number, c: number, d: number) => path.quadraticCurveTo(a * w, b * h, c * w, d * h);
  path.moveTo(0.04 * w, 0.024 * h);
  q(0.5, -0.012, 0.96, 0.024);
  q(0.984, 0.026, 0.987, 0.06);
  q(1.009, 0.5, 0.987, 0.94);
  q(0.984, 0.974, 0.96, 0.976);
  q(0.5, 1.012, 0.04, 0.976);
  q(0.016, 0.974, 0.013, 0.94);
  q(-0.009, 0.5, 0.013, 0.06);
  q(0.016, 0.026, 0.04, 0.024);
  path.closePath();
  return path;
}
