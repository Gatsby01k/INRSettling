// The corridor planner. A person says or types what the business needs to move, in their own
// words. The words are read here, in the browser: the parts understood are marked under the
// text, the facts read from them stand in a row for a tap to correct, the strip runs the
// corridor they describe, the hour is told at both ends, and the brief beside them writes
// itself. Nothing is sent until the person sends the brief, and sending asks only who they are.
import { canDiscussIntroduction } from './commercial-model.js';
import { ASK, ELSEWHERE, FIELDS, LABELS, PLACES, PLACE_FIELDS, SAY, START, UNSTATED, blocked, choose, ends, linked, place, sentence, view } from './phrase-model.js';
import { read } from './phrase-read.js';
import { SHORT, briefRow, chips, esc, routeMarkup } from './phrase-view.js';

const $ = (selector, root = document) => root.querySelector(selector);
const sheet = $('#brief'), chooser = $('#chooser'), ask = $('.ask'), field = $('#ask'), echo = $('[data-echo]');
const heard = $('[data-heard]'), tryRow = $('[data-try]'), status = $('[data-ask-status]'), clear = $('[data-clear]');
const voice = $('[data-voice]'), dock = $('[data-dock]'), held = $('#phrase-held');
const still = matchMedia('(prefers-reduced-motion: reduce)');
const query = new URLSearchParams(location.search);
const EXAMPLES = JSON.parse(field.dataset.examples);
const LONGEST = echo.textContent;
const NOTHING = read('');

let text = '', reading = NOTHING, input = { ...START }, made = false, said = {};
// The facts chosen by hand, in the order they were chosen, each with what the words said of it
// then: a choice stands for as long as the words still say the same.
const chosen = new Map();
let shown = view(START), wasMade = false, told = null, lastRoute = routeMarkup(START, shown), lastChips = '';

// Something that changed is marked for a moment, so the eye goes to it.
function renew(node) {
  if (!node || still.matches) return;
  node.classList.remove('is-new');
  void node.offsetWidth;
  node.classList.add('is-new');
  node.addEventListener('animationend', () => node.classList.remove('is-new'), { once: true });
}

// What the brief says: what the words say, with what was chosen by hand on top.
function derive() {
  for (const [name, choice] of chosen) if (reading.input[name] !== choice.reading) chosen.delete(name);
  let next = { ...reading.input };
  for (const [name, choice] of chosen) next = choose(next, name, choice.value);
  input = next;
  made = reading.heard.size > 0 || chosen.size > 0;
  said = Object.fromEntries(FIELDS.map(name => [name, reading.heard.has(name) || chosen.has(name)]));
  said.currency = said.settlementCurrency = said.currency || said.settlementCurrency;
}
function remember(name, value) {
  chosen.delete(name);
  chosen.set(name, { value, reading: reading.input[name] });
}

// The words as written, each part understood marked under them. A part that stays is kept, so
// its mark is drawn once, when its words are first understood.
function writeEcho() {
  if (!text) { echo.textContent = LONGEST; return; }
  const parts = [];
  let at = 0;
  for (const { start, end, field: name } of reading.marks) {
    if (start > at) parts.push(['', text.slice(at, start)]);
    parts.push([name, text.slice(start, end)]);
    at = end;
  }
  parts.push(['', `${text.slice(at)}​`]);
  const nodes = [...echo.childNodes], stop = made && blocked(input);
  parts.forEach(([name, words], i) => {
    const node = nodes[i];
    if (name ? node?.nodeName === 'MARK' && node.dataset.field === name : node?.nodeType === Node.TEXT_NODE) {
      if (node.textContent !== words) node.textContent = words;
    } else {
      const fresh = name ? Object.assign(document.createElement('mark'), { textContent: words }) : document.createTextNode(words);
      if (name) { fresh.dataset.field = name; if (!still.matches) fresh.className = 'is-new'; }
      if (node) node.replaceWith(fresh); else echo.append(fresh);
    }
    if (name) echo.childNodes[i].toggleAttribute('data-held', stop && name === 'use');
  });
  while (echo.childNodes.length > parts.length) echo.lastChild.remove();
}

// The corridor the strip runs, and the hour at both ends of it. Until there is a brief, the
// strip runs the most common corridor.
const code = value => value === 'other' ? 'FX' : value;
function tellStrip(corridor) {
  const stop = made && blocked(corridor), key = `${corridor.currency} ${corridor.settlementCurrency} ${stop}`;
  if (told === key) return;
  told = key;
  const canvas = $('[data-corridor-ribbon]');
  if (canvas) Object.assign(canvas.dataset, { from: code(corridor.currency), to: code(corridor.settlementCurrency) });
  canvas?.toggleAttribute('data-held', stop);
  const border = $('.planner-stage .sides span:nth-child(2)');
  if (border) border.textContent = stop ? 'Not accepted' : 'Border';
  document.dispatchEvent(new CustomEvent('inrsettle:corridor-change', {
    detail: { funding: code(corridor.currency), delivery: code(corridor.settlementCurrency), held: stop },
  }));
}
function tellClocks() {
  const clocks = $('[data-clocks]');
  if (!clocks) return;
  for (const [name, words] of Object.entries(ends(made ? input : START))) $(`[data-clock="${name}"]`, clocks).textContent = words;
  clocks.classList.remove('is-waiting');
}

// The facts understood, one to a chip. A chip that was being used keeps the focus.
const key = chip => chip.classList.contains('heard-chip--money') ? 'money' : chip.dataset.field;
const chipFor = name => [...heard.querySelectorAll('.heard-chip')].find(chip => key(chip) === name);
function writeChips(quiet) {
  const markup = chips(input, said);
  if (markup === lastChips) return;
  const before = new Map([...heard.querySelectorAll('.heard-chip')].map(chip => [key(chip), chip.getAttribute('aria-label')]));
  const focused = heard.contains(document.activeElement) ? key(document.activeElement) : null;
  heard.innerHTML = lastChips = markup;
  for (const chip of heard.querySelectorAll('.heard-chip')) if (!quiet && before.get(key(chip)) !== chip.getAttribute('aria-label')) renew(chip);
  if (focused) chipFor(focused)?.focus({ preventScroll: true });
  if (open) {
    const chip = chipFor(open.key);
    if (chip) { open.button = chip; chip.setAttribute('aria-expanded', 'true'); chip.classList.add('is-open'); } else close({ back: false });
  }
}

function writeBrief(quiet) {
  const next = view(input), was = shown;
  shown = next;
  sheet.dataset.tone = next.tone;
  const part = name => $(`[data-brief="${name}"]`, sheet);
  if (part('status').textContent !== next.status) { part('status').textContent = next.status; if (!quiet) renew(part('status')); }
  const route = routeMarkup(input, next);
  if (route !== lastRoute) { part('route').innerHTML = lastRoute = route; if (!quiet) renew(part('route')); }
  if (part('way').textContent !== next.way) part('way').textContent = next.way;
  part('label').hidden = next.blocked;
  const rows = part('items');
  rows.hidden = next.blocked;
  next.items.forEach((item, i) => {
    const row = rows.children[i];
    if (row && was.items[i]?.[0] === item[0] && was.items[i]?.[1] === item[1] && !was.blocked) return;
    const holder = document.createElement('div');
    holder.innerHTML = briefRow(item, i);
    const fresh = holder.firstElementChild;
    if (row) row.replaceWith(fresh); else rows.append(fresh);
    if (!quiet) renew(fresh);
  });
  while (rows.children.length > next.items.length) rows.lastElementChild.remove();
  part('summary').textContent = next.summary;
  part('actions').hidden = next.blocked;
}

// On one column the brief is below the words, so a dock carries its status until it is in
// sight. It steps aside while a fact is being chosen.
let below = false;
function tellDock() {
  if (!dock) return;
  dock.dataset.tone = shown.tone;
  const tone = $('[data-dock="status"]', dock);
  if (tone.textContent !== shown.status) tone.textContent = shown.status;
  $('[data-dock="route"]', dock).textContent = shown.blocked ? 'No brief for this activity' : shown.route;
  dock.hidden = !(made && below);
}

// Under the words: what the microphone is doing, or else the one thing most worth adding next.
let hinting = 0;
const say = words => { if (status.textContent !== words) status.textContent = words; };
function hint(now = false) {
  clearTimeout(hinting);
  if (listening) return;
  const words = !text.trim() ? (made ? 'Your corridor is set. Add what your business does and where it’s based, or choose it below.' : '')
    : !made ? 'Keep going: what does your business do, and which way does the money go?'
    : blocked(input) ? ''
    : input.jurisdiction === UNSTATED ? 'Where is your business based? Add it, or choose it below.'
    : input.jurisdiction === 'India' && input.market === UNSTATED ? 'Where is the other side? Add the country, or choose it below.'
    : !said.industry ? 'What does your business do? Add it, or choose it below.'
    : !said.volume ? 'Roughly how much a month? Add it if you know.'
    : 'That’s a whole brief. Change anything below, or send it.';
  if (now) say(words); else hinting = setTimeout(() => say(words), 900);
}

function commit({ quiet = false } = {}) {
  clearTimeout(waiting);
  sheet.toggleAttribute('data-empty', !made);
  tryRow.hidden = made;
  heard.hidden = !made;
  if (made) {
    writeChips(quiet);
    writeBrief(quiet);
    if (!wasMade && !quiet) renew($('[data-brief="made"]', sheet));
  } else if (open) close({ back: false });
  wasMade = made;
  held.hidden = !(made && blocked(input));
  tellStrip(made ? input : START);
  tellClocks();
  tellDock();
  hint(quiet);
}

// Every change to the words is read at once and marked at once; the rest follows a moment
// later, so the brief is not rewritten at every letter.
let waiting = 0;
function changed({ now = false } = {}) {
  text = field.value;
  reading = text.trim() ? read(text) : NOTHING;
  derive();
  writeEcho();
  ask.toggleAttribute('data-empty', !text);
  clear.hidden = !text;
  clearTimeout(waiting);
  if (now) commit(); else waiting = setTimeout(commit, 160);
}

// The chooser: what a fact can be, and for a place a box to type any other.
const list = $('#chooser-list'), title = $('#chooser-title'), find = $('.chooser-find'), typed = $('input', find);
let open = null, active = 0;
const narrow = matchMedia('(max-width: 40rem)');
const alike = (a, b) => a.toLowerCase().replace(/&/g, 'and') === b.toLowerCase().replace(/&/g, 'and');

function choices(name) {
  if (PLACE_FIELDS.includes(name)) {
    const words = typed.value.trim().toLowerCase();
    const names = words ? [...Object.keys(PLACES), ...Object.keys(ELSEWHERE)].filter(one => one.toLowerCase().includes(words) || PLACES[one]?.[0].toLowerCase().includes(words)) : Object.keys(PLACES);
    const items = names.slice(0, 30).map(one => ({ value: one, words: one }));
    const own = place(typed.value);
    if (own && !items.some(item => item.value.toLowerCase() === own.toLowerCase())) items.push({ value: own, words: own, note: 'As you typed it' });
    if (!words && input[name] !== UNSTATED && !Object.hasOwn(PLACES, input[name])) items.unshift({ value: input[name], words: input[name], note: 'From your words' });
    return items;
  }
  const money = name === 'currency' || name === 'settlementCurrency';
  return Object.keys(SAY[name]).map(value => {
    const label = LABELS[name][value], words = money ? (value === 'other' ? 'Other' : value) : SHORT[name][value];
    const stop = name === 'use' && blocked({ use: value });
    return { value, words, note: stop ? 'INRSettle does not accept this' : alike(label, words) ? '' : label, held: stop };
  });
}

function point(index) {
  const options = [...list.children];
  if (!options.length) return;
  active = (index + options.length) % options.length;
  options.forEach((option, i) => option.classList.toggle('is-active', i === active));
  const option = options[active];
  (PLACE_FIELDS.includes(open.field) ? typed : list).setAttribute('aria-activedescendant', option.id);
  // Only the list scrolls to the choice, never the page.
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
  const rect = button.getBoundingClientRect(), width = chooser.offsetWidth;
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
  if (back && button.isConnected) button.focus({ preventScroll: true });
}

function show(button) {
  if (open?.button === button) { close(); return; }
  close({ back: false });
  const name = button.dataset.field;
  open = { field: name, key: key(button), button };
  button.setAttribute('aria-expanded', 'true');
  button.classList.add('is-open');
  title.textContent = ASK[name];
  const places = PLACE_FIELDS.includes(name);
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

// A choice settles the fact, whether it changes it or only confirms what was assumed.
function pick(value) {
  if (!open) return;
  const { field: name, key: was } = open;
  close({ back: false });
  if (complete) unsend();
  remember(name, value);
  derive();
  writeEcho();
  commit();
  chipFor(was)?.focus({ preventScroll: true });
}

heard.addEventListener('click', event => {
  const chip = event.target.closest('.heard-chip');
  if (chip) show(chip);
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
    // A letter goes to the next choice that starts with it.
    const letter = event.key.toLowerCase(), order = [...options.slice(active + 1), ...options.slice(0, active + 1)];
    const found = order.find(option => option.textContent.trim().toLowerCase().startsWith(letter));
    if (found) point(options.indexOf(found));
  }
});
document.addEventListener('pointerdown', event => {
  if (open && !chooser.contains(event.target) && !open.button.contains(event.target)) close({ back: false });
});
addEventListener('resize', () => open && position(open.button));

// An example is written in as if typed, so the brief can be seen writing itself.
let typing = 0;
const stopTyping = () => { clearTimeout(typing); typing = 0; };
function play(words, { focus }) {
  stopTyping();
  listening?.recognition.abort();
  chosen.clear();
  if (complete) unsend();
  if (focus) field.focus({ preventScroll: true });
  const done = () => {
    typing = 0;
    changed({ now: true });
    hint(true);
    if (focus) field.setSelectionRange(words.length, words.length);
  };
  if (still.matches) { field.value = words; done(); return; }
  let at = 0;
  // The brief follows word by word.
  const step = () => {
    at += 1;
    field.value = words.slice(0, at);
    if (at >= words.length) { done(); return; }
    const end = /[ ,.]/.test(words[at - 1]);
    changed({ now: end });
    typing = setTimeout(step, end ? 46 : 18 + Math.random() * 22);
  };
  step();
}
tryRow.addEventListener('click', event => {
  const button = event.target.closest('[data-example]');
  // A keyboard keeps its place: the example's words are where it goes next.
  if (button) play(button.dataset.example, { focus: event.detail === 0 });
});

// While the field is empty it suggests what to say, one example at a time.
let suggesting = 0, which = 0;
function suggest() {
  clearTimeout(suggesting);
  const full = EXAMPLES[which];
  if (still.matches || text || document.activeElement === field || document.hidden) { field.placeholder = full; return; }
  let at = full.length, back = false;
  const step = () => {
    if (text || document.activeElement === field) { field.placeholder = EXAMPLES[which]; return; }
    if (back) {
      at = Math.max(0, at - 3);
      field.placeholder = EXAMPLES[which].slice(0, at);
      if (at) { suggesting = setTimeout(step, 14); return; }
      which = (which + 1) % EXAMPLES.length;
      back = false;
      suggesting = setTimeout(step, 420);
      return;
    }
    at += 1;
    field.placeholder = EXAMPLES[which].slice(0, at);
    if (at < EXAMPLES[which].length) suggesting = setTimeout(step, 30 + Math.random() * 30);
    else { back = true; suggesting = setTimeout(step, 3400); }
  };
  at = full.length; back = true;
  suggesting = setTimeout(step, 4200);
}
field.addEventListener('focus', () => { clearTimeout(suggesting); field.placeholder = EXAMPLES[which]; });
field.addEventListener('blur', () => { if (!text) suggest(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(suggesting); listening?.recognition.stop(); } else if (!text) suggest(); });

field.addEventListener('input', () => {
  stopTyping();
  listening?.recognition.stop();
  if (complete) unsend();
  changed();
});
clear.addEventListener('click', () => {
  stopTyping();
  listening?.recognition.abort();
  chosen.clear();
  if (complete) unsend();
  field.value = '';
  changed({ now: true });
  say('');
  field.focus();
});

// Speaking: the browser's own speech service writes the words in as they are said, and the
// brief follows them. A pause of a few seconds ends it.
const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let listening = null;
function language() {
  const tags = navigator.languages?.length ? navigator.languages : [navigator.language || 'en-US'];
  return tags.find(tag => /^en-[a-z]{2}$/i.test(tag)) ?? (tags.some(tag => /-IN$/i.test(tag)) ? 'en-IN' : 'en-US');
}
const FAILED = {
  'not-allowed': 'The microphone is off for this page. Allow it in your browser, or type instead.',
  'service-not-allowed': 'Speech is turned off in this browser. Type instead.',
  'no-speech': 'Nothing was heard. Try again, or type instead.',
  'audio-capture': 'No microphone was found. Type instead.',
  network: 'The speech service could not be reached. Type instead.',
};
function hear(on) {
  $('[data-voice-label]', voice).textContent = on ? 'Stop' : 'Speak';
  voice.setAttribute('aria-label', on ? 'Stop listening' : 'Speak instead of typing');
  ask.toggleAttribute('data-listening', on);
}
function listen(lang = language()) {
  stopTyping();
  close({ back: false });
  const recognition = new Recognition();
  Object.assign(recognition, { lang, continuous: true, interimResults: true, maxAlternatives: 1 });
  const base = field.value.trim() ? `${field.value.trim()} ` : '';
  const session = { recognition, any: false, quiet: 0, failed: '', retry: false, aborted: false };
  const hush = wait => { clearTimeout(session.quiet); session.quiet = setTimeout(() => recognition.stop(), wait); };
  recognition.onresult = event => {
    let words = [...event.results].map(result => result[0].transcript.trim()).filter(Boolean).join(' ').replace(/\s+/g, ' ');
    if (!base) words = words.charAt(0).toUpperCase() + words.slice(1);
    session.any ||= Boolean(words);
    if (complete) unsend();
    field.value = (base + words).slice(0, field.maxLength);
    changed();
    hush(2600);
  };
  recognition.onerror = event => {
    if (event.error === 'language-not-supported' && lang !== 'en-US') { session.retry = true; return; }
    if (event.error === 'aborted') session.aborted = true;
    else session.failed = FAILED[event.error] ?? 'Speech stopped. Try again, or type instead.';
  };
  recognition.onend = () => {
    clearTimeout(session.quiet);
    if (listening !== session) return;
    listening = null;
    hear(false);
    if (session.retry) { listen('en-US'); return; }
    changed({ now: true });
    clearTimeout(hinting);
    say(session.aborted ? '' : session.failed || (session.any ? 'Got it. Change anything below that isn’t right.' : FAILED['no-speech']));
  };
  try { recognition.start(); } catch { say('Speech could not start. Type instead.'); return; }
  listening = session;
  hear(true);
  say('Listening. Say what you need to move, then pause.');
  hush(9000);
}
// Most browsers can listen, so the page is written for them and the room for the button is
// kept from the start: where one cannot, the words about speaking are taken away instead.
if (Recognition && voice) {
  voice.hidden = false;
  hear(false);
  voice.addEventListener('click', () => listening ? listening.recognition.stop() : listen());
} else {
  for (const words of document.querySelectorAll('[data-voice-note]')) words.hidden = true;
}

// The brief kept as a document, and as a link. The link carries the facts, never the words.
function address() {
  const params = new URLSearchParams(location.search);
  for (const name of FIELDS) { if (made && said[name]) params.set(name, input[name]); else params.delete(name); }
  const rest = params.toString();
  return `${location.origin}${location.pathname}${rest ? `?${rest}` : ''}`;
}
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
    const html = await briefDocument({ input, words: text, link: address(), issued: new Date() });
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
// Words changed after sending make a new brief, which can be sent in its turn.
function unsend() {
  complete = false;
  delete form.dataset.sent; delete sheet.dataset.sent;
  heading.textContent = 'Send this brief'; back.textContent = 'Keep editing';
  answer(''); submit.disabled = !available;
}
function answer(words, done = false) {
  intake.textContent = words;
  intake.toggleAttribute('data-done', done);
}
async function checkAvailability() {
  try {
    const response = await fetch('/api/opportunities', { cache: 'no-store', signal: AbortSignal.timeout(7000) });
    available = response.ok && (await response.json()).available === true;
  } catch { available = false; }
  if (complete) return;
  if (available) { answer(''); submit.disabled = false; return; }
  submit.disabled = true;
  intake.textContent = 'Online intake is temporarily unavailable. Open the brief as a document to keep it, or ';
  const email = Object.assign(document.createElement('a'), { href: 'mailto:info@inrsettle.com', textContent: 'email INRSettle' });
  const retry = Object.assign(document.createElement('button'), { type: 'button', className: 'text-link', textContent: 'Check again' });
  retry.addEventListener('click', () => { retry.disabled = true; void checkAvailability(); });
  intake.append(email, '. ', retry);
}
// What the team reads first: the person's own words, or, without them, the sentence the brief
// stands for.
const words = () => text.trim().replace(/\s+/g, ' ');
$('[data-send]', sheet).addEventListener('click', () => {
  if (blocked(input)) return;
  listening?.recognition.stop();
  $('[data-quote]', form).textContent = words() || sentence(input);
  const introduction = $('[data-introduction]', form), allowed = canDiscussIntroduction(input);
  introduction.hidden = !allowed;
  fields.introduction.disabled = !allowed;
  if (!allowed) fields.introduction.checked = false;
  dialog.showModal();
  if (!complete) {
    if (available === null) { submit.disabled = true; answer('Checking commercial intake availability.'); void checkAvailability(); }
    const first = ['name', 'company', 'email'].map(name => fields.namedItem(name)).find(one => !one.value);
    (first ?? fields.namedItem('name')).focus();
  }
});
for (const button of form.querySelectorAll('[data-close]')) button.addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (sending || complete) return;
  const invalid = [...form.querySelectorAll('input[required]')].find(one => !one.validity.valid || (one.type !== 'checkbox' && one.value.trim().length < Number(one.minLength || 0)));
  if (invalid) { invalid.reportValidity(); invalid.focus(); return; }
  if (!available) { answer('Online intake is temporarily unavailable. Your words and details are still here.'); return; }
  const note = fields.note.value.trim(), own = words().length >= 10 ? words() : sentence(input);
  const details = (note ? `${own}\n\n${note}` : own).slice(0, 900);
  const source = query.get('utm_source') || query.get('source') || (document.referrer.startsWith('https://inrp2p.com/') ? 'inrp2p' : 'direct');
  const body = JSON.stringify({
    ...Object.fromEntries(FIELDS.map(name => [name, input[name]])),
    name: fields.namedItem('name').value, role: '', company: fields.company.value, email: fields.email.value,
    stack: '', details, website: fields.website.value, consent: fields.consent.checked,
    introduction: fields.introduction.checked && !fields.introduction.disabled,
    source, entry: 'planner', campaign: query.get('utm_campaign') || '',
  });
  if (pending?.body !== body) pending = { body, id: crypto.randomUUID() };
  sending = true;
  submit.disabled = true;
  answer('Sending your brief…');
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
      answer(`Brief received. Your reference is ${result.reference}. INRSettle will review your requirements and reply by email.`, true);
      intake.focus();
    } else if (response.status === 422 && result.field && fields.namedItem(result.field)) {
      answer('Review the highlighted detail and send the brief again.');
      fields.namedItem(result.field).focus();
    } else if (response.status === 422 && result.field && FIELDS.includes(result.field)) {
      answer(`Check “${ASK[result.field].toLowerCase()}” in the brief and send it again.`);
    } else if (response.status === 429) {
      answer('Too many requests. Wait ten minutes and retry. Your words and details are still here.');
    } else if (response.status === 409) {
      pending = null;
      answer('This retry could not be matched. Review your details and send again.');
    } else {
      answer('The brief could not be confirmed. Retry with the same details to keep the same reference.');
    }
  } catch {
    answer('The brief could not be confirmed. Retry with the same details to keep the same reference.');
  } finally {
    sending = false;
    submit.disabled = complete || !available;
  }
});

if (dock) {
  new IntersectionObserver(([entry]) => {
    below = !entry.isIntersecting && entry.boundingClientRect.top > 0;
    tellDock();
  }, { rootMargin: '0px 0px -12% 0px' }).observe(sheet);
  dock.addEventListener('click', event => {
    event.preventDefault();
    sheet.scrollIntoView({ behavior: still.matches ? 'instant' : 'smooth', block: 'start' });
    sheet.focus({ preventScroll: true });
  });
}

// A link may carry facts chosen elsewhere, such as the corridor picked on the home page: they
// stand as chosen until the words say otherwise. Words the browser kept are read again.
for (const [name, value] of Object.entries(linked(Object.fromEntries(query)))) remember(name, value);
changed();
commit({ quiet: true });
setInterval(() => document.hidden || tellClocks(), 15000);
suggest();
