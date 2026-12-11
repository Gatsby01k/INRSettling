import {escapeHtml as esc,money,displayDate,settlementFacts,settlementTimeline} from './data.js';

export function settlementDetail(s,{icon,status,btn,foldList}) {
  if(!s)return '';
  const facts=settlementFacts(s),timeline=settlementTimeline(s);
  const receiptAvailable=s.status==='Settled'&&Boolean(timeline.at(-1)?.at);
  const funds=facts.liquidity==='Secured'?money(s.send,s.from):facts.liquidity==='Released'?'Back in your available figure':'Secured when you settle it';
  const information=[
    ['Beneficiary',s.name,s.country],
    ['Corridor',`${s.from} to ${s.to}`,s.to==='INR'?'Local payout':'Global payout'],
    ['Reference',s.reference,'','wide reference'],
    ['Compliance',facts.compliance,'KYC, AML, sanctions'],
    ['Liquidity',facts.liquidity,funds],
    ['Payout network',facts.network.name,`${s.to} ${facts.network.kind==='chain'?'payout':'bank transfer'}`,'wide']
  ];
  const steps=timeline.map(step=>({
    ...step,note:esc(step.note),
    time:step.at?`<time datetime="${step.at}" title="${displayDate(step.at.slice(0,10))}, ${step.at.slice(11,16)}">${step.at.slice(11,16)}</time>`:''
  }));
  return `<aside class="sd-card" aria-label="Settlement details for ${s.id}">
    <header class="sd-header"><h2>${s.id}<button class="icon-button" type="button" data-action="copy-id" data-id="${s.id}" aria-label="Copy settlement ID">${icon('copy')}</button></h2><button class="icon-button" type="button" data-action="close-detail" aria-label="Close settlement details">${icon('x')}</button></header>
    <div class="sd-body">
      <div class="sd-meta">${status(s.status)}<time datetime="${s.date}T${s.time}:00">${displayDate(s.date)}, ${s.time}</time></div>
      <section class="sd-transfer" aria-label="Transfer amounts">
        <div class="sd-amount"><span>You fund, ${s.from}</span><strong>${money(s.send,s.from)}</strong></div>
        <div class="sd-amount sd-destination"><span>Recipient gets, ${s.to}</span><strong>${money(s.receive,s.to)}</strong></div>
        <div class="sd-strip is-${s.status.toLowerCase().replaceAll(' ','-')}" aria-hidden="true"></div>
      </section>
      ${receiptAvailable?`<div class="sd-note"><strong>Settlement complete</strong><p>Receipt available, ${timeline.at(-1).at.slice(11,16)} UTC</p></div>`:''}
      ${s.status==='Action required'?`<div class="sd-note sd-note--attention"><strong>Beneficiary review required</strong><p>Complete verification to continue.</p>${btn('Review Beneficiary','review-beneficiary','','',`data-name="${esc(s.name)}"`)}</div>`:''}
      ${s.status==='Cancelled'?`<div class="sd-note sd-note--cancelled"><strong>This settlement was cancelled</strong><p>${esc(s.resolution??'No money was sent.')}</p></div>`:''}
      <div class="sd-section"><h3>Settlement Timeline</h3><button class="link" type="button" data-action="transaction" data-id="${s.id}">View Record</button></div>
      ${foldList(steps)}
      <dl class="sd-facts">${information.map(([label,value,note,cls=''])=>`<div class="${cls}"><dt>${label}</dt><dd>${esc(value)}${note?`<small>${esc(note)}</small>`:''}${label==='Reference'?`<button type="button" class="icon-button" data-action="copy-reference" data-reference="${esc(value)}" aria-label="Copy reference">${icon('copy')}</button>`:''}</dd></div>`).join('')}</dl>
    </div>
    <footer class="sd-actions">${btn('Create Similar','create-similar','copy','',`data-id="${s.id}"`)}${btn(receiptAvailable?'View Receipt':'View Report','download-report','arrow','primary',`data-id="${s.id}"`)}</footer>
  </aside>`;
}
