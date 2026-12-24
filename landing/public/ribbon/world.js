// The planet a visitor picks a corridor on. For each currency the camera stands where the road
// to India can be seen, the strip lies along that road, and payments run over it: dollars by
// day, rupees once they are past the evening. Choosing another currency swings the strip round
// India, its hinge, and turns the planet after it. Pure arithmetic, no browser needed.
import { EYE, LENGTH, clamp, ease, lerp } from './fold.js';
import { between, cross, dot, less, sum, unit } from './camera.js';
import { COINS } from '../marks.js';
import { DOWN, RING, ROADS, above, along, angleOf, facing, ground, over, place, posed, road, unfold } from './orbit.js';

// Where the planet stands and which place on it faces the viewer (`lon`, `lat`), so that both
// ends of the road and the evening between them are in the picture. `border` is how far from
// India the evening falls. The numbers are for the room beside the text on a screen of 1440 by
// 900, or for a square one between the heading and the controls on a phone, from whose middle
// they count; `viewOf` fits them to any other. Beside the text the planet's lit edge, and the
// glow round it, keep clear of the words.
const WIDE = {
  USDT: { x: .94, y: -.17, r: 1.24, lon: 97, lat: 8, lean: -.1, border: .5 },
  USD: { x: .8, y: -.08, r: 1.04, lon: 28, lat: 51, lean: -.05, border: 1.04 },
  EUR: { x: 1, y: -.27, r: 1.3, lon: 59, lat: 21, lean: .08, border: .56 },
  AED: { x: 1.32, y: -.12, r: 1.62, lon: 87, lat: 10, lean: 0, border: .152 },
  SGD: { x: 1.22, y: -.05, r: 1.5, lon: 114, lat: 3, lean: 0, border: .32 },
};
const TALL = {
  USDT: { x: .06, y: 0, r: .56, lon: 92, lat: 6, lean: -.08, border: .46 },
  USD: { x: .04, y: -.04, r: .47, lon: 14, lat: 50, lean: -.12, border: 1.04 },
  EUR: { x: .05, y: -.04, r: .6, lon: 40, lat: 26, lean: 0, border: .48 },
  AED: { x: .1, y: -.16, r: .72, lon: 68, lat: 4, lean: 0, border: .152 },
  SGD: { x: .1, y: -.04, r: .64, lon: 97, lat: 11, lean: 0, border: .3 },
};
// How far off the planet stands, and how much smaller that makes it.
const DEPTH = -1.2, SEEN = EYE / (EYE - DEPTH);
export const isDigital = code => Boolean(COINS[code]?.[1]);
// `room` is what the page's text leaves free, in view units. Beside the text, `roof` is as high
// as the far city may stand for its name to be read under the header.
export function viewOf(code, aspect, tall, { left = -.355, top = .58, bottom = -.34, roof = 9 } = {}) {
  const views = tall ? TALL : WIDE, { x, y, r, ...view } = views[code] ?? views.USDT, { way, far } = ROADS[code] ?? ROADS.USDT, set = { ...view, z: DEPTH, way, far };
  if (!tall) {
    const size = clamp((aspect - left) / 1.955, .66, 1.12), seat = { ...set, x: left + (x + .355) / 1.955 * (aspect - left), y: y * size, r: r * size };
    if (far > 3) return seat;
    const [, high, near] = facing(set.lon, set.lat, set.lean).map(row => dot(row, above(way, far))), close = EYE / (EYE - DEPTH - near * seat.r);
    return { ...seat, y: Math.min(seat.y, roof / close - (high + .064) * seat.r) };
  }
  const wide = aspect / .462, high = (top - bottom) / .92;
  if (high < wide * .8) return rising(set, { left: -aspect, right: aspect, top, bottom });
  const size = clamp(Math.min(high, wide), .45, 1.9);
  return { ...set, x: x * size, y: (top + bottom) / 2 / SEEN + y * size, r: r * size };
}
// In a low room the camera stands to the south of the road, which then lies nearly level over
// the upper part of the planet, and the rest of the planet goes down behind the controls. The
// planet is as near as it can be with the road, and the names at both its ends, in the room.
const NAME = .135, SLANT = .16;
function rising({ way, far, border }, { left: from, right: to, top, bottom }) {
  const wide = to - from;
  // A road round the far side of the planet has no name at that end, and is seen from nearer India.
  const round = far > 3, half = round ? .62 : Math.min(far, 2.1) / 2, middle = along(way, half), points = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => above(way, half * i / 4));
  // Away from the road's own plane, to the south of it.
  let south = unit(cross(points[0], points[4])); if (south[1] > 0) south = less(south);
  let best = null;
  for (let tilt = .1; tilt < .9; tilt += .08) {
    const out = unit(sum(middle, Math.cos(tilt), south, Math.sin(tilt))), up = unit(sum(middle, Math.sin(tilt), south, -Math.cos(tilt))), lon = Math.atan2(out[0], out[2]) * DEG, lat = Math.asin(out[1]) * DEG;
    const [east, north] = facing(lon, lat), level = Math.atan2(dot(up, east), dot(up, north)), lean = level - clamp(level, -SLANT, SLANT), turn = facing(lon, lat, lean), seen = points.map(v => turn.map(row => dot(row, v)));
    for (let r = .12; r < 1.7; r += .03) {
      // How high the planet's middle may stand, and how low, for its top and for each part of the
      // road, with half the strip's width and the name at that end, to be in the room.
      const close = seen.map(([, , z]) => EYE / (EYE - DEPTH - z * r)), edge = .064 * r, end = seen.length - 1;
      const disc = EYE * r / Math.sqrt((EYE - DEPTH) ** 2 - r * r), high = Math.min((top - .015 - disc) / SEEN, ...seen.map(([, y], i) => (top - (i === end && !round ? NAME : 0)) / close[i] - y * r - edge)), low = Math.max(...seen.map(([, y], i) => (bottom + (i ? 0 : NAME)) / close[i] - y * r + edge));
      let x = 0, left, right;
      for (let i = 0; i < 4; i++) { const xs = seen.map(([px], i) => (x + px * r) * close[i]); left = Math.min(...xs); right = Math.max(...xs); x -= (left + right - from - to) / 2 / SEEN; }
      if (high < low || right - left > wide - .24) break;
      const score = Math.min(right - left, .75 * wide) - .1 * tilt;
      if (!best || score > best.score) best = { score, seat: { lon, lat, lean, r, x, y: (high + low) / 2 } };
    }
  }
  const seat = best?.seat ?? { x: (from + to) / 2 / SEEN, y: (top + bottom) / 2 / SEEN, r: Math.max(.12, (top - bottom) * .55), lon: Math.atan2(middle[0], middle[2]) * DEG, lat: Math.asin(middle[1]) * DEG, lean: 0 };
  return { way, far, border, z: DEPTH, ...seat };
}
// A view of any other road, in any room: the middle of the road stands in the middle of the room,
// the nearer the two places the closer the planet, and the planet keeps clear of the text to the
// left of the room and above it. In a low, wide room the road is laid level from one side to the
// other, and the planet goes on behind the cards above, no higher than `over`. A road that
// starts in no city is seen as the digital dollar's.
const DEG = 180 / Math.PI;
export function viewTo(at, { left, right, top, bottom, over = top }) {
  const wide = right - left, high = top - bottom, cx = (left + right) / 2, cy = (top + bottom) / 2, { way, far } = at ? road(at) : ROADS.USDT, half = Math.min(far, 2.1) / 2, border = clamp(far * .52, .12, 1.04);
  const middle = along(way, half), up = Math.asin(middle[1]), lon = Math.atan2(middle[0], middle[2]) * DEG;
  if (over === top && wide > high * 1.2 && wide < 2.1) return rising({ way, far, border }, { left, right, top, bottom });
  if (wide > high * 1.7) {
    const lat = clamp(up * DEG, -50, 72), roads = [above(way, half * 2), above(way, 0)], seen = lean => { const turn = facing(lon, lat, lean); return roads.map(v => turn.map(row => dot(row, v))).sort((a, b) => a[0] - b[0]); };
    const [a, b] = seen(0), slope = Math.atan2(b[1] - a[1], b[0] - a[0]), lean = clamp(clamp(slope, -.16, .16) - slope, -.8, .8), ends = seen(lean);
    let r = .7, x = cx / SEEN, y = cy / SEEN;
    for (let i = 0; i < 6; i++) {
      const [[ax, ay], [bx, by]] = ends.map(([px, py, pz]) => { const k = EYE / (EYE - DEPTH - pz * r); return [(x + px * r) * k, (y + py * r) * k]; });
      r = Math.min(r * wide * .71 / Math.max(.02, bx - ax), (over - y * SEEN) / SEEN);
      x += (cx - (ax + bx) / 2) / SEEN; y += (cy - (ay + by) / 2) / SEEN;
    }
    return { x, y, z: DEPTH, r, way, far, lon, lat, lean, border };
  }
  const points = [0, .5, 1, 1.5, 2].map(i => above(way, half * i)), turnTo = view => { const turn = facing(view.lon, view.lat, view.lean); return points.map(v => turn.map(row => dot(row, v))); };
  let view, r = 1.04 * Math.min(wide / 1.955, high / 1.1) * clamp(Math.sqrt(.83 / Math.sin(half)), 1, 1.68);
  // It comes no nearer than lets both ends of the road, and their names, be seen.
  for (let i = 0; i < 24; i++, r *= .96) {
    const disc = EYE * r / Math.sqrt((EYE - DEPTH) ** 2 - r * r), x = Math.max(cx, left + disc * .98), y = Math.min(cy, top - disc - .04 * high);
    // Which place has to face the viewer for the middle of the road to be seen where it should.
    const dx = clamp((cx - x) / disc, -.8, .8), dy = clamp((cy - y) / disc, -.6, .6), dz = Math.sqrt(1 - dx * dx - dy * dy), turn = Math.asin(clamp(dx / Math.max(.2, Math.cos(up)), -1, 1));
    view = { x: x / SEEN, y: y / SEEN, z: DEPTH, r, way, far, ...(at ? { lon: lon - turn * DEG, lat: clamp((Math.atan2(dz, dy) - Math.atan2(Math.cos(up) * Math.cos(turn), middle[1])) * DEG, -50, 72), lean: 0, border } : { lon: 97, lat: 8, lean: -.1, border: .5 }) };
    if (!at || turnTo(view).every(([px, py, pz]) => { const k = EYE / (EYE - DEPTH - pz * r), sx = (view.x + px * r) * k, sy = (view.y + py * r) * k; return sx > left + .08 && sx < right - .08 && sy < top - .1 && sy > bottom + .1; })) break;
  }
  return view;
}
// The place the sun stands over at a moment, to about a degree: enough for the evening on the
// planet to lie where it does lie.
export function noon(moment = new Date()) {
  const day = (moment - Date.UTC(moment.getUTCFullYear(), 0, 1)) / 864e5, b = 2 * Math.PI * (day - 80) / 365.24, slip = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b);
  const hours = (moment % 864e5) / 36e5;
  return [((12 - hours - slip / 60) * 15 + 540) % 360 - 180, 23.44 * Math.sin(b)];
}
// From one corridor to another: longitudes and bearings go the short way round.
const near = (from, to, whole) => from + ((to - from) % whole + whole * 1.5) % whole - whole / 2;
export function mixViews(a, b, t) {
  const out = {};
  for (const key in b) out[key] = lerp(a[key], key === 'lon' ? near(a.lon, b.lon, 360) : key === 'way' ? near(a.way, b.way, Math.PI * 2) : b[key], t);
  return out;
}

// Payments keep to three stops, as they do on the first screen: one waits where it is held, one
// stands on the evening, half dollar and half rupee, and one has arrived. Every few seconds all
// of them move on by one. `beat` counts those moves; `outward` runs them out of India, and `stop`
// takes away what lies beyond the border, where a payment is held on it.
export const BEAT = 4.6, COIN = 1.36, HOME = 1.5;
export function payments(beat, { far, border }, outward, share = 1, stop = 0) {
  const n = Math.floor(beat), f = ease(clamp((beat - n - .36) / .64)), there = Math.min(far, 2.4), stops = outward ? [0, border, there] : [there, border, 0], coins = [];
  for (let i = n - 2; i <= n + 1; i++) {
    const at = n - i + f, k = clamp(Math.floor(at), 0, 1), size = at < 0 ? 1 + at : at > 2 ? 1 - clamp((at - 2) * 2.6) : 1, angle = lerp(stops[k], stops[k + 1], clamp(at - k));
    if (size > 0) coins.push({ at: over(angle), size: size * share * (1 - stop * clamp((at - 1) * 5)) * lerp(HOME, COIN, clamp(angle / border)) });
  }
  return coins;
}

// The picture at one moment. `view` is where the camera stands. `turned` counts the times the
// payment has changed direction: the sun goes on by half a day each time, and `front` is how
// far along the strip the change has come. `from` is the last pose of the story, while the
// camera is still on its way from there (`share`). `noon` is where the sun stands, for a planet
// that is lit as it is, and `stop` how far a payment held at the border has cleared what is past it.
export function world({ view, turned = 0, front = 1e3, from, share = 1, coins = [], spin = [0, 0], noon = null, stop = 0 }) {
  const seat = { ...view, lon: view.lon + spin[0], lat: view.lat + spin[1] }, end = posed(seat), t = ease(clamp(share)), here = share >= 1 ? end : between(from.pose, end, t);
  const line = share >= 1 ? over(view.border) : lerp(from.border, over(view.border), t), border = angleOf(line);
  const globe = ground(here, { way: view.way, far: view.far, border, sun: border + Math.PI * (.5 + turned), show: ease(clamp((share - .02) / .34)) });
  globe.legs[2] = angleOf(front);
  // The planet in the light it has now, wherever the evening on it falls.
  if (noon) { const [x, y, z] = place(noon), m = globe.turn; globe.sun = [0, 1, 2].map(i => m[i] * x + m[i + 3] * y + m[i + 6] * z); }
  return {
    fold: share >= 1 ? RING : unfold(from.fold, ease(clamp((share - .1) / .82))), pose: here, globe,
    heat: [-.7, 0], warm: [line, .14, 1], cool: [line, lerp(LENGTH + 1, line, stop), .97, 1 - clamp(stop * 4 - 3)], border: [line, 1, 1], split: line, swap: front,
    // Beyond the place a payment is held at, the strip is bare and fades out; so it does past India.
    start: over(view.far) - .02, lead: [Math.max(-9, over(view.far) - .3) - 6 * (1 - t), 1.1], dim: [DOWN + .62 + 4 * (1 - t), .5, 1],
    side: -1, turned: 0, flow: 0, quiet: 0, night: 0, eve: 1, sky: { y: 2.4, bend: 6, soft: .42, sun: 0 }, stars: ease(clamp((share - .45) / .4)),
    coin: [...(share < 1 ? [{ at: DOWN, side: -1, size: lerp(from.size, HOME, t), upright: 1, whole: true, face: 1, round: 1 }] : []), ...coins.map(coin => ({ ...coin, side: -1, upright: 1 }))],
  };
}
