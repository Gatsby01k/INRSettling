// The pieces of the corridor planner that are written both into the page and, as the words
// change, by its script: so the brief a page opens with and the brief it is rewritten into are
// made the same way.
import { COINS, coin, mark } from './marks.js';
import { ASK, CHECK_MARKS, PLACES, UNSTATED } from './phrase-model.js';

export const esc = text => String(text).replace(/[&<>"]/g, letter => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[letter]);

// A screen reader hears what a fact answers before what it says.
export const named = (field, text) => `${ASK[field]}: ${text}`;

// What has been understood, one fact to a chip, in the fewest words that say it.
export const SHORT = {
  industry: { 'software-services': 'Software & services', marketplace: 'Platform or marketplace', commerce: 'Digital commerce', 'digital-assets': 'Digital assets',
    'regulated-trading': 'Regulated trading', entertainment: 'Games & entertainment', logistics: 'Logistics & trade', other: 'Your business' },
  audience: { merchant: 'Merchant or platform', payments: 'Payment provider', liquidity: 'Liquidity provider', otc: 'OTC desk', distribution: 'Partner' },
  use: { 'supplier-payments': 'Supplier payments', 'merchant-settlement': 'Merchant settlement', 'platform-payouts': 'Payouts', 'treasury-liquidity': 'Treasury & liquidity',
    'otc-technology': 'Desk technology', 'money-gaming': 'Money gaming', 'third-party-accounts': 'Third-party accounts' },
  direction: { 'to-india': 'Into India', 'from-india': 'Out of India', both: 'Both ways', undecided: 'Direction open' },
  volume: { evaluating: 'Volume open', 'under-100k': 'Under $100k a month', '100k-1m': '$100k–$1m a month', 'over-1m': 'Over $1m a month' },
  integration: { evaluating: 'However works best', api: 'By API', manual: 'By file', hybrid: 'API and files' },
  timeline: { evaluating: 'When ready', immediate: 'Within 30 days', quarter: 'Within 90 days', later: 'Later this year' },
};
const OPEN = { industry: 'What business?', jurisdiction: 'Where are you based?', market: 'Who is on the other side?' };
const MARKS = { industry: 'business', jurisdiction: 'entity', market: 'globe', direction: 'border', use: 'purpose', volume: 'chart', timeline: 'calendar', integration: 'code', audience: 'users' };
const place = name => PLACES[name]?.[0].replace(/^the /, '') ?? name;
export const HELD_USES = ['money-gaming', 'third-party-accounts'];

// The side of the corridor that is not in rupees, which the money chip stands for.
export const awaySide = input => input.direction === 'from-india' ? 'settlementCurrency' : 'currency';
const code = value => value === 'other' ? 'FX' : value;

// The chips, in the order the facts are said. The first five are there once anything has been
// said; the rest only when said. An assumed fact asks for a tap to settle it.
export function chips(input, state) {
  const list = ['industry', 'jurisdiction'];
  if (input.jurisdiction === 'India') list.push('market');
  list.push('direction', 'money', 'use');
  for (const field of ['volume', 'timeline', 'integration', 'audience']) if (state[field]) list.push(field);
  return list.map(field => {
    if (field === 'money') {
      const side = awaySide(input), sure = state[side] ? 'said' : 'assumed';
      const coins = [input.currency, input.settlementCurrency].map(value => COINS[value] ? coin(value) : mark('globe')).join('<span class="heard-arrow">→</span>');
      const text = `${code(input.currency)} → ${code(input.settlementCurrency)}`;
      return `<li><button class="heard-chip heard-chip--money" type="button" data-field="${side}" data-state="${sure}" aria-haspopup="dialog" aria-expanded="false" aria-label="${esc(named(side, text))}${sure === 'assumed' ? ', assumed' : ''}"><span class="heard-coins" aria-hidden="true">${coins}</span><span>${esc(text)}</span></button></li>`;
    }
    const value = input[field];
    const open = field === 'jurisdiction' || field === 'market' ? value === UNSTATED : field === 'industry' && value === 'other' && !state.industry;
    const sure = open ? 'open' : state[field] ? 'said' : 'assumed';
    const text = open ? OPEN[field] : field === 'jurisdiction' ? `Based in ${place(value)}` : field === 'market' ? `With ${place(value)}` : SHORT[field][value];
    const held = field === 'use' && HELD_USES.includes(value);
    return `<li><button class="heard-chip" type="button" data-field="${field}" data-state="${sure}"${held ? ' data-held' : ''} aria-haspopup="dialog" aria-expanded="false" aria-label="${esc(open ? text : named(field, text))}${sure === 'assumed' ? ', assumed' : ''}">${mark(MARKS[field])}<span>${esc(text)}</span></button></li>`;
  }).join('');
}

// The words as written, each part that was understood marked beneath the text.
export function echo(text, marks, held = false) {
  let out = '', at = 0;
  for (const { start, end, field } of marks) {
    out += `${esc(text.slice(at, start))}<mark data-field="${field}"${held && field === 'use' ? ' data-held' : ''}>${esc(text.slice(start, end))}</mark>`;
    at = end;
  }
  // The last line has height even when it is empty.
  return `${out}${esc(text.slice(at))}​`;
}

// The route a brief is for, each currency led by its coin where it has one.
const leg = value => `<span class="brief-leg">${COINS[value] ? coin(value) : mark('globe')}${esc(value === 'other' ? 'Other' : value)}</span>`;
export function routeMarkup(input, brief) {
  if (brief.blocked || !['to-india', 'from-india'].includes(input.direction)) return esc(brief.route);
  return `${leg(input.currency)}<span class="brief-arrow" aria-hidden="true">→</span><span class="sr-only"> to </span>${leg(input.settlementCurrency)}`;
}
export const briefRow = ([title, text], i) => `<div><dt>${mark(CHECK_MARKS[i] ?? 'checklist')}${esc(title)}</dt><dd>${esc(text)}</dd></div>`;
