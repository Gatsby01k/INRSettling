import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { pages } from '../content/pages.mjs';
import { readFile } from 'node:fs/promises';

const repo = new URL('../../', import.meta.url);
const origin = 'https://www.inrsettle.com';
const paths = ['/', ...pages.map(page => page.path)];
let preview;
let base;
const documents = new Map();

before(async () => {
  preview = spawn(process.execPath, ['landing/scripts/serve-site.mjs'], {
    cwd: repo, env: { ...process.env, APP_ACCESS_CODE: '', PORT: '0' }, stdio: ['ignore', 'pipe', 'pipe'],
  });
  base = await new Promise((resolve, reject) => {
    let output = '';
    let errors = '';
    const timer = setTimeout(() => reject(new Error('Preview startup timed out')), 10000);
    preview.stderr.on('data', data => { errors += data; });
    preview.once('error', error => { clearTimeout(timer); reject(error); });
    preview.once('exit', code => { clearTimeout(timer); reject(new Error(`Preview exited ${code}: ${errors}`)); });
    preview.stdout.on('data', data => {
      output += data;
      const match = output.match(/http:\/\/127\.0\.0\.1:\d+/);
      if (match) { clearTimeout(timer); resolve(match[0]); }
    });
  });
  for (const path of paths) {
    const response = await fetch(base + path, { redirect: 'manual' });
    assert.equal(response.status, 200, path);
    assert.match(response.headers.get('content-type'), /text\/html/);
    documents.set(path, await response.text());
  }
});

after(() => { preview?.kill(); });

function meta(html, kind, key) {
  return [...html.matchAll(/<meta\b[^>]*>/g)].filter(([tag]) => tag.includes(`${kind}="${key}"`))
    .map(([tag]) => tag.match(/content="([^"]*)"/)[1]);
}

test('public pages serve unique searchable titles and canonical metadata before JavaScript', () => {
  const titles = new Set();
  const descriptions = new Set();
  for (const [path, html] of documents) {
    const matches = [...html.matchAll(/<title>([^<]+)<\/title>/g)];
    assert.equal(matches.length, 1, path);
    titles.add(matches[0][1]);
    const description = meta(html, 'name', 'description');
    assert.equal(description.length, 1, path);
    descriptions.add(description[0]);
    const canonical = [...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)];
    assert.equal(canonical.length, 1, path);
    assert.equal(canonical[0][1], origin + path);
    assert.equal(meta(html, 'property', 'og:url')[0], canonical[0][1]);
    assert.match(meta(html, 'name', 'robots')[0], /^index, follow/);
    assert.equal([...html.matchAll(/<h1\b/g)].length, 1, path);
    assert.match(html, /<html lang="en">/);
  }
  assert.equal(titles.size, paths.length);
  assert.equal(descriptions.size, paths.length);
});

test('site identity and breadcrumbs contain valid, consistent JSON-LD', () => {
  for (const [path, html] of documents) {
    const match = html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/);
    assert.ok(match, path);
    const schema = JSON.parse(match[1]);
    assert.equal(schema['@context'], 'https://schema.org');
    const website = schema['@graph'].find(item => item['@type'] === 'WebSite');
    const organization = schema['@graph'].find(item => item['@type'] === 'Organization');
    assert.equal(website.name, 'INRSettle');
    assert.equal(website.url, origin + '/');
    assert.equal(organization.email, 'info@inrsettle.com');
    assert.ok(organization.logo.url.startsWith(origin + '/assets/'));
    if (path !== '/') {
      const crumbs = schema['@graph'].find(item => item['@type'] === 'BreadcrumbList');
      assert.equal(crumbs.itemListElement.at(-1).item, origin + path);
      assert.equal(crumbs.itemListElement[0].position, 1);
    }
    assert.ok(!schema['@graph'].some(item => item.aggregateRating || item['@type'] === 'SearchAction'));
  }
});

test('sitemap lists only canonical public pages and robots allows noindex to be seen', async () => {
  const response = await fetch(base + '/sitemap.xml');
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type'), /application\/xml/);
  const sitemap = await response.text();
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1]);
  assert.deepEqual(urls.sort(), paths.map(path => origin + path).sort());
  assert.match(sitemap, /xmlns="http:\/\/www.sitemaps.org\/schemas\/sitemap\/0.9"/);
  const robotsResponse = await fetch(base + '/robots.txt');
  assert.equal(robotsResponse.status, 200);
  const robots = await robotsResponse.text();
  assert.match(robots, /Sitemap: https:\/\/www\.inrsettle\.com\/sitemap\.xml/);
  assert.ok(!/Disallow:\s*\/app/.test(robots));
});

// A JPEG says its size in its frame header, the first segment marked C0 to C3.
function jpegSize(file) {
  assert.equal(file.readUInt16BE(0), 0xffd8, 'starts as a JPEG');
  for (let at = 2; at < file.length; at += 2 + file.readUInt16BE(at + 2)) if ([0xffc0, 0xffc1, 0xffc2, 0xffc3].includes(file.readUInt16BE(at))) return [file.readUInt16BE(at + 7), file.readUInt16BE(at + 5)];
}

test('social previews reference a publicly readable 1200 × 630 JPEG', async () => {
  const images = new Set();
  for (const html of documents.values()) {
    assert.equal(meta(html, 'name', 'twitter:card')[0], 'summary_large_image');
    assert.equal(meta(html, 'property', 'og:image:width')[0], '1200');
    assert.equal(meta(html, 'property', 'og:image:height')[0], '630');
    assert.equal(meta(html, 'property', 'og:image:type')[0], 'image/jpeg');
    const image = meta(html, 'property', 'og:image')[0];
    assert.equal(meta(html, 'name', 'twitter:image')[0], image);
    images.add(new URL(image).pathname);
  }
  for (const path of images) {
    const response = await fetch(base + path);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('content-type'), 'image/jpeg');
    const picture = Buffer.from(await response.arrayBuffer());
    assert.deepEqual(jpegSize(picture), [1200, 630]);
    assert.ok(picture.length < 500000, 'keep the sharing asset lightweight');
  }
});

test('unconfigured workspace fails closed and stays noindex', async () => {
  for (const path of ['/app', '/app/workspace.js']) {
    const response = await fetch(base + path);
    assert.equal(response.status, 503);
    assert.match(response.headers.get('x-robots-tag'), /noindex/);
    if (path === '/app') assert.match(await response.text(), /name="robots" content="noindex, nofollow, nosnippet"/);
  }
  assert.match(documents.get('/'), /class="dashboard"[^>]*data-nosnippet/);
});

test('resource links and their fragments resolve to real pages', async () => {
  for (const [path, html] of documents) {
    for (const [, href] of html.matchAll(/<a\b[^>]*href="([^"]+)"/g)) {
      if (!href.startsWith('/') && !href.startsWith('#')) continue;
      const link = new URL(href.replaceAll('&amp;', '&'), origin + path);
      const destination = documents.get(link.pathname);
      if (destination) {
        if (link.hash) assert.ok(destination.includes(`id="${link.hash.slice(1)}"`), `${path} → ${href}`);
      } else {
        const response = await fetch(base + link.pathname);
        assert.equal(response.status, link.pathname === '/app' ? 503 : 200, `${path} → ${href}`);
        if (link.pathname === '/app') assert.match(response.headers.get('x-robots-tag'), /noindex/);
      }
    }
  }
});

test('every stylesheet, script, picture and typeface a page names is served', async () => {
  const named = new Set([...documents.values()].flatMap(html => [
    ...html.matchAll(/\b(?:href|src)="(\/[\w./-]+\.\w+)"/g),
    ...html.matchAll(/https:\/\/www\.inrsettle\.com(\/assets\/[\w./-]+)/g),
  ].map(([, path]) => path)));
  assert.ok(named.size > 60);
  // What a stylesheet or module names in turn joins the list while it is being read.
  for (const path of named) {
    const response = await fetch(base + path), text = await response.text();
    assert.equal(response.status, 200, path);
    if (!/\.(?:css|js)$/.test(path)) continue;
    for (const [, style, module, lazy] of text.matchAll(/url\(["']?([./][^"')]+)["']?\)|\bfrom '(\.[^']+)'|\bimport\('(\.[^']+)'\)/g)) {
      named.add(new URL(style ?? module ?? lazy, base + path).pathname);
    }
  }
});

test('known duplicate URLs redirect while missing pages retain a real 404', async () => {
  for (const [source, target] of [['/index.html', '/'], ['/docs/', '/docs'], ['/docs/index.html', '/docs'], ['/docs/integration/', '/docs/integration']]) {
    const response = await fetch(base + source + '?ref=test', { redirect: 'manual' });
    assert.equal(response.status, 308, source);
    assert.equal(response.headers.get('location'), target + '?ref=test');
  }
  assert.equal((await fetch(base + '/unknown-seo-page')).status, 404);
});

test('Vercel deployment configurations preserve domain paths and mark every app response noindex', async () => {
  for (const file of ['vercel.json', 'landing/vercel.json']) {
    const config = JSON.parse(await readFile(new URL(file, repo), 'utf8'));
    const redirect = config.redirects.find(item => item.has?.some(condition => condition.type === 'host' && condition.value === 'inrsettle.com'));
    assert.equal(redirect.destination, origin + '/:path*');
    assert.equal(redirect.permanent, true);
    for (const source of ['/app', '/app/(.*)']) {
      assert.ok(config.headers.find(item => item.source === source).headers.some(header => header.key === 'X-Robots-Tag' && header.value.includes('noindex')));
    }
    assert.ok(config.headers.every(rule => Object.keys(rule).sort().join(',') === 'headers,source'));
    if (file === 'vercel.json') {
      assert.ok(config.rewrites.some(rule => rule.source === '/control' && rule.destination === '/api/commercial'));
      assert.ok(config.rewrites.some(rule => rule.source === '/control/callback' && rule.destination === '/api/commercial?action=callback'));
    }
    assert.equal(config.trailingSlash, false);
    assert.match(config.buildCommand, /build-seo\.mjs$/);
    assert.ok(config.redirects.some(item => item.source === '/legal/privacy' && item.destination === '/privacy' && item.permanent));
    assert.ok(config.redirects.some(item => item.source === '/contact' && item.destination === '/request' && item.permanent));
  }
});

test('legacy URLs reported by Search Console preserve their original intent', async () => {
  for (const [source, target] of [['/legal/privacy.html', '/privacy'], ['/contact.html', '/request'], ['/docs/reconciliation.html', '/docs/reconciliation']]) {
    const response = await fetch(base + source + '?ref=legacy', { redirect: 'manual' });
    assert.equal(response.status, 308, source);
    const destination = new URL(response.headers.get('location'), base);
    assert.equal(destination.pathname + destination.hash, target);
    assert.equal(destination.search, '?ref=legacy');
    assert.equal((await fetch(destination)).status, 200);
  }
});

test('the public report and retired icon paths redirect once to usable resources', async () => {
  const redirects = [
    ['/sample-report', '/docs/reconciliation', 'text/html'],
    ['/favicon.ico', '/assets/inrsettle-s.ico', 'image/x-icon'],
    ['/assets/favicon.ico', '/assets/inrsettle-s.ico', 'image/x-icon'],
    ['/assets/brand-favicon.svg', '/assets/inrsettle-s-96.png', 'image/png'],
    ['/assets/icon-180.png', '/assets/inrsettle-s-180.png', 'image/png'],
    ['/assets/icon-512.png', '/assets/inrsettle-s-512.png', 'image/png'],
    ['/assets/inrsettle-favicon.ico', '/assets/inrsettle-s.ico', 'image/x-icon'],
    ['/assets/inrsettle-favicon.svg', '/assets/inrsettle-s-96.png', 'image/png'],
    ['/assets/inrsettle-icon-180.png', '/assets/inrsettle-s-180.png', 'image/png'],
    ['/assets/inrsettle-icon-512.png', '/assets/inrsettle-s-512.png', 'image/png'],
    ['/assets/inrsettle-wordmark.svg', '/assets/inrsettle-logo.webp', 'image/webp'],
    ['/assets/inrsettle-wordmark-light.svg', '/assets/inrsettle-logo-night.webp', 'image/webp'],
    ['/assets/inrsettle-symbol.svg', '/assets/inrsettle-s.webp', 'image/webp'],
    ['/assets/share-one-ribbon-4.png', '/assets/share-planet-1.jpg', 'image/jpeg'],
  ];
  for (const file of ['vercel.json', 'landing/vercel.json']) {
    const config = JSON.parse(await readFile(new URL(file, repo), 'utf8'));
    for (const [source, destination] of redirects) {
      assert.ok(config.redirects.some(rule => rule.source === source && rule.destination === destination && rule.permanent), file + source);
    }
  }
  for (const [source, target, type] of [...redirects, ['/sample-report.html', '/docs/reconciliation', 'text/html']]) {
    const response = await fetch(base + source + '?ref=test', { redirect: 'manual' });
    assert.equal(response.status, 308, source);
    assert.equal(response.headers.get('location'), target + '?ref=test');
    const current = await fetch(base + target, { redirect: 'manual' });
    assert.equal(current.status, 200, target);
    assert.equal(current.headers.get('content-type').split(';')[0], type);
  }
});

test('the downloadable report agrees with every invoice and the batch totals in rupees', async () => {
  const page = documents.get('/docs/reconciliation');
  assert.match(page, /id="sample-report"/);
  const link = page.match(/href="([^"]+\.csv)" download/)[1];
  const response = await fetch(base + link);
  assert.match(response.headers.get('content-type'), /^text\/csv/);
  const [header, ...rows] = (await response.text()).trim().split(/\r?\n/);
  assert.match(header, /expected_minor_units,credited_minor_units,shortfall_minor_units/);
  const totals = [0, 0, 0];
  const cells = amounts => amounts.map(paise => '<td>' + (paise / 100).toLocaleString('en-IN') + '</td>').join('');
  for (const row of rows) {
    const [example, invoice, , , currency, expected, credited, shortfall, result] = row.split(',');
    assert.equal(example, 'true');
    assert.equal(currency, 'INR');
    assert.equal(Number(expected) - Number(credited), Number(shortfall));
    assert.equal(result, Number(shortfall) ? 'short_credit' : 'matched');
    const amounts = [expected, credited, shortfall].map(Number);
    amounts.forEach((value, index) => { totals[index] += value; });
    assert.ok(page.includes(invoice + '</th>' + cells(amounts)), invoice);
  }
  assert.ok(page.includes('Total</th>' + cells(totals)));
});

test('the developer example matches the published sandbox contract', async () => {
  const spec = await (await fetch(base + '/docs/settlement-openapi.json')).json();
  const page = documents.get('/developers');
  const example = page.match(/<code>POST (\/v1\/quotes)\n([\s\S]*?)\n\n({[\s\S]*?})<\/code>/);
  const operation = spec.paths[example[1]].post;
  const version = operation.parameters.find(param => param.name === 'INRSettle-Version');
  assert.ok(example[2].includes(version.name + ': ' + version.schema.enum[0]));
  const body = JSON.parse(example[3]);
  assert.equal(body.direction, 'recipient_first');
  assert.equal(body.funding_currency, 'USDT');
  assert.deepEqual(body.recipient_amount, { currency: 'INR', minor_units: '125000000' });
  assert.ok(operation.responses['201'] && spec.paths['/v1/settlements'].post.responses['202']);
});

test('modification dates agree across sitemap and structured data for edited pages only', async () => {
  const sitemap = await (await fetch(base + '/sitemap.xml')).text();
  for (const [path, page] of documents) {
    const node = JSON.parse(page.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1])['@graph'].find(item => item['@type'] === 'WebPage');
    const entry = sitemap.split('<loc>' + origin + path + '</loc>')[1].split('</url>')[0];
    assert.equal(entry, node.dateModified ? '<lastmod>' + node.dateModified + '</lastmod>' : '', path);
    if (node.dateModified) assert.equal(new Date(node.dateModified).toISOString().slice(0, 10), node.dateModified);
  }
});

test('the collection and payout comparison can be reached from the homepage without JavaScript', () => {
  const main = documents.get('/').split('<main')[1].split('</main>')[0];
  assert.match(main, /href="\/products\/digital-assets"/);
  const product = documents.get('/products/digital-assets');
  assert.match(product, /<h2[^>]*>INR collection to USDT settlement<\/h2>/);
  assert.match(product, /<h2[^>]*>USDT funding to an INR payout<\/h2>/);
  assert.match(product, /href="\/developers#quote-example"/);
  assert.match(documents.get('/products/liquidity'), /href="\/docs\/reconciliation#sample-report"/);
});
