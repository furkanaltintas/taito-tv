import {BufferGeometry, ExtrudeGeometry, Float32BufferAttribute, Path, Shape, Vector2} from 'three';
import {toCreasedNormals} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {Box} from './layout';

/** Adds a rounded rectangle, clockwise on the page. The scene has y pointing up, so page y is negated. */
function trace<T extends Path>(path: T, {x, y, w, h}: Box, r: number): T {
  path.moveTo(x + r, -y);
  path.lineTo(x + w - r, -y);
  path.quadraticCurveTo(x + w, -y, x + w, -y - r);
  path.lineTo(x + w, -y - h + r);
  path.quadraticCurveTo(x + w, -y - h, x + w - r, -y - h);
  path.lineTo(x + r, -y - h);
  path.quadraticCurveTo(x, -y - h, x, -y - h + r);
  path.lineTo(x, -y - r);
  path.quadraticCurveTo(x, -y, x + r, -y);
  return path;
}

export interface Slab {
  radius: number;
  depth: number;
  bevel: number;
  holes?: {box: Box; radius: number}[];
}

/** A moulded part whose front face lies at z = 0. No edge is sharp: each has a bevel that catches the light. */
export function slab(box: Box, {radius, depth, bevel, holes = []}: Slab): BufferGeometry {
  const shape = trace(new Shape(), box, radius);
  for (const hole of holes) shape.holes.push(trace(new Path(), hole.box, hole.radius));
  const geometry = new ExtrudeGeometry(shape, {depth, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 4, curveSegments: 10});
  geometry.translate(0, 0, -depth - bevel);
  return toCreasedNormals(geometry, 0.7);
}

/** Outline of the picture, bowed on every side. It matches the path that cuts the page. */
export function barrel({x, y, w, h}: Box): Shape {
  const p = (u: number, v: number): [number, number] => [x + u * w, -(y + v * h)];
  const path = new Shape();
  path.moveTo(...p(0.04, 0.024));
  path.quadraticCurveTo(...p(0.5, -0.012), ...p(0.96, 0.024));
  path.quadraticCurveTo(...p(0.984, 0.026), ...p(0.987, 0.06));
  path.quadraticCurveTo(...p(1.009, 0.5), ...p(0.987, 0.94));
  path.quadraticCurveTo(...p(0.984, 0.974), ...p(0.96, 0.976));
  path.quadraticCurveTo(...p(0.5, 1.012), ...p(0.04, 0.976));
  path.quadraticCurveTo(...p(0.016, 0.974), ...p(0.013, 0.94));
  path.quadraticCurveTo(...p(-0.009, 0.5), ...p(0.013, 0.06));
  path.quadraticCurveTo(...p(0.016, 0.026), ...p(0.04, 0.024));
  return path;
}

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

export const roundedOutline = (box: Box, radius: number): Path => trace(new Path(), box, radius);

/** Undoes perspective: where a point at depth z has to be, to appear over the given point of the page. */
export type Unproject = (x: number, y: number, z: number) => [number, number, number];

/**
 * The surround between two outlines: a rounded lip at the front, a long slope, and a soft roll at the glass.
 * Texture coordinates run with the picture, so its edge colours can be laid on the plastic beside them.
 */
export function funnel(outer: Path, inner: Path, tube: Box, depth: number, at: Unproject): BufferGeometry {
  const around = 240;
  const from = resample(outer.getPoints(24), around);
  const to = resample(inner.getPoints(48), around);
  // How far across, and how deep.
  const profile = [[0, 0], [0.02, 0.09], [0.08, 0.2], [0.2, 0.32], [0.45, 0.55], [0.7, 0.78], [0.86, 0.92], [0.94, 0.985], [1, 1], [1.02, 1.12]];
  const position: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  profile.forEach(([across, deep], ring) => {
    for (let i = 0; i < around; i++) {
      const x = from[i].x + (to[i].x - from[i].x) * across;
      const y = from[i].y + (to[i].y - from[i].y) * across;
      position.push(...at(x, y, -depth * deep));
      uv.push((x - tube.x) / tube.w, 1 + (y + tube.y) / tube.h);
      if (!ring) continue;
      const a = (ring - 1) * around + i;
      const b = (ring - 1) * around + ((i + 1) % around);
      index.push(a, a + around, b, b, a + around, b + around);
    }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(position, 3));
  geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** Points at equal shares of the way round, seen from the middle, so two outlines pair up corner to corner. */
function resample(points: Vector2[], count: number): Vector2[] {
  const min = points.reduce((m, p) => m.clone().min(p), points[0]);
  const max = points.reduce((m, p) => m.clone().max(p), points[0]);
  const middle = min.clone().add(max).multiplyScalar(0.5);
  const half = max.clone().sub(min).multiplyScalar(0.5);
  const out: Vector2[] = [];
  for (let i = 0; i < count; i++) {
    // Walk the unit square, so that the corners get their share of points.
    const t = (i / count) * 4;
    const side = Math.floor(t);
    const s = Math.tan(((t - side) * 2 - 1) * (Math.PI / 4));
    const way = [new Vector2(s, 1), new Vector2(1, -s), new Vector2(-s, -1), new Vector2(-1, s)][side].multiply(half);
    out.push(cross(points, middle, way));
  }
  return out;
}

/** Where a ray from the middle leaves the outline. */
function cross(points: Vector2[], middle: Vector2, way: Vector2): Vector2 {
  let best = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const edge = points[(i + 1) % points.length].clone().sub(a);
    const to = a.clone().sub(middle);
    const area = way.x * edge.y - way.y * edge.x;
    if (Math.abs(area) < 1e-9) continue;
    const along = (to.x * edge.y - to.y * edge.x) / area;
    const share = (to.x * way.y - to.y * way.x) / area;
    if (share >= -1e-6 && share <= 1 + 1e-6 && along > best) best = along;
  }
  return middle.clone().addScaledVector(way, best);
}
