// One strip, folded into the S of the mark. Its border lies in the middle of the S's bar: a
// payment goes in on the upper shelf and comes out on the lower one, turned into rupees. A
// page about one part of a payment shows the S from close to, where that part happens
// (`side`: before the border, on it or after it), as far as a payment has come by then, with
// the page's own word cut into the strip there and the payment's coin beside it. A page about
// the whole shows the whole S. The S never changes shape between such pages: only the camera
// moves, and the coin rides the strip. A fold is the shape (`bends`, `twists`), where the
// camera sees it from (`at`, with `tall` changes for a phone) and how settled it is (`heat`).
// Pure data, so a test can check every fold without a browser.
import { EYE, LENGTH, MIDDLE as C, SAMPLES, blend, clamp, drawnBorder, lerp, profile, trace } from './fold.js';

// On a strip that lies level and turns over (the corridor), the border lies a little past the
// middle; on the S it is the middle (`CROSSING`). The turn is shorter where less of the strip
// is in view. `WARM` is how far along the colour ramp a checked instruction is, and `COOL` a
// settled payment.
export const BORDER = C + 1.3, CROSSING = C, TURN = { wide: 1.1, close: .8 }, WARM = .14, COOL = .97;
// The level strip, turned over at the border: seen from further off, and from close to.
export const TURNED = Object.fromEntries(Object.entries(TURN).map(([view, length]) => [view, profile([], [{ at: BORDER - length / 2, turn: 180, length }])]));

// Lay [turn, length] pairs end to end, centred on the middle of the strip.
const run = (...parts) => { const total = parts.reduce((sum, [, length]) => sum + length, 0); return parts.map(([turn, length], i) => ({ turn, length, ...(i ? {} : { at: C - total / 2 }) })); };
const SETTLING = [.352, .227], LETTER = () => run([180, 1.05], [0, .95], [-180, 1.05]);
const whole = () => ({ bends: LETTER(), at: { yaw: .62, pitch: .62, x: 1.02, y: .02, scale: 1.2 }, heat: SETTLING });
const there = (side, word, mark) => ({ side, word, mark, bends: LETTER(), heat: [-.7, 0] });

export const FOLDS = {
  flat: { bends: [], at: { yaw: .3, pitch: .95, x: 2.2, y: -.5, scale: 1 }, heat: [-1.1, .227] },
  opening: { bends: LETTER(), at: { yaw: .62, pitch: .62, x: .72, y: -.2, scale: 1 }, heat: SETTLING },
  closing: { bends: LETTER(), at: { yaw: .66, pitch: .56, x: .78, y: -.04, scale: 1.02 }, tall: { x: .04, y: 0, scale: 1.15 }, heat: SETTLING, night: 1 },
  corridor: { bends: run([-14, 2], [0, .4], [20, 2], [0, .2], [-6, 1.4]), at: { yaw: .16, pitch: 1, x: 0, y: .04, scale: 2.5 }, heat: [.46, .3] },

  // About the whole of a payment: the letter of the mark, where both sides are seen at once.
  products: whole(), industries: whole(), partners: whole(), developers: whole(), docs: whole(), intelligence: whole(), company: whole(), status: whole(), privacy: whole(),
  // Before the border: the instruction, and what is checked before anyone funds it.
  security: there('before', 'PERMISSIONS', 'lock'),
  'products-risk': there('before', 'PREFLIGHT', 'checklist'),
  'industries-software-services': there('before', 'EXPORT INVOICE', 'invoice'),
  'industries-marketplace': there('before', 'PAYEES', 'users'),
  'industries-regulated-trading': there('before', 'CLIENT MONEY', 'entity'),
  'industries-entertainment': there('before', 'PERMITTED USE', 'game'),
  'partners-distribution': there('before', 'INTRODUCTIONS', 'network'),
  'intelligence-india-corridors': there('before', 'READINESS', 'route'),
  'intelligence-provider-due-diligence': there('before', 'DUE DILIGENCE', 'review'),
  plan: there('before', 'CORRIDOR BRIEF', 'sliders'),
  request: there('before', 'REQUIREMENT', 'contact'),
  // On the border: funding on one side, delivery on the other.
  'products-settlement': there('on', 'SETTLEMENT', 'border'),
  'products-digital-assets': there('on', 'ASSET LEG', 'token'),
  'products-liquidity': there('on', 'LIQUIDITY', 'drop'),
  'industries-digital-assets': there('on', 'VDA FUNDS', 'token'),
  'partners-liquidity': there('on', 'CAPACITY', 'drop'),
  'partners-otc': there('on', 'OTC DESK', 'desk'),
  'docs-integration': there('on', 'ROUTE', 'code'),
  // After the border: delivery in India, and the evidence that closes it.
  'products-payments': there('after', 'LOCAL LEG', 'card'),
  'products-treasury': there('after', 'TREASURY', 'treasury'),
  'industries-commerce': there('after', 'PROCEEDS', 'cart'),
  'industries-logistics': there('after', 'FREIGHT', 'truck'),
  'partners-payments': there('after', 'PAYOUTS', 'bank'),
  'docs-reconciliation': there('after', 'MATCHED', 'match'),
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
  if (fold.side) return leg(fold, aspect);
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

// A page about one part of a payment shows the frame of the homepage's story where that part
// happens: before the border the upper shelf, with the coin at rest and the page's word cut
// beside it; on the border the coin rounding the first bend, the settled side of the S below
// it; after the border the lower shelf, with the coin home in rupees. `s` is the place the
// camera is on and `x`, `y` where it stands, as the story has it on a screen of 1440 by 900
// (`wide`) and on a phone (`tall`), in the room that screen leaves the strip (`ROOM`). `word`
// is where the word lies along the strip and how long it may be. Words and coin are on the
// side of the strip the camera sees on both shelves, and read from the coin away from it.
export const LEGS = {
  before: { s: 6, coin: 6.72, word: [5.05, 1.45], wide: { x: .76, y: .12, scale: .92, yaw: .5, pitch: .8 }, tall: { x: .06, y: -.04, scale: .55, yaw: .5, pitch: .8 } },
  on: { s: 7.25, coin: 7.25, word: [5.6, 1.4], wide: { x: .34, y: .2, scale: .82, yaw: .54, pitch: .76 }, tall: { x: -.2, y: .02, scale: .47, yaw: .54, pitch: .76 } },
  after: { s: 12.5, coin: 12.5, word: [10.5, 1.72], wide: { x: .25, y: -.08, scale: .75, yaw: .52, pitch: .8 }, tall: { x: -.3, y: 0, scale: .41, yaw: .52, pitch: .8 } },
};
export const ROOM = { wide: { left: .065, right: 1.6, top: .84, bottom: -.718 }, tall: { left: -.462, right: .462, top: .173, bottom: -.299 } };
const STEP = LENGTH / (SAMPLES - 1), aiming = new Float32Array(SAMPLES * 12);
// The pose that puts place `s` of the strip at `x`, `y` on screen, as the lens sees it.
export function aim(profile, at, s, x, y) {
  trace(profile, { ...at, x: 0, y: 0 }, aiming);
  const o = Math.round(clamp(s / STEP, 0, SAMPLES - 1)) * 4, near = EYE / (EYE - aiming[o + 2]);
  return { ...at, x: x / near - aiming[o], y: y / near - aiming[o + 1] };
}
// Where the stage holds the page's text as well, `fade` is the share of its width, from the
// left, that is the text's, and `room` the top and bottom of what the first screen shows of
// the stage. The frame is moved and sized into what is left, so the strip stands in the same
// place on every page, however long the page's heading is.
function leg(fold, aspect, { fade = 0, room: [top, bottom] = [.8, -.8] } = {}) {
  const key = LEGS[fold.side], tall = aspect < .8, view = tall ? key.tall : key.wide, from = tall ? ROOM.tall : ROOM.wide;
  const left = (2 * fade - 1) * aspect, wide = aspect - left, high = top - bottom, across = from.right - from.left, tallness = from.top - from.bottom;
  const zoom = clamp(Math.min(wide / across, high / tallness), .4, 1.6);
  const x = left + (view.x - from.left) / across * wide, y = bottom + (view.y - from.bottom) / tallness * high;
  return aim(fold.profile, { anchor: .5, yaw: view.yaw, pitch: view.pitch, scale: view.scale * zoom }, key.s, x, y);
}
// The payment's coin at a place on the strip: until the border it is the sender's, six-sided;
// past it, round and in rupees.
export const coinAt = (at, size = 1, lift = 0) => ({ at, side: -1, size, lift, round: clamp((at - CROSSING + .15) / .3), face: at > CROSSING ? 1 : 0 });
// What a payment has done to the strip by then: checked as far as the border, then settled
// beyond it, then matched back along the side it came from. Before the border nothing is
// settled yet, so that stretch is empty: it opens from the border when a page further on
// takes over.
const told = side => ({
  warm: [CROSSING, WARM, 1], cool: [side === 'after' ? CROSSING - 9 : CROSSING, side === 'before' ? CROSSING - .05 : CROSSING + 9, COOL, 1],
  border: [CROSSING, 1, 1], turned: 0, quiet: 0, side: -1,
});
// What is cut into the strip for a page: its word, led by its sign, beside the coin. A small
// picture has room for the sign alone.
export function lettering({ word, mark }, small = false) {
  const cut = small
    ? { mark, at: .3, line: .5, size: .5, align: 'center' }
    : { text: word, icon: mark, at: .03, align: 'left', line: .5, size: .3, track: .03, room: .94 };
  return { front: [cut], back: [] };
}

// A fold as it stands on a stage of this shape: its shape, where it is seen from, its colour,
// and for a place on a payment's way what the payment has done by then and the word to cut.
// `seat` says where such a place has its room on the stage: see `leg`.
export function stand(fold, aspect, copy = [], lid = false, seat) {
  if (!fold.side) return { fold: fold.profile, pose: place(fold, aspect, copy, lid), heat: fold.heat };
  const key = LEGS[fold.side], [at, length] = key.word;
  return { fold: fold.profile, pose: leg(fold, aspect, seat), heat: fold.heat, ...told(fold.side), coin: coinAt(key.coin), reveal: [key.coin - .2, 1, 1], record: { key: `${fold.word} ${fold.side}`, at, length, mix: 1, word: fold.word, mark: fold.mark, side: fold.side } };
}

// The coin rides the strip from where one state has it to where the other does, turning over
// as it crosses the border. Where only one of them has a coin, it comes or goes there.
function travel(a, b, t) {
  if (a && b) return coinAt(lerp(a.at, b.at, t), lerp(a.size, b.size, t), lerp(a.lift ?? 0, b.lift ?? 0, t));
  const only = a ?? b;
  return only && { ...only, size: only.size * (b ? clamp(2 * t - 1) : clamp(1 - 2 * t)) };
}

// Any fold can turn into any other: shape, camera and colour move together, and so does what
// a payment has done to the strip. Where only one of the two says so, that comes or goes.
const REST = { anchor: .5, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, tilt: 0, bank: 0, scale: 1, zoom: 1, shiftX: 0, shiftY: 0 };
export function refold(from, to, t, out) {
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
  const record = t < .5 ? from.record && { ...from.record, mix: from.record.mix * (1 - 2 * t) } : to.record && { ...to.record, mix: to.record.mix * (2 * t - 1) };
  // A word shows only behind the coin: one it carries out of view is read off as it goes, and
  // one it brings is cut as it passes.
  const coin = travel(from.coin, to.coin, t), reveal = coin ? [coin.at - .2, 1, 1] : [0, 1, 0];
  return {
    fold: blend(from.fold, to.fold, t, out), pose, heat: to.heat.map((value, i) => lerp(from.heat[i], value, t)),
    warm: front(from.warm, to.warm, 2), cool: front(from.cool, to.cool, 3),
    border: far ? (t < .5 ? a : b) : [lerp(a[0], b[0], t), lerp(a[1], b[1], t) < 0 ? -1 : 1, lerp(a[2], b[2], t)],
    turned: (t < .5 ? from : to).turned ?? 0, quiet: lerp(from.quiet ?? 0, to.quiet ?? 0, t), side: (t < .5 ? from : to).side ?? 1,
    reveal, ...(record ? { record } : {}), ...(coin ? { coin } : {}),
  };
}
