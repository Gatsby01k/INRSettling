// The corridor planner. The sentence is the brief: choosing a word changes the field behind it,
// the strip runs the corridor the sentence now describes, the hour is told at both ends, and
// the brief beside it is written again where it changed. Sending asks only who is sending it.
import { canDiscussIntroduction } from './commercial-model.js';
import { ASK, FIELDS, LABELS, PLACES, PLACE_FIELDS, SAY, START, article, blocked, choose, ends, place, said, sentence, settle, view } from './phrase-model.js';
import { briefRow, esc, named, routeMarkup } from './phrase-view.js';

const $ = (selector, root = document) => root.querySelector(selector);
const phrase = $('#phrase'), sheet = $('#brief'), chooser = $('#chooser');
const still = matchMedia('(prefers-reduced-motion: reduce)');
const query = new URLSearchParams(location.search);
let input = settle(Object.fromEntries(query));
let shown = view(START);
let told = { ...START };

// Something that changed is marked for a moment, so the eye goes to it.
function renew(node) {
  if (!node || still.matches) return;
  node.classList.remove('is-new');
  void node.offsetWidth;
  node.classList.add('is-new');
  node.addEventListener('animationend', () => node.classList.remove('is-new'), { once: true });
}

// The corridor the strip runs: what funds the payment and what it is settled in. A currency
// the strip has no coin for is lettered by its code, and one still to be chosen as FX.
const code = value => value === 'other' ? 'FX' : value;
function tellStrip() {
  const canvas = $('[data-corridor-ribbon]');
  if (canvas) Object.assign(canvas.dataset, { from: code(input.currency), to: code(input.settlementCurrency) });
  canvas?.toggleAttribute('data-held', blocked(input));
  document.dispatchEvent(new CustomEvent('inrsettle:corridor-change', {
    detail: { funding: code(input.currency), delivery: code(input.settlementCurrency), held: blocked(input) },
  }));
}

function tellClocks() {
  const clocks = $('[data-clocks]');
  if (!clocks) return;
  const now = ends(input);
  for (const [name, text] of Object.entries(now)) $(`[data-clock="${name}"]`, clocks).textContent = text;
  clocks.classList.remove('is-waiting');
}

// The link to this sentence keeps any campaign it came with.
function address() {
  const params = new URLSearchParams(location.search);
  for (const field of FIELDS) params.set(field, input[field]);
  return `${location.origin}${location.pathname}?${params}`;
}

function writeSentence(quiet) {
  for (const button of phrase.querySelectorAll('.pick')) {
    const field = button.dataset.field, text = said(field, input[field]), words = $('.said', button);
    if (words.textContent === text) continue;
    words.textContent = text;
    button.setAttribute('aria-label', named(field, text));
    if (!quiet) renew(button);
  }
  for (const node of phrase.querySelectorAll('[data-article]')) node.textContent = article(said(node.dataset.article, input[node.dataset.article]));
  $('#phrase-held').hidden = !blocked(input);
  phrase.toggleAttribute('data-held', blocked(input));
  const border = $('.planner-stage .sides span:nth-child(2)');
  if (border) border.textContent = blocked(input) ? 'Not accepted' : 'Border';
}

const dock = $('[data-dock]');
function writeBrief(quiet) {
  const next = view(input), was = shown;
  shown = next;
  sheet.dataset.tone = next.tone;
  if (dock) {
    dock.dataset.tone = next.tone;
    const status = $('[data-dock="status"]', dock);
    if (status.textContent !== next.status) { status.textContent = next.status; if (!quiet) renew(status); }
    $('[data-dock="route"]', dock).textContent = next.blocked ? 'No brief for this activity' : next.route;
  }
  const part = name => $(`[data-brief="${name}"]`, sheet);
  if (part('status').textContent !== next.status) { part('status').textContent = next.status; if (!quiet) renew(part('status')); }
  const route = routeMarkup(input, next);
  if (part('route').innerHTML !== route) { part('route').innerHTML = route; if (!quiet) renew(part('route')); }
  if (part('way').textContent !== next.way) part('way').textContent = next.way;
  part('label').hidden = next.blocked;
  const rows = part('items');
  rows.hidden = next.blocked;
  next.items.forEach((item, i) => {
    const row = rows.children[i];
    if (row && was.items[i]?.[0] === item[0] && was.items[i]?.[1] === item[1] && !was.blocked) return;
    const made = document.createElement('div');
    made.innerHTML = briefRow(item, i);
    const fresh = made.firstElementChild;
    if (row) row.replaceWith(fresh); else rows.append(fresh);
    if (!quiet) renew(fresh);
  });
  while (rows.children.length > next.items.length) rows.lastElementChild.remove();
  part('summary').textContent = next.summary;
  part('actions').hidden = next.blocked;
}

function render({ quiet = false } = {}) {
  writeSentence(quiet);
  writeBrief(quiet);
  if (['currency', 'settlementCurrency', 'use'].some(field => told[field] !== input[field])) tellStrip();
  tellClocks();
  told = { ...input };
}

// The chooser: the words a field can be, and for a place a box to type any other.
const list = $('#chooser-list'), title = $('#chooser-title'), find = $('.chooser-find'), typed = $('input', find);
let open = null, active = 0;
const narrow = matchMedia('(max-width: 40rem)');

function choices(field) {
  if (PLACE_FIELDS.includes(field)) {
    const text = typed.value.trim().toLowerCase();
    const names = Object.keys(PLACES).filter(name => !text || name.toLowerCase().includes(text) || PLACES[name][0].toLowerCase().includes(text));
    const own = place(typed.value);
    // A known place comes first; what was typed is offered after it, as typed.
    const items = names.map(name => ({ value: name, words: name }));
    if (own && !Object.hasOwn(PLACES, own)) items.push({ value: own, words: own, note: 'As you typed it' });
    if (!text && !Object.hasOwn(PLACES, input[field])) items.unshift({ value: input[field], words: input[field], note: 'As you typed it' });
    return items;
  }
  return Object.entries(SAY[field]).map(([value, words]) => {
    const label = LABELS[field][value], same = words.toLowerCase().startsWith(label.toLowerCase()) || label.toLowerCase() === words.toLowerCase();
    return { value, words, note: blocked({ use: value }) && field === 'use' ? 'INRSettle does not accept this' : same ? '' : label, held: field === 'use' && blocked({ use: value }) };
  });
}

function point(index) {
  const options = [...list.children];
  if (!options.length) return;
  active = (index + options.length) % options.length;
  options.forEach((option, i) => option.classList.toggle('is-active', i === active));
  const option = options[active];
  (PLACE_FIELDS.includes(open.field) ? typed : list).setAttribute('aria-activedescendant', option.id);
  // Only the list scrolls to the word, never the page.
  const top = option.offsetTop, bottom = top + option.offsetHeight;
  if (top < list.scrollTop) list.scrollTop = top;
  else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
}

function fill() {
  const items = choices(open.field);
  list.replaceChildren(...items.map((item, i) => {
    const option = document.createElement('li');
    option.id = `choice-${i}`;
    option.setAttribute('role', 'option');
    option.setAttribute('aria-selected', String(item.value === input[open.field]));
    option.dataset.value = item.value;
    if (item.held) option.dataset.held = '';
    option.innerHTML = `<span class="choice-words">${esc(item.words)}</span>${item.note ? `<span class="choice-note">${esc(item.note)}</span>` : ''}`;
    return option;
  }));
  const selected = items.findIndex(item => item.value === input[open.field]);
  point(PLACE_FIELDS.includes(open.field) && typed.value.trim() ? 0 : Math.max(0, selected));
}

function position(button) {
  if (narrow.matches) { chooser.style.left = chooser.style.top = ''; return; }
  const rects = button.getClientRects(), rect = rects[rects.length - 1], width = chooser.offsetWidth;
  const left = Math.min(Math.max(12, rect.left), innerWidth - width - 12);
  chooser.style.left = `${left + scrollX}px`;
  chooser.style.top = `${rect.bottom + scrollY + 10}px`;
}

function close({ back = true } = {}) {
  if (!open) return;
  const { button } = open;
  button.setAttribute('aria-expanded', 'false');
  button.classList.remove('is-open');
  chooser.hidden = true;
  document.documentElement.classList.remove('is-choosing');
  open = null;
  if (back) button.focus({ preventScroll: true });
}

function show(button) {
  if (open?.button === button) { close(); return; }
  close({ back: false });
  const field = button.dataset.field;
  open = { field, button };
  button.setAttribute('aria-expanded', 'true');
  button.classList.add('is-open');
  title.textContent = ASK[field];
  const places = PLACE_FIELDS.includes(field);
  find.hidden = !places;
  typed.value = '';
  list.removeAttribute('aria-activedescendant');
  typed.removeAttribute('aria-activedescendant');
  chooser.hidden = false;
  document.documentElement.classList.toggle('is-choosing', narrow.matches);
  position(button);
  fill();
  (places ? typed : list).focus({ preventScroll: true });
}

function pick(value) {
  if (!open) return;
  const { field } = open;
  close();
  if (value === input[field]) return;
  if (complete) unsend();
  input = choose(input, field, value);
  render();
  history.replaceState(history.state, '', address());
}

phrase.addEventListener('click', event => {
  const button = event.target.closest('.pick');
  if (button) show(button);
});
phrase.addEventListener('keydown', event => {
  const button = event.target.closest('.pick');
  if (!button || !['Enter', ' ', 'ArrowDown'].includes(event.key)) return;
  event.preventDefault();
  if (open?.button !== button) show(button);
});
list.addEventListener('click', event => {
  const option = event.target.closest('[role="option"]');
  if (option) pick(option.dataset.value);
});
list.addEventListener('pointermove', event => {
  const option = event.target.closest('[role="option"]');
  if (option) point([...list.children].indexOf(option));
});
typed.addEventListener('input', fill);
chooser.addEventListener('keydown', event => {
  if (!open) return;
  const options = [...list.children];
  if (event.key === 'ArrowDown') { event.preventDefault(); point(active + 1); }
  else if (event.key === 'ArrowUp') { event.preventDefault(); point(active - 1); }
  else if (event.key === 'Home' && event.target === list) { event.preventDefault(); point(0); }
  else if (event.key === 'End' && event.target === list) { event.preventDefault(); point(options.length - 1); }
  else if (event.key === 'Enter' || (event.key === ' ' && event.target === list)) { event.preventDefault(); if (options[active]) pick(options[active].dataset.value); }
  else if (event.key === 'Escape') { event.preventDefault(); close(); }
  else if (event.key === 'Tab') close({ back: false });
  else if (event.target === list && event.key.length === 1) {
    // A letter goes to the next word that starts with it.
    const letter = event.key.toLowerCase(), order = [...options.slice(active + 1), ...options.slice(0, active + 1)];
    const found = order.find(option => option.textContent.trim().toLowerCase().startsWith(letter));
    if (found) point(options.indexOf(found));
  }
});
document.addEventListener('pointerdown', event => {
  if (open && !chooser.contains(event.target) && !open.button.contains(event.target)) close({ back: false });
});
addEventListener('resize', () => open && position(open.button));

// The brief kept as a document, and as a link.
const download = (html, name) => {
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url; link.download = name;
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
$('[data-open]', sheet).addEventListener('click', async () => {
  const tab = window.open('', '_blank');
  tab?.document.write('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Corridor brief</title><body style="margin:0;background:#e6edf3"><p style="padding:2.5rem 1.5rem;font:1rem system-ui,sans-serif;color:#384c63">Preparing the brief…</p>');
  try {
    const { briefDocument, BRIEF_FILE } = await import('./brief-document.js');
    const html = await briefDocument({ input, link: address(), issued: new Date() });
    if (tab && !tab.closed) tab.location.replace(URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' })));
    else download(html, BRIEF_FILE);
  } catch (error) {
    console.error(error);
    tab?.close();
    $('[data-brief="say"]', sheet).textContent = 'The brief could not be prepared as a document. Try again in a moment.';
  }
});
const copy = $('[data-copy]', sheet);
copy.addEventListener('click', async () => {
  history.replaceState(history.state, '', address());
  try { await navigator.clipboard.writeText(address()); copy.textContent = 'Link copied'; }
  catch { copy.textContent = 'Copy it from the address bar'; }
  setTimeout(() => { copy.textContent = 'Copy link'; }, 2400);
});

// Sending: who is sending it, their consent, and the intake's answer.
const dialog = $('#send-brief'), form = $('#send-form'), intake = $('[data-intake]', form), submit = $('[data-submit]', form);
const fields = form.elements, heading = $('.send-head h2', form), back = $('.send-do [data-close]', form);
let available = null, sending = false, complete = false, pending = null;
// A sentence changed after sending is a new brief, and can be sent in its turn.
function unsend() {
  complete = false;
  delete form.dataset.sent; delete sheet.dataset.sent;
  heading.textContent = 'Send this brief'; back.textContent = 'Keep editing';
  say(''); submit.disabled = !available;
}
function say(text, done = false) {
  intake.textContent = text;
  intake.toggleAttribute('data-done', done);
}
async function checkAvailability() {
  try {
    const response = await fetch('/api/opportunities', { cache: 'no-store', signal: AbortSignal.timeout(7000) });
    available = response.ok && (await response.json()).available === true;
  } catch { available = false; }
  if (complete) return;
  if (available) { say(''); submit.disabled = false; return; }
  submit.disabled = true;
  intake.textContent = 'Online intake is temporarily unavailable. Open the brief as a document to keep it, or ';
  const email = Object.assign(document.createElement('a'), { href: 'mailto:info@inrsettle.com', textContent: 'email INRSettle' });
  const retry = Object.assign(document.createElement('button'), { type: 'button', className: 'text-link', textContent: 'Check again' });
  retry.addEventListener('click', () => { retry.disabled = true; void checkAvailability(); });
  intake.append(email, '. ', retry);
}
$('[data-send]', sheet).addEventListener('click', () => {
  if (blocked(input)) return;
  $('[data-quote]', form).textContent = sentence(input);
  const introduction = $('[data-introduction]', form), allowed = canDiscussIntroduction(input);
  introduction.hidden = !allowed;
  fields.introduction.disabled = !allowed;
  if (!allowed) fields.introduction.checked = false;
  dialog.showModal();
  if (!complete) {
    if (available === null) { submit.disabled = true; say('Checking commercial intake availability.'); void checkAvailability(); }
    const first = ['name', 'role', 'company', 'email'].map(name => fields.namedItem(name)).find(field => !field.value);
    (first ?? fields.namedItem('name')).focus();
  }
});
for (const button of form.querySelectorAll('[data-close]')) button.addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (sending || complete) return;
  const invalid = [...form.querySelectorAll('input[required]')].find(field => !field.validity.valid || (field.type !== 'checkbox' && field.value.trim().length < Number(field.minLength || 0)));
  if (invalid) { invalid.reportValidity(); invalid.focus(); return; }
  if (!available) { say('Online intake is temporarily unavailable. Your sentence and details are still here.'); return; }
  const note = fields.note.value.trim(), text = sentence(input);
  const details = (note ? `${text}\n\n${note}` : text).slice(0, 900);
  const source = query.get('utm_source') || query.get('source') || (document.referrer.startsWith('https://inrp2p.com/') ? 'inrp2p' : 'direct');
  const body = JSON.stringify({
    ...Object.fromEntries(FIELDS.map(field => [field, input[field]])),
    name: fields.namedItem('name').value, role: fields.role.value, company: fields.company.value, email: fields.email.value,
    stack: '', details, website: fields.website.value, consent: fields.consent.checked,
    introduction: fields.introduction.checked && !fields.introduction.disabled,
    source, entry: 'planner', campaign: query.get('utm_campaign') || '',
  });
  if (pending?.body !== body) pending = { body, id: crypto.randomUUID() };
  sending = true;
  submit.disabled = true;
  say('Sending your brief…');
  try {
    const response = await fetch('/api/opportunities', { method: 'POST', signal: AbortSignal.timeout(12000),
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': pending.id }, body });
    const result = await response.json();
    if (response.status === 202 && result.reference === pending.id) {
      complete = true;
      pending = null;
      form.dataset.sent = '';
      sheet.dataset.sent = '';
      heading.textContent = 'Brief sent'; back.textContent = 'Close';
      $('[data-brief="status"]', sheet).textContent = 'Sent for commercial review';
      renew($('[data-brief="status"]', sheet));
      say(`Brief received. Your reference is ${result.reference}. INRSettle will review your requirements and reply by email.`, true);
      intake.focus();
    } else if (response.status === 422 && result.field && fields.namedItem(result.field)) {
      say('Review the highlighted detail and send the brief again.');
      fields.namedItem(result.field).focus();
    } else if (response.status === 422 && result.field && FIELDS.includes(result.field)) {
      say(`Check “${ASK[result.field].toLowerCase()}” in the sentence and send the brief again.`);
    } else if (response.status === 429) {
      say('Too many requests. Wait ten minutes and retry. Your sentence and details are still here.');
    } else if (response.status === 409) {
      pending = null;
      say('This retry could not be matched. Review your details and send again.');
    } else {
      say('The brief could not be confirmed. Retry with the same details to keep the same reference.');
    }
  } catch {
    say('The brief could not be confirmed. Retry with the same details to keep the same reference.');
  } finally {
    sending = false;
    submit.disabled = complete || !available;
  }
});

// The words become buttons, each named by what it asks and what it says.
for (const button of phrase.querySelectorAll('.pick')) {
  Object.entries({ role: 'button', tabindex: '0', 'aria-haspopup': 'dialog', 'aria-expanded': 'false' }).forEach(([name, value]) => button.setAttribute(name, value));
  button.setAttribute('aria-label', named(button.dataset.field, $('.said', button).textContent));
}

// On one column the brief is below the sentence, so a dock carries its status until it is
// in sight. It steps aside while a word is being chosen.
if (dock) {
  let below = false;
  new IntersectionObserver(([entry]) => {
    below = !entry.isIntersecting && entry.boundingClientRect.top > 0;
    dock.hidden = !below;
  }, { rootMargin: '0px 0px -12% 0px' }).observe(sheet);
  dock.addEventListener('click', event => {
    event.preventDefault();
    sheet.scrollIntoView({ behavior: still.matches ? 'instant' : 'smooth', block: 'start' });
    sheet.focus({ preventScroll: true });
  });
}

// A sentence that came in a link is written in at once, without anything moving.
render({ quiet: true });
tellStrip();
setInterval(() => document.hidden || tellClocks(), 15000);
