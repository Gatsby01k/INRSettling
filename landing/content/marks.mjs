// Small drawings used by both the page content and the templates.
export const arrow = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15m-5-5 5 5-5 5"/></svg>';

// The mark that stands for each thing a page names: a step of its flow, a part of its
// operating model, a row of its sheet, a heading in a list of steps or a pair of cards.
// The templates look a title up here; one that is not listed simply has no mark.
export const SIGNS = {
  // What an industry or a partner follows
  'Service invoice': 'invoice', 'Bank credit': 'bank', 'Ledger match': 'match',
  'Customer order': 'cart', 'Seller obligation': 'store', 'Payout evidence': 'evidence',
  'Order': 'cart', 'Refunds and fees': 'exchange', 'Net settlement': 'receipt',
  'Fiat leg': 'bank', 'Asset leg': 'token', 'Reporting record': 'book',
  'Corporate funds': 'treasury', 'Client funds': 'wallet', 'Control owner': 'shield',
  'Business model': 'business', 'Game classification': 'game', 'Payment review': 'review',
  'Freight invoice': 'truck', 'Bank reference': 'bank', 'Reconciliation': 'match',
  'Merchant onboarding': 'store', 'Payment execution': 'send', 'Settlement evidence': 'evidence',
  'Funding owner': 'treasury', 'Operating window': 'clock', 'Capacity review': 'chart',
  'Desk scope': 'desk', 'Eligibility review': 'checklist', 'Consented handoff': 'exchange',
  'Business introduction': 'contact', 'Qualification': 'seal', 'Agreed scope': 'checklist',
  // The operating model of a product
  'Acceptance': 'card', 'Corporate and batch payouts': 'batch', 'Provider orchestration': 'network',
  'Inbound': 'border', 'Outbound': 'send', 'Exception ownership': 'alert',
  'Business model and permissions': 'business', 'Money and custody boundaries': 'lock', 'Professional desks': 'desk',
  'Capacity': 'chart', 'Counterparties': 'users',
  'Funding visibility': 'eye', 'Evidence and returns': 'evidence', 'Integration scope': 'code',
  'Counterparty qualification': 'seal', 'Transaction preflight': 'checklist', 'Decision evidence': 'evidence',
  // The two directions of a settlement
  'Overseas payer': 'globe', 'Execution review': 'review', 'Indian recipient': 'rupee', 'Indian payer': 'rupee', 'Overseas beneficiary': 'globe',
  // The rows of a sheet
  'Availability': 'calendar', 'Bring to the discussion': 'contact', 'Related resource': 'book', 'Start here': 'flag',
  'Activation': 'key', 'Infrastructure': 'platform', 'Intake': 'checklist', 'Timing': 'clock', 'Commercial terms': 'exchange',
  'Access, operating controls and data handling': 'lock', 'What the commercial workflow collects': 'checklist', 'Tell us what your business needs': 'contact',
  // Steps and pairs written out in the documentation
  'Prepare the instruction': 'send', 'Authorize and observe': 'key', 'Reconcile the result': 'match',
  'Define the recipient and terms': 'user', 'Check requirements before authorization': 'checklist', 'Observe execution': 'eye', 'Reconcile and retain the result': 'receipt',
  'Record the instruction': 'send', 'Track provider observations': 'pulse', 'Resolve uncertainty deliberately': 'alert', 'Match delivery evidence': 'match',
  'Preserve the provider reference': 'evidence', 'Match the delivery details': 'match', 'Resolve mismatches explicitly': 'alert', 'Retain the final receipt': 'receipt',
  'Workspace and environment': 'platform', 'Safe retries': 'shield', 'Event delivery': 'pulse', 'Evidence and receipts': 'receipt',
  'Provider integration': 'network', 'Platform integration': 'platform', 'Operating controls': 'sliders', 'Reconciliation and receipts': 'receipt',
  'Funding responsibility': 'treasury', 'Execution responsibility': 'route',
  'Workspace isolation': 'lock', 'Separate permissions': 'key', 'Financial integrity': 'seal', 'Integration trust': 'shield',
};
