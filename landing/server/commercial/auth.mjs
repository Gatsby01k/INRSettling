import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { siteOrigin } from './http.mjs';

export const random = () => randomBytes(32).toString('base64url');
export const digest = value => createHash('sha256').update(value).digest('hex');
const secretPattern = /^[A-Za-z0-9_-]{43}$/;
const sessionHours = 8;
const flowMinutes = 10;

export function authConfig(env) {
  const origin = siteOrigin(env);
  const { COMMERCIAL_OAUTH_CLIENT_ID: client, COMMERCIAL_OAUTH_CLIENT_SECRET: secret,
    COMMERCIAL_OWNER_ID: owner, COMMERCIAL_AUTH_KEY: key } = env;
  if (!origin || !client || !secret || !/^[1-9]\d{0,15}$/.test(owner ?? '') || !/^[a-f0-9]{64}$/i.test(key ?? '')) return null;
  return { origin, client, secret, owner, key: Buffer.from(key, 'hex'), callback: `${origin}/control/callback` };
}

const cookieName = (name, config) => `${config.origin.startsWith('https:') ? '__Host-' : ''}inr_commercial_${name}`;
export function cookie(config, name, value, maxAge) {
  const secure = config.origin.startsWith('https:') ? '; Secure' : '';
  return `${cookieName(name, config)}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; SameSite=Lax${secure}`;
}
export function fromCookie(req, config, name) {
  const prefix = `${cookieName(name, config)}=`;
  const matches = (req.headers.cookie || '').split(';').map(part => part.trim()).filter(part => part.startsWith(prefix));
  return matches.length === 1 ? matches[0].slice(prefix.length) : '';
}
const sign = (key, value) => createHmac('sha256', key).update(value).digest('base64url');
function equal(a, b) {
  return typeof b === 'string' && secretPattern.test(b) && timingSafeEqual(Buffer.from(a), Buffer.from(b));
}
export const csrfToken = (config, session) => sign(config.key, `csrf:${session}`);
export const validCsrf = (config, session, token) => equal(csrfToken(config, session), token);
export const validSession = token => secretPattern.test(token);
export const sessionCookie = (config, token) => cookie(config, 'session', token, sessionHours * 3600);

export function beginOAuth(config) {
  const state = random();
  const verifier = random();
  const expiry = Date.now() + flowMinutes * 60_000;
  const value = `${state}.${verifier}.${expiry}`;
  const flow = `${value}.${sign(config.key, `oauth:${value}`)}`;
  const url = new URL('https://github.com/login/oauth/authorize');
  url.search = new URLSearchParams({ client_id: config.client, redirect_uri: config.callback, state, allow_signup: 'false',
    code_challenge: createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256' });
  return { url: url.href, cookie: cookie(config, 'oauth', flow, flowMinutes * 60) };
}

export async function verifyOAuth(config, flow, state, code, send = fetch) {
  const [original, verifier, expiry, signature, extra] = flow.split('.');
  if (extra !== undefined || !secretPattern.test(original ?? '') || !secretPattern.test(verifier ?? '') || !/^\d{13}$/.test(expiry ?? '')
    || Number(expiry) <= Date.now() || !equal(original, state) || !equal(sign(config.key, `oauth:${original}.${verifier}.${expiry}`), signature)
    || typeof code !== 'string' || !/^[a-zA-Z0-9_-]{10,256}$/.test(code)) return null;
  const tokenResponse = await send('https://github.com/login/oauth/access_token', {
    method: 'POST', headers: { Accept: 'application/json' }, redirect: 'error', signal: AbortSignal.timeout(5000),
    body: new URLSearchParams({ client_id: config.client, client_secret: config.secret, code, code_verifier: verifier, redirect_uri: config.callback }),
  });
  if (!tokenResponse.ok) return null;
  const token = (await tokenResponse.json()).access_token;
  if (typeof token !== 'string' || !token) return null;
  const identity = await send('https://api.github.com/user', {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'INRSettle-Commercial' },
    redirect: 'error', signal: AbortSignal.timeout(5000),
  });
  if (!identity.ok) return null;
  const { id } = await identity.json();
  return Number.isSafeInteger(id) && String(id) === config.owner ? `github:${id}` : null;
}
