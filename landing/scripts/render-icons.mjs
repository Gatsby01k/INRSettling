// Optional asset-authoring tool: renders the icons for browsers that cannot use the SVG one,
// the home-screen icon and the logo named in the structured data. Not part of the build.
//   node landing/scripts/render-icons.mjs /path/to/sharp
// Icons are cached for a year: after changing the artwork, change the file names too.
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const { default: sharp } = await import(process.argv[2] ?? 'sharp');
const assets = resolve(dirname(fileURLToPath(import.meta.url)), '../public/assets');
const [tab, mark] = await Promise.all(['inrsettle-favicon.svg', 'inrsettle-symbol.svg'].map(name => readFile(resolve(assets, name))));

const square = async (svg, size, share, background) => {
  const inner = Math.round(size * share), clear = { r: 0, g: 0, b: 0, alpha: 0 };
  const drawn = await sharp(svg, { density: 1200 }).resize(inner, inner, { fit: 'contain', background: clear }).png().toBuffer();
  const image = sharp({ create: { width: size, height: size, channels: 4, background: background ?? clear } }).composite([{ input: drawn, gravity: 'centre' }]);
  return (background ? image.flatten({ background }) : image).png({ compressionLevel: 9 }).toBuffer();
};

// An .ico is a directory of images; PNG entries are understood everywhere since Windows Vista.
async function ico(sizes) {
  const images = await Promise.all(sizes.map(size => square(tab, size, 1)));
  const header = Buffer.alloc(6 + 16 * sizes.length);
  header.writeUInt16LE(1, 2); header.writeUInt16LE(sizes.length, 4);
  let offset = header.length;
  images.forEach((image, index) => {
    const entry = 6 + 16 * index;
    header.writeUInt8(sizes[index], entry); header.writeUInt8(sizes[index], entry + 1);
    header.writeUInt16LE(1, entry + 4); header.writeUInt16LE(32, entry + 6);
    header.writeUInt32LE(image.length, entry + 8); header.writeUInt32LE(offset, entry + 12);
    offset += image.length;
  });
  return Buffer.concat([header, ...images]);
}

for (const [name, data] of [
  ['inrsettle-favicon.ico', await ico([16, 32, 48])],
  ['inrsettle-icon-180.png', await square(tab, 180, .74, '#eef4f8')],
  ['inrsettle-icon-512.png', await square(mark, 512, .8, '#ffffff')],
]) {
  await writeFile(resolve(assets, name), data);
  console.log(`${name}: ${(data.length / 1024).toFixed(1)} KB`);
}
