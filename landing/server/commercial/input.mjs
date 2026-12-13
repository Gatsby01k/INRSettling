import { createHash } from 'node:crypto';
import * as model from '../../public/commercial-model.js';
import { volumes } from '../../public/settlement-planner.js';

export const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const email = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;
const shortControls = /[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/u;
const narrativeControls = /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f\u202a-\u202e\u2066-\u2069]/u;
const options = { audience: model.audiences, industry: model.industries, use: model.useCases, direction: model.directions,
  currency: model.allCurrencies, settlementCurrency: model.allCurrencies, volume: volumes, integration: model.integrations, timeline: model.timelines };
export const channels = { direct: 'Direct', linkedin: 'LinkedIn', telegram: 'Telegram', search: 'Organic search', referral: 'Referral', inrp2p: 'INRP2P', community: 'Professional community' };
export const entries = { intake: 'Commercial intake', planner: 'Corridor planner', products: 'Products', industries: 'Industries', partners: 'Partnerships', developers: 'Developers' };

export function parseOpportunity(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || raw.website) return { error: 'invalid_fields' };
  const data = {};
  for (const [key, choices] of Object.entries(options)) {
    if (typeof raw[key] !== 'string' || !Object.hasOwn(choices, raw[key])) return { error: 'invalid_fields', field: key };
    data[key] = raw[key];
  }
  if (model.blockedUses.has(data.use)) return { error: 'unsupported_use', field: 'use' };
  for (const [key, max, min] of [['name', 100, 2], ['company', 150, 2], ['email', 254, 5], ['role', 100, 2], ['jurisdiction', 100, 2],
    ['market', 100, 2], ['stack', 350, 0], ['details', 900, 10]]) {
    const value = typeof raw[key] === 'string' ? raw[key].trim().normalize('NFC') : '';
    const controls = key === 'details' || key === 'stack' ? narrativeControls : shortControls;
    // The corridor planner does not ask for a job title, so a brief may come without one.
    const least = key === 'role' && value === '' ? 0 : min;
    if (value.length < least || value.length > max || controls.test(value)) return { error: 'invalid_fields', field: key };
    data[key] = key === 'email' ? value.toLowerCase() : value;
  }
  if (!email.test(data.email)) return { error: 'invalid_fields', field: 'email' };
  if (raw.consent !== true) return { error: 'consent_required', field: 'consent' };
  if (raw.introduction === true && !model.canDiscussIntroduction(data)) return { error: 'invalid_fields', field: 'introduction' };
  data.introduction = raw.introduction === true;
  data.source = typeof raw.source === 'string' && Object.hasOwn(channels, raw.source) ? raw.source : 'direct';
  data.entry = typeof raw.entry === 'string' && Object.hasOwn(entries, raw.entry) ? raw.entry : 'intake';
  data.campaign = typeof raw.campaign === 'string' && /^[a-z0-9][a-z0-9_-]{0,59}$/.test(raw.campaign) ? raw.campaign : '';
  return { data, review: model.commercialBrief(data).status === 'Enhanced eligibility review' ? 'enhanced' : 'standard' };
}

export function fingerprint(data) {
  return createHash('sha256').update(JSON.stringify(data)).digest('hex');
}

export const stages = {
  new: 'New', reviewing: 'In review', qualified: 'Qualified', accepted: 'Commercially accepted',
  active: 'Activated', declined: 'Declined',
};
export const transitions = {
  new: ['reviewing', 'declined'], reviewing: ['qualified', 'declined'], qualified: ['reviewing', 'accepted', 'declined'],
  accepted: ['qualified', 'active', 'declined'], active: ['accepted', 'declined'], declined: ['reviewing'],
};
export const readiness = { unassessed: 'Unassessed', scoped: 'Requirements scoped', sandbox: 'Sandbox validated', ready: 'Integration ready' };
export const introductions = { none: 'No action', considering: 'Under review', introduced: 'Introduction made', withdrawn: 'Permission withdrawn' };

export function parseUpdate(form) {
  const version = Number(form.get('version'));
  const stage = form.get('stage');
  const integration = form.get('integration');
  const intro = form.get('introduction');
  const next = form.get('next')?.trim() || '';
  const due = form.get('due') || null;
  const evidence = form.get('evidence')?.trim() || '';
  const revenue = form.get('revenue');
  const completed = form.get('completed') || '0';
  if (!Number.isSafeInteger(version) || version < 1 || !Object.hasOwn(stages, stage) || !Object.hasOwn(readiness, integration) || !Object.hasOwn(introductions, intro)
    || next.length > 250 || evidence.length > 500 || narrativeControls.test(next + evidence) || !/^\d{1,12}(?:\.\d{1,2})?$/.test(revenue ?? '') || !/^\d{1,9}$/.test(completed)
    || (due && (!/^20\d\d-\d\d-\d\d$/.test(due) || !Number.isFinite(Date.parse(due)) || new Date(due).toISOString().slice(0, 10) !== due))) return null;
  const [whole, fraction = ''] = revenue.split('.');
  return { version, stage, integration, intro, next, due, evidence, completed: Number(completed), revenueMinor: BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0')) };
}
