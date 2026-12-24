// The planet as a visitor uses it: the road it is turned to, the way it swings over to the next
// one, the direction the money runs in, and the hand that turns the planet itself. The homepage
// ends its story here, the planner turns to whatever corridor it is told of, and the company's
// page goes through them one after another.
import { SAMPLES, clamp, ease, trace } from './fold.js';
import { seenAt } from './camera.js';
import { DOWN, over } from './orbit.js';
import { BEAT, mixViews, payments, world } from './world.js';

// `plan` is a corridor: its `key`, whether it runs `out` of India, and whether its payment is
// `held` at the border. `view` answers where the camera stands for one, and `arrive` is told
// once the coins of the last one are out of sight.
export function createRoads({ plan, view, arrive = () => {}, wake = () => {} }) {
  let planned = plan, shown = null, from = null, to = null, swing = 1, beat = 2, grip = null, stop = plan.held ? 1 : 0;
  let turned = plan.out ? 1 : 0, turnedFrom = turned, turnedTo = turned, turning = 1;
  const spin = [0, 0];
  return {
    get planned() { return planned; },
    get shown() { return shown; },
    get settled() { return swing === 1 && turning === 1; },
    // Another corridor: the view swings over to it, and the payments on the old road go before
    // those on the new one set out. Out of sight the planet simply stands where it was asked to.
    choose(next, seen = true) {
      if (!seen) {
        if (Boolean(next.out) !== Boolean(planned.out)) turnedTo++;
        planned = next; turned = turnedFrom = turnedTo; turning = swing = 1; from = to = null;
        return;
      }
      if (next.key !== planned.key) { from = shown; to = null; swing = shown ? 0 : 1; }
      if (Boolean(next.out) !== Boolean(planned.out)) { turnedFrom = turned; turnedTo++; turning = 0; }
      planned = next; wake();
    },
    // The room left beside the text has changed. `glide` takes the camera there; otherwise it
    // simply stands there.
    refit(glide = false) {
      if (glide && shown) { from = shown; swing = 0; } else if (swing === 1) from = null;
      to = null;
    },
    // A planet asks to be turned by hand. It follows the pointer and comes back by itself.
    hold(element, allowed) {
      element.addEventListener('pointerdown', event => {
        if (event.button || !allowed(event)) return;
        grip = { id: event.pointerId, x: event.clientX, y: event.clientY, spin: [...spin] }; element.classList.add('is-held');
      });
      addEventListener('pointermove', event => {
        if (grip?.id !== event.pointerId) return;
        const reach = 90 / Math.min(innerWidth, innerHeight);
        spin[0] = clamp(grip.spin[0] - (event.clientX - grip.x) * reach, -80, 80); spin[1] = clamp(grip.spin[1] + (event.clientY - grip.y) * reach * .6, -34, 34);
        wake();
      }, { passive: true });
      for (const type of ['pointerup', 'pointercancel']) addEventListener(type, ({ pointerId }) => { if (grip?.id === pointerId) { grip = null; element.classList.remove('is-held'); wake(); } });
    },
    // Turns the planet out of its place, to which it comes back.
    spin(lon, lat) { spin[0] = lon; spin[1] = lat; },
    // The next picture. `share` is how far the camera has come from the last pose of a story,
    // `noon` the place the sun stands over, where the planet is to be lit as it is.
    next(step, { share = 1, story = null, noon = null, still = false } = {}) {
      if (swing < 1) swing = still ? 1 : Math.min(1, swing + step / 1.9);
      if (turning < 1) turning = still ? 1 : Math.min(1, turning + step / 2.4);
      to ??= view(planned); from ??= to;
      shown = swing < 1 ? mixViews(from, to, ease(swing)) : to;
      turned = turnedFrom + (turnedTo - turnedFrom) * ease(turning);
      stop = still ? Number(Boolean(planned.held)) : clamp(stop + (planned.held ? step : -step) / .9);
      // The coins are out of sight while their road moves, and carry the new sign when they
      // return. They stay where only the camera goes round.
      const moves = swing < 1 && (Math.abs(from.way - to.way) > 1e-4 || Math.abs(from.far - to.far) > 1e-4);
      const crowd = share < 1 ? ease(clamp((share - .84) / .16)) : moves ? Math.max(1 - swing / .16, clamp((swing - .8) / .2)) : 1, busy = turning < 1 ? Math.max(1 - turning / .16, clamp((turning - .8) / .2)) : 1;
      if (swing > .3 || share < 1) arrive(planned);
      if (share < .84 || moves && swing < .5 && swing > .2 || turning < .5 && turning > .2) beat = 2;
      // A payment that is held stops on the border, and none goes on from there.
      else if (share === 1 && swing === 1 && turning === 1 && !grip && !still) { const next = beat + step / BEAT; beat = planned.held && Math.floor(next) > Math.floor(beat) ? Math.floor(next) : planned.held && beat % 1 === 0 ? beat : next; }
      const outward = turning < .5 ? (turnedTo - 1) % 2 === 1 : turnedTo % 2 === 1;
      // The colours change places behind the first payment that runs the other way.
      const swept = ease(clamp((turning - .1) / .8)), first = over(shown.far) - 1, last = DOWN + 1, outs = turnedTo % 2 === 1;
      const front = turning < 1 ? outs ? last + (first - last) * swept : first + (last - first) * swept : outs ? -1e3 : 1e3;
      let back = false;
      if (!grip) for (const k of [0, 1]) { spin[k] *= still ? 0 : Math.exp(-step * 2.1); if (Math.abs(spin[k]) < .05) spin[k] = 0; else back = true; }
      const picture = world({ view: shown, turned, front, from: story, share, coins: payments(beat, shown, outward, crowd * busy, stop), spin, noon, stop: ease(stop) });
      const waits = planned.held ? 0 : .34;
      return { ...picture, busy: swing < 1 || turning < 1 || back || Boolean(grip) || (stop > 0 && stop < 1) || (share === 1 && !still && (planned.held ? beat % 1 > 0 : beat % 1 > waits)) };
    },
  };
}

// The ends of the road, and the border between them, are named on the planet, each beside its
// place on the strip. `labels` holds an element for each of them and `shows` says which to show;
// none of them goes past `end`, in pixels from the left. India is named under the strip, or over
// it where there is no room below (`above`).
const frames = new Float32Array(SAMPLES * 12);
export function pin(labels, state, view, shows, aspect, height, { end = aspect * height, above = false } = {}) {
  let traced = false;
  for (const [name, element] of Object.entries(labels)) {
    element.toggleAttribute('data-on', Boolean(shows[name]));
    if (!shows[name]) continue;
    if (!traced) { trace(state.fold, state.pose, frames); traced = true; }
    const s = name === 'india' ? DOWN : over(name === 'border' ? view.border : view.far);
    const at = (s, across) => { const [x, y] = seenAt(frames, s, across, state.pose.scale); return [(x / aspect + 1) / 2 * aspect * height, (1 - y) / 2 * height]; };
    // A name stands above the strip, and India's below it. Where the strip goes to that same side
    // of the place, whichever way it runs from there, the name steps aside from it.
    const below = name === 'india' && !above, edges = [1, -1].map(across => at(s, across)).sort((a, b) => a[1] - b[1]), on = below ? 1 : 0, [x, y] = edges[on], [mx, my] = at(s, 0);
    const wide = (element.firstElementChild?.offsetWidth ?? 0) + 4, aside = name === 'border' ? 0 : clamp([-.4, .4].reduce((sum, step) => { const [ox, oy] = at(s + step, 0); return sum + clamp((below ? oy - my : my - oy) / Math.max(1, Math.abs(ox - mx)) * 1.6) * Math.sign(mx - ox); }, 0), -1, 1);
    // One near the edge of the picture stands as far in as it needs to be read.
    element.style.translate = `${clamp(x + aside * (wide / 2 + 10), wide / 2 + 12, end - wide / 2 - 12).toFixed(1)}px ${y.toFixed(1)}px`;
  }
}
