import { buildPlan, currencies, volumes } from './settlement-planner.js';

export const audiences = {
  merchant: 'Merchant or platform', payments: 'Payment provider', liquidity: 'Liquidity provider',
  otc: 'Professional OTC desk', distribution: 'Distribution or technology partner',
};
export const industries = {
  'software-services': 'Software and professional services', marketplace: 'Platforms and marketplaces',
  commerce: 'Digital commerce and subscriptions', 'digital-assets': 'Digital assets and Web3',
  'regulated-trading': 'Regulated trading or financial services', entertainment: 'Non-wagering games and entertainment',
  logistics: 'Logistics and trade services', other: 'Other business activity',
};
export const useCases = {
  'supplier-payments': 'Business invoices and supplier payments', 'merchant-settlement': 'Merchant acceptance and settlement',
  'platform-payouts': 'Corporate or marketplace payouts', 'treasury-liquidity': 'Institutional treasury and liquidity',
  'otc-technology': 'Professional desk or liquidity technology', 'money-gaming': 'Online money gaming, wagering or betting',
  'third-party-accounts': 'Use of unrelated or third-party bank accounts',
};
export const directions = { 'to-india': 'Into India', 'from-india': 'Out of India', both: 'Both directions', undecided: 'Under assessment' };
export const integrations = { manual: 'File-based or operator-led', api: 'API and webhooks', hybrid: 'Both file-based and API', evaluating: 'Under assessment' };
export const timelines = { immediate: 'Within 30 days', quarter: 'Within 90 days', later: 'Later this year', evaluating: 'Under assessment' };
export const allCurrencies = { ...currencies, GBP: 'British pound', INR: 'Indian rupee', other: 'Other or under assessment' };
export const intakeNotice = '2026-12-10';
const digital = new Set(['USDC', 'USDT']);
export const blockedUses = new Set(['money-gaming', 'third-party-accounts']);
export const canDiscussIntroduction = ({ audience, use }) => (audience === 'otc' || audience === 'liquidity') && ['otc-technology', 'treasury-liquidity'].includes(use);

export function commercialBrief(input) {
  const { audience, industry, use, direction, currency, settlementCurrency, volume, integration, timeline, jurisdiction, market } = input;
  if (blockedUses.has(use)) return {
    status: 'Unsupported', route: useCases[use], summary: 'INRSettle does not accept requests for this activity.',
    items: [], blocked: true,
  };
  const asset = digital.has(currency) || digital.has(settlementCurrency) || use === 'otc-technology';
  const highReview = asset || ['digital-assets', 'regulated-trading', 'entertainment'].includes(industry) || ['liquidity', 'otc'].includes(audience);
  const route = direction === 'undecided' ? 'Direction under assessment' : direction === 'both' ? 'Inbound and outbound assessment' : `${currency === 'other' ? 'Currency to confirm' : currency} → ${settlementCurrency === 'other' ? 'currency to confirm' : settlementCurrency}`;
  const base = ['to-india', 'from-india'].includes(direction) && Object.hasOwn(currencies, direction === 'to-india' ? currency : settlementCurrency) && ['supplier-payments', 'merchant-settlement', 'platform-payouts', 'treasury-liquidity'].includes(use)
    ? buildPlan({ direction, currency: direction === 'to-india' ? currency : settlementCurrency, purpose: use, volume }) : null;
  const evidence = base?.checks[1].text ?? 'Identify the contracting entities, commercial purpose and supporting records.';
  const requirements = {
    'software-services': 'Map the invoice currency, contracting entity, applicable purpose code and evidence your bank requires for export proceeds.',
    marketplace: 'Identify the party onboarding sellers and payees, the party controlling funds, and the record linking each payment to the underlying activity.',
    commerce: 'Document the merchant of record, recurring billing consent where applicable, refunds and chargebacks, and the settlement report fields.',
    'digital-assets': 'Document the fiat and asset legs independently. Identify the VDA entity, registration, custody, AML and applicable bank permissions.',
    'regulated-trading': 'Describe instruments, customer locations, permissions and client-money obligations. Keep corporate expenses distinct from client funding and withdrawals.',
    entertainment: 'Confirm the game classification and revenue model. Document subscriptions or digital goods, refund terms and any prizes or entry mechanics.',
    logistics: 'Link invoices, shipment references, pass-through costs and counterparties. Confirm treatment of any freight or third-party charges with the regulated provider.',
    other: 'Identify the contracting entities, permitted purpose, onboarding owner and bank evidence before evaluating providers.',
  };
  const operating = {
    merchant: 'Identify your contracting entity, finance owner, current provider and what evidence your team uses to reconcile collections or payouts.',
    payments: 'Bring a funds-flow diagram, regulated entities, merchant onboarding responsibility, exception ownership and test scenarios for reversals and duplicate events.',
    liquidity: 'Describe the entity’s own funding, currencies, operating windows, committed capacity and escalation process at a business level.',
    otc: 'Describe your desk entity, business client profile, existing controls, order sizes and operating model. A possible INRP2P introduction requires separate consent and operator approval.',
    distribution: 'Identify who owns the client relationship, what activity you can verify and how you would handle client consent and a referral handoff.',
  };
  const timelineDetails = [
    integration === 'evaluating' ? null : integrations[integration],
    volume === 'evaluating' ? null : volumes[volume],
    timeline === 'evaluating' ? null : timelines[timeline],
  ].filter(Boolean);
  const scope = timelineDetails.length ? timelineDetails.join(' · ') + '.' : 'Integration, volume and timing are still open.';
  return {
    status: highReview ? 'Enhanced eligibility review' : 'Commercial assessment', route,
    summary: 'Use this checklist to prepare the workflow for review. Execution, pricing and route coverage require separate confirmation.',
    blocked: false,
    items: [
      ['Jurisdictions and purpose', `${jurisdiction} / ${market}. ${evidence}`],
      ['Evidence to prepare', requirements[industry]],
      ['Operating responsibilities', operating[audience]],
      ['Integration and next step', `${scope} ${asset ? 'Agree the lawful entities, funds flow and banking permissions before discussing any asset movement.' : 'Agree the regulated execution owner, exceptions, delivery evidence and reconciliation before any pilot.'}`],
    ],
  };
}
