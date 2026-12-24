// The corridor brief: its fields, the words each one is said in, and the sentence they make.
// The planner reads a person's own words into these fields (phrase-read.js), and a brief with
// no words of its own is said in this sentence. Every value offered is one the intake accepts.
// Like the rest of the site it names no rate, fee or delivery time.
import { allCurrencies, audiences, blockedUses, commercialBrief, directions, industries, integrations, timelines, useCases } from './commercial-model.js';
import { volumes } from './settlement-planner.js';

// The places offered first, as the sentence says them, and the city whose hour stands for each.
export const PLACES = {
  'United States': ['the United States', 'New York', 'America/New_York'],
  'United Kingdom': ['the United Kingdom', 'London', 'Europe/London'],
  'United Arab Emirates': ['the UAE', 'Dubai', 'Asia/Dubai'],
  Singapore: ['Singapore', 'Singapore', 'Asia/Singapore'],
  Germany: ['Germany', 'Frankfurt', 'Europe/Berlin'],
  Netherlands: ['the Netherlands', 'Amsterdam', 'Europe/Amsterdam'],
  'Hong Kong': ['Hong Kong', 'Hong Kong', 'Asia/Hong_Kong'],
  Canada: ['Canada', 'Toronto', 'America/Toronto'],
  Australia: ['Australia', 'Sydney', 'Australia/Sydney'],
  Switzerland: ['Switzerland', 'Zurich', 'Europe/Zurich'],
  'Saudi Arabia': ['Saudi Arabia', 'Riyadh', 'Asia/Riyadh'],
  Japan: ['Japan', 'Tokyo', 'Asia/Tokyo'],
  India: ['India', 'India', 'Asia/Kolkata', 'IST'],
};
export const PLACE_FIELDS = ['jurisdiction', 'market'];
// Other places a person may name, with the city whose hour stands for each.
export const ELSEWHERE = {
  France: ['Paris', 'Europe/Paris'], Ireland: ['Dublin', 'Europe/Dublin'], Spain: ['Madrid', 'Europe/Madrid'], Italy: ['Milan', 'Europe/Rome'],
  Portugal: ['Lisbon', 'Europe/Lisbon'], Belgium: ['Brussels', 'Europe/Brussels'], Austria: ['Vienna', 'Europe/Vienna'], Sweden: ['Stockholm', 'Europe/Stockholm'],
  Norway: ['Oslo', 'Europe/Oslo'], Denmark: ['Copenhagen', 'Europe/Copenhagen'], Finland: ['Helsinki', 'Europe/Helsinki'], Poland: ['Warsaw', 'Europe/Warsaw'],
  Estonia: ['Tallinn', 'Europe/Tallinn'], Lithuania: ['Vilnius', 'Europe/Vilnius'], Cyprus: ['Limassol', 'Asia/Nicosia'], Malta: ['Valletta', 'Europe/Malta'],
  Luxembourg: ['Luxembourg', 'Europe/Luxembourg'], Europe: ['Brussels', 'Europe/Brussels'], Israel: ['Tel Aviv', 'Asia/Jerusalem'], Turkey: ['Istanbul', 'Europe/Istanbul'],
  Qatar: ['Doha', 'Asia/Qatar'], Bahrain: ['Manama', 'Asia/Bahrain'], Kuwait: ['Kuwait City', 'Asia/Kuwait'], Oman: ['Muscat', 'Asia/Muscat'],
  Egypt: ['Cairo', 'Africa/Cairo'], Nigeria: ['Lagos', 'Africa/Lagos'], Kenya: ['Nairobi', 'Africa/Nairobi'], 'South Africa': ['Johannesburg', 'Africa/Johannesburg'],
  Mauritius: ['Port Louis', 'Indian/Mauritius'], 'Sri Lanka': ['Colombo', 'Asia/Colombo'], Bangladesh: ['Dhaka', 'Asia/Dhaka'], Nepal: ['Kathmandu', 'Asia/Kathmandu'],
  China: ['Shanghai', 'Asia/Shanghai'], 'South Korea': ['Seoul', 'Asia/Seoul'], Taiwan: ['Taipei', 'Asia/Taipei'], Indonesia: ['Jakarta', 'Asia/Jakarta'],
  Malaysia: ['Kuala Lumpur', 'Asia/Kuala_Lumpur'], Thailand: ['Bangkok', 'Asia/Bangkok'], Philippines: ['Manila', 'Asia/Manila'], Vietnam: ['Ho Chi Minh City', 'Asia/Ho_Chi_Minh'],
  Brazil: ['São Paulo', 'America/Sao_Paulo'], Mexico: ['Mexico City', 'America/Mexico_City'], 'New Zealand': ['Auckland', 'Pacific/Auckland'],
};
// The money a place pays and is paid in, where INRSettle plans in it.
export const HOME_MONEY = {
  'United States': 'USD', 'United Kingdom': 'GBP', 'United Arab Emirates': 'AED', Singapore: 'SGD', Europe: 'EUR',
  ...Object.fromEntries(['Germany', 'Netherlands', 'France', 'Ireland', 'Spain', 'Italy', 'Portugal', 'Belgium', 'Austria', 'Finland', 'Estonia',
    'Lithuania', 'Cyprus', 'Malta', 'Luxembourg'].map(name => [name, 'EUR'])),
};
// A place nobody has named yet. The intake keeps it as written.
export const UNSTATED = 'Not stated';
// Where the homepage leaves the words said there, for the planner to take up: in the tab's own
// storage and never in an address.
export const CARRIED = 'inrsettle:words';

// What each choice is called inside the sentence. The intake's own name for it is in LABELS.
const money = { USD: 'US dollars', EUR: 'euros', GBP: 'pounds', AED: 'dirhams', SGD: 'Singapore dollars', USDC: 'USDC', USDT: 'USDT', INR: 'rupees', other: 'another currency' };
export const SAY = {
  industry: {
    'software-services': 'software or services company', marketplace: 'platform or marketplace', commerce: 'digital commerce business',
    'digital-assets': 'digital asset business', 'regulated-trading': 'regulated trading firm', entertainment: 'games company, with no wagering',
    logistics: 'logistics or trade business', other: 'business',
  },
  audience: { merchant: 'merchant or platform', payments: 'payment provider', liquidity: 'liquidity provider', otc: 'OTC desk', distribution: 'technology or distribution partner' },
  use: {
    'supplier-payments': 'pay suppliers and invoices', 'merchant-settlement': 'settle merchant payments', 'platform-payouts': 'make platform payouts',
    'treasury-liquidity': 'move treasury and liquidity', 'otc-technology': 'run desk or liquidity technology',
    'money-gaming': 'take money gaming or betting payments', 'third-party-accounts': 'pay through third-party bank accounts',
  },
  direction: { 'to-india': 'into India', 'from-india': 'out of India', both: 'into and out of India', undecided: 'in a direction still to decide' },
  currency: money,
  settlementCurrency: money,
  volume: { evaluating: 'at a volume still to size', 'under-100k': 'under $100k a month', '100k-1m': 'about $100k–$1m a month', 'over-1m': 'over $1m a month' },
  integration: { evaluating: 'however works best', api: 'by API and webhooks', manual: 'with files or an operator', hybrid: 'by API and by file' },
  timeline: { evaluating: 'when we are ready', immediate: 'within 30 days', quarter: 'within 90 days', later: 'later this year' },
};
export const LABELS = {
  industry: industries, audience: audiences, use: useCases, direction: directions, currency: allCurrencies,
  settlementCurrency: allCurrencies, volume: volumes, integration: integrations, timeline: timelines,
};
// What a word is asked for: the name a screen reader hears before it, and the chooser's title.
export const ASK = {
  industry: 'What your business is', jurisdiction: 'Where your business is', market: 'Where the other side is',
  audience: 'How you would work with INRSettle', use: 'What the payments are for', direction: 'Which way the money goes',
  currency: 'The currency it is funded in', settlementCurrency: 'The currency it is settled in', volume: 'Monthly volume',
  integration: 'How you would connect', timeline: 'When you would start',
};

// The sentence as it stands before anyone changes it: the most common corridor brief, with
// whatever is still open left open.
export const START = {
  industry: 'software-services', jurisdiction: 'United States', market: 'India', audience: 'merchant', use: 'supplier-payments',
  direction: 'to-india', currency: 'USD', settlementCurrency: 'INR', volume: 'evaluating', integration: 'evaluating', timeline: 'evaluating',
};
export const FIELDS = Object.keys(START);

// The sentence, in three: who you are, what the money does, and how you would begin. A word
// written `a:field` is the article in front of that field's word.
export const SENTENCE = [
  ['We’re ', 'a:industry', ' ', 'industry', ' in ', 'jurisdiction', ', working with ', 'market', '.'],
  ['As ', 'a:audience', ' ', 'audience', ', we ', 'use', ' ', 'direction', ', from ', 'currency', ' to ', 'settlementCurrency', ', ', 'volume', '.'],
  ['We’ll connect ', 'integration', ' and start ', 'timeline', '.'],
];

const controls = /[\x00-\x1f\x7f‪-‮⁦-⁩]/u;
// A place someone typed: what the intake accepts as a jurisdiction, or nothing.
export function place(text) {
  const value = typeof text === 'string' ? text.trim().replace(/\s+/g, ' ').normalize('NFC') : '';
  if (value.length < 2 || value.length > 100 || controls.test(value)) return '';
  const known = Object.keys(PLACES).find(name => name.toLowerCase() === value.toLowerCase() || PLACES[name][0].toLowerCase() === value.toLowerCase());
  return known ?? value;
}
// The words a field stands for in the sentence.
export function said(field, value) {
  if (PLACE_FIELDS.includes(field)) return PLACES[value]?.[0] ?? (value === 'Philippines' ? 'the Philippines' : value === UNSTATED ? 'a place still to name' : value);
  return SAY[field][value];
}
export const article = words => /^(?:[aeiou]|OTC\b)/i.test(words) ? 'an' : 'a';

// The facts a link carries, such as the corridor picked on the home page: each one the intake
// accepts, and nothing else.
export function linked(raw = {}) {
  const facts = {};
  for (const field of FIELDS) {
    const value = raw[field];
    if (PLACE_FIELDS.includes(field)) { const name = place(value); if (name) facts[field] = name; }
    else if (typeof value === 'string' && Object.hasOwn(SAY[field], value)) facts[field] = value;
  }
  return facts;
}

// Changing one word can change the words it belongs with: the rupee is on the side of India,
// so turning the direction moves the currencies across, and moving the rupee turns the direction.
export function choose(input, field, value) {
  const next = { ...input, [field]: value };
  const abroad = [input.currency, input.settlementCurrency].find(code => code !== 'INR') ?? 'USD';
  if (field === 'direction' && value === 'to-india') { next.currency = abroad; next.settlementCurrency = 'INR'; }
  if (field === 'direction' && value === 'from-india') { next.currency = 'INR'; next.settlementCurrency = abroad; }
  if (field === 'currency' && value === 'INR' && input.direction === 'to-india') { next.direction = 'from-india'; next.settlementCurrency = input.settlementCurrency === 'INR' ? abroad : input.settlementCurrency; }
  if (field === 'settlementCurrency' && value === 'INR' && input.direction === 'from-india') { next.direction = 'to-india'; next.currency = input.currency === 'INR' ? abroad : input.currency; }
  if (field === 'currency' && value !== 'INR' && input.direction === 'from-india' && input.settlementCurrency !== 'INR') { next.direction = 'to-india'; next.settlementCurrency = 'INR'; }
  if (field === 'settlementCurrency' && value !== 'INR' && input.direction === 'to-india' && input.currency !== 'INR') { next.direction = 'from-india'; next.currency = 'INR'; }
  return next;
}

// The parts of the sentence, in order: text, or a field with its words.
export function parts(input) {
  return SENTENCE.map(line => line.map(part => {
    if (part.startsWith('a:')) return { article: part.slice(2), text: article(said(part.slice(2), input[part.slice(2)])) };
    if (FIELDS.includes(part)) return { field: part, text: said(part, input[part]) };
    return { text: part };
  }));
}
export const sentence = input => parts(input).map(line => line.map(part => part.text).join('')).join(' ');
export const blocked = input => blockedUses.has(input.use);

// What the brief says for a sentence: how it is assessed, the route, and what to prepare. An
// activity INRSettle does not accept makes no brief at all.
export const CHECK_MARKS = ['business', 'purpose', 'route', 'receipt'];
export function view(input) {
  const brief = commercialBrief(input);
  if (brief.blocked) return { ...brief, tone: 'blocked', status: 'Not accepted', way: 'Outside the activities INRSettle accepts' };
  return { ...brief, tone: brief.status === 'Enhanced eligibility review' ? 'enhanced' : 'standard', way: `${directions[input.direction]} · ${useCases[input.use]}` };
}

// The brief as a list of named facts, in the intake's own words, for the document and the team.
export function facts(input) {
  return [
    ['Business role', audiences[input.audience]], ['Industry', industries[input.industry]],
    ['Entity jurisdiction', input.jurisdiction], ['Counterparty jurisdiction', input.market],
    ['Business use', useCases[input.use]], ['India corridor direction', directions[input.direction]],
    ['Funding currency', allCurrencies[input.currency]], ['Settlement currency', allCurrencies[input.settlementCurrency]],
    ['Monthly volume', volumes[input.volume]], ['Integration', integrations[input.integration]], ['Target timing', timelines[input.timeline]],
  ];
}

// The two ends of the corridor and the hour at each: the place abroad (the business's own, or
// the other side's when the business is in India) and India. A place the list does not know
// takes the hour of its currency's home market, or UTC for a digital one.
const HOME = { USD: ['New York', 'America/New_York'], EUR: ['Frankfurt', 'Europe/Berlin'], GBP: ['London', 'Europe/London'], AED: ['Dubai', 'Asia/Dubai'], SGD: ['Singapore', 'Asia/Singapore'] };
function ahead(zone, moment) {
  const part = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(moment).map(({ type, value }) => [type, Number(value)]));
  return Math.round((Date.UTC(part.year, part.month - 1, part.day, part.hour, part.minute) - moment) / 6e4);
}
export function ends(input, moment = new Date()) {
  const away = [input.jurisdiction, input.market].find(name => name !== 'India');
  const code = [input.currency, input.settlementCurrency].find(value => value !== 'INR');
  const [city, zone] = PLACES[away] ? PLACES[away].slice(1, 3) : ELSEWHERE[away] ?? HOME[code] ?? ['UTC', 'UTC'];
  const time = target => new Intl.DateTimeFormat('en-GB', { timeZone: target, hourCycle: 'h23', hour: '2-digit', minute: '2-digit' }).format(moment);
  const gap = ahead('Asia/Kolkata', moment) - ahead(zone, moment), hours = Math.floor(Math.abs(gap) / 60), minutes = Math.abs(gap) % 60;
  const length = [hours && `${hours} h`, minutes && `${minutes} min`].filter(Boolean).join(' ');
  return {
    city, abroad: `${city} ${time(zone)}`, india: `India ${time('Asia/Kolkata')} IST`,
    gap: gap ? `India is ${length} ${gap > 0 ? 'ahead of' : 'behind'} ${city}` : `India and ${city} keep the same time`,
  };
}
