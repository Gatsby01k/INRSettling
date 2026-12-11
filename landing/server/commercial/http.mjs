export function siteOrigin(env) {
  try {
    const url = new URL(env.COMMERCIAL_SITE_URL || env.SITE_URL);
    const loopback = !env.VERCEL && url.protocol === 'http:' && url.hostname === '127.0.0.1';
    if ((url.protocol === 'https:' || loopback) && !url.username && !url.password && url.pathname === '/' && !url.search && !url.hash) return url.origin;
  } catch { /* Configuration is absent or malformed. */ }
  return null;
}

export function sameOrigin(req, origin) {
  const site = req.headers['sec-fetch-site'];
  return req.headers.origin === origin && (!site || site === 'same-origin');
}

export function protectedHeaders(res) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow, nosnippet');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'self'; img-src 'self'; font-src 'self'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'");
}

export function respond(res, status, content, type = 'application/json') {
  res.statusCode = status;
  res.setHeader('Content-Type', `${type}; charset=utf-8`);
  res.end(type === 'application/json' ? JSON.stringify(content) : content);
}

export async function readBody(req, limit, mediaType) {
  if (req.headers['content-type']?.split(';')[0].toLowerCase().trim() !== mediaType) throw 415;
  if (Number(req.headers['content-length']) > limit) throw 413;
  if (req.body !== undefined) {
    const supplied = typeof req.body === 'string' || Buffer.isBuffer(req.body) ? req.body : JSON.stringify(req.body);
    if (Buffer.byteLength(supplied) > limit) throw 413;
    if (mediaType === 'application/json') return JSON.parse(supplied.toString());
    // Vercel can parse urlencoded bodies before calling the function.
    if (typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
      if (Object.values(req.body).some(value => typeof value !== 'string')) throw 400;
      return new URLSearchParams(req.body);
    }
    return new URLSearchParams(supplied.toString());
  }
  const chunks = [];
  let size = 0;
  for await (const bytes of req) {
    const chunk = Buffer.from(bytes);
    size += chunk.length;
    if (size > limit) throw 413;
    chunks.push(chunk);
  }
  const body = Buffer.concat(chunks).toString('utf8');
  return mediaType === 'application/json' ? JSON.parse(body) : new URLSearchParams(body);
}

export const escape = value => String(value ?? '').replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
