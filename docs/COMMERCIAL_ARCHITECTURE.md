# INRSettle commercial product architecture

**Positioning**

Cross-border settlement infrastructure for India. The launch offer is corridor assessment, technical planning and commercial qualification. Pricing, counterparty selection and financial execution follow a separate approval path.

## Product and operating responsibilities

| Product | Customer and job | Commercial proposition | Operating owner and eligibility |
| --- | --- | --- | --- |
| Payments | Merchants and PSPs scoping acceptance, corporate payouts or batch delivery | Implementation and reconciliation for safely repeatable routes | Commercial review. Confirm contracting entity, regulated provider, onboarding owner, intended merchant category, permitted use, rails and returns before agreement. |
| Cross-border settlement | Treasury and payments teams with repeat INR-linked flows | Evidence-ready specifications and an integration path through an authorised party | Commercial review. Confirm FEMA scope, funding owner, account ownership, purpose, denomination, volume and cross-border direction. |
| Digital asset infrastructure | Eligible exchanges, infrastructure teams and professional traders | Diligence on fiat and asset interfaces, potential venue introductions | Enhanced review. Establish responsible entities, banking permission, AML, FIU when applicable, custody, tax and user consent. |
| Liquidity | Professionally governed providers and trading networks | Qualified demand and a clearly scoped operating relationship | Enhanced review. Verify own-account capacity, operating windows, approvals, limits and evidence. Avoid guarantees and upfront rewards for registrations. |
| Treasury | CFOs and operators responsible for evidence, exceptions and obligations | Paid onboarding and recurring workflow support where signed and viable | Sandbox for working settlement flows. Design review for production without claiming treasury balances or inventory. |
| Risk and intelligence | Operations, partner risk and integration owners | A decision record and requirements early enough to avoid rework | Sandbox transaction preflight, first-party public operating guides and manual commercial qualification. Provider rules and live signals require approved sources. |
| Developer infrastructure | Technical teams connecting their own systems | Versioned contracts, sandbox and evidence for integration diligence | Public guides and sandbox OpenAPI. Authenticated sandbox provisions separately. Production keys and live event delivery require provider approval. |

## End-to-end commercial experience

The homepage keeps the quick corridor exploration and example workspace. `/plan` builds a shareable checklist using participant, sector, use, direction, jurisdictions, funding and settlement currencies, volume, integration and timing. Downloading the checklist needs no identity. Contact and consent are requested when sharing the brief. Direct applications at `/request` prefill the appropriate audience and activity from source pages.

`POST /api/opportunities` validates a bounded typed payload, verified origin, consent and UUID. It assigns a review flag and persists the request and audit record in one PostgreSQL transaction. Per-source keyed counters are stored in PostgreSQL. An advisory transaction lock and canonical fingerprint make matching retries a single receipt across instances. The response confirms storage, and qualification remains with the founder.

`/control` is a server-rendered, non-indexed first-party application. GitHub web OAuth uses PKCE and expiring state. The server checks the immutable designated operator ID, stores a hashed eight-hour session and verifies both same-origin and session-bound CSRF on writes. The preview code for `/app` grants no access to the queue. Commercial data has a dedicated database schema and use-specific credentials separate from settlement roles. There are no public opportunity readers or tenant views in this single-operator release.

The founder filters and prioritises work by stage, participant and due date. Each detail shows the original brief, attribution, policy flag, consent and review checklist. Qualifying, accepting and activating a relationship require a new evidence reference. Revenue is stored in INR minor units, and completed activity and changes are recorded with accounting or verification references. Opportunity versions reject changes from stale tabs. A prefilled email follows from the record in the founder’s own mail app. No channel receives applicant data automatically.

## INRP2P introduction

1. A professional desk or liquidity applicant chooses a relevant use and opts in to consideration. The checkbox authorises review of the introduction request.
2. The founder verifies business activity, permissions, relevant contracting entities, partner capability and bank and asset boundaries.
3. The founder confirms the intended recipient and exact data to share. Use a separately agreed contact pathway and share only confirmed business contact and scope. Retain the applicant’s confirmation reference in the review.
4. Once legal and operator approvals are documented, enable the operator setting and record an actual introduction against a qualified opportunity. A withdrawal blocks future state changes back to introduction. INRP2P owns contracting, onboarding, quote, funds, data and settlement.
5. Keep identifiers, cookies, workspaces, databases, credentials, live transactions and evidence independent. An applicant can browse INRP2P’s public information without transmitting their INRSettle brief.

## Design system

- **Identity.** Preserve INRSettle’s wordmark, saffron and teal signature, India atlas and existing settlement sculpture. Existing Sora and Instrument Sans provide product typography.
- **Editorial layout.** Use spacious headlines, typographic registers and ruled lists for complex options. Product art illustrates routing and operations. Industry and partner pages use a compact content-led editorial introduction and a practical operating summary. The public planner and control center use the same form, status and evidence language.
- **Navigation.** Native expandable navigation groups expose product, industry and partner details. Escape closes a group and restores its trigger focus. Breadcrumbs and sitemap entries follow the same page hierarchy. Existing developer URLs remain stable.
- **Interaction.** Prefer native controls, prominent focus, descriptive errors and preserved input on failure. The lightweight home preview and the new brief share the corridor model. Public shell and controls need no third-party JS. Existing motion adapts to reduced-motion settings.
- **Claims.** Use commercial review, enhanced review, sandbox and unsupported as clear operating states. Sample workspace data stays labelled. Rate, liquidity, custody, licence, account and geographic coverage claims require verified evidence.

## Immediate launch strategy

| Period | Activity | Evidence to capture |
| --- | --- | --- |
| First five business days after gates clear | Invite known India-linked B2B exporter finance leads and two authorised PSP relationships to share a real operating requirement. Offer an assisted USD-to-INR or GBP-to-INR reconciliation and ownership review in a narrow pilot cohort. | Qualified briefs with authorised activity, existing provider, named owner, evidence requirements and indicative recurring volume. Validate the selected corridor with a contracted operator. |
| Weeks two and three | Publish the India corridor and provider-diligence guides. Share a specific question and the relevant brief on LinkedIn and in opted-in professional communities. Ask for a concrete reconciliation challenge or merchant segment. | Use campaign links such as `/plan?utm_source=linkedin&utm_campaign=india_invoice_readiness` and `/request?audience=payments&entry=partners&utm_source=referral&utm_campaign=psp_india_scope`. Track qualified and accepted opportunities by source. |
| Weeks three and four | Work one proof-based payment-provider opportunity, one repeatable exporter pattern and any independently eligible desk introduction. Offer controlled integration testing after approval. | Verify signed scope, sandbox completion, named operators and delivery evidence. Record first completed activity and attributable recognised revenue in the queue with a source reference. |
| After first proof of value | Publish an approved, evidence-backed integration note, request introductions from satisfied professional relationships and build the next sector only where repeated demand validates it. | Review retention, repeat activity, fees net of provider costs, operator time, loss and refunds. Stop campaigns that bring registrations with no eligible operating demand. |

### Commercial offers and incentives to test

- Merchant offer. Corridor suitability and reconciliation review with a concrete scope and action list. Test a disclosed fixed integration or setup fee, followed by a recurring workflow fee where the integration reduces manual effort. Collect evidence of willingness to pay before setting prices.
- Payment partner offer. A scoped pilot with onboarding, route responsibilities and reporting acceptance agreed up front. Assess monetisation through contracted implementation, software or permitted revenue share on completed eligible activity after refunds and fees.
- Liquidity and OTC offer. A review of professional desk fit and operating readiness. Keep client ownership and deal responsibilities clear. Test any eligible referral economics only after written permissions, actual activation, invoicing, and finance-approved attribution. Avoid recruitment commissions, earnings claims and volume guarantees.

### Launch campaign copy

| Audience and channel | Message to adapt before sending | Destination and qualification event |
| --- | --- | --- |
| Exporter finance leads via LinkedIn, search and warm introductions | “Can your team trace each overseas invoice to the amount that reached its Indian bank account? INRSettle’s corridor brief helps you map the payer, recipient, approved route and bank evidence. Bring one recurring flow and its reconciliation requirements for review.” | `/plan?audience=merchant&industry=software-services&use=supplier-payments&utm_source=linkedin&utm_campaign=india_invoice_readiness`. Qualified once the business owns a repeatable flow and names a finance decision-maker. |
| Authorised payment providers via professional communities and direct relationships | “If you already serve merchants with an India requirement, bring one use case. We’ll map the onboarding, funding and evidence split and identify what to test in a controlled integration.” | `/request?audience=payments&entry=partners&utm_source=referral&utm_campaign=psp_india_scope`. Qualified after verification of the operator, relevant scope and ownership of a real integration. |
| Professional liquidity operators via opted-in Telegram communities and warm network contacts | “Professional liquidity operators can share their currencies, operating windows and documented capacity for an institutional assessment. Bring the entity and controls you already operate under. Capacity discussions follow eligibility and counterparty review.” | `/request?audience=liquidity&use=treasury-liquidity&entry=partners&utm_source=telegram&utm_campaign=professional_liquidity`. Qualified after proof of permitted scope, relevant capacity and responsible personnel. |
| INRP2P professional desk distribution after operator approval | “Already operate an OTC desk? Describe the requirements of your authorised desk business and ask us to assess whether an introduction for INRP2P desk technology fits. Initial review stays with INRSettle.” | `/request?audience=otc&use=otc-technology&entry=partners&utm_source=inrp2p&utm_campaign=professional_desk`. Track consent, qualified relationships and confirmed introductions. The CTA opens only the commercial brief. |

These are drafts for manual use and consented distribution. Each week log opportunities by campaign, qualified counterparties, accepted proposals, activation, completed activity and recorded revenue. Review contribution as recognised fees less provider costs, refunds and losses, partner share and attributable support time. Test revenue from actual contracts before scaling. Keep customer names, pricing terms and documentation private unless their release is approved.
