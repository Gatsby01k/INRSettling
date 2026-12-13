import { engraving } from './ribbon/engrave.js';
import { FOLDS } from './ribbon/folds.js';
import { rupees, rupeesInWords } from './ribbon/words.js';

// The receipt of the settlement "See a settlement" plays: one HTML file that opens on its own
// and offline, with its type, wordmark and engraving inside it. It reads as a receipt from the
// workspace reads: the amount delivered, in figures and in words, the payer and the
// beneficiary, the settlement's references, the four preflight checks with the hold, the match
// to the invoice, what happened in order, and a fingerprint of the record. It is a specimen,
// overprinted as one and saying that it is not proof of payment, because anyone can make one
// for any amount. Like the rest of the site it names no rate, fee or time.

export const RECEIPT_FILE = 'INRSettle-receipt-RCP-10482.html';
const REF = { settlement: 'STL-10482', receipt: 'RCP-10482', invoice: 'INV-10482', client: 'PO-77310', payout: 'PAY-10482', account: '4821' };
const PAYER = 'Calder Trading LLC', BENEFICIARY = 'Meridian Commerce';

const esc = text => String(text).replace(/[&<>"]/g, letter => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[letter]);
const decimals = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const longDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
// The rupee sign lives in Instrument Sans' extended set, so both of its files travel along.
export const FONTS = [
  ['Sora', '/assets/fonts/sora-latin-variable.woff2', '100 800', 'U+0000-02FF,U+2000-20A8,U+20AA-21FF'],
  ['Instrument Sans', '/assets/fonts/instrument-sans-latin-variable.woff2', '400 700', 'U+0000-00FF,U+2000-20A8,U+20AA-21FF'],
  ['Instrument Sans', '/assets/fonts/instrument-sans-latin-ext-variable.woff2', '400 700', 'U+0100-02FF,U+20A9-20B9'],
];
export const inline = async path => {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`${path} is unavailable`);
  const blob = await response.blob();
  return new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(blob); });
};

const CSS = `
:root { --ink: #071a2f; --ink-2: #384c63; --ink-3: #54687e; --line: rgb(7 26 47 / .14); --soft: rgb(7 26 47 / .07); --teal: #00958a; --teal-ink: #07695a; --saffron: #f28a00; --hold: #b3360f; color-scheme: light; }
* { box-sizing: border-box; margin: 0; padding: 0; }
html { -webkit-text-size-adjust: 100%; }
body { min-height: 100vh; padding: 1.5rem .75rem 3rem; background: #e6edf3; color: var(--ink); font: 400 .9375rem/1.5 "Instrument Sans", Arial, sans-serif; -webkit-font-smoothing: antialiased; }
h1, h2, .num, .total strong { font-family: "Sora", "Instrument Sans", Arial, sans-serif; }
.tools { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .75rem 1rem; max-width: 50rem; margin: 0 auto .875rem; font-size: .875rem; color: var(--ink-3); }
.tools div { display: flex; gap: .5rem; }
.tools button { min-height: 2.5rem; padding: 0 1rem; border: 1px solid var(--line); border-radius: 4px; background: #fff; color: var(--ink); font-family: inherit; font-size: .875rem; font-weight: 600; line-height: 1; cursor: pointer; }
.tools button.primary { border-color: var(--ink); background: var(--ink); color: #fff; }
.tools button:focus-visible { outline: 2px solid var(--saffron); outline-offset: 2px; }
.paper { position: relative; max-width: 50rem; margin: 0 auto; padding: clamp(1.75rem, 5.5vw, 3.25rem) clamp(1.25rem, 5.5vw, 3.25rem); border-radius: 3px; background: #fff; box-shadow: 0 1px 1px rgb(7 26 47 / .08), 0 1.25rem 3rem rgb(7 26 47 / .12); overflow: hidden; isolation: isolate; }
.band { position: absolute; left: 0; width: 100%; height: .75rem; color: var(--teal); opacity: .5; } .band.top { top: .375rem; } .band.bottom { bottom: .375rem; rotate: 180deg; }
.head { display: flex; align-items: flex-start; justify-content: space-between; gap: 1.5rem; padding-bottom: 1.375rem; border-bottom: 1px solid var(--line); }
.head img { width: 9.75rem; height: auto; margin-top: .375rem; }
.doc { text-align: right; }
.doc h1 { font-size: .75rem; font-weight: 600; letter-spacing: .16em; text-transform: uppercase; color: var(--ink-2); }
.doc .num { margin-top: .125rem; font-size: 1.3125rem; font-weight: 600; letter-spacing: -.02em; }
.doc p:last-child { font-size: .8125rem; color: var(--ink-3); }
.sum { position: relative; padding: 1.875rem 0 1.75rem; border-bottom: 1px solid var(--line); }
.mark { position: absolute; z-index: -1; right: -1.75rem; top: .25rem; width: 17rem; height: auto; }
.status { display: inline-flex; align-items: center; gap: .5rem; padding: .3125rem .75rem .3125rem .625rem; border-radius: 999px; background: rgb(0 149 138 / .1); color: var(--teal-ink); font-size: .8125rem; font-weight: 600; }
.status::before { content: ""; width: .5rem; height: .5rem; border-radius: 50%; background: var(--teal); }
.total { margin-top: 1.125rem; } .total span { display: block; font-size: .875rem; color: var(--ink-2); }
.total strong { display: block; margin-top: .125rem; font-size: clamp(2.25rem, 8vw, 3.5rem); font-weight: 600; line-height: 1.05; letter-spacing: -.045em; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
.total small { margin-left: .25rem; font-size: .36em; letter-spacing: 0; color: var(--ink-2); }
.words { margin-top: .5rem; font-style: italic; color: var(--ink-2); }
.parties { display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem 2rem; padding: 1.5rem 0; border-bottom: 1px solid var(--line); }
h2 { display: flex; align-items: baseline; justify-content: space-between; gap: 1rem; font-size: .75rem; font-weight: 600; letter-spacing: .16em; text-transform: uppercase; color: var(--ink-3); }
h2 span { font-family: "Instrument Sans", Arial, sans-serif; font-size: .8125rem; font-weight: 500; letter-spacing: 0; text-transform: none; }
h2 .ok { color: var(--teal-ink); font-weight: 600; }
.parties p { margin-top: .5rem; color: var(--ink-2); font-size: .875rem; } .parties strong { display: block; margin-bottom: .125rem; font-size: 1.0625rem; font-weight: 600; color: var(--ink); }
.block { padding: 1.5rem 0; border-bottom: 1px solid var(--line); } .block.last { border-bottom: 0; padding-bottom: .5rem; }
.grid { display: grid; grid-template-columns: 1fr 1fr; column-gap: 2rem; margin-top: .625rem; }
.grid div { display: flex; justify-content: space-between; gap: 1rem; padding: .5rem 0; border-bottom: 1px solid var(--soft); }
dt { color: var(--ink-3); } dd { font-weight: 550; text-align: right; overflow-wrap: anywhere; }
table { width: 100%; margin-top: .625rem; border-collapse: collapse; font-variant-numeric: tabular-nums; }
th, td { padding: .5625rem 0; border-bottom: 1px solid var(--soft); text-align: left; vertical-align: top; font-weight: 400; }
td + td, th + td, thead th + th { padding-left: 1rem; }
thead th { padding-top: 0; font-size: .75rem; font-weight: 600; color: var(--ink-3); }
tr > :last-child { text-align: right; white-space: nowrap; }
.checks tbody th { font-weight: 600; } .checks tbody th::before { content: ""; display: inline-block; width: .875rem; height: .5625rem; margin-right: .5rem; background: var(--teal); clip-path: polygon(32% 0, 100% 0, 68% 100%, 0 100%); }
.checks td:nth-child(2) { color: var(--ink-2); }
.checks .met { color: var(--teal-ink); font-weight: 600; }
.checks .held th::before { background: linear-gradient(90deg, var(--hold) 50%, var(--teal) 50%); } .checks .held .met { color: var(--hold); }
.match th { color: var(--ink-2); } .match td { font-weight: 600; } .match .diff > * { border-bottom: 0; color: var(--ink); font-weight: 600; }
.events { display: grid; grid-template-columns: 1fr 1fr; column-gap: 2rem; margin-top: .875rem; list-style: none; counter-reset: event; }
.events li { position: relative; padding: 0 0 1rem 2rem; counter-increment: event; }
.events li::before { content: counter(event); position: absolute; left: 0; top: .0625rem; display: grid; place-items: center; width: 1.375rem; height: 1.375rem; border: 1px solid var(--teal); border-radius: 50%; color: var(--teal-ink); font-size: .6875rem; font-weight: 600; }
.events li.held::before { border-color: var(--hold); color: var(--hold); }
.events strong { display: block; font-weight: 600; } .events li.held strong { color: var(--hold); }
.events p { font-size: .875rem; color: var(--ink-2); }
.foot { padding-top: 1.25rem; border-top: 1px solid var(--line); font-size: .8125rem; color: var(--ink-3); }
.print { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: .25rem 1rem; }
.print code { font: 500 .75rem/1.6 ui-monospace, "SF Mono", Menlo, Consolas, monospace; letter-spacing: .02em; color: var(--ink-2); }
.micro { display: block; width: 100%; height: 6px; margin: 1rem 0 .875rem; fill: var(--ink-3); opacity: .75; }
.foot p + p { margin-top: .25rem; } .motto { color: var(--ink-2); font-weight: 600; }
.specimen { position: absolute; inset: 0; z-index: 2; display: grid; place-items: center; overflow: hidden; pointer-events: none; }
.specimen span { font: 700 clamp(4rem, 15vw, 8.5rem)/1 "Sora", Arial, sans-serif; letter-spacing: .16em; text-transform: uppercase; white-space: nowrap; color: transparent; -webkit-text-stroke: 1.25px rgb(179 54 15 / .22); rotate: -26deg; }
@page { size: A4; margin: 10mm 12mm; }
@media print {
  * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { min-height: 0; padding: 0; background: #fff; font-size: 8.5pt; line-height: 1.35; }
  .tools { display: none; }
  .paper { max-width: none; padding: 5.5mm 0 5mm; border-radius: 0; box-shadow: none; }
  .band { height: 2.4mm; } .band.top { top: 0; } .band.bottom { bottom: 0; }
  .head { padding-bottom: 3mm; } .head img { width: 30mm; } .doc .num { font-size: 13pt; }
  .sum { padding: 3mm 0; } .mark { top: -1mm; right: -2mm; width: 50mm; } .status { padding: .2rem .55rem .2rem .45rem; }
  .total { margin-top: 2.5mm; } .total strong { font-size: 22pt; } .words { margin-top: 1mm; }
  .parties { padding: 3.5mm 0; } .parties p { margin-top: 1mm; font-size: 8.5pt; } .parties strong { font-size: 10pt; }
  .block { padding: 3mm 0; } .block.last { padding-bottom: 0; } .grid, table { margin-top: 1.2mm; }
  th, td, .grid div { padding: .85mm 0; } thead th { padding-top: 0; }
  .events { grid-template-columns: repeat(3, 1fr); column-gap: 5mm; margin-top: 2mm; } .events li { padding: 0 0 2mm 6.5mm; }
  .events li::before { width: 4.4mm; height: 4.4mm; font-size: 6.5pt; } .events p { font-size: 8pt; }
  .foot { padding-top: 3mm; font-size: 7.5pt; } .micro { margin: 2mm 0 1.5mm; } .print code { font-size: 7.5pt; }
  .specimen span { font-size: 80pt; }
}
@media (max-width: 36rem) {
  .head { flex-direction: column; gap: 1rem; } .doc { text-align: left; }
  .parties, .grid, .events { grid-template-columns: 1fr; }
  .mark { top: 3.5rem; right: -3.5rem; width: 12rem; opacity: .35; }
  .checks thead { display: none; } .checks tr { display: grid; grid-template-columns: 1fr auto; padding: .5rem 0; border-bottom: 1px solid var(--soft); }
  .checks th, .checks td { padding: 0; border: 0; } .checks td:nth-child(2) { grid-row: 2; padding-left: 1.375rem; font-size: .875rem; }
}
`;

// A band of interlaced waves, as engraved along the edge of a cheque or a banknote.
export function band() {
  const lines = [];
  for (let i = 0; i < 8; i++) {
    const phase = i * Math.PI / 4;
    let d = '';
    for (let x = 0; x <= 960; x += 4) {
      const y = 10 + 7.5 * Math.sin(x / 960 * Math.PI * 28 + phase) * Math.cos(x / 960 * Math.PI * 6 + phase / 2);
      d += `${x ? 'L' : 'M'}${x} ${y.toFixed(1)}`;
    }
    lines.push(`<path d="${d}" vector-effect="non-scaling-stroke"/>`);
  }
  // A symbol is drawn where it is used, out of reach of the page's selectors, so its strokes
  // are set on it.
  return `<symbol id="band" viewBox="0 0 960 20" preserveAspectRatio="none"><g fill="none" stroke="currentColor" stroke-width=".55">${lines.join('')}</g></symbol>`;
}

// The engraved strip of a settled record: the one the workspace cuts into its receipts.
export function mark(id) {
  const seed = [...id].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 9973, 7), height = .18 + (seed % 11) / 100;
  const { viewBox, ratio, body } = engraving({
    profile: FOLDS.opening.profile, pose: { ...FOLDS.opening.at, x: 0, y: 0, scale: 1 }, front: 1.5,
    lines: 33, wave: [height, 3.6 + (seed % 37) / 10, .052 / height], id: `cut-${id.toLowerCase()}`,
  });
  return `<svg class="mark" viewBox="${viewBox}" width="${Math.round(340 * ratio / 1.4)}" height="${Math.round(340 / 1.4)}" aria-hidden="true" focusable="false">${body}</svg>`;
}

// A fingerprint of the record's fields: change any of them and it changes.
async function fingerprint(record) {
  try {
    const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(record))));
    return [...bytes].map(byte => byte.toString(16).padStart(2, '0')).join('').toUpperCase().match(/.{4}/g).join(' ');
  } catch { return ''; }
}

// The receipt's own buttons: printing it, and keeping it as the file it is.
const TOOLS = `document.querySelector('[data-print]').addEventListener('click', () => print());
document.querySelector('[data-save]').addEventListener('click', () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob(['<!doctype html>' + document.documentElement.outerHTML], { type: 'text/html;charset=utf-8' }));
  link.download = '${RECEIPT_FILE}';
  document.body.append(link); link.click(); link.remove();
});`;

export async function settlementReceipt({ value, funding, issued = new Date() }) {
  const sum = rupees(value), amount = decimals.format(value), date = longDate.format(issued), iso = issued.toISOString().slice(0, 10);
  const record = { receipt: REF.receipt, settlement: REF.settlement, issued: iso, delivered: { amount, currency: 'INR' }, funding, payer: PAYER, beneficiary: { name: BENEFICIARY, account: REF.account }, invoice: REF.invoice, client: REF.client, payout: REF.payout };
  const [[wordmark, ...fonts], print] = await Promise.all([
    Promise.all(['/assets/inrsettle-wordmark.svg', ...FONTS.map(([, path]) => path)].map(inline)),
    fingerprint(record),
  ]);
  const faces = FONTS.map(([family, , weight, range], i) => `@font-face{font-family:"${family}";src:url("${fonts[i]}") format("woff2");font-weight:${weight};unicode-range:${range}}`).join('');
  const settlement = [
    ['Settlement ID', REF.settlement], ['Client reference', REF.client],
    ['Purpose', 'Supplier payment'], ['Supplier invoice', REF.invoice],
    ['Funding currency', funding], ['Delivery currency', 'INR'],
    ['Payout reference', REF.payout], ['Settled on', date],
  ];
  const checks = [
    ['', 'Beneficiary', 'Name and account agree', 'Met'],
    ['', 'Purpose', 'Supplier payment', 'Met'],
    ['', 'Route', `${funding} in, INR out`, 'Met'],
    ['held', 'Supplier invoice', `Missing at the first check, then ${REF.invoice} attached`, 'Met after hold'],
  ];
  const events = [
    ['', 'Instruction recorded', `${sum} to ${BENEFICIARY}, a supplier payment against invoice ${REF.invoice}.`],
    ['held', 'Held at preflight', 'The supplier invoice was missing, so nothing was funded and no funds moved.'],
    ['', 'Invoice attached', `${REF.invoice}, issued by the beneficiary for the same amount. Every check met.`],
    ['', `Funded in ${funding}`, `${funding} received in full.`],
    ['', 'Delivered in INR', `${sum} credited to the account ending ${REF.account}, payout reference ${REF.payout}.`],
    ['', 'Matched', `The delivery matches invoice ${REF.invoice}, with no difference.`],
  ];
  const micro = `INRSETTLE · CROSS-BORDER SETTLEMENT INFRASTRUCTURE FOR INDIA · SPECIMEN · ${REF.receipt} · `.repeat(6);
  return `<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta name="color-scheme" content="light"><title>Settlement receipt ${REF.receipt} · INRSettle (specimen)</title><style>${faces}${CSS}</style></head><body>
<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">${band()}</svg>
<header class="tools"><span>Settlement receipt · ${REF.receipt}</span><div><button type="button" data-save>Download</button><button type="button" class="primary" data-print>Print or save as PDF</button></div></header>
<main><article class="paper" aria-label="Settlement receipt ${REF.receipt}">
  <svg class="band top" aria-hidden="true" focusable="false"><use href="#band"/></svg>
  <header class="head"><img src="${wordmark}" width="923" height="84" alt="INRSettle"><div class="doc"><h1>Settlement receipt</h1><p class="num">${REF.receipt}</p><p>Issued <time datetime="${iso}">${date}</time></p></div></header>
  <section class="sum" aria-label="Amount">${mark(REF.settlement)}<p class="status">Settled · Matched to invoice</p>
    <p class="total"><span>Amount delivered</span><strong>${esc(amount)} <small>INR</small></strong></p>
    <p class="words">${esc(rupeesInWords(value))}</p></section>
  <section class="parties" aria-label="Parties">
    <div><h2>Payer</h2><p><strong>${PAYER}</strong>Funded in ${esc(funding)}</p></div>
    <div><h2>Beneficiary</h2><p><strong>${BENEFICIARY}</strong>Bank account ending ${REF.account}, India<br>Name and account verified</p></div>
  </section>
  <section class="block"><h2>Settlement</h2><dl class="grid">${settlement.map(([label, text]) => `<div><dt>${esc(label)}</dt><dd>${esc(text)}</dd></div>`).join('')}</dl></section>
  <section class="block"><h2>Preflight <span>4 of 4 checks met</span></h2><table class="checks"><thead><tr><th scope="col">Check</th><th scope="col">Checked against</th><th scope="col">Result</th></tr></thead><tbody>${checks.map(([kind, name, against, result]) => `<tr${kind ? ` class="${kind}"` : ''}><th scope="row">${esc(name)}</th><td>${esc(against)}</td><td class="met">${esc(result)}</td></tr>`).join('')}</tbody></table></section>
  <section class="block"><h2>Reconciliation <span class="ok">Matched</span></h2><table class="match"><tbody>
    <tr><th scope="row">Supplier invoice ${REF.invoice}</th><td>₹${esc(amount)}</td></tr>
    <tr><th scope="row">Delivered, payout reference ${REF.payout}</th><td>₹${esc(amount)}</td></tr>
    <tr class="diff"><th scope="row">Difference</th><td>₹0.00</td></tr></tbody></table></section>
  <section class="block last"><h2>What happened <span><time datetime="${iso}">${date}</time></span></h2><ol class="events">${events.map(([kind, title, note]) => `<li${kind ? ` class="${kind}"` : ''}><strong>${esc(title)}</strong><p>${esc(note)}</p></li>`).join('')}</ol></section>
  <footer class="foot">
    ${print ? `<p class="print"><span>Record fingerprint · SHA-256</span><code>${print}</code></p>` : ''}
    <svg class="micro" viewBox="0 0 960 6" aria-hidden="true" focusable="false"><text y="5" font-size="4.8" letter-spacing=".6">${micro}</text></svg>
    <p>Specimen. It shows how an INRSettle settlement receipt reads, and it is not proof of payment.</p>
    <p class="motto">People. Payments. Progress.</p>
  </footer>
  <div class="specimen" aria-hidden="true"><span>Specimen</span></div>
  <svg class="band bottom" aria-hidden="true" focusable="false"><use href="#band"/></svg>
</article></main>
<script>${TOOLS}</script>
</body></html>`;
}
