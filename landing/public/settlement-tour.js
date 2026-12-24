import { rupees, rupeesInWords, world } from './ribbon/words.js';

// "See a settlement" plays one payment from end to end, by itself, in fourteen seconds. The
// instruction is written abroad; preflight holds the payment at the border because the
// supplier invoice is missing; the invoice is attached, the checks are met, and the payment is
// carried over, delivered in rupees and matched to the invoice. The planet it crosses and the
// record under it keep the same time: each of the record's three parts, abroad, the border and
// India, turns to paper as the payment gets there. It reads as a real record does, and nothing
// is sent anywhere: the page plays it on its own.

// The show, in seconds from its start.
export const BEATS = {
  drop: [0, .45], write: [.35, 2.6],
  check: [2.8, 4.6], hold: [4.6, 6.9], attach: [6.9, 8], ready: [8, 9.1],
  cross: [9.3, 12], match: [12.2, 13.6], end: 14,
};
// When each line of the record is written, and when each check is met. The invoice is found
// missing at `MISSING` and is met once it is attached.
const ROWS = { amount: .4, words: .75, beneficiary: 1.05, purpose: 1.35, funding: 1.65, funded: 9.7, delivered: 11.7, reference: 12, matched: 13.2 };
const CHECKS = { beneficiary: 3.2, purpose: 3.6, route: 4 }, MISSING = 4.5;
const STAGES = [0, BEATS.check[0], BEATS.cross[0], BEATS.match[0]];
// The settlement's status beside its number, as the workspace shows it.
const STATUS = [[0, 'Instructed'], [BEATS.check[0], 'In preflight'], [BEATS.hold[0], 'Held'], [BEATS.attach[1], 'Ready to settle'], [BEATS.cross[0], 'Settling'], [BEATS.match[0], 'Reconciling'], [BEATS.end, 'Settled']];
// What is read out as it happens.
const SAID = [
  [.5, sum => `Instruction: ${sum} to Meridian Commerce, a supplier payment.`],
  [BEATS.hold[0], () => 'Held at preflight. The supplier invoice is missing, so nothing is funded. No funds have moved.'],
  [BEATS.attach[1], () => 'Supplier invoice INV-10482 attached. Every check is met.'],
  [ROWS.delivered, sum => `Delivered ${sum} to Meridian Commerce.`],
  [BEATS.match[1], () => 'Matched to invoice INV-10482. The settlement is reconciled.'],
];
const WORDS = { waiting: '', checking: 'Checking', met: 'Met', missing: 'Missing' };
const NOTES = { missing: 'Not attached', met: 'INV-10482 attached' };
// The show is drawn every frame, so each change is written only when it is one.
const write = (element, text) => { if (element && element.textContent !== text) element.textContent = text; };
const mark = (element, state) => { if (element && element.dataset.state !== state) element.dataset.state = state; };
const hide = (element, hidden) => { if (element.hidden !== hidden) element.hidden = hidden; };

export function setupSettlementTour({ dialog, open, close, download, openWorkspace }) {
  const get = selector => dialog.querySelector(selector), all = selector => [...dialog.querySelectorAll(selector)];
  const amount = get('#tour-amount'), stage = get('.show-stage'), canvas = get('canvas'), labels = Object.fromEntries(all('[data-place]').map(name => [name.dataset.place, name])), border = get('[data-border]'), legs = get('.show-legs'), status = get('[data-status]');
  const skip = get('#tour-skip'), replay = get('#demo-replay'), receipt = get('#demo-receipt'), next = get('#tour-next');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const show = { from: 0, started: 0, playing: false, at: 0 };
  let value = 1250000, strip = null, loading = null, said = 0, frame = 0, recutting = 0;
  const now = () => show.playing ? Math.min(BEATS.end, show.from + (performance.now() - show.started) / 1000) : show.at;
  const funding = () => get('[name="tour-currency"]:checked')?.value ?? 'USDT';
  const announce = message => { get('#demo-announcement').textContent = message; };
  // On a phone the record scrolls under the strip, and what has just happened is brought into
  // view there. Elsewhere the record stands whole and nothing moves.
  let shown = null;
  function follow(key, element) {
    if (shown === key) return;
    shown = key;
    if (!element || legs.scrollHeight <= legs.clientHeight + 1 || getComputedStyle(legs).overflowY !== 'auto') return;
    const box = legs.getBoundingClientRect(), it = element.getBoundingClientRect();
    const by = it.bottom > box.bottom ? Math.min(it.bottom - box.bottom + 12, it.top - box.top - 12) : it.top < box.top ? it.top - box.top - 12 : 0;
    if (by) legs.scrollBy({ top: by, behavior: reduced.matches ? 'auto' : 'smooth' });
  }

  function paint() {
    for (const element of all('[data-amount]')) element.textContent = rupees(value);
    for (const element of all('[data-amount-words]')) element.textContent = rupeesInWords(value);
    for (const element of all('[data-funding]')) element.textContent = funding();
  }

  // The page as it stands at second `t` of the show. Everything follows from the time alone,
  // so the show can start anywhere, be skipped to its end or stand still there.
  function render(t) {
    const past = when => t >= when, done = past(BEATS.end);
    for (const [row, when] of Object.entries(ROWS)) get(`[data-row="${row}"]`)?.toggleAttribute('data-shown', past(when));
    const legs = {
      abroad: past(BEATS.check[0]) ? 'done' : 'active',
      border: past(BEATS.cross[0]) ? 'done' : past(BEATS.check[0]) ? 'active' : 'waiting',
      india: done ? 'done' : past(BEATS.cross[0]) ? 'active' : 'waiting',
    };
    for (const [leg, state] of Object.entries(legs)) mark(get(`[data-leg="${leg}"]`), state);
    const check = (name, state) => { const item = get(`[data-check="${name}"]`); mark(item, state); write(item.querySelector('em'), WORDS[state]); };
    let checking = BEATS.check[0];
    for (const [name, when] of Object.entries(CHECKS)) {
      check(name, past(when) ? 'met' : past(checking) ? 'checking' : 'waiting');
      checking = when;
    }
    const invoice = past(BEATS.attach[1]) ? 'met' : past(MISSING) ? 'missing' : past(checking) ? 'checking' : 'waiting';
    check('invoice', invoice);
    write(get('[data-invoice-note]'), NOTES[invoice] ?? 'INV-10482');
    const held = past(BEATS.hold[0]) && !past(BEATS.attach[1]);
    dialog.toggleAttribute('data-held', held);
    dialog.toggleAttribute('data-ready', past(BEATS.attach[1]));
    write(border, held ? 'Held' : 'Border');
    write(status, STATUS.findLast(([when]) => past(when))[1]);
    mark(get('.invoice-paper'), past(BEATS.attach[1]) ? 'attached' : past(BEATS.attach[0]) ? 'coming' : 'away');
    get('.stamp').toggleAttribute('data-shown', past(BEATS.match[1]));
    const current = STAGES.findLastIndex(past);
    all('.show-steps li').forEach((item, i) => {
      item.classList.toggle('is-complete', done || i < current);
      if (i === current && !done) { if (!item.hasAttribute('aria-current')) item.setAttribute('aria-current', 'step'); }
      else item.removeAttribute('aria-current');
    });
    dialog.toggleAttribute('data-done', done);
    hide(skip, done);
    hide(receipt, !done); hide(next, !done);
    hide(replay, !done || reduced.matches);
    if (amount.readOnly === done) amount.readOnly = !done;
    for (const input of all('[name="tour-currency"]')) if (input.disabled === done) input.disabled = !done;
    if (show.playing || done) {
      const active = get('[data-leg][data-state="active"]');
      if (done) follow('done', get('[data-leg="india"]'));
      else if (held) follow('held', get('.verdict-held'));
      else if (active) follow(active.dataset.leg, active);
    }
    while (show.playing && said < SAID.length && past(SAID[said][0])) announce(SAID[said++][1](rupees(value)));
  }

  function finish(skipped) {
    cancelAnimationFrame(frame);
    show.playing = false; show.at = BEATS.end;
    render(BEATS.end);
    strip?.run.wake();
    if (skipped) announce(`Settlement STL-10482, ${rupees(value)} to Meridian Commerce: held at preflight until the supplier invoice was attached, then delivered and matched to invoice INV-10482.`);
  }

  function play(from = 0) {
    cancelAnimationFrame(frame);
    if (reduced.matches) return finish(true);
    show.from = from; show.started = performance.now(); show.playing = true; shown = null;
    legs.scrollTop = 0;
    said = SAID.findIndex(([when]) => when >= from);
    if (said < 0) said = SAID.length;
    render(from);
    strip?.run.wake();
    const tick = () => {
      const t = now();
      render(t);
      if (t >= BEATS.end) finish(false);
      else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  }

  // What the header and the record leave to the planet, in view units, half the height of the
  // window to one, and the room a place's name takes over the strip. Where the record stands
  // beside the planet, the controls are what is under it. No star stands behind the header.
  function room(aspect, height) {
    const header = get('.show-header'), under = legs.offsetLeft ? get('.show-footer').offsetTop : legs.offsetTop + get('.leg').offsetTop, at = y => 1 - y * 2 / height, top = at(header.offsetTop + header.offsetHeight);
    return { top, bottom: at(under), right: legs.offsetLeft ? legs.offsetLeft * 2 / height - aspect : aspect, name: 80 / height, told: [[-9, 9, top, 2]] };
  }
  // Which places are named, and when: each while the payment is near it, and all of them at the end.
  const named = t => {
    const done = t >= BEATS.match[1], [from] = BEATS.cross;
    return { abroad: t > .6 && t < from + .9 || done, border: t > BEATS.check[0] && t < from + 1.3 || done, india: t > from + 1.6 };
  };

  // The strip is built the first time it is wanted: as the pointer comes over a button that
  // opens the show, or one is focused, so that its programs and print are ready before the
  // dialog opens. Without it, the record plays on its own over the still picture.
  function prepare() {
    if (!loading) for (const type of ['pointerover', 'focusin']) document.removeEventListener(type, wanted);
    loading ??= import('./ribbon/tour.js')
      .then(({ tourStrip }) => tourStrip({ canvas, labels, room, named, beats: BEATS, clock: now, playing: () => show.playing, amounts: () => ({ sent: world(value), received: rupees(value).slice(1) }) }))
      .then(made => { strip = made; return made; }, error => { console.error(error); return null; });
    return loading;
  }
  function wanted(event) { if (event.target.closest?.('[data-tour], [data-detail-tour]')) prepare(); }
  for (const type of ['pointerover', 'focusin']) document.addEventListener(type, wanted, { passive: true });

  // The show starts once the dialog has come and the strip has drawn a picture with all it needs
  // and faded in, so its first frame does no work a frame cannot carry. It waits for this a
  // moment, not longer: until the planet can be drawn, or where it cannot be, a still stands in
  // for it.
  const settle = made => { stage.classList.toggle('is-live', Boolean(made)); stage.classList.toggle('is-still', !made); };
  async function ready() {
    const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
    const risen = Promise.race([Promise.all(dialog.getAnimations().map(animation => animation.finished.catch(() => {}))), wait(800)]);
    const made = await Promise.race([prepare(), wait(1500)]);
    if (made && dialog.open) await Promise.race([made.prime(), wait(1200)]);
    settle(strip);
    if (!strip) prepare().then(late => { if (late) settle(late); });
    await Promise.all([risen, wait(strip ? 360 : 0)]);
  }
  canvas.addEventListener('striplost', () => { strip = null; settle(null); });

  // Once the show is over the amount can be changed, and the strip is cut again to match.
  amount.addEventListener('input', () => {
    const digits = amount.value.replace(/\D/g, '').slice(0, 10), tail = amount.value.length - (amount.selectionStart ?? amount.value.length);
    if (digits) value = Math.max(1, Math.min(1e9, Number(digits)));
    amount.value = digits ? rupees(value).slice(1) : '';
    const caret = Math.max(0, amount.value.length - tail);
    amount.setSelectionRange(caret, caret);
    paint();
    clearTimeout(recutting);
    recutting = setTimeout(() => strip?.recut(), 180);
  });
  amount.addEventListener('blur', () => { amount.value = rupees(value).slice(1); });
  for (const input of all('[name="tour-currency"]')) input.addEventListener('change', paint);

  skip.addEventListener('click', () => { finish(true); next.focus({ preventScroll: true }); });
  replay.addEventListener('click', () => { play(0); skip.focus({ preventScroll: true }); });
  next.addEventListener('click', () => { close(dialog); openWorkspace(); });
  // The receipt opens as a page of its own, where it is read, printed or kept. Its tab is opened
  // at once, inside the click, for a browser opens no tab later, and is filled once the receipt
  // is made; where no tab may open, the receipt is downloaded instead.
  receipt.addEventListener('click', async () => {
    const tab = window.open('', '_blank');
    tab?.document.write('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Settlement receipt</title><body style="margin:0;background:#e6edf3"><p style="padding:2.5rem 1.5rem;font:1rem system-ui,sans-serif;color:#384c63">Preparing the receipt…</p>');
    try {
      const { settlementReceipt, RECEIPT_FILE } = await import('./sample-receipt.js');
      const html = await settlementReceipt({ value, funding: funding(), issued: new Date() });
      if (tab && !tab.closed) tab.location.replace(URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' })));
      else download(html, RECEIPT_FILE, 'text/html;charset=utf-8');
    } catch (error) {
      console.error(error);
      tab?.close();
      announce('The receipt could not be prepared. Try again in a moment.');
    }
  });
  dialog.addEventListener('close', () => { cancelAnimationFrame(frame); show.at = now(); show.playing = false; });

  return (index = 0) => {
    const from = index === 1 ? BEATS.check[0] - .3 : 0;
    paint();
    amount.value = rupees(value).slice(1);
    show.playing = false; show.at = reduced.matches ? BEATS.end : from;
    render(show.at);
    open(dialog);
    get('#tour-title').focus({ preventScroll: true });
    ready().then(() => { if (dialog.open && !show.playing && show.at === from) play(from); });
  };
}
