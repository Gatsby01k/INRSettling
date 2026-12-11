import { authConfig } from '../landing/server/commercial/auth.mjs';
import { createHmac } from 'node:crypto';
import { commercialStore } from '../landing/server/commercial/store.mjs';
import { fingerprint, parseOpportunity, uuid } from '../landing/server/commercial/input.mjs';
import { protectedHeaders, readBody, respond, sameOrigin, siteOrigin } from '../landing/server/commercial/http.mjs';

export function createIntakeHandler({ env = process.env, getStore = () => commercialStore(env) } = {}) {
  return async (req, res) => {
    protectedHeaders(res);
    const origin = siteOrigin(env);
    const enabled = authConfig(env) && env.COMMERCIAL_INTAKE === 'enabled' && /^[a-f0-9]{64}$/i.test(env.COMMERCIAL_RATE_KEY ?? '');
    if (!['GET', 'POST'].includes(req.method)) {
      res.setHeader('Allow', 'GET, POST');
      return respond(res, 405, { error: 'method_not_allowed' });
    }
    if (req.method === 'POST' && (!origin || !sameOrigin(req, origin))) return respond(res, 403, { error: 'origin_not_allowed' });
    let store;
    try { store = enabled && getStore(); } catch { /* Fail closed on invalid configuration. */ }
    if (req.method === 'GET') {
      try {
        if (store) await store.ready();
        return respond(res, 200, { available: Boolean(store) });
      } catch { return respond(res, 200, { available: false }); }
    }
    if (!store) return respond(res, 503, { error: 'unavailable' });
    const requestId = req.headers['idempotency-key'];
    if (!uuid.test(requestId ?? '') || typeof requestId !== 'string') return respond(res, 400, { error: 'invalid_request_id' });
    let raw;
    try { raw = await readBody(req, 8000, 'application/json'); }
    catch (error) { return respond(res, typeof error === 'number' ? error : 400, { error: 'invalid_body' }); }
    const { data, review, error, field } = parseOpportunity(raw);
    if (error) return respond(res, 422, { error, field });
    const ip = env.VERCEL ? req.headers['x-vercel-forwarded-for'] : req.socket?.remoteAddress;
    const sourceKey = createHmac('sha256', Buffer.from(env.COMMERCIAL_RATE_KEY, 'hex')).update(String(ip || 'unknown').split(',')[0].trim()).digest('hex');
    try {
      const id = requestId.toLowerCase();
      const result = await store.submit({ id, fingerprint: fingerprint(data), data, review, sourceKey });
      if (result === 'conflict') return respond(res, 409, { error: 'submission_conflict' });
      if (result === 'limited') {
        res.setHeader('Retry-After', '600');
        return respond(res, 429, { error: 'rate_limited' });
      }
      if (result !== 'received') return respond(res, 503, { error: 'unavailable' });
      return respond(res, 202, { reference: id });
    } catch {
      console.error('[commercial-intake] storage unavailable');
      return respond(res, 503, { error: 'unavailable' });
    }
  };
}

export default createIntakeHandler();
