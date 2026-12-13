import { engraving } from './ribbon/engrave.js';
import { FOLDS } from './ribbon/folds.js';
import { rupees } from './ribbon/words.js';

// The receipt of the sample settlement in "See a settlement": one HTML file that opens on its
// own and offline, with its type, wordmark and engraving inside it. It says what happened to
// the payment, the hold at preflight included, and that it is a simulation in which no funds
// moved. The workspace's own records are made elsewhere, behind its sign-in.

const esc = text => String(text).replace(/[&<>"]/g, letter => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[letter]);
const decimals = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
// The rupee sign lives in Instrument Sans' extended set, so both of its files travel along.
const FONTS = [
  ['Sora', '/assets/fonts/sora-latin-variable.woff2', '100 800', 'U+0000-02FF,U+2000-20A8,U+20AA-21FF'],
  ['Instrument Sans', '/assets/fonts/instrument-sans-latin-variable.woff2', '400 700', 'U+0000-00FF,U+2000-20A8,U+20AA-21FF'],
  ['Instrument Sans', '/assets/fonts/instrument-sans-latin-ext-variable.woff2', '400 700', 'U+0100-02FF,U+20A9-20B9'],
];
const inline = async path => {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`${path} is unavailable`);
  const blob = await response.blob();
  return new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(blob); });
};

const CSS = `
:root { --ink: #071a2f; --ink-2: #384c63; --ink-3: #54687e; --line: rgb(7 26 47 / .14); --teal: #00958a; --teal-ink: #07695a; --hold: #b3360f; color-scheme: light; }
* { box-sizing: border-box; margin: 0; padding: 0; }
body { min-height: 100vh; padding: 2.5rem 1rem; background: #e9eff4; color: var(--ink); font: 400 1rem/1.5 "Instrument Sans", Arial, sans-serif; }
h1, h2, strong, b { font-weight: 600; } h1, h2 { font-family: "Sora", "Instrument Sans", Arial, sans-serif; letter-spacing: -.03em; }
.tools { display: flex; align-items: center; justify-content: space-between; gap: 1rem; max-width: 48rem; margin: 0 auto 1rem; font-size: .875rem; color: var(--ink-3); }
.tools button { padding: .5rem .875rem; border: 1px solid var(--line); border-radius: 4px; background: #fff; color: var(--ink); font-family: inherit; font-size: .875rem; font-weight: 600; line-height: 1; cursor: pointer; }
.paper { position: relative; max-width: 48rem; margin: 0 auto; padding: clamp(1.5rem, 6vw, 3rem); border-radius: 3px; background: #fff; box-shadow: 0 1px 1px rgb(7 26 47 / .1), 0 1rem 3rem rgb(7 26 47 / .1); overflow: hidden; }
.head { display: flex; align-items: flex-start; justify-content: space-between; gap: 1.5rem; }
.head img { width: 10.5rem; height: auto; margin-top: .25rem; }
.head p { text-align: right; font-size: .8438rem; color: var(--ink-3); } .head p strong { display: block; font: 600 1rem/1.3 "Sora", sans-serif; color: var(--ink); }
.sum { position: relative; margin-top: 3.25rem; padding-bottom: 2.5rem; border-bottom: 1px solid var(--line); }
.mark { position: absolute; right: -1rem; top: -.25rem; width: 17.5rem; height: auto; opacity: .9; }
.sum > :not(.mark) { position: relative; }
.sum h1 { font-size: 1.75rem; line-height: 1.15; } .state { margin-top: .375rem; max-width: 22rem; color: var(--ink-2); }
.total { margin-top: 2.25rem; } .total span { display: block; font-size: .9375rem; color: var(--ink-2); }
.total strong { display: block; font: 600 clamp(2rem, 7vw, 3.25rem)/1.12 "Sora", sans-serif; letter-spacing: -.045em; font-variant-numeric: tabular-nums; overflow-wrap: anywhere; } .total small { font-size: .4em; letter-spacing: 0; color: var(--ink-2); }
.who { margin-top: .5rem; color: var(--ink-2); } .who strong { color: var(--ink); }
section h2 { margin-top: 2.25rem; font-size: 1.125rem; }
ol { margin-top: 1rem; list-style: none; }
li { position: relative; padding: 0 0 1.125rem 2rem; } li:last-child { padding-bottom: 0; }
li::before { content: ""; position: absolute; left: 0; top: .375rem; width: 1.125rem; height: .75rem; background: var(--teal); clip-path: polygon(32% 0, 100% 0, 68% 100%, 0 100%); }
li::after { content: ""; position: absolute; left: .5rem; top: 1.375rem; bottom: .125rem; width: 1px; background: var(--line); } li:last-child::after { content: none; }
li.held::before { background: var(--hold); } li.held strong { color: var(--hold); }
li strong { display: block; } li p { color: var(--ink-2); font-size: .9375rem; }
dl { margin-top: 1rem; border-top: 1px solid var(--line); } dl div { display: grid; grid-template-columns: minmax(8rem, 1fr) 2fr; gap: 1rem; padding: .625rem 0; border-bottom: 1px solid var(--line); }
dt { color: var(--ink-3); font-size: .9375rem; } dd { font-weight: 550; overflow-wrap: anywhere; }
footer { margin-top: 2.25rem; font-size: .8438rem; color: var(--ink-3); } footer p + p { margin-top: .25rem; }
@media print { body { padding: 0; background: #fff; } .tools { display: none; } .paper { box-shadow: none; max-width: none; } }
@media (max-width: 34rem) { .head { flex-direction: column; } .head p { text-align: left; } .mark { width: 14rem; opacity: .55; } dl div { grid-template-columns: 1fr; gap: .125rem; } }
`;

// The engraved strip of a settled record: the one the workspace cuts into its receipts.
function mark(id) {
  const seed = [...id].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) % 9973, 7), height = .18 + (seed % 11) / 100;
  const { viewBox, ratio, body } = engraving({
    profile: FOLDS.opening.profile, pose: { ...FOLDS.opening.at, x: 0, y: 0, scale: 1 }, front: 1.5,
    lines: 33, wave: [height, 3.6 + (seed % 37) / 10, .052 / height], id: `cut-${id.toLowerCase()}`,
  });
  return `<svg class="mark" viewBox="${viewBox}" width="${Math.round(340 * ratio / 1.4)}" height="${Math.round(340 / 1.4)}" aria-hidden="true" focusable="false">${body}</svg>`;
}

export async function sampleReceipt({ value, funding }) {
  const sum = rupees(value), total = decimals.format(value), id = 'DEMO-10482', number = 'RCP-DEMO-10482';
  const events = [
    ['', 'Instruction recorded', `${sum} to Meridian Commerce, a supplier payment.`],
    ['held', 'Held at preflight', 'The supplier invoice was missing, so nothing was funded and no funds moved.'],
    ['', 'Invoice attached', 'Supplier invoice INV-10482, for the same beneficiary. Every check met.'],
    ['', `Funded in ${funding}`, 'Funding observed in simulation.'],
    ['', 'Delivered in INR', `${sum} to an Indian bank account, reference SIM-INR-10482.`],
    ['', 'Matched', 'The delivery matches supplier invoice INV-10482.'],
  ];
  const details = [
    ['Settlement ID', id], ['Beneficiary', 'Meridian Commerce'], ['Bank account', 'Indian bank account, IFSC DEMO0000482'],
    ['Purpose', 'Supplier payment'], ['Evidence', 'Supplier invoice INV-10482'], ['Funding currency', funding], ['Delivery currency', 'INR'],
  ];
  const [wordmark, ...fonts] = await Promise.all(['/assets/inrsettle-wordmark.svg', ...FONTS.map(([, path]) => path)].map(inline));
  const faces = FONTS.map(([family, , weight, range], i) => `@font-face{font-family:"${family}";src:url("${fonts[i]}") format("woff2");font-weight:${weight};unicode-range:${range}}`).join('');
  return `<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${number}, INRSettle sample</title><style>${faces}${CSS}</style></head><body>
<div class="tools"><span>Sample settlement receipt, ${id}</span><button type="button" onclick="window.print()">Print or save as PDF</button></div>
<article class="paper" aria-label="Sample settlement receipt for ${id}">
  <header class="head"><img src="${wordmark}" width="923" height="84" alt="INRSettle"><p><strong>${number}</strong>Sample document</p></header>
  <div class="sum">${mark(id)}<h1>Sample settlement receipt</h1><p class="state">Reconciled in simulation. No funds moved.</p>
    <p class="total"><span>Amount delivered</span><strong>${esc(total)} <small>INR</small></strong></p>
    <p class="who">Delivered to <strong>Meridian Commerce</strong>, India</p></div>
  <section><h2>What happened</h2><ol>${events.map(([kind, title, note]) => `<li${kind ? ` class="${kind}"` : ''}><strong>${esc(title)}</strong><p>${esc(note)}</p></li>`).join('')}</ol></section>
  <section><h2>Settlement details</h2><dl>${details.map(([label, text]) => `<div><dt>${esc(label)}</dt><dd>${esc(text)}</dd></div>`).join('')}</dl></section>
  <footer><p>Simulation only. No funds moved. This sample document is not proof of payment.</p><p>People. Payments. Progress.</p></footer>
</article></body></html>`;
}
