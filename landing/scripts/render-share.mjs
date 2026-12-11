// Optional asset-authoring tool: composes the 1200 × 630 social image from the site's own
// typefaces, mark and strip. Not part of the build.
//   node landing/scripts/serve-site.mjs            (in another terminal)
//   node landing/scripts/render-share.mjs http://localhost:8080 /path/to/playwright-core /path/to/sharp
import { writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { shareImage } from '../content/pages.mjs';

const [site = 'http://localhost:8080', library = 'playwright-core', optimizer = 'sharp'] = process.argv.slice(2);
const [{ chromium }, { default: sharp }] = await Promise.all([import(library), import(optimizer)]);
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../public');
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 });
await page.goto(site + '/privacy');
await page.evaluate(async () => {
  const [{ FOLDS }, { createMetal }, { drawPrint, loadFaces }, { LINES }] = await Promise.all(
    ['folds', 'metal', 'surface', 'stage'].map(name => import(`/ribbon/${name}.js`)));
  await loadFaces();
  document.body.innerHTML = `<div style="position:fixed;inset:0;z-index:99;background:var(--paper);overflow:hidden">
    <canvas style="position:absolute;inset:0;width:100%;height:100%;opacity:1"></canvas>
    <img src="/assets/inrsettle-wordmark.svg" style="position:absolute;left:64px;top:56px;width:232px" alt="">
    <h1 style="position:absolute;left:61px;top:122px;width:600px;font-size:78px;line-height:1;letter-spacing:-.044em;text-wrap:initial">Cross-border settlement infrastructure for India</h1></div>`;
  const canvas = document.querySelector('canvas');
  canvas.width = 2400; canvas.height = 1260;
  const metal = createMetal(canvas, { print: drawPrint(LINES), keep: true, strict: false });
  metal.render({ fold: FOLDS.opening.profile, pose: { ...FOLDS.opening.at, x: 1.2, y: -.34, scale: 1.02 }, heat: FOLDS.opening.heat, clock: 2, flow: .4 });
  await Promise.all([...document.images].map(image => image.decode().catch(() => {})));
});
const shot = await page.screenshot();
await browser.close();
const image = await sharp(shot).resize(1200, 630, { kernel: 'lanczos3' }).png({ compressionLevel: 9, effort: 10, palette: true, colours: 256, dither: 1 }).toBuffer();
await writeFile(resolve(root, '.' + shareImage), image);
console.log(`Rendered ${shareImage}: ${Math.round(image.length / 1024)} KB.`);
