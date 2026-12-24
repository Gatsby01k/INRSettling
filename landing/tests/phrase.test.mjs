import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { entries, parseOpportunity } from '../server/commercial/input.mjs';
import { blockedUses } from '../public/commercial-model.js';
import { CARRIED, FIELDS, LABELS, PLACES, SAY, START, UNSTATED, blocked, choose, ends, facts, linked, place, sentence, view } from '../public/phrase-model.js';
import { legend, read } from '../public/phrase-read.js';
import { chips } from '../public/phrase-view.js';
import { BRIEF_FILE, briefDocument } from '../public/brief-document.js';

const site = new URL('../public/', import.meta.url);
const file = name => readFile(new URL(name, site), 'utf8');
const [page, script, privacy, home, teller, speech] = await Promise.all(['plan/index.html', 'phrase.js', 'privacy/index.html', 'index.html', 'tell.js', 'voice.js'].map(file));
const main = page.slice(page.indexOf('<main'), page.indexOf('</main>')), sheets = await file('pages.css');
// The planner asks for no job title.
const contacts = { name: 'Asha Rao', role: '', company: 'Calder Trading LLC', email: 'asha@example.com' };
// The document inlines its fonts and wordmark; here they are read from the site's files.
const files = new Map();
globalThis.fetch = async path => new Response(files.get(path) ?? (files.set(path, await readFile(new URL('.' + path, site))), files.get(path)));
globalThis.FileReader ??= class { readAsDataURL(blob) { blob.arrayBuffer().then(bytes => { this.result = `data:${blob.type};base64,${Buffer.from(bytes).toString('base64')}`; this.onload(); }); } };
const send = (input, details = sentence(input)) => ({ ...Object.fromEntries(FIELDS.map(field => [field, input[field]])), ...contacts, stack: '', details, website: '', consent: true, introduction: false, source: 'direct', entry: 'planner', campaign: '' });

// What people say, and what the brief should make of it. Each line is one way of putting it.
const SAID = [
  ['We’re a SaaS company in Germany paying developers in India, about €80k a month.', { industry: 'software-services', jurisdiction: 'Germany', market: 'India', direction: 'to-india', currency: 'EUR', settlementCurrency: 'INR', use: 'supplier-payments', volume: 'under-100k' }],
  ['Indian IT services firm. US clients pay our invoices in dollars, roughly $250k a month.', { industry: 'software-services', jurisdiction: 'India', market: 'United States', direction: 'to-india', currency: 'USD', volume: '100k-1m' }],
  ['Marketplace in Dubai paying out sellers in India from USDT, starting next month.', { industry: 'marketplace', jurisdiction: 'United Arab Emirates', direction: 'to-india', currency: 'USDT', use: 'platform-payouts', timeline: 'immediate' }],
  ['We pay suppliers in China', { jurisdiction: 'India', market: 'China', direction: 'from-india', currency: 'INR', use: 'supplier-payments' }],
  ['We’re an Indian company and want to pay a supplier in Germany in euros', { jurisdiction: 'India', market: 'Germany', direction: 'from-india', currency: 'INR', settlementCurrency: 'EUR' }],
  ['UK based ecommerce brand, customers pay by card, we need to settle into India', { industry: 'commerce', jurisdiction: 'United Kingdom', direction: 'to-india', currency: 'GBP', use: 'merchant-settlement' }],
  ['We’re a payment provider in Singapore, about 2 million dollars a month into India, by API', { audience: 'payments', jurisdiction: 'Singapore', volume: 'over-1m', integration: 'api', currency: 'USD', direction: 'to-india' }],
  ['OTC desk in Dubai, USDT to INR, 5 crore a month', { audience: 'otc', jurisdiction: 'United Arab Emirates', currency: 'USDT', direction: 'to-india', volume: '100k-1m' }],
  ['we need to move our own funds to our Indian subsidiary from the US, ASAP', { use: 'treasury-liquidity', timeline: 'immediate', direction: 'to-india', jurisdiction: 'United States' }],
  ['Export proceeds from European clients into India, 1.2m euros a year', { direction: 'to-india', currency: 'EUR', volume: '100k-1m', market: 'Europe', jurisdiction: 'India' }],
  ['payroll for our team in India, we’re in Canada, around 300k CAD monthly', { use: 'platform-payouts', jurisdiction: 'Canada', currency: 'other', volume: '100k-1m', direction: 'to-india' }],
  ['We are a freight forwarder in Mumbai paying shipping lines in Singapore in SGD', { industry: 'logistics', jurisdiction: 'India', market: 'Singapore', direction: 'from-india', settlementCurrency: 'SGD' }],
  ['both ways between India and the UAE, dirhams', { direction: 'both', currency: 'AED' }],
  ['We’d like a CSV upload and an API later this year', { integration: 'hybrid', timeline: 'later' }],
  ['We’re from Kenya, our customers in India pay us', { jurisdiction: 'Kenya', market: 'India', direction: 'from-india' }],
  ['five lakh rupees a week to vendors in India from the Netherlands', { volume: 'under-100k', jurisdiction: 'Netherlands', currency: 'EUR', direction: 'to-india' }],
  ['We pay developers in India', { jurisdiction: UNSTATED, market: 'India', direction: 'to-india', currency: 'USD' }],
  ['Clients in the US pay us', { jurisdiction: 'India', market: 'United States', direction: 'to-india' }],
  ['We want to buy goods from a factory in China', { jurisdiction: 'India', market: 'China', direction: 'from-india' }],
  ['We sell to UK clients in pounds', { jurisdiction: 'India', market: 'United Kingdom', direction: 'to-india', currency: 'GBP' }],
  ['We provide software to US banks', { jurisdiction: 'India', market: 'United States', direction: 'to-india' }],
  ['Need to send 2.5 crore to our parent company in the UK', { jurisdiction: 'India', market: 'United Kingdom', direction: 'from-india', volume: '100k-1m' }],
  ['Hi, we’re an export house in Surat. We sell diamonds to buyers in Hong Kong', { industry: 'logistics', jurisdiction: 'India', market: 'Hong Kong', direction: 'to-india' }],
  ['Saudi client wants to pay us in riyals for software, we’re in Hyderabad', { jurisdiction: 'India', market: 'Saudi Arabia', direction: 'to-india', currency: 'other' }],
  // Forty million yen is not forty million dollars, whether the yen stand beside it or not.
  ['We are a trading company in Tokyo paying suppliers in India in yen, about 40 million a month', { jurisdiction: 'Japan', currency: 'other', volume: '100k-1m' }],
  ['about 5 million yen a month to India', { currency: 'other', volume: 'under-100k' }],
  ['We pay suppliers in India in dirhams, about 3 million a month', { currency: 'AED', volume: '100k-1m' }],
  // As a speech service writes it: no capitals, no punctuation, numbers in words.
  ['hi we are a software company based in new york and we pay our developers in india about eighty thousand dollars every month', { jurisdiction: 'United States', direction: 'to-india', currency: 'USD', volume: 'under-100k', industry: 'software-services' }],
  ['half a million euros a month from france to india by api starting next quarter', { volume: '100k-1m', currency: 'EUR', direction: 'to-india', integration: 'api', timeline: 'quarter', jurisdiction: 'France' }],
  ['i run a small agency in toronto and i need to pay freelancers in india maybe twenty grand a month', { jurisdiction: 'Canada', direction: 'to-india', volume: 'under-100k' }],
];

test('what people say is read into the brief they mean, typed or spoken', () => {
  for (const [words, want] of SAID) {
    const { input } = read(words);
    for (const [field, value] of Object.entries(want)) assert.equal(input[field], value, `${field} in “${words}”`);
  }
});

test('every sentence the brief can be said in reads back as the same brief', () => {
  const varied = { ...Object.fromEntries(['industry', 'audience', 'use', 'direction', 'volume', 'integration', 'timeline'].map(field => [field, Object.keys(SAY[field])])),
    currency: Object.keys(SAY.currency).filter(code => code !== 'INR'), jurisdiction: Object.keys(PLACES) };
  let trips = 0;
  for (const [field, values] of Object.entries(varied)) for (const value of values) {
    const base = field === 'jurisdiction' ? { ...START, jurisdiction: value, market: value === 'India' ? 'United States' : 'India' } : choose(START, field, value);
    for (const way of ['to-india', 'from-india']) {
      const input = field === 'direction' ? base : choose(base, 'direction', way), { input: back } = read(sentence(input));
      for (const name of FIELDS) assert.equal(back[name], input[name], `${name} in “${sentence(input)}”`);
      trips += 1;
    }
  }
  assert.ok(trips > 100);
});

test('an activity INRSettle does not accept is caught however it is put, and a denial is not mistaken for it', () => {
  for (const words of ['We run an online casino and want to pay players in India', 'rummy app paying winners', 'fantasy cricket betting app in Malta',
    'We’re a broker in Cyprus, need to pay out to clients via third-party bank accounts', 'we want to use our employees personal accounts to receive money']) {
    assert.ok(blocked(read(words).input), words);
  }
  for (const words of ['games company, no betting or wagering, paying artists in India', 'We are not a betting company, we make puzzle games',
    'We pay salaries into our employees’ bank accounts in India']) {
    assert.ok(!blocked(read(words).input), words);
  }
  const held = view(read('online casino paying players in India').input);
  assert.equal(held.tone, 'blocked');
  assert.equal(held.status, 'Not accepted');
  assert.match(script, /part\('actions'\)\.hidden = next\.blocked;/);
  assert.match(script, /\$\('\[data-send\]', sheet\)\.addEventListener\('click', \(\) => \{\n {2}if \(blocked\(input\)\) return;/);
  assert.match(script, /held: stop \}/, 'the strip holds the payment at the border');
  assert.equal(view(read('crypto exchange in Singapore, USDT to rupees').input).tone, 'enhanced', 'digital assets go to enhanced review');
});

test('the marks under the words are where the words are, in order, and say what they stand for', () => {
  for (const [words] of SAID) {
    const { marks, heard } = read(words);
    let at = 0;
    for (const { start, end, field } of marks) {
      assert.ok(start >= at && end > start && end <= words.length, `“${words}”`);
      assert.ok(FIELDS.includes(field), field);
      assert.equal(words.slice(start, end).trim(), words.slice(start, end), 'a mark starts and ends on a word');
      at = end;
    }
    assert.ok(heard.size > 0, words);
  }
  const quiet = read('hello');
  assert.equal(quiet.marks.length, 0);
  assert.equal(quiet.heard.size, 0, 'nothing heard, nothing claimed');
});

test('whatever is said, the brief it makes is one the intake accepts, sent in the person’s own words', () => {
  const noise = ['', 'hello', '?', '12345', 'We pay', 'in India', '<script>alert(1)</script> pay India', '€'.repeat(40), 'from the UK to India to the UK to India',
    'We’re in Atlantis paying mermaids 9 trillion zorkmids a fortnight', ...SAID.map(([words]) => words)];
  for (const words of noise) {
    const { input } = read(words), details = words.trim().length >= 10 ? words.trim() : sentence(input);
    const result = parseOpportunity(send(input, details));
    if (blockedUses.has(input.use)) assert.equal(result.error, 'unsupported_use', words);
    else assert.ok(result.data, `“${words}” → ${JSON.stringify(result)}`);
    if (result.data) assert.equal(result.data.details, details);
  }
  assert.ok(Object.hasOwn(entries, 'planner'), 'the intake knows a brief came from the planner');
  // A brief may come without a job title, and a title given is still checked.
  assert.ok(parseOpportunity(send(START)).data);
  assert.equal(parseOpportunity({ ...send(START), role: 'X' }).field, 'role');
  assert.equal(parseOpportunity({ ...send(START), role: 'Head of Treasury' }).data.role, 'Head of Treasury');
  assert.match(script, /role: '', company:/);
  assert.match(script, /const details = \(note \? `\$\{own\}\\n\\n\$\{note\}` : own\)\.slice\(0, 900\);/);
});

test('every value a fact can take is a choice the intake accepts, and every choice has its words', () => {
  for (const field of FIELDS.filter(field => SAY[field])) {
    assert.deepEqual(Object.keys(SAY[field]).sort(), Object.keys(LABELS[field]).sort(), field);
    for (const value of Object.keys(SAY[field])) {
      const input = choose(START, field, value), result = parseOpportunity(send(input));
      if (blockedUses.has(input.use)) assert.equal(result.error, 'unsupported_use', `${field}: ${value}`);
      else assert.ok(result.data, `${field}: ${value} → ${JSON.stringify(result)}`);
    }
  }
});

test('direction and currencies stay in step, so a correction never describes an impossible corridor', () => {
  const out = choose(START, 'direction', 'from-india');
  assert.equal(out.currency, 'INR');
  assert.notEqual(out.settlementCurrency, 'INR');
  const back = choose(out, 'direction', 'to-india');
  assert.equal(back.settlementCurrency, 'INR');
  assert.notEqual(back.currency, 'INR');
  assert.equal(choose(START, 'currency', 'INR').direction, 'from-india', 'rupees in means money leaving India');
  assert.equal(choose(out, 'settlementCurrency', 'INR').direction, 'to-india', 'rupees out means money arriving');
  for (const input of [START, out, back, choose(START, 'currency', 'USDT'), choose(out, 'settlementCurrency', 'AED')]) {
    if (input.direction === 'to-india') assert.equal(input.settlementCurrency, 'INR');
    if (input.direction === 'from-india') assert.equal(input.currency, 'INR');
  }
});

test('a link carries facts in, never words, and nothing it carries can break the brief', async () => {
  assert.deepEqual(linked({ direction: 'from-india', currency: 'INR', settlementCurrency: 'USD', use: 'supplier-payments', volume: '100k-1m', utm_source: 'x' }),
    { use: 'supplier-payments', direction: 'from-india', currency: 'INR', settlementCurrency: 'USD', volume: '100k-1m' });
  assert.deepEqual(linked({ industry: 'casino', currency: '<b>', jurisdiction: 'x', market: 'Kenya\u0007', volume: 'lots' }), {});
  assert.deepEqual(linked({ jurisdiction: 'united arab emirates' }), { jurisdiction: 'United Arab Emirates' });
  assert.equal(place('  Kenya  '), 'Kenya');
  assert.equal(place('K'), '');
  assert.equal(place('a'.repeat(101)), '');
  // The home page's corridor picker links in with the facts it picked.
  const picker = await file('market.js');
  for (const [, name] of picker.match(/new URLSearchParams\(\{([\s\S]*?)\}\)/)[1].matchAll(/(\w+): currentPlan/g)) assert.ok(FIELDS.includes(name), name);
  // The link the page copies holds only the facts the person said or chose.
  assert.match(script, /if \(made && said\[name\]\) params\.set\(name, input\[name\]\); else params\.delete\(name\);/);
  assert.doesNotMatch(script, /params\.set\([^)]*\btext\b/);
});

test('the planner is one field to say or type in, and a brief that writes itself beside it', () => {
  assert.match(main, /<textarea id="ask" name="ask" rows="3" maxlength="600"[^>]*aria-label="What your business needs to pay or receive, in your own words"/);
  assert.match(main, /<div class="ask-echo" aria-hidden="true" data-echo>/, 'the marks are drawn under the words, out of a screen reader’s way');
  assert.match(main, /<button class="ask-voice" type="button" data-voice hidden>/, 'the microphone shows only where the browser can listen');
  // The words about speaking are there from the first paint, and taken away where the browser cannot listen.
  assert.match(main, /Type it<span data-voice-note> or say it<\/span>, in your own words\. <span data-voice-note>Speech is turned into text by your browser’s own speech service/);
  assert.match(script, /for \(const words of document\.querySelectorAll\('\[data-voice-note\]'\)\) words\.hidden = true;/);
  assert.match(main, /Nothing reaches INRSettle until you send the brief\./);
  assert.equal([...main.matchAll(/class="ask-example" type="button" data-example="/g)].length, 3);
  assert.match(main, /<ul class="heard" data-clear data-heard aria-label="What the brief has understood\. Choose one to change it" hidden><\/ul>/);
  // Until there are words there is no brief to look at: the planet has the whole of the page.
  assert.match(main, /<section class="planner night is-waiting"/);
  assert.match(main, /<aside class="sheet planner-brief" id="brief" aria-labelledby="brief-name" data-tone="standard" data-empty/);
  assert.match(sheets, /^\.js \.planner-brief\[data-empty\] \{ display: none; \}/m);
  assert.match(main, /<canvas data-planet="planner" data-first data-city="[^"]+" data-code="[A-Z]{3,4}" aria-hidden="true">/);
  assert.deepEqual([...main.matchAll(/<p class="place" data-place="([a-z]+)">/g)].map(([, at]) => at), ['abroad', 'border', 'india']);
  assert.doesNotMatch(main, /<select\b/, 'no list to pick from before the brief exists');
  // Sending asks who is sending it, and nothing the words already say.
  const dialog = main.slice(main.indexOf('<dialog'), main.indexOf('</dialog>'));
  const asked = [...dialog.matchAll(/<(?:input|textarea)\b[^>]*\bname="([a-z]+)"/g)].map(([, name]) => name);
  assert.deepEqual(asked, ['name', 'company', 'email', 'note', 'website', 'consent', 'introduction']);
  assert.match(dialog, /name="website" tabindex="-1" autocomplete="off"/, 'the trap stays out of reach');
  assert.match(dialog, /<input name="introduction" type="checkbox" disabled>/, 'an introduction is offered only where it can be discussed');
  assert.match(dialog, /<input name="consent" type="checkbox" required>/);
  assert.match(dialog, /<textarea id="send-note" name="note" maxlength="280"/, 'the words and the note fit the intake together');
  // Without a script the page says how to write instead.
  assert.match(main, /<noscript><p class="ask-note">[^<]*<a href="mailto:info@inrsettle\.com">/);
  assert.match(page, /<script type="module" src="\/phrase\.js"><\/script>/);
  assert.doesNotMatch(page, /src="\/commercial\.js"/);
});

test('the strip on the first screen says what was said, and claims nothing that was not', () => {
  const told = words => { const one = legend(words); return one && [one.from, one.to, one.route, one.amount]; };
  assert.deepEqual(told('We’re a SaaS company in Germany paying developers in India, about €80k a month.'), ['EUR', 'INR', 'GERMANY → INDIA', '€80K A MONTH']);
  assert.deepEqual(told('Marketplace in Dubai paying out sellers in India from USDT'), ['USDT', 'INR', 'UAE → INDIA', '']);
  assert.deepEqual(told('We’re an Indian company and want to pay a supplier in Germany in euros'), ['INR', 'EUR', 'INDIA → GERMANY', '']);
  // A place that was not named is not made up, and neither is an amount.
  assert.deepEqual(told('We pay developers in India'), ['USD', 'INR', 'INTO INDIA', '']);
  assert.equal(told(''), null);
  assert.equal(told('hello'), null);
  assert.equal(told('online casino paying players in India'), null, 'nothing is told of an activity that is not accepted');
  // Every example the field suggests is a whole corridor, on a wide screen and on a phone.
  const examples = JSON.parse(home.match(/data-examples="([^"]+)"/)[1].replaceAll('&quot;', '"').replaceAll('&amp;', '&'));
  assert.deepEqual(Object.keys(examples), ['long', 'short']);
  for (const words of Object.values(examples).flat()) { const one = legend(words); assert.ok(one && one.from !== one.to && / → /.test(one.route), words); }
  assert.ok(Object.values(examples).every(([first]) => legend(first).amount), 'and the first has an amount to cut into the strip');
});

test('words said on the first screen reach the planner in the tab’s own storage, once, and never in an address', () => {
  assert.equal(CARRIED, 'inrsettle:words');
  assert.match(teller, /sessionStorage\.setItem\(CARRIED, field\.value\.trim\(\)\)/);
  assert.match(teller, /location\.assign\(form\.action\);/);
  assert.doesNotMatch(teller, /fetch\(|XMLHttpRequest|sendBeacon|localStorage|URLSearchParams|new URL\(/, 'the words leave the page for nowhere else');
  // The planner takes them up and forgets them, so a second visit starts clean.
  assert.match(script, /const carried = sessionStorage\.getItem\(CARRIED\);\n {2}sessionStorage\.removeItem\(CARRIED\);/);
  // Without a script the form opens the planner, and the field has no name, so its words stay out of the address.
  const form = home.slice(home.indexOf('<form class="tell"'), home.indexOf('</form>', home.indexOf('<form class="tell"')));
  assert.match(form, /^<form class="tell" action="\/plan" data-tell>/);
  assert.match(form, /<label for="tell">Tell us what you need to move<\/label>[\s\S]*<textarea id="tell" /);
  assert.doesNotMatch(form, /<(?:textarea|input|button)[^>]* name=/);
  assert.match(form, /<button class="tell-voice" type="button" data-tell-voice aria-label="Speak instead of typing" hidden>/);
});

test('the microphone writes what is heard after what was typed, and says plainly why it stopped', async () => {
  // A stand-in for the browser's own speech service.
  const services = [];
  globalThis.SpeechRecognition = class { constructor() { services.push(this); this.calls = []; } start() { this.calls.push('start'); } stop() { this.calls.push('stop'); this.onend(); } abort() { this.calls.push('abort'); this.onerror({ error: 'aborted' }); this.onend(); } };
  Object.defineProperty(globalThis, 'navigator', { value: { languages: ['ru-RU', 'en-IN'], language: 'ru-RU' }, configurable: true });
  const { UNHEARD, canListen, createVoice } = await import('../public/voice.js');
  assert.ok(canListen);
  let words = '', turns = [], ends = [];
  const voice = createVoice({ before: () => words, write: next => { words = next; }, turn: on => turns.push(on), end: how => ends.push(how) });
  const hear = (...parts) => services.at(-1).onresult({ results: parts.map(transcript => [{ transcript }]) });
  voice.start();
  assert.ok(voice.on && services.at(-1).continuous && services.at(-1).interimResults);
  assert.equal(services.at(-1).lang, 'en-IN', 'it listens for English as the person speaks it');
  hear('we pay developers'); hear('we pay developers', ' in India ');
  assert.equal(words, 'We pay developers in India');
  voice.stop();
  assert.deepEqual([voice.on, turns, ends.at(-1).any, ends.at(-1).failed], [false, [true, false], true, '']);
  // More is added to what is there.
  voice.start(); hear('about 80k a month');
  assert.equal(words, 'We pay developers in India about 80k a month');
  voice.abort();
  assert.equal(ends.at(-1).aborted, true);
  // A microphone that is off, a room that is silent, a language the service does not have.
  for (const [error, says] of [['not-allowed', /The microphone is off for this page\. Allow it in your browser, or type instead\./], ['no-speech', new RegExp(UNHEARD.replace(/[.?]/g, '\\$&'))], ['network', /type instead/i], ['anything', /type instead/i]]) {
    voice.start(); services.at(-1).onerror({ error }); services.at(-1).onend();
    assert.match(ends.at(-1).failed, says, error); assert.equal(voice.on, false);
  }
  const before = ends.length;
  voice.start(); services.at(-1).onerror({ error: 'language-not-supported' }); services.at(-1).onend();
  assert.deepEqual([services.at(-1).lang, voice.on, ends.length], ['en-US', true, before], 'it tries again in plain English without a word about it');
  voice.stop();
  assert.doesNotMatch(speech, /fetch\(|XMLHttpRequest|sendBeacon|MediaRecorder|getUserMedia/, 'the site itself never holds the sound');
});

test('the facts understood stand as chips, each saying whether it was said, assumed or is still open', () => {
  const { input, heard } = read('We pay developers in India');
  const said = Object.fromEntries(FIELDS.map(field => [field, heard.has(field)]));
  const row = chips(input, said);
  assert.match(row, /data-field="jurisdiction" data-state="open"[^>]*aria-label="Where are you based\?"/);
  assert.match(row, /data-field="use" data-state="said"/);
  assert.match(row, /data-field="currency" data-state="assumed"[^>]*aria-label="[^"]*, assumed"/);
  assert.doesNotMatch(row, /data-field="volume"/, 'a fact never mentioned is not offered as if it were');
  const held = read('online casino paying players in India');
  assert.match(chips(held.input, { use: true }), /data-field="use" data-state="said" data-held/);
});

test('the privacy notice says what happens to typed and spoken words', () => {
  assert.match(privacy, /Typing or speaking a brief/);
  assert.match(privacy, /what you type is read in your browser to write the brief, and nothing reaches INRSettle until you send it/);
  assert.match(privacy, /INRSettle receives the text you send, never the audio\./);
  assert.match(privacy, /the full intake form also asks for your role/);
});

test('the planner says nothing it cannot promise: no rate, fee or delivery time', async () => {
  const promise = /\b(rates?|fees?|instant(?:ly)?|guaranteed|minutes?|hours?|seconds?|cheapest|lowest)\b|\d\s?%/i;
  const shown = [main.replace(/<script[\s\S]*?<\/script>|<[^>]+>/g, ' ')];
  // Every brief a fact can make.
  for (const field of FIELDS.filter(field => SAY[field])) for (const value of Object.keys(SAY[field])) {
    const input = choose(START, field, value), brief = view(input);
    shown.push(sentence(input), brief.status, brief.route, brief.way, brief.summary, ...brief.items.flat());
  }
  // What the script writes on the page, less the intake's own advice on when to retry.
  const said = [...script.matchAll(/'([A-Z][^'\n]{12,})'|`([A-Z][^`\n]{12,})`/g)].map(([, quoted, template]) => quoted ?? template);
  assert.ok(said.length > 10);
  shown.push(...said.filter(text => !text.startsWith('Too many requests.')));
  const kept = await briefDocument({ input: choose(START, 'industry', 'regulated-trading'), link: 'https://www.inrsettle.com/plan', issued: new Date() });
  shown.push(kept.replace(/<style>[\s\S]*?<\/style>|<script>[\s\S]*?<\/script>|<[^>]+>/g, ' '));
  for (const text of shown) assert.doesNotMatch(text, promise, text.slice(0, 160));
});

test('the brief is kept as a whole document: the words, the requirement, what to prepare and what it is not', async () => {
  const words = 'We’re a crypto exchange in Singapore, paying out to users in India from USDT, about $2m a month.';
  const { input } = read(words);
  const issued = new Date('2026-12-13T09:30:00Z');
  const html = await briefDocument({ input, words, link: 'https://www.inrsettle.com/plan?industry=digital-assets', issued });
  assert.equal(BRIEF_FILE, 'INRSettle-corridor-brief.html');
  assert.match(html, /^<!doctype html><html lang="en">/);
  assert.ok(html.includes(`<p class="said">${words}</p>`), 'the words it was made from');
  for (const [label, value] of facts(input)) assert.ok(html.includes(`<dt>${label}</dt><dd>${value}</dd>`), label);
  assert.ok(html.includes(ends(input, issued).gap));
  for (const [title] of view(input).items) assert.ok(html.includes(`<strong>${title}</strong>`), title);
  assert.match(html, /Enhanced eligibility review/);
  assert.match(html, /not an offer, an approval or a confirmation of route coverage/);
  assert.match(html, /@page \{ size: A4;/);
  assert.match(html, /<time datetime="2026-12-13">13 December 2026<\/time>/);
  assert.doesNotMatch(html, /src="\/assets|url\("\/assets/, 'fonts and the wordmark travel inside the file');
  // Without words of its own, the brief is said in its sentence.
  assert.ok((await briefDocument({ input: START, link: '', issued })).includes(sentence(START).replace(/&/g, '&amp;')));
  // The same brief is the same reference; other words are another.
  const ref = html.match(/BRF-[0-9A-Z]{6}/)[0];
  assert.ok((await briefDocument({ input, words, link: '', issued })).includes(ref));
  assert.ok(!(await briefDocument({ input, words: `${words} Starting soon.`, link: '', issued })).includes(ref));
});
