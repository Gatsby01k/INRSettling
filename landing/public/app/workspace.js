import {routes,allRoutes,STATUSES,initialSettlements,initialBeneficiaries,initialBatches,batchStatus,balances,escapeHtml as esc,money,displayDate,filterSettlements,csv,csvRows,currencySymbol,corridorOptions,routeQuote,settlementTimeline,settlementNetwork,pageForRecord} from './data.js';
import {currencyPair as pair} from './currency.js';
import {enhanceSelects,refreshSelect,closeSelects} from './select.js';
import {settlementDetail} from './settlement-detail.js';
import {preflightAssessment,preflightMarkup,attentionGroups,transferStrip,routeSummary} from './experience.js';
import {revealDetail,pulseRoute,highlightRecord,copyFeedback} from './motion.js';
import {receiptModel,recordMarkup,recordDocument} from './receipt.js';
import {mountStrip,showOnStrip} from './strip.js';

const paths={
  home:'<path d="m3 10 9-7 9 7v11H3V10Z"/><path d="M9 21v-8h6v8"/>',
  'wallet-cards':'<rect x="7" y="8" width="14" height="13" rx="2"/><path d="M17 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h2M7 12h14"/><rect x="14" y="15" width="3" height="3" rx=".5"/>',
  wallet:'<path d="M20 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h15V8H5a3 3 0 0 1 0-5"/><path d="M20 12h-5v5h5M16 14.5h.1"/>',
  users:'<circle cx="9" cy="7" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 4a3 3 0 0 1 0 6m1 4a5 5 0 0 1 4 5v2M6 19h6"/>',
  'file-check':'<path d="M13 22H5a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9l5 5v5M14 2v6h5M7 8h3M7 12h5M7 16h3"/><circle cx="17" cy="17" r="5"/><path d="m15 17 1.5 1.5 3-3"/>',
  network:'<circle cx="12" cy="5" r="3"/><circle cx="5" cy="18" r="3"/><circle cx="19" cy="18" r="3"/><path d="m9 7-3 8m9-8 3 8M8 18h8M12 8v7"/>',
  settings:'<path d="m9 3 1-2h4l1 2 2 1 2-.2 2 3-1 2v2l1 2-2 3-2-.2-2 1-1 2h-4l-1-2-2-1-2 .2-2-3 1-2V9L3 7l2-3 2 .2 2-1Z" transform="translate(0 2)"/><circle cx="12" cy="12" r="3"/>',
  search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  bell:'<path d="M6 9a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8ZM10 21h4"/>',
  'chevron-down':'<path d="m7 10 5 5 5-5"/>','chevron-right':'<path d="m9 6 6 6-6 6"/>','chevron-left':'<path d="m15 6-6 6 6 6"/>',
  arrow:'<path d="M4 12h16m-5-5 5 5-5 5"/>',up:'<path d="M12 20V4m-6 6 6-6 6 6"/>',down:'<path d="M12 4v16m-6-6 6 6 6-6"/>',
  chart:'<path d="M3 21h18M6 17v-6m4 6V6m4 11V9m4 8V3"/>',
  globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18M5 7h14M5 17h14"/>',
  shield:'<path d="m12 3-8 3v6c0 5 8 9 8 9s8-4 8-9V6l-8-3Z"/>',
  clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  headphones:'<path d="M3 14v-2a9 9 0 0 1 18 0v6a3 3 0 0 1-3 3h-3"/><rect x="3" y="12" width="4" height="7" rx="1.5"/><rect x="17" y="12" width="4" height="7" rx="1.5"/>',
  send:'<path d="m22 2-7 20-4-9-9-4L22 2Zm0 0L11 13"/>',
  'user-plus':'<circle cx="9" cy="7" r="3"/><path d="M2 21v-3a7 7 0 0 1 14 0v3M19 7v6m-3-3h6"/>',
  activity:'<path d="M2 12h5l3-9 4 18 3-9h5"/>',
  file:'<path d="M13 2H5a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h14V8l-6-6Zm0 0v6h6M7 12h8m-8 4h6"/>',
  check:'<path d="m5 12 4 4L19 6"/>','check-circle':'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  plus:'<path d="M12 4v16M4 12h16"/>',x:'<path d="m6 6 12 12M6 18 18 6"/>',menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/>',
  copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M7 3v4m10-4v4M7 14h3m-3 3h6"/>',
  sort:'<path d="m8 9 4-4 4 4m-8 6 4 4 4-4"/>',
  user:'<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
  lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V6a4 4 0 0 1 8 0v4m-4 5v2"/>',
  layers:'<path d="m12 3 10 5-10 5L2 8l10-5ZM2 12l10 5 10-5M2 16l10 5 10-5"/>',
  external:'<path d="M14 3h7v7m0-7L10 14M10 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5"/>',
  code:'<path d="m7 6-5 6 5 6m10-12 5 6-5 6m-4-15-2 18"/>',
  bank:'<path d="m3 8 9-5 9 5H3ZM4 21h16M6 8v10m4-10v10m4-10v10m4-10v10M3 18h18"/>',
  refresh:'<path d="M20 7V2m0 5h-5M4 17v5m0-5h5M4 9a8 8 0 0 1 13-6l3 4M4 17l3 4a8 8 0 0 0 13-6"/>',
  mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 6 9 7 9-7"/>',
  key:'<circle cx="8" cy="8" r="5"/><path d="m12 12 9 9m-4-4 3-3m-6 0 3-3"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v.1"/>',
  building:'<path d="M3 21h18M5 21V3h10v18m0-12h5v12M8 7h4M8 11h4M8 15h4M8 19h4"/>',
  'arrow-left':'<path d="M20 12H4m5-5-5 5 5 5"/>',
  'arrow-right-left':'<path d="M3 7h17m-4-4 4 4-4 4M21 17H4m4-4-4 4 4 4"/>'
};
const icon=(name,cls='')=>`<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true">${paths[name]||paths.file}</svg>`;
const $=(selector,root=document)=>root.querySelector(selector);
const $$=(selector,root=document)=>[...root.querySelectorAll(selector)];
const state={route:'overview',settlements:initialSettlements.map(s=>({...s})),beneficiaries:initialBeneficiaries.map(s=>({...s})),batches:initialBatches.map(b=>({...b})),selected:'STL-784521',checked:new Set(),filters:{query:'',status:'',corridor:'',currency:'',start:'2024-06-01',end:'2024-06-30'},sort:'desc',page:1,cpQuery:'',reconcileTab:'transactions',settingsTab:'profile',profile:{name:'Rohit Mehta',email:'rohit@acme.example',company:'Acme Global Pvt Ltd',country:'India',timezone:'Asia/Kolkata',role:'Administrator'},preferences:{email:true,settlements:true,availability:true,weekly:false},wizard:null,notificationsRead:false,pendingDetail:null,treasury:{reserve:2500000,target:4000000,auto:true},organisation:{country:'India',type:'Private Limited Company',address:'Bandra Kurla Complex, Mumbai, Maharashtra, India'}};
const PAGE_SIZE=8;
state.attention='';
state.recordView=null;
state.updatedRecords=new Set();
// A state is shown as a short length of strip, coloured as far as the record has got.
const status=s=>`<span class="state state--${s.toLowerCase().replaceAll(' ','-')}"><i aria-hidden="true"></i>${esc(s)}</span>`;
const btn=(label,action,ico='',kind='',attrs='')=>{
  const primary=kind.includes('primary'),mark=ico?icon(ico):'';
  return `<button class="${primary?'button button--small':'quiet'}" ${attrs.includes('type=')?'':'type="button"'} data-action="${action}" ${attrs}>${primary?'':mark}<span>${label}</span>${primary?mark:''}</button>`;
};
const link=(label,action,attrs='')=>`<button type="button" class="link" data-action="${action}" ${attrs}>${label}</button>`;
const blockHead=(title,right='')=>`<header class="block-head"><h2>${title}</h2>${right}</header>`;
const heading=(title,subtitle,actions='')=>`<header class="view-head"><div><h1>${title}</h1><p>${subtitle}</p></div>${actions?`<div class="view-actions">${actions}</div>`:''}</header>`;
// DESIGN_SYSTEM.md § 5: "Label, value, and one line of context." A delta
// is permitted only where acting on the delta is the point, so `context`
// replaces `change`/`note` and the delta renders only for a caller that really
// has one.
const figures=items=>`<dl class="figures">${items.map(m=>`<div><dt>${m.label}</dt><dd>${m.value}<small>${m.change?`<b class="${m.negative?'is-slower':''}">${m.change}</b> `:''}${m.context??m.note??''}</small></dd></div>`).join('')}</dl>`;
// Available funds are one strip, cut to proportion.
const cutStrip=(slim=false)=>`<div class="cut-strip ${slim?'cut-strip--slim':''}" role="img" aria-label="Liquidity distribution: ${balances.map(b=>`${b.currency} ${b.share}%`).join(', ')}">${balances.map(b=>`<span style="flex:${b.share} 0 0">${b.currency}</span>`).join('')}</div>`;
// A strip folded once at every step. `phase` colours each run.
const foldList=(steps,label='')=>`<ol class="fold-list" ${label?`aria-label="${label}"`:''}>${steps.map(step=>`<li class="is-${step.phase}" ${step.phase==='active'?'aria-current="step"':''}><strong>${step.title}</strong>${step.time??''}<p>${step.note}</p></li>`).join('')}</ol>`;

// The overview follows what is moving; failing that, the newest record.
const liveRecord=()=>state.settlements.find(s=>s.id===state.live)??state.settlements.find(s=>s.status==='Settling')??state.settlements[0];
const recordNote=s=>s.completed?`${s.status==='Settled'?'Completed':'Last update'} ${s.completed}`:esc(s.eta||'Not submitted');
function liveHead(s){
  return `<div><h2 id="live-name">${esc(s.name)}</h2><p>${s.id}, ${s.from} to ${s.to}</p></div>
    <p class="live-state">${status(s.status)}<small>${recordNote(s)}</small></p>
    <button type="button" class="text-link" data-action="open-settlement" data-id="${s.id}">Open record ${icon('arrow')}</button>`;
}
function liveSteps(s){
  const steps=settlementTimeline(s),now=s.status==='Settled'?steps.length-1:steps.findIndex(step=>step.phase!=='complete');
  return steps.map((step,i)=>`<li class="is-${step.phase} ${i===now?'is-now':''}" ${i===now?'aria-current="step"':''}><div><strong>${step.title}</strong><small>${step.at?`<time datetime="${step.at}">${step.at.slice(11,16)}</time>`:esc(step.note)}</small></div></li>`).join('');
}
function live(s){
  return `<section class="live" aria-labelledby="live-name"><div class="live-head">${liveHead(s)}</div>
    <div class="live-strip" id="live-strip"><div class="live-still" aria-hidden="true"><span>${money(s.send,s.from)}</span><span>${money(s.receive,s.to)}</span></div></div>
    <ol class="live-steps" aria-label="Settlement progress">${liveSteps(s)}</ol></section>`;
}
// Resting on a record below puts it on the strip.
function bringToStrip(id){
  const s=state.settlements.find(row=>row.id===id),section=$('.live');
  if(!s||!section||liveRecord().id===id)return;
  state.live=id;
  $('.live-head',section).innerHTML=liveHead(s);$('.live-steps',section).innerHTML=liveSteps(s);
  $('.live-still',section).innerHTML=`<span>${money(s.send,s.from)}</span><span>${money(s.receive,s.to)}</span>`;
  $$('.recent [data-row]').forEach(row=>row.classList.toggle('is-live',row.dataset.row===id));
  showOnStrip(s);
}

function settlementRow(s,full=false){
  const selected=full&&state.selected===s.id;
  return `<tr data-row="${s.id}" class="${selected?'selected':''} ${!full&&liveRecord().id===s.id?'is-live':''}" ${selected?'aria-current="true"':''}>
    ${full?`<td class="check"><input type="checkbox" class="row-checkbox" data-id="${s.id}" aria-label="Select ${s.id}" ${state.checked.has(s.id)?'checked':''}></td>`:''}
    <td class="id-cell at-c"><button class="row-link" data-action="${full?'select':'open'}-settlement" data-id="${s.id}">${s.id}</button><small>${displayDate(s.date).replace(', 2024','')}, ${s.time}</small></td>
    <td class="who-cell at-a"><b>${esc(s.name)}</b><small>${esc(s.country==='United Arab Emirates'?'UAE':s.country)}</small></td>
    <td class="route-cell">${pair(s)}</td>
    <td class="sum at-b"><b>${money(s.send,s.from)}</b><small>${money(s.receive,s.to)}</small></td>
    <td class="state-cell at-d">${status(s.status)}<small>${recordNote(s)}</small></td>
    ${full?`<td class="more"><button class="row-more" data-action="row-actions" data-id="${s.id}" aria-label="Actions for ${s.id}" aria-haspopup="dialog">···</button></td>`:''}</tr>`;
}
const recentTable=()=>`<section class="block recent">${blockHead('Recent Settlements',link('View All','settlements'))}
  <table class="records records--fold"><thead><tr><th>Settlement</th><th>Beneficiary</th><th>Corridor</th><th class="sum">Amount</th><th>Status</th></tr></thead>
  <tbody>${state.settlements.slice(0,5).map(s=>settlementRow(s)).join('')}</tbody></table></section>`;
function todo(){
  const groups=attentionGroups(state.settlements);
  if(!groups.length)return '';
  return `<section class="block">${blockHead('Needs attention')}<ul class="todo">${groups.map(group=>`<li><button type="button" data-action="attention-open" data-key="${group.key}"><strong>${group.count}</strong><span>${group.count===1?group.one:group.many}</span>${icon('arrow')}</button></li>`).join('')}</ul></section>`;
}
const featuredCorridor=()=>`<section class="block">${blockHead('Featured Corridor',status('Live'))}
  <p class="corridor-name">${pair({from:'INR',to:'USDC'})}</p><p>Rupee to Global Opportunity</p>
  ${foldList([{title:'Local Collection',note:'INR by NPCI or bank transfer',phase:'pending'},{title:'INRSettle',note:'Compliance, liquidity and settlement',phase:'turning'},{title:'Global Payout',note:'USDC, multi-chain',phase:'complete'}])}
  <dl class="facts"><div><dt>Typical settlement time</dt><dd class="value">&lt; 60s</dd></div></dl>
  <p>${link('Connected corridors','corridors')}</p></section>`;
function overview(){
  return `${heading('Settlement overview','Follow funding, delivery and reconciliation in your demo workspace.',
    btn('Track Finality','track')+btn('Run Preflight','preflight')+btn('Add Beneficiary','add-beneficiary')+btn('Create Settlement','create','arrow','primary'))}
  ${live(liveRecord())}
  ${figures([{label:'Total Settlement Volume',value:'$ 248.4M',change:'↑ 12%',note:'vs last month'},{label:'Active Corridors',value:'52',change:'↑ 4',note:'Live corridors'},{label:'Success Rate',value:'99.9%',change:'↑ 0.2%',note:'Last 30 days'},{label:'Avg. Settlement Time',value:'48s',change:'↓ 62%',note:'vs industry average'}])}
  <div class="columns"><div>${recentTable()}
    <div class="columns columns--even"><section class="block">${blockHead('Liquidity & Treasury',link('View Details','liquidity'))}
      <p class="total">$ 12.4M</p><small>Available Liquidity</small>${cutStrip(true)}
      <ul class="shares">${balances.map((b,i)=>`<li>${i===3?'Others':b.currency} <small><b>${b.share}%</b></small></li>`).join('')}</ul>
      <dl class="facts"><div><dt>Estimated Replenishment</dt><dd class="value">3–6 hours</dd></div><div><dt>Auto top-up</dt><dd class="value">${state.treasury.auto?'Enabled':'Paused'}</dd></div></dl></section>
    <section class="block">${blockHead('Reconciliation & Audit',link('View Reports','reports'))}
      <div class="clear">${icon('check-circle')}<h3>All clear</h3><p>Your settlements are in sync</p></div>
      <dl class="facts">${[['On-chain reconciliation','100% matched'],['Fiat rails reconciliation','100% matched'],['Regulatory records','Up to date']].map(([name,value])=>`<div><dt>${name}</dt><dd class="value">${value}</dd></div>`).join('')}</dl></section></div></div>
    <div>${todo()}${featuredCorridor()}</div></div>`;
}
const dateLabel=()=>state.filters.start==='2024-06-01'&&state.filters.end==='2024-06-30'?'Jun 1, 2024 – Jun 30, 2024':!state.filters.start&&!state.filters.end?'All dates':`${state.filters.start?displayDate(state.filters.start):'Start'} – ${state.filters.end?displayDate(state.filters.end):'Today'}`;
function settlements(){
  const choices=(id,all,values)=>`<select id="${id}-filter" aria-label="Filter by ${id}"><option value="">${all}</option>${values.map(([value,text=value])=>`<option value="${value}" ${state.filters[id]===value?'selected':''}>${text}</option>`).join('')}</select>`;
  return `${heading('Settlements','Track, manage and route cross-border settlements across India corridors.',btn('Export','export','download')+btn('Create Settlement','create','arrow','primary'))}
    ${figures([{label:'Total Settled Volume',value:'₹ 12,84,32,750',change:'↑ 18%',note:'vs last month'},{label:'In Progress',value:'8',change:'↓ 27%',note:'vs last month',negative:true},{label:'Success Rate',value:'99.2%',change:'↑ 0.6%',note:'Last 30 days'},{label:'Avg. Completion Time',value:'42s',change:'↓ 38%',note:'vs last month'}])}
    <div id="attention-region">${attentionPanel()}</div>
    <div class="tools filter-toolbar"><label class="search-field">${icon('search')}<input id="settlement-search" aria-label="Search settlements" placeholder="Search by ID, beneficiary or reference…" value="${esc(state.filters.query)}" autocomplete="off"></label>
      ${choices('status','All Status',STATUSES.map(value=>[value]))}
      ${choices('corridor','All Corridors',[...new Set(state.settlements.map(s=>s.from+'-'+s.to))].map(value=>[value,value.replace('-',' → ')]))}
      ${choices('currency','All Currencies',['INR','USDC','USDT','EURC','AED','USD'].map(value=>[value]))}
      ${btn(esc(dateLabel()),'date-range','calendar')}</div>
    <div class="settlements-layout ${state.selected?'':'no-detail'}"><section class="block" id="settlement-results">${settlementResults()}</section><div class="block" id="settlement-details">${state.selected?details(state.settlements.find(s=>s.id===state.selected)):''}</div></div>`;
}
function attentionPanel(){
  const groups=attentionGroups(state.settlements),total=groups.reduce((sum,group)=>sum+group.count,0);
  if(!total)return '';
  return `<section class="attention" aria-label="Settlements that need attention"><h2>Needs attention <span>${total}</span></h2><ul>${groups.map(group=>`<li><button type="button" class="attention-item" data-action="attention-filter" data-key="${group.key}" aria-pressed="${state.attention===group.key}">${group.count} ${group.count===1?group.one:group.many}</button></li>`).join('')}</ul>${state.attention?link('Show all','attention-clear'):''}</section>`;
}
function filteredRows(){const group=attentionGroups(state.settlements).find(group=>group.key===state.attention);return filterSettlements(state.settlements,state.filters).filter(row=>!group||row.status===group.status).sort((a,b)=>(state.sort==='desc'?-1:1)*(a.date.localeCompare(b.date)||a.time.localeCompare(b.time)));}
function settlementResults(){
  const filtered=filteredRows();
  const pages=Math.max(1,Math.ceil(filtered.length/PAGE_SIZE));
  state.page=Math.min(state.page,pages);
  const rows=filtered.slice((state.page-1)*PAGE_SIZE,state.page*PAGE_SIZE);
  return `${blockHead(`Settlements <span class="count">${filtered.length}</span>`,state.checked.size?`<div class="bulk-actions"><span>${state.checked.size} selected</span>${link('Export selected','export')}${link('Clear','clear-selection')}</div>`:'')}
    <div class="records-scroll" tabindex="0" role="region" aria-label="Settlement records"><table class="records records--fold">
    <thead><tr><th class="check"><input type="checkbox" id="select-all" aria-label="Select settlements on this page" ${rows.length&&rows.every(s=>state.checked.has(s.id))?'checked':''}></th><th aria-sort="${state.sort==='desc'?'descending':'ascending'}"><button class="sort-button" data-action="sort" aria-label="Sort by creation date">Settlement ${icon('sort')}</button></th><th>Beneficiary</th><th>Corridor</th><th class="sum">Amount</th><th>Status</th><th><span class="visually-hidden">Actions</span></th></tr></thead>
    <tbody>${rows.map(s=>settlementRow(s,true)).join('')}</tbody></table>${!rows.length?`<div class="empty-state">${icon('search')}<strong>No settlements found</strong><p>Try another beneficiary, status or date range.</p>${btn('Clear Filters','clear-filters','refresh')}</div>`:''}</div>
    <div class="table-foot"><span aria-live="polite">${rows.length?`Showing ${(state.page-1)*PAGE_SIZE+1}–${Math.min(state.page*PAGE_SIZE,filtered.length)} of ${filtered.length} settlements`:'No matching settlements'}</span>${pages>1?`<div class="pages"><button data-action="page-prev" ${state.page===1?'disabled':''} aria-label="Previous page">${icon('chevron-left')}</button>${Array.from({length:pages},(_,i)=>`<button class="${state.page===i+1?'active':''}" data-action="page" data-page="${i+1}" ${state.page===i+1?'aria-current="page"':''}>${i+1}</button>`).join('')}<button data-action="page-next" ${state.page===pages?'disabled':''} aria-label="Next page">${icon('chevron-right')}</button></div>`:''}</div>`;
}
function details(s){return settlementDetail(s,{icon,status,btn,foldList});}

function liquidity(){
  const days=[8.1,8.7,10.2,9.4,11.7,10.8,12.4];
  return `${heading('Liquidity & Treasury','Keep capital ready. Monitor balances, allocation and liquidity across your corridors.',btn('Rebalance','rebalance','arrow-right-left')+btn('Add Liquidity','add-liquidity','arrow','primary'))}
    <section aria-labelledby="reserve-title"><div class="reserve-head"><div><small>Total balance, USD equivalent</small><h2 class="total" id="reserve-title">$ 12,400,000</h2></div>${status('Available')}</div>${cutStrip()}
      <ul class="shares">${balances.map(b=>`<li><strong>$ ${(b.amount/1e6).toFixed(2)}M</strong><b>${b.currency}, ${b.share}%</b> <span class="rise">${b.change}</span><small>${b.network}</small></li>`).join('')}</ul></section>
    <div class="columns"><section class="block">${blockHead('Available Liquidity',link('Download','liquidity-report'))}
      <div class="chart"><div class="chart-scale" aria-hidden="true"><span>$15M</span><span>$10M</span><span>$5M</span><span>$0</span></div><div class="bars">${days.map((v,i)=>`<button class="bar ${i===6?'active':''}" style="height:${v/15*100}%" data-action="chart-day" aria-label="June ${18+i}, liquidity ${v} million dollars"><b>$${v}M</b><span>Jun ${18+i}</span></button>`).join('')}</div></div></section>
    <section class="block">${blockHead('Treasury Controls',link('Manage treasury rules','treasury-rules'))}<ul class="facts"><li><span>Auto top-up<small>Replenish before balances run low</small></span><input class="switch" type="checkbox" data-preference="topup" aria-label="Enable automatic top-up" ${state.treasury.auto?'checked':''}></li><li><span>Minimum reserve<small>Across active settlement corridors</small></span><strong>$ ${(state.treasury.reserve/1e6).toFixed(1)}M</strong></li><li><span>Next replenishment<small>Estimated settlement window</small></span><strong>3–6 hours<small>On schedule</small></strong></li><li><span>Capital in settlement</span><strong>$ 842,000</strong></li></ul></section></div>
    <section class="block">${blockHead('Recent Treasury Activity')}<div class="records-scroll" tabindex="0" role="region" aria-label="Recent treasury activity"><table class="records records--fold"><thead><tr><th>Activity</th><th>Asset</th><th class="sum">Amount</th><th>Account</th><th>Date &amp; Time</th><th>Status</th></tr></thead><tbody>${[['Liquidity replenishment','USDC','$ 450,000','Primary treasury','Jun 24, 2024, 09:30','Completed'],['Settlement reserve','USDT','$ 125,800','Singapore corridor','Jun 24, 2024, 09:12','Reserved'],['Balance rebalance','EURC','€ 210,000','European treasury','Jun 23, 2024, 16:40','Completed']].map(a=>`<tr><td class="at-a"><b>${a[0]}</b></td><td>${a[1]}</td><td class="sum at-b"><b>${a[2]}</b></td><td class="muted at-c">${a[3]}<small class="fold-only">${a[4]}</small></td><td class="muted">${a[4]}</td><td class="at-d">${status(a[5])}</td></tr>`).join('')}</tbody></table></div></section>`;
}
function beneficiaries(){
  const verified=state.beneficiaries.filter(c=>c.status==='Verified').length;
  return `${heading('Beneficiaries','Your global network, connected. Manage beneficiaries and business relationships.',btn('Export','export-beneficiaries','download')+btn('Add Beneficiary','add-beneficiary','arrow','primary'))}
    ${figures([{label:'Total Beneficiaries',value:state.beneficiaries.length,context:'In your directory.'},{label:'Verified',value:verified,context:'Ready to settle.'},{label:'Countries',value:new Set(state.beneficiaries.map(c=>c.country)).size,context:'Where your beneficiaries are.'},{label:'Needs Review',value:state.beneficiaries.length-verified,context:'Waiting on a check before you can settle to them.'}])}
    <div class="tools"><label class="search-field">${icon('search')}<input id="beneficiary-search" placeholder="Search by name, country or currency…" aria-label="Search beneficiaries" value="${esc(state.cpQuery)}"></label></div>
    <section class="block" id="beneficiary-results">${beneficiaryResults()}</section>`;
}
function beneficiaryResults(){
  const rows=state.beneficiaries.filter(c=>[c.name,c.country,c.currency,c.email].join(' ').toLowerCase().includes(state.cpQuery.toLowerCase()));
  return `${blockHead(`Business Network <span class="count">${rows.length}</span>`)}${rows.length?`<table class="records records--fold records--people"><thead><tr><th>Beneficiary</th><th>Country</th><th>Currency</th><th>Contact</th><th>Verification</th></tr></thead><tbody>${rows.map(c=>`<tr data-beneficiary="${c.id}"><td class="who-cell at-a"><button class="who" data-action="beneficiary" data-id="${c.id}"><span class="monogram" aria-hidden="true">${esc(initials(c.name))}</span><span><strong>${esc(c.name)}</strong><small>${c.id}<span class="fold-only">, ${esc(c.country)}</span></small></span></button></td><td>${esc(c.country)}</td><td class="at-b"><b>${c.currency}</b></td><td class="muted">${esc(c.email)}</td><td class="at-d">${status(c.status)}</td></tr>`).join('')}</tbody></table>`:`<div class="empty-state">${icon('users')}<strong>No beneficiaries found</strong><p>Try a different company name or country.</p></div>`}<div class="table-foot"><span>Showing ${rows.length} beneficiaries</span><span>${esc(state.profile.company)}</span></div>`;
}
function reconciliation(){
  const settled=state.settlements.filter(s=>s.status==='Settled'),matched=`<span class="match">${icon('check')}Matched</span>`;
  const views={
    transactions:()=>`${blockHead('Matched Settlements','<b>100% reconciled</b>')}<div class="records-scroll" tabindex="0" role="region" aria-label="Matched settlements"><table class="records records--fold"><thead><tr><th>Settlement</th><th>Beneficiary</th><th class="sum">Amount</th><th>Fiat Rails</th><th>On-chain</th><th>Reconciled</th><th><span class="visually-hidden">Report</span></th></tr></thead><tbody>${settled.map(s=>`<tr><td class="at-c"><button class="row-link" data-action="open-settlement" data-id="${s.id}">${s.id}</button><small class="fold-only">${displayDate(s.date)}</small></td><td class="at-a"><b>${esc(s.name)}</b></td><td class="sum at-b"><b>${money(s.send,s.from)}</b></td><td>${matched}</td><td>${[s.from,s.to].some(c=>['USDC','USDT','EURC'].includes(c))?matched:'<span class="muted">Not applicable</span>'}</td><td class="muted">${displayDate(s.date)}</td><td class="more at-d">${link('Receipt','download-report',`data-id="${s.id}" aria-label="View receipt for ${s.id}"`)}</td></tr>`).join('')}</tbody></table></div><div class="table-foot"><span>${settled.length} reconciled settlements</span><span>Zero exceptions</span></div>`,
    reports:()=>`${blockHead('Your Reports')}${[['Monthly Settlement Summary','All settlements, corridors and reconciliation status','all-settlements-report'],['Treasury & Liquidity Report','Balances and asset allocation across your treasury','liquidity-report'],['Audit Trail Export','Settlement events and verification activity','audit-report']].map(([name,note,action])=>`<div class="report"><div><h3>${name}</h3><p>${note}<br>June 2024, CSV</p></div>${btn('Download',action,'download','',`aria-label="Download ${esc(name)}"`)}</div>`).join('')}`,
    audit:()=>`${blockHead('Activity Log',link('STL-784521','open-settlement','data-id="STL-784521"'))}${foldList([['Settlement created','Created by Rohit Mehta','10:24'],['Compliance checks completed','TechFlow Inc., KYC and AML cleared','10:25'],['Liquidity reserved','₹ 25,00,000','10:26'],['Settlement executed','INR to USDC','11:01'],['Settlement reconciled','TechFlow Inc.','11:02']].map(([title,note,time])=>({title,note,phase:'complete',time:`<time datetime="2024-06-24T${time}Z">Jun 24, 2024, ${time}</time>`})),'Activity on STL-784521')}`,
  };
  return `${heading('Reconciliation & Audit','One complete record. Reconcile settlements, confirm balances and keep your audit trail clear.')}
    <div class="statement"><div><h2>Everything is accounted for.</h2><p>All completed settlements are matched across on-chain and fiat rails.</p></div>${btn('Download Summary','reconciliation-report','download','primary')}</div>
    <div class="tabs" role="tablist" aria-label="Reconciliation views">${[['transactions','Transactions'],['reports','Reports'],['audit','Audit Trail']].map(([id,name])=>`<button role="tab" id="tab-${id}" aria-controls="reconcile-content" aria-selected="${state.reconcileTab===id}" tabindex="${state.reconcileTab===id?0:-1}" class="${state.reconcileTab===id?'active':''}" data-action="reconcile-tab" data-tab="${id}">${name}</button>`).join('')}</div>
    <section class="block" id="reconcile-content" role="tabpanel" aria-labelledby="tab-${state.reconcileTab}">${views[state.reconcileTab]()}</section>`;
}
const apiExample=`// Illustrative integration — no request is sent\nconst settlement = {\n  source_currency: "INR",\n  destination_currency: "USDC",\n  amount: 2500000,\n  beneficiary_id: "CP-1001",\n  reference: "TFI-2024-0624",\n  mode: "sandbox"\n};\n\n// 1. Run preflight checks\n// 2. Reserve liquidity\n// 3. Create a settlement\n// 4. Track finality via webhooks`;
const codeText=text=>esc(text).replace(/&quot;([^\n]*?)&quot;/g,'<i>&quot;$1&quot;</i>');
// PRODUCT.md § 10 — "A batch is many independent settlements that happen to
// have been created together. It is not a transaction." The row shows the
// aggregate and the states inside it; nothing here implies the batch has a
// lifecycle of its own, because it does not.
function batches(){
  return `${heading('Batches','Many settlements created together. Each one keeps its own lifecycle.',btn('Import CSV','import-batch','download')+btn('New settlement','create','arrow','primary'))}
    <section class="block" id="batch-results">${blockHead(`Batches <span class="count">${state.batches.length}</span>`)}<div class="records-scroll" tabindex="0" role="region" aria-label="Batches"><table class="records records--fold"><thead><tr><th>Batch</th><th>Inside the batch</th><th class="sum">Settlements</th><th class="sum">Total</th><th>Created</th></tr></thead><tbody>${state.batches.map(b=>{const parts=batchStatus(b);return `<tr><td class="at-a"><b>${esc(b.name)}</b><small>${b.id}, ${esc(b.source)}<span class="fold-only">, ${b.count} settlements</span></small></td><td class="at-e"><span class="parts" aria-hidden="true">${parts.map(x=>`<i class="${x.status.toLowerCase().replaceAll(' ','-')}" style="flex:${x.count} 0 0"></i>`).join('')}</span><small>${parts.map(x=>`${x.count} ${x.status.toLowerCase()}`).join(', ')}</small></td><td class="sum">${b.count}</td><td class="sum at-b"><b>${money(b.total,'INR')}</b></td><td class="muted">${displayDate(b.created)}</td></tr>`;}).join('')}</tbody></table></div></section>`;
}
function developers(){
  return `${heading('Developer Workspace','Build with clarity. Explore settlement objects, events and the integration flow.',btn('Explore Settlement Flow','preflight','arrow','primary'))}
    <div class="columns"><section class="block">${blockHead('Create a Settlement',status('Sandbox environment'))}<figure class="code"><figcaption><span><b>POST</b> /v1/settlements</span>${btn('Copy example','copy-api','copy')}</figcaption><pre tabindex="0"><code>${codeText(apiExample)}</code></pre><p>Illustrative API. Explore the object structure in this visual demo. Production endpoints and credentials are not connected.</p></figure></section>
    <section class="block">${blockHead('Your Integration Path')}${foldList([['Configure your workspace','Choose source currencies, payout currencies and settlement corridors.','pending'],['Run a preflight','Preview compliance, routing and liquidity checks before settlement.','pending'],['Track every event','Connect settlement progress with your operational workflow.','turning'],['Reconcile automatically','Keep a unified record across fiat rails and on-chain transfers.','complete']].map(([title,note,phase])=>({title,note,phase})))}</section></div>
    <section class="block">${blockHead('Webhook Events',link('Preview payload','webhook'))}<div class="records-scroll" tabindex="0" role="region" aria-label="Webhook events"><table class="records records--fold"><thead><tr><th>Event</th><th>Description</th><th>Sample Delivery</th><th><span class="visually-hidden">Payload</span></th></tr></thead><tbody>${[['settlement.created','A settlement has been initiated'],['compliance.cleared','Preflight verification is complete'],['liquidity.reserved','Funds are reserved for settlement'],['settlement.completed','Funds have reached the beneficiary']].map(([name,description])=>`<tr><td class="at-a"><code>${name}</code></td><td class="muted at-c">${description}</td><td class="at-b">${status('Delivered')}</td><td class="more at-d">${link('View JSON','webhook',`data-event="${name}" aria-label="View JSON for ${name}"`)}</td></tr>`).join('')}</tbody></table></div></section>`;
}
function settings(){
  return `${heading('Workspace Settings','Manage your profile, organisation and notification preferences.')}
    <div class="settings-layout"><nav class="settings-nav" aria-label="Settings categories">${[['profile','My Profile','user'],['organisation','Organisation','building'],['notifications','Notifications','bell'],['security','Security','shield']].map(([id,label,ico])=>`<button class="${state.settingsTab===id?'active':''}" data-action="settings-tab" data-tab="${id}" ${state.settingsTab===id?'aria-current="page"':''}>${icon(ico)}${label}</button>`).join('')}</nav><section class="settings-form">${settingsContent()}</section></div>`;
}
function settingsContent(){if(state.settingsTab==='profile')return `<h2>My Profile</h2><p>Your personal details within ${esc(state.profile.company)}.</p><div class="profile-intro"><span class="avatar">${esc(initials(state.profile.name))}</span><div><strong>${esc(state.profile.name)}</strong><small>${esc(state.profile.role)}, ${esc(state.profile.company)}</small></div></div><form id="profile-form"><div class="form-grid"><label class="field">Full name<input name="name" value="${esc(state.profile.name)}" maxlength="80" required autocomplete="name"></label><label class="field">Email address<input name="email" type="email" value="${esc(state.profile.email)}" maxlength="254" required autocomplete="email"></label><label class="field">Country<select name="country">${['India','Singapore','United States','United Arab Emirates'].map(c=>`<option ${state.profile.country===c?'selected':''}>${c}</option>`).join('')}</select></label><label class="field">Time zone<select name="timezone">${['Asia/Kolkata','Asia/Singapore','America/New_York','Europe/London','UTC'].map(t=>`<option ${state.profile.timezone===t?'selected':''}>${t}</option>`).join('')}</select></label></div><div class="form-actions">${btn('Save Changes','submit-form','','primary','type="submit"')}</div><p class="dialog-note">Profile changes apply to this demo session.</p></form>`;
if(state.settingsTab==='organisation')return `<h2>Organisation</h2><p>Your company details and workspace identity.</p><form id="organisation-form"><div class="form-grid"><label class="field full">Company name<input name="company" value="${esc(state.profile.company)}" maxlength="120" required autocomplete="organization"></label><label class="field">Country<select name="country">${['India','Singapore','United States','United Arab Emirates'].map(c=>`<option ${state.organisation.country===c?'selected':''}>${c}</option>`).join('')}</select></label><label class="field">Business type<select name="type">${['Private Limited Company','Limited Liability Partnership','Other registered business'].map(t=>`<option ${state.organisation.type===t?'selected':''}>${t}</option>`).join('')}</select></label><label class="field full">Registered address<textarea name="address" maxlength="300">${esc(state.organisation.address)}</textarea></label></div><p class="note">Verified business workspace. Sample company information.</p><div class="form-actions">${btn('Save Changes','submit-form','','primary','type="submit"')}</div></form>`;
if(state.settingsTab==='notifications')return `<h2>Notifications</h2><p>Choose what you want to stay informed about.</p><form id="preferences-form">${[['email','Email notifications','Receive workspace activity updates by email.'],['settlements','Settlement updates','Completion, delays and actions that need your attention.'],['availability','Available to settle','Changes to how much you can settle right now.'],['weekly','Weekly summary','An overview of your week of settlements.']].map(([id,title,desc])=>`<label class="switch-row"><span>${title}<small>${desc}</small></span><input class="switch" type="checkbox" name="${id}" ${state.preferences[id]?'checked':''}></label>`).join('')}<div class="form-actions">${btn('Save Preferences','submit-form','','primary','type="submit"')}</div><p class="dialog-note">Preferences are saved on this device. No emails are sent by the demo.</p></form>`;
return `<h2>Security</h2><p>Visibility and control over your workspace access.</p><div class="switch-row"><span>Two-factor authentication<small>Add an extra layer of protection to your account.</small></span>${status('Enabled')}</div><div class="switch-row"><span>Workspace role<small>Access to settlements, beneficiaries and team settings.</small></span><strong>Administrator</strong></div><div class="switch-row"><span>Current session<small>This browser, demo workspace</small></span>${status('Active')}</div><p class="note">This is an interactive product demo. Account security and authentication services are not connected.</p><div class="form-actions">${btn('View Access Details','access-details','shield')}</div>`;}

function initials(name){return name.trim().split(/\s+/).map(n=>n[0]).slice(0,2).join('').toUpperCase();}
function routeFromHash(){const key=location.hash.replace(/^#\/?/,'').split('?')[0];return allRoutes.some(r=>r[0]===key)?key:'overview';}
function render(){closeSelects();state.route=routeFromHash();const renderer={overview,settlements,liquidity,beneficiaries,batches,reconciliation,developers,settings}[state.route];$('#main-nav').innerHTML=routes.map(([id,title,ico])=>`<a class="nav-link ${state.route===id?'active':''}" href="#/${id}" title="${title}" ${state.route===id?'aria-current="page"':''}>${icon(ico)}<span class="nav-label">${title}</span></a>`).join('');$('#workspace').className=state.route+'-page';$('#workspace').innerHTML=renderer();const slot=$('#live-strip');if(slot)mountStrip(slot,liveRecord());document.title=allRoutes.find(r=>r[0]===state.route)[1]+' · INRSettle';updateAccount();syncSelection();enhanceSelects($('#workspace'));state.updatedRecords.forEach(highlightRecord);state.updatedRecords.clear();}
function navigate(route){closeDialog();closeMenu();if(state.route===route){render();$('#workspace').focus({preventScroll:true});openSelectedDrawer();return;}location.hash='/'+route;}
function updateResults(){const el=$('#settlement-results');if(!el)return;const active=document.activeElement;let restore=null;if(active?.classList.contains('row-checkbox'))restore='.row-checkbox[data-id="'+active.dataset.id+'"]';else if(active?.id==='select-all')restore='#select-all';else if(active?.classList.contains('sort-button'))restore='.sort-button';el.innerHTML=settlementResults();syncSelection();if(restore)$(restore,el)?.focus({preventScroll:true});}
function updateAccount(){$('.account-copy strong').textContent=state.profile.name;$('.account-copy small').textContent=state.profile.company;$('.account-button .avatar').textContent=initials(state.profile.name);$('.account-button').setAttribute('aria-label',`Sample profile menu for ${state.profile.name}`);}
const detailInDrawer=()=>window.matchMedia('(max-width:1559px)').matches;
function syncSelection(){
  const rows=filteredRows().slice((state.page-1)*PAGE_SIZE,state.page*PAGE_SIZE);
  const checked=rows.filter(s=>state.checked.has(s.id)).length;
  const all=$('#select-all');
  if(all){all.indeterminate=checked>0&&checked<rows.length;all.setAttribute('aria-checked',all.indeterminate?'mixed':String(all.checked));}
}
function openSelectedDrawer(){
  if(!state.pendingDetail)return;
  const s=state.settlements.find(s=>s.id===state.pendingDetail);
  state.pendingDetail=null;
  if(s)highlightRecord(s.id);
  if(s&&detailInDrawer()){openDialog(`<h2 id="dialog-title" class="visually-hidden">${s.id} details</h2>${details(s)}`,'settlement-drawer');revealDetail($('#app-dialog'),true);}
}
function selectSettlement(id,fromOverview=false){
  const s=state.settlements.find(s=>s.id===id);if(!s)return;
  state.selected=id;
  if(fromOverview){
    state.filters={query:'',status:'',corridor:'',currency:'',start:'',end:''};state.checked.clear();state.attention='';
    state.page=pageForRecord(filteredRows(),id,PAGE_SIZE);state.pendingDetail=id;
    navigate('settlements');return;
  }
  closeDialog();
  $$('#settlement-results [data-row]').forEach(row=>{const selected=row.dataset.row===id;row.classList.toggle('selected',selected);if(selected)row.setAttribute('aria-current','true');else row.removeAttribute('aria-current');});
  if($('#settlement-details')){const container=$('#settlement-details'),enter=!container.firstElementChild;container.innerHTML=details(s);$('.settlements-layout').classList.remove('no-detail');if(!detailInDrawer())revealDetail(container,enter);}
  state.pendingDetail=id;openSelectedDrawer();
}
function rowActions(id){
  const s=state.settlements.find(s=>s.id===id);if(!s)return;
  openDialog(`<h2 id="dialog-title">${id}</h2><p class="dialog-description">${esc(s.name)}, ${s.from} to ${s.to}</p><div class="menu-list"><button data-action="open-settlement" data-id="${id}">${icon('wallet-cards')}View Settlement</button><button data-action="copy-id" data-id="${id}">${icon('copy')}Copy Settlement ID</button><button data-action="download-report" data-id="${id}">${icon('file')}${s.status==='Settled'?'View Receipt':'View Report'}</button><button data-action="create-similar" data-id="${id}">${icon('send')}Create Similar</button></div>`,'action-dialog');
}

let toastTimer,dialogReturnFocus;
function toast(message){clearTimeout(toastTimer);$('#toast').textContent=message;$('#toast').classList.add('visible');toastTimer=setTimeout(()=>$('#toast').classList.remove('visible'),4200);}
function download(filename,text,type='text/plain;charset=utf-8'){const blob=new Blob([text],{type});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
async function copy(text,message='Copied to clipboard.',button=null){try{await navigator.clipboard.writeText(text);copyFeedback(button,icon('check'));toast(message);}catch{download('inrsettle-copy.txt',text);toast('Clipboard unavailable. Text downloaded instead.');}}
function openDialog(content,cls=''){closeSelects();closeMenu();const dialog=$('#app-dialog'),wasOpen=dialog.open;if(!wasOpen)dialogReturnFocus=document.activeElement;dialog.className='dialog '+cls;$('#dialog-content').innerHTML=content;if(!dialog.open)dialog.showModal();dialog.scrollTop=0;document.body.classList.add('dialog-open');enhanceSelects(dialog);const autofocus=$('[autofocus]',dialog);if(autofocus)requestAnimationFrame(()=>{if(autofocus.isConnected)autofocus.focus();});else if(wasOpen){const title=$('#dialog-title',dialog);if(title){title.tabIndex=-1;title.focus({preventScroll:true});}}}
function closeDialog(){closeSelects();rememberWizard();const d=$('#app-dialog');if(d.open)d.close();document.body.classList.remove('dialog-open');}
function closeMenu(){document.body.classList.remove('navigation-open');$('#sidebar').classList.remove('open');$('.sidebar-scrim').hidden=true;$('.mobile-menu').setAttribute('aria-expanded','false');}
function openMenu(){document.body.classList.add('navigation-open');$('#sidebar').classList.add('open');$('.sidebar-scrim').hidden=false;$('.mobile-menu').setAttribute('aria-expanded','true');$('.sidebar-close').focus();}

function startWizard(source=null,preflight=false){
  const cp=state.beneficiaries.find(c=>c.name===source?.name)||state.beneficiaries[0];
  state.wizard={step:0,beneficiary:cp.id,from:source?.from||'INR',currency:source?.to||'USDC',amount:source?.send||2500000,reference:source?(source.reference+'-COPY').slice(0,50):'',preflight,createdId:null};
  renderWizard();
}
function quoteLabel(w){const q=routeQuote(w.amount,w.from,w.currency);if(!q)return 'Choose an available corridor';return w.from==='INR'?`1 ${w.currency} ≈ ${money(1/q.rate,'INR',2)}`:`1 ${w.from} ≈ ${money(q.rate,'INR',2)}`;}
function rememberWizard(changed=''){
  const form=$('#settlement-form');const w=state.wizard;if(!form||!w)return;
  w.beneficiary=form.elements.beneficiary.value;w.from=form.elements.from.value;
  let desired=form.elements.currency.value;
  if(changed==='beneficiary'){
    const cp=state.beneficiaries.find(c=>c.id===w.beneficiary);
    if(cp.currency==='INR'&&w.from==='INR')w.from='USDC';
    if(cp.currency!=='INR'&&w.from!=='INR')w.from='INR';
    form.elements.from.value=w.from;desired=cp.currency;
  }
  const choices=corridorOptions[w.from];
  w.currency=choices.includes(desired)?desired:choices[0];
  if(changed==='from'||changed==='beneficiary')form.elements.currency.innerHTML=choices.map(c=>`<option ${c===w.currency?'selected':''}>${c}</option>`).join('');
  w.reference=form.elements.reference.value;w.amount=Number(form.elements.amount.value);
  form.elements.amount.min=w.from==='INR'?'1000':'10';form.elements.amount.max=w.from==='INR'?'100000000':'1000000';
  form.elements.amount.setAttribute('aria-label',`Send amount in ${w.from}`);
  $('#send-symbol').textContent=currencySymbol(w.from);
  const q=routeQuote(w.amount,w.from,w.currency);
  $('#receive-estimate').textContent=q?money(q.receive,w.currency,2):'—';
  $('#quote-rate').textContent=quoteLabel(w);
  refreshSelect(form.elements.from);refreshSelect(form.elements.currency);refreshSelect(form.elements.beneficiary);
  if(['from','currency','beneficiary'].includes(changed))pulseRoute($('.transfer-composer',form));
}
function renderWizard(){
  const w=state.wizard,cp=state.beneficiaries.find(c=>c.id===w.beneficiary);
  const q=routeQuote(w.amount,w.from,w.currency),assessment=preflightAssessment(w,cp);let body='';
  if(w.step===0)body=`<form id="settlement-form">
    <label class="field">Beneficiary<select name="beneficiary" required>${state.beneficiaries.map(c=>`<option value="${c.id}" ${c.id===w.beneficiary?'selected':''}>${esc(c.name)} · ${esc(c.country)}</option>`).join('')}</select></label>
    <section class="transfer-composer" data-route-motion aria-label="Settlement amounts and route">
      <div class="transfer-leg"><label class="field">You send<select name="from">${Object.keys(corridorOptions).map(c=>`<option ${c===w.from?'selected':''}>${c}</option>`).join('')}</select></label><div class="transfer-input"><span id="send-symbol">${currencySymbol(w.from)}</span><input id="send-amount" type="number" name="amount" min="${w.from==='INR'?1000:10}" max="${w.from==='INR'?100000000:1000000}" step="0.01" value="${w.amount}" aria-label="Send amount in ${w.from}" required></div></div>
      <div class="transfer-leg"><label class="field">Beneficiary receives<select name="currency">${corridorOptions[w.from].map(c=>`<option ${c===w.currency?'selected':''}>${c}</option>`).join('')}</select></label><output id="receive-estimate" for="send-amount">${q?money(q.receive,w.currency,2):'—'}</output></div>
      ${transferStrip}
      <div class="transfer-rate"><span>Illustrative rate</span><span id="quote-rate">${quoteLabel(w)}</span></div>
    </section>
    <label class="field">Client reference<input name="reference" value="${esc(w.reference)}" placeholder="e.g. INV-2024-0624" maxlength="50" required></label>
    <div class="form-actions">${btn('Cancel','dialog-close')}${btn('Run Preflight','submit-form','arrow','primary','type="submit"')}</div><p class="dialog-note">Product preview. No funds will be moved.</p></form>`;
  if(w.step===1)body=`${routeSummary(w,assessment.ready)}${preflightMarkup(assessment,icon)}
    <div class="outcome ${assessment.ready?'':'outcome--review'}" role="status"><strong>${assessment.ready?'Ready to create settlement':cp?.status!=='Verified'?'Beneficiary review required':'Check settlement details'}</strong><p>${assessment.ready?'Review your reference and create the settlement.':cp?.status!=='Verified'?'Complete the beneficiary review to continue.':'Choose an available corridor and an amount within the allowed range.'}</p></div>
    <dl class="facts"><div><dt>Client reference</dt><dd class="value">${esc(w.reference)}</dd></div></dl>
    <div class="form-actions">${btn('Back','wizard-back','arrow-left')}${assessment.ready?btn('Create Settlement','wizard-confirm','check','primary'):cp?.status!=='Verified'?btn('Review Beneficiary','review-beneficiary','user','primary',`data-name="${esc(cp?.name)}"`):btn('Edit Details','wizard-back','arrow','primary')}</div><p class="dialog-note">Sample preflight and rate. No transfer is submitted.</p>`;
  if(w.step===2)body=`${routeSummary(w,true)}<div class="created"><strong>${w.createdId}</strong>${btn('Copy ID','copy-id','copy','',`data-id="${w.createdId}"`)}</div><dl class="facts"><div><dt>Current status</dt><dd>${status('Ready')}</dd></div></dl><div class="form-actions">${btn('View Settlement','wizard-view','arrow','primary')}</div><p class="dialog-note">Created in this demo session. No money has been sent.</p>`;
  openDialog(`<h2 id="dialog-title">${w.step===2?'Settlement created.':w.preflight?'Run a Preflight':'Create Settlement'}</h2><p class="dialog-description">${w.step===2?'Your settlement is saved and awaiting approval.':'Set the route. Check the details. Move with confidence.'}</p>${w.step<2?`<div class="stepper" role="list" aria-label="Settlement creation progress">${['Details','Preflight','Created'].map((label,index)=>`<div role="listitem" class="${index<w.step?'done':''}" ${index===w.step?'aria-current="step"':''}>${label}</div>`).join('')}</div>`:''}${body}`,'wizard-dialog');
  if(w.step===1&&assessment.ready)pulseRoute($('.transfer-summary',$('#app-dialog')));
}
function commitDemoSettlement(){
  const w=state.wizard;if(!w||w.createdId)return;
  const cp=state.beneficiaries.find(c=>c.id===w.beneficiary);const quote=routeQuote(w.amount,w.from,w.currency);
  if(!preflightAssessment(w,cp).ready||!quote)return;
  const last=Math.max(...state.settlements.map(s=>Number(s.id.split('-')[1])));w.createdId='STL-'+(last+1);
  state.settlements.unshift({id:w.createdId,date:'2024-06-24',time:'11:05',from:w.from,to:w.currency,name:cp.name,country:cp.country,send:w.amount,receive:quote.receive,status:'Ready',eta:'Awaiting approval',reference:w.reference});
  state.updatedRecords.add(w.createdId);state.attention='';state.selected=state.live=w.createdId;state.filters={query:'',status:'',corridor:'',currency:'',start:'2024-06-01',end:'2024-06-30'};state.page=1;state.checked.clear();w.step=2;render();renderWizard();
}

function beneficiaryForm(){openDialog(`<h2 id="dialog-title">Add Beneficiary</h2><p class="dialog-description">Create a beneficiary in your demo workspace.</p><form id="beneficiary-form"><div class="form-grid"><label class="field full">Business name<input name="name" placeholder="Registered company name" maxlength="100" required autofocus></label><label class="field">Country<select name="country">${['United States','Singapore','Germany','United Arab Emirates','India','France','United Kingdom'].map(c=>`<option>${c}</option>`).join('')}</select></label><label class="field">Receive currency<select name="currency">${['USDC','USDT','EURC','AED','INR'].map(c=>`<option>${c}</option>`).join('')}</select></label><label class="field full">Contact email<input name="email" type="email" placeholder="finance@company.com" maxlength="254" required></label></div><p class="note">New beneficiaries start in review. Details stay in this demo session.</p><div class="form-actions">${btn('Cancel','dialog-close','','','type="button"')}${btn('Add Beneficiary','submit-form','user-plus','primary','type="submit"')}</div></form>`);}
function viewBeneficiary(id){const c=state.beneficiaries.find(c=>c.id===id);if(!c)return;const recent=state.settlements.filter(s=>s.name===c.name);openDialog(`<h2 id="dialog-title">Beneficiary Details</h2><div class="profile-intro"><span class="monogram large" aria-hidden="true">${esc(initials(c.name))}</span><div><strong>${esc(c.name)}</strong><small>${c.id}, ${esc(c.country)}</small></div></div><ul class="facts"><li><span>Verification</span>${status(c.status)}</li><li><span>Receive currency</span><strong>${c.currency}</strong></li><li><span>Contact email</span><strong>${esc(c.email)}</strong></li><li><span>Settlements in workspace</span><strong>${recent.length}</strong></li></ul>${c.status!=='Verified'?`<p class="note">Verification is pending. In this demo, you can preview a completed review.</p>`:''}<div class="form-actions">${btn('Copy Details','copy-beneficiary','copy','',`data-id="${c.id}"`)}${c.status==='Verified'?btn('Create Settlement','pay-beneficiary','send','primary',`data-id="${c.id}"`):btn('Preview Verified State','verify-beneficiary','shield','primary',`data-id="${c.id}"`)}</div>`);}
function showDateRange(){openDialog(`<h2 id="dialog-title">Settlement Period</h2><p class="dialog-description">Choose a date range for your settlement view.</p><div class="date-presets"><button class="quiet" data-action="date-preset" data-period="month">June 2024</button><button class="quiet" data-action="date-preset" data-period="week">Jun 18–24</button><button class="quiet" data-action="date-preset" data-period="all">All dates</button></div><form id="date-form"><div class="form-grid"><label class="field">From<input type="date" name="start" value="${state.filters.start}"></label><label class="field">To<input type="date" name="end" value="${state.filters.end}"></label></div><p class="form-error" id="date-error" role="alert"></p><div class="form-actions">${btn('Cancel','dialog-close','','','type="button"')}${btn('Apply Range','submit-form','check','primary','type="submit"')}</div></form>`);}
function showSearch(){openDialog(`<h2 id="dialog-title" class="visually-hidden">Search workspace</h2><div class="command-heading">${icon('search')}<input id="command-search" autocomplete="off" placeholder="Search your workspace…" aria-label="Search workspace" autofocus></div><div class="command-results" id="command-results">${commandResults('')}</div><p class="command-hint">Use ↑ and ↓ to move, Enter to open, Esc to close.</p>`,'command-dialog');}
function commandResults(query){const q=query.toLowerCase().trim();const r=routes.filter(v=>v[1].toLowerCase().includes(q));const s=state.settlements.filter(s=>[s.id,s.name,s.from,s.to,s.reference].join(' ').toLowerCase().includes(q)).slice(0,5);const c=q?state.beneficiaries.filter(c=>[c.name,c.country].join(' ').toLowerCase().includes(q)).slice(0,3):[];let html='';if(r.length)html+=`<p class="command-label">Workspace</p>${r.map(([id,title,ico])=>`<button class="command-result" data-action="navigate" data-route="${id}">${icon(ico)}<strong>${title}</strong><span>Open ${icon('arrow')}</span></button>`).join('')}`;if(s.length)html+=`<p class="command-label">Settlements</p>${s.map(s=>`<button class="command-result" data-action="search-settlement" data-id="${s.id}">${icon('file')}<span><strong>${s.id}</strong><small>${esc(s.name)}, ${s.from} to ${s.to}</small></span><span>${money(s.send,s.from)}</span></button>`).join('')}`;if(c.length)html+=`<p class="command-label">Beneficiaries</p>${c.map(c=>`<button class="command-result" data-action="beneficiary" data-id="${c.id}">${icon('users')}<span><strong>${esc(c.name)}</strong><small>${esc(c.country)}</small></span><span>${c.currency}</span></button>`).join('')}`;return html||`<div class="empty-state">${icon('search')}<strong>No results found</strong><p>Search a settlement ID, company, currency or workspace section.</p></div>`;}
function showNotifications(){openDialog(`<h2 id="dialog-title">Notifications</h2><p class="dialog-description">Your latest settlement activity.</p>${[['Settled','Settlement completed','STL-784521, ₹ 25,00,000 delivered to TechFlow Inc.','12 minutes ago'],['Action required','Beneficiary needs attention','Al Noor Trading is waiting for a verification review.','1 hour ago'],['Available','Available to settle updated','More is available to settle right now.','2 hours ago']].map(([kind,title,description,time])=>`<div class="notice"><strong class="state state--${kind.toLowerCase().replaceAll(' ','-')}"><i aria-hidden="true"></i>${title}</strong><p>${description}</p><small>${time}</small></div>`).join('')}<div class="form-actions">${btn('Mark All as Read','mark-read','check','primary')}</div>`);}
function showAccount(){openDialog(`<h2 id="dialog-title">Preview access</h2><p class="dialog-description">You’re exploring a workspace with sample data.</p><div class="menu-list"><div class="profile-intro"><span class="avatar">${esc(initials(state.profile.name))}</span><div><strong>${esc(state.profile.name)}</strong><small>${esc(state.profile.email)}</small></div></div><button data-action="navigate" data-route="settings">${icon('user')}Sample profile</button><button data-action="organisation">${icon('building')}${esc(state.profile.company)}</button><a href="/">${icon('arrow-left')}Back to INRSettle website</a><button data-action="close-preview" class="close-preview-button">${icon('lock')}<span class="preview-close-label">Close preview access</span></button></div><p class="dialog-note">Closing access locks this preview on this browser.</p>`);}

async function closePreviewAccess(button) {
  if (button.disabled) return;
  const label = $('.preview-close-label', button);
  button.disabled = true;
  button.setAttribute('aria-busy', 'true');
  if (label) label.textContent = 'Closing access…';
  let navigating = false;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch('/app/session', {
      cache: 'no-store', credentials: 'same-origin', headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (response.status === 401) {
      navigating = true;
      location.assign('/app/sign-in');
      return;
    }
    if (!response.ok) throw new Error('Preview access unavailable');
    const session = await response.json();
    if (typeof session.csrf !== 'string' || !session.csrf || session.csrf.length > 2048)
      throw new Error('Preview access could not be confirmed');
    const form = document.createElement('form');
    form.method = 'POST';
    form.action = '/app/sign-out';
    form.hidden = true;
    const csrf = document.createElement('input');
    csrf.type = 'hidden';
    csrf.name = 'csrf';
    csrf.value = session.csrf;
    form.append(csrf);
    document.body.append(form);
    navigating = true;
    HTMLFormElement.prototype.submit.call(form);
  } catch {
    closeDialog();
    toast('Could not close preview access. Please try again.');
  } finally {
    clearTimeout(timeout);
    if (!navigating) {
      button.disabled = false;
      button.removeAttribute('aria-busy');
      if (label) label.textContent = 'Close preview access';
    }
  }
}
function showTrack(){openDialog(`<h2 id="dialog-title">Track Finality</h2><p class="dialog-description">Find a settlement and follow its complete timeline.</p><form id="track-form"><label class="field">Settlement ID<input name="id" placeholder="STL-784521" value="${state.selected||''}" list="settlement-ids" required autofocus maxlength="30"></label><datalist id="settlement-ids">${state.settlements.map(s=>`<option value="${s.id}">${esc(s.name)}</option>`).join('')}</datalist><p class="form-error" id="track-error" role="alert"></p><div class="form-actions">${btn('Track Settlement','submit-form','activity','primary','type="submit"')}</div></form>`);}
function showTransaction(id){const s=state.settlements.find(s=>s.id===id);if(!s)return;openDialog(`<h2 id="dialog-title">Transaction Record</h2><p class="dialog-description">A unified view of the settlement’s execution and finality.</p><ul class="facts"><li><span>Settlement</span><strong>${s.id}</strong></li><li><span>Network</span><strong>${settlementNetwork(s).name}</strong></li><li><span>Route</span><strong>${s.from} → ${s.to}</strong></li><li><span>Amount</span><strong>${money(s.receive,s.to)} ${s.to}</strong></li><li><span>Execution status</span>${status(s.status)}</li><li><span>Reference</span><strong>${esc(s.reference)}</strong></li></ul><p class="note">This is a sample transaction. No blockchain transaction was broadcast and no external explorer record exists.</p><div class="form-actions">${btn(s.status==='Settled'?'View Receipt':'View Report','download-report','file','primary',`data-id="${s.id}"`)}</div>`);}
function showCorridors(){openDialog(`<h2 id="dialog-title">Connected Corridors</h2><p class="dialog-description">Explore the routes featured in this workspace.</p><ul class="facts">${[['USDC','United States, multi-chain'],['USDT','Singapore, multi-chain'],['EURC','Europe, Ethereum'],['AED','United Arab Emirates, bank payout']].map(([currency,country])=>`<li><span>${pair({from:'INR',to:currency})}<small>${country}</small></span>${link('Create','corridor-create',`data-currency="${currency}" aria-label="Create an INR to ${currency} settlement"`)}</li>`).join('')}</ul><p class="dialog-note">Sample routes and timing for this visual demo.</p>`);}
function showSupport(){openDialog(`<h2 id="dialog-title">How can we help?</h2><p class="dialog-description">Prepare a message for the INRSettle team.</p><form id="support-form"><div class="form-grid"><label class="field full">Topic<select name="topic"><option>Settlement assistance</option><option>Available to settle</option><option>Beneficiary verification</option><option>Integration support</option></select></label><label class="field full">Your message<textarea name="message" placeholder="Tell us what you need help with…" maxlength="2000" required autofocus></textarea></label></div><div class="form-actions">${btn('Download Support Brief','submit-form','download','primary','type="submit"')}</div><p class="dialog-note">Your brief downloads locally so you can share it with your team. It is not sent automatically.</p></form>`);}
function liquidityForm(mode){const transfer=mode==='rebalance';openDialog(`<h2 id="dialog-title">${transfer?'Rebalance Liquidity':'Add Liquidity'}</h2><p class="dialog-description">${transfer?'Preview an allocation between your treasury assets.':'Prepare a treasury replenishment in your demo workspace.'}</p><form id="liquidity-form" data-mode="${mode}"><div class="form-grid"><label class="field">${transfer?'From asset':'Asset'}<select name="asset">${balances.map(b=>`<option>${b.currency}</option>`).join('')}</select></label><label class="field">${transfer?'To asset':'Funding source'}<select name="destination">${transfer?['USDT','USDC','EURC','INR'].map(c=>`<option>${c}</option>`).join(''):'<option>Primary bank account</option><option>External treasury wallet</option>'}</select></label><label class="field full">Amount (USD equivalent)<input type="number" name="amount" min="100" max="5952000" step="0.01" value="100000" required></label></div><p class="form-error" id="liquidity-error" role="alert"></p><div class="form-actions">${btn('Cancel','dialog-close','','','type="button"')}${btn('Preview Allocation','submit-form','arrow','primary','type="submit"')}</div></form><p class="dialog-note">This is an allocation preview. Balances and funds remain unchanged.</p>`);}
function showTreasuryRules(){openDialog(`<h2 id="dialog-title">Treasury Rules</h2><p class="dialog-description">Set reserve thresholds for the demo workspace.</p><form id="treasury-form"><div class="form-grid"><label class="field">Minimum reserve (USD)<input name="reserve" type="number" value="${state.treasury.reserve}" min="10000" max="12400000" step="1000" required></label><label class="field">Replenishment target (USD)<input name="target" type="number" value="${state.treasury.target}" min="10000" max="12400000" step="1000" required></label></div><label class="switch-row"><span>Automatic replenishment<small>Show an alert when available funds fall below reserve.</small></span><input class="switch" type="checkbox" name="auto" ${state.treasury.auto?'checked':''}></label><p class="form-error" id="treasury-error" role="alert"></p><div class="form-actions">${btn('Save Demo Rules','submit-form','check','primary','type="submit"')}</div></form>`);}
function webhook(event='settlement.completed'){const payload={id:'evt_demo_0624',type:event,created_at:'2024-06-24T11:02:00Z',data:{settlement_id:'STL-784521',status:event.split('.')[1],source_currency:'INR',destination_currency:'USDC',reference:'TFI-2024-0624'},livemode:false};const json=JSON.stringify(payload,null,2);openDialog(`<h2 id="dialog-title">Webhook Payload</h2><p class="dialog-description">Sample event: ${esc(event)}</p><div class="code"><pre tabindex="0"><code>${codeText(json)}</code></pre></div><div class="form-actions">${btn('Copy JSON','copy-webhook','copy','primary',`data-event="${esc(event)}"`)}</div>`);return json;}
function showReceipt(id){
  const record=state.settlements.find(s=>s.id===id);if(!record)return;
  state.recordView=receiptModel(record,state.profile.company);
  const model=state.recordView;
  openDialog(`<div class="receipt-toolbar"><p>${esc(model.title)}<small>${esc(record.id)}</small></p><div>${btn('Download HTML','receipt-download','download')}${btn('Print / Save PDF','receipt-print','file','primary')}<button type="button" class="icon-button" data-action="dialog-close" aria-label="Close document">${icon('x')}</button></div></div><div class="receipt-canvas">${recordMarkup(model)}</div><div class="receipt-after">${btn('Back to settlement','receipt-back','arrow-left','',`data-id="${esc(record.id)}"`)}${btn('Export CSV','receipt-csv','download','',`data-id="${esc(record.id)}"`)}</div>`,'receipt-dialog');
}
async function downloadReceipt(button){
  const model=state.recordView;if(!model||button.disabled)return;
  button.disabled=true;button.setAttribute('aria-busy','true');
  try{const html=await recordDocument(model);download(`${model.number}-sample.html`,html,'text/html;charset=utf-8');toast('Branded document downloaded. Open it to print or save as PDF.');}
  catch{toast('Could not prepare the download. You can still use Print / Save PDF.');}
  finally{button.disabled=false;button.removeAttribute('aria-busy');}
}

document.addEventListener('click',event=>{const target=event.target.closest('button,a');if(!target){const row=event.target.closest('[data-row]');if(row&&!event.target.closest('input'))selectSettlement(row.dataset.row,state.route==='overview');return;}const action=target.dataset.action;if(target.closest('#main-nav')){closeMenu();return;}if(!action||action==='submit-form')return;if(target.tagName==='BUTTON'&&target.closest('form'))event.preventDefault();
  if(action==='navigate')return navigate(target.dataset.route);
  if(allRoutes.some(r=>r[0]===action))return navigate(action);
  if(action==='menu')return openMenu();
  if(action==='menu-close')return closeMenu();
  if(action==='dialog-close')return closeDialog();
  if(action==='search')return showSearch();
  if(action==='notifications')return showNotifications();
  if(action==='account')return showAccount();
  if(action==='close-preview')return closePreviewAccess(target);
  if(action==='support')return showSupport();
  if(action==='create')return startWizard();
  if(action==='preflight')return startWizard(null,true);
  if(action==='track')return showTrack();
  if(action==='corridors')return showCorridors();
  if(action==='add-beneficiary')return beneficiaryForm();
  if(action==='open-settlement'||action==='search-settlement'){closeDialog();if(action==='search-settlement'){state.filters={query:'',status:'',corridor:'',currency:'',start:'',end:''};state.page=1;}return selectSettlement(target.dataset.id,true);}
  if(action==='select-settlement')return selectSettlement(target.dataset.id);
  if(action==='row-actions')return rowActions(target.dataset.id);
  if(action==='clear-selection'){state.checked.clear();return updateResults();}
  if(action==='close-detail'){if($('#app-dialog').open)return closeDialog();state.selected=null;$('#settlement-details').innerHTML='';$('.settlements-layout').classList.add('no-detail');updateResults();return;}
  if(action==='sort'){state.sort=state.sort==='desc'?'asc':'desc';return updateResults();}
  if(action==='page-prev'){state.page=Math.max(1,state.page-1);return updateResults();}
  if(action==='page-next'){state.page++;return updateResults();}
  if(action==='page'){state.page=Number(target.dataset.page);return updateResults();}
  if(action==='clear-filters'){state.attention='';state.filters={query:'',status:'',corridor:'',currency:'',start:'',end:''};state.page=1;state.checked.clear();return render();}
  if(action==='attention-open'){state.attention=target.dataset.key;state.filters={query:'',status:'',corridor:'',currency:'',start:'',end:''};state.page=1;state.checked.clear();state.selected=null;return navigate('settlements');}
  if(action==='review-attention'){state.filters={query:'',status:'Action required',corridor:'',currency:'',start:'',end:''};state.page=1;return navigate('settlements');}
  if(action==='import-batch')return openDialog(`<h2 id="dialog-title">Import a batch</h2><p class="dialog-description">A CSV of settlements, validated row by row. Rows that fail validation are listed back to you and the rest of the batch still goes ahead \u2014 an incomplete row never blocks a valid one.</p><p class="dialog-note">CSV import is not connected in this demo.</p><div class="form-actions">${btn('Close','dialog-close','','primary','type="button"')}</div>`);
  if(action==='date-range')return showDateRange();
  if(action==='date-preset'){const period=target.dataset.period;$('[name=start]',$('#date-form')).value=period==='month'?'2024-06-01':period==='week'?'2024-06-18':'';$('[name=end]',$('#date-form')).value=period==='month'?'2024-06-30':period==='week'?'2024-06-24':'';return;}
  if(action==='export'){const rows=state.checked.size?state.settlements.filter(s=>state.checked.has(s.id)):filteredRows();if(!rows.length)return toast('No settlements to export.');download('INRSettle-settlements-demo.csv',csv(rows),'text/csv;charset=utf-8');return toast(`${rows.length} settlement records exported.`);}
  if(action==='download-report'||action==='view-receipt')return showReceipt(target.dataset.id);
  if(action==='receipt-download')return downloadReceipt(target);
  if(action==='receipt-print'){if($('#app-dialog').classList.contains('receipt-dialog'))window.print();return;}
  if(action==='receipt-back')return selectSettlement(target.dataset.id,state.route!=='settlements');
  if(action==='receipt-csv'){if(state.recordView)download(state.recordView.number+'-sample.csv',csv([state.recordView.record]),'text/csv;charset=utf-8');return;}
  if(action==='attention-filter'){state.attention=state.attention===target.dataset.key?'':target.dataset.key;state.filters={query:'',status:'',corridor:'',currency:'',start:'',end:''};state.page=1;state.checked.clear();state.selected=null;render();$(`[data-action="attention-filter"][data-key="${target.dataset.key}"]`)?.focus({preventScroll:true});return;}
  if(action==='attention-clear'){state.attention='';state.page=1;render();$('#settlement-search')?.focus({preventScroll:true});return;}
  if(action==='copy-id')return copy(target.dataset.id,'Settlement ID copied.',target);
  if(action==='copy-reference')return copy(target.dataset.reference,'Reference copied.',target);
  if(action==='create-similar')return startWizard(state.settlements.find(s=>s.id===target.dataset.id));
  if(action==='wizard-back'){state.wizard.step=0;return renderWizard();}
  if(action==='wizard-confirm')return commitDemoSettlement();
  if(action==='wizard-view')return selectSettlement(state.wizard.createdId,true);
  if(action==='transaction')return showTransaction(target.dataset.id);
  if(action==='beneficiary')return viewBeneficiary(target.dataset.id);
  if(action==='review-beneficiary'){rememberWizard();const c=state.beneficiaries.find(c=>c.name===target.dataset.name);if(c){if(state.wizard?.step===1&&state.wizard.beneficiary===c.id)state.wizard.resumeAfterReview=true;return viewBeneficiary(c.id);}return;}
  if(action==='copy-beneficiary'){const c=state.beneficiaries.find(c=>c.id===target.dataset.id);return copy(`${c.name}\n${c.country}\n${c.currency}\n${c.email}\n${c.id}`,'Beneficiary details copied.');}
  if(action==='pay-beneficiary'){const c=state.beneficiaries.find(c=>c.id===target.dataset.id);startWizard();state.wizard.beneficiary=c.id;state.wizard.from=c.currency==='INR'?'USDC':'INR';state.wizard.currency=c.currency;state.wizard.amount=c.currency==='INR'?25000:2500000;return renderWizard();}
  if(action==='verify-beneficiary'){const c=state.beneficiaries.find(c=>c.id===target.dataset.id);c.status='Verified';state.settlements.filter(s=>s.name===c.name&&s.status==='Action required').forEach(s=>{s.status='Ready';s.eta='Awaiting approval';state.updatedRecords.add(s.id);});render();if(state.wizard?.resumeAfterReview&&state.wizard.beneficiary===c.id){state.wizard.resumeAfterReview=false;renderWizard();return toast('Beneficiary reviewed. Your settlement details are preserved.');}viewBeneficiary(c.id);return toast('Verified state enabled for this demo session.');}
  if(action==='export-beneficiaries'){const rows=[['ID','Name','Country','Currency','Verification','Email'],...state.beneficiaries.map(c=>[c.id,c.name,c.country,c.currency,c.status,c.email])];download('INRSettle-beneficiaries-demo.csv',rows.map(r=>r.map(v=>'"'+String(v).replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n'),'text/csv;charset=utf-8');return toast('Beneficiary directory exported.');}
  if(action==='reconcile-tab'){state.reconcileTab=target.dataset.tab;render();requestAnimationFrame(()=>$(`#tab-${state.reconcileTab}`).focus());return;}
  if(action==='reports'){state.reconcileTab='reports';return navigate('reconciliation');}
  if(action==='reconciliation-report'){download('INRSettle-reconciliation-demo.csv',csv(state.settlements.filter(s=>s.status==='Settled')),'text/csv;charset=utf-8');return toast('Reconciliation report downloaded.');}
  if(action==='all-settlements-report'){download('INRSettle-monthly-summary-demo.csv',csv(state.settlements),'text/csv;charset=utf-8');return toast('Monthly settlement summary downloaded.');}
  if(action==='audit-report'){const events=state.settlements.flatMap(s=>settlementTimeline(s).filter(e=>e.at).map(e=>[s.id,e.at,e.title,e.phase,e.note]));events.sort((a,b)=>b[1].localeCompare(a[1]));download('INRSettle-audit-trail-demo.csv',csvRows(['Settlement ID','Timestamp','Event','State','Details'],events),'text/csv;charset=utf-8');return toast('Audit trail exported.');}
  if(action==='liquidity-report'){download('INRSettle-treasury-demo.csv','Asset,USD Equivalent,Allocation,Network\r\n'+balances.map(b=>`${b.currency},${b.amount},${b.share}%,${b.network}`).join('\r\n'),'text/csv;charset=utf-8');return toast('Treasury report downloaded.');}
  if(action==='add-liquidity'||action==='rebalance')return liquidityForm(action);
  if(action==='treasury-rules')return showTreasuryRules();
  if(action==='chart-day'){$$('.bar').forEach(b=>b.classList.toggle('active',b===target));return;}
  if(action==='settings-tab'){state.settingsTab=target.dataset.tab;return render();}
  if(action==='organisation'){state.settingsTab='organisation';return navigate('settings');}
  if(action==='copy-api')return copy(apiExample,'Integration example copied.',target);
  if(action==='webhook')return webhook(target.dataset.event||'settlement.completed');
  if(action==='copy-webhook'){const json=webhook(target.dataset.event);return copy(json,'Webhook payload copied.');}
  if(action==='mark-read'){state.notificationsRead=true;$('.notification-button i').hidden=true;$('.notification-button').setAttribute('aria-label','Notifications, all read');closeDialog();return toast('All notifications marked as read.');}
  if(action==='corridor-create'){startWizard();state.wizard.currency=target.dataset.currency;return renderWizard();}
  if(action==='system-status')return openDialog(`<h2 id="dialog-title">Workspace Status</h2><p class="dialog-description">System status as shown in the sample workspace.</p><ul class="facts">${['Settlement engine','Settlement routing','Compliance checks','Settlement records'].map(v=>`<li><span>${v}</span>${status('Operational')}</li>`).join('')}</ul><p class="dialog-note">Illustrative status. Live services are not monitored by this demo.</p>`);
  if(action==='access-details')return openDialog(`<h2 id="dialog-title">Workspace Access</h2><p class="dialog-description">${esc(state.profile.name)}, Administrator</p><ul class="facts">${['Create and view settlements','See what you can settle','Review beneficiaries','View settlement receipts','Manage workspace settings'].map(v=>`<li><span>${v}</span>${icon('check-circle')}</li>`).join('')}</ul><p class="dialog-note">Illustrative permissions for this visual demo.</p>`);
});

document.addEventListener('input',event=>{const el=event.target;if(el.id==='settlement-search'){state.filters.query=el.value;state.page=1;state.checked.clear();updateResults();}if(el.id==='beneficiary-search'){state.cpQuery=el.value;$('#beneficiary-results').innerHTML=beneficiaryResults();}if(el.id==='command-search')$('#command-results').innerHTML=commandResults(el.value);if(el.closest('#settlement-form'))rememberWizard(el.name);});
document.addEventListener('change',event=>{const el=event.target;if(el.closest('#settlement-form'))rememberWizard(el.name);const filterKeys={'status-filter':'status','corridor-filter':'corridor','currency-filter':'currency'};if(filterKeys[el.id]){state.filters[filterKeys[el.id]]=el.value;if(el.id==='status-filter'){state.attention='';$('#attention-region').innerHTML=attentionPanel();}state.page=1;state.checked.clear();return updateResults();}if(el.classList.contains('row-checkbox')){if(el.checked)state.checked.add(el.dataset.id);else state.checked.delete(el.dataset.id);updateResults();return;}if(el.id==='select-all'){const rows=filteredRows().slice((state.page-1)*PAGE_SIZE,state.page*PAGE_SIZE);rows.forEach(s=>el.checked?state.checked.add(s.id):state.checked.delete(s.id));updateResults();return;}if(el.dataset.preference==='topup'){state.treasury.auto=el.checked;toast(el.checked?'Automatic top-up enabled in demo.':'Automatic top-up paused in demo.');}});

document.addEventListener('submit',event=>{const form=event.target;if(!form.id)return;event.preventDefault();for(const input of $$('input[required],textarea[required]',form)){if(['text','email','textarea'].includes(input.type)&&!input.value.trim()){input.setCustomValidity('Please enter a value.');input.addEventListener('input',()=>input.setCustomValidity(''),{once:true});}}if(!form.reportValidity())return;const data=new FormData(form);
  if(form.id==='settlement-form'){rememberWizard();const w=state.wizard;w.reference=data.get('reference').trim();if(!w.reference){form.elements.reference.setCustomValidity('Enter a reference.');form.elements.reference.reportValidity();form.elements.reference.addEventListener('input',()=>form.elements.reference.setCustomValidity(''),{once:true});return;}w.step=1;return renderWizard();}
  if(form.id==='beneficiary-form'){const name=data.get('name').trim();if(!name)return;const id='BEN-'+(1001+state.beneficiaries.length);state.beneficiaries.push({id,name,country:data.get('country'),currency:data.get('currency'),email:data.get('email').trim(),status:'Needs review'});closeDialog();render();toast(`${name} added to your demo network.`);return viewBeneficiary(id);}
  if(form.id==='date-form'){const start=data.get('start'),end=data.get('end');if(start&&end&&start>end){$('#date-error').textContent='The end date must be on or after the start date.';return;}state.filters.start=start;state.filters.end=end;state.page=1;state.checked.clear();closeDialog();return render();}
  if(form.id==='track-form'){const id=data.get('id').trim().toUpperCase();const s=state.settlements.find(s=>s.id===id);if(!s){$('#track-error').textContent='We could not find this settlement. Try one of the sample IDs.';return;}closeDialog();return selectSettlement(id,true);}
  if(form.id==='profile-form'){state.profile={...state.profile,name:data.get('name').trim(),email:data.get('email').trim(),country:data.get('country'),timezone:data.get('timezone')};render();return toast('Profile updated for this demo session.');}
  if(form.id==='organisation-form'){state.profile.company=data.get('company').trim();state.organisation={country:data.get('country'),type:data.get('type'),address:data.get('address').trim()};render();return toast('Organisation details updated for this demo session.');}
  if(form.id==='preferences-form'){Object.keys(state.preferences).forEach(k=>state.preferences[k]=data.has(k));try{localStorage.setItem('inrsettle-demo-notifications',JSON.stringify(state.preferences));toast('Notification preferences saved on this device.');}catch{toast('Preferences applied for this session. Device storage is unavailable.');}return;}
  if(form.id==='support-form'){download('INRSettle-support-brief.txt',`INRSettle · Support brief\n\nFrom: ${state.profile.name}\nCompany: ${state.profile.company}\nTopic: ${data.get('topic')}\n\n${data.get('message').trim()}`);closeDialog();return toast('Support brief downloaded. Share it with your INRSettle contact.');}
  if(form.id==='liquidity-form'){const mode=form.dataset.mode;const asset=data.get('asset');const destination=data.get('destination');const amount=Number(data.get('amount'));const available=balances.find(b=>b.currency===asset).amount;if(mode==='rebalance'&&asset===destination){$('#liquidity-error').textContent='Choose a different destination asset.';return;}if(mode==='rebalance'&&amount>available){$('#liquidity-error').textContent='The amount exceeds the available source balance.';return;}return openDialog(`<h2 id="dialog-title">Allocation Preview</h2><p class="dialog-description">Review your proposed treasury allocation.</p><ul class="facts"><li><span>Operation</span><strong>${mode==='rebalance'?'Rebalance':'Replenishment'}</strong></li><li><span>Asset</span><strong>${asset}</strong></li><li><span>${mode==='rebalance'?'Destination':'Funding source'}</span><strong>${esc(destination)}</strong></li><li><span>USD equivalent</span><strong>${money(amount,'USD',2)}</strong></li><li><span>Estimated availability</span><strong>3–6 hours</strong></li></ul><p class="note">Preview complete. No funds have been moved or reserved.</p><div class="form-actions">${btn('Done','dialog-close','check','primary')}</div>`);}
  if(form.id==='treasury-form'){if(Number(data.get('target'))<Number(data.get('reserve'))){$('#treasury-error').textContent='The replenishment target must be at least the minimum reserve.';return;}state.treasury={reserve:Number(data.get('reserve')),target:Number(data.get('target')),auto:data.has('auto')};closeDialog();render();return toast('Treasury rules saved for this demo session.');}
});

document.addEventListener('keydown',event=>{if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'){event.preventDefault();return showSearch();}if(event.key==='Escape'){if($('#sidebar').classList.contains('open')){closeMenu();$('.mobile-menu').focus();}return;}if($('#app-dialog').open&&$('#app-dialog').classList.contains('command-dialog')){const results=$$('.command-result',$('#command-results'));const active=results.indexOf(document.activeElement);if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();const index=event.key==='ArrowDown'?(active+1)%results.length:(active<=0?results.length-1:active-1);results[index]?.focus();}if(event.key==='Enter'&&event.target.id==='command-search'){event.preventDefault();results[0]?.click();}return;}const tab=event.target.closest('[role=tab]');if(tab&&['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){event.preventDefault();const tabs=$$('[role=tab]',tab.parentElement);let i=tabs.indexOf(tab);i=event.key==='Home'?0:event.key==='End'?tabs.length-1:(i+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;tabs[i].click();}if(event.key==='Tab'&&$('#sidebar').classList.contains('open')){const items=$$('a,button',$('#sidebar')).filter(el=>!el.disabled);const first=items[0],last=items[items.length-1];if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}}});
$('#app-dialog').addEventListener('close',()=>{if($('#app-dialog').open)return;closeSelects();rememberWizard();document.body.classList.remove('dialog-open');if(document.activeElement===document.body){const returnTo=dialogReturnFocus?.isConnected?dialogReturnFocus:$('#workspace');returnTo.focus({preventScroll:true});}});
$('#app-dialog').addEventListener('click',event=>{if(event.target===$('#app-dialog')){const r=event.target.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)closeDialog();}});
window.addEventListener('hashchange',()=>{render();window.scrollTo({top:0,behavior:'instant'});$('#workspace').focus({preventScroll:true});openSelectedDrawer();});
window.matchMedia('(min-width:56.01rem)').addEventListener('change',e=>{if(e.matches)closeMenu();});
window.addEventListener('pageshow',()=>{const button=$('[data-action="close-preview"]');if(button){button.disabled=false;button.removeAttribute('aria-busy');const label=$('.preview-close-label',button);if(label)label.textContent='Close preview access';}});
try{const prefs=JSON.parse(localStorage.getItem('inrsettle-demo-notifications')||'null');if(prefs&&typeof prefs==='object')Object.keys(state.preferences).forEach(k=>{if(typeof prefs[k]==='boolean')state.preferences[k]=prefs[k];});}catch{}
$$('[data-icon]').forEach(el=>el.outerHTML=icon(el.dataset.icon));
$('.sidebar-close').innerHTML=icon('x');
render();

// Passing over a record does nothing; resting on it, or reaching it with the keyboard, does.
let resting=0;
document.addEventListener('pointerover',event=>{clearTimeout(resting);const row=event.pointerType==='mouse'&&event.target.closest('.recent [data-row]');if(row)resting=setTimeout(()=>bringToStrip(row.dataset.row),140);});
document.addEventListener('focusin',event=>{const row=event.target.closest('.recent [data-row]');if(row&&event.target.matches(':focus-visible'))bringToStrip(row.dataset.row);});
