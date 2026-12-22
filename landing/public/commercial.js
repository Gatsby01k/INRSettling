import { audiences, canDiscussIntroduction, commercialBrief } from './commercial-model.js';

const nodes = document.querySelectorAll('[data-intake-availability]');
const form = document.querySelector('#commercial-brief');
const submit = document.querySelector('#brief-submit');
const share = document.querySelector('#brief-continue');
const contact = document.querySelector('#brief-commercial');
let available = false;
let sending = false;
let complete = false;

async function checkAvailability() {
  try {
    const response = await fetch('/api/opportunities', { cache: 'no-store', signal: AbortSignal.timeout(7000) });
    available = response.ok && (await response.json()).available === true;
  } catch { available = false; }
  const checked = document.querySelector('[data-intake-checked]');
  if (checked) {
    checked.textContent = `Last check on this device · ${new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'long' })}`;
    checked.hidden = false;
  }
  for (const node of nodes) {
    node.textContent = available ? 'Commercial intake is accepting briefs.' : 'Online intake is temporarily unavailable. You can save the brief or contact our team for a general inquiry.';
    if (!available) {
      const email = document.createElement('a');
      email.href = 'mailto:info@inrsettle.com';
      email.textContent = 'Email INRSettle';
      const retry = document.createElement('button');
      retry.className = 'text-link';
      retry.type = 'button';
      retry.textContent = 'Check again';
      retry.addEventListener('click', () => { retry.disabled = true; void checkAvailability(); });
      node.append(' ', email, ' ', retry);
    }
  }
  if (submit) submit.disabled = !available || sending || complete;
  if (share) share.disabled = !available || complete;
  if (form?.dataset.mode === 'intake' && available && !complete) {
    contact.hidden = false;
    contact.disabled = false;
  }
}
if (nodes.length) void checkAvailability();

if (form) {
  const fields = form.elements;
  const qs = new URLSearchParams(location.search);
  const plannedFields = ['audience', 'industry', 'use', 'direction', 'currency', 'settlementCurrency', 'volume', 'integration', 'timeline'];
  for (const key of plannedFields) {
    const value = qs.get(key);
    if (value && [...fields[key].options].some(option => option.value === value)) fields[key].value = value;
  }
  const preferenceFields = ['volume', 'integration', 'timeline'];
  if (preferenceFields.some(key => fields[key].value !== 'evaluating')) {
    document.querySelector('#brief-preferences').open = true;
  }
  const mode = form.dataset.mode;
  const intro = document.querySelector('#brief-intro-label');
  const pane = document.querySelector('#brief-output');
  const title = document.querySelector('#brief-output-title');
  const summary = document.querySelector('#brief-output-summary');
  const list = document.querySelector('#brief-output-items');
  const actions = document.querySelector('#brief-output-actions');
  const status = document.querySelector('#brief-status');
  const scope = [...document.querySelector('#brief-requirements').querySelectorAll('input, select')];
  let active;
  let pending;

  const report = value => {
    status.textContent = value;
    status.toggleAttribute('data-done', complete);
    status.hidden = false;
    status.focus();
  };
  const guide = () => Object.fromEntries(new FormData(form));
  const updateIntro = () => {
    intro.hidden = !canDiscussIntroduction(guide());
    fields.introduction.disabled = intro.hidden;
    if (intro.hidden) fields.introduction.checked = false;
  };
  const ensureBrief = () => {
    const invalid = scope.find(input => !input.validity.valid);
    if (invalid) { invalid.reportValidity(); invalid.focus(); return false; }
    const input = guide();
    active = commercialBrief(input);
    title.textContent = active.route;
    summary.textContent = active.summary;
    list.replaceChildren();
    for (const [name, value] of [['Assessment', active.status], ...active.items]) {
      const group = document.createElement('div');
      const label = document.createElement('dt');
      const body = document.createElement('dd');
      label.textContent = name;
      body.textContent = value;
      group.append(label, body);
      list.append(group);
    }
    actions.hidden = active.blocked;
    return true;
  };
  const invalidateBrief = () => {
    if (!active) return;
    active = null;
    actions.hidden = true;
    title.textContent = 'Update your brief';
    summary.textContent = 'Build the brief again to reflect your latest choices.';
    list.replaceChildren();
  };
  form.addEventListener('input', event => {
    if (scope.includes(event.target)) invalidateBrief();
    updateIntro();
  });
  updateIntro();
  document.querySelector('#build-brief').addEventListener('click', () => { if (ensureBrief()) pane.focus(); });
  share?.addEventListener('click', () => {
    if (!available || !active || active.blocked || complete) return;
    contact.hidden = false;
    contact.disabled = false;
    updateIntro();
    fields.name.focus();
  });
  document.querySelector('#brief-download').addEventListener('click', () => {
    if (!active || active.blocked) return;
    const title = ['INRSETTLE CORRIDOR BRIEF', active.route, active.status, active.summary, '', audiences[fields.audience.value]];
    const text = [...title, ...active.items.flatMap(([name, value]) => ['', name, value])].join('\n');
    const objectUrl = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = 'inrsettle-corridor-brief.txt';
    link.click();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  });
  fields.direction.addEventListener('change', () => {
    if (!fields.settlementCurrency.value && fields.direction.value === 'to-india') fields.settlementCurrency.value = 'INR';
    if (!fields.currency.value && fields.direction.value === 'from-india') fields.currency.value = 'INR';
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending || complete || !ensureBrief()) return;
    if (active.blocked) { pane.focus(); return; }
    if (contact.disabled) { pane.focus(); return; }
    if (!available) { report('Online intake is temporarily unavailable. Your answers are still here.'); return; }
    const input = guide();
    const source = qs.get('utm_source') || qs.get('source') || (document.referrer.startsWith('https://inrp2p.com/') ? 'inrp2p' : 'direct');
    const body = JSON.stringify({ ...input, consent: fields.consent.checked, introduction: fields.introduction.checked && !fields.introduction.disabled,
      source, entry: mode === 'planner' ? 'planner' : qs.get('entry') || 'intake', campaign: qs.get('utm_campaign') || '' });
    if (pending?.body !== body) pending = { body, id: crypto.randomUUID() };
    sending = true;
    submit.disabled = true;
    status.hidden = false;
    status.textContent = 'Sending your brief…';
    try {
      const response = await fetch('/api/opportunities', { method: 'POST', signal: AbortSignal.timeout(12000),
        headers: { 'Content-Type': 'application/json', 'Idempotency-Key': pending.id }, body });
      const result = await response.json();
      if (response.status === 202 && result.reference === pending.id) {
        complete = true;
        contact.disabled = true;
        if (share) share.disabled = true;
        for (const key of ['name', 'email', 'company', 'role', 'stack', 'details']) fields[key].value = '';
        fields.consent.checked = false;
        fields.introduction.checked = false;
        pending = null;
        report(`Brief received. Your reference is ${result.reference}. INRSettle will review your requirements.`);
      } else if (response.status === 422 && result.field && fields.namedItem(result.field)) {
        report('Review the selected field and send the brief again.');
        fields.namedItem(result.field).focus();
      } else if (response.status === 429) {
        report('Too many requests. Wait ten minutes and retry. Your answers are still here.');
      } else if (response.status === 409) {
        pending = null;
        report('This retry could not be matched. Review your answers and send again.');
      } else {
        report('The brief could not be confirmed. Retry with the same answers to keep the same reference.');
      }
    } catch {
      report('The brief could not be confirmed. Retry with the same answers to keep the same reference.');
    } finally {
      sending = false;
      submit.disabled = complete || !available;
    }
  });
}
