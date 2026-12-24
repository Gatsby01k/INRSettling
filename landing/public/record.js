// One record, read two ways: on paper, and as the request that carries it. A length of strip
// runs under a line of the paper record, over the cut between the two sheets, and opens out to
// take in the lines of the request that say the same. It goes down the record as the page is
// scrolled, and to whichever line the pointer is on.
const pair = document.querySelector('[data-record]'), link = pair.querySelector('.record-link'), path = link.querySelector('path'), heat = link.querySelector('linearGradient');
const rows = [...pair.querySelectorAll('.sheet [data-part]')], lines = new Map([...pair.querySelectorAll('pre [data-part]')].map(line => [line.dataset.part, line]));
const wide = matchMedia('(min-width: 60.01rem)'), still = matchMedia('(prefers-reduced-motion: reduce)');
let chosen = null, held = null, now = null, from = null, to = null, since = 0, pending = 0;

// Where the strip runs for a line: under its title from the sheet's margin, then out to the
// request's lines. In pixels, within the pair.
function lie(row) {
  const box = pair.getBoundingClientRect(), title = row.querySelector('strong').getBoundingClientRect(), side = row.getBoundingClientRect(), told = lines.get(row.dataset.part).getBoundingClientRect(), cut = parseFloat(getComputedStyle(pair).getPropertyValue('--cut')) || 0;
  return { left: side.left - box.left, turn: side.right - box.left - cut * .15, line: title.bottom - box.top + 5, right: told.left - box.left, top: told.top - box.top, bottom: told.bottom - box.top };
}
function draw({ left, turn, line, right, top, bottom }) {
  const middle = turn + (right - turn) * .5, n = value => value.toFixed(1);
  path.setAttribute('d', `M${n(left)} ${n(line)}H${n(turn)}C${n(middle)} ${n(line)} ${n(middle)} ${n(top)} ${n(right + .5)} ${n(top)}V${n(bottom)}C${n(middle)} ${n(bottom)} ${n(middle)} ${n(line + 4)} ${n(turn)} ${n(line + 4)}H${n(left)}Z`);
  heat.setAttribute('x1', n(left)); heat.setAttribute('x2', n(right));
}
function frame(time) {
  pending = 0; since ||= time;
  const t = still.matches ? 1 : Math.min(1, (time - since) / 620), k = 1 - (1 - t) ** 4;
  now = Object.fromEntries(Object.keys(to).map(key => [key, from[key] + (to[key] - from[key]) * k]));
  draw(now);
  if (t < 1) pending = requestAnimationFrame(frame);
}
function light(row, again = false) {
  if (!wide.matches || (row === chosen && !again)) return;
  chosen = row; to = lie(row); from = again || !now ? to : now; since = 0;
  for (const [part, line] of lines) line.toggleAttribute('data-on', part === row.dataset.part);
  for (const item of rows) item.toggleAttribute('data-on', item === row);
  pair.toggleAttribute('data-lit', true);
  if (!pending) pending = requestAnimationFrame(frame);
}
// The line being read is the one nearest the middle of the window.
function follow() {
  if (held || !wide.matches) return;
  const box = pair.getBoundingClientRect();
  if (box.bottom < 0 || box.top > innerHeight) return;
  const at = innerHeight * .52, gap = row => { const side = row.getBoundingClientRect(); return Math.abs((side.top + side.bottom) / 2 - at); };
  light(rows.reduce((near, row) => gap(row) < gap(near) ? row : near));
}
let queued = false;
const queue = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; follow(); }); } };
addEventListener('scroll', queue, { passive: true });
for (const [element, row] of [...rows.map(row => [row, row]), ...rows.map(row => [lines.get(row.dataset.part), row])]) element.addEventListener('pointerenter', event => { if (event.pointerType !== 'mouse') return; held = row; light(row); });
pair.addEventListener('pointerleave', () => { held = null; queue(); });
new ResizeObserver(() => { if (!wide.matches) { pair.removeAttribute('data-lit'); chosen = null; return; } if (chosen) light(chosen, true); else follow(); }).observe(pair);
document.fonts?.ready.then(() => chosen && light(chosen, true));
follow();
