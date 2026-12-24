// Puts the metal on a page: waits for the typefaces, prints the strip, keeps the canvas
// sharp at its real size and steps the resolution down if the device falls behind.
import { createMetal } from './metal.js';
import { drawPrint, loadFaces } from './surface.js';
import { SAMPLES } from './fold.js';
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

// Setting a scene up, or drawing something new for the first time, takes longer than a frame
// lasts, and would hold the page up under the hand that scrolls it. What will be needed further
// down waits here until nothing moves, and is then done, one thing at a time.
let stirred = 0;
const stir = () => { stirred = performance.now(); };
if (typeof document !== 'undefined') addEventListener('scroll', stir, { passive: true });
export function whenQuiet(task) {
  const look = () => { if (document.readyState !== 'complete' || document.hidden || performance.now() - stirred < 450) return setTimeout(look, 150); task(); stir(); };
  setTimeout(look, 150);
}

export async function createStage({ canvas, frame, idle = true, lines = LINES, limit = 3.4e6, sharp = 2, onlost }) {
  stir(); await loadFaces();
  const small = Math.min(screen.width, screen.height) < 700;
  let metal = null;
  try {
    metal = createMetal(canvas, { print: drawPrint({ ...LINES, ...lines, width: small ? 2048 : 4096 }), shadow: small ? 768 : 1024 });
  } catch { /* An old driver can reject the shaders; the still image stays in place. */ }
  if (!metal) { seen(); return null; }
  // A strip that cannot go on gives its place back to the still image.
  const lose = () => { run.end(); drawn.delete(canvas); seen(); onlost?.(); canvas.dispatchEvent(new Event('striplost')); };
  canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); lose(); }, { once: true });

  let width = 0, height = 0, detail = 1, slow = 0, frames = 0, resized = true, moving = false, coarser = false;
  const size = () => {
    const ratio = Math.min(devicePixelRatio || 1, sharp, Math.sqrt(limit / Math.max(1, width * height))) * detail;
    const w = Math.max(1, Math.round(width * ratio)), h = Math.max(1, Math.round(height * ratio));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  };
  const draw = time => {
    if (!width || !height) return false;
    // A smaller picture is taken up before a frame is drawn, never just after one, for a
    // canvas that is resized loses what it shows.
    if (coarser) { coarser = false; size(); }
    let busy, state;
    try {
      ({ busy, ...state } = frame({ ...time, width, height, resized, aspect: width / height }));
      resized = false;
      metal.render(state);
    } catch (error) { console.error(error); lose(); return false; }
    if (!time.ahead && !drawn.has(canvas)) seen();
    drawn.set(canvas, state);
    // Judge speed only on frames that follow one another while something moves, never
    // across a pause or the slower pace of a scene at rest. A frame that misses its turn
    // takes twice its time; when more than five in thirty do, the picture is made smaller.
    if (time.step && moving) { frames++; if (time.step > .024) slow++; }
    if (frames === 30) { if (slow > 5 && detail > .6) { detail *= .85; coarser = true; } frames = slow = 0; }
    moving = busy;
    if (busy) stir();
    return busy;
  };
  const run = createRun({ target: canvas, idle, draw });
  new ResizeObserver(([entry]) => {
    ({ width, height } = entry.contentRect);
    resized = true; size();
    // The first picture is the slow one. A strip that is still out of sight has it behind it
    // before it is seen.
    if (!drawn.has(canvas) && !showing(canvas.getBoundingClientRect())) draw({ clock: 0, step: 0, still: false, ahead: true });
    run.wake();
  }).observe(canvas);
  return { metal, run };
}

// Puts a scene on its canvas, and the still image in its place where it cannot be drawn or is
// lost. A page's first scene is set up at once. One further down is set up in a quiet moment on
// the way to it, and at the latest when it is about to be seen.
export function present(canvas, scene) {
  const frame = canvas.parentElement, settle = stage => { frame.classList.toggle('is-live', Boolean(stage)); frame.classList.toggle('is-still', !stage); };
  for (const lost of ['webglcontextlost', 'striplost']) canvas.addEventListener(lost, () => settle(null));
  let built = false;
  const build = () => { if (!built) { built = true; scene(canvas).then(settle, () => settle(null)); } };
  if (canvas.hasAttribute('data-first')) return build();
  for (const [margin, then] of [['600% 0px', () => whenQuiet(build)], ['700px 0px', build]]) new IntersectionObserver(([entry], watch) => {
    if (!entry.isIntersecting) return;
    watch.disconnect(); then();
  }, { rootMargin: margin }).observe(canvas);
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

// The parts of a scene that are written on, as the sky wants to know them: the texts, with all
// that is above them where a page's own opening has its header there.
export const written = (boxes, height = 0) => [
  ...(boxes.length ? [[Math.min(...boxes.map(box => box.left)) - .04, Math.max(...boxes.map(box => box.right)) + .04, Math.min(...boxes.map(box => box.bottom)) - .04, height ? 2 : Math.max(...boxes.map(box => box.top)) + .04]] : []),
  ...(height ? [[-9, 9, 1 - 144 / height, 2]] : []),
];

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
  // A strip that lies round the planet stays there: the next page starts from its own place.
  for (const [canvas, state] of drawn) {
    if (state.globe) continue;
    const box = canvas.getBoundingClientRect(), area = showing(box);
    if (area > most && getComputedStyle(canvas).opacity > .5) { most = area; best = { state, box }; }
  }
  try {
    if (!best) return sessionStorage.removeItem(STRIP);
    const { state: { fold, pose, heat, clock = 0, flow = 0, night = 0, warm, cool, border, split, turned, quiet, side, sky, stars, stop }, box } = best;
    sessionStorage.setItem(STRIP, JSON.stringify({ at: Date.now(), box: [box.left, box.top, box.width, box.height], bend: pack(fold.bend), roll: pack(fold.roll), pose, heat: [...heat], clock, flow, night, told: { night, warm, cool, border, split, turned, quiet, side, sky, stars, stop } }));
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

export { rupees, rupeesInWords, scales } from './words.js';
