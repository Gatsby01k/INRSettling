import { FONTS, band, inline, mark as engraved } from './sample-receipt.js';
import { ends, facts, sentence, view } from './phrase-model.js';
import { esc } from './phrase-view.js';

// The corridor brief as a document of its own: one HTML file that opens offline and prints on
// one page, in the paper of the settlement receipt. It holds the words the brief was made
// from, the requirement in the intake's own words, what to prepare, and how to send it. It is
// a planning document, and says so: not an offer, an approval or a confirmation of coverage.
// Like the rest of the site it names no rate, fee or delivery time.

export const BRIEF_FILE = 'INRSettle-corridor-brief.html';
const longDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

const CSS = `
:root { --ink: #071a2f; --ink-2: #384c63; --ink-3: #54687e; --line: rgb(7 26 47 / .14); --soft: rgb(7 26 47 / .07); --teal: #00958a; --teal-ink: #07695a; --saffron: #f28a00; --saffron-ink: #935000; color-scheme: light; }
* { box-sizing: border-box; margin: 0; padding: 0; }
html { -webkit-text-size-adjust: 100%; }
body { min-height: 100vh; padding: 1.5rem .75rem 3rem; background: #e6edf3; color: var(--ink); font: 400 .9375rem/1.5 "Instrument Sans", Arial, sans-serif; -webkit-font-smoothing: antialiased; }
h1, h2, .num, .said, .route { font-family: "Sora", "Instrument Sans", Arial, sans-serif; }
.tools { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .75rem 1rem; max-width: 50rem; margin: 0 auto .875rem; font-size: .875rem; color: var(--ink-3); }
.tools div { display: flex; gap: .5rem; }
.tools button { min-height: 2.5rem; padding: 0 1rem; border: 1px solid var(--line); border-radius: 4px; background: #fff; color: var(--ink); font-family: inherit; font-size: .875rem; font-weight: 600; line-height: 1; cursor: pointer; }
.tools button.primary { border-color: var(--ink); background: var(--ink); color: #fff; }
.tools button:focus-visible, a:focus-visible { outline: 2px solid var(--saffron); outline-offset: 2px; }
.paper { position: relative; max-width: 50rem; margin: 0 auto; padding: clamp(1.75rem, 5.5vw, 3.25rem) clamp(1.25rem, 5.5vw, 3.25rem); border-radius: 3px; background: #fff; box-shadow: 0 1px 1px rgb(7 26 47 / .08), 0 1.25rem 3rem rgb(7 26 47 / .12); overflow: hidden; isolation: isolate; }
.band { position: absolute; left: 0; width: 100%; height: .75rem; color: var(--teal); opacity: .5; } .band.top { top: .375rem; } .band.bottom { bottom: .375rem; rotate: 180deg; }
.head { display: flex; align-items: flex-start; justify-content: space-between; gap: 1.5rem; padding-bottom: 1.375rem; border-bottom: 1px solid var(--line); }
.head img { width: 9.75rem; height: auto; margin-top: .375rem; }
.doc { text-align: right; }
.doc h1 { font-size: .75rem; font-weight: 600; letter-spacing: .16em; text-transform: uppercase; color: var(--ink-2); }
.doc .num { margin-top: .125rem; font-size: 1.3125rem; font-weight: 600; letter-spacing: -.02em; }
.doc p:last-child { font-size: .8125rem; color: var(--ink-3); }
.sum { position: relative; padding: 1.75rem 0 1.625rem; border-bottom: 1px solid var(--line); }
.mark { position: absolute; z-index: -1; right: -2.25rem; top: -.25rem; width: 15rem; height: auto; opacity: .3; }
.status { display: inline-flex; align-items: center; gap: .5rem; padding: .3125rem .75rem .3125rem .625rem; border-radius: 999px; background: rgb(0 149 138 / .1); color: var(--teal-ink); font-size: .8125rem; font-weight: 600; }
.status::before { content: ""; width: .5rem; height: .5rem; border-radius: 50%; background: var(--teal); }
.status.enhanced { background: rgb(242 138 0 / .12); color: var(--saffron-ink); } .status.enhanced::before { background: var(--saffron); }
.said { max-width: 36em; margin-top: 1.125rem; font-size: clamp(1.25rem, 3.6vw, 1.625rem); font-weight: 500; line-height: 1.38; letter-spacing: -.025em; }
.said::before { content: "“"; } .said::after { content: "”"; }
.route { margin-top: 1rem; font-size: 1rem; font-weight: 600; letter-spacing: -.01em; color: var(--ink-2); }
h2 { display: flex; align-items: baseline; justify-content: space-between; gap: 1rem; font-size: .75rem; font-weight: 600; letter-spacing: .16em; text-transform: uppercase; color: var(--ink-3); }
h2 span { font-family: "Instrument Sans", Arial, sans-serif; font-size: .8125rem; font-weight: 500; letter-spacing: 0; text-transform: none; }
.block { padding: 1.5rem 0; border-bottom: 1px solid var(--line); } .block.last { border-bottom: 0; padding-bottom: .5rem; }
.grid { display: grid; grid-template-columns: 1fr 1fr; column-gap: 2rem; margin-top: .625rem; }
.grid div { display: flex; justify-content: space-between; gap: 1rem; padding: .5rem 0; border-bottom: 1px solid var(--soft); }
dt { color: var(--ink-3); } dd { font-weight: 550; text-align: right; overflow-wrap: anywhere; }
.prepare { display: grid; grid-template-columns: 1fr 1fr; gap: 1.125rem 2rem; margin-top: .875rem; list-style: none; counter-reset: item; }
.prepare li { position: relative; padding-left: 2rem; counter-increment: item; }
.prepare li::before { content: counter(item); position: absolute; left: 0; top: .0625rem; display: grid; place-items: center; width: 1.375rem; height: 1.375rem; border: 1px solid var(--teal); border-radius: 50%; color: var(--teal-ink); font-size: .6875rem; font-weight: 600; }
.prepare strong { display: block; font-weight: 600; } .prepare p { font-size: .875rem; color: var(--ink-2); }
.next p { margin-top: .625rem; color: var(--ink-2); } .next a { color: var(--ink); font-weight: 600; text-underline-offset: .2em; overflow-wrap: anywhere; }
.foot { padding-top: 1.25rem; border-top: 1px solid var(--line); font-size: .8125rem; color: var(--ink-3); }
.micro { display: block; width: 100%; height: 6px; margin: 0 0 .875rem; fill: var(--ink-3); opacity: .75; }
.foot p + p { margin-top: .25rem; } .motto { color: var(--ink-2); font-weight: 600; }
@page { size: A4; margin: 10mm 12mm; }
@media print {
  * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { min-height: 0; padding: 0; background: #fff; font-size: 8.5pt; line-height: 1.35; }
  .tools { display: none; }
  .paper { max-width: none; padding: 5.5mm 0 5mm; border-radius: 0; box-shadow: none; }
  .band { height: 2.4mm; } .band.top { top: 0; } .band.bottom { bottom: 0; }
  .head { padding-bottom: 3mm; } .head img { width: 30mm; } .doc .num { font-size: 13pt; }
  .sum { padding: 3.5mm 0; } .mark { top: -1mm; right: -2mm; width: 50mm; }
  .said { margin-top: 2.5mm; font-size: 14pt; } .route { margin-top: 2mm; font-size: 9pt; }
  .block { padding: 3mm 0; } .block.last { padding-bottom: 0; } .grid { margin-top: 1.2mm; } .grid div { padding: .85mm 0; }
  .prepare { gap: 2.5mm 6mm; margin-top: 2mm; } .prepare li { padding-left: 6.5mm; } .prepare li::before { width: 4.4mm; height: 4.4mm; font-size: 6.5pt; } .prepare p { font-size: 8pt; }
  .next p { margin-top: 1.2mm; }
  .foot { padding-top: 3mm; font-size: 7.5pt; } .micro { margin: 0 0 1.5mm; }
}
@media (max-width: 36rem) {
  .head { flex-direction: column; gap: 1rem; } .doc { text-align: left; }
  .grid, .prepare { grid-template-columns: 1fr; }
  .mark { top: 3.5rem; right: -3.5rem; width: 12rem; opacity: .35; }
}
`;

const TOOLS = `document.querySelector('[data-print]').addEventListener('click', () => print());
document.querySelector('[data-save]').addEventListener('click', () => {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob(['<!doctype html>' + document.documentElement.outerHTML], { type: 'text/html;charset=utf-8' }));
  link.download = '${BRIEF_FILE}';
  document.body.append(link); link.click(); link.remove();
});`;

// The same brief always gets the same reference, so two copies of one brief agree.
function reference(input, words) {
  let hash = 2166136261;
  for (const letter of JSON.stringify(words ? [input, words] : input)) hash = Math.imul(hash ^ letter.charCodeAt(0), 16777619) >>> 0;
  return `BRF-${hash.toString(36).toUpperCase().padStart(6, '0').slice(-6)}`;
}

// The brief quotes the person's own words, when there are some, and otherwise the sentence the
// brief stands for.
export async function briefDocument({ input, words = '', link, issued = new Date() }) {
  const own = words.trim().replace(/\s+/g, ' ');
  const brief = view(input), ref = reference(input, own), date = longDate.format(issued), iso = issued.toISOString().slice(0, 10);
  const [wordmark, ...fonts] = await Promise.all(['/assets/inrsettle-wordmark.svg', ...FONTS.map(([, path]) => path)].map(inline));
  const faces = FONTS.map(([family, , weight, range], i) => `@font-face{font-family:"${family}";src:url("${fonts[i]}") format("woff2");font-weight:${weight};unicode-range:${range}}`).join('');
  const rows = [...facts(input), ['Time difference', ends(input, issued).gap]];
  const micro = `INRSETTLE · CROSS-BORDER SETTLEMENT INFRASTRUCTURE FOR INDIA · CORRIDOR BRIEF · ${ref} · `.repeat(6);
  return `<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta name="color-scheme" content="light"><title>Corridor brief ${ref} · INRSettle</title><style>${faces}${CSS}</style></head><body>
<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">${band()}</svg>
<header class="tools"><span>Corridor brief · ${ref}</span><div><button type="button" data-save>Download</button><button type="button" class="primary" data-print>Print or save as PDF</button></div></header>
<main><article class="paper" aria-label="Corridor brief ${ref}">
  <svg class="band top" aria-hidden="true" focusable="false"><use href="#band"/></svg>
  <header class="head"><img src="${wordmark}" width="923" height="84" alt="INRSettle"><div class="doc"><h1>Corridor brief</h1><p class="num">${ref}</p><p>Prepared <time datetime="${iso}">${date}</time></p></div></header>
  <section class="sum" aria-label="${own ? 'The requirement in your words' : 'The requirement in one sentence'}">${engraved(ref)}<p class="status${brief.tone === 'enhanced' ? ' enhanced' : ''}">${esc(brief.status)}</p>
    <p class="said">${esc(own || sentence(input))}</p>
    <p class="route">${esc(brief.route)} · ${esc(brief.way)}</p></section>
  <section class="block"><h2>The requirement <span>In the intake’s words</span></h2><dl class="grid">${rows.map(([label, text]) => `<div><dt>${esc(label)}</dt><dd>${esc(text)}</dd></div>`).join('')}</dl></section>
  <section class="block"><h2>What to prepare</h2><ol class="prepare">${brief.items.map(([title, text]) => `<li><strong>${esc(title)}</strong><p>${esc(text)}</p></li>`).join('')}</ol></section>
  <section class="block last next"><h2>Next step</h2><p>Send this brief for commercial review from <a href="${esc(link)}">the corridor planner</a>, where this brief is kept, or write to <a href="mailto:info@inrsettle.com">info@inrsettle.com</a>. ${esc(brief.summary)}</p></section>
  <footer class="foot">
    <svg class="micro" viewBox="0 0 960 6" aria-hidden="true" focusable="false"><text y="5" font-size="4.8" letter-spacing=".6">${micro}</text></svg>
    <p>A planning document. It describes a proposed workflow for commercial assessment, and it is not an offer, an approval or a confirmation of route coverage.</p>
    <p class="motto">People. Payments. Progress.</p>
  </footer>
  <svg class="band bottom" aria-hidden="true" focusable="false"><use href="#band"/></svg>
</article></main>
<script>${TOOLS}</script>
</body></html>`;
}
