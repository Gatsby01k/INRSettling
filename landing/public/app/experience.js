import {escapeHtml as esc, money, routeQuote} from './data.js';

// These are presentation models for the existing local demo, not payment events.
export function preflightAssessment(w, beneficiary) {
  const quote=routeQuote(w.amount,w.from,w.currency);
  const amount=Number(w.amount),minimum=w.from==='INR'?1000:10,maximum=w.from==='INR'?100000000:1000000;
  const validAmount=Number.isFinite(amount)&&amount>=minimum&&amount<=maximum;
  const verified=beneficiary?.status==='Verified';
  const available=Boolean(quote)&&validAmount;
  return {
    ready:verified&&available,
    checks:[
      {key:'beneficiary',label:'Beneficiary',detail:beneficiary?.name||'Choose a beneficiary',state:verified?'passed':'attention',result:verified?'Verified':'Review needed'},
      {key:'compliance',label:'Compliance',detail:'KYC · AML · Sanctions',state:verified?'passed':'pending',result:verified?'Sample checks cleared':'Awaiting review'},
      {key:'liquidity',label:'Liquidity',detail:'Availability for this sample route',state:available?'passed':'pending',result:available?'Available in preview':'Not assessed'},
      {key:'route',label:'Route',detail:`${w.from} → ${w.currency}`,state:available?'passed':'attention',result:available?'Route available':'Check amount & currencies'}
    ]
  };
}

export function attentionGroups(rows) {
  return [
    {key:'review',status:'Action required',one:'beneficiary review',many:'beneficiary reviews',icon:'shield'},
    {key:'cancelled',status:'Cancelled',one:'cancelled settlement',many:'cancelled settlements',icon:'info'},
    {key:'approval',status:'Ready',one:'awaiting approval',many:'awaiting approval',icon:'clock'}
  ].map(group=>({...group,count:rows.filter(row=>row.status===group.status).length})).filter(group=>group.count);
}

// The strip between the two amounts. Heat runs along it when the route changes.
export const transferStrip='<div class="transfer-strip" aria-hidden="true"></div>';

export function routeSummary(w,ready=false) {
  const quote=routeQuote(w.amount,w.from,w.currency);
  return `<section class="transfer-summary ${ready?'route-confirmed':''}" data-route-motion aria-label="${esc(w.from)} to ${esc(w.currency)} route">
    <div><span>You send, ${esc(w.from)}</span><strong>${money(w.amount,w.from)}</strong></div>
    <div><span>Estimated receipt, ${esc(w.currency)}</span><strong>${quote?money(quote.receive,w.currency,2):'—'}</strong></div>
    ${transferStrip}
  </section>`;
}

export function preflightMarkup(assessment,icon) {
  return `<section aria-label="Preflight results, demo checks"><ol class="checks">${assessment.checks.map(check=>`<li class="is-${check.state}">${icon(check.state==='passed'?'check':check.state==='attention'?'info':'clock')}<div><strong>${esc(check.label)}</strong><small>${esc(check.detail)}</small></div><span>${esc(check.result)}</span></li>`).join('')}</ol></section>`;
}
