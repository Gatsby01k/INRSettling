// One strip, folded into the S of the mark. Its first bend is the border: a payment goes in on
// the upper shelf, abroad and by day, and comes out on the lower one, in India and at night. The
// S never changes shape from page to page. A page stands where its part of a payment happens
// (`side`: before the border, on it or after it), and that is also its hour: only the camera
// moves, and the sky with it. `shot` is how the page is seen, `word` what is cut into the strip
// there and `mark` its sign. Pure data, so a test can check every page without a browser.
import { EYE, LENGTH, MIDDLE as C, SAMPLES, blend, clamp, drawnBorder, ease, emptyFold, lerp, profile, trace } from './fold.js';

// On a strip that lies level and turns over (the corridor), the border lies a little past the
// middle; on the S it is the outermost line of the first bend (`CROSSING`). The turn is shorter
// where less of the strip is in view. `WARM` is how far along the colour ramp a checked
// instruction is, and `COOL` a settled payment.
export const BORDER = C + 1.3, CROSSING = C - .95 / 2 - 1.05 / 2, TURN = { wide: 1.1, close: .8 }, WARM = .14, COOL = .97;
// The level strip, turned over at the border: seen from further off, and from close to.
export const TURNED = Object.fromEntries(Object.entries(TURN).map(([view, length]) => [view, profile([], [{ at: BORDER - length / 2, turn: 180, length }])]));

// Lay [turn, length] pairs end to end, centred on the middle of the strip.
const run = (...parts) => { const total = parts.reduce((sum, [, length]) => sum + length, 0); return parts.map(([turn, length], i) => ({ turn, length, ...(i ? {} : { at: C - total / 2 }) })); };
const SETTLING = [.352, .227], LETTER = () => run([180, 1.05], [0, .95], [-180, 1.05]);
const STEEL = [-.7, 0], there = (side, shot, word, mark) => ({ side, shot, word, mark, bends: LETTER(), heat: STEEL });

export const FOLDS = {
  flat: { bends: [], at: { yaw: .3, pitch: .95, x: 2.2, y: -.5, scale: 1 }, heat: [-1.1, .227] },
  corridor: { bends: run([-14, 2], [0, .4], [20, 2], [0, .2], [-6, 1.4]), at: { yaw: .16, pitch: 1, x: 0, y: .04, scale: 2.5 }, heat: [.46, .3] },
  // The S as the homepage opens with it, and as a receipt is printed with it.
  opening: { ...there('on', 'whole'), at: { yaw: .62, pitch: .62, x: .72, y: -.2, scale: 1 }, heat: SETTLING },

  // A directory shows the whole crossing until one of its pages is looked at.
  products: there('on', 'whole'), industries: there('on', 'turned'), partners: there('on', 'low'), intelligence: there('on', 'near'),
  // Before the border, by day: the instruction, and what is checked before anyone funds it.
  developers: there('before', 'level', 'POST /V1/SETTLEMENTS', 'code'),
  security: there('before', 'along', 'PERMISSIONS', 'lock'),
  privacy: there('before', 'aside', 'PRIVACY', 'eye'),
  status: there('before', 'level', 'INTAKE', 'pulse'),
  'products-risk': there('before', 'level', 'PREFLIGHT', 'checklist'),
  'industries-software-services': there('before', 'aside', 'EXPORT INVOICE', 'invoice'),
  'industries-marketplace': there('before', 'along', 'PAYEES', 'users'),
  'industries-regulated-trading': there('before', 'level', 'CLIENT MONEY', 'entity'),
  'industries-entertainment': there('before', 'aside', 'PERMITTED USE', 'game'),
  'partners-distribution': there('before', 'along', 'INTRODUCTIONS', 'network'),
  'intelligence-india-corridors': there('before', 'aside', 'READINESS', 'route'),
  'intelligence-provider-due-diligence': there('before', 'level', 'DUE DILIGENCE', 'review'),
  plan: there('before', 'aside', 'CORRIDOR BRIEF', 'sliders'),
  request: there('before', 'along', 'REQUIREMENT', 'contact'),
  // On the border, as evening falls: funding on one side, delivery on the other.
  'products-settlement': there('on', 'whole', 'SETTLEMENT', 'border'),
  'products-digital-assets': there('on', 'near', 'ASSET LEG', 'token'),
  'products-liquidity': there('on', 'turned', 'LIQUIDITY', 'drop'),
  'industries-digital-assets': there('on', 'low', 'VDA FUNDS', 'token'),
  'partners-liquidity': there('on', 'near', 'CAPACITY', 'drop'),
  'partners-otc': there('on', 'turned', 'OTC DESK', 'desk'),
  docs: there('on', 'turned', 'FIVE STATES', 'checklist'),
  'docs-integration': there('on', 'low', 'ROUTE', 'code'),
  // After the border, at night: delivery in India, and the evidence that closes it.
  'products-payments': there('after', 'back', 'LOCAL LEG', 'card'),
  'products-treasury': there('after', 'home', 'TREASURY', 'treasury'),
  'industries-commerce': there('after', 'round', 'PROCEEDS', 'cart'),
  'industries-logistics': there('after', 'back', 'FREIGHT', 'truck'),
  'partners-payments': there('after', 'round', 'PAYOUTS', 'bank'),
  'docs-reconciliation': there('after', 'home', 'MATCHED', 'match'),
  company: there('after', 'round', 'INDIA', 'globe'),
  // Workspace entry: wound up and unheated until the code is typed.
  access: { bends: [{ at: 6.4, coil: [.7, 3.6], length: LENGTH - 6.4 }], at: { anchor: .8, yaw: .78, pitch: .5, x: 1.04, y: -.06, scale: 1.3, tilt: .16 }, tall: { x: .36, y: -.06, scale: .8 }, heat: [-.7, .1], night: 1 },
  // No such page: the strip stops short, never heated.
  404: { bends: [{ at: 1.1, turn: 62, length: 1.5 }, { length: .5 }, { turn: -96, length: 1.6 }], at: { anchor: .1, yaw: .3, pitch: .72, x: .72, y: .06, scale: 1.2 }, tall: { x: .86, y: .02, scale: .95 }, heat: [-1.2, .08] },
};
for (const fold of Object.values(FOLDS)) fold.profile ??= profile(fold.bends, fold.twists);

// Points of the strip in space: its two edges, or whatever `across` asks for.
function points(fold, pose, across = [-1, 1], every = 6) {
  const traced = trace(fold, pose), row = SAMPLES * 4, half = .25 * (pose.scale ?? 1), out = [];
  for (let i = 0; i < SAMPLES; i += every) for (const side of across) out.push([0, 1, 2].map(axis => traced[i * 4 + axis] + traced[row * 2 + i * 4 + axis] * side * half));
  return out;
}
// The same points as they appear on screen. The last number is how much nearer than the page they are.
const seen = ([x, y, z]) => { const near = EYE / (EYE - z); return [x * near, y * near, near]; };
const inFront = ([, , z]) => z < EYE - .3;
// Where a place along the strip is seen on screen.
export function spot(fold, pose, at) {
  const traced = trace(fold, pose), i = Math.round(Math.min(1, Math.max(0, at / LENGTH)) * (SAMPLES - 1)) * 4;
  return seen([traced[i], traced[i + 1], traced[i + 2]]);
}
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
  if (fold.side) { const { at, s, x, y } = seat(fold, aspect, copy); return aim(fold.profile, at, s, x, y); }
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

// Where along the strip the viewer stops seeing its upper face and starts seeing the other:
// the border as it is seen. Null while the strip has not turned over there.
const frames = new Float32Array(SAMPLES * 12);
export function turnsAt(fold, pose, turn) {
  trace(fold, pose, frames);
  const row = SAMPLES * 4, step = LENGTH / (SAMPLES - 1);
  const sees = i => { const o = i * 4; return -frames[row + o] * frames[o] - frames[row + o + 1] * frames[o + 1] + frames[row + o + 2] * (EYE - frames[o + 2]); };
  for (let i = Math.floor((BORDER - turn) / step), last = Math.ceil((BORDER + turn) / step); i < last; i++) {
    const here = sees(i), next = sees(i + 1);
    if (here > 0 && next <= 0) return (i + here / (here - next)) * step;
  }
  return null;
}

// How a page is seen, for a screen of 1440 by 900 and, in `tall`, for a phone. `s` is the place
// on the strip the camera is on and `x`, `y` where that place stands on the screen; `z` brings
// it nearer to the lens and `tilt` turns the picture. `word` is where the word lies along the
// strip and how long it may be, `coin` where a payment rests beside it, and `sky` the height of
// the horizon: below the picture by day, in it in the evening, above it at night.
// By day on a phone the strip climbs across the room under the text, with the morning low behind it.
const DAY = { s: 2.4, x: 0, y: -.6, scale: .62, z: .3, yaw: .42, pitch: .64, tilt: .34, word: [1.7, 1.02], coin: 2.95, sky: -1.12 };
const DUSK = { x: -.08, y: -.5, scale: .67, z: .5, yaw: .95, pitch: .45, tilt: 0, word: [10.12, 1.2], sky: -.66 };
const NIGHT = { s: 11.62, x: 0, y: -.62, scale: .62, z: 0, yaw: .24, pitch: .8, tilt: 0, word: [10.86, 1.02], coin: 12.14 };
export const SHOTS = {
  // Along the upper shelf: straight on, from past the coin, and from the way it came.
  level: { s: 2.44, x: 0, y: -.42, scale: 1.5, z: 0, yaw: .24, pitch: .84, tilt: 0, word: [1.4, 1.6], coin: 3.3, sky: -1.6, tall: DAY },
  aside: { s: 4, x: 0, y: -.42, scale: 1.36, z: .2, yaw: .42, pitch: .76, tilt: 0, word: [3.12, 1.5], coin: 4.86, sky: -1.45, tall: { ...DAY, z: .6, yaw: .62, pitch: .56, tilt: .26 } },
  along: { s: 3.9, x: .06, y: -.42, scale: 1.22, z: .2, yaw: -.34, pitch: .78, tilt: .05, word: [3, 1.5], coin: 4.76, sky: -1.55, tall: { ...DAY, scale: .54, yaw: -.4, pitch: .66, tilt: -.22 } },
  // The bend itself: the whole S, the coin on its edge from close to, and the S from two sides.
  whole: { s: CROSSING, x: .24, y: -.04, scale: 1.1, z: .4, yaw: .95, pitch: .45, tilt: 0, word: [10.08, 1.8], coin: CROSSING, sky: -.3, tall: DUSK },
  near: { s: CROSSING, x: .64, y: .1, scale: 1, z: 1.7, yaw: 1.02, pitch: .4, tilt: .24, word: [10.06, 1.5], coin: CROSSING, sky: -.12, tall: { ...DUSK, yaw: 1.04, pitch: .42, tilt: .14, z: .8 } },
  turned: { s: CROSSING, x: .42, y: .1, scale: .98, z: .6, yaw: .55, pitch: .66, tilt: 0, word: [10.08, 1.8], coin: CROSSING, sky: -.2, tall: { ...DUSK, x: -.14, yaw: .6, pitch: .6 } },
  low: { s: CROSSING, x: .5, y: .06, scale: 1, z: .8, yaw: .8, pitch: .34, tilt: -.12, word: [10.06, 1.8], coin: CROSSING, sky: -.24, tall: { ...DUSK, yaw: .8, pitch: .36, tilt: -.08 } },
  // Along the lower shelf.
  home: { s: 11.24, x: .12, y: -.44, scale: 1.24, z: 0, yaw: .26, pitch: .8, tilt: 0, word: [10.16, 1.8], coin: 12.26, sky: 2.4, tall: NIGHT },
  round: { s: 10.8, x: .3, y: -.5, scale: 1.16, z: .5, yaw: .62, pitch: .62, tilt: .08, word: [10.04, 1.74], coin: 12.1, sky: 2.4, tall: { ...NIGHT, yaw: .5, pitch: .68, tilt: .05 } },
  back: { s: 11.5, x: .16, y: -.5, scale: 1.24, z: .3, yaw: -.35, pitch: .7, tilt: -.04, word: [10.45, 1.8], coin: 12.55, sky: 2.4, tall: { ...NIGHT, yaw: -.3, pitch: .76, tilt: -.03 } },
};
export const isTall = aspect => aspect <= 1.02;
export const shotOf = (fold, aspect) => { const shot = SHOTS[fold.shot]; return isTall(aspect) ? { ...shot, ...shot.tall } : shot; };

const STEP = LENGTH / (SAMPLES - 1), aiming = new Float32Array(SAMPLES * 12);
// The pose that puts place `s` of the strip at `x`, `y` on screen, as the lens sees it.
export function aim(profile, at, s, x, y) {
  trace(profile, { ...at, x: 0, y: 0 }, aiming);
  const o = Math.round(clamp(s / STEP, 0, SAMPLES - 1)) * 4, near = EYE / (EYE - aiming[o + 2]);
  return { ...at, x: x / near - aiming[o], y: y / near - aiming[o + 1] };
}
// The same length of strip stays in view on any shape of screen. It is taken further off, or
// moved down or to the right, by as little as leaves the page's text clear and shows the whole
// word. `text` lists the boxes of the text and `floor` is the lowest part of the stage that the
// first screen shows, all in view units.
const SIZES = [1, .93, .86, .79, .72, .65, .58, .5], GAPS = .06;
export function seat(fold, aspect, text = [], floor = -1) {
  const shot = shotOf(fold, aspect), tall = isTall(aspect), wide = tall ? aspect / .4622 : aspect / 1.6, fit = tall ? clamp(wide, .8, 1.9) : lerp(1, clamp(wide, .8, 1.5), .8);
  const { s, z, yaw, pitch, tilt, word: [from, length] } = shot, row = SAMPLES * 8, evening = fold.side === 'on', climbs = tall && fold.side === 'before';
  let best = null, least = Infinity;
  for (const size of SIZES) {
    const at = { anchor: .5, yaw, pitch, tilt, z, scale: shot.scale * fit * size };
    if ((1 - size) * 2.4 >= least) break;
    trace(fold.profile, { ...at, x: 0, y: 0 }, aiming);
    const point = (i, across) => [0, 1, 2].map(axis => aiming[i * 4 + axis] + aiming[row + i * 4 + axis] * across * .25 * at.scale), nearest = place => Math.round(clamp(place / STEP, 0, SAMPLES - 1));
    const lens = ([x, y, z]) => [x, y, EYE / (EYE - z)], o = nearest(s) * 4, near = EYE / (EYE - aiming[o + 2]);
    const edge = [], corners = fold.word ? [from, climbs ? shot.coin + .3 : from + length].flatMap(place => [-.8, .8].map(across => lens(point(nearest(place), across)))) : [];
    for (let i = 0; i < SAMPLES; i += 5) for (const across of [-1, -.5, 0, .5, 1]) { const p = point(i, across); if (p[2] < EYE - .3) edge.push(lens(p)); }
    for (let right = 0; right <= (evening ? .5 : fold.side === 'after' ? .4 : 0) + .001; right += .05) for (let down = 0; down <= .6; down += .04) {
      const x = (shot.x * wide + right) / near - aiming[o], y = (shot.y - down) / near - aiming[o + 1];
      const lost = corners.reduce((sum, [dx, dy, k]) => sum + Math.max(0, Math.abs((x + dx) * k) - aspect + (climbs ? .015 : .05)) + Math.max(0, floor + .05 - (y + dy) * k), 0);
      const price = (1 - size) * 2.4 + right + down * 1.5 + lost * (evening ? 2 : climbs ? 12 : 6);
      if (price >= least) continue;
      if (edge.some(([dx, dy, k]) => { const px = (x + dx) * k, py = (y + dy) * k; return text.some(box => px > box.left - GAPS && px < box.right + GAPS && py > box.bottom - GAPS && py < box.top + GAPS); })) continue;
      least = price; best = { at, s, x: shot.x * wide + right, y: shot.y - down };
    }
  }
  return best ?? { at: { anchor: .5, yaw, pitch, tilt, z, scale: shot.scale * fit * .5 }, s, x: shot.x * wide, y: Math.min(shot.y, floor + .3) };
}

// Payments never stop. They keep to places `gap` apart, and every few seconds all of them move
// on by one: one is coming, one rests at `stop` beside the page's word, one has gone on. A coin
// lies the way its shelf is read, and stands upright where it goes over the edge.
const glide = u => u * u * (3 - 2 * u);
export const upright = (at, lean = 0) => -(Math.PI / 2 + lean) * glide(clamp((at - CROSSING + 1.5) / 1.35)) * (1 - glide(clamp((at - CROSSING - .5) / 2)));
export const GAP = 4.76, BEAT = 7.6;
export function payments(clock, { stop = CROSSING, gap = GAP, beat = BEAT, size = 1, before = 0, lean = 0 } = {}) {
  const moves = clock / beat, first = Math.floor(moves) + ease(clamp((moves % 1 - .5) / .5)) - before, coins = [];
  // `clock` runs from the first of them.
  for (let n = Math.max(0, Math.floor(first) - 3); n <= first + 3; n++) { const at = stop + (first - n) * gap; if (at > .4 && at < LENGTH - .4) coins.push({ at, side: -1, size, turn: upright(at, lean) }); }
  return coins;
}

// What a payment has done to the strip by then: checked as far as it has come, and settled past
// the border once it is over it.
const told = (side, coin) => ({
  warm: [side === 'before' ? coin + .24 : CROSSING, WARM, 1], cool: [CROSSING, side === 'before' ? CROSSING : LENGTH, COOL, 1],
  border: [CROSSING, 1, 1], split: CROSSING, turned: 0, quiet: 0, side: -1,
});
// The sky over a fold. The evening is kept below the page's text, which is dark on light there.
const DAYLIGHT = -2.1, DARK = 2.4;
function sky(fold, aspect, text) {
  const height = fold.side ? shotOf(fold, aspect).sky : fold.night ? DARK : DAYLIGHT, low = Math.min(1, ...text.map(box => box.bottom));
  return { sky: { y: fold.side === 'on' ? Math.min(height, low - .06) : height, bend: 6, soft: .42, sun: 0 }, stars: height > 1 ? .7 : 0, eve: 1 };
}
// What is cut into the strip for a page: its word, led by its sign. A small picture has room for
// the sign alone.
export function lettering({ word, mark }, small = false) {
  return { front: [small ? { mark, at: .3, line: .5, size: .5, align: 'center' } : { text: word, icon: mark, at: .02, align: 'left', line: .5, size: .34, room: .96 }], back: [] };
}

// A fold as it stands on a stage of this shape: its shape, where it is seen from, its colour and
// its sky, and for a page on a payment's way what the payment has done by then, where it rests
// and the word to cut.
export function stand(fold, aspect, text = [], { lid = false, floor = -1 } = {}) {
  if (!fold.side) return { fold: fold.profile, pose: place(fold, aspect, text, lid), heat: fold.heat, ...sky(fold, aspect, text) };
  const view = seat(fold, aspect, text, floor), { word: [at, length], coin } = shotOf(fold, aspect);
  return {
    fold: fold.profile, view, pose: aim(fold.profile, view.at, view.s, view.x, view.y), heat: fold.heat, ...told(fold.side, coin), ...sky(fold, aspect, text), stop: coin, reveal: [0, 1, 0],
    ...(fold.word ? { record: { key: `${fold.word} ${length}`, at, length, mix: 1, word: fold.word, mark: fold.mark } } : {}),
  };
}

// Any fold can turn into any other: shape, camera, colour and sky move together, and so does what
// a payment has done to the strip. Where only one of the two says so, that comes or goes. The
// sky can go ahead of the rest: `hour` is how far it has come.
const REST = { anchor: .5, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, tilt: 0, bank: 0, scale: 1, zoom: 1, shiftX: 0, shiftY: 0 };
const OVERHEAD = { y: DAYLIGHT, bend: 6, soft: .42, sun: 0 };
export function refold(from, to, t, out, hour = t) {
  const pose = {};
  for (const key in REST) pose[key] = lerp(from.pose[key] ?? REST[key], to.pose[key] ?? REST[key], t);
  // What a payment has coloured moves from where one state has it to where the other does.
  // Where only one of them shows it, it stays where that one has it, comes in over the first
  // half of the way and goes over the second: the strip is never left pale in between.
  const front = (a, b, shows) => {
    const here = a?.[shows] ? a : null, there = b?.[shows] ? b : null, only = there ?? here;
    if (here && there) return here.map((value, i) => lerp(value, there[i], t));
    return only ? only.map((value, i) => i === shows ? value * Math.min(1, there ? 2 * t : 2 - 2 * t) : value) : b ?? a;
  };
  const line = state => state.border ?? drawnBorder(state.heat), [a, b] = [line(from), line(to)], far = Math.abs(a[0]) > 100 || Math.abs(b[0]) > 100;
  const record = t < .5 ? from.record && { ...from.record, mix: from.record.mix * clamp(1 - 3 * t) } : to.record && { ...to.record, mix: to.record.mix * clamp(3 * t - 2) };
  // The payment goes along the strip with the camera. Where only one of the two has one, it
  // comes or goes there.
  const rests = [from.stop, to.stop], stop = rests.includes(undefined) ? rests.find(Boolean) : lerp(...rests, t), size = rests.every(Boolean) ? 1 : rests[1] ? clamp(2 * t - 1) : clamp(1 - 2 * t);
  // A strip that lies on a page of its own colour has no sky, and is given none on its way.
  const over = state => state.sky ?? { ...OVERHEAD, y: state.night ? DARK : DAYLIGHT }, [here, there] = [over(from), over(to)];
  return {
    fold: blend(from.fold, to.fold, t, out), pose, heat: to.heat.map((value, i) => lerp(from.heat[i], value, t)),
    warm: front(from.warm, to.warm, 2), cool: front(from.cool, to.cool, 3),
    border: far ? (t < .5 ? a : b) : [lerp(a[0], b[0], t), lerp(a[1], b[1], t) < 0 ? -1 : 1, lerp(a[2], b[2], t)],
    split: to.split ?? from.split ?? null, turned: (t < .5 ? from : to).turned ?? 0, quiet: lerp(from.quiet ?? 0, to.quiet ?? 0, t), side: (t < .5 ? from : to).side ?? 1,
    ...(from.sky || to.sky ? { sky: Object.fromEntries(Object.keys(OVERHEAD).map(key => [key, lerp(here[key], there[key], hour)])), stars: lerp(from.stars ?? 0, to.stars ?? 0, hour), eve: 1 } : {}),
    reveal: [0, 1, 0], ...(record ? { record } : {}), ...(stop ? { stop, size } : {}),
  };
}

// On its way from one page's place to the next the strip would pass behind the new page's text.
// It goes round underneath instead: this is how far down, at the deepest, for the whole strip to
// stay clear once the text can be read. It is deepest late on the way, for the strip comes up
// again beside the text.
export const dip = t => Math.sin(Math.PI * t ** 1.6);
const passing = emptyFold();
export function detour(from, to, text) {
  if (!text.length) return 0;
  const steps = [];
  for (let t = .34; t < .97; t += .07) {
    const { fold, pose } = refold(from, to, t, passing), row = SAMPLES * 8, points = [];
    trace(fold, pose, aiming);
    for (let i = 0; i < SAMPLES; i += 5) for (const across of [-1, 0, 1]) {
      const [x, y, z] = [0, 1, 2].map(axis => aiming[i * 4 + axis] + aiming[row + i * 4 + axis] * across * .25 * pose.scale);
      if (z < EYE - .3) points.push([x * EYE / (EYE - z), y, EYE / (EYE - z)]);
    }
    steps.push([dip(t), points]);
  }
  let best = 0, least = Infinity;
  for (let deep = 0; deep < 1.81; deep += .1) {
    const met = steps.reduce((sum, [share, points]) => sum + points.filter(([x, y, k]) => { const down = (y - deep * share) * k; return text.some(box => x > box.left && x < box.right && down > box.bottom - .02 && down < box.top + .02); }).length, 0);
    if (met < least) { least = met; best = deep; }
    if (!met) break;
  }
  return best;
}
