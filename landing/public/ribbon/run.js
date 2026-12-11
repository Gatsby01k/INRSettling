// One frame loop per scene. It holds at most one pending frame, keeps its own clock so
// nothing jumps after a pause, and rests while the scene is offscreen, the tab is hidden
// or the visitor asks for reduced motion.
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
    if (ended || !seen || page.hidden) { last = 0; return; }
    const step = moving() && last ? Math.min(.05, Math.max(0, (now - last) / 1000)) : 0;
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
  still.addEventListener('change', wake);
  return {
    wake,
    get clock() { return clock; },
    end() {
      ended = true; watch.disconnect();
      if (pending) view.cancelAnimationFrame(pending);
      pending = 0;
      page.removeEventListener('visibilitychange', wake); still.removeEventListener('change', wake);
    },
  };
}
