// What is printed on the metal. One repeating texture carries three layers in its
// channels: red is etched lettering, green is engraved line work, blue is brushed grain.
const FACE = 'Sora, "Instrument Sans", sans-serif';

export async function loadFaces() {
  // Sora has no rupee sign; the latin-ext Instrument Sans file does.
  await Promise.all([document.fonts.load('600 40px Sora'), document.fonts.load('600 40px "Instrument Sans"', '₹')]).catch(() => {});
}

const surface = (width, height) => {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  return canvas.getContext('2d', { alpha: false });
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
  weave(20, 7, .165, .3, .62); weave(9, 14, .06, .12, .5);
  ink.fillStyle = '#0f0';
  for (const [y, thick] of [[.052, 2.6], [.232, 1.6], [.768, 1.6], [.948, 2.6]]) ink.fillRect(0, height * y - thick * unit / 2, width, thick * unit);
  ink.fillStyle = '#f00'; ink.textBaseline = 'middle';
  ring(ink, upper, height * .145, 24 * unit);
  ring(ink, lower, height * .86, 24 * unit);
  return ink.canvas;
}

// One settlement's data, etched large across the middle of the strip. `length` is in
// strip units, so lettering keeps its proportions whatever it says. Give `under` to cut
// something else into the other face.
export function drawRecord(marks, { under, length, width = .5, resolution = 2560 } = {}) {
  const ink = surface(resolution, Math.round(resolution * width / length));
  const { width: w, height: h } = ink.canvas;
  ink.fillStyle = '#000'; ink.fillRect(0, 0, w, h);
  ink.globalCompositeOperation = 'lighter'; ink.textBaseline = 'alphabetic';
  const cuts = under ? [...marks.map(mark => ['#f00', mark]), ...under.map(mark => ['#0f0', mark])] : marks.map(mark => ['#ff0', mark]);
  for (const [face, mark] of cuts) {
    const { text, at = 0, line = .5, size = .4, align = 'left', weight = 600, track = -.02, turned = false, room = 1 } = mark;
    ink.fillStyle = face;
    let cap = h * size;
    ink.font = `${weight} ${cap / .7}px ${FACE}`; ink.letterSpacing = `${cap / .7 * track}px`;
    // Long amounts get smaller instead of running off the strip.
    const natural = ink.measureText(text).width;
    if (natural > w * room) { cap *= w * room / natural; ink.font = `${weight} ${cap / .7}px ${FACE}`; ink.letterSpacing = `${cap / .7 * track}px`; }
    ink.textAlign = align;
    ink.save();
    ink.translate(w * at, h * line);
    if (turned) ink.rotate(Math.PI);
    ink.fillText(text, 0, cap / 2);
    ink.restore();
  }
  return ink.canvas;
}
