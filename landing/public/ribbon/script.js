// The opening, written as poses the camera takes along one strip. `at` is the scroll position
// from 0 (the S of the mark) to 1 (one payment, matched). The S stays the S. Scrolling moves the
// camera along it, and one coin along it: from the top shelf, abroad, round the first bend and
// under the middle one, which is the border, out of the second bend onto the bottom shelf, in
// India. Pure data and arithmetic, so it can be tested without a browser.
import { EYE, LENGTH, MIDDLE as C, SAMPLES, clamp, ease, lerp, profile, trace } from './fold.js';
import { outline } from './folds.js';

export const letter = (bar = .95, turn = 1.05) => profile([{ at: C - bar / 2 - turn, turn: 180, length: turn }, { at: C + bar / 2, turn: -180, length: turn }]);
const LETTER = letter();
// Where the payment crosses: the middle of the middle bar, which the coin passes under.
export const BORDER = C;
const STEEL = [-.7, 0], MARK = [.352, .227];

// `s` is the place on the strip the camera is on, and `x`, `y` where that place stands on the
// screen, in view units. The strip is always held the same way, so only the camera moves. While
// `follow` is one the camera is on the coin instead, wherever it has been carried. `story` names
// the step whose texts are on screen with the key.
const WIDE = [
  { at: 0, s: C, x: .72, y: -.2, scale: 1, yaw: .62, pitch: .62 },
  { at: .11, s: C, x: .84, y: -.2, scale: 1, yaw: .60, pitch: .63 },
  { at: .25, s: 6.05, x: .89, y: .12, scale: .965, yaw: .5, pitch: .78, story: 'instruction' },
  { at: .405, s: 6.05, x: .89, y: .12, scale: .965, yaw: .5, pitch: .78, story: 'instruction' },
  { at: .45, s: 6.0, x: .84, y: .12, scale: .965, yaw: .5, pitch: .8, story: 'preflight' },
  { at: .62, s: 6.0, x: .84, y: .12, scale: .965, yaw: .5, pitch: .8, story: 'preflight' },
  { at: .65, s: 6.72, x: .3, y: .14, scale: .93, yaw: .52, pitch: .78, follow: 1, story: 'settlement' },
  { at: .7, s: 8.5, x: .45, y: .05, scale: .85, yaw: .6, pitch: .7, follow: 1, story: 'settlement' },
  { at: .74, s: 11, x: .35, y: -.15, scale: .82, yaw: .55, pitch: .76, follow: 1, story: 'settlement' },
  { at: .79, s: 12.5, x: .25, y: -.22, scale: .75, yaw: .52, pitch: .8, follow: 1, story: 'settlement' },
  { at: .84, s: 12.5, x: .25, y: -.22, scale: .75, yaw: .52, pitch: .8, follow: 1, story: 'settlement' },
  { at: .91, s: 12.5, x: .25, y: -.36, scale: .7, yaw: .55, pitch: .75, follow: 1, story: 'reconciliation' },
  { at: .95, s: 12.5, x: .25, y: -.36, scale: .7, yaw: .55, pitch: .75, follow: 1, story: 'reconciliation' },
  // The last words go and the camera draws back to the whole S, held as it was on the first
  // screen and teal from end to end, with the coin home and the record matched.
  { at: 1, s: C, x: .75, y: .1, scale: .7, yaw: .62, pitch: .62 },
];
const TALL = [
  { at: 0, s: C, x: .06, y: -.5, scale: .5, yaw: .62, pitch: .62 },
  { at: .12, s: C, x: .12, y: -.6, scale: .5, yaw: .60, pitch: .63 },
  { at: .26, s: 6.2, x: .03, y: -.04, scale: .55, yaw: .5, pitch: .8, story: 'instruction' },
  { at: .405, s: 6.2, x: .03, y: -.04, scale: .55, yaw: .5, pitch: .8, story: 'instruction' },
  { at: .45, s: 6.0, x: .03, y: -.04, scale: .55, yaw: .5, pitch: .8, story: 'preflight' },
  { at: .62, s: 6.0, x: .03, y: -.04, scale: .55, yaw: .5, pitch: .8, story: 'preflight' },
  { at: .65, s: 6.72, x: -.14, y: -.02, scale: .5, yaw: .52, pitch: .8, follow: 1, story: 'settlement' },
  { at: .7, s: 8.5, x: .02, y: .02, scale: .42, yaw: .6, pitch: .7, follow: 1, story: 'settlement' },
  { at: .74, s: 11, x: -.1, y: -.02, scale: .42, yaw: .55, pitch: .76, follow: 1, story: 'settlement' },
  { at: .79, s: 12.5, x: -.3, y: 0, scale: .41, yaw: .52, pitch: .8, follow: 1, story: 'settlement' },
  { at: .84, s: 12.5, x: -.3, y: 0, scale: .41, yaw: .52, pitch: .8, follow: 1, story: 'settlement' },
  { at: .91, s: 12.5, x: -.3, y: -.06, scale: .39, yaw: .55, pitch: .75, follow: 1, story: 'reconciliation' },
  { at: 1, s: 12.5, x: -.3, y: -.06, scale: .39, yaw: .55, pitch: .75, follow: 1, story: 'reconciliation' },
];

// The part of the screen the story's keys were written for, in view units: what a 1440 by 900
// screen and a 390 by 844 phone leave free of text. Each step's keys are moved and sized into
// the part that step's texts leave free on the screen at hand (`fits.windows`).
const ROOM = { wide: { left: .065, right: 1.6, top: .84, bottom: -.718 }, tall: { left: -.462, right: .462, top: .173, bottom: -.299 } };

// The steps' share of the scroll.
export const STEPS = [
  { key: 'instruction', from: .245, tall: .264, to: .405 },
  { key: 'preflight', from: .42, to: .605 },
  { key: 'settlement', from: .62, to: .805 },
  { key: 'reconciliation', from: .822, to: 1, until: .95 },
];
// What a payment does, and when. `scan`: a line of light checks the instruction, running along
// the top shelf to the border, and the steel behind it warms. `cross`: the coin is carried from
// `rest` round the folds to `home`, and the strip turns teal behind it from the border on.
// `match`: a second line runs back along the whole strip and settles it. `timing` is when each
// record is cut into the strip and when it goes.
const PLAN = {
  scan: [.455, .58], cross: [.65, .785], match: [.85, .985], rest: 6.72, home: 12.5, checks: [2.6, BORDER], back: [12.3, 0],
  timing: { instruction: [.215, .262, .40, .43], preflight: [.42, .45, .60, .628], payment: [.69, .7, 2, 3] },
};
// Where each record lies along the strip, and how long it is, in strip units.
export const regions = tall => tall
  ? { instruction: [5.4, 1.1], preflight: [5.2, 1.3], payment: [10.55, 1.65] }
  : { instruction: [5.3, 1.2], preflight: [5.1, 1.42], payment: [10.5, 1.72] };

export const stepAt = (progress, tall = false) => STEPS.findLastIndex(step => progress >= (tall && step.tall || step.from) - .012);
export const isTall = aspect => aspect <= 1.02;
// The line between the hero and the first step shows between these two positions.
const intro = tall => tall ? [.19, .25] : [.105, .188];
// Where the page rests when a step is asked for: where that step has done what it does, with
// its text still on screen.
export const restAt = ({ key }) => ({ instruction: .33, preflight: .594, settlement: .8, reconciliation: .93 })[key];

const span = (p, from, to) => clamp((p - from) / (to - from));
// A value the camera takes runs through its keys with no jolt at any of them and never beyond
// them: a cubic whose slopes are the weighted harmonic mean of the slopes on either side, and
// nothing where the value turns or holds (Fritsch and Butland). `of` reads a key's value.
function through(keys, of, p) {
  const n = keys.length;
  let k = 1; while (k < n - 1 && keys[k].at < p) k++;
  const i = k - 1, h = keys[k].at - keys[i].at, t = clamp((p - keys[i].at) / h), y = j => of(keys[j]);
  const slope = j => {
    if (j === 0 || j === n - 1) return 0;
    const ha = keys[j].at - keys[j - 1].at, hb = keys[j + 1].at - keys[j].at, a = (y(j) - y(j - 1)) / ha, b = (y(j + 1) - y(j)) / hb;
    return a * b <= 0 ? 0 : 3 * (ha + hb) / ((2 * hb + ha) / a + (hb + 2 * ha) / b);
  };
  const m0 = slope(i) * h, m1 = slope(k) * h, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * y(i) + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * y(k) + (t3 - t2) * m1;
}
const glide = u => u * u * (3 - 2 * u);
const STEP = LENGTH / (SAMPLES - 1), aimed = new Float32Array(SAMPLES * 12);

// `clear` is the height, in view units, that the hero copy ends at. The letter stays below it.
// `fits` holds what `fitHero` found for the hero and, as `windows`, the part of the screen each
// text of the story leaves the strip.
export function pose(progress, aspect, clear = 1, fits = {}) {
  const tall = isTall(aspect), keys = tall ? TALL : WIDE, p = clamp(progress);
  let k = 1; while (k < keys.length - 1 && keys[k].at < p) k++;
  const a = keys[k - 1], b = keys[k], t = ease((p - a.at) / (b.at - a.at)), mix = name => through(keys, key => key[name], p);
  // The same length of strip stays in view on any screen shape; the S grows more slowly.
  const fit = tall ? clamp(aspect / .5, .72, 1.9) : clamp(aspect / 1.6, .72, 1.5);
  const opening = lerp(a.at < .15, b.at < .15, t);
  const room = tall ? ROOM.tall : ROOM.wide, across = room.right - room.left, high = room.top - room.bottom;
  const into = key => key.story && fits.windows?.[key.story];
  const zoom = free => clamp(Math.min((free.right - free.left) / across, (free.top - free.bottom) / high), .5, 1.4);
  const scale = through(keys, key => key.scale * (into(key) ? zoom(into(key)) : lerp(1, fit, .55)), p);
  const inset = tall ? 0 : (aspect - 1.6) * .45 * opening, reach = tall ? -.545 : .245;
  const placed = { anchor: .5, yaw: mix('yaw'), pitch: mix('pitch'), x: 0, y: 0, scale };
  // Put the place the camera is on where the key says, as the lens sees it.
  const crossing = glide(span(p, ...PLAN.cross)), at = lerp(PLAN.rest, PLAN.home, crossing), follow = through(keys, key => key.follow ?? 0, p);
  const s = lerp(mix('s'), at, follow), frames = trace(LETTER, placed, aimed), o = Math.round(clamp(s / STEP, 0, SAMPLES - 1)) * 4, near = EYE / (EYE - frames[o + 2]);
  const sx = through(keys, key => { const free = into(key); return free ? free.left + (key.x - room.left) / across * (free.right - free.left) : key.x * (key.story ? fit : 1); }, p);
  const sy = through(keys, key => { const free = into(key); return free ? free.bottom + (key.y - room.bottom) / high * (free.top - free.bottom) : key.y; }, p);
  placed.x = sx / near - frames[o] + inset + (fits.hero ?? 0) * opening;
  placed.y = sy / near - frames[o + 1];
  placed.y += Math.min(0, clear + reach * scale - placed.y) * opening;

  // The payment: checked up to `checked`, carried to `at`, matched back to `matched`.
  const checking = span(p, ...PLAN.scan), matching = span(p, ...PLAN.match);
  const checked = lerp(...PLAN.checks, glide(checking)), matched = lerp(...PLAN.back, glide(matching));
  const landed = ease(span(p, .78, .84));
  const beam = share => share > 0 && share < 1 ? Math.sqrt(Math.sin(Math.PI * share)) * .5 : 0;
  let record = { mix: 0 };
  for (const [key, [from, length]] of Object.entries(regions(tall))) {
    const [rise, full, fall, gone] = PLAN.timing[key], amount = ease(span(p, rise, full)) * (1 - ease(span(p, fall, gone)));
    if (amount > record.mix) record = { key, at: from, length, mix: amount };
  }
  const told_ = span(p, .15, .22), arrive = span(p, .2, .248);
  return {
    fold: LETTER, pose: placed,
    heat: [lerp(MARK[0], STEEL[0], ease(told_)), lerp(MARK[1], STEEL[1], ease(told_))],
    warm: [checked, .14, p < PLAN.scan[0] ? 0 : 1],
    cool: [Math.min(BORDER, matched), Math.max(at, BORDER) + 2 * landed + 4 * matching, .97, p < PLAN.cross[0] ? 0 : 1],
    border: told_ > 0 ? [BORDER, 1, ease(told_)] : undefined,
    turned: 0, record, side: -1,
    // On the bottom shelf the record shows only where the coin has already passed.
    reveal: [at - .2, 1, record.key === 'payment' ? 1 - landed : 0],
    later: p < PLAN.match[0] ? 1e3 : matched,
    quiet: 0, flow: 0,
    scan: p < PLAN.cross[0] ? [checked, .13, beam(checking)] : [matched, .13, beam(matching)],
    // The coin drops onto the top shelf with the instruction, and is carried under the border:
    // six-sided and a dollar before it, round and a rupee after.
    coin: { at, side: -1, size: ease(span(p, .196, .21)), lift: .32 * (1 - arrive * arrive), round: clamp((at - BORDER + .15) / .3), face: at > BORDER ? 1 : 0 },
  };
}

const meets = (points, boxes, gap, lift = 0) => points.some(([x, y]) => boxes.some(box => x > box.left - gap && x < box.right + gap && y + lift > box.bottom - gap && y + lift < box.top + gap));
const FULL = [-1, -.5, 0, .5, 1];

// How far right the letter has to stand to leave the hero copy alone.
export function fitHero(aspect, clear, boxes, gap = .06) {
  for (let slide = 0; slide < .9; slide += .03) {
    const state = pose(0, aspect, clear, { hero: slide });
    if (!meets(outline(state.fold, state.pose, FULL, 4), boxes, gap)) return slide;
  }
  return 0;
}

// A text shows for the whole of its step: the strip is faded out where the texts stand.
export function showing(index, aspect) {
  const tall = isTall(aspect), step = STEPS[index];
  return step ? [(tall && step.tall || step.from) + .004, (step.until ?? step.to) - .004] : intro(tall);
}
