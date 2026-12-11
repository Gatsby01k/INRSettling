import { buildPlan, planBrief } from './settlement-planner.js';

const $ = selector => document.querySelector(selector);
const scenarios = {
  psps: {
    label: 'For payment service providers', title: 'Design the India leg of your payment product.',
    text: 'Scope instructions, the INR leg and status updates while keeping your own customer experience.',
    steps: [['Send the instruction', 'Recipient, amount, payment purpose and your customer reference.'], ['Coordinate execution', 'Funding, agreed route and requirements in the same workflow.'], ['Return the result', 'Status and settlement references back to your platform.']],
    audience: 'payments'
  },
  merchants: {
    label: 'For merchants & platforms', title: 'Keep cross-border receipts connected to the business.',
    text: 'Scope international customer receipts and supplier obligations around the currencies you use and the records your finance team needs.',
    steps: [['Link the business', 'Merchant, invoice or order reference and settlement purpose.'], ['Define the destination', 'Agreed currency, beneficiary and settlement terms.'], ['Close the books', 'Match the movement to the original commercial reference.']],
    audience: 'merchant'
  },
  otc: {
    label: 'For OTC desks & liquidity teams', title: 'Connect the fiat and digital sides of the trade.',
    text: 'Plan INR and stablecoin settlement around counterparty obligations, funding readiness and a clear execution handoff.',
    steps: [['Define the obligation', 'Counterparty, currencies, size and the agreed trade reference.'], ['Check the handoff', 'Funding availability, execution sequence and route requirements.'], ['Reconcile both legs', 'Match fiat references and digital settlement evidence.']],
    audience: 'otc', use: 'otc-technology'
  },
  operators: {
    label: 'For payment operations teams', title: 'Know what is ready. Know what needs attention.',
    text: 'Give operations a consistent way to follow payment requirements, execution updates and reconciliation across India-linked flows.',
    steps: [['Review requirements', 'Identify missing beneficiary, purpose or funding information.'], ['Follow execution', 'Keep stage changes and provider references in context.'], ['Resolve exceptions', 'Trace the mismatch back to the instruction and evidence.']],
    audience: 'payments'
  },
  banks: {
    label: 'For banks & institutional partners', title: 'Connect local INR rails to cross-border demand.',
    text: 'Structure the institutional handoff around customer eligibility, payment purpose and clearly agreed settlement responsibilities.',
    steps: [['Define responsibilities', 'Entity roles, jurisdictions and the permitted payment flow.'], ['Agree the bank leg', 'Beneficiary data, route, funding and operating windows.'], ['Align the records', 'Provider references, reporting and reconciliation expectations.']],
    audience: 'payments'
  }
};
function renderScenario(role) {
  const scenario = scenarios[role];
  if (!scenario) return;
  $('#scenario-title').textContent = scenario.title;
  $('#scenario-description').textContent = scenario.text;
  $('#scenario-steps').innerHTML = scenario.steps.map(([title, text]) => `<li><h4>${title}</h4><p>${text}</p></li>`).join('');
  const intake = new URLSearchParams({ audience: scenario.audience, entry: 'industries' });
  if (scenario.use) intake.set('use', scenario.use);
  $('#scenario-contact').href = '/request?' + intake;
  const panel = $('#role-panel');
  panel.classList.remove('is-changing'); void panel.offsetWidth; panel.classList.add('is-changing');
  $('#scenario-status').textContent = `Showing ${scenario.label.toLowerCase()} workflow.`;
}
document.addEventListener('inrsettle:role-change', event => renderScenario(event.detail.role));

const planner = $('#corridor-planning');
const chosen = name => planner.querySelector(`[name="${name}"]:checked`).value;
let currentPlan;

function renderPlan() {
  const direction = chosen('route-direction');
  planner.dataset.direction = direction;
  currentPlan = buildPlan({
    direction,
    currency: chosen('plan-currency'),
    purpose: $('#plan-purpose').value,
    volume: $('#plan-volume').value
  });
  $('#plan-currency-label').textContent = direction === 'to-india' ? 'Funding currency' : 'Delivery currency';
  $('#plan-source-code').textContent = currentPlan.funding;
  $('#plan-destination-code').textContent = currentPlan.delivery;
  $('#plan-source-label').textContent = currentPlan.fundingLabel;
  $('#plan-destination-label').textContent = currentPlan.deliveryLabel;
  $('#plan-checks').innerHTML = currentPlan.checks.map(({ title, text }) =>
    `<li><strong>${title}</strong><p>${text}</p></li>`).join('');
  $('#plan-note').textContent = currentPlan.note;
  $('#plan-contact').href = '/plan?' + new URLSearchParams({
    direction: currentPlan.direction, currency: currentPlan.funding, settlementCurrency: currentPlan.delivery,
    use: currentPlan.purpose, volume: currentPlan.volume,
  });
  $('#plan-announcement').textContent = `${currentPlan.directionLabel}. ${currentPlan.title}. ${currentPlan.purposeLabel}. ${currentPlan.volumeLabel}.`;

  document.dispatchEvent(new CustomEvent('inrsettle:corridor-change', { detail: currentPlan }));
}
planner.addEventListener('change', renderPlan);
$('#plan-download').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob([planBrief(currentPlan)], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url; link.download = `INRSettle-${currentPlan.funding}-${currentPlan.delivery}-brief.txt`;
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
renderPlan();
