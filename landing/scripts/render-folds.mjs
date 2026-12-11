// Optional asset-authoring tool: draws every fold with the site's own renderer and saves the
// stills used in menus, directories and browsers without WebGL2. Not part of the build.
//   node landing/scripts/serve-site.mjs            (in another terminal)
//   node landing/scripts/render-folds.mjs http://localhost:8080 /path/to/playwright-core [name,name]
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const [site = 'http://localhost:8080', library = 'playwright-core', only = ''] = process.argv.slice(2);
const { chromium } = await import(library);
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../public'), folder = resolve(root, 'assets/folds');
// A small version is saved only for the folds a menu or a directory shows.
const pages = (await readdir(root, { recursive: true })).filter(name => name.endsWith('.html'));
const listed = (await Promise.all(pages.map(name => readFile(resolve(root, name), 'utf8')))).flatMap(html => [...html.matchAll(/folds\/([a-z0-9-]+)-s\.webp/g)].map(([, name]) => name));
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
await page.goto(site + '/privacy');
const stills = await page.evaluate(async ({ only, listed }) => {
  const [{ FOLDS, place }, { createMetal }, { drawPrint, loadFaces }, { LINES }, script, { frameStrip }] = await Promise.all(
    ['folds', 'metal', 'surface', 'stage', 'script', 'turn'].map(name => import(`/ribbon/${name}.js`)));
  await loadFaces();
  const canvas = document.createElement('canvas');
  const metal = createMetal(canvas, { print: drawPrint(LINES), keep: true, strict: false });
  const save = (width, height, ratio, state, quality) => {
    canvas.width = width * ratio; canvas.height = height * ratio;
    metal.render({ clock: 2, flow: .4, ...state });
    const small = document.createElement('canvas'); small.width = width; small.height = height;
    const ink = small.getContext('2d'); ink.imageSmoothingQuality = 'high'; ink.drawImage(canvas, 0, 0, width, height);
    return small.toDataURL('image/webp', quality);
  };
  const out = {}, wanted = name => !only || only.split(',').includes(name);
  const night = { night: 1, shade: [0, 0, 0, .34], bounce: 1 };
  for (const [name, fold] of Object.entries(FOLDS)) {
    if (['flat', 'opening', 'closing', 'corridor'].includes(name) || !wanted(name)) continue;
    out[name] = save(960, 900, 2, { ...(fold.night ? night : {}), fold: fold.profile, pose: place(fold, 960 / 900, [], true), heat: fold.heat }, .84);
    if (!listed.includes(name)) continue;
    out[name + '-s'] = save(176, 120, 6, { fold: fold.profile, pose: place(fold, 176 / 120, [], true), heat: fold.heat, blur: .006 }, .9);
  }
  if (wanted('opening')) for (const [name, width, height] of [['opening-wide', 1600, 1000], ['opening-tall', 780, 1688]])
    out[name] = save(width, height, 2, script.pose(0, width / height, name === 'opening-wide' ? -.42 : -.16), .84);
  if (wanted('corridor')) for (const [name, width, height] of [['corridor', 1600, 440], ['corridor-wide', 2880, 376]]) {
    const { bend, roll } = FOLDS.corridor.profile, { pose, wave } = frameStrip(width / height);
    out[name] = save(width, height, 2, { fold: { bend: bend.map(value => value * wave), roll }, pose, heat: FOLDS.corridor.heat }, .84);
  }
  if (wanted('closing')) out.closing = save(1600, 900, 2, { ...night, fold: FOLDS.closing.profile, pose: place(FOLDS.closing, 16 / 9, [{ right: -.05, bottom: -.3 }]), heat: FOLDS.closing.heat }, .84);
  return out;
}, { only, listed: [...new Set(listed)] });
await browser.close();
await mkdir(folder, { recursive: true });
for (const [name, url] of Object.entries(stills)) await writeFile(resolve(folder, name + '.webp'), Buffer.from(url.split(',')[1], 'base64'));
console.log(`Saved ${Object.keys(stills).length} stills.`);
