// The first screen's one field: what a business needs to move, typed or said in its own words.
// The words are read here, in the browser, as they come. The strip beside them takes on the
// currencies and cuts the rest into its metal, the planet further down turns to the corridor,
// and the planner writes the brief. The words go to the planner in the tab's own storage, never
// in its address.
import { legend, read } from './phrase-read.js';
import { CARRIED, blocked } from './phrase-model.js';
import { tell } from './ribbon/legend.js';
import { canListen, createVoice } from './voice.js';

const form = document.querySelector('[data-tell]'), field = form.querySelector('textarea'), status = document.querySelector('[data-tell-status]'), mic = form.querySelector('[data-tell-voice]');
const still = matchMedia('(prefers-reduced-motion: reduce)'), narrow = matchMedia('(max-width: 40rem)');
const EXAMPLES = JSON.parse(field.dataset.examples), examples = () => EXAMPLES[narrow.matches ? 'short' : 'long'];

// The field grows by a line when the words need it. An example always stays on one.
function fit() { field.style.height = ''; form.toggleAttribute('data-long', Boolean(field.value) && field.scrollHeight > field.clientHeight + 2); if (field.value) field.style.height = `${field.scrollHeight}px`; field.scrollTop = field.scrollHeight; }
let waiting = 0, told = '';
function show(words) {
  const next = words.trim() ? legend(words) : legend(field.placeholder), key = JSON.stringify(next);
  if (key === told) return;
  told = key;
  tell(next);
  // The planet takes the visitor's own corridor, but not one of the examples.
  if (next && words.trim()) document.dispatchEvent(new CustomEvent('inrsettle:told', { detail: next }));
}
const say = words => { if (status.textContent !== words) status.textContent = words; };
function changed() {
  fit();
  clearTimeout(waiting);
  waiting = setTimeout(() => {
    const words = field.value;
    show(words);
    say(!words.trim() ? '' : blocked(read(words).input) ? 'INRSettle does not accept this activity.' : '');
  }, 220);
}
field.addEventListener('input', () => { voice?.stop(); changed(); });
field.addEventListener('keydown', event => { if (event.key === 'Enter' && !event.isComposing) { event.preventDefault(); form.requestSubmit(); } });
form.addEventListener('submit', event => {
  event.preventDefault();
  voice?.abort();
  try { if (field.value.trim()) sessionStorage.setItem(CARRIED, field.value.trim()); else sessionStorage.removeItem(CARRIED); } catch { /* Storage can be blocked: the planner then opens empty. */ }
  location.assign(form.action);
});

let voice = null;
if (canListen) {
  mic.hidden = false;
  voice = createVoice({
    before: () => field.value,
    write: words => { field.value = words.slice(0, field.maxLength); changed(); },
    turn: on => { form.toggleAttribute('data-listening', on); mic.setAttribute('aria-label', on ? 'Stop listening' : 'Speak instead of typing'); if (on) say('Listening. Your browser’s own speech service turns it into text.'); },
    end: ({ failed, any, aborted }) => { say(aborted ? '' : failed || (any ? 'Got it. Press the arrow for your brief.' : '')); changed(); },
  });
  mic.addEventListener('click', () => voice.on ? voice.stop() : voice.start());
}

// While the field is empty it suggests what to say, one example at a time, and the strip shows
// what each of them comes to.
let suggesting = 0, which = 0, near = true;
const idle = () => !field.value && document.activeElement !== field && near && !document.hidden && !still.matches;
function suggest() {
  clearTimeout(suggesting);
  if (!idle()) return;
  let at = examples()[which].length, back = true;
  const step = () => {
    if (!idle()) { field.placeholder = examples()[which]; if (!field.value) show(''); return; }
    if (back) {
      at = Math.max(0, at - 2); field.placeholder = examples()[which].slice(0, at);
      if (!at) { back = false; which = (which + 1) % examples().length; }
      suggesting = setTimeout(step, at ? 16 : 360);
      return;
    }
    at++; field.placeholder = examples()[which].slice(0, at);
    if (at < examples()[which].length) suggesting = setTimeout(step, 26 + Math.random() * 26);
    else { show(''); suggest(); }
  };
  suggesting = setTimeout(step, 6400);
}
field.addEventListener('focus', () => { clearTimeout(suggesting); field.placeholder = examples()[which]; show(field.value); });
field.addEventListener('blur', suggest);
document.addEventListener('visibilitychange', () => { if (document.hidden) voice?.stop(); suggest(); });
new IntersectionObserver(([entry]) => { near = entry.isIntersecting; suggest(); }).observe(form);
new ResizeObserver(fit).observe(form);
narrow.addEventListener('change', () => { which = 0; field.placeholder = examples()[0]; show(field.value); });

field.placeholder = examples()[0];
show(field.value);
