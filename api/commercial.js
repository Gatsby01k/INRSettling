import { authConfig, beginOAuth, cookie, csrfToken, digest, fromCookie, random, sessionCookie, validCsrf, validSession, verifyOAuth } from '../landing/server/commercial/auth.mjs';
import { protectedHeaders, readBody, respond, sameOrigin } from '../landing/server/commercial/http.mjs';
import { parseUpdate, stages, uuid } from '../landing/server/commercial/input.mjs';
import { commercialStore } from '../landing/server/commercial/store.mjs';
import { detailView, layout, login, queueView, unavailable } from '../landing/server/commercial/views.mjs';
import { audiences } from '../landing/public/commercial-model.js';

export function createControlHandler({ env = process.env, getStore = () => commercialStore(env), send = fetch } = {}) {
  return async (req, res) => {
    protectedHeaders(res);
    // Native HTML form POSTs need a real Origin even when sending no cross-site referrer.
    res.setHeader('Referrer-Policy', 'same-origin');
    const html = (status, body) => respond(res, status, body, 'text/html');
    const go = (location, cookies) => {
      if (cookies) res.setHeader('Set-Cookie', cookies);
      res.statusCode = 303;
      res.setHeader('Location', location);
      res.end();
    };
    const config = authConfig(env);
    if (!config || !['GET', 'POST'].includes(req.method)) {
      if (config) res.setHeader('Allow', 'GET, POST');
      return html(config ? 405 : 503, unavailable());
    }
    try {
      const store = getStore();
      if (!store) return html(503, unavailable());
      const url = new URL(req.url, config.origin);
      if (req.method === 'GET' && (url.pathname === '/control/callback' || url.searchParams.get('action') === 'callback')) {
        const clear = cookie(config, 'oauth', '', 0);
        res.setHeader('Set-Cookie', clear);
        const actor = await verifyOAuth(config, fromCookie(req, config, 'oauth'), url.searchParams.get('state'), url.searchParams.get('code'), send);
        if (!actor) return html(403, login('Sign-in was denied. Start again using the designated account.'));
        const previous = fromCookie(req, config, 'session');
        if (validSession(previous)) await store.signOut(digest(previous));
        const token = random();
        await store.signIn(actor, digest(token));
        return go('/control', [clear, sessionCookie(config, token)]);
      }
      if (req.method === 'GET' && url.searchParams.get('action') === 'login') {
        const flow = beginOAuth(config);
        return go(flow.url, flow.cookie);
      }
      if (req.method === 'POST' && !sameOrigin(req, config.origin)) return html(403, layout('Request denied', '<h1>Request denied</h1>'));
      const session = fromCookie(req, config, 'session');
      const actor = validSession(session) && await store.session(digest(session), `github:${config.owner}`);
      if (!actor) return html(req.method === 'POST' ? 403 : 401, login());
      const csrf = csrfToken(config, session);
      const enabled = env.COMMERCIAL_INRP2P_INTRODUCTIONS === 'enabled';
      if (req.method === 'POST') {
        let form;
        try { form = await readBody(req, 8192, 'application/x-www-form-urlencoded'); }
        catch (error) { return html(typeof error === 'number' ? error : 400, layout('Invalid submission', '<h1>Invalid submission</h1>')); }
        if (!validCsrf(config, session, form.get('csrf'))) return html(403, layout('Request denied', '<h1>Request denied</h1>'));
        const action = form.get('action');
        if (action === 'logout') {
          await store.signOut(digest(session));
          return go('/control', cookie(config, 'session', '', 0));
        }
        if (action === 'maintain' && form.get('confirm') === 'yes') {
          await store.housekeeping();
          return go('/control?notice=maintained');
        }
        const id = form.get('id');
        if (!uuid.test(id ?? '')) return html(400, layout('Invalid reference', '<h1>Invalid opportunity reference</h1>', csrf));
        const here = `/control?id=${encodeURIComponent(id)}`;
        if (action === 'erase' && form.get('confirm') === 'yes' && /^[1-9]\d{0,8}$/.test(form.get('version') ?? '')) {
          return go(await store.erase(id, Number(form.get('version'))) ? '/control?notice=removed' : `${here}&notice=stale`);
        }
        const change = action === 'update' && parseUpdate(form);
        if (!change) return go(`${here}&notice=invalid`);
        const result = await store.update(id, actor, change, enabled);
        return go(`${here}&notice=${result === 'updated' ? 'saved' : result}`);
      }
      const id = url.searchParams.get('id');
      const notice = url.searchParams.get('notice');
      if (id) {
        const detail = uuid.test(id) && await store.get(id);
        return detail ? html(200, detailView(detail, csrf, notice, enabled)) : html(404, layout('Opportunity unavailable', '<h1>Opportunity unavailable</h1><a href="/control">Return to queue</a>', csrf));
      }
      const stage = url.searchParams.get('stage');
      const audience = url.searchParams.get('audience');
      const rawPage = url.searchParams.get('page');
      const page = /^[1-9]\d{0,2}$/.test(rawPage ?? '') ? Number(rawPage) : 1;
      const filters = { stage: Object.hasOwn(stages, stage) ? stage : null, audience: Object.hasOwn(audiences, audience) ? audience : null, page };
      return html(200, queueView(await store.queue({ ...filters, offset: (page - 1) * 40 }), filters, csrf, notice));
    } catch {
      console.error('[commercial-control] request unavailable');
      return html(503, unavailable());
    }
  };
}

export default createControlHandler();
