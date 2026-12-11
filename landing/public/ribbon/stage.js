// Puts the metal on a page: waits for the typefaces, prints the strip, keeps the canvas
// sharp at its real size and steps the resolution down if the device falls behind.
import { createMetal } from './metal.js';
import { drawPrint, loadFaces } from './surface.js';
import { clamp } from './fold.js';
import { createRun } from './run.js';

export const LINES = {
  upper: 'INRSETTLE · INSTRUCTION · PREFLIGHT · SETTLEMENT · RECONCILIATION · ',
  lower: 'CROSS-BORDER SETTLEMENT INFRASTRUCTURE FOR INDIA · ',
};

export async function createStage({ canvas, frame, idle = true, lines = LINES, limit = 3.4e6, onlost }) {
  await loadFaces();
  const small = Math.min(screen.width, screen.height) < 700;
  let metal = null;
  try {
    metal = createMetal(canvas, { print: drawPrint({ ...LINES, ...lines, width: small ? 2048 : 4096 }), shadow: small ? 768 : 1024 });
  } catch { /* An old driver can reject the shaders; the still image stays in place. */ }
  if (!metal) return null;
  canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); run.end(); onlost?.(); }, { once: true });

  let width = 0, height = 0, detail = 1, slow = 0, frames = 0, resized = true;
  const size = () => {
    const ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(limit / Math.max(1, width * height))) * detail;
    const w = Math.max(1, Math.round(width * ratio)), h = Math.max(1, Math.round(height * ratio));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  };
  const run = createRun({
    target: canvas, idle,
    draw(time) {
      if (!width || !height) return false;
      const { busy, ...state } = frame({ ...time, width, height, resized, aspect: width / height });
      resized = false;
      metal.render(state);
      // Judge speed only on consecutive frames, never across a pause.
      if (time.step) { frames++; if (time.step > .026) slow++; }
      if (frames === 48) { if (slow > 20 && detail > .55) { detail *= .78; size(); } frames = slow = 0; }
      return busy;
    },
  });
  new ResizeObserver(([entry]) => {
    ({ width, height } = entry.contentRect);
    resized = true; size(); run.wake();
  }).observe(canvas);
  return { metal, run };
}

// While one fold turns into another, the ends of the strip sweep through the text beside it.
// The picture fades out there and is whole again once the strip has settled. `right` and
// `bottom` are the edges of that text in pixels, `share` how far the change has come.
export function veil(canvas, right, bottom, share) {
  canvas.classList.toggle('is-veiled', share < 1);
  if (share < 1) for (const [name, value] of [['--veil-x', right.toFixed(1) + 'px'], ['--veil-y', bottom.toFixed(1) + 'px'], ['--through', clamp((share - .86) / .14).toFixed(3)]]) canvas.style.setProperty(name, value);
}

// It is the same strip on every page, so it arrives still folded as the last page left it.
const KEY = 'inrsettle:fold';
export function leave(name) { try { sessionStorage.setItem(KEY, name); } catch { /* Storage can be blocked. */ } }
export function recall(name) {
  let last = null;
  try { last = sessionStorage.getItem(KEY); } catch { /* As above. */ }
  leave(name);
  addEventListener('pageshow', event => { if (event.persisted) leave(name); });
  return last ?? 'flat';
}

export const rupees = value => '₹' + new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(value);
