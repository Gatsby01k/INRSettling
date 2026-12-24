// Public explanations of the product model. These do not announce live API access,
// certifications, bank partnerships, prices or guaranteed corridor availability.
import { enterprisePages } from './enterprise.mjs';
import { arrow } from './marks.mjs';

export const origin = 'https://www.inrsettle.com';
export const brand = 'INRSettle';
export const shareImage = '/assets/share-planet-1.jpg';
export const socialProfiles = [
  { label: 'LinkedIn', url: 'https://www.linkedin.com/company/inrsettle/' },
  { label: 'X', url: 'https://x.com/INRSettle' },
  { label: 'Telegram', url: 'https://t.me/INRSettle' },
];
export const twitterHandle = '@INRSettle';
export const legacyRedirects = {
  '/legal/privacy': '/privacy',
  '/contact': '/request',
  '/sample-report': '/docs/reconciliation',
  '/favicon.ico': '/assets/inrsettle-s.ico',
  '/assets/favicon.ico': '/assets/inrsettle-s.ico',
  '/assets/brand-favicon.svg': '/assets/inrsettle-s-96.png',
  '/assets/icon-180.png': '/assets/inrsettle-s-180.png',
  '/assets/icon-512.png': '/assets/inrsettle-s-512.png',
  '/assets/inrsettle-favicon.ico': '/assets/inrsettle-s.ico',
  '/assets/inrsettle-favicon.svg': '/assets/inrsettle-s-96.png',
  '/assets/inrsettle-icon-180.png': '/assets/inrsettle-s-180.png',
  '/assets/inrsettle-icon-512.png': '/assets/inrsettle-s-512.png',
  '/assets/inrsettle-wordmark.svg': '/assets/inrsettle-logo.webp',
  '/assets/inrsettle-wordmark-light.svg': '/assets/inrsettle-logo-night.webp',
  '/assets/inrsettle-symbol.svg': '/assets/inrsettle-s.webp',
  '/assets/share-one-ribbon-4.png': '/assets/share-planet-1.jpg',
};
export const home = {
  path: '/',
  title: 'INRSettle | Cross-Border Settlement Infrastructure for India',
  description: 'Plan cross-border payments into and out of India. Compare INR collection and payout workflows, test the settlement API in a sandbox and reconcile delivery.',
  lastmod: '2026-12-22',
};

export const pages = [
  {
    path: '/developers', library: true, words: ['Beneficiaries', 'Quotes', 'Authorization', 'Status', 'Reconciliation'], label: 'Developers',
    title: 'India Settlement API – Sandbox & OpenAPI | INRSettle',
    description: 'Download the OpenAPI specification and test an INR payout quote. Follow the sandbox flow from beneficiary checks through authorization to a reconciled receipt.',
    heading: 'Test the India settlement API.',
    intro: 'Start with a simulated INR payout. Request a quote, check the beneficiary and follow the settlement through to its receipt in a partner sandbox.',
    lastmod: '2026-12-22',
    action: ['/docs/settlement-openapi.json', 'Open the API specification'],
    body: `<section id="quote-example"><h2>Request a sandbox quote</h2>
        <p>Suppose a supplier should receive ₹12,50,000. With recipient-first pricing, the request fixes the amount in paise. Send 125000000 as a string to preserve the exact value.</p>
        <pre class="api-example" tabindex="0" aria-label="Example sandbox quote request"><code>POST /v1/quotes
Authorization: Bearer TEST_KEY
INRSettle-Version: 2026-08-31
Content-Type: application/json
Idempotency-Key: demo-quote-10482

{
  "direction": "recipient_first",
  "recipient_amount": {
    "currency": "INR",
    "minor_units": "125000000"
  },
  "funding_currency": "USDT"
}</code></pre>
        <p>Use your sandbox base URL and replace <code>TEST_KEY</code> with your sandbox key on the server. A successful request returns <code>201 Created</code>. Save the quote <code>id</code> and check the recipient amount, funding amount, FX rate and fees. This simulation moves no money.</p>
        <p>Pass the ID as <code>quote_id</code> with a verified beneficiary and purpose code to <code>POST /v1/settlements</code>. A <code>202 Accepted</code> response starts preflight. Check the <a href="/docs#settlement-states">settlement status</a> before authorization and compare eventual delivery with the <a href="/docs/reconciliation#sample-report">sample reconciliation report</a>.</p>
      </section>
      <section><h2>A recipient-first settlement workflow</h2><p>Start with a verified Indian beneficiary, the exact INR amount the recipient should receive and the commercial purpose. Funding currency, payment requirements, FX and provider execution belong to the same settlement record.</p><ol class="strip-list"><li><h3>Prepare the instruction</h3><p>Define beneficiary, recipient amount, purpose and your own reference. Check the requirements and quote before asking for authorization.</p></li><li><h3>Authorize and observe</h3><p>Keep creation and authorization as separate permissions. Follow the recorded state and address a specific requirement when action is needed.</p></li><li><h3>Reconcile the result</h3><p>Connect delivery evidence, provider references and the final receipt to your own operating records.</p></li></ol></section>
      <section><h2>Integration boundaries to agree</h2><div class="pairs"><article><h3>Workspace and environment</h3><p>Credentials are scoped to a workspace and environment. Sandbox and live records remain separate.</p></article><article><h3>Safe retries</h3><p>Use a stable idempotency key for each logical settlement creation or authorization. An uncertain provider outcome needs review before resubmission.</p></article><article><h3>Event delivery</h3><p>Verify webhook signatures, record event identifiers and tolerate duplicate deliveries. Your system should not infer finality from a single provider response.</p></article><article><h3>Evidence and receipts</h3><p>Retain settlement references and reconciliation outcomes so your team can trace the result after execution.</p></article></div></section>
      <section><h2>Sandbox API reference</h2><p>Run the INRSettle partner runtime in your own sandbox or discuss test access. Use workspace-scoped sandbox credentials, the version header defined by the contract, and idempotency keys for retries.</p><p><a href="/docs/settlement-openapi.json">Download the sandbox OpenAPI specification</a> · <a href="/request?audience=payments&amp;entry=developers&amp;integration=api">Discuss sandbox integration</a></p></section><section><h2>Plan an integration with our team</h2><p>Share your business role, jurisdictions, proposed funding currency, Indian destination, use case and indicative volume. We will discuss route eligibility, provider responsibilities, access and acceptance criteria.</p><p>The public workspace is a demonstration. API access, supported routes and commercial terms are confirmed during onboarding; this website does not issue production credentials or initiate payments.</p><p><a class="text-link" href="/docs/integration">Review the provider integration model ${arrow}</a></p></section>`,
  },
  {
    path: '/docs', library: true, words: ['Instruction', 'Preflight', 'Execution', 'Reconciliation'], label: 'Documentation',
    title: 'INR Settlement Guide – Payouts, Status & Receipts | INRSettle',
    description: 'Trace an INR payout from an approved instruction to a bank credit. Check five settlement states, provider evidence and a sample reconciliation report.',
    heading: 'Follow an INR payout from start to finish.',
    intro: 'Use the five settlement states to decide when to wait, request evidence or reconcile a payout against an invoice.',
    action: ['/docs/reconciliation#sample-report', 'See a sample report'],
    lastmod: '2026-12-22',
    body: `<section><h2>From instruction to final record</h2><ol class="strip-list"><li><h3>Define the recipient and terms</h3><p>Identify a verified Indian beneficiary, the required recipient INR amount, payment purpose and funding currency. Link the instruction to a commercial reference.</p></li><li><h3>Check requirements before authorization</h3><p>Preflight identifies outstanding requirements. Review the quote, fees and validity, then authorize the agreed settlement under the workspace policy.</p></li><li><h3>Observe execution</h3><p>Funding, payout execution and provider observations are tracked against the instruction. Exceptions need an explicit resolution rather than an assumed success.</p></li><li><h3>Reconcile and retain the result</h3><p>Match delivery evidence to the expected amount and recipient. A settled outcome is supported by reconciliation and a final receipt.</p></li></ol></section>
      <section id="settlement-states"><h2>Five settlement states</h2><dl class="states"><div><dt>Ready</dt><dd>The requirements are satisfied; execution has not been authorized.</dd></div><div><dt>Settling</dt><dd>The authorized settlement is progressing through execution.</dd></div><div><dt>Settled</dt><dd>Delivery and reconciliation support the final result; the receipt is available.</dd></div><div><dt>Action required</dt><dd>A stated requirement or exception needs attention.</dd></div><div><dt>Cancelled</dt><dd>The settlement did not complete and has a recorded resolution.</dd></div></dl><p>In the <a href="/developers#quote-example">sandbox API example</a>, the settlement can briefly have a null status while preflight runs. Wait for the next update before treating an instruction as ready. The demo uses simulated records.</p></section>
      <section><h2>Explore the operating model</h2><div class="pairs"><a class="pair-link" href="/docs/integration"><h3>Provider integration</h3><p>Funding, provider execution, status observations and evidence boundaries.</p><span class="text-link">Read the integration guide ${arrow}</span></a><a class="pair-link" href="/developers"><h3>Platform integration</h3><p>Beneficiaries, quotes, authorization, safe retries and event delivery.</p><span class="text-link">Explore developer workflows ${arrow}</span></a><a class="pair-link" href="/security"><h3>Operating controls</h3><p>Workspace scope, permissions, financial integrity and demo access.</p><span class="text-link">Review the security model ${arrow}</span></a><a class="pair-link" href="/docs/reconciliation"><h3>Reconciliation and receipts</h3><p>Match delivery evidence to the instruction and retain the final record.</p><span class="text-link">Review settlement evidence ${arrow}</span></a></div></section>`,
  },
  {
    path: '/docs/integration', library: true, words: ['Funding', 'Execution', 'Observation', 'Evidence'], label: 'Provider integration', parent: '/docs',
    title: 'Provider Integration & Settlement Evidence | INRSettle',
    description: 'Review provider boundaries for India settlement: route requirements, funding, payout execution, verified status observations and reconciliation evidence.',
    heading: 'Connect the route. Preserve the operating record.',
    intro: 'Bank and payout providers, funding methods and evidence sources have different responsibilities. Agree those boundaries before an instruction can execute.',
    body: `<section><h2>Confirm the route before connecting</h2><p>Define business eligibility, payment purpose, destination requirements, currencies, limits, fees and operating windows with the relevant parties. A discovery selection on the website is a proposed workflow, not confirmation that a route is available.</p><div class="pairs"><article><h3>Funding responsibility</h3><p>Identify who supplies funding, when it must be available and which record confirms the funding position.</p></article><article><h3>Execution responsibility</h3><p>Agree the provider responsible for the Indian bank leg, its destination validation and its submission and cancellation boundaries.</p></article></div></section>
      <section><h2>Keep execution observable</h2><ol class="strip-list"><li><h3>Record the instruction</h3><p>Bind beneficiary, recipient amount, commercial purpose and agreed terms before provider submission. Retain the external reference and the identity of the authorizing actor.</p></li><li><h3>Track provider observations</h3><p>Preserve provider references and observed outcomes. Verify the origin of incoming status information and handle repeat events without creating a new payout.</p></li><li><h3>Resolve uncertainty deliberately</h3><p>A timeout does not establish whether a payout happened. Confirm the provider outcome before retrying or selecting an alternate route.</p></li><li><h3>Match delivery evidence</h3><p>Reconcile the recipient, amount and relevant provider references. A provider success message alone is not the final settlement record.</p></li></ol></section>
      <section><h2>Validate the handoff together</h2><p>Integration review should cover representative success, rejection, duplicate-event and uncertain-outcome scenarios. Agree how your team receives status, handles action-required cases and stores the final receipt.</p><p>This guide describes the integration model. Provider activation, production access and the available route are confirmed during onboarding.</p><p><a class="text-link" href="/developers">Explore platform integration ${arrow}</a></p></section>`,
  },
  {
    path: '/docs/reconciliation', library: true, words: ['Instruction', 'Provider reference', 'Delivery evidence', 'Receipt'], label: 'Reconciliation', parent: '/docs',
    title: 'INR Settlement Reconciliation Report & Sample CSV | INRSettle',
    description: 'Download a sample settlement report in CSV. Match an invoice to an INR bank credit, trace provider references and investigate a partial payout.',
    heading: 'Reconcile an INR payout.',
    intro: 'Match each invoice to its settlement instruction and the amount credited to the recipient. Try the sample report with one exact match and one short payment.',
    action: ['#sample-report', 'View sample report'],
    lastmod: '2026-12-22',
    body: `<section id="sample-report"><h2>Sample settlement report</h2>
        <p>These two fictional invoices show how to check an INR payout batch. The CSV uses integer paise throughout. Divide by 100 to compare its amounts with a bank statement in rupees.</p>
        <div data-nosnippet>
          <table class="match-report">
            <caption>Example batch · INR</caption>
            <thead><tr><th scope="col">Invoice</th><th scope="col">Expected</th><th scope="col">Credited</th><th scope="col">Shortfall</th></tr></thead>
            <tbody>
              <tr><th scope="row">INV-10482</th><td>12,50,000</td><td>12,50,000</td><td>0</td></tr>
              <tr><th scope="row">INV-10483</th><td>80,000</td><td>79,500</td><td>500</td></tr>
            </tbody>
            <tfoot><tr><th scope="row">Total</th><td>13,30,000</td><td>13,29,500</td><td>500</td></tr></tfoot>
          </table>
        </div>
        <p><a href="/docs/reconciliation-example.csv" download>Download the sample report (CSV)</a></p>
        <p>Join each invoice to its settlement ID, then find the provider reference in the delivery record. For INV-10482, the recorded credit matches the amount due. Confirm the recipient before closing the invoice.</p>
        <p>For INV-10483, keep the ₹500 difference open. Ask the provider to trace DEMO-02 against the credit and any separate fee entry. Record the explanation and supporting evidence before deciding whether any balance remains due.</p>
      </section>
      <section><h2>Start with the authorized instruction</h2><p>Keep the beneficiary, required recipient INR amount, payment purpose and agreed terms together. Your own external reference connects this instruction to your commercial records.</p><p>Compare the observed outcome with those terms. An accepted provider request or a successful status message does not, on its own, establish the final reconciled result.</p></section>
      <section><h2>Build a traceable evidence chain</h2><ol class="strip-list"><li><h3>Preserve the provider reference</h3><p>Record which payout the provider observed, when the observation arrived and which instruction it relates to. Verify the source of status events.</p></li><li><h3>Match the delivery details</h3><p>Check the recipient, expected amount and relevant provider or bank reference. Keep the evidence source attached to the reconciliation record.</p></li><li><h3>Resolve mismatches explicitly</h3><p>A partial credit, rejection or uncertain outcome needs a stated resolution. Do not replace the original instruction or infer a new payout from a timeout.</p></li><li><h3>Retain the final receipt</h3><p>Once the settlement has a supported final result, keep the receipt and its settlement reference with your operational records.</p></li></ol></section>
      <section><h2>Agree your reconciliation handoff</h2><p>Discuss evidence sources, reference mapping, exception ownership and the record your team needs after settlement. Funding methods, provider responsibilities and production availability are confirmed for the proposed route during onboarding.</p><p>The public workspace contains illustrative records. A demo receipt is not evidence of a financial transaction.</p><p><a class="text-link" href="/docs/integration">Review provider responsibilities ${arrow}</a></p></section>`,
  },
  {
    path: '/security', library: true, words: ['Workspace isolation', 'Separate permissions', 'Financial integrity', 'Integration trust'], label: 'Security',
    title: 'Settlement Security & Operating Controls | INRSettle',
    description: 'Review INRSettle security principles for workspace isolation, settlement permissions, financial integrity, event verification and private demo access.',
    heading: 'Clear permissions. Traceable settlement decisions.',
    intro: 'The security model covers both access and financial integrity: who can act, which instruction they authorize and what evidence supports the result.',
    body: `<section><h2>The product security model</h2><div class="pairs"><article><h3>Workspace isolation</h3><p>Scope access to the authenticated workspace and environment. A request should not expose another workspace’s records.</p></article><article><h3>Separate permissions</h3><p>Creating an instruction, authorizing settlement and administering a workspace are separate capabilities. Separation of duties follows the workspace policy.</p></article><article><h3>Financial integrity</h3><p>Authorized terms stay attached to the instruction. Status changes, execution observations and reconciliation need a traceable record.</p></article><article><h3>Integration trust</h3><p>Keep credentials on server boundaries, verify incoming events and use idempotency for retryable operations.</p></article></div><p>These are product design principles. Deployment controls and assurance evidence should be reviewed for the specific engagement with our team.</p></section>
      <section><h2>What the public preview provides</h2><p>The website workspace runs on demonstration data. It has no connected payment provider or financial authorization and does not move money.</p><p>Private walkthroughs can use a shared access code enforced before workspace files are served. That preview gate is not customer account authentication or proof of production readiness.</p></section>
      <section><h2>Commercial intake controls</h2><p>Commercial briefs are stored for authorised founder review. The commercial control center requires the designated operator’s account and a time-limited session. Reviews and status changes are recorded against the opportunity. Commercial assessment, sandbox access and any regulated execution have separate permissions.</p></section><section><h2>Discuss security requirements</h2><p>Contact our team to review your access model, data handling, operating responsibilities and integration acceptance criteria. This page does not claim a certification, regulatory approval or independently audited production deployment.</p><p>For an initial inquiry, share business context only. Do not submit account credentials, identity documents, bank details or sensitive customer records.</p><p><a class="text-link" href="/privacy">Read about inquiry privacy ${arrow}</a></p></section>`,
  },
  {
    path: '/privacy', library: true, words: ['Business context only', 'Correction', 'Deletion'], label: 'Inquiry privacy',
    title: 'Business Inquiry Privacy | INRSettle',
    description: 'Learn what to share in an INRSettle business inquiry, how the team receives your contact details and how to request a correction or deletion.',
    heading: 'Start a conversation. Share only what is needed.',
    intro: 'This notice applies to requests made to INRSettle about a commercial relationship.',
    body: `<section><h2>What we collect</h2><p>The commercial forms ask for business contact details, your company, operating jurisdictions, corridor, indicative volume and requirements, and the full intake form also asks for your role. It records the permitted attribution fields, the notice version, your choices and the submission time. Keep bank details, identity documents, account credentials, wallet addresses and customer information out of your inquiry.</p></section>
      <section><h2>Typing or speaking a brief</h2><p>On the corridor planner, what you type is read in your browser to write the brief, and nothing reaches INRSettle until you send it. If you choose to speak instead, your browser’s own speech service turns your voice into text, such as Google’s in Chrome or Apple’s in Safari, under that provider’s terms. INRSettle receives the text you send, never the audio.</p></section>
      <section><h2>How we use your information</h2><p>INRSettle stores your submission in the private opportunity queue to evaluate the request and contact you using your work email. The earlier contact form can deliver a general inquiry to our team via the configured email or Telegram service. The website collects a short-lived keyed identifier for submission rate limits.</p></section>
      <section><h2>Optional INRP2P introduction</h2><p>Eligible professional applicants can ask us to consider an introduction. We will confirm the proposed recipient and information with you before any sharing. You may withdraw your request by contacting us.</p></section>
      <section><h2>Retention, correction and deletion</h2><p>We retain commercial records for follow-up and applicable recordkeeping obligations. New or declined briefs without activity are eligible for erasure after 180 days. For access, correction, withdrawal or deletion, email <a href="mailto:info@inrsettle.com">info@inrsettle.com</a> and include your reference. We may verify your authority before acting on the request.</p><p>Updated 13 December 2026.</p></section>`,
  },
  ...enterprisePages,
];

// Served with a 404 status for any other address.
export const missing = {
  path: '/404', label: 'Page not found', heading: 'This address leads nowhere.', words: ['No record', 'No route'],
  intro: 'The page may have moved, or the link may be incomplete. Continue from one of these.',
  action: ['/', 'Return to the homepage'],
  index: { title: 'Continue from here', items: [
    ['/products', 'Products', 'Infrastructure for the India leg'], ['/industries', 'Industries', 'Payments shaped by your business'],
    ['/docs', 'Documentation', 'From instruction to final record'], ['/request', 'Commercial contact', 'Bring us a real requirement'],
  ] },
};
