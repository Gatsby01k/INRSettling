// The pieces of the corridor planner that are written both into the page and, as the sentence
// changes, by its script: so the brief a page opens with and the brief it is rewritten into
// are made the same way.
import { COINS, coin, mark } from './marks.js';
import { ASK, CHECK_MARKS, parts } from './phrase-model.js';

export const esc = text => String(text).replace(/[&<>"]/g, letter => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[letter]);

// A word that can change acts as a button inside the sentence. It is not a <button>, for a
// button never breaks across lines and the sentence must wrap as one. A screen reader hears
// what it asks before what it says.
export const named = (field, text) => `${ASK[field]}: ${text}`;
export const word = ({ field, text }, n = 0) => `<span class="pick" data-field="${field}" style="--n: ${n}"><span class="said">${esc(text)}</span></span>`;
export function phraseLines(input) {
  let n = 0;
  return parts(input).map((line, i) => `<span class="phrase-line${i === 2 ? ' phrase-line--after' : ''}">${
    line.map(part => part.field ? word(part, n++) : part.article ? `<span data-article="${part.article}">${part.text}</span>` : esc(part.text)).join('')
  }</span>`).join(' ');
}

// The route a brief is for, each currency led by its coin where it has one.
const leg = code => `<span class="brief-leg">${COINS[code] ? coin(code) : mark('globe')}${esc(code === 'other' ? 'Other' : code)}</span>`;
export function routeMarkup(input, brief) {
  if (brief.blocked || !['to-india', 'from-india'].includes(input.direction)) return esc(brief.route);
  return `${leg(input.currency)}<span class="brief-arrow" aria-hidden="true">→</span><span class="sr-only"> to </span>${leg(input.settlementCurrency)}`;
}
export const briefRow = ([title, text], i) => `<div><dt>${mark(CHECK_MARKS[i] ?? 'checklist')}${esc(title)}</dt><dd>${esc(text)}</dd></div>`;
