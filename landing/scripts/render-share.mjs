// Optional asset-authoring tool: composes the 1200 × 630 picture for link previews from the
// site's own typefaces, logo and planet, with the strip coming down to India. Not part of the build.
//   node landing/scripts/serve-site.mjs            (in another terminal)
//   node landing/scripts/render-share.mjs http://localhost:8080 /path/to/playwright-core
// Everything under /assets is cached for a year: after changing the picture, change its name too.
import { writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { shareImage } from '../content/pages.mjs';

const [site = 'http://localhost:8080', library = 'playwright-core'] = process.argv.slice(2);
const { chromium } = await import(library);
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../public');
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(site + '/privacy');
await page.evaluate(async () => {
  const [{ createMetal }, { drawPrint, drawSigns, loadFaces }, { LINES }, { drawEarth }, { payments, viewOf, world }] = await Promise.all(
    ['metal', 'surface', 'stage', 'earth', 'world'].map(name => import(`/ribbon/${name}.js`)));
  await loadFaces();
  document.body.innerHTML = `<div class="night" style="position:fixed;inset:0;z-index:99;overflow:hidden">
    <canvas style="position:absolute;inset:0;width:100%;height:100%;opacity:1"></canvas>
    <img src="/assets/inrsettle-logo-night.webp" style="position:absolute;left:64px;top:60px;width:336px" alt="">
    <h1 style="position:absolute;left:60px;bottom:58px;font-size:76px;line-height:1.02;letter-spacing:-.044em;white-space:nowrap">Cross-border<br>settlement<br>infrastructure<br>for India</h1></div>`;
  const canvas = document.querySelector('canvas');
  canvas.width = 2400; canvas.height = 1260;
  const metal = createMetal(canvas, { print: drawPrint(LINES), keep: true, strict: false });
  metal.setEarth(drawEarth(2048));
  metal.setSigns(drawSigns(512, 'EUR', false));
  const view = viewOf('EUR', 2400 / 1260, false, { left: .08 });
  metal.render({ clock: 2, flow: 0, ...world({ view, coins: payments(2, view, false) }), hex: 0 });
  await Promise.all([...document.images].map(image => image.decode()));
});
const image = await page.screenshot({ type: 'jpeg', quality: 90 });
await browser.close();
await writeFile(resolve(root, '.' + shareImage), image);
console.log(`Rendered ${shareImage}: ${Math.round(image.length / 1024)} KB.`);
