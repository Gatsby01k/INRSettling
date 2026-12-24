// The camera in terms of the strip: which way a place on it lies and faces, and the way from
// one view of that place to another. Directions are unit vectors in the window's own axes:
// right, up, towards the viewer. A set of axes is nine numbers, one row for each of the
// window's axes, whose columns point along the strip, out of its face and across it.
import { EYE, LENGTH, SAMPLES, clamp, lerp } from './fold.js';

const STEP = LENGTH / (SAMPLES - 1);
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = v => { const l = Math.hypot(...v) || 1; return v.map(n => n / l); };
export const less = v => v.map(n => -n);
export const sum = (a, x, b, y) => a.map((v, i) => v * x + b[i] * y);
export const column = (m, i) => [m[i], m[i + 3], m[i + 6]];
export const axes = (along, normal, across) => [0, 1, 2].flatMap(i => [along[i], normal[i], across[i]]);

// The same picture told from another place on the strip: a pose held at `s` that shows just
// what `frames`, already traced, show.
export function heldAt(frames, scale, s) {
  const at = clamp(s / STEP, 0, SAMPLES - 1.001), i = Math.floor(at), f = at - i, row = SAMPLES * 4;
  const read = from => [0, 1, 2].map(k => frames[from + i * 4 + k] * (1 - f) + frames[from + (i + 1) * 4 + k] * f);
  const [x, y, z] = read(0), normal = unit(read(row)), wide = read(row * 2), across = unit(sum(wide, 1, normal, -dot(wide, normal)));
  return { anchor: s / LENGTH, axes: axes(cross(normal, across), normal, across), x, y, z, scale };
}

// Between two poses held at the same place: the camera turns the shortest way about one axis
// and pulls back, or comes closer, at an even pace.
export function between(a, b, t, turn = t) {
  const m = a.axes, n = b.axes, R = [0, 1, 2].flatMap(i => [0, 1, 2].map(j => n[i * 3] * m[j * 3] + n[i * 3 + 1] * m[j * 3 + 1] + n[i * 3 + 2] * m[j * 3 + 2]));
  const angle = Math.acos(clamp((R[0] + R[4] + R[8] - 1) / 2, -1, 1)) * turn;
  let axis = [R[7] - R[5], R[2] - R[6], R[3] - R[1]];
  // Half a turn has no axis to read off: any of its own will do.
  if (Math.hypot(...axis) < 1e-6) axis = [R[0] + 1, R[3], R[6]].some(v => Math.abs(v) > 1e-3) && R[0] + R[4] + R[8] < 0 ? [R[0] + 1, R[3], R[6]] : [0, 1, 0];
  axis = unit(axis);
  const c = Math.cos(angle), s = Math.sin(angle), turned = [0, 1, 2].map(j => { const v = column(m, j), side = cross(axis, v), k = dot(axis, v) * (1 - c); return v.map((value, i) => value * c + side[i] * s + axis[i] * k); });
  const out = { anchor: a.anchor, axes: axes(...turned), scale: a.scale ** (1 - t) * b.scale ** t };
  for (const [key, rest] of [['x', 0], ['y', 0], ['z', 0], ['zoom', 1], ['shiftX', 0], ['shiftY', 0]]) if (key in a || key in b) out[key] = lerp(a[key] ?? rest, b[key] ?? rest, t);
  return out;
}

// Where a place on the strip is seen: `s` along it and `across` from -1 to 1 over its width, on
// the face the camera looks at, which is half the metal's thickness above its middle.
export function seenAt(frames, s, across = 0, scale = 1) {
  const row = SAMPLES * 4, at = clamp(s / STEP, 0, SAMPLES - 1.001), i = Math.floor(at), f = at - i, read = (base, k) => frames[base + i * 4 + k] * (1 - f) + frames[base + (i + 1) * 4 + k] * f;
  const [x, y, z] = [0, 1, 2].map(k => read(0, k) + (read(row * 2, k) * across * .25 - read(row, k) * .016) * scale), near = EYE / (EYE - z);
  return [x * near, y * near];
}
