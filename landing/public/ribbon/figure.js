// The strip outside the homepage opening: where an inner page stands on it, the corridor
// strip, and the scene that closes the homepage.
import { ease, emptyFold, lerp } from './fold.js';
import { FOLDS, lettering, refold, stand as standing } from './folds.js';
import { createStage, inked, leave, recall, taken, veil } from './stage.js';
import { drawRecord } from './surface.js';
import { borderStrip, corridor } from './turn.js';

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

const stand = (name, aspect, copy, lid, seat) => standing(FOLDS[name], aspect, copy, lid, seat);
// Beside a page's text a place on the strip has the right of the stage, and a directory's
// stage fades out towards its list.
const BESIDE = .58, FOLIO = .3;
// What the first screen shows of a stage below the menu: its top and bottom, in view units.
function firstScreen(canvas) {
  const frame = canvas.getBoundingClientRect(), unit = 2 / frame.height, from = frame.top + scrollY;
  if (from >= innerHeight) return [1, -1];
  const menu = document.querySelector('.site-header')?.offsetHeight ?? 0;
  return [1 - Math.max(0, menu - from) * unit, Math.max(-1, 1 - (innerHeight - from) * unit)];
}
// A copy of the strip as it is now, so a fold can change course halfway.
const hold = ({ fold, pose, heat, ...told }) => ({ ...told, fold: { bend: fold.bend.slice(), roll: fold.roll.slice() }, pose: { ...pose }, heat: [...heat] });

function foldScene(canvas) {
  const name = canvas.dataset.fold, first = canvas.hasAttribute('data-first'), night = canvas.closest('.night') ? 1 : 0;
  const carried = first ? taken(canvas) : null, last = first ? recall(name) : 'flat', out = emptyFold();
  // The strip sets out from the one the last page handed over, from that page's fold, or flat.
  let goal = name, before = FOLDS[last] ? last : 'flat', time = 1.9, arrival = !carried && before === name ? 1 : 0, started = first;
  let origin = carried ? () => carried.from() : null, lead = carried ? 0 : .06;
  let from = null, to = null, state = null, stage = null, heat = null, text = null, seat = {};
  const folio = canvas.hasAttribute('data-folio');
  // A page's word is cut the first time the strip shows it.
  const cut = new Set();
  const engrave = record => {
    if (!record?.word || !stage || cut.has(record.key)) return;
    cut.add(record.key);
    const { front, back } = lettering(record);
    stage.metal.setRecord(record.key, drawRecord(front, { under: back, length: record.length, resolution: 2048 }));
  };
  const scene = createStage({
    canvas, limit: first ? 3e6 : 2.4e6,
    lines: canvas.dataset.line ? { upper: canvas.dataset.line } : undefined,
    frame({ clock, step, still, resized, aspect, height }) {
      if (resized || !to) {
        // In a directory the stage itself stands beside the text and fades out towards it.
        const beside = copyBeside(canvas, aspect), copy = folio ? [] : beside, lid = !beside.length;
        // Under the menu only, or under nothing, there is no text to keep clear of.
        const low = copy.filter(text => text.bottom < .7);
        seat = folio ? { fade: FOLIO } : low.length ? { fade: BESIDE, room: firstScreen(canvas) } : {};
        to = stand(goal, aspect, copy, lid, seat);
        if (before) from = origin?.() ?? stand(before, aspect, copy, lid, seat);
        text = low.length ? [Math.max(...low.map(text => text.right)) + aspect, 1 - Math.min(...low.map(text => text.bottom))].map(value => value * height / 2) : null;
      }
      arrival = still ? 1 : started ? Math.min(1, arrival + step / time) : arrival;
      const share = ease(lead + arrival * (1 - lead));
      state = arrival < 1 ? refold(from, to, share, out) : to;
      if (text) veil(canvas, ...text, arrival);
      if (heat) to.heat = to.heat.map((value, i) => still ? heat[i] : value + (heat[i] - value) * (1 - Math.exp(-step * 5)));
      engrave(state.record);
      // The print stays where it is: only a payment moves it, and none is under way here.
      return { ...state, clock: clock + (carried?.clock ?? 0), flow: carried?.flow ?? 0, busy: arrival < 1, night: carried && before ? lerp(carried.night, night, share) : night };
    },
  });
  canvas.addEventListener('inrsettle:heat', ({ detail }) => { heat = detail; stage?.run.wake(); });
  if (!first) new IntersectionObserver(([entry], watch) => {
    if (entry.isIntersecting) { started = true; watch.disconnect(); }
  }, { threshold: .4 }).observe(canvas);
  const follow = folio && browse(name, next => {
    if (next === goal || !state) return;
    from = hold(state); before = null; lead = 0; goal = next; time = 1.05; arrival = 0;
    to = stand(goal, canvas.clientWidth / canvas.clientHeight, [], false, seat);
    leave(goal);
    stage?.run.wake();
  });
  return scene.then(made => { stage = made; stage?.run.wake(); if (follow) follow(); return made; });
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

// The corridor strip carries a pair of currencies, each led by its coin, and runs the way
// the chosen direction sends the money.
function corridorScene(canvas) {
  const code = id => document.getElementById(id)?.textContent.trim();
  const start = corridor(canvas.dataset.from ?? code('plan-source-code') ?? 'USDC', canvas.dataset.to ?? code('plan-destination-code') ?? 'INR');
  const facing = value => ({ ...start, way: value === 'to-india' ? start.way : -start.way });
  let strip = null, pair = start, held = canvas.hasAttribute('data-held');
  const turnTo = next => { pair = next; strip?.turnTo(next); };
  document.addEventListener('inrsettle:corridor-change', ({ detail }) => {
    held = Boolean(detail.held); strip?.hold(held);
    turnTo(corridor(detail.funding, detail.delivery));
  });
  for (const input of document.querySelectorAll('[name="settlement-direction"]')) {
    input.addEventListener('change', () => turnTo(facing(input.value)));
    if (input.checked) pair = facing(input.value);
  }
  return borderStrip({ canvas, pair, held, sides: canvas.parentElement.querySelector('.sides') }).then(made => { strip = made; strip?.hold(held); strip?.turnTo(pair); return made; });
}

// A scene is only built once it is about to be seen.
export function show(canvas) {
  const scene = canvas.hasAttribute('data-corridor-ribbon') ? corridorScene : foldScene, frame = canvas.parentElement;
  const settle = stage => { frame.classList.toggle('is-live', Boolean(stage)); frame.classList.toggle('is-still', !stage); };
  for (const lost of ['webglcontextlost', 'striplost']) canvas.addEventListener(lost, () => settle(null));
  const build = () => scene(canvas).then(settle, () => settle(null));
  if (canvas.hasAttribute('data-first')) return build();
  new IntersectionObserver(([entry], watch) => {
    if (!entry.isIntersecting) return;
    watch.disconnect(); build();
  }, { rootMargin: '700px 0px' }).observe(canvas);
}
for (const canvas of document.querySelectorAll('canvas[data-fold], canvas[data-corridor-ribbon]')) show(canvas);
