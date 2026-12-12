// A strip that turns over. Whatever comes next is cut into the hidden face, then a half
// twist runs along the strip and leaves that face showing.
import { MIDDLE as C, SAMPLES, LENGTH, clamp, ease, emptyFold, lerp } from './fold.js';
import { FOLDS, outline, place, refold } from './folds.js';
import { createStage } from './stage.js';
import { drawRecord } from './surface.js';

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
