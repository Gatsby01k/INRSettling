// The homepage opening: the S of the mark stays the S, and scrolling takes the camera along it
// with one sample payment: written on the top shelf by day, checked, carried over the border in
// the evening, delivered on the bottom shelf at night and matched. Then the camera pulls back
// until the ground under that shelf is the whole planet, where a visitor picks a corridor.
import { clamp, ease, trace } from './fold.js';
import { heldAt, seenAt } from './camera.js';
import { onTold } from './legend.js';
import { drawEarth } from './earth.js';
import { nail } from './nail.js';
import { DOWN } from './orbit.js';
import { createRoads, pin } from './roads.js';
import { ALL, AWAY, BEAT, BORDER, SCREENS, STEPS, checkAt, fitHero, isTall, pose, regions, restAt, showing, stepAt } from './script.js';
import { createStage, inked, recall, taken, written } from './stage.js';
import { drawRecord, drawSigns } from './surface.js';
import { isDigital, viewOf, world } from './world.js';
import { rupees, rupeesInWords, scales, world as abroad } from './words.js';
import { ABROAD } from './earth.js';

const root = document.querySelector('[data-opening]');
const page = document.documentElement;
const canvas = root.querySelector('canvas');
const steps = [...root.querySelectorAll('[data-step]')];
const links = [...root.querySelectorAll('[data-goto]')];
const amount = root.querySelector('#story-amount');
const orbit = root.querySelector('.orbit');
// A phone on its side is too low for the story on the strip; the page then reads as usual.
const roomy = matchMedia('(min-height: 30rem)'), still = matchMedia('(prefers-reduced-motion: reduce)');
const isLive = () => page.classList.contains('live');

let fits = {}, shows = {}, value = 1250000, target = 0, shown = 0, flow = 0, arrival = 0, tall = null, moved = false, grown = false, low = null, cut = new Set(), stage = null, free, noted = [];

// What is cut into the strip for each step. Records are cut into the face the camera sees. The
// sender writes the amount as the world groups it and India reads it in lakh, so the same
// figures stand on both shelves and only the commas differ.
function lettering(key) {
  const india = rupees(value).slice(1);
  // Each requirement is shown by its sign; the page names them.
  const checks = ['bank', 'purpose', 'invoice', 'route'];
  // What the visitor has said: the two currencies, and beside them the way and the amount.
  if (key === 'brief') {
    const { from, to, route, amount } = told, pair = `${from} → ${to}`.replaceAll('other', 'FX');
    return tall ? { front: [{ text: pair, at: .02, line: .4, size: .27, room: .96 }] }
      : { front: [{ text: pair, at: .02, line: .37, size: .25, room: .58 }, { text: route, at: .98, line: amount ? .3 : .37, size: .088, track: .04, room: .36, align: 'right' }, ...(amount ? [{ text: amount, at: .98, line: .46, size: .088, track: .04, room: .36, align: 'right' }] : [])] };
  }
  const instruction = { front: [{ text: abroad(value), icon: 'rupee', at: .02, line: .5, size: .34, room: .96 }] };
  if (tall) return {
    instruction,
    preflight: { front: checks.map((mark, i) => ({ mark, at: (i + .5) / 4, size: .48, align: 'center' })) },
    payment: {
      front: [{ text: india, icon: 'rupee', at: .02, line: .5, size: .34, room: .96 }],
      later: [{ text: india, icon: 'rupee', at: .02, line: .44, size: .3, room: .96 }, { text: 'MATCHED', icon: 'seal', at: .02, line: .78, size: .09, track: .1 }],
    },
  }[key];
  return {
    instruction,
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
// has changed. One that is needed sooner is cut then. The planet's map is drawn in such a
// moment too, long before the camera gets that far, and so is the face of the story's own coin.
const RECORDS = ['instruction', 'preflight', 'payment'];
let stirred = 0, mapped = false;
function engrave(key) {
  if (cut.has(key) || !stage) return;
  cut.add(key); stirred = performance.now();
  const { front, back = [], later } = lettering(key), [, length] = regions(tall)[key];
  stage.metal.setRecord(key, drawRecord(front, { under: back, later, length, resolution: tall ? 1536 : Math.min(4096, Math.max(2560, Math.round(length * 760))) }));
}
function mapEarth() {
  if (mapped || !stage || !isLive()) return;
  mapped = true; stirred = performance.now();
  stage.metal.setEarth(drawEarth(Math.min(screen.width, screen.height) < 700 ? 1536 : 2048));
  // Its first picture is the slow one, so it is drawn here, under the one that is about to be.
  if (free) stage.metal.render(world({ view: viewOf('USDT', canvas.width / canvas.height, tall, free) }));
}
function prepare(busy) {
  const now = performance.now(), key = RECORDS.find(key => !cut.has(key));
  if (busy) stirred = now;
  else if (now - stirred > 400) { if (key) engrave(key); else if (!signs.has(faced('USDT'))) { face('USDT'); stirred = now; } else mapEarth(); }
}

// Where every text stands, in view units, whether or not its step is showing yet.
function makeRoom(aspect, height) {
  const unit = 2 / height, top = root.getBoundingClientRect().top;
  const hero = [...root.querySelectorAll('.hero h1, .hero .lead, .hero-actions > *')].filter(element => element.offsetWidth).map(element => {
    const text = inked(element);
    return { left: text.left * unit - aspect, right: text.right * unit - aspect, top: 1 - (text.top - top) * unit, bottom: 1 - (text.bottom - top) * unit };
  });
  fits = { ...fitHero(aspect, hero), dusk: tall ? 0 : Math.max(0, -.27 - (1 - (inked(root.querySelector('.tell label')).bottom - top) * unit)) };
  if (!isLive()) return;
  shows = { intro: showing(-1) };
  for (const [i, { key }] of STEPS.entries()) shows[key] = showing(i);
  shows.orbit = [(AWAY[0] + (AWAY[1] - AWAY[0]) * .74) / SCREENS, 9];
  // The planet has what is left beside the text, or on a phone between its heading and controls,
  // where they stand once they have come in.
  const copy = orbit.querySelector('.orbit-copy'), head = copy.querySelector('h2'), desk = copy.querySelector('.orbit-desk');
  free = { left: (copy.offsetLeft + copy.offsetWidth) * unit - aspect, roof: 1 - (document.querySelector('.site-header').offsetHeight + 46) * unit, top: 1 - (copy.offsetTop + head.offsetTop + head.offsetHeight) * unit, bottom: 1 - (copy.offsetTop + desk.offsetTop) * unit };
  noted = written([...copy.children].filter(element => element.offsetWidth).map(({ offsetLeft: x, offsetTop: y, offsetWidth: w, offsetHeight: h }) => ({ left: (copy.offsetLeft + x) * unit - aspect, right: (copy.offsetLeft + x + w) * unit - aspect, top: 1 - (copy.offsetTop + y) * unit, bottom: 1 - (copy.offsetTop + y + h) * unit })));
}

// The corridor being looked at is the one the page has chosen.
let orbiting = false;
const roads = createRoads({ plan: { key: 'USDT', out: false }, view: ({ key }) => viewOf(key, canvas.clientWidth / canvas.clientHeight, tall, free), arrive: ({ key }) => sign(key), wake: () => stage?.run.wake() });
document.addEventListener('inrsettle:corridor-change', ({ detail }) => roads.choose({ key: detail.currency, out: detail.direction === 'from-india' }, orbiting));
roads.hold(root, event => root.dataset.active === 'orbit' && !event.target.closest('a, button, input, label, fieldset, .orbit-copy'));

const traced = new Float32Array(560 * 12);
// The story's last picture gives way to the planet. `share` is how far the camera has come.
function away(state, share, step) {
  const story = share < 1 ? { pose: heldAt(trace(state.fold, state.pose, traced), state.pose.scale, DOWN), fold: state.fold, border: BORDER, size: 1 } : null;
  const picture = roads.next(step, { share, story });
  // On a phone the payment came to rest beyond its amount, and joins the ground from there.
  if (story) picture.coin[0].at = state.at + (DOWN - state.at) * ease(share);
  return { ...state, ...picture, record: state.record, scan: [0, 1, 0], hex: isDigital(roads.planned.key) ? 1 : 0 };
}

// The coins carry the currency being told of: the visitor's own on the first screen, the sample
// payment's in the story, and on the planet the one that is picked there.
const signs = new Map(), faced = (code, outward = false) => `${code} ${outward ? 'out' : ''}`;
function face(code, outward) {
  const key = faced(code, outward);
  if (!signs.has(key)) signs.set(key, drawSigns(512, code, outward));
  return signs.get(key);
}
let signed = faced('USDT');
function sign(code, outward) {
  if (faced(code, outward) === signed || !stage) return;
  signed = faced(code, outward);
  stage.metal.setSigns(face(code, outward));
}
// What the visitor says is cut into the lower shelf of the first screen. New words are cut once
// the old ones have closed up, and the coins change their faces in the same moment.
let told = null, cutTold = null, depth = 0;
onTold(legend => { told = legend; stage?.run.wake(); });
function recut(step, still) {
  if (cutTold !== told) {
    depth = still ? 0 : Math.max(0, depth - step / .22);
    if (depth > 0) return true;
    cutTold = told; cut.delete('brief');
    sign(told?.abroad ?? 'USDT', told?.outward);
  }
  if (!told || depth === 1) return false;
  engrave('brief');
  depth = still ? 1 : Math.min(1, depth + step / .7);
  return depth < 1;
}

let since = 0;
new ResizeObserver(() => { grown = true; stage?.run.wake(); }).observe(root.querySelector('.hero-actions'));
const carried = taken(canvas);
recall('opening');
function frame({ clock, step, still, aspect, height, resized }) {
  if (tall !== isTall(aspect)) { tall = isTall(aspect); cut = new Set(); cutTold = null; amount.value = isLive() ? abroad(value) : rupees(value).slice(1); field(); }
  if (resized || moved || grown) {
    if (resized || moved) { roads.refit(); low = null; }
    moved = grown = false;
    makeRoom(aspect, height);
  }
  // Where the field takes another line, the strip makes way for it at an even pace.
  low = low === null || still || Math.abs(fits.low - low) < .001 ? fits.low : low + (fits.low - low) * (1 - Math.exp(-step * 9));
  // Follow the scrollbar with a little weight, as metal would.
  shown = still || Math.abs(target - shown) < .0002 ? target : shown + (target - shown) * (1 - Math.exp(-step * 9));
  // The first time the strip is seen, its first payment comes in from abroad and evening falls.
  if (arrival < 1) arrival = still || target > .02 ? 1 : Math.min(1, arrival + step / 3.2);
  if (arrival < 1) since = clock;
  const state = pose(shown, aspect, { ...fits, low }, still ? BEAT * 4 : clock - since, arrival), share = clamp((shown * SCREENS - AWAY[0]) / (AWAY[1] - AWAY[0]));
  // The print moves only as far as the payment has been drawn across the border.
  flow = (carried?.flow ?? 0) + state.flow;
  let picture = state, moving = false;
  if (shown < .12) {
    if (arrival > .7 || still) moving = recut(step, still);
    if (state.record.key === 'brief') state.record.mix *= cutTold ? ease(depth) : 0;
    state.hex = !cutTold || isDigital(cutTold.abroad) && !cutTold.outward ? 1 : 0;
  } else if (!share) sign('USDT');
  if (state.record.key && state.record.key !== 'brief') engrave(state.record.key);
  orbiting = share > 0 && isLive();
  if (orbiting) { mapEarth(); ({ busy: moving, ...picture } = away(state, share, step)); }
  if (isLive()) { mark(stepAt(shown), shown); lay(state, aspect, height, shown); name(picture, share, aspect, height); }
  const busy = shown !== target || arrival < 1 || low !== fits.low || moving || (shown < .16 && (clock - since) / BEAT % 1 > .48);
  prepare(busy);
  return { ...picture, told: noted, clock: clock + (carried?.clock ?? 0), flow, night: 0, busy };
}

// The page's words that belong to a place on the strip are laid there: the amount's own field on
// the amount, and each fact under the mark that stands for it. And the page is told the hour.
const frames = new Float32Array(560 * 12), facts = [...root.querySelectorAll('.story-detail--checks > div')], etched = root.querySelector('.etch-line');
let laid = '', hour = '';
const placed = {}, onPage = ([x, y], aspect, height) => [(x / aspect + 1) / 2 * aspect * height, (1 - y) / 2 * height];
const put = (name, value) => { value = Math.round(value) + 'px'; if (placed[name] !== value) root.style.setProperty(name, placed[name] = value); };
function lay(state, aspect, height, progress) {
  const sky = state.sky.y > .8 ? 'night' : 'day', low = state.sky.y > -.62 ? 'night' : 'day';
  if (hour !== sky + low) { hour = sky + low; page.dataset.sky = sky; page.dataset.low = low; dispatchEvent(new Event('sky')); }
  // Only what is being told now is laid, and only when the camera has moved.
  const told = telling || (progress < .2 ? 'instruction' : ''), now = told + [state.pose.x, state.pose.y, state.pose.z, state.pose.scale, state.pose.yaw, aspect, height].map(value => value.toFixed(4)).join();
  if (now !== laid && ['instruction', 'preflight', 'reconciliation'].includes(told)) {
    laid = now;
    trace(state.fold, state.pose, frames);
    const { instruction: [from, length], payment } = regions(tall), k = state.pose.scale, on = (s, across) => onPage(seenAt(frames, s, across, k), aspect, height);
    if (told === 'instruction') {
      // The record's own box, as it is drawn before it is cut, laid on the metal by its corners.
      const box = [on(from + length, 1), on(from, 1), on(from + length, -1), on(from, -1)], upright = box[0][1] < box[2][1] ? box : [box[2], box[3], box[0], box[1]];
      etched.style.transform = nail(length * 1000, 500, upright);
      etched.style.width = length * 1000 + 'px';
      put('--strip-top', Math.min(upright[0][1], upright[1][1])); put('--strip-foot', Math.max(upright[2][1], upright[3][1]));
    }
    if (told === 'preflight') {
      for (const [i, fact] of facts.entries()) { const [x] = on(checkAt(tall, i) + (tall ? .12 : .115), 0); fact.style.setProperty('--x', x.toFixed(1) + 'px'); }
      put('--checks-foot', Math.max(...[0, 3].flatMap(i => [1, -1].map(across => on(checkAt(tall, i), across)[1]))));
    }
    if (told === 'reconciliation') put('--payment-foot', Math.max(...[payment[0], payment[0] + payment[1]].flatMap(s => [1, -1].map(across => on(s, across)[1]))));
  }
  for (const [i, fact] of facts.entries()) fact.toggleAttribute('data-met', state.at > checkAt(tall, i) + .1 || progress > .6);
}

// The two ends of the road are named on the planet, once it has come to rest.
const ends = Object.fromEntries([...root.querySelectorAll('[data-place]')].map(element => [element.dataset.place, element]));
function name(state, share, aspect, height) {
  const settled = share === 1 && roads.settled, city = ABROAD[roads.planned.key]?.name;
  if (settled && city) ends.abroad.firstElementChild.textContent = city;
  pin(ends, state, roads.shown, { india: settled, abroad: settled && city }, aspect, height);
}

// The field over the figures is set as they are, so its caret stands between them.
const ruler = document.createElement('canvas').getContext('2d'), caret = document.createElement('i');
etched.append(caret);
function field() {
  if (tall == null) return;
  if (!isLive()) { amount.removeAttribute('style'); return; }
  const w = regions(tall).instruction[1] * 1000, h = 500; let cap = h * .34;
  const set = () => { ruler.font = `600 ${cap / .7}px Sora`; ruler.letterSpacing = `${cap / .7 * -.02}px`; };
  const lead = () => Math.min(cap * 1.7, h * .48) + Math.min(cap * .42, h * .12), long = text => ruler.measureText(text).width;
  set();
  if (long(abroad(value)) + lead() > w * .96) { cap *= Math.max(.1, w * .96 - lead()) / long(abroad(value)); set(); }
  const from = w * .02 + lead();
  amount.style.fontSize = cap / .7 + 'px'; amount.style.paddingLeft = from + 'px';
  caret.style.left = from + long(amount.value.slice(0, document.activeElement === amount ? amount.selectionStart : undefined)) + 6 + 'px';
  caret.style.top = h / 2 - cap * .68 + 'px'; caret.style.height = cap * 1.36 + 'px';
}
document.addEventListener('selectionchange', () => { if (document.activeElement === amount) field(); });
for (const event of ['focus', 'blur']) amount?.addEventListener(event, field);

let active = null, telling = null;
function mark(index, progress) {
  const within = key => progress >= shows[key][0] && progress <= shows[key][1];
  const key = within('orbit') ? 'orbit' : progress > shows.reconciliation[1] ? '' : index >= 0 ? STEPS[index].key : within('intro') ? 'intro' : '';
  for (const [i, link] of links.entries()) link.parentElement.style.setProperty('--done', clamp((progress - STEPS[i].from) / ((STEPS[i + 1]?.from ?? .97) - STEPS[i].from)).toFixed(3));
  const text = shows[key] && within(key) ? key : '';
  if (text !== telling) for (const step of steps) step.classList.toggle('is-active', step.dataset.step === text);
  telling = text;
  if (key === active) return;
  root.dataset.active = active = key;
  for (const link of links) { if (link.dataset.goto === key) link.setAttribute('aria-current', 'step'); else link.removeAttribute('aria-current'); }
}

// `target` counts in stories: 0 at the top of the page, 1 where the story ends, more beyond it.
const range = () => root.offsetHeight - innerHeight;
const read = () => { target = isLive() ? clamp((scrollY - root.offsetTop) / Math.max(1, range())) * ALL / SCREENS : 0; stage?.run.wake(); };
function go(key, behavior = 'smooth') {
  const step = STEPS.find(item => item.key === key), rest = key === 'orbit' ? (AWAY[1] + .1) / SCREENS : step && restAt(step);
  if (rest) scrollTo({ top: root.offsetTop + range() * rest * SCREENS / ALL, behavior });
}

addEventListener('scroll', read, { passive: true });
addEventListener('resize', read);
root.addEventListener('click', event => {
  const link = event.target.closest('[data-goto]');
  if (link && isLive()) { event.preventDefault(); go(link.dataset.goto); }
});
// Tabbing to a control in a later step, or on the planet, brings that part of the scene on.
root.addEventListener('focusin', event => {
  if (!isLive() || !event.target.matches(':focus-visible')) return;
  const step = event.target.closest('.story-step');
  if (step && !step.classList.contains('is-active')) go(step.dataset.step, 'instant');
  else if (orbit.contains(event.target) && active !== 'orbit') go('orbit', 'instant');
});
// A link to a step, or to the corridors, opens the page there.
const toHash = () => { const key = location.hash.slice(1); if (isLive() && (key === 'corridors' || STEPS.some(step => step.key === key))) requestAnimationFrame(() => go(key === 'corridors' ? 'orbit' : key, 'instant')); };
toHash(); addEventListener('hashchange', toHash);
// Turning the phone or asking for less motion changes how the page is told. A keyboard
// sliding up under the amount does not.
let paper = false;
const wanted = () => roomy.matches && !still.matches && !paper && !page.classList.contains('no-ribbon');
function retell() {
  page.classList.toggle('live', wanted());
  amount.value = isLive() ? abroad(value) : rupees(value).slice(1);
  etched.removeAttribute('style'); laid = ''; field();
  moved = true; read();
}
for (const query of [roomy, still]) query.addEventListener('change', () => { if (!page.classList.contains('no-ribbon') && document.activeElement !== amount) retell(); });
// Paper has no scroll to tell the story by, so there too the page reads as it does without it.
let place = 0;
addEventListener('beforeprint', () => { if (isLive()) { place = scrollY; paper = true; retell(); } });
addEventListener('afterprint', () => { if (paper) { paper = false; retell(); scrollTo({ top: place, behavior: 'instant' }); } });

// The amount is grouped as it is typed, and cut into the strip at once.
if (amount) amount.readOnly = false;
amount?.addEventListener('input', () => {
  const digits = amount.value.replace(/\D/g, '').slice(0, 10);
  value = Math.min(1e9, Number(digits) || 0);
  const tail = amount.value.length - (amount.selectionStart ?? amount.value.length);
  amount.value = digits ? (isLive() ? abroad(value) : rupees(value).slice(1)) : '';
  const caret = Math.max(0, amount.value.length - tail);
  amount.setSelectionRange(caret, caret); field();
  for (const element of document.querySelectorAll('[data-story-amount]')) element.textContent = rupees(value);
  for (const element of document.querySelectorAll('[data-story-words]')) element.textContent = rupeesInWords(value);
  for (const element of document.querySelectorAll('[data-story-scale]')) element.textContent = scales(value);
  document.dispatchEvent(new CustomEvent('inrsettle:amount', { detail: value }));
  // The record in view is cut again at once; the others wait until the typing stops.
  for (const key of RECORDS) cut.delete(key);
  stirred = performance.now();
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
  tall ??= isTall(canvas.clientWidth / Math.max(1, canvas.clientHeight)); if (isLive()) amount.value = abroad(value); field();
  for (const key of RECORDS) { await new Promise(next => setTimeout(next)); engrave(key); }
  read();
  requestAnimationFrame(arrive);
}).catch(error => { console.error(error); fallBack(); });
