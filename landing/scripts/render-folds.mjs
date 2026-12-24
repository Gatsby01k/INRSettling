// Optional asset-authoring tool: draws every page's scene with the site's own renderer and saves
// the stills used in menus, in directories, in the band that leads to the next page and in
// browsers without WebGL2. Not part of the build.
//   node landing/scripts/serve-site.mjs            (in another terminal)
//   node landing/scripts/render-folds.mjs http://localhost:8080 /path/to/playwright-core [name,name]
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stills } from './shell.mjs';

const [site = 'http://localhost:8080', library = 'playwright-core', only = ''] = process.argv.slice(2);
const { chromium } = await import(library);
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../public'), folder = resolve(root, '.' + stills);
// A small version is saved only for the pages a menu or a directory shows.
const pages = (await readdir(root, { recursive: true })).filter(name => name.endsWith('.html'));
const listed = (await Promise.all(pages.map(name => readFile(resolve(root, name), 'utf8')))).flatMap(html => [...html.matchAll(new RegExp(`${stills}/([a-z0-9-]+)-s\\.webp`, 'g'))].map(([, name]) => name));
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
await page.goto(site + '/privacy');
const drawn = await page.evaluate(async ({ only, listed }) => {
  const [{ BEAT, FOLDS, lettering, payments, stand }, { createMetal }, { drawPrint, drawRecord, drawSigns, loadFaces }, { LINES }, script, { corridor, standing }, { drawEarth }, { landing, viewOver }, globe, { CITIES }, tour, { BEATS }] = await Promise.all([...
    ['folds', 'metal', 'surface', 'stage', 'script', 'turn', 'earth', 'landing', 'world', 'cities', 'tour'].map(name => import(`/ribbon/${name}.js`)), import('/settlement-tour.js')]);
  await loadFaces();
  const canvas = document.createElement('canvas');
  const metal = createMetal(canvas, { print: drawPrint(LINES), keep: true, strict: false });
  // A still is one moment kept, with the print where a page that is not moving holds it.
  const save = (width, height, ratio, state, quality) => {
    canvas.width = width * ratio; canvas.height = height * ratio;
    metal.render({ clock: 2, flow: 0, ...state });
    const small = document.createElement('canvas'); small.width = width; small.height = height;
    const ink = small.getContext('2d'); ink.imageSmoothingQuality = 'high'; ink.drawImage(canvas, 0, 0, width, height);
    return small.toDataURL('image/webp', quality);
  };
  const out = {}, wanted = name => !only || only.split(',').includes(name);
  // The scene of a page beside or under a text of the usual size. A small picture has room for
  // the sign alone.
  const TEXT = { before: [{ left: -1.55, right: .9, top: .72, bottom: 0 }], on: [{ left: -1.55, right: -.04, top: .72, bottom: -.16 }], after: [{ left: -1.55, right: -.04, top: .72, bottom: -.16 }] };
  const scene = (fold, aspect, { text = [], small = false } = {}) => {
    const { stop, ...state } = stand(fold, aspect, text);
    if (stop) state.coin = payments(4 * BEAT, { stop });
    if (!state.record) return state;
    const { front, back } = lettering(state.record, small), key = `${state.record.key} ${small ? 'small' : ''}`;
    metal.setRecord(key, drawRecord(front, { under: back, length: state.record.length, resolution: 2560 }));
    return { ...state, record: { ...state.record, key } };
  };
  const PLANET = ['company', 'plan', 'orbit'];
  for (const [name, fold] of Object.entries(FOLDS)) {
    if (['flat', 'opening', 'corridor', ...PLANET].includes(name) || !wanted(name)) continue;
    out[name] = save(1600, 900, 2, scene(fold, 1600 / 900, { text: TEXT[fold.side] }), .78);
    out[name + '-tall'] = save(780, 1200, 2, scene(fold, 780 / 1200, { text: [{ left: -.6, right: .6, top: 1, bottom: -.2 }] }), .74);
    if (listed.includes(name)) out[name + '-s'] = save(352, 240, 4, scene(fold, 352 / 240, { small: true }), .8);
  }
  // The homepage's first screen, as it stands once its first payment is on the border.
  if (wanted('opening')) for (const [name, width, height, clear] of [['opening-wide', 1600, 1000, [0, 0]], ['opening-tall', 780, 1688, [.05, .13]]]) {
    out[name] = save(width, height, 2, { ...script.pose(0, width / height, { clear }, script.BEAT * 4), record: undefined }, .78);
  }
  // The planet: under the homepage's last scene, with the corridors on it there, on the company's
  // page and on the planner's.
  if (['closing', 'show', ...PLANET].some(wanted)) metal.setEarth(drawEarth(2048));
  if (wanted('closing')) for (const [name, width, height] of [['closing', 1600, 900], ['closing-tall', 780, 1200]]) out[name] = save(width, height, 2, { ...landing(viewOver(width / height, 1), 2), hex: 0 }, .78);
  for (const [name, city, code, noon, left] of [['company', 'Frankfurt', 'EUR', null, .16], ['plan', 'Frankfurt', 'EUR', globe.noon(new Date('2026-06-21T12:00:00Z')), .3], ['orbit', '', 'USDT', null, 0]]) {
    if (!wanted(name)) continue;
    metal.setSigns(drawSigns(512, code, false));
    for (const [size, width, height, room] of [['', 1600, 900, { left, right: 1.78, top: .84, bottom: -1 }], ['-tall', 780, 1200, { left: -.47, right: .47, top: -.14, bottom: -1 }], ['-s', 352, 240, { left: -1.46, right: 1.46, top: 1, bottom: -1 }]]) {
      if (size === '-s' && !listed.includes(name)) continue;
      const view = globe.viewTo(CITIES[city] ?? null, room);
      out[name + size] = save(width, height, size === '-s' ? 4 : 2, { ...globe.world({ view, coins: globe.payments(2, view, false), noon }), hex: globe.isDigital(code) ? 1 : 0 }, .78);
    }
  }
  // "See a settlement" at its end, with both amounts on the strip. It stands behind the whole
  // show where the planet cannot be drawn, so it does not say that the payment is matched.
  if (wanted('show')) for (const [name, width, height, room] of [['show', 1600, 1000, { top: .84, bottom: -.12 }], ['show-tall', 780, 1688, { top: .84, bottom: .26 }]]) {
    const cut = tour.records(tour.places(width / height), { sent: '1,250,000', received: '12,50,000' });
    metal.setSigns(drawSigns(512, 'USDT', false));
    metal.setRecord(name, drawRecord(cut.front.slice(0, 2), { length: cut.length, resolution: 4096 }));
    out[name] = save(width, height, 2, { ...tour.picture(BEATS.end, width / height, room, BEATS), later: 1e3, record: { key: name, at: cut.from, length: cut.length, mix: 1 } }, .78);
  }
  // The level corridor strip, into India. The stylesheet fills the stage with the picture, so it
  // is as tall as the narrowest stage and loses height on a wider one.
  if (wanted('corridor')) for (const [size, width, height] of [['', 1600, 720], ['-wide', 2880, 376]]) {
    const { cut, state } = standing(width / height, corridor('WORLD', 'INDIA')), key = `corridor-world${size}`;
    metal.setRecord(key, drawRecord(cut.front, { under: cut.back, length: cut.length, resolution: 4096 }));
    out[key] = save(width, height, 2, { ...state, record: { ...state.record, key } }, .8);
  }
  return out;
}, { only, listed: [...new Set(listed)] });
await browser.close();
await mkdir(folder, { recursive: true });
for (const [name, url] of Object.entries(drawn)) await writeFile(resolve(folder, name + '.webp'), Buffer.from(url.split(',')[1], 'base64'));
console.log(`Saved ${Object.keys(drawn).length} stills to ${stills}.`);
