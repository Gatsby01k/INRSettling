// What is printed on the metal. One repeating texture carries four layers in its channels.
// Red is the lettering on the side a payment is funded from and alpha the lettering on the
// side it is delivered to: the same line of coins, in the currencies of the world on one and
// in rupees on the other. Green is engraved line work and blue is brushed grain.
import { COINS, MARKS, RUPEE_IN_COIN } from '../marks.js';

const FACE = 'Sora, "Instrument Sans", sans-serif';
// The currencies a corridor can be scoped in, as the planner lists them.
const FUNDED = ['USD', 'EUR', 'AED', 'SGD', 'USDT', 'USDC'];
// The clear field a coin and its code stand in, in units of the print.
const FIELD = 316;
// How many coins one length of print carries, and how much of each coin's share is its field.
export const PRINT = { coins: FUNDED.length, field: FIELD * FUNDED.length / 4096 };

export async function loadFaces() {
  // Sora has no rupee sign; the latin-ext Instrument Sans file does, for an amount in a record.
  await Promise.all([document.fonts.load('600 40px Sora'), document.fonts.load('600 40px "Instrument Sans"', '₹')]).catch(() => {});
}

const surface = (width, height) => {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  return canvas.getContext('2d', { alpha: false, willReadFrequently: true });
};

// Repeat a phrase a whole number of times so the strip can loop without a seam.
function ring(ink, phrase, y, size) {
  ink.font = `600 ${size}px ${FACE}`;
  ink.letterSpacing = `${size * .17}px`;
  const natural = ink.measureText(phrase).width, width = ink.canvas.width;
  const count = Math.max(1, Math.round(width / natural));
  for (let i = 0; i < count; i++) {
    ink.save();
    ink.translate(i * width / count, y);
    ink.scale(width / count / natural, 1);
    ink.fillText(phrase, 0, 0);
    ink.restore();
  }
}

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

// The line of coins along the middle of the strip: each with its code, and a dotted route on
// to the next. Both sides of a payment have their coins on the same spots, so a coin that
// crosses from one side to the other changes on the spot.
function coins(ink, codes, unit) {
  const { width, height } = ink.canvas, pitch = width / codes.length, y = height / 2, size = 132 * unit;
  for (const [i, code] of codes.entries()) {
    const x = pitch * i + size / 2 + 16 * unit;
    cutCoin(ink, code, x, y, size);
    ink.font = `600 ${27 * unit}px ${FACE}`; ink.letterSpacing = `${27 * unit * .17}px`; ink.textAlign = 'left'; ink.textBaseline = 'middle';
    const from = x + size / 2 + 20 * unit;
    ink.fillText(code, from, y + unit);
    for (let at = pitch * i + (FIELD + 14) * unit; at < pitch * (i + 1) - 10 * unit; at += 30 * unit) { ink.beginPath(); ink.arc(at, y, 3.4 * unit, 0, Math.PI * 2); ink.fill(); }
  }
}

export function drawPrint({ upper, lower, width = 4096 }) {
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
  ink.globalCompositeOperation = 'lighter';
  // Guilloche: families of one curve shifted in phase, as on security paper.
  const weave = (lines, periods, reach, swell, alpha) => {
    ink.strokeStyle = `rgba(0,255,0,${alpha})`; ink.lineWidth = 1.3 * unit;
    for (let k = 0; k < lines; k++) {
      ink.beginPath();
      for (let x = -4; x <= width + 4; x += 4) {
        const a = x / width * Math.PI * 2;
        const y = height * (.5 + reach * (1 - swell + swell * Math.cos(a * periods * 2)) * Math.sin(a * periods + k / lines * Math.PI * 2));
        if (x < 0) ink.moveTo(x, y); else ink.lineTo(x, y);
      }
      ink.stroke();
    }
  };
  weave(20, 6, .165, .3, .62); weave(9, 12, .06, .12, .5);
  ink.fillStyle = '#0f0';
  for (const [y, thick] of [[.052, 2.6], [.232, 1.6], [.768, 1.6], [.948, 2.6]]) ink.fillRect(0, height * y - thick * unit / 2, width, thick * unit);

  // The lettering, once for each side of a payment.
  const lettered = codes => {
    const cut = surface(width, height);
    cut.fillStyle = '#000'; cut.fillRect(0, 0, width, height);
    cut.fillStyle = '#fff'; cut.textBaseline = 'middle';
    ring(cut, upper, height * .145, 24 * unit);
    ring(cut, lower, height * .86, 24 * unit);
    coins(cut, codes, unit);
    return cut.getImageData(0, 0, width, height).data;
  };
  const funded = lettered(FUNDED), delivered = lettered(FUNDED.map(() => 'INR'));
  // The line work stands back wherever a coin, its code or the route is cut.
  const print = ink.getImageData(0, 0, width, height), data = print.data, row = width * 4;
  for (let i = 0; i < data.length; i += 4) { data[i] = funded[i]; data[i + 3] = delivered[i]; }
  const pitch = width / FUNDED.length, edge = 30 * unit, field = FIELD * unit;
  for (let x = 0; x < width; x++) {
    const along = x % pitch, calm = Math.min(1, along / edge, Math.max(0, field - along) / edge);
    if (calm) for (let y = Math.round(height * .245); y < Math.round(height * .755); y++) data[y * row + x * 4 + 1] *= 1 - .88 * calm;
  }
  return print;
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
