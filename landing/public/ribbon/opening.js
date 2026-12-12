// The homepage opening: the S unfolds into one sample settlement as the page scrolls,
// carries its data on the metal, and folds back once the record is matched.
import { clamp, ease, emptyFold, lerp } from './fold.js';
import { FOLDS, place, refold } from './folds.js';
import { STEPS, fitHero, fitStep, isTall, pose, regions, restAt, showing, stepAt } from './script.js';
import { createStage, inked, recall, rupees, rupeesInWords, scales, taken, veil } from './stage.js';
import { drawRecord } from './surface.js';

const root = document.querySelector('[data-opening]');
const page = document.documentElement;
const canvas = root.querySelector('canvas');
const pin = root.querySelector('.story-pin');
const steps = [...root.querySelectorAll('[data-step]')];
const links = [...root.querySelectorAll('[data-goto]')];
const amount = root.querySelector('#story-amount');
const actions = root.querySelector('.hero-actions');
// A phone on its side is too low for the story on the strip; the page then reads as usual.
const roomy = matchMedia('(min-height: 30rem)'), still = matchMedia('(prefers-reduced-motion: reduce)');
const isLive = () => page.classList.contains('live');

let clear = 1, fits = {}, shows = {}, text = [], value = 1250000, target = 0, shown = 0, flow = 0, arrival = 0, tall = null, moved = false, cut = new Set(), stage = null;

function lettering(key) {
  const money = rupees(value);
  // Each requirement, and each party to the payment, is led by its sign.
  const checks = [['BENEFICIARY', 'bank'], ['PURPOSE', 'purpose'], ['EVIDENCE', 'invoice'], ['ROUTE', 'route']];
  if (tall) return {
    instruction: [{ text: money, at: .5, size: .33, align: 'center', room: .96 }],
    preflight: [.13, .40, .64, .86].map((at, i) => ({ text: checks[i][0], icon: checks[i][1], at, size: .17, align: 'center', track: .01 })),
    settlement: [{ text: 'USDT', coin: 'USDT', at: .02, size: .22 }, { text: 'INR', coin: 'INR', after: true, at: .98, size: .22, align: 'right' }],
    reconciliation: [{ text: 'MATCHED', icon: 'seal', at: .04, size: .26, track: 0 }],
  }[key];
  return {
    instruction: [
      { text: money, at: .01, line: .435, size: .31, room: .57 }, { text: rupeesInWords(value).toUpperCase(), at: .012, line: .722, size: .038, track: .12, room: .57 },
      { text: 'MERIDIAN COMMERCE', icon: 'bank', at: .985, line: .40, size: .095, track: .03, align: 'right' }, { text: 'INV-10482', icon: 'invoice', at: .985, line: .61, size: .095, track: .03, align: 'right' },
    ],
    preflight: [.15, .415, .66, .9].map((at, i) => ({ text: checks[i][0], icon: checks[i][1], at, size: .118, align: 'center', track: .02 })),
    settlement: [{ text: 'USDT', coin: 'USDT', at: .01, size: .32 }, { text: money, icon: 'bank', after: true, at: .99, size: .24, align: 'right', room: .375 }],
    reconciliation: [{ text: 'MATCHED', icon: 'seal', at: .01, size: .25, track: .01, room: .45 }, { text: 'INV-10482', icon: 'invoice', at: .99, size: .25, align: 'right', track: .01, room: .45 }],
  }[key];
}
function engrave(key) {
  if (cut.has(key) || !stage) return;
  cut.add(key);
  stage.metal.setRecord(key, drawRecord(lettering(key), { length: regions(tall)[key][1], resolution: tall ? 1536 : 2560 }));
}

// Where every text stands, in view units, whether or not its step is showing yet.
function makeRoom(aspect, height) {
  const unit = 2 / height;
  const boxes = (frame, scope, texts) => {
    const top = frame.getBoundingClientRect().top;
    return [...scope.querySelectorAll(texts)].filter(element => element.offsetWidth).map(element => {
      const text = inked(element);
      return { left: text.left * unit - aspect, right: text.right * unit - aspect, top: 1 - (text.top - top) * unit, bottom: 1 - (text.bottom - top) * unit };
    });
  };
  const hero = boxes(root, root, '.hero h1, .hero .lead, .hero-actions > *');
  text = [{ right: tall ? aspect : Math.max(...hero.map(box => box.right)), bottom: Math.min(...hero.map(box => box.bottom)) }];
  fits = { hero: tall ? 0 : fitHero(aspect, clear, hero) };
  const header = { left: -aspect, right: aspect, top: 2, bottom: 1 - document.querySelector('.site-header').offsetHeight * unit };
  if (!isLive()) return;
  const written = key => boxes(pin, pin.querySelector(`[data-step="${key}"]`), 'h2, h3, p, dt, dd, .etch > span, .text-link');
  for (const step of STEPS) fits[step.key] = fitStep(step, aspect, [header, ...written(step.key), ...boxes(pin, pin, '.story-nav li, .story-nav p')]);
  shows = { intro: showing(-1, aspect, clear, fits, written('intro')) };
  for (const [i, { key }] of STEPS.entries()) shows[key] = showing(i, aspect, clear, fits, written(key));
}

const carried = taken(canvas), before = FOLDS[recall('opening')] ?? FOLDS.flat, entering = emptyFold();
let from = null;
flow = carried?.flow ?? 0;
function frame({ clock, step, still, aspect, height, resized }) {
  if (tall !== isTall(aspect)) { tall = isTall(aspect); cut = new Set(); }
  if (resized || moved) {
    moved = false;
    clear = 1 - 2 * (inked(actions, true).bottom - root.getBoundingClientRect().top + (tall ? 20 : 46)) / height;
    makeRoom(aspect, height);
  }
  // Follow the scrollbar with a little weight, as metal would.
  shown = still || Math.abs(target - shown) < .0002 ? target : shown + (target - shown) * (1 - Math.exp(-step * 9));
  const state = pose(shown, aspect, clear, fits);
  flow += step * .05 * state.speed;
  if (state.record.key) engrave(state.record.key);
  // On arrival the strip is the one the last page handed over, or has that page's fold, or
  // none, and folds into the letter. Scrolling away hurries it along.
  let night = 0;
  if (arrival < 1) {
    if (resized || !from) from = carried?.from() ?? { fold: before.profile, pose: place(before, aspect, text), heat: before.heat };
    arrival = still ? 1 : Math.min(1, arrival + step / (target > .02 ? .7 : 2.1));
    const share = ease(carried ? arrival : .08 + arrival * .92);
    Object.assign(state, refold(from, state, share, entering));
    night = lerp(carried?.night ?? 0, 0, share);
    const [{ right, bottom }] = text;
    veil(canvas, (right + aspect) * height / 2, (1 - bottom) * height / 2 - scrollY, arrival);
  }
  if (isLive()) mark(stepAt(shown, tall), shown);
  return { ...state, clock: clock + (carried?.clock ?? 0), flow, night, busy: shown !== target || arrival < 1 };
}

let active = null, telling = null;
function mark(index, progress) {
  const within = key => progress >= shows[key][0] && progress <= shows[key][1];
  const key = index >= 0 ? STEPS[index].key : index === -2 ? 'turn' : within('intro') ? 'intro' : '';
  for (const [i, link] of links.entries()) link.parentElement.style.setProperty('--done', clamp((progress - STEPS[i].from) / ((STEPS[i + 1]?.from ?? .97) - STEPS[i].from)).toFixed(3));
  const text = shows[key] && within(key) ? key : '';
  if (text !== telling) for (const step of steps) step.classList.toggle('is-active', step.dataset.step === text);
  telling = text;
  if (key === active) return;
  root.dataset.active = active = key;
  for (const link of links) { if (link.dataset.goto === key) link.setAttribute('aria-current', 'step'); else link.removeAttribute('aria-current'); }
}

const range = () => root.offsetHeight - innerHeight;
const read = () => { target = isLive() ? clamp((scrollY - root.offsetTop) / Math.max(1, range())) : 0; stage?.run.wake(); };
function go(key, behavior = 'smooth') {
  const step = STEPS.find(item => item.key === key);
  if (!step) return;
  scrollTo({ top: root.offsetTop + range() * restAt(step), behavior });
}

addEventListener('scroll', read, { passive: true });
addEventListener('resize', read);
root.addEventListener('click', event => {
  const link = event.target.closest('[data-goto]');
  if (link && isLive()) { event.preventDefault(); go(link.dataset.goto); }
});
// Tabbing to a control in a later step brings that step on screen.
root.addEventListener('focusin', event => {
  const step = event.target.closest('.story-step');
  if (isLive() && step && !step.classList.contains('is-active') && event.target.matches(':focus-visible')) go(step.dataset.step, 'instant');
});
if (isLive() && STEPS.some(step => '#' + step.key === location.hash)) requestAnimationFrame(() => go(location.hash.slice(1), 'instant'));
// Turning the phone or asking for less motion changes how the page is told. A keyboard
// sliding up under the amount does not.
for (const query of [roomy, still]) query.addEventListener('change', () => {
  if (page.classList.contains('no-ribbon') || document.activeElement === amount) return;
  page.classList.toggle('live', roomy.matches && !still.matches);
  moved = true; read();
});

// The amount is grouped the Indian way as it is typed, and cut into the strip at once.
if (amount) amount.readOnly = false;
amount?.addEventListener('input', () => {
  const digits = amount.value.replace(/\D/g, '').slice(0, 10);
  value = Math.min(1e9, Number(digits) || 0);
  const tail = amount.value.length - (amount.selectionStart ?? amount.value.length);
  amount.value = digits ? rupees(value).slice(1) : '';
  const caret = Math.max(0, amount.value.length - tail);
  amount.setSelectionRange(caret, caret);
  for (const element of document.querySelectorAll('[data-story-amount]')) element.textContent = rupees(value);
  for (const element of document.querySelectorAll('[data-story-words]')) element.textContent = rupeesInWords(value);
  for (const element of document.querySelectorAll('[data-story-scale]')) element.textContent = scales(value);
  cut.delete('instruction'); cut.delete('settlement');
  stage?.run.wake();
});

function fallBack() { page.classList.remove('live', 'ribbon-ready'); page.classList.add('no-ribbon'); }
const arrive = () => page.classList.add('ribbon-ready');
read(); shown = target; if (target > .02) arrival = 1;
createStage({ canvas, frame, limit: 3.6e6, onlost: fallBack }).then(made => {
  stage = made;
  if (!stage) return fallBack();
  read();
  requestAnimationFrame(arrive);
});
