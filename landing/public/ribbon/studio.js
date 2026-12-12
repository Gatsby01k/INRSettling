// The room the metal reflects: a light tent with a ceiling of soft boxes, a key light, two
// thin edge lights and dark cards between them. It is worked out once, as a small picture of
// every direction at several degrees of blur, so the metal looks a reflection up instead of
// working it out at every point. Red, green and blue hold the lamps. Alpha holds the walls,
// which a scene tints for day or night. Pure arithmetic, so it can be tested without a browser.
export const ROOM = 256;
// How soft the edge of a lamp is in each smaller copy. Each is twice the one before, as its
// pixels are, so a reflection can be read between two copies.
export const SOFT = [0, .037, .074, .148, .296, .592, 1.18];

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = v => { const length = Math.hypot(v[0], v[1], v[2]); return [v[0] / length, v[1] / length, v[2] / length]; };
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// A lit rectangle: `to` points at its middle from the strip, `along` runs along its width.
// `size` is half its width and height at arm's length, `edge` how soft its border is.
function lamp({ to, along, ...rest }) {
  const l = unit(to), lean = dot(along, l), u = unit(along.map((value, i) => value - l[i] * lean));
  return { l, u, v: cross(l, u), ...rest };
}
const LAMPS = [
  // The ceiling: a dim bank of soft boxes with two broad bright ones, seams and two bare tubes.
  { to: [0, 1, 0], along: [1, 0, 0], size: [1.75, 1.05], edge: .14, light: [.3, .31, .325], bands: [[-.4, .34, 4.6], [.98, .22, 3.4]], seams: [-1.12, .2], tubes: [[.5, .02, 70], [-.86, .014, 36]], flagged: true },
  // The key stands lower, where only a bend can catch it. The shadows fall from near it.
  { to: [-.5, .58, .64], along: [.85, .2, .45], size: [.24, .19], edge: .05, light: [4.6, 4.45, 4.1] },
  // Two tall edge lights, cool on the right and warm on the left.
  { to: [.95, .06, .3], along: [.3, 0, -.95], size: [.085, 1.2], edge: .035, light: [7, 7.4, 7.9] },
  { to: [-.96, .02, .28], along: [.28, 0, .96], size: [.06, 1.2], edge: .035, light: [4.9, 4.8, 4.5] },
  // A wide, dim panel behind the viewer, a low kicker under it and a line of light from behind.
  { to: [0, .12, 1], along: [1, 0, 0], size: [1.3, .75], edge: .35, light: [.5, .5, .52], flagged: true },
  { to: [0, -.75, .66], along: [1, 0, 0], size: [1.2, .1], edge: .06, light: [1.5, 1.5, 1.56] },
  { to: [.1, .85, -.52], along: [1, 0, 0], size: [1.6, .07], edge: .05, light: [2.5, 2.6, 2.8] },
].map(lamp);

function shine(d, { l, u, v, size: [w, h], edge, bands, seams, tubes }, soft) {
  const z = dot(d, l);
  if (z <= .05) return 0;
  const x = dot(d, u) / z, y = dot(d, v) / z, e = edge + soft;
  if (Math.abs(x) > w + e || Math.abs(y) > h + e) return 0;
  const within = smooth(w + e, w - e, Math.abs(x)) * smooth(h + e, h - e, Math.abs(y));
  if (!bands) return within;
  let level = 1;
  for (const [at, wide, gain] of bands) level += gain * Math.exp(-(((x - at) / (wide + soft)) ** 2)) * wide / (wide + soft * .5);
  // A little darker where two boxes meet, and a bright line where a tube hangs.
  for (const at of seams) level *= 1 - .4 * .03 / (.03 + soft) * smooth(.03 + soft, 0, Math.abs(x - at));
  for (const [at, wide, gain] of tubes) level += gain * wide / (wide + soft) * smooth(wide + soft, 0, Math.abs(x - at)) * smooth(h, h * .6, Math.abs(y));
  return level * within;
}

// The walls: light above, darker below, a dark line where wall meets floor. Behind the strip
// is the page itself, the brightest wall by day.
function walls(d, soft) {
  let level = .08 + .34 * smooth(-.55 - soft, .9 + soft, d[1]);
  level *= 1 - .6 * smooth(.26 + soft, 0, Math.abs(d[1] + .12));
  return level + (.8 - level) * smooth(-.12, -.62, d[2]);
}
// A black card to the right of the viewer puts a dark stroke into every bend.
const flag = (d, soft) => 1 - .6 * smooth(.3 + soft, 0, Math.abs(d[0] - .42)) * smooth(-.1, .45, d[1]) * smooth(-.2, .1, d[2]);

export function studio(d, soft = 0, out = [0, 0, 0, 0]) {
  const card = flag(d, soft);
  let open = 1;
  out[0] = out[1] = out[2] = 0;
  for (const item of LAMPS) {
    const level = shine(d, item, soft) * (item.flagged ? card : 1);
    if (!level) continue;
    out[0] += item.light[0] * level; out[1] += item.light[1] * level; out[2] += item.light[2] * level;
    // A lamp hides the wall behind it.
    open *= 1 - Math.min(1, level);
  }
  out[3] = walls(d, soft) * card * open;
  return out;
}

// The picture is flat about the direction that points at the viewer, where reflections are
// read most. `mapped` is the point of the picture a direction is read from, from -1 to 1; the
// far wall, straight behind the strip, shares the picture's rim.
export function mapped([x, y, z]) {
  if (z < -.6) { const length = Math.hypot(x, y) || 1; return [x / length, y / length]; }
  return [x / (1 + z) / 2, y / (1 + z) / 2];
}
const toward = (u, v) => { const x = u * 2, y = v * 2, k = x * x + y * y; return [2 * x / (1 + k), 2 * y / (1 + k), (1 - k) / (1 + k)]; };

let baked = null;
export function bake() {
  if (baked) return baked;
  const sample = [0, 0, 0, 0];
  baked = SOFT.map((soft, level) => {
    const size = ROOM >> level, data = new Float32Array(size * size * 4);
    for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
      studio(toward((i + .5) / size * 2 - 1, (j + .5) / size * 2 - 1), soft, sample);
      data.set(sample, (j * size + i) * 4);
    }
    return { size, data };
  });
  return baked;
}
