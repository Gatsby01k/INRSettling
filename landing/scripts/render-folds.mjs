// Optional asset-authoring tool: draws every fold with the site's own renderer and saves the
// stills used in menus, directories and browsers without WebGL2. Not part of the build.
//   node landing/scripts/serve-site.mjs            (in another terminal)
//   node landing/scripts/render-folds.mjs http://localhost:8080 /path/to/playwright-core [name,name]
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { stills } from './shell.mjs';

const [site = 'http://localhost:8080', library = 'playwright-core', only = ''] = process.argv.slice(2);
const { chromium } = await import(library);
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../public'), folder = resolve(root, '.' + stills);
// A small version is saved only for the folds a menu or a directory shows.
const pages = (await readdir(root, { recursive: true })).filter(name => name.endsWith('.html'));
const listed = (await Promise.all(pages.map(name => readFile(resolve(root, name), 'utf8')))).flatMap(html => [...html.matchAll(new RegExp(`${stills}/([a-z0-9-]+)-s\\.webp`, 'g'))].map(([, name]) => name));
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
await page.goto(site + '/privacy');
const drawn = await page.evaluate(async ({ only, listed }) => {
  const [{ FOLDS, lettering, place, stand }, { createMetal, printLength }, { drawPrint, drawRecord, loadFaces, PRINT }, { LINES }, script, { corridor, standing: paired }, { MIDDLE }] = await Promise.all(
    ['folds', 'metal', 'surface', 'stage', 'script', 'turn', 'fold'].map(name => import(`/ribbon/${name}.js`)));
  await loadFaces();
  const canvas = document.createElement('canvas');
  const metal = createMetal(canvas, { print: drawPrint(LINES), keep: true, strict: false });
  // A still is one moment kept: the print is set so that the border, where the colour turns,
  // falls on the dotted route between two coins on either face, and not across a coin or its code.
  const rest = ([warm, slope] = []) => {
    if (!(Math.abs(slope) > .001)) return .4;
    const pitch = printLength() / PRINT.coins, border = MIDDLE + (.5 - warm) / slope;
    return border - (Math.round((border - .4) / pitch - .5) + .5) * pitch;
  };
  const save = (width, height, ratio, state, quality) => {
    canvas.width = width * ratio; canvas.height = height * ratio;
    metal.render({ clock: 2, flow: rest(state.heat), ...state });
    const small = document.createElement('canvas'); small.width = width; small.height = height;
    const ink = small.getContext('2d'); ink.imageSmoothingQuality = 'high'; ink.drawImage(canvas, 0, 0, width, height);
    return small.toDataURL('image/webp', quality);
  };
  const out = {}, wanted = name => !only || only.split(',').includes(name);
  const night = { night: 1 };
  // A page that stands at a place on the strip has its word cut there; a small picture has
  // room for its sign alone. A large one stands beside a page's text and fades out towards
  // it, so its word and the border keep to the right of its first fifth.
  const standing = (fold, aspect, small) => {
    const state = stand(fold, aspect, [], true, small ? undefined : { fade: .2 });
    if (!state.record) return state;
    const { front, back } = lettering(state.record, small), key = state.record.key + (small ? ' small' : '');
    metal.setRecord(key, drawRecord(front, { under: back, length: state.record.length, resolution: 2048 }));
    return { ...state, record: { ...state.record, key } };
  };
  for (const [name, fold] of Object.entries(FOLDS)) {
    if (['flat', 'opening', 'closing', 'corridor'].includes(name) || !wanted(name)) continue;
    out[name] = save(960, 900, 2, { ...(fold.night ? night : {}), ...standing(fold, 960 / 900) }, .8);
    if (!listed.includes(name)) continue;
    out[name + '-s'] = save(176, 120, 6, { ...standing(fold, 176 / 120, true), blur: .006 }, .9);
  }
  // The stylesheet places the opening's two stills around the hero's text, and each is framed
  // for that. The wide one shows its 1600 × 1000 frame with more strip to the left of it and
  // room below for the shadow. The tall one is the foot of its 780 × 1688 frame, from just
  // above the strip. `part` moves the lens so that a rectangle of a frame fills the picture.
  const part = (state, [frameWidth, frameHeight], [left, top, width, height]) => ({ ...state, pose: { ...state.pose,
    zoom: frameHeight / height, shiftX: (frameWidth - 2 * left - width) / width, shiftY: (height + 2 * top - frameHeight) / height } });
  if (wanted('opening')) for (const [name, frame, [left, top, width, height], clear] of [['opening-wide', [1600, 1000], [-480, 0, 2080, 1120], -.42], ['opening-tall', [780, 1688], [0, 1004, 780, 684], -.16]])
    out[name] = save(width, height, 2, part(script.pose(0, frame[0] / frame[1], clear), frame, [left, top, width, height]), .8);
  // The corridor strip with the pair each page starts from, into India. The stylesheet fills the
  // stage with the picture, so it is as tall as the narrowest stage and loses height on a wider one.
  if (wanted('corridor')) for (const [name, funding, delivery] of [['corridor', 'USDC', 'INR'], ['corridor-world', 'WORLD', 'INDIA']]) for (const [size, width, height] of [['', 1600, 720], ['-wide', 2880, 376]]) {
    const { cut, state } = paired(width / height, corridor(funding, delivery)), key = `${name}${size}`;
    metal.setRecord(key, drawRecord(cut.front, { under: cut.back, length: cut.length, resolution: 4096 }));
    out[key] = save(width, height, 2, { ...state, record: { ...state.record, key } }, .8);
  }
  if (wanted('closing')) out.closing = save(1600, 900, 2, { ...night, fold: FOLDS.closing.profile, pose: place(FOLDS.closing, 16 / 9, [{ right: -.05, bottom: -.3 }]), heat: FOLDS.closing.heat }, .8);
  return out;
}, { only, listed: [...new Set(listed)] });
await browser.close();
await mkdir(folder, { recursive: true });
for (const [name, url] of Object.entries(drawn)) await writeFile(resolve(folder, name + '.webp'), Buffer.from(url.split(',')[1], 'base64'));
console.log(`Saved ${Object.keys(drawn).length} stills to ${stills}.`);
