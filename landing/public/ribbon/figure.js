// The strip outside the homepage's opening: the scene an inner page opens with, the window beside
// a directory's list, and the corridor strip.
import { clamp, ease, emptyFold } from './fold.js';
import { BEAT, FOLDS, aim, detour, dip, lettering, payments, refold, stand } from './folds.js';
import { createStage, inked, leave, present, recall, taken, whenQuiet, written } from './stage.js';
import { drawRecord } from './surface.js';
import { borderStrip, corridor } from './turn.js';

// The text that stands over a scene, in view units. Text above or below the stage is not over it.
function textOver(canvas, aspect) {
  const frame = canvas.getBoundingClientRect(), unit = 2 / frame.height;
  return [...canvas.closest('section').querySelectorAll('[data-clear]')].filter(element => element.offsetWidth).map(element => {
    const box = inked(element, element.matches('a, nav'));
    return { left: (box.left - frame.left) * unit - aspect, right: (box.right - frame.left) * unit - aspect, top: 1 - (box.top - frame.top) * unit, bottom: 1 - (box.bottom - frame.top) * unit };
  }).filter(box => box.bottom < 1 && box.top > -1);
}
// The lowest part of a stage that the first screen shows.
function firstScreen(canvas) {
  const frame = canvas.getBoundingClientRect(), from = frame.top + scrollY;
  return from >= innerHeight ? -1 : Math.max(-1, 1 - (innerHeight - from) * 2 / frame.height);
}
// A copy of the strip as it is now, so a fold can change course halfway.
const hold = ({ fold, pose, heat, sky, ...told }) => ({ ...told, fold: { bend: fold.bend.slice(), roll: fold.roll.slice() }, pose: { ...pose }, heat: [...heat], sky: { ...sky } });

const DUSK = .5;
function foldScene(canvas) {
  const name = canvas.dataset.fold, first = canvas.hasAttribute('data-first'), folio = canvas.hasAttribute('data-folio'), mast = first && !folio && Boolean(FOLDS[name].side);
  const carried = first ? taken(canvas) : null, last = first ? recall(name) : 'flat', out = emptyFold();
  // The camera sets out from where the last page left it, and on a first visit from the whole S.
  let goal = name, before = last !== 'flat' && FOLDS[last] ? last : FOLDS[name].side ? 'opening' : 'flat', time = 1.9, arrival = !carried && before === name ? 1 : 0, started = first;
  let origin = carried ? () => carried.from() : null, lead = carried ? 0 : .06;
  let from = null, to = null, state = null, stage = null, heat = null, text = [], told = [], floor = -1, settled = 0, since = null, deep = 0;
  // A page's word is cut the first time the strip shows it. Those of a directory's pages are cut
  // ahead of that, for the strip turns to them while the list is scrolled.
  const cut = new Set();
  const engrave = record => {
    if (!record?.word || !stage || cut.has(record.key)) return;
    cut.add(record.key);
    const { front, back } = lettering(record);
    stage.metal.setRecord(record.key, drawRecord(front, { under: back, length: record.length, resolution: 2560 }));
  };
  const scene = createStage({
    canvas, limit: first && !folio ? 3.4e6 : 2.6e6,
    lines: canvas.dataset.line ? { upper: canvas.dataset.line } : undefined,
    frame({ clock, step, still, resized, aspect, height }) {
      if (resized || !to) {
        text = folio ? [] : textOver(canvas, aspect); floor = folio ? -1 : firstScreen(canvas); told = written(text, first && height);
        to = stand(FOLDS[goal], aspect, text, { lid: !text.length, floor });
        if (before) from = origin?.() ?? stand(FOLDS[before], aspect, text, { lid: !text.length, floor });
        if (arrival < 1) deep = detour(from, to, text);
      }
      arrival = still ? 1 : started ? Math.min(1, arrival + step / time) : arrival;
      // A page's text is written for its own hour, so that comes at once. Only where the strip is
      // handed over from page to page does the last one's light go first, in half a second.
      const share = ease(lead + arrival * (1 - lead)), here = arrival < 1, hour = folio ? share : carried && document.documentElement.classList.contains('carried') ? ease(clamp(arrival * time / DUSK)) : 1;
      state = here ? refold(from, to, share, out, hour) : { ...to };
      if (here) state.pose.y -= deep * dip(share);
      engrave(to.record); engrave(state.record);
      if (heat) to.heat = to.heat.map((value, i) => still ? heat[i] : value + (heat[i] - value) * (1 - Math.exp(-step * 5)));
      // Once it has arrived, the camera sinks towards the strip as the page is scrolled, and the
      // hour moves on.
      settled = here ? 0 : still ? 1 : Math.min(1, settled + step / .8);
      const gone = mast && !still ? clamp(-canvas.getBoundingClientRect().top / height) * ease(settled) : 0;
      if (gone) {
        const { at, s, x, y } = to.view;
        state.pose = aim(to.fold, { ...at, pitch: at.pitch - gone * .14 }, s, x, y + gone * .24);
        state.sky = { ...to.sky, y: to.sky.y + gone * .7 };
      }
      // Payments keep to their places while the camera travels, and then go on their way.
      if (here || since === null) since = clock;
      const moves = 4 * BEAT + (still || !started ? 0 : clock - since), coin = state.stop ? payments(moves, { stop: state.stop, size: state.size ?? 1 }) : null;
      return { ...state, coin, told, clock: clock + (carried?.clock ?? 0), flow: carried?.flow ?? 0, busy: here || settled < 1 || Boolean(coin) && moves / BEAT % 1 > .48 };
    },
  });
  canvas.addEventListener('inrsettle:heat', ({ detail }) => { heat = detail; stage?.run.wake(); });
  if (mast) addEventListener('scroll', () => stage?.run.wake(), { passive: true });
  if (!first) new IntersectionObserver(([entry], watch) => {
    if (entry.isIntersecting) { started = true; watch.disconnect(); }
  }, { threshold: .4 }).observe(canvas);
  const follow = folio && browse(name, next => {
    if (next === goal || !state) return;
    from = hold(state); before = null; lead = 0; goal = next; time = 1.15; arrival = 0;
    to = stand(FOLDS[goal], canvas.clientWidth / canvas.clientHeight);
    leave(goal);
    stage?.run.wake();
  });
  return scene.then(made => {
    stage = made; stage?.run.wake();
    if (follow) { follow(); for (const { dataset } of document.querySelectorAll('[data-refold]')) whenQuiet(() => canvas.clientHeight && engrave(stand(FOLDS[dataset.refold], canvas.clientWidth / canvas.clientHeight).record)); }
    return made;
  });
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

for (const canvas of document.querySelectorAll('canvas[data-fold], canvas[data-corridor-ribbon]')) present(canvas, canvas.hasAttribute('data-corridor-ribbon') ? corridorScene : foldScene);
