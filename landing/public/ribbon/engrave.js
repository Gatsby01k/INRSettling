// The strip as an engraver would cut it: fine lines that follow the metal and swell where
// it turns from the light. Plain SVG, so it prints, downloads and needs no canvas.
import { EYE, LENGTH, MIDDLE, SAMPLES, clamp, lerp, trace } from './fold.js';

const INKS = { steel: [132, 147, 161], saffron: [226, 122, 0], gold: [196, 146, 12], leaf: [104, 146, 48], teal: [0, 124, 112] };
const mix = (a, b, t) => a.map((value, i) => Math.round(lerp(value, b[i], clamp(t))));

// How far behind the front of the heat a point lies decides its ink: bare steel ahead of it,
// saffron at it, teal once it has passed. `front` runs from 0 to 1 along the drawn strip.
export function ink(along, front, spread = .34) {
  const t = (front - along) / spread;
  if (t <= -.04) return INKS.steel;
  if (t < .04) return mix(INKS.steel, INKS.saffron, (t + .04) / .08);
  if (t < .42) return mix(INKS.saffron, INKS.gold, (t - .12) / .3);
  if (t < .7) return mix(INKS.gold, INKS.leaf, (t - .42) / .28);
  return mix(INKS.leaf, INKS.teal, (t - .7) / .3);
}

// `reach` is how much strip is drawn either side of its middle. `wave` makes the lines of
// neighbouring settlements differ: its height, how many fit, and how far each line lags.
export function engraving({ profile, pose, reach = 2.2, front = 1.4, lines = 21, width = .5, wave = [.12, 5, .3], id = 'cut', paper = '#fff' }) {
  const points = trace(profile, pose), row = SAMPLES * 4, half = width / 2 * (pose.scale ?? 1), step = LENGTH / (SAMPLES - 1);
  const first = Math.round((MIDDLE - reach) / step), last = Math.round((MIDDLE + reach) / step);
  const read = (from, i, axis) => points[from + i * 4 + axis];
  const place = (i, across) => {
    const [x, y, z] = [0, 1, 2].map(axis => read(0, i, axis) + read(row * 2, i, axis) * across * half);
    return [x * EYE / (EYE - z), -y * EYE / (EYE - z)];
  };
  const facing = i => read(row, i, 0) * -read(0, i, 0) + read(row, i, 1) * -read(0, i, 1) + read(row, i, 2) * (EYE - read(0, i, 2));
  const along = i => (i - first) / (last - first);

  // A fold hides part of the strip behind itself: cut it where it turns edge on and lay the
  // pieces down from the farthest to the nearest.
  const runs = [];
  for (let i = first; i <= last; i++) {
    const side = Math.sign(facing(i)) || 1, run = runs.at(-1);
    if (run?.side === side) run.to = i; else { if (run) run.to = i; runs.push({ side, from: i, to: i }); }
  }
  const depth = ({ from, to }) => { let sum = 0; for (let i = from; i <= to; i++) sum += read(0, i, 2); return sum / (to - from + 1); };
  const box = [Infinity, Infinity, -Infinity, -Infinity];
  const point = (i, across) => {
    const [x, y] = place(i, across);
    box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y);
    return `${Math.round(x * 1e4) / 10} ${Math.round(y * 1e4) / 10}`;
  };
  const LIGHT = [-.36, .78, .51];
  const shade = (i, side) => {
    const lit = side * (read(row, i, 0) * LIGHT[0] + read(row, i, 1) * LIGHT[1] + read(row, i, 2) * LIGHT[2]);
    return clamp(.5 - lit * .46);
  };
  let defs = '', faces = '';
  runs.filter(run => run.to - run.from > 2).sort((a, b) => depth(a) - depth(b)).forEach(({ side, from, to }, n) => {
    // Close together round a bend, far apart along a straight.
    const stations = [];
    for (let i = from; i < to; i += Math.abs(profile.bend[i]) > .4 ? 1 : Math.min(4, to - i)) stations.push(i);
    stations.push(to);
    const [x1, y1] = place(from, 0), [x2, y2] = place(to, 0), name = `${id}-${n}`;
    defs += `<linearGradient id="${name}" gradientUnits="userSpaceOnUse" x1="${(x1 * 1e3).toFixed(1)}" y1="${(y1 * 1e3).toFixed(1)}" x2="${(x2 * 1e3).toFixed(1)}" y2="${(y2 * 1e3).toFixed(1)}">${[0, .125, .25, .375, .5, .625, .75, .875, 1].map(t => `<stop offset="${t}" stop-color="rgb(${ink(along(lerp(from, to, t)), front).join(' ')})"/>`).join('')}</linearGradient>`;
    faces += `<path fill="${paper}" d="M${stations.map(i => point(i, -1)).join('L')}L${[...stations].reverse().map(i => point(i, 1)).join('L')}Z"/>`;
    let cut = '';
    for (let k = 0; k < lines; k++) {
      const rest = lerp(-1, 1, (k + .5) / lines), gap = 2 / lines;
      const centre = i => clamp(rest + wave[0] * (1 - rest * rest) * Math.sin(along(i) * Math.PI * 2 * wave[1] + k * wave[2]), -1 + gap / 2, 1 - gap / 2);
      const weight = i => gap * (.12 + .7 * shade(i, side) ** 1.3);
      cut += `M${stations.map(i => point(i, centre(i) - weight(i) / 2)).join('L')}L${[...stations].reverse().map(i => point(i, centre(i) + weight(i) / 2)).join('L')}Z`;
    }
    faces += `<path fill="url(#${name})" d="${cut}"/>`;
  });
  const [left, top, right, bottom] = box.map(value => value * 1e3);
  return { viewBox: [left, top, right - left, bottom - top].map(value => value.toFixed(1)).join(' '), ratio: (right - left) / (bottom - top), body: `<defs>${defs}</defs>${faces}` };
}
