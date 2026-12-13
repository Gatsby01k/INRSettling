import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { entries, parseOpportunity } from '../server/commercial/input.mjs';
import { blockedUses } from '../public/commercial-model.js';
import { FIELDS, LABELS, PLACES, SAY, START, blocked, choose, ends, facts, place, sentence, settle, view } from '../public/phrase-model.js';
import { BRIEF_FILE, briefDocument } from '../public/brief-document.js';

const site = new URL('../public/', import.meta.url);
const read = name => readFile(new URL(name, site), 'utf8');
const [page, script] = await Promise.all(['plan/index.html', 'phrase.js'].map(read));
const main = page.slice(page.indexOf('<main'), page.indexOf('</main>'));
const contacts = { name: 'Asha Rao', role: 'Head of Treasury', company: 'Calder Trading LLC', email: 'asha@example.com' };
// The document inlines its fonts and wordmark; here they are read from the site's files.
const files = new Map();
globalThis.fetch = async path => new Response(files.get(path) ?? (files.set(path, await readFile(new URL('.' + path, site))), files.get(path)));
globalThis.FileReader ??= class { readAsDataURL(blob) { blob.arrayBuffer().then(bytes => { this.result = `data:${blob.type};base64,${Buffer.from(bytes).toString('base64')}`; this.onload(); }); } };
const send = input => ({ ...Object.fromEntries(FIELDS.map(field => [field, input[field]])), ...contacts, stack: '', details: sentence(input), website: '', consent: true, introduction: false, source: 'direct', entry: 'planner', campaign: '' });

test('every word the sentence can say is a choice the intake accepts, and every choice has its word', () => {
  for (const field of FIELDS.filter(field => SAY[field])) {
    assert.deepEqual(Object.keys(SAY[field]).sort(), Object.keys(LABELS[field]).sort(), field);
    for (const value of Object.keys(SAY[field])) {
      const input = choose(START, field, value), result = parseOpportunity(send(input));
      if (blockedUses.has(input.use)) assert.equal(result.error, 'unsupported_use', `${field}: ${value}`);
      else assert.ok(result.data, `${field}: ${value} → ${JSON.stringify(result)}`);
    }
  }
  assert.ok(Object.hasOwn(entries, 'planner'), 'the intake knows a brief came from the planner');
});

test('the sentence a visitor starts from is a whole brief, and is sent as it is read', () => {
  const result = parseOpportunity(send(START));
  assert.ok(result.data);
  assert.equal(result.data.details, sentence(START));
  assert.equal(result.data.entry, 'planner');
  assert.match(sentence(START), /^We’re a software or services company in the United States, working with India\. As a merchant or platform, we pay suppliers and invoices into India, from US dollars to rupees, /);
  // An article agrees with the word after it.
  assert.match(sentence(choose(START, 'audience', 'otc')), /As an OTC desk,/);
  assert.match(sentence(choose(START, 'industry', 'logistics')), /We’re a logistics or trade business/);
});

test('direction and currencies stay in step, so the sentence never describes an impossible corridor', () => {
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

test('a link carries a sentence in, and nothing it carries can break the brief', () => {
  const linked = settle({ direction: 'from-india', currency: 'INR', settlementCurrency: 'USD', use: 'supplier-payments', volume: '100k-1m' });
  assert.equal(linked.direction, 'from-india');
  assert.equal(linked.settlementCurrency, 'USD');
  assert.equal(linked.volume, '100k-1m');
  const odd = settle({ industry: 'casino', currency: '<b>', jurisdiction: 'x', market: 'Kenya\u0007', volume: 'lots' });
  for (const field of ['industry', 'currency', 'jurisdiction', 'market', 'volume']) assert.equal(odd[field], START[field], field);
  assert.equal(settle({ jurisdiction: 'united arab emirates' }).jurisdiction, 'United Arab Emirates');
  assert.equal(place('  Kenya  '), 'Kenya');
  assert.equal(place('K'), '');
  assert.equal(place('a'.repeat(101)), '');
  assert.ok(parseOpportunity(send(settle({ market: 'Kenya', jurisdiction: 'Mauritius' }))).data, 'a place typed in is still a valid brief');
});

test('an activity INRSettle does not accept holds the payment at the border and leaves nothing to send', () => {
  const held = choose(START, 'use', 'money-gaming');
  assert.ok(blocked(held));
  const brief = view(held);
  assert.equal(brief.tone, 'blocked');
  assert.equal(brief.status, 'Not accepted');
  assert.match(script, /part\('actions'\)\.hidden = next\.blocked;/);
  assert.match(script, /\$\('\[data-send\]', sheet\)\.addEventListener\('click', \(\) => \{\n {2}if \(blocked\(input\)\) return;/);
  assert.match(script, /detail: \{ funding: code\(input\.currency\), delivery: code\(input\.settlementCurrency\), held: blocked\(input\) \}/);
  assert.equal(view(choose(START, 'industry', 'digital-assets')).tone, 'enhanced', 'digital assets go to enhanced review');
});

test('the planner is one sentence and a brief beside it: no form to fill before anything happens', () => {
  const picks = [...main.matchAll(/<span class="pick" data-field="([a-zA-Z]+)" style="--n: (\d+)">/g)];
  assert.deepEqual(picks.map(([, field]) => field).sort(), [...FIELDS].sort(), 'one word for every field');
  assert.deepEqual(picks.map(([, , n]) => Number(n)), picks.map((_, i) => i));
  assert.equal(main.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').includes(sentence(START)), true, 'the page opens on the whole sentence');
  assert.doesNotMatch(main, /<select\b/, 'no list to pick from before the brief exists');
  // Sending asks who is sending it, and nothing the sentence already says.
  const dialog = main.slice(main.indexOf('<dialog'), main.indexOf('</dialog>'));
  const asked = [...dialog.matchAll(/<(?:input|textarea)\b[^>]*\bname="([a-z]+)"/g)].map(([, name]) => name);
  assert.deepEqual(asked, ['name', 'role', 'company', 'email', 'note', 'website', 'consent', 'introduction']);
  assert.match(dialog, /name="website" tabindex="-1" autocomplete="off"/, 'the trap stays out of reach');
  assert.match(dialog, /<input name="introduction" type="checkbox" disabled>/, 'an introduction is offered only where it can be discussed');
  assert.match(dialog, /<input name="consent" type="checkbox" required>/);
  // The words are made buttons by the script; without it they are words and the page says how to write instead.
  assert.match(script, /role: 'button', tabindex: '0', 'aria-haspopup': 'dialog', 'aria-expanded': 'false'/);
  assert.match(script, /button\.setAttribute\('aria-label', named\(/);
  assert.match(main, /<noscript><p class="brief-note">[^<]*<a href="mailto:info@inrsettle\.com">/);
  assert.match(page, /<script type="module" src="\/phrase\.js"><\/script>/);
  assert.doesNotMatch(page, /src="\/commercial\.js"/);
});

test('the planner says nothing it cannot promise: no rate, fee or delivery time', async () => {
  const promise = /\b(rates?|fees?|instant(?:ly)?|guaranteed|minutes?|hours?|seconds?|cheapest|lowest)\b|\d\s?%/i;
  const shown = [main.replace(/<script[\s\S]*?<\/script>|<[^>]+>/g, ' ')];
  // Every sentence and brief the words can make.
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

test('the brief is kept as a whole document: the sentence, the requirement, what to prepare and what it is not', async () => {
  const input = choose(choose(START, 'industry', 'digital-assets'), 'jurisdiction', 'Singapore');
  const issued = new Date('2026-12-13T09:30:00Z');
  const html = await briefDocument({ input, link: 'https://www.inrsettle.com/plan?industry=digital-assets', issued });
  assert.equal(BRIEF_FILE, 'INRSettle-corridor-brief.html');
  assert.match(html, /^<!doctype html><html lang="en">/);
  assert.ok(html.includes(sentence(input).replace(/&/g, '&amp;')), 'the sentence it was made from');
  for (const [label, value] of facts(input)) assert.ok(html.includes(`<dt>${label}</dt><dd>${value}</dd>`), label);
  assert.ok(html.includes(ends(input, issued).gap));
  for (const [title] of view(input).items) assert.ok(html.includes(`<strong>${title}</strong>`), title);
  assert.match(html, /Enhanced eligibility review/);
  assert.match(html, /not an offer, an approval or a confirmation of route coverage/);
  assert.match(html, /@page \{ size: A4;/);
  assert.match(html, /<time datetime="2026-12-13">13 December 2026<\/time>/);
  assert.doesNotMatch(html, /src="\/assets|url\("\/assets/, 'fonts and the wordmark travel inside the file');
  // The same sentence is the same brief; another sentence is another.
  const ref = html.match(/BRF-[0-9A-Z]{6}/)[0];
  assert.ok((await briefDocument({ input, link: '', issued })).includes(ref));
  assert.ok(!(await briefDocument({ input: START, link: '', issued })).includes(ref));
  assert.ok(Object.keys(PLACES).includes('India'));
});
