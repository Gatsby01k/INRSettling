// Optional asset-authoring tool: writes the files of the logo from the picture it was supplied as,
// brand/brand-mark-supplied.webp. The S is cut out along its own edge (brand/brand-mark-edge.json,
// in pixels of that picture) and only made smaller: nothing in it is drawn again or recoloured.
// The name beside it is drawn by wordmark.mjs in the metal of the S. Steel is a tone deeper on paper than on dark
// ground, so the logo comes twice; at the foot of a page the name also lies in cold steel under its colours.
// On the site the logo is small, and its letters are lit for that size.
// Not part of the build.
//   node landing/scripts/render-logo.mjs /path/to/playwright-core
// Everything under /assets is cached for a year: after changing the artwork, change the names too.
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GLYPHS, LETTERS, METALS, drawName } from './wordmark.mjs';

const { chromium } = await import(process.argv[2] ?? 'playwright-core');
const landing = resolve(dirname(fileURLToPath(import.meta.url)), '..'), assets = resolve(landing, 'public/assets');
const [picture, edge] = await Promise.all([readFile(resolve(landing, 'brand/brand-mark-supplied.webp')), readFile(resolve(landing, 'brand/brand-mark-edge.json'), 'utf8')]);
const browser = await chromium.launch();
// Each spelling of the name is drawn in a page of its own, all at the same time.
const spell = async options => {
  const page = await browser.newPage();
  return page.evaluate(`(async () => { const name = await (${drawName})(${JSON.stringify({ GLYPHS, LETTERS, METALS, scale: 8, ...options })}), file = await name.convertToBlob({ type: 'image/png' }); return new Promise(done => { const reader = new FileReader(); reader.onload = () => done(reader.result); reader.readAsDataURL(file); }); })()`);
};
const names = await Promise.all([{ steel: 'day' }, { steel: 'night' }, { steel: 'night', cold: true }, { steel: 'day', small: true }, { steel: 'night', small: true }].map(spell)), page = await browser.newPage();
const drawn = await page.evaluate(async ({ url, edge, names }) => {
  const image = new Image(); image.src = url; await image.decode();
  const sheet = (width, height = width) => { const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height; const ink = canvas.getContext('2d', { willReadFrequently: true }); ink.imageSmoothingQuality = 'high'; return [canvas, ink]; };
  const xs = edge.map(([x]) => x), ys = edge.map(([, y]) => y), box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].map((value, i) => i < 2 ? Math.floor(value) - 1 : Math.ceil(value) + 1);
  const width = box[2] - box[0], height = box[3] - box[1], path = new Path2D(`M${edge.map(point => point.join(' ')).join('L')}Z`);
  // How much of each point is the logo, a hair inside its edge, where no light of the ground is left.
  const [, mask] = sheet(width, height); mask.translate(-box[0], -box[1]); mask.fill(path); mask.globalCompositeOperation = 'destination-out'; mask.lineWidth = 1.1; mask.stroke(path);
  const [cut, ink] = sheet(width, height); ink.drawImage(image, -box[0], -box[1]);
  const cover = mask.getImageData(0, 0, width, height).data, colour = ink.getImageData(0, 0, width, height), data = colour.data;
  // A point on the edge is half ground, so it takes its colour from the nearest point that is all logo.
  const inside = i => cover[i * 4 + 3] === 255, source = data.slice();
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = y * width + x; data[i * 4 + 3] = cover[i * 4 + 3];
    if (!cover[i * 4 + 3] || inside(i)) continue;
    let best = [99, i];
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const j = i + dy * width + dx, far = dx * dx + dy * dy; if (far < best[0] && x + dx >= 0 && x + dx < width && j >= 0 && j < width * height && inside(j)) best = [far, j]; }
    for (let c = 0; c < 3; c++) data[i * 4 + c] = source[best[1] * 4 + c];
  }
  ink.putImageData(colour, 0, 0);
  // Made smaller by halves, so that the engraving is averaged and not skipped.
  const smaller = (from, wide, high) => { let now = from; while (now.width / 2 > wide) { const [next, brush] = sheet(Math.round(now.width / 2), Math.round(now.height / 2)); brush.drawImage(now, 0, 0, next.width, next.height); now = next; } const [last, brush] = sheet(wide, high); brush.drawImage(now, 0, 0, wide, high); return last; };
  const mark = high => smaller(cut, Math.round(high * width / height), high);
  const square = size => { const [tile, brush] = sheet(size), wide = Math.round(size * .98), high = Math.round(wide * height / width); brush.drawImage(smaller(cut, wide, high), Math.round((size - wide) / 2), Math.round((size - high) / 2)); return tile; };
  // On a home screen and beside a search result the logo stands on the ground it was supplied on.
  const middle = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2], whole = (size, wide) => { const [view, brush] = sheet(wide); brush.fillStyle = '#fff'; brush.fillRect(0, 0, wide, wide); brush.drawImage(image, wide / 2 - middle[0], wide / 2 - middle[1]); return smaller(view, size, size); };
  // The logo is seven times as wide as it is high: the S, and the name at the middle of its height.
  const [day, night, cold, smallDay, smallNight] = await Promise.all(names.map(async source => { const picture = new Image(); picture.src = source; await picture.decode(); return picture; }));
  const line = (name, high) => { const [strip, brush] = sheet(high * 7, high), unit = high * 7 / 1183, tall = Math.round(73.5 * unit); brush.drawImage(mark(high), 0, 0); brush.drawImage(smaller(name, Math.round(913 * unit), tall), Math.round(270 * unit), Math.round((high - tall) / 2)); return strip; };
  // Or the S stands above the name.
  const stack = name => { const wide = 1480, tall = Math.round(wide * 73.5 / 913), gap = 148, [tile, brush] = sheet(wide, height + gap + tall); brush.drawImage(cut, Math.round((wide - width) / 2), 0); brush.drawImage(smaller(name, wide, tall), 0, height + gap); return tile; };
  const foot = name => smaller(name, 2236, 180).toDataURL('image/webp', .9), print = canvas => canvas.toDataURL('image/png');
  const logo = { day: line(smallDay, 104).toDataURL('image/webp', .94), night: line(smallNight, 104).toDataURL('image/webp', .94), foot: foot(night), cold: foot(cold), files: { 'inrsettle-logo': print(line(day, 340)), 'inrsettle-logo-night': print(line(night, 340)), 'inrsettle-logo-stacked': print(stack(day)), 'inrsettle-logo-stacked-night': print(stack(night)) } };
  return { logo, ratio: width / height, small: mark(144).toDataURL('image/webp', .92), full: cut.toDataURL('image/png'), tabs: [16, 32, 48].map(size => square(size).toDataURL('image/png')), tab: square(96).toDataURL('image/png'), home: whole(180, 1120).toDataURL('image/png'), named: whole(512, 1180).toDataURL('image/png') };
}, { url: `data:image/webp;base64,${picture.toString('base64')}`, edge: JSON.parse(edge), names });
await browser.close();

const bytes = url => Buffer.from(url.split(',')[1], 'base64'), save = async (folder, name, data) => { await writeFile(resolve(folder, name), data); console.log(`${name}: ${(data.length / 1024).toFixed(1)} KB`); };
// An .ico is a directory of images; PNG entries are understood everywhere since Windows Vista.
const images = drawn.tabs.map(bytes), header = Buffer.alloc(6 + 16 * images.length);
header.writeUInt16LE(1, 2); header.writeUInt16LE(images.length, 4);
images.reduce((offset, image, index) => {
  const entry = 6 + 16 * index, size = [16, 32, 48][index];
  header.writeUInt8(size, entry); header.writeUInt8(size, entry + 1); header.writeUInt16LE(1, entry + 4); header.writeUInt16LE(32, entry + 6);
  header.writeUInt32LE(image.length, entry + 8); header.writeUInt32LE(offset, entry + 12);
  return offset + image.length;
}, header.length);
console.log(`The S is ${drawn.ratio.toFixed(4)} times as wide as it is high.`);
await save(assets, 'inrsettle-s.webp', bytes(drawn.small));
await save(assets, 'inrsettle-logo.webp', bytes(drawn.logo.day));
await save(assets, 'inrsettle-logo-night.webp', bytes(drawn.logo.night));
await save(assets, 'inrsettle-name-night.webp', bytes(drawn.logo.foot));
await save(assets, 'inrsettle-name-cold.webp', bytes(drawn.logo.cold));
await save(assets, 'inrsettle-s.ico', Buffer.concat([header, ...images]));
await save(assets, 'inrsettle-s-96.png', bytes(drawn.tab));
await save(assets, 'inrsettle-s-180.png', bytes(drawn.home));
await save(assets, 'inrsettle-s-512.png', bytes(drawn.named));
// Large and on a clear ground, for whatever is made outside the site.
await save(resolve(landing, 'brand'), 'inrsettle-s.png', bytes(drawn.full));
for (const [name, data] of Object.entries(drawn.logo.files)) await save(resolve(landing, 'brand'), `${name}.png`, bytes(data));
