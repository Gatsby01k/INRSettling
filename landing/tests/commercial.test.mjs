import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import postgres from 'postgres';
import { createIntakeHandler } from '../../api/opportunities.js';
import { createControlHandler } from '../../api/commercial.js';
import { createStore } from '../server/commercial/store.mjs';
import { commercialBrief } from '../public/commercial-model.js';
import { parseOpportunity } from '../server/commercial/input.mjs';

const sample = {
  audience: 'merchant', industry: 'software-services', use: 'supplier-payments', direction: 'to-india', currency: 'USD', settlementCurrency: 'INR',
  volume: '100k-1m', integration: 'api', timeline: 'quarter', jurisdiction: 'India', market: 'United States', stack: 'Invoice API',
  name: 'Anika Sample', company: '<Example & Partners>', email: 'anika@example.com', role: 'Treasury lead',
  details: 'Reconcile overseas services invoices and bank references.', consent: true, source: 'linkedin', campaign: 'india-invoice-brief',
};

test('planner differentiates regulated assessment, blocks prohibited uses and never infers permission', () => {
  assert.equal(commercialBrief(sample).status, 'Commercial assessment');
  assert.match(commercialBrief(sample).items[1][1], /invoice currency/);
  assert.equal(commercialBrief({ ...sample, currency: 'USDC' }).status, 'Enhanced eligibility review');
  for (const use of ['money-gaming', 'third-party-accounts']) {
    assert.equal(commercialBrief({ ...sample, use }).blocked, true);
    assert.equal(parseOpportunity({ ...sample, use }).error, 'unsupported_use');
  }
  assert.equal(parseOpportunity({ ...sample, consent: false }).error, 'consent_required');
  assert.equal(parseOpportunity({ ...sample, introduction: true }).field, 'introduction');
  assert.equal(parseOpportunity({ ...sample, source: 'anything', campaign: '<script>' }).data.campaign, '');
});

const adminUrl = process.env.TEST_ADMIN_DATABASE_URL;
let admin, sql, server, origin, env, authUser = 123456;
const dbName = 'commercial_test_' + randomUUID().replaceAll('-', '');
const ids = {};
const stateCookie = line => line.split(';')[0];
const open = (path, request) => fetch(origin + path, { redirect: 'manual', ...request });
async function submit(data, id, extra = {}) {
  return open('/api/opportunities', { method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json', 'Idempotency-Key': id, ...extra }, body: JSON.stringify(data) });
}
async function login() {
  const start = await open('/control?action=login');
  assert.equal(start.status, 303);
  const end = new URL(start.headers.get('location'));
  assert.equal(end.searchParams.get('code_challenge_method'), 'S256');
  const state = end.searchParams.get('state');
  return {
    callback: '/control/callback?' + new URLSearchParams({ code: 'synthetic-authorization-code', state }),
    cookie: stateCookie(start.headers.get('set-cookie')),
  };
}

before(async () => {
  if (!adminUrl) return;
  admin = postgres(adminUrl);
  await admin`create database ${admin(dbName)}`;
  const dbUrl = new URL(adminUrl); dbUrl.pathname = '/' + dbName;
  sql = postgres(dbUrl.href);
  const migration = await readFile(new URL('../sql/001-commercial.sql', import.meta.url), 'utf8');
  const migrator = postgres(dbUrl.href, { max: 1 });
  try {
    await migrator.unsafe(migration);
    await migrator.unsafe(migration);
  } finally { await migrator.end(); }
  const store = createStore(sql);
  env = { COMMERCIAL_INTAKE: 'enabled', COMMERCIAL_RATE_KEY: 'ab'.repeat(32), COMMERCIAL_AUTH_KEY: 'ef'.repeat(32),
    COMMERCIAL_OAUTH_CLIENT_ID: 'synthetic', COMMERCIAL_OAUTH_CLIENT_SECRET: 'synthetic', COMMERCIAL_OWNER_ID: '123456' };
  const intake = createIntakeHandler({ env, getStore: () => store });
  const send = async (href, request) => {
    if (href.endsWith('access_token')) {
      assert.match(request.body.get('code_verifier'), /^[\w-]{43}$/);
      return Response.json({ access_token: 'synthetic-oauth-token' });
    }
    assert.equal(request.headers.Authorization, 'Bearer synthetic-oauth-token');
    return Response.json({ id: authUser });
  };
  const adminHandler = createControlHandler({ env, getStore: () => store, send });
  server = createServer((req, res) => req.url.startsWith('/api/opportunities') ? intake(req, res) : adminHandler(req, res));
  await new Promise((resolve, reject) => server.listen(0, '127.0.0.1', resolve).once('error', reject));
  origin = 'http://127.0.0.1:' + server.address().port;
  env.COMMERCIAL_SITE_URL = origin;
});
after(async () => {
  if (server?.listening) await new Promise(resolve => server.close(resolve));
  if (sql) await sql.end();
  if (admin) { await admin`drop database if exists ${admin(dbName)}`; await admin.end(); }
});

test('merchant, PSP, liquidity and OTC briefs are written durably with gated intake and safe retries', { skip: !adminUrl }, async () => {
  assert.deepEqual(await (await open('/api/opportunities')).json(), { available: true });
  assert.equal((await submit(sample, randomUUID(), { Origin: 'https://other.example' })).status, 403);
  assert.equal((await submit({ ...sample, use: 'money-gaming' }, randomUUID())).status, 422);

  for (const audience of ['merchant', 'payments', 'liquidity', 'otc']) {
    const id = randomUUID();
    ids[audience] = id;
    const data = ['liquidity', 'otc'].includes(audience)
      ? { ...sample, audience, use: 'otc-technology', industry: 'digital-assets', introduction: true } : { ...sample, audience };
    const responses = await Promise.all([submit(data, id), submit(data, id)]);
    await Promise.all(responses.map(async response => {
      assert.equal(response.status, 202);
      assert.deepEqual(await response.json(), { reference: id });
    }));
    assert.equal((await submit({ ...data, details: 'Different commercial requirements.' }, id)).status, 409);
  }
  const [result] = await sql`select count(*)::int as count, count(distinct opportunity_id)::int as unique_count from commercial.event`;
  assert.deepEqual({ ...result }, { count: 4, unique_count: 4 });
  for (let count = 0; count < 4; count++) assert.equal((await submit(sample, randomUUID())).status, 202);
  assert.equal((await submit(sample, randomUUID())).status, 429);
  env.COMMERCIAL_INTAKE = 'closed';
  assert.equal((await submit(sample, randomUUID())).status, 503);
  env.COMMERCIAL_INTAKE = 'enabled';
});

test('control center requires named identity, origin, session and CSRF and records only authorised changes', { skip: !adminUrl }, async () => {
  const unauthenticated = await open('/control?id=' + ids.otc);
  assert.equal(unauthenticated.status, 401);
  assert.match(unauthenticated.headers.get('cache-control'), /no-store/);
  assert.equal(unauthenticated.headers.get('referrer-policy'), 'same-origin');

  let attempt = await login();
  assert.equal((await open(attempt.callback.replace('state=', 'discarded='), { headers: { Cookie: attempt.cookie } })).status, 403);
  authUser++;
  attempt = await login();
  assert.equal((await open(attempt.callback, { headers: { Cookie: attempt.cookie } })).status, 403);
  authUser--;
  attempt = await login();
  const signed = await open(attempt.callback, { headers: { Cookie: attempt.cookie } });
  assert.equal(signed.status, 303);
  const cookie = stateCookie(signed.headers.getSetCookie().find(line => line.startsWith('inr_commercial_session=')));
  const detailUrl = '/control?id=' + ids.otc;
  const response = await open(detailUrl, { headers: { Cookie: cookie } });
  assert.equal(response.status, 200);
  const page = await response.text();
  assert.match(page, /&lt;Example &amp; Partners&gt;/);
  const csrf = page.match(/name="csrf" value="([^"]+)"/)[1];
  const change = { csrf, id: ids.otc, action: 'update', next: 'Assess responsible entity', due: '2027-01-08', integration: 'scoped',
    version: 1, introduction: 'none', revenue: '0', evidence: '', stage: 'reviewing' };
  const edit = (fields, headers = {}) => open('/control', {
    method: 'POST', body: new URLSearchParams({ ...change, ...fields }),
    headers: { Cookie: cookie, Origin: origin, ...headers },
  });
  assert.equal((await edit({}, { Origin: 'https://other.example' })).status, 403);
  assert.equal((await edit({ csrf: '' })).status, 403);
  assert.match((await edit({})).headers.get('location'), /notice=saved/);
  assert.match((await edit({})).headers.get('location'), /notice=stale/);
  assert.match((await edit({ version: 2, stage: 'qualified' })).headers.get('location'), /evidence_required/);
  assert.match((await edit({ version: 2, stage: 'qualified', evidence: 'Verified operator D-7' })).headers.get('location'), /notice=saved/);
  assert.match((await edit({ version: 3, stage: 'qualified', introduction: 'introduced', evidence: 'Intake record I-9' })).headers.get('location'), /introduction_blocked/);
  env.COMMERCIAL_INRP2P_INTRODUCTIONS = 'enabled';
  assert.match((await edit({ version: 3, stage: 'qualified', introduction: 'introduced', evidence: 'Confirmed introduction I-9' })).headers.get('location'), /notice=saved/);
  assert.match((await edit({ version: 4, stage: 'accepted', introduction: 'withdrawn', evidence: 'Signed agreement A-1' })).headers.get('location'), /notice=saved/);
  assert.match((await edit({ version: 5, stage: 'active', introduction: 'withdrawn', revenue: '120.20', completed: '2', evidence: 'Accounting record R-1' })).headers.get('location'), /notice=saved/);
  const queue = await (await open('/control', { headers: { Cookie: cookie } })).text();
  assert.match(queue, /₹120.20/);
  assert.match(queue, /Completed activity<\/dt><dd>2<\/dd>/);
  assert.match((await edit({ action: 'erase', version: 6, confirm: 'yes' })).headers.get('location'), /notice=removed/);
  assert.equal((await open(detailUrl, { headers: { Cookie: cookie } })).status, 404);
  assert.equal((await sql`select 1 from commercial.event where opportunity_id = ${ids.otc}`).length, 0);
  assert.equal((await edit({ action: 'logout' })).status, 303);
  assert.equal((await open('/control', { headers: { Cookie: cookie } })).status, 401);
});
