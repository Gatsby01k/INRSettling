// The opening, written as poses the strip passes through. `at` is the scroll position
// from 0 (the S of the mark) to 1 (one payment, matched). The S opens once, into a level
// strip that turns over at one place: the border. From there the strip keeps its shape, and
// scrolling moves only what a payment moves. Pure data and arithmetic, so it can be tested
// without a browser.
import { LENGTH, MIDDLE as C, blend, clamp, ease, emptyFold, lerp, profile } from './fold.js';
import { BORDER, COOL, TURN, WARM, outline, turnsAt } from './folds.js';

export const letter = (bar = .95, turn = 1.05) => profile([{ at: C - bar / 2 - turn, turn: 180, length: turn }, { at: C + bar / 2, turn: -180, length: turn }]);

// A narrow screen shows less strip, so there the turn at the border is shorter. The strip is
// held where the turn begins: the side a payment starts on never moves.
const SHAPE = { wide: { turn: TURN.wide }, tall: { turn: TURN.close } };
for (const shape of Object.values(SHAPE)) {
  shape.held = (BORDER - shape.turn / 2) / LENGTH;
  shape.level = profile([]);
  shape.border = profile([], [{ at: BORDER - shape.turn / 2, turn: 180, length: shape.turn }]);
}
const FOLDS = { letter: letter(), open: blend(letter(), profile([]), .34) };

// `heat` is [level, slope]: how far along the colour ramp the middle of the strip is, and
// how quickly it changes along the strip. Below zero is bare steel; one is settled teal.
// From the level strip on, `x` is a share of the width of the screen.
const WIDE = [
  { at: 0, fold: 'letter', yaw: .62, pitch: .62, x: .72, y: -.2, scale: 1, heat: [.352, .227] },
  { at: .11, fold: 'letter', yaw: .60, pitch: .63, x: .84, y: -.2, scale: 1, heat: [.352, .227] },
  { at: .165, fold: 'open', yaw: .50, pitch: .74, x: .98, y: -.14, scale: 1, heat: [.12, .2] },
  { at: .215, fold: 'level', yaw: .22, pitch: 1.04, x: -.06, y: -.13, scale: .7, heat: [-.7, 0] },
  { at: .25, fold: 'border', yaw: .2, pitch: 1.04, x: -.06, y: -.13, scale: .7, heat: [-.7, 0] },
  { at: 1, fold: 'border', yaw: .2, pitch: 1.04, x: -.06, y: -.13, scale: .7, heat: [-.7, 0] },
];
// On a tall screen the copy sits above and the strip keeps to the lower half. It shows the
// side a payment starts on, with the border at the edge of the screen, and slides along once,
// with the payment as it crosses, so that the amount is in view on both sides.
const TALL = [
  { at: 0, fold: 'letter', yaw: .62, pitch: .62, x: .06, y: -.50, scale: .5, heat: [.352, .227] },
  { at: .12, fold: 'letter', yaw: .60, pitch: .63, x: .12, y: -.6, scale: .5, heat: [.352, .227] },
  { at: .165, fold: 'open', yaw: .50, pitch: .74, x: .12, y: -.66, scale: .5, heat: [.12, .2] },
  { at: .225, fold: 'level', yaw: .22, pitch: 1.04, x: .126, y: -.17, scale: .44, heat: [-.7, 0] },
  { at: .26, fold: 'border', yaw: .2, pitch: 1.04, x: .126, y: -.17, scale: .44, heat: [-.7, 0] },
  { at: .65, fold: 'border', yaw: .2, pitch: 1.04, x: .126, y: -.17, scale: .44, heat: [-.7, 0] },
  { at: .775, fold: 'border', yaw: .2, pitch: 1.04, x: -.336, y: -.17, scale: .44, heat: [-.7, 0] },
  { at: 1, fold: 'border', yaw: .2, pitch: 1.04, x: -.336, y: -.17, scale: .44, heat: [-.7, 0] },
];
for (const [keys, shape] of [[WIDE, SHAPE.wide], [TALL, SHAPE.tall]]) for (const key of keys) {
  // From the level strip on, the pose belongs to the story and keeps clear of all its texts at once.
  key.told = key.fold in shape;
  key.profile = key.told ? shape[key.fold] : FOLDS[key.fold];
  key.anchor = key.told ? shape.held : .5;
}

// The steps' share of the scroll.
export const STEPS = [
  { key: 'instruction', from: .245, tall: .264, to: .405 },
  { key: 'preflight', from: .42, to: .605 },
  { key: 'settlement', from: .62, to: .805 },
  { key: 'reconciliation', from: .822, to: 1 },
];
// What a payment does, and when. `scan`: the line of light that checks the instruction runs
// from the edge of the screen to the border, and the steel behind it warms. `cross`: the strip
// is drawn through the border by `travel`, and what has crossed is settled. `match`: a second
// line runs back from the border, as far as `back`, and settles the side the payment came
// from. `reach` is how far before the border the screen begins. `timing` is when each record
// is cut into the strip and when it goes. The payment is one record for both its steps: it
// crosses, and stays.
const PLAN = {
  wide: { reach: 3.1, back: 3.1, scan: [.455, .58], cross: [.65, .775], match: [.84, .93], travel: 2.93,
    timing: { instruction: [.215, .262, .40, .43], preflight: [.42, .45, .60, .628], payment: [.618, .642, 2, 3] } },
  tall: { reach: 2.1, back: .95, scan: [.455, .58], cross: [.65, .775], match: [.84, .93], travel: 1.91,
    timing: { instruction: [.236, .28, .40, .43], preflight: [.42, .45, .60, .628], payment: [.618, .646, 2, 3] } },
};
// Where each record lies, from the border, and how long it is, in strip units. The payment's
// is where it comes to rest; `pose` starts it `travel` short of that.
export const regions = tall => tall
  ? { instruction: [-1.62, 1.16], preflight: [-1.62, 1.16], payment: [-.8, 2.25] }
  : { instruction: [-2.62, 2], preflight: [-2.62, 2], payment: [-3.12, 5.6] };

export const stepAt = (progress, tall = false) => STEPS.findLastIndex(step => progress >= (tall && step.tall || step.from) - .012);
export const isTall = aspect => aspect <= 1.02;
// The line between the hero and the first step shows between these two positions.
const intro = tall => tall ? [.19, .25] : [.105, .188];
// Where the page rests when a step is asked for: where that step has done what it does.
export const restAt = ({ key }) => ({ instruction: .33, preflight: .594, settlement: .79, reconciliation: .97 })[key];

const span = (p, from, to) => clamp((p - from) / (to - from));
const glide = u => u * u * (3 - 2 * u);
const scratch = emptyFold(), AS_DRAWN = { lift: 0, scale: 1 };

// `clear` is the height, in view units, that the hero copy ends at. The letter stays below it.
// `fits` holds what `fitStory` found for the story and `fitHero` for the hero.
export function pose(progress, aspect, clear = 1, fits = {}) {
  const tall = isTall(aspect), keys = tall ? TALL : WIDE, plan = tall ? PLAN.tall : PLAN.wide, shape = tall ? SHAPE.tall : SHAPE.wide, p = clamp(progress);
  let k = 1; while (k < keys.length - 1 && keys[k].at < p) k++;
  const a = keys[k - 1], b = keys[k], t = ease((p - a.at) / (b.at - a.at)), mix = name => lerp(a[name], b[name], t);
  const letters = lerp(a.fold === 'letter', b.fold === 'letter', t);
  // The same length of strip stays in view on any screen shape; the S grows more slowly.
  const fit = tall ? clamp(aspect / .5, .72, 1.9) : clamp(aspect / 1.6, .72, 1.5);
  const inset = tall ? 0 : (aspect - 1.6) * .45 * letters;
  const fitted = name => lerp((a.told && fits.story || AS_DRAWN)[name], (b.told && fits.story || AS_DRAWN)[name], t);
  const scale = mix('scale') * lerp(fit, lerp(1, fit, .55), letters) * fitted('scale');
  const opening = lerp(a.at < .15, b.at < .15, t), reach = tall ? -.545 : .245;
  const lowered = Math.min(0, clear + reach * scale - mix('y')) * opening;
  const fold = blend(a.profile, b.profile, t, scratch);
  const placed = { anchor: mix('anchor'), yaw: mix('yaw'), pitch: mix('pitch'), x: lerp(a.x * (a.told ? fit : 1), b.x * (b.told ? fit : 1), t) + inset + (fits.hero ?? 0) * opening, y: mix('y') + lowered + fitted('lift'), scale };
  const edge = b.told ? turnsAt(fold, placed, shape.turn) : null, border = edge ?? BORDER;

  // The payment: checked up to `checked`, drawn `travel` through the border, matched back to `matched`.
  const travel = plan.travel * glide(span(p, ...plan.cross)), off = border - plan.reach;
  const checking = span(p, ...plan.scan), matching = span(p, ...plan.match);
  const checked = lerp(off, border, glide(checking)), matched = lerp(border, border - plan.back, glide(matching));
  const beam = share => share > 0 && share < 1 ? Math.sqrt(Math.sin(Math.PI * share)) * .5 : 0;
  let record = { mix: 0 };
  for (const [key, [at, length]] of Object.entries(regions(tall))) {
    const [rise, full, fall, gone] = plan.timing[key], amount = ease(span(p, rise, full)) * (1 - ease(span(p, fall, gone)));
    if (amount > record.mix) record = { key, at: BORDER + at + (key === 'payment' ? travel - plan.travel : 0), length, mix: amount };
  }
  return {
    fold, pose: placed,
    heat: [lerp(a.heat[0], b.heat[0], t), lerp(a.heat[1], b.heat[1], t)],
    warm: [checked, WARM, p < plan.scan[0] || edge === null ? 0 : 1],
    cool: [matched, border + travel, COOL, p < plan.cross[0] || edge === null ? 0 : 1],
    // The lettering changes sides where the strip is seen to turn over. Until it does, that
    // is wherever its colour says, which the metal works out for itself.
    border: edge === null ? undefined : [edge, 1, 0],
    // The underside reads upright only where the strip is turned over rather than folded.
    turned: edge === null ? 0 : 1,
    record,
    // What the side a payment came from says once it is matched is cut from the border
    // outward, as the line that finds the match passes.
    later: edge === null ? 1e3 : matched,
    // The S carries all its small print. A strip that tells a payment keeps one rule of it.
    quiet: lerp(a.told, b.told, t),
    flow: travel,
    scan: p < plan.cross[0] ? [checked, .13, beam(checking)] : [matched, .13, beam(matching)],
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

// The texts of the story take the room they need on each screen, and the strip gives way
// once, for all four steps: it stands higher or lower, and is smaller only when it has to be,
// until it lies clear of every box. A cramped screen gets by with a narrower gap. `band` is
// the height kept free above the strip for the names of its sides: a strip that would have
// to be much smaller to keep them goes without (`named`). Null where no place is clear, and
// the story is then not told on the strip.
export function fitStory(aspect, boxes, band = 0, gaps = [.05, .02]) {
  const moments = STEPS.map(restAt);
  const drawn = (fit, band) => moments.flatMap(at => {
    const state = pose(at, aspect, 1, { story: fit });
    return outline(state.fold, state.pose, FULL, 4).filter(([x]) => Math.abs(x) < aspect + .1).flatMap(([x, y]) => band ? [[x, y], [x, y + band]] : [[x, y]]);
  });
  // The largest strip that some height leaves clear wins, and of those heights the nearest.
  const clear = (band, smallest) => {
    for (let scale = 1; scale > smallest; scale -= .06) for (const gap of gaps) {
      const points = drawn({ lift: 0, scale }, band);
      for (let k = 0; k <= 50; k++) {
        const lift = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .02;
        // Perspective moves the near side of the strip further, so confirm what looks clear.
        if (!meets(points, boxes, gap, lift) && !(lift && meets(drawn({ lift, scale }, band), boxes, gap / 2))) return { lift, scale, named: band > 0 };
      }
    }
    return null;
  };
  return band && clear(band, .8) || clear(0, .58);
}

// Between two poses the strip can cross a text on its way. So a text shows only from where
// the strip has left it to where the strip comes back. `index` is the step's, or -1 for the
// line before the first. The middle of a step is `fitStory`'s business; this tries its edges.
export function showing(index, aspect, clear, fits, boxes, gap = .015) {
  const tall = isTall(aspect), step = STEPS[index], [low, high] = intro(tall), rest = step ? restAt(step) : (low + high) / 2;
  const free = at => {
    if (step ? at > 1 || stepAt(at, tall) !== index : at < low || at > high) return false;
    const state = pose(at, aspect, clear, fits);
    return !meets(outline(state.fold, state.pose, FULL, 4), boxes, gap);
  };
  const edge = (at, way) => {
    if (free(at)) while (free(at + way)) at += way;
    else while ((at - rest) * way > 0 && !free(at)) at -= way;
    return at;
  };
  return [edge(step ? step.from + .02 : rest, -.005), edge(step ? step.to - .02 : rest, .005)];
}
