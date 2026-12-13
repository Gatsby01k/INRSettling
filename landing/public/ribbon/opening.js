// The homepage opening: the S of the mark stays the S, and scrolling takes the camera along it
// with one sample payment: written on the top shelf, checked, carried in a coin under the border,
// delivered on the bottom shelf and matched.
import { clamp, ease, emptyFold, lerp } from './fold.js';
import { FOLDS, refold, stand } from './folds.js';
import { STEPS, fitHero, isTall, pose, regions, restAt, showing, stepAt } from './script.js';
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

let clear = 1, fits = {}, shows = {}, text = [], value = 1250000, target = 0, shown = 0, flow = 0, arrival = 0, tall = null, moved = false, cut = new Set(), stage = null, cramped = 0;

// What is cut into the strip for each step. Records are cut into the face the camera sees. The
// sender writes the amount as the world groups it and India reads it in lakh, so the same
// figures stand on both shelves and only the commas differ.
const world = amount => new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(amount);
function lettering(key) {
  const india = rupees(value).slice(1), abroad = world(value);
  // Each requirement is shown by its sign; the page names them.
  const checks = ['bank', 'purpose', 'invoice', 'route'];
  if (tall) return {
    instruction: { front: [{ text: abroad, icon: 'rupee', at: .02, line: .5, size: .34, room: .96 }] },
    preflight: { front: checks.map((mark, i) => ({ mark, at: (i + .5) / 4, size: .48, align: 'center' })) },
    payment: {
      front: [{ text: india, icon: 'rupee', at: .02, line: .5, size: .34, room: .96 }],
      later: [{ text: india, icon: 'rupee', at: .02, line: .44, size: .3, room: .96 }, { text: 'MATCHED', icon: 'seal', at: .02, line: .78, size: .09, track: .1 }],
    },
  }[key];
  return {
    instruction: { front: [{ text: abroad, icon: 'rupee', at: .02, line: .5, size: .34, room: .96 }] },
    preflight: { front: checks.map((mark, i) => ({ mark, at: (i + .5) / 4, line: .5, size: .44, align: 'center' })) },
    payment: {
      front: [{ text: india, icon: 'rupee', at: .02, line: .5, size: .32, room: .62 }, { text: 'DELIVERED', at: .98, line: .52, size: .09, track: .12, align: 'right' }],
      later: [{ text: india, icon: 'rupee', at: .02, line: .5, size: .32, room: .62 }, { text: 'MATCHED', icon: 'seal', at: .98, line: .52, size: .09, track: .08, align: 'right' }],
    },
  }[key];
}
// Cutting a record takes longer than a frame, so none is cut on the frame that first shows it,
// which would hold the story up just as it turns to that step. They are all cut before the
// strip is first seen, and cut again in a quiet moment once the amount or the screen's shape
// has changed. One that is needed sooner is cut then.
const RECORDS = ['instruction', 'preflight', 'payment'];
let stirred = 0;
function engrave(key) {
  if (cut.has(key) || !stage) return;
  cut.add(key); stirred = performance.now();
  const { front, back = [], later } = lettering(key), [, length] = regions(tall)[key];
  stage.metal.setRecord(key, drawRecord(front, { under: back, later, length, resolution: tall ? 1536 : Math.min(4096, Math.max(2560, Math.round(length * 760))) }));
}
function engraveAhead(busy) {
  const now = performance.now(), key = RECORDS.find(key => !cut.has(key));
  if (busy) stirred = now;
  else if (key && now - stirred > 400) engrave(key);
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
  // A window that had no room for the story is tried again once it is another width. Its
  // height also changes as a phone's browser bars come and go, which is no reason to start.
  if (cramped && cramped !== innerWidth && wanted()) { cramped = 0; page.classList.add('live'); }
  if (!isLive()) return;
  shows = { intro: showing(-1, aspect) };
  for (const [i, { key }] of STEPS.entries()) shows[key] = showing(i, aspect);
  // A phone whose texts leave the strip too little room reads as usual, and so does a window
  // too low for a step's text and its details to stand apart.
  if (!frame_(aspect, height)) { cramped = innerWidth; page.classList.remove('live'); read(); }
}

// Each text of the story takes its part of the screen and the strip is faded out of it: on a
// wide screen the column the text stands in, on a tall one the band above it and the band
// below. The names are lengths from the stage's left and top edges. Each text has its own part,
// so a step with short texts leaves the strip more room, and `fits.windows` has each part in
// view units for the keys of that step. A phone where some step leaves the strip too little
// room reads as usual, and so does a window where a step's text runs into its details.
const TOLD = ['intro', ...STEPS.map(step => step.key)];
let windows = {}, framed = null, framedText = '', gone = null, drawnWindow = '';
function frame_(aspect, height) {
  const top = pin.getBoundingClientRect().top, rem = parseFloat(getComputedStyle(page).fontSize), unit = 2 / height;
  const edges = (scope, selector) => [...scope.querySelectorAll(selector)].filter(element => element.offsetWidth).map(element => element.getBoundingClientRect());
  const low = Math.min(height, ...edges(pin, '.story-nav ol, .story-nav p').map(box => box.top - top)), header = document.querySelector('.site-header').offsetHeight;
  let room = true;
  windows = {}; fits.windows = {}; framed = null;
  for (const key of TOLD) {
    const scope = pin.querySelector(`[data-step="${key}"]`);
    let part;
    if (tall) {
      // Texts are measured where they stand once told, not lower down where they wait to rise.
      const standing = selector => [...scope.querySelectorAll(selector)].filter(element => element.offsetWidth).map(element => inked(element, true));
      const over = Math.max(0, ...standing('.lead, .story-copy > *').map(box => box.bottom - top)), under = Math.min(low, ...standing('.story-detail').map(box => box.top - top));
      // The strip fades in over 2.5rem from the texts, or less where they leave it little room.
      const ramp = clamp((under - over - 7.5 * rem) / 2, rem, 2.5 * rem);
      part = { l0: 0, l1: 0, t0: over + .25 * rem, t1: over + ramp, b1: under - ramp, b0: under - .25 * rem };
      room &&= part.b1 - part.t1 >= 7.5 * rem - .5;
    } else {
      const right = Math.max(0, ...edges(scope, 'h2, .lead, .story-copy > *, .story-detail > *').map(box => box.right));
      part = { l0: right + rem, l1: right + 7 * rem, t0: 0, t1: 0, b1: low - 3.5 * rem, b0: low - .5 * rem };
      // In the column a step's details stand under its text, and both above the stages. A text
      // not being told waits lower down, by the length it rises when it is.
      const details = edges(scope, '.story-detail > *');
      if (details.length) {
        const text = Math.max(...[...scope.querySelectorAll('.story-copy > *, .story-links')].filter(element => element.offsetWidth)
          .map(element => element.getBoundingClientRect().bottom - top - (parseFloat(getComputedStyle(element).translate.split(' ')[1]) || 0)));
        room &&= Math.min(...details.map(box => box.top - top)) - text >= rem && Math.max(...details.map(box => box.bottom - top)) <= low;
      }
    }
    windows[key] = part;
    fits.windows[key] = { left: tall ? -aspect : part.l1 * unit - aspect, right: aspect, top: 1 - (tall ? part.t1 : header) * unit, bottom: 1 - part.b1 * unit };
  }
  return room;
}
// The strip shows where none of the texts on screen stands: the one being told, one that has
// just gone and, in the pause between two, both of them. The part it shows follows as quickly
// as the texts come and go. Says whether it is still on its way.
const between = progress => { const next = TOLD.findIndex(key => progress < shows[key][0]); return next < 0 ? [TOLD.at(-1)] : TOLD.slice(Math.max(0, next - 1), next + 1); };
function frameText(progress, step, still) {
  if (!windows.intro) return false;
  const now = performance.now();
  if (telling !== framedText) { if (framedText) gone = { key: framedText, until: now + 340 }; framedText = telling; }
  const near = new Set(telling ? [telling] : between(progress));
  if (gone && now < gone.until) near.add(gone.key);
  const goal = { l0: 0, l1: 0, t0: 0, t1: 0, b1: Infinity, b0: Infinity };
  for (const key of near) for (const name in goal) goal[name] = (name[0] === 'b' ? Math.min : Math.max)(goal[name], windows[key][name]);
  const share = still || !framed ? 1 : 1 - Math.exp(-step * 16);
  framed ??= { ...goal };
  let going = false;
  for (const name in goal) {
    const next = framed[name] + (goal[name] - framed[name]) * share, near_ = Math.abs(goal[name] - next) < .5;
    framed[name] = near_ ? goal[name] : next;
    going ||= !near_;
  }
  const drawn = Object.entries(framed).map(([name, value]) => `${name}:${Math.round(value)}`).join();
  if (drawn !== drawnWindow) for (const [name, value] of Object.entries(framed)) canvas.style.setProperty(`--win-${name}`, `${Math.round(value)}px`);
  drawnWindow = drawn;
  return going || Boolean(gone && now < gone.until);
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
  // Once the last words have gone the strip has the whole stage.
  const finale = shows.reconciliation ? ease(clamp((shown - shows.reconciliation[1]) / .025)) : 0;
  const windowed = isLive() && arrival >= 1 ? ease(clamp((shown - .1) / .1)) * (1 - finale) : 0;
  canvas.classList.toggle('is-windowed', windowed > 0);
  let framing = false;
  if (windowed > 0) { canvas.style.setProperty('--win-on', windowed.toFixed(3)); framing = frameText(shown, step, still); }
  const busy = shown !== target || arrival < 1 || framing;
  engraveAhead(busy);
  return { ...state, clock: clock + (carried?.clock ?? 0), flow, night, busy };
}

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
  // The record in view is cut again at once; the others wait until the typing stops.
  cut.clear(); stirred = performance.now();
  stage?.run.wake();
});

// Whatever stops the strip, the still image takes its place: the page never shows an empty stage.
function fallBack() { page.classList.remove('live', 'ribbon-ready'); page.classList.add('no-ribbon'); }
const arrive = () => { if (!page.classList.contains('no-ribbon')) page.classList.add('ribbon-ready'); };
read(); shown = target; if (target > .02) arrival = 1;
createStage({ canvas, frame, limit: 3.6e6, onlost: fallBack }).then(async made => {
  stage = made;
  if (!stage) return fallBack();
  // Every record is cut before the strip is first seen, each in a task of its own, so no frame
  // of the story waits for one however soon the visitor scrolls.
  tall ??= isTall(canvas.clientWidth / Math.max(1, canvas.clientHeight));
  for (const key of RECORDS) { await new Promise(next => setTimeout(next)); engrave(key); }
  read();
  requestAnimationFrame(arrive);
}).catch(error => { console.error(error); fallBack(); });
