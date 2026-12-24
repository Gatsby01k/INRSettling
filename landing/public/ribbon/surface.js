// What is printed on the metal. One repeating texture carries four layers in its channels.
// Red is engraved on the side a payment is funded from and alpha on the side it is delivered
// to: fine guilloche, as on a banknote, in two patterns. Abroad it is a woven rope of waves;
// in India, loops drawn around a row of dots, as a kolam is, over a lattice of petals. The
// pattern changes where a payment crosses. Green is the rules along the edges and blue is
// brushed grain.
import { COINS, MARKS, RUPEE_IN_COIN } from '../marks.js';

const FACE = 'Sora, "Instrument Sans", sans-serif';

export async function loadFaces() {
  // Sora has no rupee sign; the latin-ext Instrument Sans file does, for an amount in a record.
  await Promise.all([document.fonts.load('600 40px Sora'), document.fonts.load('600 40px "Instrument Sans"', '₹')]).catch(() => {});
}

const surface = (width, height) => {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  return canvas.getContext('2d', { alpha: false, willReadFrequently: true });
};

// A mark cut into the metal with its middle at x, y. Strokes and strip are cut alike: on
// metal both show as the bright steel under the colour.
export function cutMark(ink, name, x, y, size) {
  const { ink: lines, fill, strip } = MARKS[name];
  ink.save();
  ink.translate(x - size / 2, y - size / 2); ink.scale(size / 32, size / 32);
  ink.lineWidth = 2.3; ink.lineCap = 'butt'; ink.lineJoin = 'miter'; ink.strokeStyle = ink.fillStyle;
  ink.stroke(new Path2D(lines));
  if (fill) ink.fill(new Path2D(fill));
  ink.fill(new Path2D(strip));
  ink.restore();
}

// A coin: a ring, six-sided for a digital currency, around the sign of the currency.
export function cutCoin(ink, code, x, y, size) {
  const [sign, digital] = COINS[code] ?? [code], r = size / 2;
  ink.save();
  ink.strokeStyle = ink.fillStyle; ink.lineWidth = size * .07; ink.lineJoin = 'miter';
  ink.beginPath();
  if (digital) for (let k = 0; k < 6; k++) ink.lineTo(x + r * .96 * Math.sin(k * Math.PI / 3), y - r * .96 * Math.cos(k * Math.PI / 3));
  else ink.arc(x, y, r * .93, 0, Math.PI * 2);
  ink.closePath(); ink.stroke();
  // A fine second ring, as the rim of a coin has.
  ink.lineWidth = size * .018; ink.beginPath();
  if (digital) for (let k = 0; k < 6; k++) ink.lineTo(x + r * .76 * Math.sin(k * Math.PI / 3), y - r * .76 * Math.cos(k * Math.PI / 3));
  else ink.arc(x, y, r * .75, 0, Math.PI * 2);
  ink.closePath(); ink.stroke();
  if (code === 'INR') {
    // The rupee is the site's own drawing, as on a page.
    ink.translate(x - r, y - r); ink.scale(size / 32, size / 32); ink.translate(RUPEE_IN_COIN.x, RUPEE_IN_COIN.y); ink.scale(RUPEE_IN_COIN.scale, RUPEE_IN_COIN.scale);
    ink.lineWidth = 2.3 / RUPEE_IN_COIN.scale; ink.lineCap = 'butt';
    ink.stroke(new Path2D(MARKS.rupee.ink)); ink.fill(new Path2D(MARKS.rupee.strip));
  } else {
    const cap = size * (sign.length > 1 ? .27 : .4);
    ink.font = `600 ${cap / .7}px ${FACE}`; ink.letterSpacing = '0px'; ink.textAlign = 'center'; ink.textBaseline = 'alphabetic';
    ink.fillText(sign, x, y + cap / 2);
  }
  ink.restore();
}

// A closed curve or a line drawn once for every place it repeats along the strip, and once
// more beyond each end, so the print loops without a seam.
function around(ink, width, count, draw) {
  for (let i = -1; i <= count; i++) draw(i * width / count);
}

// Every strip on a page carries the same print, so a second strip, such as the one in "See a
// settlement", takes the one already drawn instead of drawing it again.
const prints = new Map();
export function drawPrint({ width = 4096 } = {}) {
  if (!prints.has(width)) prints.set(width, paintPrint(width));
  return prints.get(width);
}

function paintPrint(width) {
  const height = width * 3 / 32, unit = height / 384;
  const ink = surface(width, height);
  ink.fillStyle = '#000080'; ink.fillRect(0, 0, width, height);
  let seed = 7;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < 2600; i++) {
    const y = random() * height, long = (300 + random() * 1900) * unit, x = random() * width;
    ink.fillStyle = `rgba(0,0,${random() > .5 ? 255 : 0},${.05 + random() * .12})`;
    const thick = (.7 + random() * 1.4) * unit;
    ink.fillRect(x, y, long, thick); ink.fillRect(x - width, y, long, thick);
  }
  ink.fillStyle = '#0f0';
  for (const [y, thick] of [[.052, 2.6], [.232, 1.6], [.768, 1.6], [.948, 2.6]]) ink.fillRect(0, height * y - thick * unit / 2, width, thick * unit);

  const engraved = draw => {
    const cut = surface(width, height);
    cut.fillStyle = '#000'; cut.fillRect(0, 0, width, height);
    cut.strokeStyle = cut.fillStyle = '#fff'; cut.lineCap = 'round'; cut.lineJoin = 'round';
    draw(cut);
    return cut.getImageData(0, 0, width, height).data;
  };
  // A wave drawn across the whole length of print: `y` gives its height at a share of the length.
  const wave = (cut, y, alpha, thick) => {
    cut.globalAlpha = alpha; cut.lineWidth = thick * unit; cut.beginPath();
    for (let x = -6; x <= width + 6; x += 3) { const at = y(x / width); if (x < 0) cut.moveTo(x, at); else cut.lineTo(x, at); }
    cut.stroke();
  };
  const TAU = Math.PI * 2, bands = [.142, .858], reach = .062 * height;

  // Abroad: two ropes of five waves that run against each other, so they weave, and a field of
  // slow waves that swell and narrow along the strip.
  const abroad = engraved(cut => {
    for (const middle of bands) for (const way of [1, -1]) for (let k = 0; k < 5; k++)
      wave(cut, t => height * middle + reach * Math.sin(way * t * TAU * 40 + k * TAU / 5), .5, 1.1);
    for (let k = 0; k < 13; k++)
      wave(cut, t => height * (.5 + .205 * (.7 + .3 * Math.cos(t * TAU * 10)) * Math.sin(t * TAU * 5 + k * TAU / 13)), .2, 1);
  });

  // India: along each edge, a row of dots with a loop drawn around each, every loop crossing
  // the next. In the middle, circles on a square grid, as wide as they are far apart over the
  // diagonal, which leaves a four-petalled flower in every square.
  const india = engraved(cut => {
    const loops = 56, r = reach * .86;
    for (const middle of bands) around(cut, width, loops, x => {
      const y = height * middle;
      cut.globalAlpha = .52; cut.lineWidth = 1.1 * unit;
      cut.beginPath(); cut.ellipse(x, y, width / loops * .64, r, 0, 0, TAU); cut.stroke();
      cut.beginPath(); cut.arc(x, y, 2.6 * unit, 0, TAU); cut.fill();
    });
    const step = height / 6, top = height * .25, bottom = height * .75;
    cut.save(); cut.beginPath(); cut.rect(0, top, width, bottom - top); cut.clip();
    cut.globalAlpha = .17; cut.lineWidth = 1 * unit;
    for (let row = 0; row <= 3; row++) around(cut, width, Math.round(width / step), x => {
      cut.beginPath(); cut.arc(x, top + row * step, step / Math.SQRT2, 0, TAU); cut.stroke();
    });
    cut.restore();
  });

  const print = ink.getImageData(0, 0, width, height), data = print.data;
  for (let i = 0; i < data.length; i += 4) { data[i] = abroad[i]; data[i + 3] = india[i]; }
  return print;
}

// The signs on the two faces of the coin a payment travels in, as heights: red is the dollar
// on its six-sided face, green the rupee on its round one. Softened, so that the relief has a
// bevel that catches the light.
export function drawSigns(size = 512, code = 'USD', turned = false) {
  // The first face of a coin is the sender's; for a payment out of India that is the rupee.
  const [abroad, india] = turned ? ['#0f0', '#f00'] : ['#f00', '#0f0'];
  const ink = surface(size, size);
  ink.fillStyle = '#000'; ink.fillRect(0, 0, size, size);
  ink.globalCompositeOperation = 'lighter';
  ink.fillStyle = abroad;
  const [sign] = COINS[code] ?? ['FX'], cap = size * (sign.length > 2 ? .19 : sign.length > 1 ? .27 : .36);
  ink.font = `650 ${cap / .7}px ${FACE}`; ink.textAlign = 'center'; ink.textBaseline = 'alphabetic';
  ink.fillText(sign, size / 2, size / 2 + cap / 2);
  ink.fillStyle = ink.strokeStyle = india;
  ink.save();
  ink.translate(size * .04, size * .04); ink.scale(size * .92 / 32, size * .92 / 32); ink.translate(RUPEE_IN_COIN.x, RUPEE_IN_COIN.y); ink.scale(RUPEE_IN_COIN.scale, RUPEE_IN_COIN.scale);
  ink.lineWidth = 2.5 / RUPEE_IN_COIN.scale; ink.lineCap = 'butt';
  ink.stroke(new Path2D(MARKS.rupee.ink)); ink.fill(new Path2D(MARKS.rupee.strip));
  ink.restore();
  // Two passes of a box blur each way come close to a gaussian, the same in every browser. It is
  // plain counting along the bytes, for a coin can change its face while the strip is moving.
  const image = ink.getImageData(0, 0, size, size), data = image.data, reach = Math.round(size / 110), wide = reach * 2 + 1, last = size - 1, line = new Uint8ClampedArray(size);
  for (let pass = 0; pass < 4; pass++) for (let channel = 0; channel < 2; channel++) for (let a = 0; a < size; a++) {
    const step = pass % 2 ? size * 4 : 4, from = a * (pass % 2 ? 4 : size * 4) + channel, first = data[from], end = data[from + last * step];
    for (let b = 0, at = from; b < size; b++, at += step) line[b] = data[at];
    let sum = first * (reach + 1);
    for (let b = 1; b <= reach; b++) sum += line[b];
    for (let b = 0, at = from; b < size; b++, at += step) {
      data[at] = sum / wide;
      sum += (b + reach < last ? line[b + reach + 1] : end) - (b > reach ? line[b - reach] : first);
    }
  }
  return image;
}

// One settlement's data, etched large across the middle of the strip. `length` is in
// strip units, so lettering keeps its proportions whatever it says. Give `under` to cut
// something else into the other face. A cut is a line of text, which a mark or a coin can
// lead or follow (`icon`, `coin`, `after`), or a mark or coin alone (`mark`, `coin` without text).
export function drawRecord(marks, { under, later, length, width = .5, resolution = 2560 } = {}) {
  const ink = surface(resolution, Math.round(resolution * width / length));
  const { width: w, height: h } = ink.canvas;
  ink.fillStyle = '#000'; ink.fillRect(0, 0, w, h);
  ink.globalCompositeOperation = 'lighter'; ink.textBaseline = 'alphabetic';
  // Red is the upper face, green the underside, blue the upper face later on. A face nothing
  // is given for says what the upper face says.
  const upper = `#f${under ? 0 : 'f'}${later ? 0 : 'f'}`;
  const cuts = [...marks.map(mark => [upper, mark]), ...(under ?? []).map(mark => ['#0f0', mark]), ...(later ?? []).map(mark => ['#00f', mark])];
  for (const [face, mark] of cuts) {
    const { text, icon, coin, at = 0, line = .5, size = .4, align = 'left', weight = 600, track = -.02, turned = false, room = 1 } = mark;
    ink.fillStyle = face;
    const draw = (x, y, across) => coin ? cutCoin(ink, coin, x, y, across) : cutMark(ink, icon ?? mark.mark, x, y, across);
    if (!text) {
      const across = h * size;
      draw(w * at + (align === 'left' ? across / 2 : align === 'right' ? -across / 2 : 0), h * line, across);
      continue;
    }
    let cap = h * size;
    const set = () => { ink.font = `${weight} ${cap / .7}px ${FACE}`; ink.letterSpacing = `${cap / .7 * track}px`; };
    set();
    // A sign leads its text, a little taller than the capitals, and takes its share of the room.
    const lead = () => icon || coin ? Math.min(cap * (coin ? 1.5 : 1.7), h * .48) : 0, gap = () => icon || coin ? Math.min(cap * .42, h * .12) : 0;
    // Long lettering gets smaller instead of running off the strip. `sized` lists other
    // texts that are set at this place in turn, so that all of them come out one size.
    const widest = () => Math.max(...(mark.sized ?? [text]).map(each => ink.measureText(each).width));
    if (widest() + lead() + gap() > w * room) { cap *= Math.max(.1, w * room - lead() - gap()) / widest(); set(); }
    const wide = ink.measureText(text).width, whole = wide + lead() + gap();
    const left = w * at - (align === 'right' ? whole : align === 'center' ? whole / 2 : 0);
    ink.textAlign = 'left';
    ink.save();
    ink.translate(w * at, h * line);
    if (turned) ink.rotate(Math.PI);
    ink.translate(left - w * at, 0);
    // The sign leads the text, or follows it where `after` says so.
    if (lead()) draw(mark.after ? wide + gap() + lead() / 2 : lead() / 2, 0, lead());
    ink.fillStyle = face;
    ink.fillText(text, mark.after ? 0 : lead() + gap(), cap / 2);
    ink.restore();
  }
  return ink.canvas;
}
