// The homepage opening: the S opens into a level strip that turns over at the border, and
// scrolling takes one sample payment along it: written, checked, drawn across, matched.
import { clamp, ease, emptyFold, lerp } from './fold.js';
import { FOLDS, refold, stand } from './folds.js';
import { STEPS, fitHero, fitStory, isTall, pose, regions, restAt, showing, stepAt } from './script.js';
import { createStage, inked, nameSides, recall, rupees, rupeesInWords, scales, taken, veil } from './stage.js';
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

let clear = 1, fits = {}, shows = {}, text = [], value = 1250000, target = 0, shown = 0, flow = 0, arrival = 0, tall = null, moved = false, cut = new Set(), stage = null, cramped = 0;

// What is cut into the strip for each step: `front` on the side a payment starts from, `back`
// on the side it is delivered to. The sender writes the amount as the world groups it and
// India reads it in lakh, so the same figures stand on both sides and only the commas differ.
const world = amount => new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(amount);
function lettering(key) {
  const india = rupees(value).slice(1), abroad = world(value), million = scales(value).split(' · ')[1];
  // Each requirement is led by its sign.
  const checks = [['BENEFICIARY', 'bank'], ['PURPOSE', 'purpose'], ['EVIDENCE', 'invoice'], ['ROUTE', 'route']];
  // The payment is one record. Its amount crosses the border and the currency it was funded in
  // follows as far as the border; once matched, the side it came from says so instead.
  if (tall) return {
    instruction: { front: [{ text: abroad, coin: 'INR', at: .5, size: .3, align: 'center', room: .96 }] },
    preflight: { front: [.14, .38, .62, .86].map((at, i) => ({ mark: checks[i][1], at, size: .5, align: 'center' })) },
    payment: {
      front: [{ coin: 'USDT', at: .0956, size: .38, align: 'center' }, { text: abroad, coin: 'INR', at: .982, size: .19, align: 'right', room: .41 }],
      back: [{ text: india, coin: 'INR', at: .982, size: .19, align: 'right', room: .41 }],
      later: [{ mark: 'seal', at: .0956, size: .38, align: 'center' }],
    },
  }[key];
  const amount = (text, at) => ({ text, coin: 'INR', at, line: .46, size: .22, align: 'right', room: .2 });
  const note = (text, at, align = 'left') => ({ text, at, line: .735, size: .042, track: .12, align });
  return {
    instruction: { front: [
      { text: abroad, coin: 'INR', at: .004, line: .44, size: .27, room: .56 }, { ...note(`Recipient gets${million ? ` · ${million} rupees` : ''}`.toUpperCase(), .006), room: .56 },
      { text: 'MERIDIAN COMMERCE', icon: 'bank', at: .996, line: .40, size: .085, track: .03, align: 'right' }, { text: 'INV-10482', icon: 'invoice', at: .996, line: .61, size: .085, track: .03, align: 'right' },
    ] },
    preflight: { front: [.125, .375, .625, .875].flatMap((at, i) => [{ mark: checks[i][1], at, line: .42, size: .3, align: 'center' }, { text: checks[i][0], at, line: .7, size: .056, track: .1, align: 'center' }]) },
    // Two coins of the funding currency go ahead of the amount and come out as rupees.
    payment: {
      front: [{ text: 'USDT', coin: 'USDT', at: .3357, line: .46, size: .2 }, amount(abroad, .8607), { coin: 'USDT', at: .9125, line: .46, size: .33 }, { coin: 'USDT', at: .9545, line: .46, size: .33 }],
      back: [amount(india, .8607), note('DELIVERED', .8607, 'right'), { coin: 'INR', at: .9125, line: .46, size: .33 }, { coin: 'INR', at: .9545, line: .46, size: .33 }],
      later: [{ text: 'MATCHED', icon: 'seal', at: .0929, line: .45, size: .2, track: .01, room: .149 }, note('INV-10482', .0946), amount(india, .4393), note('EXPECTED', .4393, 'right')],
    },
  }[key];
}
function engrave(key) {
  if (cut.has(key) || !stage) return;
  cut.add(key);
  const { front, back = [], later } = lettering(key), [, length] = regions(tall)[key];
  stage.metal.setRecord(key, drawRecord(front, { under: back, later, length, resolution: tall ? 1536 : Math.min(4096, Math.max(2560, Math.round(length * 760))) }));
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
  // A window that had no room for the story is tried again once it is another width. Its
  // height also changes as a phone's browser bars come and go, which is no reason to start.
  if (cramped && cramped !== innerWidth && wanted()) { cramped = 0; page.classList.add('live'); }
  if (!isLive()) return;
  const written = key => boxes(pin, pin.querySelector(`[data-step="${key}"]`), 'h2, h3, p, dt, dd, .etch > span, .text-link');
  // The strip does not move between the steps, so it stands clear of all their texts at once.
  fits.story = fitStory(aspect, [header, ...STEPS.flatMap(step => written(step.key)), ...boxes(pin, pin, '.story-nav li, .story-nav p')], sides ? 56 / height : 0);
  // Where the texts leave it no room, the story is not told on the strip: the page reads as usual.
  if (!fits.story) { cramped = innerWidth; page.classList.remove('live'); read(); return; }
  shows = { intro: showing(-1, aspect, clear, fits, written('intro')) };
  for (const [i, { key }] of STEPS.entries()) shows[key] = showing(i, aspect, clear, fits, written(key));
}

const carried = taken(canvas), before = FOLDS[recall('opening')] ?? FOLDS.flat, entering = emptyFold();
let from = null;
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
  // The print moves only as far as the payment has been drawn across the border.
  flow = (carried?.flow ?? 0) + state.flow;
  if (state.record.key) engrave(state.record.key);
  // On arrival the strip is the one the last page handed over, or has that page's fold, or
  // none, and folds into the letter. Scrolling away hurries it along.
  let night = 0;
  if (arrival < 1) {
    if (resized || !from) from = carried?.from() ?? stand(before, aspect, text);
    arrival = still ? 1 : Math.min(1, arrival + step / (target > .02 ? .7 : 2.1));
    const share = ease(carried ? arrival : .08 + arrival * .92);
    Object.assign(state, refold(from, state, share, entering));
    night = lerp(carried?.night ?? 0, 0, share);
    const [{ right, bottom }] = text;
    veil(canvas, (right + aspect) * height / 2, (1 - bottom) * height / 2 - scrollY, arrival);
  }
  if (isLive()) mark(stepAt(shown, tall), shown);
  nameSides(sides, isLive() && fits.story?.named && state.border ? state : null, aspect, height);
  return { ...state, clock: clock + (carried?.clock ?? 0), flow, night, busy: shown !== target || arrival < 1 };
}

const sides = pin.querySelector('.story-sides');

let active = null, telling = null;
function mark(index, progress) {
  const within = key => progress >= shows[key][0] && progress <= shows[key][1];
  const key = index >= 0 ? STEPS[index].key : within('intro') ? 'intro' : '';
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
const wanted = () => roomy.matches && !still.matches && !page.classList.contains('no-ribbon');
for (const query of [roomy, still]) query.addEventListener('change', () => {
  if (page.classList.contains('no-ribbon') || document.activeElement === amount) return;
  page.classList.toggle('live', wanted());
  cramped = 0; moved = true; read();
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
  cut.clear();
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
