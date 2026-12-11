import {escapeHtml as esc,money,displayDate,settlementTimeline,settlementFacts} from './data.js';
import {engraving} from '../ribbon/engrave.js';
import {FOLDS} from '../ribbon/folds.js';

export function receiptModel(record,company='Acme Global Pvt Ltd') {
  const timeline=settlementTimeline(record),last=timeline.at(-1);
  const complete=record.status==='Settled'&&last?.phase==='complete'&&Boolean(last.at);
  return {
    record:{...record},company,complete,timeline,facts:settlementFacts(record),
    title:complete?'Settlement receipt':'Settlement report',
    number:`${complete?'RCP':'RPT'}-${record.id.replace(/^STL-/,'')}`,
    completedAt:complete?last.at:null
  };
}

const timestamp=at=>at?`${displayDate(at.slice(0,10))}, ${at.slice(11,16)} UTC`:'Not recorded';
const amount=(value,code)=>Number(value).toLocaleString(code==='INR'?'en-IN':'en-US',{minimumFractionDigits:2,maximumFractionDigits:2});

// The mark, engraved. Its wave is taken from the settlement's number, so no two records
// carry the same pattern, and its inks go as far as the settlement has.
function mark({record,complete,timeline}) {
  const seed=[...record.id].reduce((sum,letter)=>(sum*31+letter.charCodeAt(0))%9973,7);
  const height=.18+(seed%11)/100,done=timeline.filter(step=>step.phase==='complete').length;
  const front=complete?1.5:record.status==='Cancelled'?-.5:(done+.4)/timeline.length;
  const {viewBox,ratio,body}=engraving({
    profile:FOLDS.opening.profile,pose:{...FOLDS.opening.at,x:0,y:0,scale:1},front,
    lines:33,wave:[height,3.6+(seed%37)/10,.052/height],id:`cut-${record.id.toLowerCase().replace(/[^a-z0-9-]/g,'')}`
  });
  return `<svg class="receipt-mark" viewBox="${viewBox}" width="${Math.round(340*ratio/1.4)}" height="${Math.round(340/1.4)}" aria-hidden="true" focusable="false">${body}</svg>`;
}

export function recordMarkup(model) {
  const {record:s,complete,timeline,facts}=model;
  const rows=[
    [complete?'Funded':'To be funded',`${money(s.send,s.from,2)} ${s.from}`],
    ['Workspace',model.company],
    ['Settlement ID',s.id],['Client reference',s.reference||'Not provided'],
    ['Payout network',facts.network.name],['Compliance',facts.compliance],
    ['Liquidity',facts.liquidity],
    ['Recorded fee',s.fee!=null&&Number.isFinite(Number(s.fee))?money(s.fee,s.feeCurrency||s.from,2):'Not recorded'],
    ['Created',timestamp(timeline[0].at)],
    [complete?'Completed':'Last recorded event',timestamp(complete?model.completedAt:[...timeline].reverse().find(t=>t.at)?.at)]
  ];
  const day=timeline[0].at?.slice(0,10),failure=timeline.find(step=>step.phase==='cancelled');
  const state=complete?`Completed ${timestamp(model.completedAt)}`:`${esc(s.status)}. ${failure?esc(failure.note):'Completion not confirmed.'}`;
  const total=amount(s.receive,s.to);
  const clock=at=>`${at.slice(11,16)}${at.slice(0,10)===day?'':`, ${displayDate(at.slice(0,10)).split(',')[0]}`}`;
  return `<article class="receipt-paper ${complete?'is-complete':'is-report'}" aria-label="${esc(model.title)} for ${esc(s.id)}">
    <header class="receipt-head"><img src="/assets/inrsettle-wordmark.svg" width="923" height="84" alt="INRSettle"><p><strong>${esc(model.number)}</strong>Sample document</p></header>
    <section class="receipt-sum">
      ${mark(model)}
      <h2 id="dialog-title">${esc(model.title)}</h2>
      <p class="receipt-state">${state}</p>
      <p class="receipt-total"><span>${complete?'Amount delivered':'Expected receive amount'}</span><strong${total.length>10?' class="is-long"':''}>${total} <small>${esc(s.to)}</small></strong></p>
      <p class="receipt-who">${complete?'Delivered to':'Beneficiary'} <strong>${esc(s.name)}</strong>, ${esc(s.country)}</p>
    </section>
    <section class="receipt-events"><h3>Recorded timeline <small>All times UTC</small></h3><ol>${timeline.map(event=>`<li class="is-${event.phase}"><strong>${esc(event.title)}</strong><p>${event.at?`<time datetime="${event.at}">${clock(event.at)}</time>`:''}${event.phase==='cancelled'?'':esc(event.note)}</p></li>`).join('')}</ol></section>
    <section class="receipt-details"><h3>Settlement details</h3><dl>${rows.map(([label,value])=>`<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl></section>
    <footer class="receipt-foot"><svg class="receipt-micro" viewBox="0 0 704 5" aria-hidden="true" focusable="false"><text y="4">${`INRSETTLE · CROSS-BORDER SETTLEMENT INFRASTRUCTURE FOR INDIA · SAMPLE DOCUMENT ${esc(model.number)} · `.repeat(4)}</text></svg><p>Illustrative product data. This sample document is not proof of payment.</p><p>People. Payments. Progress.</p></footer>
  </article>`;
}

const resourceCache=new Map();
function localAsset(path) {
  if(!resourceCache.has(path))resourceCache.set(path,fetch(path).then(async response=>{
    if(!response.ok)throw new Error('Receipt resource unavailable');
    const blob=await response.blob();
    return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob);});
  }).catch(error=>{resourceCache.delete(path);throw error;}));
  return resourceCache.get(path);
}

// The rupee sign lives in Instrument Sans' extended set, so both files travel along.
const FONTS=[
  ['Sora','/assets/fonts/sora-latin-variable.woff2','100 800','U+0000-02FF,U+2000-20A8,U+20AA-21FF'],
  ['Instrument Sans','/assets/fonts/instrument-sans-latin-variable.woff2','400 700','U+0000-00FF,U+2000-20A8,U+20AA-21FF'],
  ['Instrument Sans','/assets/fonts/instrument-sans-latin-ext-variable.woff2','400 700','U+0100-02FF,U+20A9-20B9']
];

// A standalone record: its type, wordmark and engraving are inside the file, so it opens
// the same offline, and it keeps the sample-data notice.
export async function recordDocument(model) {
  let markup=recordMarkup(model);
  const cssResponse=await fetch('/app/receipt.css');
  if(!cssResponse.ok)throw new Error('Receipt stylesheet unavailable');
  let css=await cssResponse.text();
  const paths=[...new Set([...markup.matchAll(/src="(\/assets\/[^"]+)"/g),...css.matchAll(/url\("?(\/assets\/[^")]+)"?\)/g)].map(match=>match[1]))];
  const [fonts,assets]=await Promise.all([Promise.all(FONTS.map(([,path])=>localAsset(path))),Promise.all(paths.map(localAsset))]);
  paths.forEach((path,index)=>{markup=markup.replaceAll(path,assets[index]);css=css.replaceAll(path,assets[index]);});
  const faces=FONTS.map(([family,,weight,range],index)=>`@font-face{font-family:"${family}";src:url("${fonts[index]}") format("woff2");font-weight:${weight};unicode-range:${range}}`).join('');
  return `<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(model.number)}, INRSettle</title><style>${faces}${css}</style></head><body class="receipt-document"><div class="receipt-export-tools"><span>${esc(model.title)}, ${esc(model.record.id)}</span><button onclick="window.print()">Print / Save PDF</button></div>${markup}</body></html>`;
}
