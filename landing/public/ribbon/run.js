// One frame loop per scene. It holds at most one pending frame, keeps its own clock so
// nothing jumps after a pause, and rests while the scene is offscreen, the tab is hidden,
// a dialog covers it or the visitor asks for reduced motion.
// A scene at rest moves only by the light drifting round the strip, slowly enough that ten
// pictures a second show it as smoothly as every frame would, for a sixth of the work. It is
// drawn on every frame again as soon as anything wakes it or it has something to do.
export const REST = 100;
// A scene under an open dialog cannot be seen, and drawing it would only take frames from
// the dialog: in Safari every picture under a dialog costs the dialog a frame.
const covered = (page, target) => [...(page.querySelectorAll?.('dialog[open]') ?? [])].some(dialog => !dialog.contains(target));
export function createRun({
  target, draw, idle = true,
  view = globalThis, page = globalThis.document,
  still = view.matchMedia('(prefers-reduced-motion: reduce)'),
}) {
  let pending = 0, last = 0, clock = 0, seen = false, stale = true, busy = false, ended = false;
  const moving = () => seen && !page.hidden && !still.matches && !ended;
  const request = () => { if (!pending && !ended) pending = view.requestAnimationFrame(frame); };
  function frame(now) {
    pending = 0;
    if (ended || !seen || page.hidden || covered(page, target)) { last = 0; return; }
    if (idle && !busy && !stale && last && now - last < REST) { request(); return; }
    const step = moving() && last ? Math.min(busy || stale ? .05 : REST * 1.2 / 1000, Math.max(0, (now - last) / 1000)) : 0;
    last = now; clock += step; stale = false;
    busy = draw({ clock, step, still: still.matches });
    if (moving() && (idle || busy)) request(); else last = 0;
  }
  const wake = () => { stale = true; if (seen && !page.hidden) request(); };
  const watch = new view.IntersectionObserver(entries => {
    seen = entries.at(-1).isIntersecting;
    // A movement cut short by scrolling away goes on from where it stopped.
    if (seen && (stale || idle || busy)) wake();
  }, { rootMargin: '80px' });
  watch.observe(target);
  page.addEventListener('visibilitychange', wake);
  // A dialog's close does not bubble, so it is heard on its way down.
  page.addEventListener('close', wake, true);
  still.addEventListener('change', wake);
  return {
    wake,
    get clock() { return clock; },
    end() {
      ended = true; watch.disconnect();
      if (pending) view.cancelAnimationFrame(pending);
      pending = 0;
      page.removeEventListener('visibilitychange', wake); page.removeEventListener('close', wake, true); still.removeEventListener('change', wake);
    },
  };
}
