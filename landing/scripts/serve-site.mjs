// Local preview with the same inquiry handler and workspace access middleware.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { dirname, resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import contact from '../../api/contact.js';
import intake from '../../api/opportunities.js';
import control from '../../api/commercial.js';
import middleware from '../../middleware.js';
import { Readable } from 'node:stream';
import { legacyRedirects } from '../content/pages.mjs';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../public');
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.otf': 'font/otf', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain', '.md': 'text/plain; charset=utf-8', '.json': 'application/json; charset=utf-8', '.csv': 'text/csv; charset=utf-8' };
const server = createServer(async (req, res) => {
  let path;
  try { path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); } catch { res.writeHead(400).end(); return; }
  if (path.startsWith('/api/')) res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  if (path === '/api/contact') return contact(req, res);
  if (path === '/api/opportunities') return intake(req, res);
  if (['/api/commercial', '/control', '/control/callback'].includes(path)) return control(req, res);
  if (path === '/app' || path.startsWith('/app/')) {
    res.setHeader('X-Robots-Tag', 'noindex, nofollow, nosnippet');
    const hasBody = !['GET', 'HEAD'].includes(req.method);
    const request = new Request(new URL(req.url, 'http://' + req.headers.host), {
      method: req.method, headers: req.headers,
      ...(hasBody ? { body: Readable.toWeb(req), duplex: 'half' } : {}),
    });
    const response = await middleware(request);
    if (response) {
      response.headers.forEach((value, name) => { if (name !== 'set-cookie') res.setHeader(name, value); });
      const cookies = response.headers.getSetCookie();
      if (cookies.length) res.setHeader('Set-Cookie', cookies);
      res.writeHead(response.status);
      res.end(req.method === 'HEAD' ? undefined : Buffer.from(await response.arrayBuffer()));
      return;
    }
  }
  if (!['GET', 'HEAD'].includes(req.method)) { res.writeHead(405).end(); return; }
  const legacyTarget = legacyRedirects[path.replace(/\.html$/, '')];
  if (legacyTarget) {
    const destination = new URL(legacyTarget, 'http://localhost');
    res.writeHead(308, { Location: destination.pathname + new URL(req.url, 'http://localhost').search + destination.hash });
    res.end();
    return;
  }
  let file = resolve(root, '.' + path);
  if (!file.startsWith(root + sep) && file !== root) { res.writeHead(403).end(); return; }
  try {
    // Vercel cleanUrls also accepts an old .html URL for an existing page.
    if (path.endsWith('.html') && !path.endsWith('/index.html')) {
      const clean = path.slice(0, -5);
      await stat(resolve(root, '.' + clean, 'index.html'));
      res.writeHead(308, { Location: clean + new URL(req.url, 'http://localhost').search });
      res.end();
      return;
    }
    const info = await stat(file);
    let canonicalPath = path;
    if (info.isDirectory()) {
      file = resolve(file, 'index.html');
      if (path !== '/') canonicalPath = path.replace(/\/+$/, '');
    } else if (path.endsWith('/index.html')) {
      canonicalPath = path.slice(0, -11) || '/';
    }
    if (canonicalPath !== path) {
      res.writeHead(308, { Location: canonicalPath + new URL(req.url, 'http://localhost').search });
      res.end();
      return;
    }
    const bytes = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(req.method === 'HEAD' ? undefined : bytes);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(req.method === 'HEAD' ? undefined : await readFile(resolve(root, '404.html')).catch(() => 'Page not found'));
  }
});
server.listen(Number(process.env.PORT || 8080), '127.0.0.1', () => console.log('INRSettle preview: http://127.0.0.1:' + server.address().port));
