import { allCurrencies, audiences, directions, industries, integrations, timelines, useCases } from '../public/commercial-model.js';
import { volumes } from '../public/settlement-planner.js';
import { arrow } from './marks.mjs';

export const review = 'Commercial review';
export const controlled = 'Enhanced review';
export const sandbox = 'Sandbox and documentation';
export const products = [
  ['payments', 'Payment acceptance and payouts', 'Plan INR collections and payouts.', 'Map how an Indian customer pays, who collects the INR and how a merchant or marketplace seller can match a payout to the orders behind it.', [
    ['Acceptance', 'Map your merchant of record, checkout methods, India exposure and chargeback ownership. Review provider eligibility before selecting any acceptance method.'],
    ['Corporate and batch payouts', 'Map the payee file, funding owner, maker-checker approvals and failed or returned payout handling. The INRSettle sandbox demonstrates batch preparation and beneficiary checks.'],
    ['Provider orchestration', 'Compare providers by allowed use case, contract, routing controls and evidence format. A signed provider scope is required before any orchestration goes live.'],
  ], review],
  ['settlement', 'Cross-border settlement', 'Plan your India settlement.', 'Scope payments into or out of India. Define the parties, funding and delivery requirements, then build a brief for commercial review.', [
    ['Inbound', 'Define the overseas payer, eligible Indian recipient, funding currency, commercial documents and the INR amount or invoice to reconcile.'],
    ['Outbound', 'Define the Indian payer, overseas beneficiary, permitted purpose, foreign currency and authorised dealer or provider responsible for the route.'],
    ['Exception ownership', 'Decide who handles missing documents, funding delays, partial credits and returns. Confirm terms and route availability before any transaction.'],
  ], review],
  ['digital-assets', 'Digital asset infrastructure', 'INR collection and USDT settlement.', 'Who collects the rupees and who receives USDT? Compare that proposal with an INR payout funded in USDT. Each direction requires its own eligibility review.', [
    ['Business model and permissions', 'Identify the VDA service and jurisdiction, responsible entities, FIU reporting status where applicable, and the approved role of banks and other counterparties.'],
    ['Money and custody boundaries', 'Map who would control fiat and assets, beneficiary ownership, transaction monitoring and the precise scope of any provider agreement.'],
    ['Professional desks', 'Qualifying businesses may request consideration for a separate INRP2P introduction after consent, operator review and launch approval.'],
  ], controlled],
  ['liquidity', 'Institutional liquidity', 'Plan liquidity for INR payouts.', 'Compare institutional liquidity solutions for India by the amount available at each cutoff, who controls the funds and how your team reconciles unused capacity.', [
    ['Capacity', 'Describe operating currencies, instruments, own-account funds and committed operating windows. Initial discovery uses indicative ranges and business information.'],
    ['Counterparties', 'Establish beneficial ownership, permitted activities, funding origin, risk delegation and conflict handling before exchanging terms.'],
    ['Reconciliation', 'Agree how capacity, cancellations, settlement references and exceptions are reconciled. Any remuneration requires a written agreement.'],
  ], controlled],
  ['treasury', 'Treasury and reconciliation', 'Close the loop with evidence.', 'Finance teams need to link funding obligations, actual delivery, exceptions and receipts to the commercial record they already maintain.', [
    ['Funding visibility', 'Define funding owners, approval limits, balances to monitor and turnaround expectations. The sandbox illustrates obligations and reservations.'],
    ['Evidence and returns', 'Link each instruction to provider references and a reconciled result. Design for partial credit, rejection, late return and investigation.'],
    ['Integration scope', 'Bring sample field formats and volume ranges without sharing private records. Agree the export cadence and evidence owner before a pilot.'],
  ], sandbox],
  ['risk', 'Preflight and operating controls', 'Surface requirements early.', 'Payment and operations teams need to see what evidence is required before an instruction enters a regulated execution workflow.', [
    ['Counterparty qualification', 'Define entities, roles, jurisdictions, banking arrangements and the authorised reviewer. Commercial qualification records the findings of a human review.'],
    ['Transaction preflight', 'The sandbox demonstrates purpose, beneficiary and route checks, with requirements displayed before authorization. Live rules require approved sources and owner sign-off.'],
    ['Decision evidence', 'Keep the instruction, authorizer, provider observations and final reconciliation together. Document an explicit release process for exceptions.'],
  ], sandbox],
];

const sector = [
  ['software-services', 'Collect against a real export invoice.', 'India software exporters and professional firms often pair overseas bank collections with domestic books. Finance teams need the reference, currency conversion, fee line and bank evidence together.', 'Map contracting entity, invoice, purpose, settlement report and evidence required by the bank. Start with a repeatable B2B payment model and compare file and API handoffs.', 'Review recurring overseas invoices and how your team currently closes them.', 'settlement', 'supplier-payments'],
  ['marketplace', 'Prove who gets paid and why.', 'Operators combining customer collection and seller disbursement must map their merchant of record, seller onboarding, payouts, failures and marketplace accounting.', 'Define onboarding and fund-control responsibility. Design seller-level references, retry rules for uncertain payouts, and an escalation path for returns.', 'Share seller jurisdictions, expected payout cadence and whether you control acceptance or only the platform.', 'payments', 'platform-payouts'],
  ['commerce', 'Keep proceeds, fees and refunds together.', 'Cross-border subscriptions and digital commerce are exposed to retry charges, FX variance, refunds, disputes and different accounting dates.', 'Start with declared merchant category, acquiring ownership and permitted billing methods. Design for reconciliation of gross sales, fees, refunds and net settlement.', 'Bring your merchant of record, geographies, recurring billing model and current settlement report shape.', 'payments', 'merchant-settlement'],
  ['digital-assets', 'Separate VDA operations from merchant funds.', 'Exchanges, custodians and Web3 firms need to describe the economic activity and legal entity for each fiat and asset leg.', 'Review registration and contracted banking scope, custody and sanctions responsibilities, source of funds, applicable AML reporting and reconciled ledger evidence.', 'Share your business model and corporate treasury need. A merchant payment mandate and VDA dealing have separate review tracks.', 'digital-assets', 'treasury-liquidity'],
  ['regulated-trading', 'Identify exactly whose money moves.', 'Regulated platforms can have corporate payments, fees, segregated client funds and withdrawals. Those flows carry different obligations.', 'Identify the instrument, jurisdiction, customer class and regulator. Keep client assets and corporate funding distinct and establish bank and provider permissions before scoping execution.', 'Share your corporate or client-funds use case and the responsible licensed entity. Unauthorised investment flows are outside scope.', 'risk', 'treasury-liquidity'],
  ['entertainment', 'Plan permitted entertainment payments.', 'Non-wagering studios and platforms may sell subscriptions, digital goods or licensed content. Game classification, prizes and entry mechanics change the review.', 'Document revenue model, game classification, jurisdictions, refunds and chargebacks. Online money gaming, wagering and betting payments are excluded.', 'Share the public product and how revenue is generated, without player records.', 'payments', 'merchant-settlement'],
  ['logistics', 'Reconcile freight payments with their invoices.', 'Freight agents and service exporters can have multiple invoices and intermediaries for one movement. A transfer reference alone may leave receivables open.', 'Identify the entity named on each invoice, pass-through fees, purpose and bank documentation. Link shipment or commercial references to the payout and receipt.', 'Bring a sample field list for invoices, counterparties, fees and shipment references.', 'treasury', 'supplier-payments'],
];

const partner = [
  ['payments', 'Payment providers', 'Extend your India capability.', 'For acquirers, PSPs, payment infrastructure businesses and authorised execution partners. Define the India leg while retaining ownership of the client experience.', 'Bring jurisdiction and authorisation scope, merchant categories, existing routing, integration constraints and the party onboarding each merchant.', 'Agree underwriting, funds flow, responsible party, due diligence, evidence, reversal and exception ownership. Start with a representative sandbox integration.', 'Payment partner brief'],
  ['liquidity', 'Liquidity providers', 'Bring documented professional capacity.', 'For institutions and professionally governed firms with their own working capital and documented dealing activity.', 'Share currencies, indicative capacity, operating hours, jurisdictions and counterparty controls. Provide details of account ownership during formal review.', 'Review each direction, reserve or collateral obligations, risk limits, access and completed-activity reporting. Commercial terms require signed approval.', 'Liquidity partner brief'],
  ['otc', 'Professional OTC desks', 'Keep your desk and client relationships.', 'For established desk owners and professional trading businesses reviewing their own deal workflow and distribution.', 'Share your desk entity, client profile, currencies, typical ticket sizes and operating permissions. Keep client identities and bank details out of the brief.', 'INRP2P has its own desk and exchange technology. Opt in if you want INRSettle to assess a separate introduction. Both businesses review the scope before a handoff.', 'Professional desk brief'],
  ['distribution', 'Distribution and technology', 'Introduce eligible businesses.', 'For trusted platform builders, industry operators and networks with real business relationships that would benefit from a defined India corridor.', 'Explain your customer base, permission to make referrals and the services you provide today. Use a dedicated, non-personal campaign link for attribution.', 'Agree client ownership, disclosures and qualification. Discuss compensation only after an eligible activity, written terms and verifiable activation.', 'Distribution brief'],
];

const enterprise = (path, label, heading, intro, fields = {}) => ({ path, label, title: `${label} | INRSettle`, description: intro, heading, intro, ...fields });
const text = (title, paragraph) => `<section><h2>${title}</h2><p>${paragraph}</p></section>`;
const more = (path, label) => `<p><a class="text-link" href="${path}">${label} ${arrow}</a></p>`;

const productJourneys = {
  payments: {
    title: 'INR Collections & Marketplace Payouts in India | INRSettle',
    lastmod: '2026-12-22',
    body: text('How does a marketplace reconcile a payout?', 'Consider two orders for one seller worth ₹6,000 and ₹4,000. A ₹1,000 refund brings the amount due to ₹9,000 before any agreed fees. Keep both order IDs, the refund reference and the seller ID together. Link the resulting payout to the provider reference in your <a href="/docs/reconciliation#sample-report">settlement report</a>.')
      + text('What should a payment gateway report include?', 'Ask for the collection ID, gross amount, refunds, fees, payout date and bank reference. If the provider combines multiple sellers in one deposit, ask how it identifies the share due to each seller. Compare the <a href="/intelligence/provider-due-diligence">provider’s responsibilities</a> with your own ledger before testing the integration.'),
    action: ['/request?audience=merchant&use=merchant-settlement&entry=products', 'Scope acceptance or payouts'],
    requirements: 'Merchant of record, payee ownership, refund policy and the settlement report you need.',
    related: ['/partners/payments', 'Payment provider requirements'],
  },
  settlement: {
    title: 'Cross-Border Settlement Into and Out of India | INRSettle',
    lastmod: '2026-12-22',
    body: text('Which amount needs to stay fixed?', 'An overseas buyer paying an Indian supplier may need the supplier to receive the exact invoice amount in INR. A treasury team with a fixed funding budget may instead need to know what will arrive after fees. Write down the fixed amount, its currency and who covers any shortfall before requesting terms.')
      + text('What proves delivery?', 'For an INR payout, link the instruction to the recipient and bank credit. For an overseas payment, confirm which provider record the beneficiary can use to trace the deposit. Review the <a href="/docs/reconciliation#sample-report">sample settlement report</a> for an example of a partial credit.'),
    action: ['/plan', 'Build a corridor brief'],
    requirements: 'Payer and beneficiary entities, currency direction, invoice purpose and delivery evidence.',
    related: ['/intelligence/india-corridors', 'India corridor readiness guide'],
  },
  'digital-assets': {
    title: 'INR Collection & USDT Settlement – Route Review | INRSettle',
    lastmod: '2026-12-22',
    body: text('INR collection to USDT settlement', 'In this proposed flow, a customer pays in rupees and a business asks to receive USDT. Identify the entity collecting INR, the owner of the funds and the intended recipient of the digital assets. Confirm whether each provider can support its part of the arrangement before discussing price or timing.')
      + text('USDT funding to an INR payout', 'The <a href="/developers#quote-example">sandbox quote example</a> starts with an Indian supplier’s invoice. The supplier expects a fixed amount in rupees. The simulated quote shows the USDT funding requirement. The operations team checks the actual INR credit against the invoice.')
      + text('Which records belong together?', 'For a collection, keep the order ID, INR payment reference and any refunds. For a proposed USDT transfer, record who would confirm the network, recipient, amount and transaction reference. A transaction reference alone cannot establish that the INR beneficiary received payment.')
      + text('What can we review?', 'Start with the countries, business purpose, proposed currencies and party responsible for custody. Use the <a href="/intelligence/provider-due-diligence">provider review checklist</a> to document open questions. The planner illustrates possible requirements. Availability depends on the entities, permissions and signed provider agreements.'),
    action: ['/request?audience=otc&industry=digital-assets&use=otc-technology&entry=products', 'Discuss a desk workflow'],
    requirements: 'Licensed or registered entity where applicable, asset and fiat roles, and documented banking scope.',
    related: ['/partners/otc', 'Professional desk eligibility'],
  },
  liquidity: {
    title: 'Institutional Liquidity Solutions for INR Payouts | INRSettle',
    lastmod: '2026-12-22',
    body: text('How much INR is needed at the cutoff?', 'Suppose a platform expects ₹10 lakh in approved payouts by noon. It has ₹7 lakh available at 10 am and expects another ₹4 lakh at 2 pm. Its noon shortfall is ₹3 lakh even though the full day shows a surplus. The team would need to confirm how it will cover the gap before releasing the batch.')
      + text('How do two providers compare?', 'Give each provider the same payout schedule, time zone and currency. Ask which funds are committed at noon, what can expire, how cancellations release funds and who resolves a missed cutoff. Record these answers beside the fee schedule in your <a href="/intelligence/provider-due-diligence">provider comparison</a>.')
      + text('What happens at day end?', 'Match delivered amounts, returned payments and unused reservations to the original batch. Check the <a href="/docs/reconciliation#sample-report">example reconciliation report</a> for a short credit. Firms offering their own capital can review the separate <a href="/partners/liquidity">liquidity provider requirements</a>.'),
    action: ['/request?audience=liquidity&use=treasury-liquidity&entry=products', 'Share liquidity requirements'],
    requirements: 'Owned or committed funding, permitted currencies, operating windows and escalation contacts.',
    related: ['/partners/liquidity', 'Liquidity provider assessment'],
  },
  treasury: {
    title: 'INR Treasury & Settlement Reconciliation | INRSettle',
    action: ['/request?audience=merchant&use=treasury-liquidity&entry=products', 'Scope a reconciliation workflow'],
    requirements: 'Records your team receives, reference fields, timing cut-offs and unresolved exception types.',
    related: ['/docs/reconciliation', 'Reconciliation and receipts guide'],
  },
  risk: {
    title: 'Payment Preflight & Settlement Controls in India | INRSettle',
    action: ['/developers', 'Review sandbox preflight and integration'],
    requirements: 'Responsible reviewer, required evidence, exception policies and decisions that block authorization.',
    related: ['/intelligence/provider-due-diligence', 'Provider due diligence guide'],
  },
};

const settlementRoutes = [
  { direction: 'to-india', label: 'Into India', inrField: 'settlementCurrency', action: 'Plan an inbound corridor', stages: [
    ['Overseas payer', 'Commercial purpose and funding currency'],
    ['Execution review', 'Provider scope and supporting documents'],
    ['Indian recipient', 'INR destination and reconciliation reference'],
  ] },
  { direction: 'from-india', label: 'Out of India', inrField: 'currency', action: 'Plan an outbound corridor', stages: [
    ['Indian payer', 'INR funding and supporting documents'],
    ['Execution review', 'Permitted purpose and provider scope'],
    ['Overseas beneficiary', 'Destination currency and delivery evidence'],
  ] },
];

// Three stages of each business, engraved on the page's strip and listed under its heading.
const industryFlows = {
  'software-services': ['Service invoice', 'Bank credit', 'Ledger match'],
  marketplace: ['Customer order', 'Seller obligation', 'Payout evidence'],
  commerce: ['Order', 'Refunds and fees', 'Net settlement'],
  'digital-assets': ['Fiat leg', 'Asset leg', 'Reporting record'],
  'regulated-trading': ['Corporate funds', 'Client funds', 'Control owner'],
  entertainment: ['Business model', 'Game classification', 'Payment review'],
  logistics: ['Freight invoice', 'Bank reference', 'Reconciliation'],
};
const partnerFlows = {
  payments: ['Merchant onboarding', 'Payment execution', 'Settlement evidence'],
  liquidity: ['Funding owner', 'Operating window', 'Capacity review'],
  otc: ['Desk scope', 'Eligibility review', 'Consented handoff'],
  distribution: ['Business introduction', 'Qualification', 'Agreed scope'],
};

export const enterprisePages = [
  enterprise('/products', 'Products', 'Infrastructure for the India leg.', 'Define how an India-linked payment is funded, approved, delivered and reconciled. Explore what you can assess today and what requires a separate execution agreement.', {
    title: 'India Payment & Settlement Products | INRSettle',
    action: ['/plan', 'Build a corridor brief'],
    index: { title: 'Explore the platform', items: products.map(([id, label, , , , status]) => [`/products/${id}`, label, status]) },
  }),
  ...products.map(([id, label, heading, intro, steps, status]) => {
    const { requirements, related: [relatedPath, relatedLabel], ...journey } = productJourneys[id];
    return enterprise(`/products/${id}`, label, heading, intro, {
      parent: '/products', ...journey, operatingSteps: steps, routes: id === 'settlement' ? settlementRoutes : null,
      sheet: { title: 'Preparing for review', rows: [['Availability', status], ['Bring to the discussion', requirements], ['Related resource', `<a href="${relatedPath}">${relatedLabel}</a>`]] },
    });
  }),
  enterprise('/industries', 'Industries', 'Payments shaped by your business.', 'Find the questions that matter for your business model, including the parties responsible for onboarding, funding, delivery and financial evidence.', {
    title: 'India Payment Workflows by Industry | INRSettle',
    action: ['/request?audience=merchant&entry=industries', 'Discuss your business'],
    index: { title: 'Find your industry', items: sector.map(([id, heading]) => [`/industries/${id}`, industries[id], heading]) },
  }),
  ...sector.map(([id, heading, intro, design, qualify, product, use]) => enterprise(`/industries/${id}`, industries[id], heading, intro, {
    parent: '/industries', flow: industryFlows[id],
    action: [`/request?audience=merchant&industry=${id}&use=${use}&entry=industries`, 'Discuss your workflow'],
    body: text('Design the operating flow', design) + text('What to bring to a review', qualify),
    sheet: { title: 'Availability', rows: [['Start here', 'Commercial assessment'], ['Activation', 'Separate review and agreed provider scope'], ['Infrastructure', `<a href="/products/${product}">${products.find(item => item[0] === product)[1]}</a>`]] },
  })),
  enterprise('/partners', 'Partners', 'Build with the businesses that move money.', 'A professional partnership starts with the clients, technology, capital or distribution you already have and the responsibility each business is able to assume.', {
    title: 'India Payment & Liquidity Partnerships | INRSettle',
    night: true, index: { title: 'Find your partnership', items: partner.map(([id, label, heading]) => [`/partners/${id}`, label, heading]) },
    body: text('How we evaluate a partnership', 'We review verifiable business activity, permissions and decision ownership. Any shared commercial upside depends on a signed agreement and activity both sides can reconcile.'),
  }),
  ...partner.map(([id, label, heading, intro, evidence, operating, action]) => enterprise(`/partners/${id}`, label, heading, intro, {
    parent: '/partners', night: true, flow: partnerFlows[id],
    action: [`/request?audience=${id}&entry=partners${id === 'otc' ? '&use=otc-technology' : id === 'liquidity' ? '&use=treasury-liquidity' : ''}`, `Start a ${action.toLowerCase()}`],
    body: text('What to bring', evidence) + text('How we would work together', operating) + (id === 'otc' ? text('About INRP2P Exchange', 'INRP2P controls its own onboarding, counterparties, pricing, escrow and dispute operations. The commercial brief stays with INRSettle unless you opt in and a permitted handoff is confirmed. <a href="https://inrp2p.com/" rel="external noreferrer">View INRP2P’s public product information</a>.') : ''),
    sheet: { title: 'Partnership review', rows: [['Intake', 'Existing businesses and professional operators'], ['Timing', 'Agreed after qualification'], ['Commercial terms', 'Written agreement before activation']] },
  })),
  enterprise('/intelligence', 'Intelligence', 'Prepare for the India leg.', 'Operating guides for teams planning an India-linked flow. Use the underlying rules and your regulated provider’s requirements to verify the details of a specific transaction.', {
    title: 'India Payment Guides & Provider Due Diligence | INRSettle',
    index: { title: 'Operating guides', items: [
      ['/intelligence/india-corridors', 'India corridor readiness', 'Entities, purpose and delivery evidence'],
      ['/intelligence/provider-due-diligence', 'Provider due diligence', 'Permissions, responsibilities and operating proof'],
      ['/docs/reconciliation', 'Reconciliation and receipts', 'A verifiable result in your own books'],
    ] },
  }),
  enterprise('/intelligence/india-corridors', 'India corridor readiness', 'Five questions before you scope the route.', 'Use these questions to take a real payment requirement to an authorised execution partner.', {
    parent: '/intelligence', words: ['Entities', 'Purpose', 'Delivery evidence'],
    title: 'India Cross-Border Payment Checklist | INRSettle',
    lastmod: '2026-12-22',
    body: text('1. Who pays whom?', 'Name the invoicing business, the payer and the beneficiary. Record the country of each entity. For an Indian seller paid by an overseas marketplace, check whether the buyer or the marketplace appears as payer on the settlement record.')
      + text('2. What is the payment for?', 'Link the invoice or order to the underlying service or goods. For a batch of seller payments, keep a mapping between order IDs and each seller’s share. Identify who handles refunds after settlement.')
      + text('3. Which amount is fixed?', 'Write down the invoice currency, funding currency and amount the recipient expects. For a fixed INR invoice, the <a href="/developers#quote-example">sandbox quote</a> illustrates how to specify the amount in paise.')
      + text('4. Who confirms the route?', 'Ask the <a href="/intelligence/provider-due-diligence">prospective provider</a> to confirm its role, eligibility criteria, limits and required documents in writing. Check the proposed direction against the provider’s scope. For background, see the <a href="https://rbi.org.in/Scripts/BS_ViewMasterDirections.aspx?Id=12896">Reserve Bank of India Payment Aggregator Directions</a>.')
      + text('5. What proves delivery?', 'Agree on the bank reference, credited amount, recipient and date to include in the <a href="/docs/reconciliation#sample-report">settlement report</a>. Assign someone to investigate missing references and short payments before closing each invoice.')
      + more('/plan', 'Build a corridor brief'),
  }),
  enterprise('/intelligence/provider-due-diligence', 'Provider due diligence', 'Verify the entity and its scope.', 'A provider’s brand, product description and legal entity can differ. Match authorisation, fees, onboarding controls and the proposed operating role before procurement.', {
    title: 'Payment Provider Due Diligence in India | INRSettle',
    lastmod: '2026-12-22',
    parent: '/intelligence', words: ['Permissions', 'Responsibilities', 'Operating proof'], body: text('Match the authorisation', 'Confirm the contracting entity, applicable authorisation and the exact activities it covers. Check the RBI lists for payment operators and confirm relevant banking arrangements in writing.') + text('Review the controls for each leg', 'Assign merchant and beneficiary diligence, sanctions screening, disputed payment handling, funding reconciliation and retention by party. VDA obligations apply independently where the activity is in scope.') + text('Measure delivery and exceptions', 'Ask for representative reconciliation files and test retries, missing references, partial delivery and returns. Require signed terms before treating an integration as available.')
      + text('Try a short-credit test', 'Give the provider two fictional invoices and a credit that falls short on one. Ask which record identifies the affected seller, who opens the investigation and how the correction appears in the next export. Compare the response with the <a href="/docs/reconciliation#sample-report">sample CSV and reconciliation steps</a>.')
      + text('Primary references', '<a href="https://www.rbi.org.in/Scripts/PublicationsView.aspx?id=12043">RBI list of authorised payment operators</a> and <a href="https://fiuindia.gov.in/files/downloads/downloads.html">FIU-IND reporting entity guidance</a>.') + more('/partners/payments', 'Explore payment partnerships'),
  }),
  enterprise('/company', 'Company', 'Focused on cross-border settlement for India.', 'INRSettle helps institutional teams define India-linked payment and settlement requirements and evaluate the operating path with the relevant counterparties.', {
    night: true, words: ['Corridors', 'Treasury', 'Reconciliation', 'Partner fit'], body: text('Our working scope', 'We help teams discuss India corridors, payment and treasury requirements, reconciliation and partner fit. Our developer materials and settlement workspace show how an integration can be evaluated in a sandbox.') + text('How to engage', 'Bring a specific legal entity, corridor and business problem. Review the operating responsibilities together, then agree the evidence and commercial terms for the next step.'),
    sheet: { title: 'Trust and contact', rows: [['Access, operating controls and data handling', '<a href="/security">Security and trust</a>'], ['What the commercial workflow collects', '<a href="/privacy">Inquiry privacy</a>'], ['Tell us what your business needs', '<a href="/request">Commercial contact</a>']] },
  }),
  enterprise('/status', 'Platform status', 'Check commercial intake availability.', 'This status check verifies whether the website can accept commercial briefs. Route coverage and financial execution require separate confirmation.', {
    title: 'INRSettle Status – Commercial Intake & Sandbox Access',
    lastmod: '2026-12-22',
    script: true, words: ['Commercial intake', 'Settlement sandbox'], body: '<section><h2>Commercial intake</h2><p data-intake-availability data-nosnippet role="status">Checking commercial intake availability.</p><p data-intake-checked data-nosnippet hidden></p><noscript><p>Enable JavaScript for the availability check.</p></noscript></section>'
      + text('If you cannot submit a brief', 'Keep a local copy in the <a href="/plan">corridor planner</a> by choosing “Open as a document”. If you already received a submission reference, keep it for follow-up. For help, contact <a href="mailto:info@inrsettle.com">info@inrsettle.com</a> with a general description. Leave out bank details and identity documents.')
      + text('Settlement sandbox', 'This check covers the commercial form. Each partner sandbox runs separately. For an integration issue, check the version header against the <a href="/docs/settlement-openapi.json">OpenAPI specification</a> and include the request ID when contacting support.') + more('/developers', 'View developer resources'),
  }),
  enterprise('/plan', 'Corridor planner', 'Tell us what you need to move.', 'Say or type what your business needs to pay or receive, in your own words. INRSettle turns it into a corridor brief your team can review, keep or send for commercial assessment.', { title: 'India Cross-Border Payment Planner | INRSettle', phrase: true, script: true }),
  enterprise('/request', 'Commercial contact', 'Bring us a real requirement.', 'Choose your participant type and describe the proposed India-linked activity. INRSettle uses your brief to assess fit, responsibilities and the next commercial step.', { form: 'intake', script: true, flow: ['Business requirements', 'Contact details', 'Commercial review'] }),
];

function select(name, label, list, placeholder, selected = '') {
  const options = Object.entries(list).map(([value, text]) =>
    `<option value="${value}"${value === selected ? ' selected' : ''}>${text}</option>`
  ).join('');
  const prompt = placeholder ? `<option value="" disabled${selected ? '' : ' selected'}>${placeholder}</option>` : '';
  return `<label class="field" for="brief-${name}">${label}<select id="brief-${name}" name="${name}" required>${prompt}${options}</select></label>`;
}
const field = (name, label, max, attr = '') => `<label class="field" for="brief-${name}">${label}<input id="brief-${name}" name="${name}" maxlength="${max}" ${attr}></label>`;
export function enterpriseForm(mode) {
  return `<noscript><style>#commercial-brief{display:none}</style><p class="callout">Enable JavaScript to build or submit a structured brief. For a general business inquiry, email <a href="mailto:info@inrsettle.com">info@inrsettle.com</a>.</p></noscript>
  <form class="brief-layout" id="commercial-brief" data-mode="${mode}" method="post" action="/api/opportunities">
    <div class="brief-inputs">
${mode === 'intake' ? '      <p class="intake-availability" data-intake-availability role="status">Checking commercial intake availability.</p>\n' : ''}      <fieldset class="brief-panel" id="brief-requirements" aria-labelledby="brief-requirements-title">
        <h2 id="brief-requirements-title">Operating requirements</h2>
        <div class="brief-group" role="group" aria-labelledby="brief-business-title">
          <h3 id="brief-business-title">Business details</h3>
          <div class="brief-fields">
            ${select('audience', 'Your business role', audiences, 'Select a role')}
            ${select('industry', 'Industry', industries, 'Select an industry')}
            ${select('use', 'Business use', useCases, 'Select a use case')}
            ${select('direction', 'India corridor direction', directions, 'Select a direction')}
          </div>
        </div>
        <div class="brief-group" role="group" aria-labelledby="brief-route-title">
          <h3 id="brief-route-title">Jurisdictions and currencies</h3>
          <div class="brief-fields">
            ${field('jurisdiction', 'Entity jurisdiction', 100, 'required minlength="2" placeholder="e.g. India"')}
            ${field('market', 'Counterparty jurisdiction', 100, 'required minlength="2" placeholder="e.g. United States"')}
            ${select('currency', 'Funding currency', allCurrencies, 'Select a currency')}
            ${select('settlementCurrency', 'Settlement currency', allCurrencies, 'Select a currency')}
          </div>
        </div>
        <details class="brief-preferences" id="brief-preferences">
          <summary>Volume and delivery preferences <span>Optional</span></summary>
          <div class="brief-fields">
            ${select('volume', 'Monthly volume (USD equivalent)', volumes, '', 'evaluating')}
            ${select('integration', 'Integration preference', integrations, '', 'evaluating')}
            ${select('timeline', 'Target timing', timelines, '', 'evaluating')}
          </div>
        </details>
        <div class="brief-actions"><button class="button" type="button" id="build-brief">Build my corridor brief ${arrow}</button></div>
      </fieldset>
    </div>
    <aside id="brief-output" class="sheet brief-output" aria-labelledby="brief-output-title" tabindex="-1">
      <div class="sheet-head"><img src="/assets/inrsettle-wordmark.svg" width="923" height="84" alt=""><p>Operating brief</p></div>
      <h2 id="brief-output-title">What to prepare</h2>
      <p id="brief-output-summary">Enter your proposed workflow to see a tailored checklist and download it for your team.</p>
      <dl id="brief-output-items" class="sheet-rows"></dl>
      <div id="brief-output-actions" hidden>
        <div class="brief-actions"><button class="text-link" type="button" id="brief-download">Download brief</button>${mode === 'planner' ? '<button class="button" type="button" id="brief-continue" disabled>Share with INRSettle</button>' : ''}</div>
${mode === 'planner' ? '        <p class="intake-availability" data-intake-availability role="status">Checking commercial intake availability.</p>\n' : ''}      </div>
      <span class="microprint" aria-hidden="true"></span>
    </aside>
    <div class="brief-contact">
    <fieldset class="brief-panel" id="brief-commercial" aria-labelledby="brief-contact-title" hidden disabled><h2 id="brief-contact-title">Commercial contact</h2><div class="brief-fields">
      ${field('name', 'Contact name', 100, 'required minlength="2" autocomplete="name"')}${field('email', 'Work email', 254, 'type="email" required autocomplete="email"')}
      ${field('company', 'Legal or trading name', 150, 'required minlength="2" autocomplete="organization"')}${field('role', 'Your job title', 100, 'required minlength="2" autocomplete="organization-title"')}
      <label class="field brief-wide" for="brief-stack">Existing systems or providers <span>(optional)</span><textarea id="brief-stack" name="stack" maxlength="350" rows="2"></textarea></label>
      <label class="field brief-wide" for="brief-details">What must the workflow do?<textarea id="brief-details" name="details" required minlength="10" maxlength="900" rows="4" aria-describedby="brief-sensitive"></textarea></label>
    </div><p id="brief-sensitive">Use business information only. Keep bank details, identity documents, customer data, wallet addresses and credentials out of the brief.</p>
    <div class="brief-trap" aria-hidden="true"><label>Leave empty<input name="website" tabindex="-1" autocomplete="off"></label></div>
    <label class="check"><input name="consent" id="brief-consent" type="checkbox" required><span>I agree to the use of this information to assess and respond to my inquiry under the <a href="/privacy">inquiry privacy notice</a>.</span></label>
    <label id="brief-intro-label" class="check" hidden><input name="introduction" type="checkbox" disabled><span>Consider me for a possible INRP2P introduction. Ask me to confirm the recipient and information before sharing. This is optional.</span></label>
    <button class="button" id="brief-submit" type="submit" disabled>Send business brief ${arrow}</button>
    </fieldset>
    <p id="brief-status" role="status" tabindex="-1" hidden></p>
    </div>
  </form>`;
}
