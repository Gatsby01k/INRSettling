// One strip, one fold per page. A fold is the shape (`bends`, `twists`), where the camera
// sees it from (`at`, with `tall` changes for a phone) and how settled it is (`heat`). Pure data, so a test can check
// every fold without a browser.
import { EYE, LENGTH, MIDDLE as C, SAMPLES, blend, lerp, profile, trace } from './fold.js';

// Lay [turn, length] pairs end to end, centred on the middle of the strip.
const run = (...parts) => { const total = parts.reduce((sum, [, length]) => sum + length, 0); return parts.map(([turn, length], i) => ({ turn, length, ...(i ? {} : { at: C - total / 2 }) })); };
// Part of a turn round a cylinder that the strip crosses at an angle. A half turn at 45°
// is the corner fold of a ribbon: the strip leaves at a right angle, other side up.
const wrap = (at, turns, radius, climb) => {
  const angle = climb * Math.PI / 180, length = turns * 2 * Math.PI * radius / Math.cos(angle), degrees = length / radius * 180 / Math.PI;
  return { bends: [{ at, turn: degrees * Math.cos(angle) ** 2, length }], twists: [{ at, turn: degrees * Math.sin(angle) * Math.cos(angle), length }], length };
};
const join = (...folds) => ({ bends: folds.flatMap(fold => fold.bends || []), twists: folds.flatMap(fold => fold.twists || []) });
const wind = (turns, radius, climb) => { const { length } = wrap(0, turns, radius, climb); return join(wrap(C - length / 2, turns, radius, climb)); };
const SETTLING = [.352, .227], EVEN = [.46, .16];

export const FOLDS = {
  flat: { bends: [], at: { yaw: .3, pitch: .95, x: 2.2, y: -.5, scale: 1 }, heat: [-1.1, .227] },
  opening: { bends: run([180, 1.05], [0, .95], [-180, 1.05]), at: { yaw: .62, pitch: .62, x: .72, y: -.2, scale: 1 }, heat: SETTLING },
  closing: { bends: run([180, 1.05], [0, .95], [-180, 1.05]), at: { yaw: .66, pitch: .56, x: .78, y: -.04, scale: 1.02 }, tall: { x: .04, y: 0, scale: 1.15 }, heat: SETTLING, night: 1 },
  corridor: { bends: run([-14, 2], [0, .4], [20, 2], [0, .2], [-6, 1.4]), at: { yaw: .16, pitch: 1, x: 0, y: .04, scale: 2.5 }, heat: [.46, .3] },

  // Products: four layers; one payment into many; a bridge; a converted strip; a spring; a band; a tick.
  products: { bends: run([180, .5], [0, 1.15], [-180, .5], [0, 1.15], [180, .5], [0, 1.15], [-180, .5]), at: { yaw: .5, pitch: .58, x: 1, y: 0, scale: .92 }, heat: [.44, .12] },
  'products-payments': { bends: run([160, .62], [0, .7], [-160, .62], [0, .7], [160, .62], [0, .7], [-160, .62]), at: { yaw: .5, pitch: .62, x: 1.02, y: .05, scale: .86 }, heat: EVEN },
  'products-settlement': { bends: run([58, 1.1], [0, .5], [-116, 1.7], [0, .5], [58, 1.1]), at: { yaw: .34, pitch: .72, x: .95, y: .12, scale: 1.12 }, heat: [.45, .2] },
  'products-digital-assets': { bends: run([-10, 2], [20, 3], [-10, 2]), twists: [{ at: C - 2.3, turn: 540, length: 4.6 }], at: { yaw: .3, pitch: .4, x: 1, y: 0, scale: 1.1, tilt: .5 }, heat: [.46, .17] },
  'products-liquidity': { bends: [{ at: 9.2, coil: [.55, 3.1], length: LENGTH - 9.2 }], at: { anchor: .84, yaw: .5, pitch: .62, x: 1.0, y: -.1, scale: 1.05, tilt: .62 }, tall: { x: -.02, y: -.18, scale: .98 }, heat: [.25, .1] },
  'products-treasury': { ...wind(1.06, .62, 15), at: { yaw: .5, pitch: .5, x: 1.05, y: -.16, scale: 1.1 }, tall: { y: -.36, scale: .98 }, heat: [.95, .1] },
  'products-risk': { ...wrap(.55, .5, .1, 45), at: { anchor: 1.5 / LENGTH, yaw: .16, pitch: 1.1, x: 1.2, y: .06, scale: 1.15, tilt: .86 }, tall: { x: .2, y: .02, scale: .92 }, heat: [1.25, .08] },

  industries: { bends: run([150, .9], [0, .5], [-190, 1.1], [0, .9], [200, 1], [0, .5], [-160, .8]), at: { yaw: .5, pitch: .66, x: .95, y: 0, scale: .9 }, heat: [.42, .16] },
  'industries-software-services': { bends: run([170, .42], [0, 1.5], [-170, .42]), at: { yaw: .42, pitch: .62, x: 1.02, y: -.05, scale: 1.15 }, heat: SETTLING },
  'industries-marketplace': { bends: run([-60, .9], [150, 1], [-170, .9], [150, .8], [-130, .7], [60, .8]), at: { yaw: .4, pitch: .68, x: 1, y: 0, scale: .96 }, heat: EVEN },
  'industries-commerce': { ...wind(3, .42, 15), at: { yaw: .25, pitch: .35, x: 1.05, y: .02, scale: .95, tilt: .25 }, tall: { y: -.3 }, heat: [.48, .085] },
  'industries-digital-assets': { bends: run([16, 2.4], [-32, 2], [16, 2.4]), twists: [{ at: C - 1.9, turn: 180, length: 1.5 }, { at: C + .4, turn: 180, length: 1.5 }], at: { yaw: .2, pitch: .95, x: 1, y: 0, scale: 1.2, tilt: .34 }, heat: [.5, .2] },
  'industries-regulated-trading': { bends: run([180, 1.25]), at: { yaw: .95, pitch: .34, x: .35, y: .02, scale: 1.15, tilt: -1.42 }, heat: [.45, .16] },
  'industries-entertainment': { bends: [{ at: 8.2, coil: [.3, 4.6], length: LENGTH - 8.2 }], twists: [{ at: 8.4, turn: 130, length: 8 }], at: { anchor: .74, yaw: .4, pitch: .5, x: .9, y: .12, scale: 1 }, tall: { y: -.14 }, heat: [.3, .07] },
  'industries-logistics': { bends: run([32, .7], [-64, 1.05], [64, 1.05], [-64, 1.05], [64, 1.05], [-64, 1.05], [32, .7]), at: { yaw: .34, pitch: .8, x: 1.05, y: -.1, scale: 1.08, tilt: .34 }, heat: [.5, .14] },

  partners: { bends: run([180, 1.15], [0, .2], [-180, 1.15]), at: { yaw: .62, pitch: .6, x: 1.05, y: .02, scale: 1.2 }, heat: [.55, .18] },
  'partners-payments': { ...join(wrap(C - 2.95, 1, .42, 13), wrap(C + .25, 1, .42, 13)), at: { yaw: .42, pitch: .46, x: 1.05, y: .05, scale: 1, tilt: .5 }, heat: [.5, .15] },
  'partners-liquidity': { bends: [{ at: 4.4, coil: [.95, 3.1], length: LENGTH - 4.4 }], at: { anchor: .62, yaw: .3, pitch: .34, x: 1, y: 0, scale: .9, tilt: 0 }, tall: { y: -.3 }, heat: [.45, .09] },
  'partners-otc': { bends: [{ at: 0, coil: [-6.5, -2.1], length: 8 }, { at: 9, coil: [2.1, 6.5], length: 8 }], at: { yaw: .42, pitch: .5, x: 1.02, y: 0, scale: .88, tilt: .5 }, tall: { y: -.02, scale: .84 }, heat: [.5, .5] },
  'partners-distribution': { bends: run([168, .5], [0, .5], [-168, .5], [0, .9], [168, .5], [0, 1.3], [-168, .5]), at: { yaw: .42, pitch: .66, x: 1.02, y: .02, scale: .95 }, tall: { x: .22, scale: .9 }, heat: [.42, .13] },

  developers: { bends: [{ at: 1.5, turn: -80, length: .4 }, { length: 1.1 }, { turn: 130, length: .5 }], at: { anchor: 4.1 / LENGTH, yaw: .12, pitch: .86, x: 1.1, y: -.42, scale: 1.15, tilt: .1 }, tall: { x: .36, y: -.36, scale: 1 }, heat: [.9, .13] },
  docs: { bends: run([38, .32], [0, .95], [-76, .32], [0, .95], [76, .32], [0, .95], [-76, .32], [0, .95], [38, .32]), at: { yaw: .12, pitch: .92, x: 1.1, y: -.1, scale: .95, tilt: .44 }, heat: [.4, .12] },
  'docs-integration': { bends: [{ at: 10.2, turn: 180, length: 1.44 }, { length: 1.5 }, { turn: 180, length: 1.13 }, { length: 1.1 }, { turn: 180, length: .82 }], at: { anchor: .72, yaw: .45, pitch: .6, x: 1, y: -.1, scale: 1 }, heat: [.2, .13] },
  'docs-reconciliation': { bends: [{ at: 0, coil: [1.95, 1.45], length: 15.7 }], at: { anchor: .9, yaw: .5, pitch: .55, x: .95, y: -.5, scale: 1 }, heat: [.95, .02] },
  security: { bends: run([90, .7], [0, .5], [-180, 1.4], [0, .5], [90, .7]), at: { yaw: .42, pitch: .62, x: 1, y: .15, scale: 1.1 }, heat: [.7, .12] },
  privacy: { bends: [{ at: 8.8, coil: [.8, 5.4], length: LENGTH - 8.8 }], at: { anchor: .8, yaw: .6, pitch: .55, x: 1, y: 0, scale: 1.1 }, tall: { y: -.22 }, heat: [.02, .16] },

  intelligence: { bends: run([30, .4], [-75, 1.5], [90, .3], [-75, 1.5], [30, .4]), at: { yaw: .1, pitch: .9, x: 1.1, y: -.15, scale: 1.15, tilt: .44 }, heat: [.45, .16] },
  'intelligence-india-corridors': { bends: run([48, 1.2], [-96, 1.6], [96, 1.6], [-48, 1.2]), at: { yaw: .4, pitch: .8, x: .95, y: -.02, scale: 1.1 }, heat: [.5, .18] },
  'intelligence-provider-due-diligence': { ...wind(1.05, .5, 18), at: { yaw: .6, pitch: .7, x: 1.05, y: 0, scale: 1.2 }, tall: { y: -.16, scale: 1.05 }, heat: [.12, .06] },
  company: { bends: run([180, 1.05], [0, .95], [-180, 1.05]), at: { yaw: .62, pitch: .62, x: 1.02, y: .02, scale: 1.2 }, heat: SETTLING },
  status: { bends: run([60, .36], [0, .25], [-130, .5], [0, .5], [135, .5], [0, .25], [-65, .36]), at: { anchor: (C - 1.7) / LENGTH, yaw: .12, pitch: .92, x: .2, y: -.35, scale: 1.2, tilt: .26 }, heat: [.85, .1] },
  plan: { ...join(wrap(C - 1.05, .5, .11, 45), wrap(C + .62, -.5, .11, 45)), at: { yaw: .2, pitch: .95, x: 1.05, y: .05, scale: 1.05 }, tall: { x: -.04, y: .02, yaw: .1, tilt: 1.36, scale: .98 }, heat: [.42, .24] },
  // Workspace entry: wound up and unheated until the code is typed.
  access: { bends: [{ at: 6.4, coil: [.7, 3.6], length: LENGTH - 6.4 }], at: { anchor: .8, yaw: .78, pitch: .5, x: 1.04, y: -.06, scale: 1.3, tilt: .16 }, tall: { x: .36, y: -.06, scale: .8 }, heat: [-.7, .1], night: 1 },
  // No such page: the strip stops short, never heated.
  404: { bends: [{ at: 1.1, turn: 62, length: 1.5 }, { length: .5 }, { turn: -96, length: 1.6 }], at: { anchor: .1, yaw: .3, pitch: .72, x: .72, y: .06, scale: 1.2 }, tall: { x: .86, y: .02, scale: .95 }, heat: [-1.2, .08] },
  request: { bends: run([150, .5], [0, 1.2], [-150, .5], [0, 1.2]), at: { yaw: .4, pitch: .7, x: 1.02, y: 0, scale: 1.1 }, tall: { x: .2, y: -.05, scale: 1 }, heat: [.4, .17] },
};
for (const fold of Object.values(FOLDS)) fold.profile = profile(fold.bends, fold.twists);

// Points of the strip in space: its two edges, or whatever `across` asks for.
function points(fold, pose, across = [-1, 1], every = 6) {
  const traced = trace(fold, pose), row = SAMPLES * 4, half = .25 * (pose.scale ?? 1), out = [];
  for (let i = 0; i < SAMPLES; i += every) for (const side of across) out.push([0, 1, 2].map(axis => traced[i * 4 + axis] + traced[row * 2 + i * 4 + axis] * side * half));
  return out;
}
// The same points as they appear on screen. The last number is how much nearer than the page they are.
const seen = ([x, y, z]) => { const near = EYE / (EYE - z); return [x * near, y * near, near]; };
const inFront = ([, , z]) => z < EYE - .3;
export const outline = (...strip) => points(...strip).filter(inFront).map(seen);

// Tries small changes to a pose, cheapest first in effect, until the strip is clear of `hits`.
// `tilt` turns the picture, `right` and `down` slide it, `size` takes the strip further away.
// `lost` is how much of the bends it would push out of view, beyond what the composition leaves out.
function settle(profile, at, hits, { tilts = [0], rights, downs, sizes, aspect }, cost) {
  const free = { ...at, x: 0, y: 0, scale: 1 }, edge = points(profile, free, [-1, -.5, 0, .5, 1]);
  const bends = aspect ? points(profile, free, [0], 1).filter((_, i) => i % 6 === 0 && Math.abs(profile.bend[i]) + Math.abs(profile.roll[i]) > .25) : [];
  const hidden = (x, y, scale) => bends.length && bends.filter(([dx, dy, dz]) => {
    const near = EYE / (EYE - dz * scale);
    return Math.abs((x + dx * scale) * near) > aspect || Math.abs((y + dy * scale) * near) > 1;
  }).length / bends.length;
  const usual = hidden(at.x, at.y, at.scale ?? 1);
  let best = null, least = Infinity;
  for (const tilt of tilts) for (const size of sizes) {
    const scale = (at.scale ?? 1) * size, c = Math.cos(tilt) * scale, s = Math.sin(tilt) * scale;
    const turned = edge.map(([x, y, z]) => [x * c - y * s, x * s + y * c, z * scale]).filter(inFront).map(([x, y, z]) => [x, y, EYE / (EYE - z)]);
    for (const right of rights) for (const down of downs) {
      const x = at.x + right, y = at.y - down, change = { tilt, size, right, down, lost: 0 };
      if (cost(change) >= least) continue;
      change.lost = Math.max(0, hidden(x, y, scale) - usual);
      const price = cost(change);
      if (price >= least) continue;
      if (turned.some(([dx, dy, near]) => hits((x + dx) * near, (y + dy) * near))) continue;
      least = price; best = { ...at, x, y, scale, tilt: (at.tilt ?? 0) + tilt };
    }
  }
  return best;
}
const steps = (from, to, by) => Array.from({ length: Math.round((to - from) / by) + 1 }, (_, i) => from + i * by);

// Beside text a fold is composed for the right half of a page. `copy` lists the right and
// bottom edges of the text in view units; the fold slides right, down or back until it
// clears them all. Under text (`lid`) it has the width to itself, and leaves by the sides
// of its stage rather than through the top. Where a narrow stage holds the text as well,
// the fold takes the larger room: the one beside that text, or the one between the text and
// the line where the stage fades out.
const FADE = -.72;
export function place(fold, aspect, copy = [], lid = false) {
  const tall = { ...fold.at, x: fold.at.x - 1.03, ...fold.tall };
  const within = (top, bottom) => {
    const half = (top - bottom) / 2, fit = Math.min(1.1, aspect / half / 1.05) * half;
    return { ...tall, x: tall.x * fit, y: (top + bottom) / 2 + tall.y * fit, scale: tall.scale * fit };
  };
  if (!copy.length) {
    const at = within(1, -1);
    return lid && settle(fold.profile, at, (x, y) => y > .91 && Math.abs(x) < aspect + .04, {
      tilts: steps(-.6, .6, .06), rights: steps(-.4, .4, .08), downs: steps(0, .48, .06), sizes: [1, .92, .84, .76],
    }, ({ tilt, size, right, down }) => Math.abs(tilt) * .9 + Math.abs(right) + down * 1.1 + (1 - size) * 2) || at;
  }
  // A menu along the top narrows neither room.
  const right = Math.max(-aspect, ...copy.filter(text => text.bottom < .7).map(text => text.right)), bottom = Math.min(...copy.map(text => text.bottom)), margin = .09;
  const under = aspect <= 1.3 && aspect - right < bottom - FADE;
  const at = under ? within(bottom, FADE) : { ...fold.at, x: fold.at.x - 1.03 + aspect / 2 };
  return settle(fold.profile, at, (x, y) => x > -aspect && y < 1.04 && copy.some(text => x < text.right + margin && y > text.bottom - margin), {
    rights: under ? [0] : steps(0, .75, .05), downs: steps(0, under ? .3 : 1.5, .05), sizes: [1, .9, .8, .7, .6, ...(under ? [] : [.5, .4])], aspect,
  }, change => change.right + change.down * 1.1 + (1 - change.size) * 2 + change.lost * 3) || (under ? at : { ...at, x: at.x + .5, y: at.y - .6, scale: at.scale * .55 });
}

// Any fold can turn into any other: shape, camera and colour move together.
const REST = { anchor: .5, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, tilt: 0, bank: 0, scale: 1, zoom: 1, shiftX: 0, shiftY: 0 };
export function refold(from, to, t, out) {
  const pose = {};
  for (const key in REST) pose[key] = lerp(from.pose[key] ?? REST[key], to.pose[key] ?? REST[key], t);
  return { fold: blend(from.fold, to.fold, t, out), pose, heat: to.heat.map((value, i) => lerp(from.heat[i], value, t)) };
}
