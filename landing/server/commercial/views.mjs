import { allCurrencies, audiences, commercialBrief, directions, industries, integrations, timelines, useCases } from '../../public/commercial-model.js';
import { volumes } from '../../public/settlement-planner.js';
import { channels, entries, introductions, readiness, stages, transitions } from './input.mjs';
import { escape } from './http.mjs';

const e = escape;
const date = value => new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeZone: 'Asia/Kolkata' }).format(new Date(value));
const money = minor => {
  const value = BigInt(minor);
  return `${value / 100n}.${String(value % 100n).padStart(2, '0')}`;
};
const inr = minor => `₹${BigInt(minor) / 100n === 0n ? '0' : new Intl.NumberFormat('en-IN').format(BigInt(minor) / 100n)}.${String(BigInt(minor) % 100n).padStart(2, '0')}`;
const options = (list, selected) => Object.entries(list).map(([v, label]) => `<option value="${e(v)}"${v === selected ? ' selected' : ''}>${e(label)}</option>`).join('');
const details = (entries, name = '') => `<dl class="control-details ${name}">${entries.map(([name, value]) => `<div><dt>${e(name)}</dt><dd>${e(value || '—')}</dd></div>`).join('')}</dl>`;
const link = (label, href) => `<a href="${e(href)}">${e(label)}</a>`;
const messages = {
  saved: 'Opportunity updated.', removed: 'Opportunity and its audit records were erased.', maintained: 'Retention maintenance completed.',
  stale: 'Someone updated this record. Review the current details and try again.', invalid_transition: 'Choose a permitted status change.',
  introduction_blocked: 'The introduction requires current permission and a qualified opportunity. A recorded introduction also requires the approved operating pathway.',
  evidence_required: 'Add a new verification or accounting reference for this change.', activation_required: 'Record completed activity or revenue against an activated opportunity.',
  invalid: 'Check the form values, confirmation and date.',
};

export function layout(title, body, token) {
  return `<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow, nosnippet"><title>${e(title)} | INRSettle</title><link rel="icon" href="/assets/inrsettle-favicon.svg"><link rel="stylesheet" href="/system.css"><link rel="stylesheet" href="/control.css"></head><body class="control"><a class="skip-link" href="#main">Skip to content</a><header class="control-header"><a href="${token ? '/control' : '/'}"><img src="/assets/inrsettle-wordmark.svg" alt="INRSettle" width="923" height="84"></a>${token ? `<form action="/control" method="post"><input type="hidden" name="csrf" value="${e(token)}"><button class="control-quiet" name="action" value="logout">Sign out</button></form>` : ''}</header><main id="main">${body}</main></body></html>`;
}
// The stage as a length of strip: steel until it is qualified, saffron while terms are agreed, teal once active.
const stage = id => `<span class="control-stage control-stage--${e(id)}"><i aria-hidden="true"></i>${e(stages[id])}</span>`;
export const login = (message = '') => layout('Commercial control center', `<div class="control-entry"><h1>Commercial control center</h1><p>Access is restricted to the designated INRSettle operator.</p>${message ? `<p role="alert" class="control-message">${e(message)}</p>` : ''}<a class="button" href="/control?action=login">Sign in with GitHub</a></div>`);
export const unavailable = () => layout('Commercial control center', '<div class="control-entry"><h1>Commercial control center</h1><p>Private access is currently unavailable.</p></div>');
const message = notice => Object.hasOwn(messages, notice) ? `<p role="status" class="control-message">${e(messages[notice])}</p>` : '';

export function queueView({ rows, totals }, filters, token, notice) {
  const count = (...stages) => totals.filter(row => stages.includes(row.stage)).reduce((sum, row) => sum + row.count, 0);
  const byAudience = Object.entries(audiences).map(([id, label]) => [label, totals.filter(row => row.audience === id && ['qualified', 'accepted', 'active'].includes(row.stage)).reduce((sum, row) => sum + row.count, 0)]);
  const completed = totals.reduce((sum, row) => sum + BigInt(row.completed), 0n);
  const revenue = totals.reduce((sum, row) => sum + BigInt(row.total), 0n);
  const query = page => `/control?${new URLSearchParams({ stage: filters.stage ?? '', audience: filters.audience ?? '', page })}`;
  return layout('Opportunity queue', `<h1>Opportunity queue</h1>${message(notice)}
    ${details([['Awaiting qualification', String(count('new', 'reviewing'))], ['Qualified', String(count('qualified'))], ['Accepted', String(count('accepted'))], ['Activated', String(count('active'))], ['Completed activity', new Intl.NumberFormat('en-IN').format(completed)], ['Recorded INR revenue', inr(revenue)]], 'control-figures')}
    <details class="control-panel"><summary>Qualified relationships by participant type</summary>${details(byAudience.map(([name, value]) => [name, String(value)]))}</details>
    <form class="control-filters" method="get" action="/control"><label>Status<select name="stage"><option value="">All stages</option>${options(stages, filters.stage)}</select></label><label>Participant<select name="audience"><option value="">All participants</option>${options(audiences, filters.audience)}</select></label><button class="button button--small">Filter queue</button></form>
    ${rows.length ? `<div class="control-table" role="region" tabindex="0" aria-label="Scrollable opportunity queue"><table><thead><tr><th scope="col">Company</th><th scope="col">Stage</th><th scope="col">Next action</th><th scope="col">Follow-up</th><th scope="col">Source</th></tr></thead><tbody>${rows.slice(0, 40).map(row => `<tr><th scope="row">${link(row.company, `/control?id=${row.id}`)}<small>${e(audiences[row.audience])}, ${e(row.jurisdiction)}</small></th><td>${stage(row.stage)}${row.review === 'enhanced' ? '<small>Enhanced review</small>' : ''}</td><td>${e(row.next_action || '—')}</td><td>${e(row.due_on || '—')}</td><td>${e(channels[row.source])}</td></tr>`).join('')}</tbody></table></div>` : '<p class="control-empty">No opportunities match this view.</p>'}
    <nav class="control-pagination" aria-label="Opportunity pages">${filters.page > 1 ? link('Previous page', query(filters.page - 1)) : ''}${rows.length > 40 ? link('Next page', query(filters.page + 1)) : ''}</nav>
    <details class="control-panel"><summary>Retention maintenance</summary><p>Erase new or declined inquiries with no activity for 180 days and remove expired sessions and rate-limit records.</p><form method="post" action="/control"><input type="hidden" name="csrf" value="${e(token)}"><label class="control-check"><input type="checkbox" name="confirm" value="yes" required>Confirm retention maintenance</label><button class="control-quiet" name="action" value="maintain">Run retention maintenance</button></form></details>`, token);
}

export function detailView({ row, events }, token, notice, enabled) {
  const p = row.payload;
  const hidden = `<input type="hidden" name="csrf" value="${e(token)}"><input type="hidden" name="id" value="${e(row.id)}"><input type="hidden" name="version" value="${row.version}">`;
  const allowed = Object.fromEntries([row.stage, ...transitions[row.stage]].map(stage => [stage, stages[stage]]));
  const canIntro = p.introduction && row.introduction !== 'withdrawn';
  const states = Object.fromEntries(Object.entries(introductions).filter(([key]) => key === row.introduction || key === 'withdrawn' || canIntro && (key !== 'introduced' || enabled)));
  const followup = `mailto:${encodeURIComponent(p.email)}?${new URLSearchParams({ subject: 'Your INRSettle inquiry', body: `Hello ${p.name},\n\nWe received the ${useCases[p.use].toLowerCase()} brief for ${p.company}.\n\nTo review the next step, could you confirm the entities responsible for funding and execution and the reconciliation evidence your team needs? Please keep account numbers and identity documents out of email.\n\nINRSettle\nReference: ${row.id}` }).toString().replaceAll('+', '%20')}`;
  const brief = commercialBrief(p);
  return layout('Opportunity detail', `<p class="control-back">${link('← Opportunity queue', '/control')}</p><h1>${e(p.company)}</h1><p class="control-ref">${stage(row.stage)} <span>${e(audiences[p.audience])}</span> <span>${e(row.id)}</span></p>${message(notice)}
  <div class="control-columns"><div><section class="control-panel"><h2>Business requirements</h2>${details([
    ['Contact', p.role ? `${p.name}, ${p.role}` : p.name], ['Work email', p.email], ['Industry', industries[p.industry]], ['Jurisdictions', `${p.jurisdiction} / ${p.market}`],
    ['Use case', useCases[p.use]], ['Direction', directions[p.direction]], ['Currencies', `${allCurrencies[p.currency]} → ${allCurrencies[p.settlementCurrency]}`],
    ['Indicative volume', volumes[p.volume]], ['Integration preference', integrations[p.integration]], ['Timing', timelines[p.timeline]],
    ['Existing infrastructure', p.stack], ['Requirements', p.details], ['Attribution', [channels[p.source], entries[p.entry], p.campaign].filter(Boolean).join(' / ')],
    ['Received', date(row.created_at)], ['Intake notice', row.notice_version], ['Review', brief.status],
    ['INRP2P consent', row.introduction === 'withdrawn' ? 'Withdrawn' : p.introduction ? 'Opted in to a possible introduction' : 'None'],
  ])}${link('Prepare an email follow-up', followup)}</section><section class="control-panel"><h2>Qualification checklist</h2>${details(brief.items)}</section></div>
  <div><section class="control-panel"><h2>Review and follow-up</h2><form class="control-edit" action="/control" method="post">${hidden}
  <label>Commercial stage<select name="stage">${options(allowed, row.stage)}</select></label><label>Integration readiness<select name="integration">${options(readiness, row.integration)}</select></label>
  <label>Next action<input name="next" maxlength="250" value="${e(row.next_action)}"></label><label>Follow-up date<input type="date" name="due" value="${e(row.due_on)}"></label>
  <label>INRP2P introduction<select name="introduction">${options(states, row.introduction)}</select></label><p>For a permitted introduction, confirm the named recipient and data to share with the applicant. Record the introduction only after it occurs.</p>
  <label>Completed activity count<input name="completed" inputmode="numeric" maxlength="9" required value="${row.completed_count}"></label><label>Recorded INR revenue<input name="revenue" inputmode="decimal" maxlength="15" required value="${money(row.revenue_minor)}"></label>
  <label>Verification or accounting reference<textarea name="evidence" rows="3" maxlength="500">${e(row.evidence)}</textarea></label>
  <p>For qualification, acceptance, activation, revenue changes or a recorded introduction, add a new reference to an approved review, signed agreement or accounting record.</p>
  <button class="button button--small" name="action" value="update">Save opportunity</button></form></section>
  <section class="control-panel"><h2>Audit history</h2><ol class="control-events">${events.map(event => `<li><strong>${e(event.action === 'received' ? 'Inquiry received' : 'Opportunity updated')}</strong><span>${e(date(event.recorded_at))}, ${e(event.actor)}</span>${event.action === 'updated' ? `<p>${e(stages[event.changes.stage[0]])} → ${e(stages[event.changes.stage[1]])}${event.changes.evidence ? `. ${e(event.changes.evidence)}` : ''}</p>` : ''}</li>`).join('')}</ol></section>
  <details class="control-panel"><summary>Erase this opportunity</summary><p>Use after checking retention obligations. This removes its details and linked commercial audit events.</p><form method="post" action="/control">${hidden}<label class="control-check"><input type="checkbox" name="confirm" value="yes" required>Confirm permanent erasure</label><button class="control-quiet" name="action" value="erase">Erase opportunity</button></form></details></div></div>`, token);
}
