// Puts the metal on a page: waits for the typefaces, prints the strip, keeps the canvas
// sharp at its real size and steps the resolution down if the device falls behind.
import { createMetal } from './metal.js';
import { drawPrint, loadFaces } from './surface.js';
import { SAMPLES, clamp } from './fold.js';
import { outline, spot } from './folds.js';
import { createRun } from './run.js';

export const LINES = {
  upper: 'INRSETTLE · INSTRUCTION · PREFLIGHT · SETTLEMENT · RECONCILIATION · ',
  lower: 'CROSS-BORDER SETTLEMENT INFRASTRUCTURE FOR INDIA · ',
};

// What every strip on the page last drew, and a call the page makes once a strip is first
// seen: a page that was waiting to show itself for that can now do so.
const drawn = new Map();
const seen = () => { globalThis.stripDrawn?.(); };

export async function createStage({ canvas, frame, idle = true, lines = LINES, limit = 3.4e6, onlost }) {
  await loadFaces();
  const small = Math.min(screen.width, screen.height) < 700;
  let metal = null;
  try {
    metal = createMetal(canvas, { print: drawPrint({ ...LINES, ...lines, width: small ? 2048 : 4096 }), shadow: small ? 768 : 1024 });
  } catch { /* An old driver can reject the shaders; the still image stays in place. */ }
  if (!metal) { seen(); return null; }
  // A strip that cannot go on gives its place back to the still image.
  const lose = () => { run.end(); drawn.delete(canvas); seen(); onlost?.(); canvas.dispatchEvent(new Event('striplost')); };
  canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); lose(); }, { once: true });

  let width = 0, height = 0, detail = 1, slow = 0, frames = 0, resized = true, moving = false;
  const size = () => {
    const ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(limit / Math.max(1, width * height))) * detail;
    const w = Math.max(1, Math.round(width * ratio)), h = Math.max(1, Math.round(height * ratio));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  };
  const run = createRun({
    target: canvas, idle,
    draw(time) {
      if (!width || !height) return false;
      let busy, state;
      try {
        ({ busy, ...state } = frame({ ...time, width, height, resized, aspect: width / height }));
        resized = false;
        metal.render(state);
      } catch (error) { console.error(error); lose(); return false; }
      if (!drawn.has(canvas)) seen();
      drawn.set(canvas, state);
      // Judge speed only on frames that follow one another while something moves, never
      // across a pause or the slower pace of a scene at rest.
      if (time.step && moving) { frames++; if (time.step > .026) slow++; }
      if (frames === 30) { if (slow > 12 && detail > .55) { detail *= .8; size(); } frames = slow = 0; }
      moving = busy;
      return busy;
    },
  });
  new ResizeObserver(([entry]) => {
    ({ width, height } = entry.contentRect);
    resized = true; size(); run.wake();
  }).observe(canvas);
  return { metal, run };
}

// How far below its place a text now is because it, or something it stands in, is still
// rising into view. The strip keeps clear of where the text will stand.
function rising(element) {
  let down = 0;
  for (let node = element; node && node !== document.body; node = node.parentElement) down += parseFloat(getComputedStyle(node).translate.split(' ')[1]) || 0;
  return down;
}

// The box of an element's text where it will stand, in window pixels. A heading whose words
// are still coming up is measured by the windows they come up into, which are larger than
// the words by their padding. `whole` measures the element itself and not its text.
let reach = null;
export function inked(element, whole = false) {
  const words = whole ? [] : [...element.querySelectorAll('.word')], down = rising(element);
  let box;
  if (words.length) {
    const style = getComputedStyle(words[0]), side = parseFloat(style.paddingRight) || 0, over = parseFloat(style.paddingTop) || 0, under = parseFloat(style.paddingBottom) || 0;
    const boxes = words.map(word => word.getBoundingClientRect());
    box = { left: Math.min(...boxes.map(box => box.left)) + side, right: Math.max(...boxes.map(box => box.right)) - side, top: Math.min(...boxes.map(box => box.top)) + over, bottom: Math.max(...boxes.map(box => box.bottom)) - under };
  } else if (whole) box = element.getBoundingClientRect();
  else { reach ??= document.createRange(); reach.selectNodeContents(element); box = reach.getBoundingClientRect(); }
  return { left: box.left, right: box.right, top: box.top - down, bottom: box.bottom - down };
}

// While one fold turns into another, the ends of the strip sweep through the text beside it.
// The picture thins out to a ghost there and is whole again once the strip has settled. `right` and
// `bottom` are the edges of that text in pixels, `share` how far the change has come.
export function veil(canvas, right, bottom, share) {
  canvas.classList.toggle('is-veiled', share < 1);
  if (share < 1) for (const [name, value] of [['--veil-x', right.toFixed(1) + 'px'], ['--veil-y', bottom.toFixed(1) + 'px'], ['--through', (.1 + .9 * clamp((share - .84) / .16)).toFixed(3)]]) canvas.style.setProperty(name, value);
}

// It is the same strip on every page. A page that has no strip in view when it is left says
// only which fold it was, and the next page starts from that fold.
const KEY = 'inrsettle:fold', STRIP = 'inrsettle:strip';
export function leave(name) { try { sessionStorage.setItem(KEY, name); } catch { /* Storage can be blocked. */ } }
export function recall(name) {
  let last = null;
  try { last = sessionStorage.getItem(KEY); } catch { /* As above. */ }
  leave(name);
  addEventListener('pageshow', event => { if (event.persisted) leave(name); });
  return last ?? 'flat';
}

// A page that is left with a strip in view hands that strip on as it stands: its shape, its
// colour, the time on its clock and where it is in the window. The next page draws it there
// first, so nothing jumps between the two, and then folds it into its own.
export const pack = values => btoa(String.fromCharCode(...new Uint8Array(new Float32Array(values).buffer)));
export const unpack = text => new Float32Array(Uint8Array.from(atob(text), letter => letter.charCodeAt(0)).buffer);
// The pose that shows, on a canvas standing at `now`, what `pose` showed on one that stood at
// `was`: every point of the strip stays on the same pixel of the window. Boxes are in pixels.
export function through(pose, [left, top, width, height], now) {
  const wide = width / now.width, high = height / now.height;
  return {
    ...pose, zoom: (pose.zoom ?? 1) * high,
    shiftX: (pose.shiftX ?? 0) * wide + (left - now.left) * 2 / now.width + wide - 1,
    shiftY: (pose.shiftY ?? 0) * high + 1 - (top - now.top) * 2 / now.height - high,
  };
}
const showing = box => Math.max(0, Math.min(box.right, innerWidth) - Math.max(box.left, 0)) * Math.max(0, Math.min(box.bottom, innerHeight) - Math.max(box.top, 0));
function hand() {
  let most = innerWidth * innerHeight * .2, best = null;
  for (const [canvas, state] of drawn) {
    const box = canvas.getBoundingClientRect(), area = showing(box);
    if (area > most && getComputedStyle(canvas).opacity > .5) { most = area; best = { state, box }; }
  }
  try {
    if (!best) return sessionStorage.removeItem(STRIP);
    const { state: { fold, pose, heat, clock = 0, flow = 0, night = 0, warm, cool, border, turned, quiet, side, coin }, box } = best;
    sessionStorage.setItem(STRIP, JSON.stringify({ at: Date.now(), box: [box.left, box.top, box.width, box.height], bend: pack(fold.bend), roll: pack(fold.roll), pose, heat: [...heat], clock, flow, night, told: { warm, cool, border, turned, quiet, side, coin } }));
  } catch { /* As above. */ }
}
// The click that leaves comes first; the browser then says when it is about to take its
// last picture of the page, which is the moment that counts where it does say so.
if (typeof document !== 'undefined') {
  addEventListener('click', event => {
    const link = event.target.closest?.('a[href]');
    if (link && link.origin === location.origin && !link.target && !link.hasAttribute('download') && !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button)) hand();
  }, true);
  addEventListener('pageswap', hand);
  addEventListener('pagehide', hand);
}

// The strip handed over by the last page, if it was left a moment ago and this canvas is where
// the visitor is looking. `from` says where it stood, in the terms of this canvas as it is now.
export function taken(canvas) {
  let held = null;
  try { held = JSON.parse(sessionStorage.getItem(STRIP)); sessionStorage.removeItem(STRIP); } catch { /* Blocked, or not ours. */ }
  if (!held || Date.now() - held.at > 9000 || !showing(canvas.getBoundingClientRect())) return null;
  let fold = null;
  try { fold = { bend: unpack(held.bend), roll: unpack(held.roll) }; } catch { return null; }
  if (fold.bend.length !== SAMPLES || fold.roll.length !== SAMPLES) return null;
  const { pose, heat, clock = 0, flow = 0, night = 0, box, told = {} } = held;
  return {
    clock, flow, night,
    from() {
      const now = canvas.getBoundingClientRect();
      if (!now.width || !now.height) return null;
      return { ...told, fold, heat, pose: through(pose, box, now) };
    },
  };
}

// The two sides of the border are named above the strip, each over the middle of its own
// side, and the border over the place the strip is seen to turn. A side with no room for its
// name on this stage goes without. `state` is the strip as drawn, or nothing while it shows
// no border. `height` is the stage's, in pixels, and `fade` the share of its width, from the
// left, that shows nothing.
const named = new WeakMap();
export function nameSides(element, state, aspect, height, fade = 0) {
  if (!element) return;
  const now = state?.border ? [state.pose.x, state.pose.y, state.pose.scale, state.border[0], aspect, height].map(value => value.toFixed(4)).join() : '';
  if (named.get(element) === now) return;
  named.set(element, now);
  element.toggleAttribute('data-on', Boolean(now));
  if (!now) return;
  const at = (spot(state.fold, state.pose, state.border[0])[0] / aspect + 1) / 2;
  const top = Math.max(...outline(state.fold, state.pose, [-1, 1], 8).filter(([x]) => Math.abs(x) < aspect).map(([, y]) => y));
  element.style.setProperty('--border', `${(at * 100).toFixed(2)}%`);
  element.style.setProperty('--top', `${((1 - top) / 2 * height).toFixed(1)}px`);
  element.style.setProperty('--from', `${(fade * 100).toFixed(0)}%`);
  // A side with no room for its name between the border and the edge goes without it.
  const width = aspect * height, room = .06 * width + 68;
  element.dataset.short = (1 - at) * width < room ? 'after' : (at - fade) * width < room ? 'before' : '';
}

export const rupees = value => '₹' + new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(value);

// An amount as an Indian cheque spells it: in crore, lakh and thousand.
const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const tens = n => n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '');
const hundreds = n => [n >= 100 ? ONES[Math.floor(n / 100)] + ' hundred' : '', tens(n % 100)].filter(Boolean).join(' ');
export function rupeesInWords(value) {
  const n = Math.floor(Math.max(0, value));
  const parts = [[Math.floor(n / 1e7), 'crore'], [Math.floor(n / 1e5) % 100, 'lakh'], [Math.floor(n / 1e3) % 100, 'thousand'], [n % 1000, '']];
  const words = parts.filter(([count]) => count).map(([count, unit]) => hundreds(count) + (unit && ' ' + unit)).join(' ') || 'zero';
  return `Rupees ${words} only`;
}
// The same amount on the two scales a cross-border team meets: lakh and crore in India,
// million and billion elsewhere. A rounded figure says so.
const scaled = (n, steps) => {
  const [size, name] = steps.find(([size]) => n >= size) ?? [], share = n / size, shown = Math.floor(share * 100) / 100;
  return size ? `${shown === share ? '' : '≈ '}${shown} ${name}` : '';
};
export const scales = value => {
  const n = Math.floor(Math.max(0, value));
  return n < 1e5 ? '' : [scaled(n, [[1e7, 'crore'], [1e5, 'lakh']]), scaled(n, [[1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']])].join(' · ');
};
