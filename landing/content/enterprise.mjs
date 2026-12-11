import { allCurrencies, audiences, directions, industries, integrations, timelines, useCases } from '../public/commercial-model.js';
import { volumes } from '../public/settlement-planner.js';

export const review = 'Commercial review';
export const controlled = 'Enhanced review';
export const sandbox = 'Sandbox and documentation';
export const products = [
  ['payments', 'Payment acceptance and payouts', 'Scope the local payment leg.', 'Merchants, PSPs and marketplaces need to know who can onboard their business, which entity receives funds and how refunds or returns appear in their books.', [
    ['Acceptance', 'Map your merchant of record, checkout methods, India exposure and chargeback ownership. Review provider eligibility before selecting any acceptance method.'],
    ['Corporate and batch payouts', 'Map the payee file, funding owner, maker-checker approvals and failed or returned payout handling. The INRSettle sandbox demonstrates batch preparation and beneficiary checks.'],
    ['Provider orchestration', 'Compare providers by allowed use case, contract, routing controls and evidence format. A signed provider scope is required before any orchestration goes live.'],
  ], review],
  ['settlement', 'Cross-border settlement', 'Plan your India settlement.', 'Scope payments into or out of India. Define the parties, funding and delivery requirements, then build a brief for commercial review.', [
    ['Inbound', 'Define the overseas payer, eligible Indian recipient, funding currency, commercial documents and the INR amount or invoice to reconcile.'],
    ['Outbound', 'Define the Indian payer, overseas beneficiary, permitted purpose, foreign currency and authorised dealer or provider responsible for the route.'],
    ['Exception ownership', 'Decide who handles missing documents, funding delays, partial credits and returns. Confirm terms and route availability before any transaction.'],
  ], review],
  ['digital-assets', 'Digital asset infrastructure', 'Scope the fiat and asset legs.', 'Exchanges and institutional desks need entity-by-entity review of how capital, custody, pricing, banking and reporting interact.', [
    ['Business model and permissions', 'Identify the VDA service and jurisdiction, responsible entities, FIU reporting status where applicable, and the approved role of banks and other counterparties.'],
    ['Money and custody boundaries', 'Map who would control fiat and assets, beneficiary ownership, transaction monitoring and the precise scope of any provider agreement.'],
    ['Professional desks', 'Qualifying businesses may request consideration for a separate INRP2P introduction after consent, operator review and launch approval.'],
  ], controlled],
  ['liquidity', 'Institutional liquidity', 'Define real capacity.', 'Liquidity relationships depend on whose capital is available, in which currency, when it can be used and what happens if obligations change.', [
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

const enterprise = (path, label, heading, intro, fields = {}) => ({ path, label, title: `${label} | INRSettle`, description: intro, heading, intro, enterprise: true, ...fields });
const text = (title, paragraph) => `<section class="enterprise-section"><h2>${title}</h2><p>${paragraph}</p></section>`;
const rowList = items => `<ul class="enterprise-register" role="list">${items.map(([url, title, line]) => `<li><a href="${url}"><strong>${title}</strong><span>${line}</span><span class="enterprise-register-arrow" aria-hidden="true">↗</span></a></li>`).join('')}</ul>`;
const directory = (title, items) => `<section class="enterprise-directory"><h2>${title}</h2>${rowList(items)}</section>`;
const cta = (path, label) => `<a class="enterprise-button" href="${path}">${label}<span aria-hidden="true">↗</span></a>`;
const artifact = (eyebrow, items) => `<div class="enterprise-spec"><p class="enterprise-eyebrow">${eyebrow}</p><dl>${items.map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')}</dl></div>`;

const productJourneys = {
  payments: {
    action: ['/request?audience=merchant&use=merchant-settlement&entry=products', 'Scope acceptance or payouts'],
    requirements: 'Merchant of record, payee ownership, refund policy and the settlement report you need.',
    related: ['/partners/payments', 'Payment provider requirements'],
  },
  settlement: {
    action: ['/plan', 'Build a corridor brief'],
    requirements: 'Payer and beneficiary entities, currency direction, invoice purpose and delivery evidence.',
    related: ['/intelligence/india-corridors', 'India corridor readiness guide'],
  },
  'digital-assets': {
    action: ['/request?audience=otc&industry=digital-assets&use=otc-technology&entry=products', 'Assess a professional desk use case'],
    requirements: 'Licensed or registered entity where applicable, asset and fiat roles, and documented banking scope.',
    related: ['/partners/otc', 'Professional desk eligibility'],
  },
  liquidity: {
    action: ['/request?audience=liquidity&use=treasury-liquidity&entry=products', 'Share liquidity requirements'],
    requirements: 'Owned or committed funding, permitted currencies, operating windows and escalation contacts.',
    related: ['/partners/liquidity', 'Liquidity provider assessment'],
  },
  treasury: {
    action: ['/request?audience=merchant&use=treasury-liquidity&entry=products', 'Scope a reconciliation workflow'],
    requirements: 'Records your team receives, reference fields, timing cut-offs and unresolved exception types.',
    related: ['/docs/reconciliation', 'Reconciliation and receipts guide'],
  },
  risk: {
    action: ['/developers', 'Review sandbox preflight and integration'],
    requirements: 'Responsible reviewer, required evidence, exception policies and decisions that block authorization.',
    related: ['/intelligence/provider-due-diligence', 'Provider due diligence guide'],
  },
};

const productScenes = {
  platform: { tail: 'the India leg.', image: ['flow', 2151, 731] },
  payments: { tail: 'payment leg.', image: ['city-clean', 2001, 786], steps: ['Merchant ownership', 'Payee and funding controls', 'Provider and evidence scope'] },
  settlement: { tail: 'India settlement.', image: ['corridor-bridge', 1983, 793] },
  'digital-assets': { tail: 'asset legs.', image: ['settlement-sculpture', 1536, 1024], steps: ['Entity and authorisation', 'Banking and asset control', 'Consented desk review'] },
  liquidity: { tail: 'real capacity.', image: ['india-network', 1800, 720], dark: true, steps: ['Capital and operating windows', 'Ownership and scope', 'Evidence and exceptions'] },
  treasury: { tail: 'with evidence.', image: ['corridor-prisms', 1100, 367], steps: ['Owners and obligations', 'References and exceptions', 'Fields and export cadence'] },
  risk: { tail: 'requirements early.', image: ['flow', 2151, 731], steps: ['Operating scope', 'Purpose and beneficiary', 'Authorization and review'] },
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

const industryVisuals = {
  'software-services': { art: 'integration', flow: ['Service invoice', 'Bank credit', 'Ledger match'] },
  marketplace: { art: 'routing', flow: ['Customer order', 'Seller obligation', 'Payout evidence'] },
  commerce: { art: 'reconciliation', flow: ['Order', 'Refunds and fees', 'Net settlement'] },
  'digital-assets': { art: 'treasury', flow: ['Fiat leg', 'Asset leg', 'Reporting record'] },
  'regulated-trading': { art: 'visibility', flow: ['Corporate funds', 'Client funds', 'Control owner'] },
  entertainment: { art: 'timing', flow: ['Business model', 'Game classification', 'Payment review'] },
  logistics: { scene: { src: '/assets/logistics-port.webp', width: 1200, height: 800 }, flow: ['Freight invoice', 'Bank reference', 'Reconciliation'] },
};

const partnerVisuals = {
  payments: { art: 'routing', flow: ['Merchant onboarding', 'Payment execution', 'Settlement evidence'] },
  liquidity: { art: 'treasury', flow: ['Funding owner', 'Operating window', 'Capacity review'] },
  otc: { art: 'visibility', flow: ['Desk scope', 'Eligibility review', 'Consented handoff'] },
  distribution: { art: 'integration', flow: ['Business introduction', 'Qualification', 'Agreed scope'] },
};

export const enterprisePages = [
  enterprise('/products', 'Products', 'Infrastructure for the India leg.', 'Define how an India-linked payment is funded, approved, delivered and reconciled. Explore what you can assess today and what requires a separate execution agreement.', {
    eyebrow: 'Cross-border settlement infrastructure', stage: productScenes.platform, action: ['/plan', 'Build a corridor brief'],
    body: `<div id="product-directory">${directory('Explore the platform', products.map(([id, label, , , , status]) => [`/products/${id}`, label, status]))}</div>`,
  }),
  ...products.map(([id, label, heading, intro, steps, status]) => {
    const journey = productJourneys[id];
    const [relatedPath, relatedLabel] = journey.related;
    return enterprise(`/products/${id}`, label, heading, intro, {
      parent: '/products', eyebrow: label, action: journey.action, stage: productScenes[id], operatingSteps: steps,
      routes: id === 'settlement' ? settlementRoutes : null,
      body: `<section class="product-operations" id="operating-model" aria-labelledby="operating-model-heading"><div class="product-operations-heading"><h2 id="operating-model-heading">Define the <span>operating model.</span></h2>${artifact('Preparing for review', [['Availability', status], ['Bring to the discussion', journey.requirements], ['Related resource', `<a href="${relatedPath}">${relatedLabel}</a>`]])}</div><div class="product-operations-steps">${steps.map(([title, description], index) => `<section class="enterprise-section" id="product-step-${index + 1}"><h3>${title}</h3><p>${description}</p></section>`).join('')}</div></section>`,
    });
  }),
  enterprise('/industries', 'Industries', 'Payments shaped by your business.', 'Find the questions that matter for your business model, including the parties responsible for onboarding, funding, delivery and financial evidence.', {
    eyebrow: 'Merchant solutions', scene: { src: '/assets/corridor-bridge.webp', width: 1983, height: 793 }, action: ['/request?audience=merchant&entry=industries', 'Discuss your business'], body: directory('Find your industry', sector.map(([id, heading]) => [`/industries/${id}`, industries[id], heading])),
  }),
  ...sector.map(([id, heading, intro, design, qualify, product, use]) => enterprise(`/industries/${id}`, industries[id], heading, intro, {
    parent: '/industries', eyebrow: industries[id], variant: 'sector', ...industryVisuals[id],
    action: [`/request?audience=merchant&industry=${id}&use=${use}&entry=industries`, 'Discuss your workflow'],
    body: `<div class="enterprise-split"><div>${text('Design the operating flow', design)}${text('What to bring to a review', qualify)}</div>${artifact('Availability', [['Start here', 'Commercial assessment'], ['Activation', 'Separate review and agreed provider scope'], ['Infrastructure', `<a href="/products/${product}">${products.find(item => item[0] === product)[1]}</a>`]])}</div>`,
  })),
  enterprise('/partners', 'Partners', 'Build with the businesses that move money.', 'A professional partnership starts with the clients, technology, capital or distribution you already have and the responsibility each business is able to assume.', {
    eyebrow: 'Professional network', art: 'integration', body: directory('Find your partnership', partner.map(([id, label, heading]) => [`/partners/${id}`, label, heading])) + text('How we evaluate a partnership', 'We review verifiable business activity, permissions and decision ownership. Any shared commercial upside depends on a signed agreement and activity both sides can reconcile.'),
  }),
  ...partner.map(([id, label, heading, intro, evidence, operating, action]) => enterprise(`/partners/${id}`, label, heading, intro, {
    parent: '/partners', eyebrow: label, variant: 'partner', ...partnerVisuals[id],
    action: [`/request?audience=${id}&entry=partners${id === 'otc' ? '&use=otc-technology' : id === 'liquidity' ? '&use=treasury-liquidity' : ''}`, `Start a ${action.toLowerCase()}`],
    body: `<div class="enterprise-split"><div>${text('What to bring', evidence)}${text('How we would work together', operating)}${id === 'otc' ? text('About INRP2P Exchange', 'INRP2P controls its own onboarding, counterparties, pricing, escrow and dispute operations. The commercial brief stays with INRSettle unless you opt in and a permitted handoff is confirmed. <a href="https://inrp2p.com/" rel="external noreferrer">View INRP2P’s public product information</a>.') : ''}</div>${artifact('Partnership review', [['Intake', 'Existing businesses and professional operators'], ['Timing', 'Agreed after qualification'], ['Commercial terms', 'Written agreement before activation']])}</div>`,
  })),
  enterprise('/intelligence', 'Intelligence', 'Prepare for the India leg.', 'Operating guides for teams planning an India-linked flow. Use the underlying rules and your regulated provider’s requirements to verify the details of a specific transaction.', {
    eyebrow: 'Research and resources', art: 'visibility', body: directory('Operating guides', [
      ['/intelligence/india-corridors', 'India corridor readiness', 'Entities, purpose and delivery evidence'],
      ['/intelligence/provider-due-diligence', 'Provider due diligence', 'Permissions, responsibilities and operating proof'],
      ['/docs/reconciliation', 'Reconciliation and receipts', 'A verifiable result in your own books'],
    ]),
  }),
  enterprise('/intelligence/india-corridors', 'India corridor readiness', 'Five questions before you scope the route.', 'Use these questions to take a real payment requirement to an authorised execution partner.', {
    parent: '/intelligence', eyebrow: 'Corridor guide', body: text('Identify entities and direction', 'Who invoices, who pays, who owns the destination account, and which leg crosses a border? Keep an inward collection and outward payment as separate cases.') + text('Describe the commercial purpose', 'Bring your underlying invoice or obligation to the provider review. Confirm documentary requirements, permitted purpose, transaction limits and the regulated entity responsible.') + text('Agree funding, delivery and verification', 'Ask who converts currency, where settlement occurs, how fees and FX are shown, and which bank or provider record proves delivery. Agree escalation for returns and reconciliation discrepancies.') + text('Primary reference', '<a href="https://rbi.org.in/Scripts/BS_ViewMasterDirections.aspx?Id=12896">Reserve Bank of India Payment Aggregator Directions</a>.') + cta('/plan', 'Build a corridor brief'),
  }),
  enterprise('/intelligence/provider-due-diligence', 'Provider due diligence', 'Verify the entity and its scope.', 'A provider’s brand, product description and legal entity can differ. Match authorisation, fees, onboarding controls and the proposed operating role before procurement.', {
    parent: '/intelligence', eyebrow: 'Provider guide', body: text('Match the authorisation', 'Confirm the contracting entity, applicable authorisation and the exact activities it covers. Check the RBI lists for payment operators and confirm relevant banking arrangements in writing.') + text('Review the controls for each leg', 'Assign merchant and beneficiary diligence, sanctions screening, disputed payment handling, funding reconciliation and retention by party. VDA obligations apply independently where the activity is in scope.') + text('Measure delivery and exceptions', 'Ask for representative reconciliation files and test retries, missing references, partial delivery and returns. Require signed terms before treating an integration as available.') + text('Primary references', '<a href="https://www.rbi.org.in/Scripts/PublicationsView.aspx?id=12043">RBI list of authorised payment operators</a> and <a href="https://fiuindia.gov.in/files/downloads/downloads.html">FIU-IND reporting entity guidance</a>.') + cta('/partners/payments', 'Explore payment partnerships'),
  }),
  enterprise('/company', 'Company', 'Focused on cross-border settlement for India.', 'INRSettle helps institutional teams define India-linked payment and settlement requirements and evaluate the operating path with the relevant counterparties.', {
    eyebrow: 'About INRSettle', art: 'treasury', body: text('Our working scope', 'We help teams discuss India corridors, payment and treasury requirements, reconciliation and partner fit. Our developer materials and settlement workspace show how an integration can be evaluated in a sandbox.') + text('How to engage', 'Bring a specific legal entity, corridor and business problem. Review the operating responsibilities together, then agree the evidence and commercial terms for the next step.') + rowList([['/security', 'Security and trust', 'Access, operating controls and data handling'], ['/privacy', 'Inquiry privacy', 'What the commercial workflow collects'], ['/request', 'Commercial contact', 'Tell us what your business needs']]),
  }),
  enterprise('/status', 'Platform status', 'Check commercial intake availability.', 'This status check verifies whether the website can accept commercial briefs. Route coverage and financial execution require separate confirmation.', {
    eyebrow: 'Availability', variant: 'sector', script: true, body: '<section class="enterprise-section"><h2>Commercial intake</h2><p data-intake-availability role="status">Checking commercial intake availability.</p><noscript><p>Enable JavaScript for the availability check.</p></noscript></section>' + text('Settlement sandbox', 'The partner runtime is a separately provisioned environment. See the integration documentation for the operating model and access discussion.') + cta('/developers', 'View developer resources'),
  }),
  enterprise('/plan', 'Corridor planner', 'Turn a payment requirement into a corridor brief.', 'Map the entity, direction, currencies and operating requirements. Take the resulting brief to your treasury, payments or provider team.', { eyebrow: 'Interactive corridor planner', variant: 'tool', form: 'planner', script: true, flow: ['Operating requirements', 'Corridor brief', 'Commercial review'] }),
  enterprise('/request', 'Commercial contact', 'Bring us a real requirement.', 'Choose your participant type and describe the proposed India-linked activity. INRSettle uses your brief to assess fit, responsibilities and the next commercial step.', { eyebrow: 'Commercial intake', variant: 'tool', form: 'intake', script: true, flow: ['Business requirements', 'Contact details', 'Commercial review'] }),
];

function select(name, label, list, placeholder, selected = '') {
  const options = Object.entries(list).map(([value, text]) =>
    `<option value="${value}"${value === selected ? ' selected' : ''}>${text}</option>`
  ).join('');
  const prompt = placeholder ? `<option value="" disabled${selected ? '' : ' selected'}>${placeholder}</option>` : '';
  return `<label for="brief-${name}">${label}<span class="brief-select"><select id="brief-${name}" name="${name}" required>${prompt}${options}</select></span></label>`;
}
const field = (name, label, max, attr = '') => `<label for="brief-${name}">${label}<input id="brief-${name}" name="${name}" maxlength="${max}" ${attr}></label>`;
export function enterpriseForm(mode) {
  return `<noscript><style>#commercial-brief{display:none}</style><p class="enterprise-callout">Enable JavaScript to build or submit a structured brief. For a general business inquiry, email <a href="mailto:info@inrsettle.com">info@inrsettle.com</a>.</p></noscript>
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
        <div class="brief-actions"><button class="enterprise-button" type="button" id="build-brief">Build my corridor brief <span aria-hidden="true">↗</span></button></div>
      </fieldset>
    </div>
    <aside id="brief-output" class="brief-output" aria-labelledby="brief-output-title" tabindex="-1">
      <p class="enterprise-eyebrow">Operating brief</p><h2 id="brief-output-title">What to prepare</h2>
      <p id="brief-output-summary">Enter your proposed workflow to see a tailored checklist and download it for your team.</p>
      <dl id="brief-output-items" class="enterprise-output-list"></dl>
      <div id="brief-output-actions" hidden>
        <div class="brief-actions"><button class="enterprise-quiet" type="button" id="brief-download">Download brief</button>${mode === 'planner' ? '<button class="enterprise-button" type="button" id="brief-continue" disabled>Share with INRSettle</button>' : ''}</div>
${mode === 'planner' ? '        <p class="intake-availability" data-intake-availability role="status">Checking commercial intake availability.</p>\n' : ''}      </div>
    </aside>
    <div class="brief-contact">
    <fieldset class="brief-panel" id="brief-commercial" aria-labelledby="brief-contact-title" hidden disabled><h2 id="brief-contact-title">Commercial contact</h2><div class="brief-fields">
      ${field('name', 'Contact name', 100, 'required minlength="2" autocomplete="name"')}${field('email', 'Work email', 254, 'type="email" required autocomplete="email"')}
      ${field('company', 'Legal or trading name', 150, 'required minlength="2" autocomplete="organization"')}${field('role', 'Your job title', 100, 'required minlength="2" autocomplete="organization-title"')}
      <label class="brief-wide" for="brief-stack">Existing systems or providers <span>(optional)</span><textarea id="brief-stack" name="stack" maxlength="350" rows="2"></textarea></label>
      <label class="brief-wide" for="brief-details">What must the workflow do?<textarea id="brief-details" name="details" required minlength="10" maxlength="900" rows="4" aria-describedby="brief-sensitive"></textarea></label>
    </div><p id="brief-sensitive">Use business information only. Keep bank details, identity documents, customer data, wallet addresses and credentials out of the brief.</p>
    <div class="brief-trap" aria-hidden="true"><label>Leave empty<input name="website" tabindex="-1" autocomplete="off"></label></div>
    <label class="commercial-check"><input name="consent" id="brief-consent" type="checkbox" required><span>I agree to the use of this information to assess and respond to my inquiry under the <a href="/privacy">inquiry privacy notice</a>.</span></label>
    <label id="brief-intro-label" class="commercial-check" hidden><input name="introduction" type="checkbox" disabled><span>Consider me for a possible INRP2P introduction. Ask me to confirm the recipient and information before sharing. This is optional.</span></label>
    <button class="enterprise-button" id="brief-submit" type="submit" disabled>Send business brief <span aria-hidden="true">↗</span></button>
    </fieldset>
    <p id="brief-status" role="status" tabindex="-1" hidden></p>
    </div>
  </form>`;
}
