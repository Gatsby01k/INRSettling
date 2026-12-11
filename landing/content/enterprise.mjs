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
  ], review, 'merchant'],
  ['settlement', 'Cross-border settlement', 'Design the India corridor.', 'A corridor needs a commercial purpose, a regulated execution owner, an agreed funding method and evidence your finance team can retain.', [
    ['Inbound', 'Define the overseas payer, eligible Indian recipient, funding currency, commercial documents and the INR amount or invoice to reconcile.'],
    ['Outbound', 'Define the Indian payer, overseas beneficiary, permitted purpose, foreign currency and authorised dealer or provider responsible for the route.'],
    ['Exception ownership', 'Decide who handles missing documents, funding delays, partial credits and returns. Confirm terms and route availability before any transaction.'],
  ], review, 'merchant'],
  ['digital-assets', 'Digital asset infrastructure', 'Scope the fiat and asset legs.', 'Exchanges and institutional desks need entity-by-entity review of how capital, custody, pricing, banking and reporting interact.', [
    ['Business model and permissions', 'Identify the VDA service and jurisdiction, responsible entities, FIU reporting status where applicable, and the approved role of banks and other counterparties.'],
    ['Money and custody boundaries', 'Map who would control fiat and assets, beneficiary ownership, transaction monitoring and the precise scope of any provider agreement.'],
    ['Professional desks', 'Qualifying businesses may request consideration for a separate INRP2P introduction after consent, operator review and launch approval.'],
  ], controlled, 'otc'],
  ['liquidity', 'Institutional liquidity', 'Define real capacity.', 'Liquidity relationships depend on whose capital is available, in which currency, when it can be used and what happens if obligations change.', [
    ['Capacity', 'Describe operating currencies, instruments, own-account funds and committed operating windows. Initial discovery uses indicative ranges and business information.'],
    ['Counterparties', 'Establish beneficial ownership, permitted activities, funding origin, risk delegation and conflict handling before exchanging terms.'],
    ['Reconciliation', 'Agree how capacity, cancellations, settlement references and exceptions are reconciled. Any remuneration requires a written agreement.'],
  ], controlled, 'liquidity'],
  ['treasury', 'Treasury and reconciliation', 'Close the loop with evidence.', 'Finance teams need to link funding obligations, actual delivery, exceptions and receipts to the commercial record they already maintain.', [
    ['Funding visibility', 'Define funding owners, approval limits, balances to monitor and turnaround expectations. The sandbox illustrates obligations and reservations.'],
    ['Evidence and returns', 'Link each instruction to provider references and a reconciled result. Design for partial credit, rejection, late return and investigation.'],
    ['Integration scope', 'Bring sample field formats and volume ranges without sharing private records. Agree the export cadence and evidence owner before a pilot.'],
  ], sandbox, 'merchant'],
  ['risk', 'Preflight and operating controls', 'Surface requirements early.', 'Payment and operations teams need to see what evidence is required before an instruction enters a regulated execution workflow.', [
    ['Counterparty qualification', 'Define entities, roles, jurisdictions, banking arrangements and the authorised reviewer. Commercial qualification records the findings of a human review.'],
    ['Transaction preflight', 'The sandbox demonstrates purpose, beneficiary and route checks, with requirements displayed before authorization. Live rules require approved sources and owner sign-off.'],
    ['Decision evidence', 'Keep the instruction, authorizer, provider observations and final reconciliation together. Document an explicit release process for exceptions.'],
  ], sandbox, 'payments'],
];

const sector = [
  ['software-services', 'Collect against a real export invoice.', 'India software exporters and professional firms often pair overseas bank collections with domestic books. Finance teams need the reference, currency conversion, fee line and bank evidence together.', 'Map contracting entity, invoice, purpose, settlement report and evidence required by the bank. Start with a repeatable B2B payment model and compare file and API handoffs.', 'Review recurring overseas invoices and how your team currently closes them.', 'settlement', 'supplier-payments'],
  ['marketplace', 'Prove who gets paid and why.', 'Operators combining customer collection and seller disbursement must map their merchant of record, seller onboarding, payouts, failures and marketplace accounting.', 'Define onboarding and fund-control responsibility. Design seller-level references, retry rules for uncertain payouts, and an escalation path for returns.', 'Share seller jurisdictions, expected payout cadence and whether you control acceptance or only the platform.', 'payments', 'platform-payouts'],
  ['commerce', 'Keep proceeds, fees and refunds together.', 'Cross-border subscriptions and digital commerce are exposed to retry charges, FX variance, refunds, disputes and different accounting dates.', 'Start with declared merchant category, acquiring ownership and permitted billing methods. Design for reconciliation of gross sales, fees, refunds and net settlement.', 'Bring your merchant of record, geographies, recurring billing model and current settlement report shape.', 'payments', 'merchant-settlement'],
  ['digital-assets', 'Separate VDA operations from merchant funds.', 'Exchanges, custodians and Web3 firms need to describe the economic activity and legal entity for each fiat and asset leg.', 'Review registration and contracted banking scope, custody and sanctions responsibilities, source of funds, applicable AML reporting and reconciled ledger evidence.', 'Share your business model and corporate treasury need. A merchant payment mandate and VDA dealing have separate review tracks.', 'digital-assets', 'treasury-liquidity'],
  ['regulated-trading', 'Identify exactly whose money moves.', 'Regulated platforms can have corporate payments, fees, segregated client funds and withdrawals. Those flows carry different obligations.', 'Identify the instrument, jurisdiction, customer class and regulator. Keep client assets and corporate funding distinct and establish bank and provider permissions before scoping execution.', 'Share your corporate or client-funds use case and the responsible licensed entity. Unauthorised investment flows are outside scope.', 'risk', 'treasury-liquidity'],
  ['entertainment', 'Plan permitted entertainment payments.', 'Non-wagering studios and platforms may sell subscriptions, digital goods or licensed content. Game classification, prizes and entry mechanics change the review.', 'Document revenue model, game classification, jurisdictions, refunds and chargebacks. Online money gaming, wagering and betting payments are excluded.', 'Share the public product and how revenue is generated, without player records.', 'payments', 'merchant-settlement'],
  ['logistics', 'Reconcile freight and trade-service invoices.', 'Freight agents and service exporters can have multiple invoices and intermediaries for one movement. A transfer reference alone may leave receivables open.', 'Identify the entity named on each invoice, pass-through fees, purpose and bank documentation. Link shipment or commercial references to the payout and receipt.', 'Bring a sample field list for invoices, counterparties, fees and shipment references.', 'treasury', 'supplier-payments'],
];

const partner = [
  ['payments', 'Payment providers', 'Extend your India capability.', 'For acquirers, PSPs, payment infrastructure businesses and authorised execution partners. Define the India leg while retaining ownership of the client experience.', 'Bring jurisdiction and authorisation scope, merchant categories, existing routing, integration constraints and the party onboarding each merchant.', 'Agree underwriting, funds flow, responsible party, due diligence, evidence, reversal and exception ownership. Start with a representative sandbox integration.', 'Payment partner brief'],
  ['liquidity', 'Liquidity providers', 'Bring documented professional capacity.', 'For institutions and professionally governed firms with their own working capital and documented dealing activity.', 'Share currencies, indicative capacity, operating hours, jurisdictions and counterparty controls. Provide details of account ownership during formal review.', 'Review each direction, reserve or collateral obligations, risk limits, access and completed-activity reporting. Commercial terms require signed approval.', 'Liquidity partner brief'],
  ['otc', 'Professional OTC desks', 'Keep your desk and client relationships.', 'For established desk owners and professional trading businesses reviewing their own deal workflow and distribution.', 'Share your desk entity, client profile, currencies, typical ticket sizes and operating permissions. Keep client identities and bank details out of the brief.', 'INRP2P has its own desk and exchange technology. Opt in if you want INRSettle to assess a separate introduction. Both businesses review the scope before a handoff.', 'Professional desk brief'],
  ['distribution', 'Distribution and technology', 'Introduce eligible businesses.', 'For trusted platform builders, industry operators and networks with real business relationships that would benefit from a defined India corridor.', 'Explain your customer base, permission to make referrals and the services you provide today. Use a dedicated, non-personal campaign link for attribution.', 'Agree client ownership, disclosures and qualification. Discuss compensation only after an eligible activity, written terms and verifiable activation.', 'Distribution brief'],
];

const enterprise = (path, label, heading, intro, fields = {}) => ({ path, label, title: `${label} | INRSettle`, description: intro, heading, intro, enterprise: true, ...fields });
const text = (title, paragraph) => `<section class="enterprise-section"><h2>${title}</h2><p>${paragraph}</p></section>`;
const rowList = items => `<div class="enterprise-register">${items.map(([url, title, line]) => `<a href="${url}"><strong>${title}</strong><span>${line}</span><span aria-hidden="true">↗</span></a>`).join('')}</div>`;
const cta = (path, label) => `<a class="enterprise-button" href="${path}">${label}<span aria-hidden="true">↗</span></a>`;
const artifact = (eyebrow, items) => `<div class="enterprise-spec"><p class="enterprise-eyebrow">${eyebrow}</p><dl>${items.map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join('')}</dl></div>`;

export const enterprisePages = [
  enterprise('/products', 'Products', 'Infrastructure for the India leg.', 'Define how an India-linked payment is funded, approved, delivered and reconciled. Explore what you can assess today and what requires a separate execution agreement.', {
    eyebrow: 'Cross-border settlement infrastructure', art: 'routing',
    body: rowList(products.map(([id, label, , , , status]) => [`/products/${id}`, label, status])) + text('Start with a route brief', 'Capture the entities, proposed currencies and operating responsibilities before asking a provider to price the flow.') + cta('/plan', 'Build a corridor brief'),
  }),
  ...products.map(([id, label, heading, intro, steps, status, audience]) => enterprise(`/products/${id}`, label, heading, intro, {
    parent: '/products', eyebrow: label, art: { payments: 'timing', settlement: 'routing', 'digital-assets': 'visibility', liquidity: 'timing', treasury: 'treasury', risk: 'reconciliation' }[id],
    body: `<div class="enterprise-split"><div>${steps.map(([title, description]) => text(title, description)).join('')}</div>${artifact('Operating scope', [['Availability', status], ['Execution', 'Separate provider and legal review'], ['Build against', 'Documented sandbox and agreed evidence']])}</div>` + cta(`/request?audience=${audience}&entry=products`, 'Discuss this capability'),
  })),
  enterprise('/industries', 'Industries', 'Payments shaped by your business.', 'Find the questions that matter for your business model, including the parties responsible for onboarding, funding, delivery and financial evidence.', {
    eyebrow: 'Merchant solutions', art: 'visibility', body: rowList(sector.map(([id, heading]) => [`/industries/${id}`, industries[id], heading])) + cta('/request?audience=merchant&entry=industries', 'Submit merchant requirements'),
  }),
  ...sector.map(([id, heading, intro, design, qualify, product, use]) => enterprise(`/industries/${id}`, industries[id], heading, intro, {
    parent: '/industries', eyebrow: industries[id], variant: 'sector',
    body: `<div class="enterprise-split"><div>${text('Design the operating flow', design)}${text('What to bring to a review', qualify)}</div>${artifact('Availability', [['Start here', 'Commercial assessment'], ['Activation', 'Separate review and agreed provider scope'], ['Infrastructure', `<a href="/products/${product}">${products.find(item => item[0] === product)[1]}</a>`]])}</div>` + cta(`/request?audience=merchant&industry=${id}&use=${use}&entry=industries`, 'Submit industry requirements'),
  })),
  enterprise('/partners', 'Partners', 'Build with the businesses that move money.', 'A professional partnership starts with the clients, technology, capital or distribution you already have and the responsibility each business is able to assume.', {
    eyebrow: 'Professional network', art: 'integration', body: rowList(partner.map(([id, label, heading]) => [`/partners/${id}`, label, heading])) + text('How we evaluate a partnership', 'We review verifiable business activity, permissions and decision ownership. Any shared commercial upside depends on a signed agreement and activity both sides can reconcile.'),
  }),
  ...partner.map(([id, label, heading, intro, evidence, operating, action]) => enterprise(`/partners/${id}`, label, heading, intro, {
    parent: '/partners', eyebrow: label, variant: 'partner',
    body: `<div class="enterprise-split"><div>${text('What to bring', evidence)}${text('How we would work together', operating)}${id === 'otc' ? text('About INRP2P Exchange', 'INRP2P controls its own onboarding, counterparties, pricing, escrow and dispute operations. The commercial brief stays with INRSettle unless you opt in and a permitted handoff is confirmed. <a href="https://inrp2p.com/" rel="external noreferrer">View INRP2P’s public product information</a>.') : ''}</div>${artifact('Partnership review', [['Intake', 'Existing businesses and professional operators'], ['Timing', 'Agreed after qualification'], ['Commercial terms', 'Written agreement before activation']])}</div>` + cta(`/request?audience=${id}&entry=partners${id === 'otc' ? '&use=otc-technology' : id === 'liquidity' ? '&use=treasury-liquidity' : ''}`, `Start a ${action.toLowerCase()}`),
  })),
  enterprise('/intelligence', 'Intelligence', 'Prepare for the India leg.', 'Operating guides for teams planning an India-linked flow. Use the underlying rules and your regulated provider’s requirements to verify the details of a specific transaction.', {
    eyebrow: 'Research and resources', variant: 'sector', body: rowList([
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
  enterprise('/plan', 'Corridor planner', 'Turn a payment requirement into a corridor brief.', 'Map the entity, direction, currencies and operating requirements. Take the resulting brief to your treasury, payments or provider team.', { eyebrow: 'Interactive corridor planner', variant: 'tool', form: 'planner', script: true }),
  enterprise('/request', 'Commercial contact', 'Bring us a real requirement.', 'Choose your participant type and describe the proposed India-linked activity. INRSettle uses your brief to assess fit, responsibilities and the next commercial step.', { eyebrow: 'Commercial intake', variant: 'tool', form: 'intake', script: true }),
];

const select = (name, label, list) => `<label for="brief-${name}">${label}<select id="brief-${name}" name="${name}" required><option value="">Choose</option>${Object.entries(list).map(([key, name]) => `<option value="${key}">${name}</option>`).join('')}</select></label>`;
const field = (name, label, max, attr = '') => `<label for="brief-${name}">${label}<input id="brief-${name}" name="${name}" maxlength="${max}" ${attr}></label>`;
export function enterpriseForm(mode) {
  return `<noscript><style>#commercial-brief{display:none}</style><p class="enterprise-callout">Enable JavaScript to build or submit a structured brief. For a general business inquiry, email <a href="mailto:info@inrsettle.com">info@inrsettle.com</a>.</p></noscript>
  <div class="brief-layout">
  <form id="commercial-brief" data-mode="${mode}" method="post" action="/api/opportunities">
    <fieldset><legend>Operating requirements</legend><div class="brief-fields">
      ${select('audience', 'Your business role', audiences)}${select('industry', 'Industry', industries)}${select('use', 'Business use', useCases)}
      ${select('direction', 'India corridor direction', directions)}${field('jurisdiction', 'Entity jurisdiction', 100, 'required minlength="2" placeholder="e.g. India"')}${field('market', 'Counterparty jurisdiction', 100, 'required minlength="2" placeholder="e.g. United States"')}
      ${select('currency', 'Funding currency', allCurrencies)}${select('settlementCurrency', 'Settlement currency', allCurrencies)}
      ${select('volume', 'Monthly volume estimate (USD equivalent)', volumes)}${select('integration', 'Integration preference', integrations)}${select('timeline', 'Target timing', timelines)}
    </div></fieldset>
    <div class="brief-actions"><button class="enterprise-button" type="button" id="build-brief">Build my corridor brief <span aria-hidden="true">↗</span></button></div>
    <fieldset id="brief-commercial" ${mode === 'planner' ? 'hidden disabled' : ''}><legend>Commercial contact</legend><div class="brief-fields">
      ${field('name', 'Contact name', 100, 'required minlength="2" autocomplete="name"')}${field('email', 'Work email', 254, 'type="email" required autocomplete="email"')}
      ${field('company', 'Legal or trading name', 150, 'required minlength="2" autocomplete="organization"')}${field('role', 'Your job title', 100, 'required minlength="2" autocomplete="organization-title"')}
      <label class="brief-wide" for="brief-stack">Existing systems or providers <span>(optional)</span><textarea id="brief-stack" name="stack" maxlength="350" rows="2"></textarea></label>
      <label class="brief-wide" for="brief-details">What must the workflow do?<textarea id="brief-details" name="details" required minlength="10" maxlength="900" rows="4" aria-describedby="brief-sensitive"></textarea></label>
    </div><p id="brief-sensitive">Use business information only. Keep bank details, identity documents, customer data, wallet addresses and credentials out of the brief.</p>
    <div class="brief-trap" aria-hidden="true"><label>Leave empty<input name="website" tabindex="-1" autocomplete="off"></label></div>
    <label class="commercial-check"><input name="consent" id="brief-consent" type="checkbox" required><span>I agree to the use of this information to assess and respond to my inquiry under the <a href="/privacy">inquiry privacy notice</a>.</span></label>
    <label id="brief-intro-label" class="commercial-check" hidden><input name="introduction" type="checkbox" disabled><span>Consider me for a possible INRP2P introduction. Ask me to confirm the recipient and information before sharing. This is optional.</span></label>
    <button class="enterprise-button" id="brief-submit" type="submit" disabled>Send business brief <span aria-hidden="true">↗</span></button>
    <p data-intake-availability role="status">Checking commercial intake availability.</p></fieldset>
    <p id="brief-status" role="status" tabindex="-1" hidden></p>
  </form>
  <aside id="brief-output" class="brief-output" aria-labelledby="brief-output-title" tabindex="-1"><p class="enterprise-eyebrow">Operating brief</p><h2 id="brief-output-title">What to prepare</h2><p id="brief-output-summary">Enter your proposed workflow to see a tailored checklist and download it for your team.</p><dl id="brief-output-items" class="enterprise-output-list"></dl><div id="brief-output-actions" class="brief-actions" hidden><button class="enterprise-quiet" type="button" id="brief-download">Download brief</button>${mode === 'planner' ? '<button class="enterprise-button" type="button" id="brief-continue">Share with INRSettle</button>' : ''}</div></aside>
  </div>`;
}
