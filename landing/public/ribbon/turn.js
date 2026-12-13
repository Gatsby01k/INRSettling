// A strip that turns over. Whatever comes next is cut into the hidden face, then a half
// twist runs along the strip and leaves that face showing.
import { MIDDLE as C, SAMPLES, LENGTH, clamp, ease, emptyFold, lerp } from './fold.js';
import { BORDER, COOL, FOLDS, TURN, TURNED, WARM, outline, place, refold, turnsAt } from './folds.js';
import { createStage, nameSides } from './stage.js';
import { drawRecord } from './surface.js';
import { COINS } from '../marks.js';

const base = FOLDS.corridor, step = LENGTH / (SAMPLES - 1), width = 1.5;

// The more of its length a canvas shows, the higher the strip's ends rise. So the wave gets
// flatter on a wide one, just enough for the strip to stay below `top`.
export function calm(pose, aspect, top) {
  for (let share = 1; share > 0; share -= .05) {
    const points = outline({ ...base.profile, bend: base.profile.bend.map(value => value * share) }, pose, [-1, 1], 4);
    if (points.every(([x, y]) => Math.abs(x) > aspect || y < top)) return share;
  }
  return 0;
}
// How a canvas of this shape shows the strip. `headroom` is the part of it kept free above.
export function frameStrip(aspect, { spread = .68, most = 2.55, headroom = 0 } = {}) {
  const scale = clamp(aspect / (1 - headroom) * spread, 1.5, most) * (1 - headroom);
  const pose = { ...base.at, y: base.at.y * (1 - headroom) - headroom, scale };
  return { pose, reach: aspect / scale, wave: calm(pose, aspect, .97 - headroom * 2) };
}

// `faces` holds what each side says. `marks` turns one of them into lettering, `heat` into
// colour and `trade` into whether it is delivered in rupees (1) or funded in them (0), given
// half the length of strip they have. That is the length in view, or the part
// of it `share` returns for a canvas of this width in pixels. With `from`, the strip first
// unfolds out of that shape, for which it needs the headroom.
export async function turningStrip({ canvas, faces, marks, heat, trade = () => 1, share = () => 1, spread, most, from, headroom = 0, resolution = 2048, ...options }) {
  const wave = emptyFold(), out = emptyFold();
  let side = 0, turns = 0, progress = 1, view = null, cut = true, stage = null, colour = null, queued = null;
  let arrival = from ? 0 : 1;
  const turnTo = next => {
    // A turn in progress finishes first, a little faster, and only the latest request is kept.
    if (progress < 1 && stage) { queued = next; return; }
    queued = null;
    if (JSON.stringify(next) === JSON.stringify(faces[side])) return;
    if (stage) { turns++; side = 1 - side; progress = 0; }
    faces[side] = next; cut = true;
    stage?.run.wake();
  };
  stage = await createStage({
    canvas, limit: 2.4e6, ...options,
    frame({ clock, step: passed, still, resized, aspect, width: pixels }) {
      if (resized || !view) {
        view = frameStrip(aspect, { spread, most, headroom }); cut = true;
        view.said = view.reach * share(pixels);
      }
      const span = view.said * 1.74;
      if (cut) {
        cut = false;
        stage?.metal.setRecord('pair', drawRecord(marks(faces[0]), { under: marks(faces[1]), length: span, resolution }));
      }
      progress = still ? 1 : Math.min(1, progress + passed / (queued ? .7 : 1.25));
      if (queued && progress === 1) turnTo(queued);
      arrival = still ? 1 : Math.min(1, arrival + passed / 2.1);
      const goal = heat(faces[side], view.said);
      colour = !colour || still ? goal : colour.map((value, i) => value + (goal[i] - value) * (1 - Math.exp(-passed * 5)));
      const warming = colour.some((value, i) => Math.abs(value - goal[i]) > .002);

      // The twist starts beyond one edge of the view and ends beyond the other.
      const far = view.reach + width, at = C + lerp(-far, far, progress < 1 ? ease(progress) : 1);
      let turned = 0, middle = 0;
      for (let i = 0; i < SAMPLES; i++) {
        const s = i * step, t = (s - at) / width + .5, bell = t > 0 && t < 1 ? ease(t / .5) * ease((1 - t) / .5) : 0;
        wave.roll[i] = bell;
        turned += bell * step;
      }
      let passedTurn = 0;
      for (let i = 0; i < SAMPLES; i++) {
        const share = turned ? wave.roll[i] / turned : 0, before = passedTurn;
        passedTurn += share * step;
        const angle = Math.PI * (turns - (turned ? (before + passedTurn) / 2 : i * step < at ? 0 : 1));
        if (Math.abs(i * step - C) <= step / 2) middle = angle;
        wave.bend[i] = base.profile.bend[i] * view.wave * Math.cos(angle);
        wave.roll[i] = -Math.PI * share;
      }
      let state = { fold: wave, pose: { ...view.pose, bank: middle }, heat: colour };
      if (arrival < 1) {
        const pose = place(from, aspect);
        state = refold({ fold: from.profile, pose: { ...pose, y: pose.y - headroom }, heat: from.heat }, state, ease(arrival), out);
      }
      return {
        ...state, clock, flow: 0, turned: 1, calm: 1, trade: faces.map(face => trade(face)), busy: progress < 1 || arrival < 1 || warming,
        record: { key: 'pair', at: C - view.said * .86, length: span, mix: ease(arrival * 2 - 1) },
      };
    },
  });
  cut = true; stage?.run.wake();
  return stage && { ...stage, turnTo };
}

// How a stage of this shape shows the corridor strip: level, with the border in the middle
// and two units of it in view on either side wherever the stage allows, and tilted back less
// than a smaller strip is, so that lettering this large does not lean. `room` is the length
// of strip each side has for its sign and code, clear of the turn and of the stage's edge,
// `reach` how far from the border the middle of that lies and `far` how far off a pair waits
// so that none of it shows, all in strip units. `edge` is where the strip is seen to turn over.
export function frameBorder(aspect) {
  const scale = clamp(aspect / 2, 1, 2), seen = aspect / scale, view = seen >= 1.8 ? 'wide' : 'close', turn = TURN[view];
  const room = Math.min(1.2, seen - turn / 2 - .25), reach = turn / 2 + .12 + room / 2;
  const fold = TURNED[view], pose = { anchor: (BORDER - turn / 2) / LENGTH, yaw: 0, pitch: 1.24, x: -turn / 2 * scale, y: .04, scale };
  return { view, room, reach, fold, pose, edge: turnsAt(fold, pose, turn) ?? BORDER, far: seen + reach + room / 2 + .2 };
}

// Abroad is before the border and India after it, whichever way the money runs: `way` is 1
// into India and -1 out of it.
const HOME = ['INR', 'INDIA'], sign = code => COINS[code] ? { coin: code } : { icon: HOME.includes(code) ? 'rupee' : 'globe' };
export function corridor(funding, delivery) {
  const way = HOME.includes(funding) && !HOME.includes(delivery) ? -1 : 1;
  return way > 0 ? { abroad: funding, india: delivery, way } : { abroad: delivery, india: funding, way };
}
// The lettering of the places along the strip, from where the first begins: two a border
// apart, then two more `far` on. A place holds a pair, with what is paid abroad on the upper
// face and what is paid in India on the underside, and an empty place is left bare. Currency
// codes are all set at the size the widest of them fits, so a new pair is as large as the last.
const CODES = Object.keys(COINS);
function letter(places, { room, reach, far }) {
  const gap = 2 * reach, starts = [0, gap, far, far + gap].slice(0, places.length), length = starts.at(-1) + room;
  const sized = ({ abroad, india }) => COINS[abroad] && COINS[india] ? CODES : [abroad, india];
  const cuts = side => places.flatMap((place, i) => place?.[side] ? [{ text: place[side], ...sign(place[side]), sized: sized(place), at: (room / 2 + starts[i]) / length, align: 'center', line: .54, size: .4, room: room * .94 / length }] : []);
  return { length, front: cuts('abroad'), back: cuts('india') };
}
// The side the money comes from is funded and the other delivered. `begins` is where the
// delivered part starts, from the border.
const coloured = ({ fold, pose, edge, far }, begins) => ({ fold, pose, heat: [WARM, 0], warm: [edge, WARM, 0], cool: [edge + begins, edge + begins + far, COOL, 1], border: [edge, 1, 0], turned: 1, quiet: 1, calm: 1 });
// The strip at rest with a pair on it, for a picture of it: what to cut and what to draw.
export function standing(aspect, pair) {
  const view = frameBorder(aspect), cut = letter([pair, pair], view);
  return { cut, state: { ...coloured(view, pair.way > 0 ? 0 : -view.far), record: { key: 'pairs', at: BORDER - view.reach - view.room / 2, length: cut.length, mix: 1 } } };
}

// The corridor strip. A sign cut into one face has its other half cut into the other face at
// the same place, so a sign that crosses the border shows its other side. The strip runs the
// way the money does. A new pair is not swapped in: it is drawn through the border from the
// side that funds the payment, until it stands where the old one stood. And when the money
// turns round, the strip runs back, taking its colour with it. A payment that is held stops at
// the border: nothing is cut beyond it, nothing beyond it is coloured, and the border is cut deep.
export async function borderStrip({ canvas, pair, sides, held: holding = false, resolution = 4096, ...options }) {
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  // `shown` stands on both sides of the border, `coming` is on its way there.
  let shown = null, coming = null, queued = null, progress = 0, drawn = 0, view = null, cut = true, length = 1, stage = null, seen = false, held = holding ? 1 : 0;
  const hold = on => { if (on === holding) return; holding = on; cut = true; stage?.run.wake(); };
  const turnTo = next => {
    if (same(next, coming ?? shown)) { queued = null; return; }
    // A pair on its way arrives first, a little faster, and only the latest request is kept.
    if (coming) { queued = next; return; }
    coming = next; progress = 0; cut = true;
    stage?.run.wake();
  };
  stage = await createStage({
    canvas, limit: 2.4e6, ...options,
    frame({ clock, step: passed, still, resized, aspect, height }) {
      if (resized || !view) { view = frameBorder(aspect); cut = true; }
      const { room, reach, far } = view;
      if (coming && (seen || still)) {
        progress = still ? 1 : Math.min(1, progress + passed / (queued ? .9 : 1.7));
        if (progress === 1) {
          drawn += coming.way * far; shown = coming; coming = null; cut = true;
          if (queued) { const next = queued; queued = null; turnTo(next); }
        }
      }
      const way = (coming ?? shown)?.way ?? 1, travel = coming ? ease(progress) * far : 0;
      if (cut && stage) {
        cut = false;
        // The pair on its way waits beyond the side it comes from.
        // Held, the currency the payment would arrive in is not cut: the strip shows only the
        // side it set out from.
        const stop = place => place && holding ? { ...place, [place.way > 0 ? 'india' : 'abroad']: null } : place;
        const made = letter((!coming ? [shown, shown] : way > 0 ? [coming, coming, shown, shown] : [shown, shown, coming, coming]).map(stop), view);
        length = made.length;
        stage.metal.setRecord('pairs', drawRecord(made.front, { under: made.back, length, resolution }));
      }
      const turned = coming && shown && coming.way !== shown.way;
      const state = coloured(view, ((shown ?? coming)?.way ?? 1) > 0 ? turned ? way * travel : 0 : turned ? way * travel - far : -far);
      held = still ? +holding : Math.max(0, Math.min(1, held + (holding ? 1 : -1) * passed / .6));
      const holdingOn = held > 0 && held < 1;
      if (held) { state.cool = [...state.cool.slice(0, 3), state.cool[3] * (1 - ease(held))]; state.border = [state.border[0], 1, ease(held)]; }
      nameSides(sides, state, aspect, height);
      return { ...state, clock, flow: drawn + way * travel, busy: (Boolean(coming) && (seen || still)) || holdingOn, record: { key: 'pairs', at: BORDER - reach - room / 2 - (coming && way > 0 ? far : 0) + way * travel, length, mix: 1 } };
    },
  });
  if (!stage) return null;
  // The first pair comes in once the strip is in front of the reader.
  new IntersectionObserver(([entry], watch) => { if (entry.isIntersecting) { seen = true; watch.disconnect(); stage.run.wake(); } }, { threshold: .4 }).observe(canvas);
  cut = true; turnTo(pair);
  return { ...stage, turnTo, hold };
}
