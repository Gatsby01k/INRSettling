// "See a settlement" on the planet: day abroad on the left, night over India on the right, and
// the evening between them, which is the border. One coin carries the payment along the strip, in
// time with the show the dialog plays, and the planet turns with it, so that the part of the
// record being written is always the part of the strip in the middle of the window:
//   dropped abroad, the coin is carried towards the evening and the instruction is cut behind it;
//   a light runs along the record and stops at the coin, which is held where the evening begins
//   while the supplier invoice is missing, with the border lit across the strip; once the
//   invoice is attached the light runs again and the steel behind the coin warms; the coin is
//   carried over the border, turning from the sender's six-sided coin into a rupee, and comes
//   down in India, where the lights answer it; matching the delivery to the invoice runs back
//   along the strip and leaves it teal from end to end.
import { EYE, LENGTH, clamp, ease, lerp, through } from './fold.js';
import { DOWN, RING, WIDER, WRAP, above, angleOf, beside, ground, over, posed } from './orbit.js';
import { dot } from './camera.js';
import { drawEarth } from './earth.js';
import { pin } from './roads.js';
import { createStage } from './stage.js';
import { drawRecord } from './surface.js';

const STEEL = [-.7, 0], WARM = .14, COOL = .97;
const span = (t, [from, to]) => clamp((t - from) / (to - from));
const beam = share => share > 0 && share < 1 ? Math.sqrt(Math.sin(Math.PI * share)) * .5 : 0;

// The road runs to India from the west. `EVENING` is how far from India the border lies on it,
// and `WIDTH` how wide the strip is on a planet of radius one.
const WAY = -.95, EVENING = .52, WIDTH = .5 * WIDER * WRAP / LENGTH;

// Where on the strip the coin starts, waits and comes home. A record is only seen behind the coin
// that carries it, so each side's lettering ends short of where the coin stops. An upright
// window sees less of the strip at once, and the instruction is shorter there. In strip units.
export const isUpright = aspect => aspect < 1;
export function places(aspect) {
  const tall = isUpright(aspect), edge = over(EVENING), home = DOWN, rest = edge - .26, start = edge - (tall ? 2.2 : 2.85);
  return { edge, start, rest, home, abroad: [start - .1, rest - .3], india: [edge + (tall ? .45 : .2), home - .3] };
}

// The two records the strip carries: the instruction abroad, written as the sender groups the
// amount, and the delivery in India, read in lakh, first delivered and then matched.
export function records({ abroad, india }, { sent, received }) {
  const from = abroad[0] - .05, length = india[1] + .05 - from, at = x => (x - from) / length, room = ([a, b]) => (b - a) / length;
  const status = text => [{ text: sent, icon: 'rupee', at: at(abroad[0]), line: .5, size: .34, room: room(abroad) }, { text: received, icon: 'rupee', at: at(india[0]), line: .44, size: .3, room: room(india) },
    { text, ...(text === 'MATCHED' ? { icon: 'seal' } : {}), at: at(india[0]), line: .8, size: .095, track: .12, room: room(india) }];
  return { from, length, front: status('DELIVERED'), later: status('MATCHED') };
}

// The camera stands south of the road and looks at one place on it, `s`: `band` is how wide the
// strip is seen there, `y` how high in the window, and `lean` how the road slopes down to India.
// Its horizon lies just under the header (`top`), which settles how far to the south it stands.
const crest = ({ y, z, r }) => EYE * Math.tan(Math.atan2(y, EYE - z) + Math.asin(Math.min(.99, r / Math.hypot(y, EYE - z))));
function seat({ s, band, lean, y, top }) {
  const at = angleOf(s), r = band / WIDTH;
  const stand = tilt => {
    const turn = beside(WAY, at, tilt, lean), [px, py, pz] = turn.map(row => dot(row, above(WAY, at)));
    return { x: -px * r, y: y - py * r, z: -pz * r, r, turn, way: WAY };
  };
  let near = .02, far = 1.35;
  for (let i = 0; i < 13; i++) { const tilt = (near + far) / 2; if (crest(stand(tilt)) > top) near = tilt; else far = tilt; }
  return stand(far);
}
// Where a place on the strip is seen from there.
function seen(view, s) {
  const [px, py, pz] = view.turn.map(row => dot(row, above(WAY, angleOf(s)))), k = EYE / (EYE - view.z - pz * view.r);
  return [(view.x + px * view.r) * k, (view.y + py * view.r) * k];
}
// The best of a run of values from one that fits towards one that may not.
function reach(from, to, fits) {
  if (fits(to)) return to;
  for (let i = 0; i < 8; i++) { const middle = (from + to) / 2; if (fits(middle)) from = middle; else to = middle; }
  return from;
}

// The camera's way through the show, worked out once for a window of this shape. `room` is what
// the header and the record leave free, in view units: from `bottom` to `top`, and as far as
// `right` where the record stands beside the planet. It is as near as it can be: while the
// payment comes down, India is seen over the record; at the end both amounts are in the window
// too, and there is always room for the places' names between the strip and the horizon.
export function stations(aspect, { top: header, bottom, right = aspect, name = .1 }, beats, spot = places(aspect)) {
  const { edge, start, rest, home, abroad: [from] } = spot, tall = isUpright(aspect), high = header - bottom, top = header - .045 * high, y = lerp(bottom, header, .46);
  const wide = tall ? Math.min(high * .285, aspect * .36) : Math.min(high * .42, clamp(high * .3, aspect * .168, aspect * .2));
  const [abroad, border, india] = tall ? [start + .72, rest - .8, home - .76] : [start + 1.5, edge - .3, home - 1];
  // A station with India in it stands as high as keeps the coin there clear of the record.
  const land = station => {
    for (let i = 0; i < 6; i++) { const up = bottom + .56 * station.band - seen(seat(station), home)[1]; if (up <= .001) break; station.y += up; }
    return station;
  };
  const clear = station => {
    const view = seat(station);
    for (let s = from; s < home; s += .3) if (top - seen(view, s)[1] < .5 * station.band + name + .06 * high) return false;
    return true;
  };
  const down = { s: india, lean: .27, top };
  down.band = reach(high * .16, wide, band => clear(land({ ...down, y, band })));
  // At the end the first amount stands at the left edge and India as far to the right as it comes.
  const last = { lean: .19, top }, centre = band => reach(start + .5, home - .9, s => seen(seat({ ...last, s, band, y }), from)[0] > -.91 * aspect);
  last.band = reach(high * .14, wide, band => { const view = land({ ...last, s: centre(band), band, y }); return seen(seat(view), home)[0] < Math.min(.87 * aspect, right - .3 * band - .03) && clear(view); });
  last.s = centre(last.band);
  const held = { s: border + .12, lean: .23, y, top };
  return [
    { at: 0, s: abroad - .7, band: wide * .84, lean: .16, y, top }, { at: beats.write[0] + .6, s: abroad, band: wide, lean: .18, y, top },
    { at: beats.write[1] + .5, s: border, band: wide, lean: .22, y, top }, { at: beats.hold[0], s: border, band: wide, lean: .22, y, top },
    { at: beats.hold[1], band: wide * 1.09, ...held }, { at: beats.cross[0], band: wide * 1.05, ...held },
    ...[beats.cross[1] + .1, beats.match[0] + .2].map(at => land({ at, y, ...down })), ...[beats.end - .1, beats.end].map(at => land({ at, y, ...last })),
  ];
}
const camera = (keys, t) => Object.fromEntries(['s', 'band', 'lean', 'y', 'top'].map(name => [name, through(keys, key => key[name], t)]));

// What the payment has come to at second `t`.
export function moment(t, spot, beats) {
  const { edge, start, rest, home } = spot;
  const drop = span(t, beats.drop), carry = ease(span(t, beats.write)), crossing = ease(span(t, beats.cross));
  // Where the check finds the invoice missing, the coin is knocked back from the border and
  // settles where it stood.
  const knock = t >= beats.hold[0] ? Math.min(1, (t - beats.hold[0]) / .7) : 0;
  const recoil = knock > 0 && knock < 1 ? .09 * Math.sin(knock * Math.PI * 2.5) * (1 - knock) ** 2 : 0;
  const at = t < beats.cross[0] ? lerp(start, rest, carry) - recoil : lerp(rest, home, crossing);
  // Over the border the coin rises a little off the metal, and it lies down again in India.
  const coin = { at, side: -1, upright: 1, size: 1.18 * ease(drop), lift: .32 * (1 - drop * drop) + .12 * Math.sin(Math.PI * clamp((at - rest) / 1.1)) };

  // The checks: the first stops at the coin and waits there while the invoice is missing, the
  // second runs the length of the record and warms it, and the match runs back from home.
  const front = rest + .1;
  let scan = [start, .13, 0];
  if (t >= beats.check[0] && t < beats.hold[0]) { const s = span(t, beats.check); scan = [lerp(start - .2, front, ease(s)), .13, s < .5 ? beam(s) : .5]; }
  else if (t >= beats.hold[0] && t < beats.attach[1]) scan = [front, .13, (.36 + .14 * Math.cos((t - beats.hold[0]) * Math.PI * 1.6)) * (1 - span(t, beats.attach))];
  else if (t >= beats.ready[0] && t < beats.ready[1]) { const s = span(t, beats.ready); scan = [lerp(start - .2, front, ease(s)), .13, beam(s)]; }
  else if (t >= beats.match[0] && t < beats.match[1]) { const s = span(t, beats.match); scan = [lerp(home + .2, start - 3.8, ease(s)), .13, beam(s)]; }

  const warmed = t < beats.ready[0] ? null : t < beats.cross[0] ? lerp(start - .2, front, ease(span(t, beats.ready))) : edge;
  const matched = lerp(home + .2, start - 3.8, ease(span(t, beats.match)));
  const crossed = t >= beats.cross[0], reached = coin.at >= home - .01 ? home + 9 : Math.max(edge, at);
  // Held, the border burns across the strip; with the invoice attached it goes out.
  const held = t >= beats.hold[0] && t < beats.attach[1] ? Math.min(1, (t - beats.hold[0]) / .16) * (1 - ease(span(t, beats.attach))) * (.8 + .2 * Math.cos((t - beats.hold[0]) * Math.PI * 1.6)) : 0;
  // The lights of India answer a payment that has come down, in a ring that runs out from it.
  const landed = t - beats.cross[1] + .25;
  return {
    heat: STEEL,
    warm: warmed === null ? [0, WARM, 0] : [warmed, WARM, 1],
    cool: crossed ? [Math.min(edge, matched), reached, COOL, 1] : [0, 0, COOL, 0],
    border: [edge, 1, 1], gate: [edge, held], later: t < beats.match[0] ? 1e3 : matched,
    // What the strip throws back on the ground: saffron as far as it is warm, teal where the
    // payment has been.
    lent: [warmed === null ? 0 : ease(span(t, beats.ready)), crossed ? angleOf(Math.min(reached, home)) : 9],
    ring: landed > 0 ? [.04 + .34 * (1 - Math.exp(-landed * 1.1)), Math.exp(-landed * .8) * clamp(landed * 6), 1 - Math.exp(-landed * 1.4)] : [0, 0, 0],
    scan, coin, reveal: [at - .2, 1, 1],
  };
}

// The picture at second `t`, in a window of this shape with that room in it.
export function picture(t, aspect, room, beats, spot = places(aspect), keys = stations(aspect, room, beats, spot)) {
  const pose = posed(seat(camera(keys, t))), { lent, ring, ...now } = moment(t, spot, beats);
  return {
    ...now, fold: RING, pose, split: spot.edge, side: -1, turned: 1, quiet: 1, calm: 1, flow: 0, night: 0, eve: 1,
    globe: { ...ground(pose, { way: WAY, far: 2.2, border: EVENING, show: 1 }), lent, ring },
    lead: [spot.start - 2.4, 1.2], dim: [DOWN + .66, .4, 1], sky: { y: 2.4, bend: 6, soft: .42, sun: 0 }, stars: 1,
  };
}

// A task of its own, so the work before it and after it never shares a frame.
const pause = () => new Promise(resolve => setTimeout(resolve, 0));
const frames = count => new Promise(resolve => { const next = () => (count-- > 0 ? requestAnimationFrame(next) : resolve()); next(); });

// `room` measures what the page leaves to the strip and `labels` holds the names that stand on
// the planet, which `named` tells to show.
export async function tourStrip({ canvas, labels, room, named, beats, clock, playing, amounts }) {
  let spot = null, keys = null, free = null, made = null, stage = null, cutFor = '', cutting = null;
  // The record is cut for the window's size in a task of its own and never inside a frame: cut in
  // the frame that first shows it, it held that frame for a quarter of a second in Safari, just as
  // the coin was dropped. Until a new cut is ready the last one is drawn.
  function cut(width, height) {
    const size = `${Math.round(width)}x${Math.round(height)}`;
    if (size === cutFor) return Promise.resolve();
    if (cutting?.size === size) return cutting.done;
    const job = { size };
    cutting = job;
    job.done = (async () => {
      const next = records(places(width / height), amounts()), resolution = Math.min(4096, Math.max(2560, Math.round(width * 2.2)));
      await pause();
      if (cutting !== job) return;
      const written = drawRecord(next.front, { later: next.later, length: next.length, resolution });
      await pause();
      if (cutting !== job) return;
      stage.metal.setRecord('settlement', written);
      made = next; cutFor = size; cutting = null;
      stage.run.wake();
    })();
    return job.done;
  }
  stage = await createStage({
    canvas, limit: 2.6e6, sharp: 1.5,
    frame({ clock: time, still, resized, aspect, height, width }) {
      if (resized || !spot) { free = room(aspect, height); spot = places(aspect); keys = stations(aspect, free, beats, spot); }
      if (stage) cut(width, height);
      const t = still ? beats.end : clock(), state = picture(t, aspect, null, beats, spot, keys);
      pin(labels, state, { border: angleOf(spot.edge), far: angleOf((spot.start + spot.rest) / 2 - .1) }, named(t), aspect, height, { above: true, end: (free.right + aspect) / 2 * height });
      return { ...state, told: free.told, clock: time, record: made ? { key: 'settlement', at: made.from, length: made.length, mix: 1 } : { mix: 0 }, busy: !still && playing() };
    },
  });
  if (!stage) return null;
  stage.metal.setEarth(drawEarth(Math.min(screen.width, screen.height) < 700 ? 1536 : 2048));
  stage.run.wake();
  return {
    ...stage,
    // Everything the first frame of the show needs: the record cut and one picture drawn with it,
    // which makes the browser ready every program and texture it draws with.
    async prime() {
      const { width, height } = canvas.getBoundingClientRect();
      if (width && height) await cut(width, height);
      stage.run.wake();
      await frames(2);
    },
    recut() { cutFor = ''; cutting = null; const { width, height } = canvas.getBoundingClientRect(); if (width && height) cut(width, height); },
  };
}
