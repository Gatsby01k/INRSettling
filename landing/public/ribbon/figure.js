// Folds outside the homepage opening: one per inner page, the corridor strip that turns
// over with each choice, and the scene that closes the homepage.
import { ease, emptyFold, lerp } from './fold.js';
import { FOLDS, place, refold } from './folds.js';
import { createStage, inked, leave, recall, taken, veil } from './stage.js';
import { turningStrip } from './turn.js';
import { COINS } from '../marks.js';

// Where the text beside a fold ends, in view units. The opening of a page also runs under the
// menu, which stays with the window when the page is scrolled.
function copyBeside(canvas, aspect) {
  const frame = canvas.getBoundingClientRect(), unit = 2 / frame.height;
  const measure = (elements, top) => [...elements].filter(element => element.offsetWidth).map(element => {
    const box = inked(element, element.matches('a, nav'));
    return { right: (box.right - frame.left) * unit - aspect, bottom: 1 - (box.bottom - top) * unit };
  });
  const menu = canvas.hasAttribute('data-first') ? document.querySelector('.site-header') : null;
  return [
    ...measure(canvas.closest('section').querySelectorAll('[data-clear]'), frame.top),
    ...(menu ? measure(menu.querySelectorAll('.site-nav'), menu.getBoundingClientRect().top) : []),
  ].filter(text => text.bottom < 1);
}

const stand = (name, aspect, copy, lid) => { const fold = FOLDS[name]; return { fold: fold.profile, pose: place(fold, aspect, copy, lid), heat: fold.heat }; };
// A copy of the strip as it is now, so a fold can change course halfway.
const hold = ({ fold, pose, heat }) => ({ fold: { bend: fold.bend.slice(), roll: fold.roll.slice() }, pose: { ...pose }, heat: [...heat] });

function foldScene(canvas) {
  const name = canvas.dataset.fold, first = canvas.hasAttribute('data-first'), night = canvas.closest('.night') ? 1 : 0;
  const carried = first ? taken(canvas) : null, last = first ? recall(name) : 'flat', out = emptyFold();
  // The strip sets out from the one the last page handed over, from that page's fold, or flat.
  let goal = name, before = FOLDS[last] ? last : 'flat', time = 1.9, arrival = !carried && before === name ? 1 : 0, started = first;
  let origin = carried ? () => carried.from() : null, lead = carried ? 0 : .06;
  let from = null, to = null, state = null, stage = null, heat = null, text = null;
  const scene = createStage({
    canvas, limit: first ? 3e6 : 2.4e6,
    lines: canvas.dataset.line ? { upper: canvas.dataset.line } : undefined,
    frame({ clock, step, still, resized, aspect, height }) {
      if (resized || !to) {
        // In a directory the stage itself stands beside the text and fades out towards it.
        const beside = copyBeside(canvas, aspect), copy = canvas.hasAttribute('data-folio') ? [] : beside, lid = !beside.length;
        to = stand(goal, aspect, copy, lid);
        if (before) from = origin?.() ?? stand(before, aspect, copy, lid);
        // Under the menu only, or under nothing, there is no text to keep clear of.
        const low = copy.filter(text => text.bottom < .7);
        text = low.length ? [Math.max(...low.map(text => text.right)) + aspect, 1 - Math.min(...low.map(text => text.bottom))].map(value => value * height / 2) : null;
      }
      arrival = still ? 1 : started ? Math.min(1, arrival + step / time) : arrival;
      const share = ease(lead + arrival * (1 - lead));
      state = arrival < 1 ? refold(from, to, share, out) : to;
      if (text) veil(canvas, ...text, arrival);
      if (heat) to.heat = to.heat.map((value, i) => still ? heat[i] : value + (heat[i] - value) * (1 - Math.exp(-step * 5)));
      const time0 = carried?.clock ?? 0;
      return { ...state, clock: clock + time0, flow: (carried?.flow ?? 0) + clock * .045, busy: arrival < 1, night: carried && before ? lerp(carried.night, night, share) : night };
    },
  });
  canvas.addEventListener('inrsettle:heat', ({ detail }) => { heat = detail; stage?.run.wake(); });
  if (!first) new IntersectionObserver(([entry], watch) => {
    if (entry.isIntersecting) { started = true; watch.disconnect(); }
  }, { threshold: .4 }).observe(canvas);
  const follow = canvas.hasAttribute('data-folio') && browse(name, next => {
    if (next === goal || !state) return;
    from = hold(state); before = null; lead = 0; goal = next; time = 1.05; arrival = 0;
    to = stand(goal, canvas.clientWidth / canvas.clientHeight, []);
    leave(goal);
    stage?.run.wake();
  });
  return scene.then(made => { stage = made; if (follow) follow(); return made; });
}

// In a directory the strip follows the list: the entry being read, or the one under the
// pointer or keyboard focus. Opening that page then starts from the same fold.
function browse(home, turnTo) {
  const links = [...document.querySelectorAll('[data-refold]')], list = links[0].closest('ul'), roomy = matchMedia('(min-width: 60.01rem)');
  let chosen = null, queued = false;
  const reading = () => {
    if (!roomy.matches || list.getBoundingClientRect().top > innerHeight * .62) return null;
    const middle = innerHeight * .5, gap = link => { const box = link.getBoundingClientRect(); return Math.abs(box.top + box.height / 2 - middle); };
    return links.reduce((near, link) => gap(link) < gap(near) ? link : near);
  };
  const update = () => {
    queued = false;
    const link = chosen ?? reading();
    for (const item of links) item.toggleAttribute('data-active', item === link);
    turnTo(link?.dataset.refold ?? home);
  };
  const choose = link => { chosen = link; if (!queued) { queued = true; requestAnimationFrame(update); } };
  for (const link of links) {
    link.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse' && roomy.matches) choose(link); });
    link.addEventListener('focus', () => { if (roomy.matches && link.matches(':focus-visible')) choose(link); });
    link.addEventListener('blur', () => choose(null));
  }
  list.addEventListener('pointerleave', () => choose(null));
  addEventListener('scroll', () => choose(chosen), { passive: true });
  return update;
}

// Both faces of the strip carry a pair of currencies, each led by its coin, and an arrow from
// the one to the other.
const HOME = ['INR', 'INDIA'], sign = code => COINS[code] ? { coin: code } : { icon: HOME.includes(code) ? 'rupee' : 'globe' };
function corridorScene(canvas) {
  const code = id => document.getElementById(id)?.textContent.trim();
  const start = [canvas.dataset.from ?? code('plan-source-code') ?? 'USDC', canvas.dataset.to ?? code('plan-destination-code') ?? 'INR'];
  const facing = value => value === 'to-india' ? start : [...start].reverse();
  const faces = [start, [...start].reverse()];
  // On a wide window the codes keep to the page's column while the strip runs on to both sides.
  const column = canvas.closest('section')?.querySelector('.page');
  let strip = null;
  const turnTo = pair => { if (strip) strip.turnTo(pair); else faces[0] = pair; };
  document.addEventListener('inrsettle:corridor-change', ({ detail }) => turnTo([detail.funding, detail.delivery]));
  for (const input of document.querySelectorAll('[name="settlement-direction"]')) {
    input.addEventListener('change', () => turnTo(facing(input.value)));
    if (input.checked) faces[0] = facing(input.value);
  }
  return turningStrip({
    canvas, faces,
    share: width => Math.min(1, (column?.offsetWidth ?? width) / width / .91),
    marks: ([source, destination]) => [
      { text: source, ...sign(source), at: .012, size: .46, room: .41 },
      { mark: 'send', at: .5, size: .22, align: 'center' },
      { text: destination, ...sign(destination), at: .988, size: .46, align: 'right', room: .41 },
    ],
    trade: ([, destination]) => HOME.includes(destination) ? 1 : 0,
    heat: (pair, reach) => [FOLDS.corridor.heat[0], .45 / reach],
  }).then(made => strip = made);
}

// A scene is only built once it is about to be seen.
export function show(canvas) {
  const scene = canvas.hasAttribute('data-corridor-ribbon') ? corridorScene : foldScene, frame = canvas.parentElement;
  const settle = stage => { frame.classList.toggle('is-live', Boolean(stage)); frame.classList.toggle('is-still', !stage); };
  canvas.addEventListener('webglcontextlost', () => settle(null));
  const build = () => scene(canvas).then(settle, () => settle(null));
  if (canvas.hasAttribute('data-first')) return build();
  new IntersectionObserver(([entry], watch) => {
    if (!entry.isIntersecting) return;
    watch.disconnect(); build();
  }, { rootMargin: '700px 0px' }).observe(canvas);
}
for (const canvas of document.querySelectorAll('canvas[data-fold], canvas[data-corridor-ribbon]')) show(canvas);
