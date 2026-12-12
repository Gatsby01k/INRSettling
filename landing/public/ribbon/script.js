// The opening, written as poses the strip passes through. `at` is the scroll position
// from 0 (the S of the mark) to 1 (the S again, settled). Pure data and arithmetic, so
// it can be tested without a browser.
import { MIDDLE as C, blend, clamp, ease, emptyFold, lerp, profile } from './fold.js';
import { outline } from './folds.js';

export const letter = (bar = .95, turn = 1.05) => profile([{ at: C - bar / 2 - turn, turn: 180, length: turn }, { at: C + bar / 2, turn: -180, length: turn }]);
const swell = (at, rise, length) => [{ at, turn: rise, length }, { turn: -rise * 2, length: length * 1.25 }, { turn: rise, length }];

const HALF = Math.PI / 2;
const FOLDS = {
  letter: letter(),
  open: blend(letter(), profile([]), .34),
  line: profile([{ at: C - 2.3, turn: -13, length: 2 }, { at: C + .3, turn: 13, length: 2 }]),
  wave: profile([...swell(C - 2.66, -30, .8), ...swell(C - .04, -30, .8)]),
  twist: profile([{ at: C - 2.6, turn: 10, length: 1.6 }, { at: C + 1, turn: -10, length: 1.6 }], [{ at: C - .82, turn: 180, length: 1.45 }]),
};

// `heat` is [level, slope]: how far along the colour ramp the middle of the strip is, and
// how quickly it changes along the strip. Below zero is bare steel; one is settled teal.
const WIDE = [
  { at: 0, fold: 'letter', yaw: .62, pitch: .62, x: .72, y: -.2, scale: 1, heat: [.352, .227], speed: 1 },
  { at: .11, fold: 'letter', yaw: .60, pitch: .63, x: .84, y: -.2, scale: 1, heat: [.352, .227], speed: 1 },
  { at: .165, fold: 'open', yaw: .50, pitch: .74, x: .98, y: -.14, scale: 1, heat: [.12, .2], speed: 1 },
  { at: .25, fold: 'line', yaw: .24, pitch: 1.04, x: .06, y: -.13, scale: 1.04, heat: [-.7, .06], speed: .2 },
  { at: .38, fold: 'line', yaw: .20, pitch: 1.04, x: 0, y: -.13, scale: 1.04, heat: [-.5, -.06], speed: 0 },
  { at: .46, fold: 'wave', yaw: .16, pitch: .88, x: 0, y: -.10, scale: 1.02, heat: [-.26, -.07], speed: 0 },
  { at: .60, fold: 'wave', yaw: .20, pitch: .86, x: 0, y: -.10, scale: 1.02, heat: [.19, -.02], speed: 0 },
  // Half the twist sits either side of the middle, so the middle itself turns edge-on.
  { at: .69, fold: 'twist', yaw: .18, pitch: 1.0 - HALF, x: 0, y: -.13, scale: 1.04, heat: [.40, .2], speed: 0 },
  { at: .78, fold: 'twist', yaw: .12, pitch: 1.0 - HALF, x: 0, y: -.13, scale: 1.04, heat: [.66, .22], speed: 0 },
  { at: .82, fold: 'line', yaw: .28, pitch: 1.0, x: .1, y: -.13, scale: 1.04, heat: [.94, .1], speed: .3 },
  { at: .905, fold: 'letter', yaw: .60, pitch: .60, x: .70, y: -.10, scale: 1.04, heat: [.97, .10], speed: .5 },
  { at: 1, fold: 'letter', yaw: .64, pitch: .58, x: .70, y: -.08, scale: 1.04, heat: [.97, .10], speed: .5 },
];
// On a tall screen the copy sits above and the strip keeps to the lower half.
// Unfolding and folding back both swing the strip through the space the copy uses, so there
// both happen between two texts.
const SOONER = { .11: .12, .25: .212, .78: .745, .82: .785, .905: .885 };
const TALL = WIDE.map(key => ({ ...key, at: SOONER[key.at] ?? key.at })).map(key => ['letter', 'open'].includes(key.fold)
  // Stay under the copy until it has scrolled away.
  ? { ...key, x: key.at > .5 ? .05 : key.at > .1 ? .12 : .06, y: key.at > .5 ? -.30 : key.at > .15 ? -.66 : key.at > .1 ? -.6 : -.50, scale: .5 }
  : { ...key, y: -.17, scale: .58 });
const OWNER = { line: 'instruction', wave: 'preflight', twist: 'settlement', letter: 'reconciliation' };
for (const key of [...WIDE, ...TALL]) {
  key.profile = FOLDS[key.fold];
  // The step whose text this pose has to stay clear of. The hero is not one of them.
  key.step = key.at < .2 ? '' : key.at > .75 && key.fold === 'line' ? 'settlement' : OWNER[key.fold];
}

// The steps' share of the scroll, and when each one's lettering is cut into the strip.
// Regions are in strip units; a narrow screen shows a shorter length of it.
export const STEPS = [
  { key: 'instruction', from: .245, tall: .264, to: .405 },
  { key: 'preflight', from: .42, to: .625 },
  { key: 'settlement', from: .645, to: .815 },
  { key: 'reconciliation', from: .86, to: 1 },
];
const TIMING = { instruction: [.20, .255, .385, .42], preflight: [.43, .47, .61, .64], settlement: [.655, .69, .775, .80], reconciliation: [.88, .93, 2, 3] };
const TALL_TIMING = { ...TIMING, instruction: [.236, .28, .385, .42], settlement: [.655, .69, .74, .768] };
export const regions = tall => ({
  instruction: tall ? [C - .74, 1.48] : [C - 1.4, 2.8],
  preflight: tall ? [C - 1.9, 4.4] : [C - 1.43, 2.86],
  settlement: tall ? [C - .86, 1.72] : [C - 1.4, 2.8],
  reconciliation: tall ? [C + 1.5, 1.5] : [C + 1.42, 2.52],
});

// -1 is before the first step, -2 the moment the strip has the screen to itself to fold back.
export const stepAt = (progress, tall = false) => progress > (tall ? .785 : .818) && progress < (tall ? .874 : .9) ? -2 : STEPS.findLastIndex(step => progress >= (tall && step.tall || step.from) - .012);
export const isTall = aspect => aspect <= 1.02;
// The line between the hero and the first step shows between these two positions.
const intro = tall => tall ? [.19, .25] : [.105, .188];
// Where the page rests when a step is asked for.
export const restAt = ({ key, from, to }) => key === 'reconciliation' ? .975 : (from + to) / 2;

const scratch = emptyFold(), AS_DRAWN = { lift: 0, scale: 1 };
// `clear` is the height, in view units, that the hero copy ends at. The letter stays below it.
// `fits` holds what `fitStep` found for each step and `fitHero` for the hero.
export function pose(progress, aspect, clear = 1, fits = {}) {
  const tall = isTall(aspect), keys = tall ? TALL : WIDE, p = clamp(progress);
  let k = 1; while (k < keys.length - 1 && keys[k].at < p) k++;
  const a = keys[k - 1], b = keys[k], t = ease((p - a.at) / (b.at - a.at)), mix = name => lerp(a[name], b[name], t);
  const letters = lerp(a.fold === 'letter', b.fold === 'letter', t);
  // The same length of strip stays in view on any screen shape; the S grows more slowly.
  const fit = tall ? clamp(aspect / .5, .72, 1.9) : clamp(aspect / 1.6, .72, 1.5);
  const inset = tall ? 0 : (aspect - 1.6) * .45 * letters;
  let record = { mix: 0 };
  for (const [key, [at, length]] of Object.entries(regions(tall))) {
    const [rise, full, fall, gone] = (tall ? TALL_TIMING : TIMING)[key], amount = ease((p - rise) / (full - rise)) * (1 - ease((p - fall) / (gone - fall)));
    // Tall screens cannot show four requirements at once, so the strip carries them past.
    const slide = tall && key === 'preflight' ? lerp(.78, -1.62, clamp((p - .455) / .15)) : 0;
    if (amount > record.mix) record = { key, at: at + slide, length, mix: amount };
  }
  const fitted = name => lerp((fits[a.step] ?? AS_DRAWN)[name], (fits[b.step] ?? AS_DRAWN)[name], t);
  const scale = mix('scale') * lerp(fit, lerp(1, fit, .55), letters) * fitted('scale');
  const opening = lerp(a.at < .15, b.at < .15, t), reach = tall ? -.545 : .245;
  const lowered = Math.min(0, clear + reach * scale - mix('y')) * opening;
  return {
    fold: blend(a.profile, b.profile, t, scratch),
    pose: { yaw: mix('yaw'), pitch: mix('pitch'), x: mix('x') + inset + (fits.hero ?? 0) * opening, y: mix('y') + lowered + fitted('lift'), scale },
    heat: [lerp(a.heat[0], b.heat[0], t), lerp(a.heat[1], b.heat[1], t)],
    record,
    // The underside reads upright only while the strip is twisted rather than folded.
    turned: p > .625 && p < (tall ? .77 : .835) ? 1 : 0,
    speed: mix('speed'),
    scan: [lerp(C - 2.2, C + 2.2, clamp((p - .455) / .15)), .13, p > .45 && p < .61 ? Math.sin(Math.PI * clamp((p - .45) / .16)) * .5 : 0],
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

// The text of a step takes the room it needs on each screen, and the strip gives way: it
// slides up or down, and shrinks only when it has to, until it lies clear of every box.
// A cramped screen gets by with a narrower gap.
export function fitStep(step, aspect, boxes, gaps = [.05, .02]) {
  const moments = step.key === 'reconciliation' ? [restAt(step)] : [step.from + .02, restAt(step), step.to - .02];
  const drawn = fit => moments.flatMap(at => {
    const state = pose(at, aspect, 1, { [step.key]: fit });
    return outline(state.fold, state.pose, FULL, 4).filter(([x]) => Math.abs(x) < aspect + .1);
  });
  let best = null, least = Infinity;
  for (const gap of gaps) {
    for (let scale = 1; scale > .58; scale -= .06) {
      const points = drawn({ lift: 0, scale });
      for (let k = 0; k <= 50; k++) {
        const lift = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .02, cost = Math.abs(lift) + (1 - scale) * 1.5;
        if (cost >= least) break;
        // Perspective moves the near side of the strip further, so confirm what looks clear.
        if (meets(points, boxes, gap, lift) || lift && meets(drawn({ lift, scale }), boxes, gap / 2)) continue;
        least = cost; best = { lift, scale };
      }
    }
    if (best) return best;
  }
  return AS_DRAWN;
}

// Between two poses the strip can cross a text on its way. So a text shows only from where
// the strip has left it to where the strip comes back. `index` is the step's, or -1 for the
// line before the first. The middle of a step is `fitStep`'s business; this tries its edges.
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
