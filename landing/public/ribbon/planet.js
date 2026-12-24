// The planet on an inner page. The planner's turns to the corridor a person describes and stands
// in the light it has at that moment, so the hour told at each end of the road can be seen there.
// The company's goes round the places a payment for India comes from or goes to.
import { CITIES } from './cities.js';
import { drawEarth } from './earth.js';
import { createRoads, pin } from './roads.js';
import { createStage, inked, present, recall, written } from './stage.js';
import { drawSigns } from './surface.js';
import { isDigital, noon, viewTo } from './world.js';

const plan = ({ city, code, out = false, held = false }) => ({ key: `${city} ${code}`, at: CITIES[city] ?? null, city: CITIES[city] ? city : '', code, out, held });
const TOUR = [['Frankfurt', 'EUR'], ['Singapore', 'SGD', true], ['New York', 'USD'], ['Dubai', 'AED', true], ['', 'USDT']].map(([city, code, out]) => plan({ city, code, out }));
// How long the planet rests on a corridor before it turns to the next.
const REST = 5.5;

function scene(canvas) {
  const section = canvas.closest('section'), touring = canvas.dataset.planet === 'tour', labels = Object.fromEntries([...section.querySelectorAll('[data-place]')].map(element => [element.dataset.place, element]));
  let stage = null, room = null, told = [], signed = null, rested = 0, which = 0, loose = false;
  const signs = new Map(), wake = () => stage?.run.wake();
  const sign = ({ code, out }) => {
    const key = `${code} ${out ? 'out' : ''}`;
    if (key === signed || !stage) return;
    signed = key;
    if (!signs.has(key)) signs.set(key, drawSigns(512, code, out));
    stage.metal.setSigns(signs.get(key));
  };
  const first = touring ? TOUR[0] : plan({ city: canvas.dataset.city, code: canvas.dataset.code, out: canvas.hasAttribute('data-out') });
  const roads = createRoads({ plan: first, view: ({ at }) => viewTo(at, room), arrive: sign, wake });
  roads.hold(section, event => !event.target.closest('a, button, input, textarea, label, .sheet, .ask, h1, .lead'));
  if (!touring) document.addEventListener('inrsettle:corridor-change', ({ detail }) => roads.choose(plan(detail), Boolean(stage)));

  // The part of the picture the page leaves to the planet, in view units: beside the text, or
  // under it on an upright screen and where a brief stands beside it.
  function measure(aspect, height) {
    const unit = 2 / height, top = section.getBoundingClientRect().top, box = element => { const text = element.matches('h1, p') ? inked(element) : element.getBoundingClientRect(); return { left: text.left * unit - aspect, right: text.right * unit - aspect, top: 1 - (text.top - top) * unit, bottom: 1 - (text.bottom - top) * unit }; };
    told = [];
    if (canvas.dataset.planet === 'planner' && getComputedStyle(canvas.closest('.planner-globe')).position !== 'absolute') return { left: -aspect, right: aspect, top: .94, bottom: -.94 };
    const text = [...section.querySelectorAll('[data-clear]')].filter(element => element.offsetWidth).map(box), low = Math.min(...text.map(box => box.bottom)), sheet = section.querySelector('.planner-brief:not([data-empty])');
    told = written(text, height);
    if (aspect <= 1.02) return { left: -aspect, right: aspect, top: low - .06, bottom: Math.max(-1, 1 - innerHeight * unit) };
    if (sheet) return { left: -aspect, right: box(sheet).left - .05, top: Math.max(low, -.74), bottom: -1, over: box(section.querySelector('.ask')).top - .06 };
    return { left: Math.max(...text.map(box => box.right)) + .06, right: aspect, top: 1 - 72 * unit, bottom: -1 };
  }
  // Where the brief comes in beside the words, or the words take more room, the planet makes way.
  if (!touring) { const watch = new ResizeObserver(() => { if (room) { loose = true; wake(); } }); for (const part of ['.planner-say', '.planner-brief']) watch.observe(section.querySelector(part)); }

  recall(touring ? 'company' : 'plan');
  // It comes to rest out of a turn of its own.
  roads.spin(-54, 0);
  return createStage({
    canvas, limit: 2.8e6,
    frame({ clock, step, still, resized, aspect, height }) {
      if (resized || loose || !room) {
        const last = room, moved = side => Math.abs((room[side] ?? 0) - (last[side] ?? 0)) > .03;
        room = measure(aspect, height);
        if (resized || !last) roads.refit(); else if (Object.keys(room).some(moved)) roads.refit(true); else room = last;
        loose = false;
      }
      if (touring && !still && roads.settled && (rested += step) > REST) { rested = 0; which = (which + 1) % TOUR.length; roads.choose(TOUR[which]); }
      const picture = roads.next(step, { still, noon: touring ? null : noon() }), { city, held, code } = roads.planned, settled = roads.settled;
      if (touring && settled && city) labels.abroad.firstElementChild.textContent = city;
      pin(labels, picture, roads.shown, { india: settled, abroad: settled && Boolean(city), border: settled && held }, aspect, height, { end: (room.right + aspect) / 2 * height });
      return { ...picture, told, clock, hex: isDigital(code) ? 1 : 0 };
    },
  }).then(made => {
    stage = made;
    if (stage) { stage.metal.setEarth(drawEarth(Math.min(screen.width, screen.height) < 700 ? 1536 : 2048)); sign(roads.planned); }
    return made;
  });
}
for (const canvas of document.querySelectorAll('canvas[data-planet]')) present(canvas, scene);
