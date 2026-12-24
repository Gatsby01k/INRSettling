// The opening, written as poses the camera takes in a world that does not move: one strip,
// folded into the S of the mark, with day above it and night below. Its first bend is the
// border. Abroad, on the shelf before it, it is day; in India, on the shelf after it, evening
// has come. `at` is the scroll position from 0 (the whole S, payments crossing it) to 1 (one
// payment, matched). Scrolling takes the camera along the strip after one coin: the amount is
// cut and checked on the upper shelf, dollars become rupees over the edge, and the payment is
// delivered on the lower shelf. Pure data and arithmetic, so it can be tested without a browser.
import { EYE, LENGTH, MIDDLE as C, SAMPLES, clamp, ease, lerp, profile, through, trace } from './fold.js';
import { CROSSING, GAP, isTall, outline, payments, upright } from './folds.js';
export { isTall };

export const letter = (bar = .95, turn = 1.05) => profile([{ at: C - bar / 2 - turn, turn: 180, length: turn }, { at: C + bar / 2, turn: -180, length: turn }]);
export const LETTER = letter();
export const BORDER = CROSSING;
const STEEL = [-.7, 0], WARM = .14, COOL = .97;

// The story is this many screens of scrolling long; the keys below are written in screens.
// After it the camera pulls back from India to the whole planet (`AWAY`, in screens), where a
// corridor is picked, and the page goes on once `ALL` screens have gone by.
export const SCREENS = 5.8, AWAY = [5.72, 6.95], ALL = 7.75;
const t = screens => screens / SCREENS;

// `s` is the place on the strip the camera is on, and `x`, `y` where that place stands on the
// screen, in view units (half the height of the picture; on a wide screen `x` grows with it).
// `z` brings the strip nearer to the lens, `tilt` turns the picture, and `sky` is the height of
// the horizon: below the picture by day, above it by night.
const HERO = { s: BORDER, x: .22, y: .02, scale: 1.18, z: .4, yaw: .95, pitch: .45, tilt: 0, sky: -.3, sun: .1 };
const AMOUNT = { s: 2.44, x: 0, y: -.15, scale: 1.66, z: 0, yaw: .24, pitch: .84, tilt: 0, sky: -2.2, sun: 0 };
const CHECKS = { s: 4.17, x: -.01, y: -.05, scale: 1.36, z: 0, yaw: -.1, pitch: .82, tilt: 0, sky: -2, sun: 0 };
const EDGE = { s: BORDER, x: .5, y: .03, scale: 1.1, z: 2.3, yaw: 1.09, pitch: .38, tilt: .33, sky: .06, sun: .1 };
const INDIA = { s: 11.24, x: 0, y: -.18, scale: 1.37, z: 0, yaw: .26, pitch: .84, tilt: 0, sky: 2.4, sun: 0 };
const WIDE = [
  { at: 0, ...HERO }, { at: t(.04), ...HERO },
  { at: t(.62), s: 4.4, x: -.1, y: -.2, scale: 1.46, z: .2, yaw: .42, pitch: .76, tilt: 0, sky: -1.7, sun: .1 },
  { at: t(1.1), ...AMOUNT }, { at: t(1.85), ...AMOUNT },
  { at: t(2.12), ...CHECKS }, { at: t(2.88), ...CHECKS },
  { at: t(3.08), s: 6.2, x: .3, y: -.02, scale: 1.3, z: 1.1, yaw: .6, pitch: .6, tilt: .12, sky: -.9, sun: 0 },
  { at: t(3.3), ...EDGE }, { at: t(4.12), ...EDGE, sky: .14 },
  { at: t(4.36), s: 9.5, x: 1.42, y: -.12, scale: 1.24, z: 1, yaw: .66, pitch: .64, tilt: .16, sky: 1.5, sun: 0 },
  { at: t(4.62), ...INDIA }, { at: 1, ...INDIA },
];
const TALL = [
  { at: 0, s: BORDER, x: -.08, y: -.55, scale: .67, z: .5, yaw: .95, pitch: .45, tilt: 0, sky: -.66, sun: 0, grow: .35 },
  { at: t(.04), s: BORDER, x: -.08, y: -.55, scale: .67, z: .5, yaw: .95, pitch: .45, tilt: 0, sky: -.66, sun: 0, grow: .35 },
  { at: t(.62), s: 4.4, x: 0, y: -.24, scale: .78, z: .2, yaw: .42, pitch: .76, tilt: 0, sky: -1.7, sun: 0 },
  { at: t(1.1), s: 2.42, x: 0, y: -.08, scale: .76, z: 0, yaw: .2, pitch: .84, tilt: 0, sky: -2.2, sun: 0 },
  { at: t(1.85), s: 2.42, x: 0, y: -.08, scale: .76, z: 0, yaw: .2, pitch: .84, tilt: 0, sky: -2.2, sun: 0 },
  { at: t(2.12), s: 4.17, x: 0, y: -.04, scale: .64, z: 0, yaw: -.1, pitch: .84, tilt: 0, sky: -2, sun: 0 },
  { at: t(2.88), s: 4.17, x: 0, y: -.04, scale: .64, z: 0, yaw: -.1, pitch: .84, tilt: 0, sky: -2, sun: 0 },
  { at: t(3.08), s: 6.2, x: 0, y: -.02, scale: .62, z: 1, yaw: .6, pitch: .6, tilt: .1, sky: -.9, sun: 0 },
  { at: t(3.3), s: BORDER, x: -.02, y: .06, scale: .66, z: 1.6, yaw: 1.2, pitch: .38, tilt: .2, sky: .06, sun: 0, grow: .45 },
  { at: t(4.12), s: BORDER, x: -.02, y: .06, scale: .66, z: 1.6, yaw: 1.2, pitch: .38, tilt: .2, sky: .12, sun: 0, grow: .45 },
  { at: t(4.34), s: 10.4, x: 0, y: 0, scale: .62, z: .8, yaw: .7, pitch: .62, tilt: .1, sky: 1.5, sun: 0 },
  { at: t(4.54), s: 12.1, x: 0, y: -.02, scale: .74, z: 0, yaw: .24, pitch: .84, tilt: 0, sky: 2.4, sun: 0 },
  { at: 1, s: 12.1, x: 0, y: -.02, scale: .74, z: 0, yaw: .24, pitch: .84, tilt: 0, sky: 2.4, sun: 0 },
];

export const STEPS = [
  { key: 'instruction', from: t(1.03), to: t(1.93) },
  { key: 'preflight', from: t(1.97), to: t(2.95) },
  { key: 'settlement', from: t(3.2), to: t(4.2) },
  { key: 'reconciliation', from: t(4.48), to: 1, until: t(5.74) },
];
// What the payment does, and when. The coin's own way along the strip is written as keys: it
// waits on the upper shelf, comes to the edge, goes over it slowly and on to its place in India.
const HOME = 12.22, PLAN = {
  match: [t(4.95), t(5.3)], back: [12.9, 9],
  coin: [[0, 3.2], [t(2.02), 3.2], [t(2.72), 5.5], [t(2.95), 5.95], [t(3.26), 7.4], [t(3.62), 7.48], [t(3.94), 7.54], [t(4.16), 7.74], [t(4.4), 9.6], [t(4.68), HOME], [1, HOME]],
  timing: { brief: [-2, -1, t(.06), t(.46)], instruction: [t(.95), t(1.1), t(1.88), t(2.02)], preflight: [t(1.98), t(2.12), t(2.95), t(3.1)], payment: [t(4.28), t(4.4), 2, 3] },
};
// Where each record is cut: the place its last letter comes to, and its length. On the first
// screen the visitor's own words lie on the lower shelf, as far as the window shows it.
export const regions = tall => tall
  ? { brief: [10.2, 1.16], instruction: [1.86, 1.12], preflight: [3.51, 1.32], payment: [11.52, 1.16] }
  : { brief: [10.22, 1.74], instruction: [1.5, 1.42], preflight: [3.1, 2.14], payment: [10.16, 1.8] };
// The four checks stand in a row in the record, the first of them at its left.
export const checkAt = (tall, i) => { const [from, length] = regions(tall).preflight; return from + length * (1 - (i + .5) / 4); };

export const stepAt = progress => STEPS.findLastIndex(step => progress >= step.from - .004);
export const restAt = ({ key }) => ({ instruction: t(1.45), preflight: t(2.8), settlement: t(3.76), reconciliation: t(5.4) })[key];
export function showing(index) { const step = STEPS[index]; return step ? [step.from, step.until ?? step.to] : [t(.6), t(.99)]; }

const span = (p, from, to) => clamp((p - from) / (to - from));
const glide = u => u * u * (3 - 2 * u);
const STEP = LENGTH / (SAMPLES - 1), aimed = new Float32Array(SAMPLES * 12);
const COIN = PLAN.coin.map(([at, s]) => ({ at, s }));

// The payments that cross the S while nobody has scrolled. The first of them comes in from abroad
// as the page opens, stops on the edge, half dollar and half rupee, and every few seconds all of
// them move on by one place, so that one waits abroad, one is on the edge and one has arrived.
// `before` is how far short of the edge the first still is, in places.
export const BEAT = 5.6;
const crossing = (clock, size, before) => payments(clock, { beat: BEAT, size, before, lean: .42 });

export function pose(progress, aspect, fits = {}, clock = 0, arrival = 1) {
  const tall = isTall(aspect), keys = tall ? TALL : WIDE, p = clamp(progress), away = ease(clamp((progress - t(5.7)) / t(.2))), mix = name => through(keys, key => key[name] ?? 0, p);
  // In India the payment comes to rest beside its amount, or past it where only that has room.
  const at = through(COIN, key => key.s === HOME && tall ? HOME + 1.2 : key.s, p);
  // The same length of strip stays in view on any screen shape.
  const wide = tall ? aspect / .4622 : aspect / 1.6, fit = tall ? clamp(wide, .8, 1.9) : clamp(wide, .8, 1.5);
  const near_ = 1 - span(p, t(.1), t(.6));
  const placed = { anchor: .5, yaw: mix('yaw'), pitch: mix('pitch'), tilt: mix('tilt'), z: mix('z'), x: 0, y: 0, scale: through(keys, key => key.scale * lerp(1, fit, tall ? key.grow ?? 1 : .8), p) };
  // Put the place the camera is on where the key says, as the lens sees it.
  const s = mix('s'), frames = trace(LETTER, placed, aimed), o = Math.round(clamp(s / STEP, 0, SAMPLES - 1)) * 4, near = EYE / (EYE - frames[o + 2]);
  // Where a phone's first text comes down low, the payment waits to the right of it.
  const aside = (fits.low ?? 0) * near_, [right, down] = fits.clear ?? [0, 0];
  placed.x = (mix('x') * wide + 1.15 * aside + right * near_) / near - frames[o]; placed.y = (mix('y') - down * near_ - (tall ? .16 * clamp(wide - 1) * near_ + .2 * aside : 0)) / near - frames[o + 1];

  const matching = span(p, ...PLAN.match), matched = lerp(...PLAN.back, glide(matching));
  const beam = share => share > 0 && share < 1 ? Math.sqrt(Math.sin(Math.PI * share)) * .5 : 0;
  let record = { mix: 0 };
  for (const [key, [from, length]] of Object.entries(regions(tall))) {
    const [rise, full, fall, gone] = PLAN.timing[key], amount = ease(span(p, rise, full)) * (1 - ease(span(p, fall, gone)));
    if (amount > record.mix) record = { key, at: from, length, mix: amount * (1 - away) };
  }
  // On the first screen the strip is settled as far as India goes. The story starts from bare
  // steel on the upper shelf, warms behind the payment as it goes through its checks, and turns
  // teal the moment the payment touches the border.
  const told = ease(span(p, t(.22), t(.8))), arrive = span(p, t(.86), t(1.12)), begun = p >= t(2);
  const come = glide(clamp(arrival / .72)), lead = BORDER - GAP * (1 - come), fell = glide(clamp((arrival - .2) / .8)), spread = glide(clamp((arrival - .56) / .44));
  return {
    fold: LETTER, pose: placed,
    heat: STEEL,
    warm: [arrival < 1 ? Math.min(BORDER, lead + .3 * come) : begun ? Math.min(BORDER, at - .04 + .32 * glide(clamp((at - 6.4) / .8))) : BORDER, begun ? .05 + .09 * clamp((at - 6) / 1.5) : WARM, begun ? 1 : 1 - told],
    cool: [BORDER, arrival < 1 ? BORDER + (LENGTH - BORDER) * spread : p < t(2) ? LENGTH : BORDER + 9 * ease(span(at, 7.36, 7.5)), COOL, 1],
    border: [BORDER, 1, 1], split: BORDER,
    sky: { y: lerp(-2.1, mix('sky') - (fits.dusk ?? 0) * near_, fell), bend: 6, soft: .42, sun: mix('sun') * wide }, eve: 1,
    turned: 0, record, side: -1, flow: 0, quiet: 0,
    reveal: [at - .2, 1, record.key === 'payment' ? 1 - span(p, t(4.56), t(4.66)) : 0],
    later: p < PLAN.match[0] ? 1e3 : matched,
    scan: [matched, .13, beam(matching)],
    // On a phone the text of the crossing stands where the lower shelf would come, and on a
    // squarer window the steps do: there the shelf is not lit before the payment gets there.
    dim: [8.75, .75, (tall ? 1 : 1 - span(aspect, 1.4, 1.56)) * span(p, t(2.9), t(3.15)) * (1 - span(p, t(4.12), t(4.34)))],
    coin: p < t(.84) ? crossing(clock, 1 - ease(span(p, t(.2), t(.7))), 1 - come) : { at, side: -1, size: ease(span(p, t(.86), t(.98))), lift: .32 * (1 - arrive * arrive), turn: upright(at) },
    at, night: 0,
  };
}

// The first screen's words come first: where they reach the strip, it makes way to the right and
// down, by as little as it can (`clear`). On an upright screen it lies under them, and moves aside
// as far as they come down (`low`).
const meets = (points, boxes, gap) => points.some(([x, y]) => boxes.some(box => x > box.left - gap && x < box.right + gap && y > box.bottom - gap && y < box.top + gap));
const FULL = [-1, -.5, 0, .5, 1];
export function fitHero(aspect, boxes, gap = .06) {
  if (isTall(aspect)) return { clear: [0, 0], low: Math.max(0, -.232 - Math.min(...boxes.map(box => box.bottom))) };
  let best = [.6, .3], least = 1;
  for (let right = 0; right <= .6; right += .04) for (let down = 0; down <= .3; down += .03) {
    const cost = right + 1.6 * down;
    if (cost >= least) continue;
    const state = pose(0, aspect, { clear: [right, down] });
    if (!meets(outline(state.fold, state.pose, FULL, 4), boxes, gap)) { least = cost; best = [right, down]; }
  }
  return { clear: best, low: 0 };
}
