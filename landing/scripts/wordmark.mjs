// The name INRSETTLE in the metal of the mark. Every letter keeps the outline it has in brand/inrsettle-wordmark.svg
// and becomes a strip that is folded, brushed, lit and engraved the way the S is. Used by render-logo.mjs; `drawName`
// runs in a browser page, so it leans on nothing outside itself. Coordinates are those of the wordmark: the letters
// stand between y 5 and 78.5 and run from x 5 to 918.

const box = (x0, y0, x1, y1) => `M${x0} ${y0}H${x1}V${y1}H${x0}z`;

// A strip: `cut` is its part of the letter, `line` its middle, along which the braid is engraved; `run` says which way
// the metal is brushed; `lit` is where the light lies on it and how wide; `deep` is the stretch, [axis, from, to], over
// which it comes out of the shade of the strip that lies on it. Strips are listed from the lowest to the topmost.
export const GLYPHS = {
  I: { from: 0, to: 25, shape: 'M5 5h15v73.5H5z', strips: [
    { cut: box(0, 0, 25, 84), run: ['x'], line: 'M12.5 5V78.5', axis: 'y', lit: [31, 15] },
  ] },
  N: { from: 54, to: 150, shape: 'M58.5 78.5V14.5A9.5 9.5 0 0 1 68 5h2.6a9.5 9.5 0 0 1 6.5 2.6L130 57.3V5h15v64a9.5 9.5 0 0 1-9.5 9.5h-1.6a9.5 9.5 0 0 1-6.5-2.6L73.5 25.6V78.5z', strips: [
    { cut: box(55, 0, 73.5, 84), run: ['x'], line: 'M66 12V78.5', axis: 'y', lit: [59, 13], deep: ['y', 15, 46] },
    { cut: box(130, 0, 150, 84), run: ['x'], line: 'M137.5 5V72', axis: 'y', lit: [23, 13], deep: ['y', 67, 36] },
    { cut: 'M50 3.6L73.5 25.6L127.4 75.9L137 85H152V77.9L130 57.3L77.1 7.6L68 -1H50z', run: ['along', 73.5, 25.6, 127.4, 75.9], line: 'M62 5.8L141.5 79.8', axis: 'x', lit: [99, 14], base: .02 },
  ] },
  R: { from: 178, to: 276, shape: 'M182.5 5H245.4a24.6 24.6 0 0 1 5.4 48.6L270.6 78.5H251.6L232.4 53.8H197V78.5H182.5V41.2H245a11.5 11.5 0 0 0 0-23H182.5z', strips: [
    { cut: 'M222 44H262L278 84H246z', run: ['along', 232.4, 53.8, 251.6, 78.5], line: 'M238 48L262 79.5', axis: 'y', lit: [71, 8], deep: ['y', 51, 68] },
    { cut: box(178, 40, 197, 84), run: ['x'], line: 'M189.7 50V78.5', axis: 'y', lit: [73, 9], deep: ['y', 53, 70] },
    { cut: 'M262 38V53.8H204C195 53.9 186 58.6 182 68.5H178V38z', run: ['y'], line: 'M186 50Q189 47.5 196 47.5H246', axis: 'x', lit: [203, 13], deep: ['x', 248, 211] },
    { cut: 'M178 0H275V29.6A24.6 24.6 0 0 1 250.8 53.6L247 53.8H229C241 50.5 251 43 256.4 30.6L245 29.7H178z', run: ['round', 245.2, 29.6, 1], line: 'M182.5 11.6H245.2A18 18 0 0 1 257 43', axis: 'x', lit: [214, 17], base: .02 },
  ] },
  S: { from: 299, to: 396, shape: 'M325.8 5H389.4L381.6 18.2H325.8a8.6 8.6 0 0 0 0 17.2H368.6a21.55 21.55 0 0 1 0 43.1H303.4L311 65.3H368.6a8.35 8.35 0 0 0 0-16.7H325.8a21.8 21.8 0 0 1 0-43.6z', strips: [
    { cut: box(300, 60, 395, 82), run: ['y'], line: 'M307 71.9H362', axis: 'x', lit: [324, 13], deep: ['x', 367, 337] },
    { cut: 'M300 14H392V82H342C360 79 373 71 376.8 57.6L368.6 56.9H300z', run: ['ess'], line: 'M309 36Q314 42 325.8 42H368.6A15 15 0 0 1 377 69', axis: 'x', lit: [351, 14], deep: ['x', 306, 336] },
    { cut: 'M395 0V24H331L325.8 26.8L320 20.6C313.5 25.5 309.6 31.5 307.4 40H300V0z', run: ['round', 325.8, 26.8, -1], line: 'M385.5 11.6H325.8A15.2 15.2 0 0 0 311 25', axis: 'x', lit: [355, 14], base: .02 },
  ] },
  E: { from: 416, to: 506, shape: 'M429 5H501L493.5 18.2H421.5zM421.5 35.4H494.5L487 48.6H436.1V58.8a6.5 6.5 0 0 0 6.5 6.5H501L493.5 78.5H437A15.5 15.5 0 0 1 421.5 63z', strips: [
    { cut: box(415, 60, 505, 82) + box(415, 47, 438, 82), run: ['hook', 442.6, 58.8], line: 'M428.8 50V58.8A13.5 13.1 0 0 0 442.6 71.9H497', axis: 'x', lit: [472, 16], deep: ['x', 429, 462] },
    { cut: 'M500 30V48.6H444C434 48.7 425 54 421.5 64.5H415V30z', run: ['y'], line: 'M426 47Q430 42 440 42H491', axis: 'x', lit: [462, 14] },
    { cut: box(415, 0, 505, 20), run: ['y'], line: 'M425 11.6H497', axis: 'x', lit: [455, 15], base: .02 },
  ] },
  T: { from: 521, to: 611, shape: 'M526.6 5h79.6v13.2H574V78.5h-15V18.2H526.6z', strips: [
    { cut: box(555, 12, 578, 82), run: ['x'], line: 'M566.5 14V78.5', axis: 'y', lit: [56, 13], deep: ['y', 17, 42] },
    { cut: box(520, 0, 610, 18.2), run: ['y'], line: 'M526.6 11.6H606.2', axis: 'x', lit: [560, 16], base: .02 },
  ] },
  L: { from: 734, to: 817, shape: 'M739.5 5h15V58.3a7 7 0 0 0 7 7H812.2L809 78.5H759a19.5 19.5 0 0 1-19.5-19.5z', strips: [
    { cut: box(741, 55, 816, 84), run: ['y'], line: 'M764 71.9H810.6', axis: 'x', lit: [795, 11], deep: ['x', 757, 786] },
    { cut: 'M735 0H757V20L754.5 58.3C758.4 70.5 770 78 787 80V84H735z', run: ['foot', 761.5, 58.3], line: 'M747 5V58.3A14.5 14 0 0 0 760 72.4', axis: 'y', lit: [29, 15] },
  ] },
};

// Which letters stand where: the second T and the second E are the first ones, moved along.
export const LETTERS = [['I', 0], ['N', 0], ['R', 0], ['S', 0], ['E', 0], ['T', 0], ['T', 105], ['L', 0], ['E', 417]];

// Colours measured on the mark, from the deepest shade of each metal to the light on it. Steel comes twice: as it is
// on the mark for dark ground, and one tone deeper for paper, where thin letters need more weight than the wide S.
export const METALS = {
  night: [[0, '#0b0f13'], [.14, '#222c33'], [.3, '#4a565f'], [.46, '#84959f'], [.6, '#abb8c2'], [.74, '#d0d8de'], [.88, '#eef2f5'], [1, '#ffffff']],
  day: [[0, '#05090d'], [.14, '#101a22'], [.3, '#24313b'], [.46, '#465663'], [.6, '#6b7c89'], [.74, '#a3b1bc'], [.88, '#dfe6eb'], [1, '#ffffff']],
  orange: [[0, '#2a0b00'], [.14, '#7a2400'], [.3, '#cb4001'], [.46, '#ee5201'], [.6, '#fd6f01'], [.74, '#fd9402'], [.88, '#fcbb1e'], [1, '#fff0a8']],
  amber: [[0, '#2a1300'], [.14, '#713900'], [.3, '#bd6600'], [.46, '#e58602'], [.6, '#f8a006'], [.74, '#fdbd1e'], [.88, '#ffdb5c'], [1, '#fff7cc']],
  lime: [[0, '#1c2500'], [.14, '#435204'], [.3, '#6d8c08'], [.46, '#93b008'], [.6, '#b2cb0c'], [.74, '#cfe431'], [.88, '#e5f55e'], [1, '#fbffd0']],
  green: [[0, '#032010'], [.14, '#084a25'], [.3, '#0f7a3c'], [.46, '#1a9a49'], [.6, '#2fb656'], [.74, '#5bd67a'], [.88, '#9cf0ae'], [1, '#e8ffec']],
  teal: [[0, '#00211d'], [.14, '#01443a'], [.3, '#017260'], [.46, '#018f78'], [.6, '#02a98e'], [.74, '#03cead'], [.88, '#2df0cf'], [1, '#d6fff6']],
};

// `cold` leaves the whole name in steel, as it is before a payment has been through it. `small` is for letters a few
// points high: the light on them is even and the folds are shallow, or the bright bands would cut the strokes apart.
export async function drawName({ GLYPHS, LETTERS, METALS, scale = 8, steel = 'night', cold = false, small = false }) {
  const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
  const ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const sheet = (w, h) => { const c = new OffscreenCanvas(w, h); return c.getContext('2d', { willReadFrequently: true }); };

  const linear = hex => [1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);
  const ramp = stops => {
    const table = new Float32Array(258 * 3);
    for (let i = 0; i <= 257; i++) {
      const x = Math.min(1, i / 256); let k = 0; while (k < stops.length - 2 && stops[k + 1][0] < x) k++;
      const [a, from] = stops[k], [b, to] = stops[k + 1], t = clamp((x - a) / (b - a)), p = linear(from), q = linear(to);
      for (let c = 0; c < 3; c++) table[i * 3 + c] = p[c] + (q[c] - p[c]) * t;
    }
    return table;
  };
  const tables = Object.fromEntries(Object.entries(METALS).map(([name, stops]) => [name, ramp(stops)]));
  // the dyes follow one another along SETTLE as they do along the S
  const DYES = [['orange', .17], ['amber', .33], ['lime', .43], ['green', .585], ['teal', .725]];
  const tint = (x, L, out) => {
    const at = L * 256, k = at | 0, t = at - k, hue = (x - 303) / 615;
    const read = (table, share) => { for (let c = 0; c < 3; c++) out[c] += share * (table[k * 3 + c] * (1 - t) + table[k * 3 + 3 + c] * t); };
    out[0] = out[1] = out[2] = 0;
    if (cold || x < 290) return read(tables[steel], 1);
    let i = 0; while (i < DYES.length - 1 && DYES[i + 1][1] < hue) i++;
    if (hue <= DYES[0][1] || i === DYES.length - 1) return read(tables[DYES[i][0]], 1);
    const mix = ease(DYES[i][1], DYES[i + 1][1], hue); read(tables[DYES[i][0]], 1 - mix); read(tables[DYES[i + 1][0]], mix);
  };

  // brushing: scratches that are thin across the strip and long along it
  const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + 7) * 43758.5453; return s - Math.floor(s); };
  const scratch = (u, v, fine, long) => {
    v *= fine; const row = Math.floor(v), f = v - row, s = f * f * (3 - 2 * f);
    const one = k => { const x = u * long * (.6 + .8 * hash(k)) + hash(k + 91) * 97, j = Math.floor(x), t = x - j, m = t * t * (3 - 2 * t); return hash(k, j) * (1 - m) + hash(k, j + 1) * m; };
    return one(row) * (1 - s) + one(row + 1) * s - .5;
  };

  // distance from every point of a shape to its edge
  const depth = (cover, w, h) => {
    const FAR = 1e12, d = new Float64Array(w * h), n = Math.max(w, h), g = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1), r = new Float64Array(n);
    const pass = m => { let k = 0; v[0] = 0; z[0] = -FAR; z[1] = FAR; for (let q = 1; q < m; q++) { let s; do { const p = v[k]; s = ((g[q] + q * q) - (g[p] + p * p)) / (2 * q - 2 * p); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = FAR; } k = 0; for (let q = 0; q < m; q++) { while (z[k + 1] < q) k++; const p = v[k]; r[q] = (q - p) * (q - p) + g[p]; } };
    for (let x = 0; x < w; x++) { for (let y = 0; y < h; y++) g[y] = cover[y * w + x] > .5 ? 1e9 : 0; pass(h); for (let y = 0; y < h; y++) d[y * w + x] = r[y]; }
    for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) g[x] = d[y * w + x]; pass(w); for (let x = 0; x < w; x++) d[y * w + x] = Math.max(0, Math.sqrt(r[x]) - .5); }
    const calm = new Float64Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = x + i, Y = y + j; if (X < 0 || Y < 0 || X >= w || Y >= h || !cover[Y * w + X]) continue; s += d[Y * w + X]; n++; } calm[y * w + x] = n ? s / n : 0; }
    return calm;
  };
  const blur = (src, w, h, r) => {
    let a = src;
    for (let round = 0; round < 3; round++) {
      const b = new Float32Array(w * h), c = new Float32Array(w * h);
      for (let y = 0; y < h; y++) { let s = 0; for (let x = -r; x < w; x++) { if (x + r < w) s += a[y * w + x + r]; if (x - r - 1 >= 0) s -= a[y * w + x - r - 1]; if (x >= 0) b[y * w + x] = s / (2 * r + 1); } }
      for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y < h; y++) { if (y + r < h) s += b[(y + r) * w + x]; if (y - r - 1 >= 0) s -= b[(y - r - 1) * w + x]; if (y >= 0) c[y * w + x] = s / (2 * r + 1); } }
      a = c;
    }
    return a;
  };

  // place of a point in its strip: v across it, u along it
  const place = ([kind, p, q, r, s], x, y) => {
    if (kind === 'x') return [x, y];
    if (kind === 'y') return [y, x];
    if (kind === 'along') { const l = Math.hypot(r - p, s - q); return [((x - p) * (s - q) - (y - q) * (r - p)) / l, ((x - p) * (r - p) + (y - q) * (s - q)) / l]; }
    if (kind === 'round') { const past = (x - p) * r > 0; return past ? [Math.hypot(x - p, y - q), p + r * 15 * Math.atan2((x - p) * r, Math.max(1e-3, q - y))] : [Math.abs(y - q), x]; }
    if (kind === 'ess') return x < 325.8 ? [Math.hypot(x - 325.8, y - 26.8), 325.8 - 15 * Math.atan2(325.8 - x, y - 26.8)] : x > 368.6 ? [30.15 - Math.hypot(x - 368.6, y - 56.95), 368.6 + 15 * Math.atan2(x - 368.6, 56.95 - y)] : [y - 26.8, x];
    // a strip that comes down and turns to the right
    return x >= p ? [y - q, x] : y <= q ? [p - x, y - q + p] : [Math.hypot(x - p, y - q), p - 13 * Math.atan2(p - x, y - q)];
  };

  const [level, light, fold] = small ? steel === 'day' ? [.47, .13, .5] : [.60, .20, .42] : [.5, .40, .06];
  const deepen = small && steel === 'day';
  const LIGHT = [-.30, -.954], fine = scale * 2, W = 913 * scale, H = 73.5 * scale;
  const result = sheet(W, H), whole = result.createImageData(W, H);

  for (const [name, shift] of LETTERS) {
    const { from, to, shape, strips } = GLYPHS[name], w = Math.round((to - from) * fine), h = H * 2, ox = -from * fine, oy = -5 * fine;
    const ink = new Float32Array(w * h * 4), colour = [0, 0, 0];
    strips.forEach((strip, index) => {
      const g = sheet(w, h); g.setTransform(fine, 0, 0, fine, ox, oy); g.fill(new Path2D(shape)); g.globalCompositeOperation = 'destination-in'; g.fill(new Path2D(strip.cut));
      const seen = g.getImageData(0, 0, w, h).data, cover = new Float32Array(w * h); for (let i = 0; i < w * h; i++) cover[i] = seen[i * 4 + 3] / 255;
      const D = depth(cover, w, h);

      // the braid: strands that swing from one side to the other inside two swelling outlines
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path'); path.setAttribute('d', strip.line);
      const long = path.getTotalLength(), points = [];
      for (let s = 0; s <= long; s += .3) { const p = path.getPointAtLength(s), q = path.getPointAtLength(Math.min(long, s + .05)), r = path.getPointAtLength(Math.max(0, s - .05)), l = Math.hypot(q.x - r.x, q.y - r.y) || 1; points.push([p.x, p.y, -(q.y - r.y) / l, (q.x - r.x) / l, s]); }
      const engrave = off => {
        const e = sheet(w, h); e.setTransform(fine, 0, 0, fine, ox, oy + off * fine); e.strokeStyle = '#fff'; e.lineJoin = 'round';
        const swell = s => 2.55 + 1.2 * Math.cos((s - long / 2) * 2 * Math.PI / 23.5);
        const strand = (at, width) => { e.lineWidth = width; e.beginPath(); points.forEach(([x, y, nx, ny, s], i) => { const o = swell(s) * at(s); e[i ? 'lineTo' : 'moveTo'](x + nx * o, y + ny * o); }); e.stroke(); };
        strand(() => 1, .17); strand(() => -1, .17); for (let k = 0; k < 13; k++) strand(s => .98 * Math.sin(s * Math.PI / 23.5 + k / 13 * 2 * Math.PI), .095);
        const data = e.getImageData(0, 0, w, h).data, line = new Float32Array(w * h); for (let i = 0; i < w * h; i++) line[i] = data[i * 4 + 3] / 255; return line;
      };
      const groove = engrave(0), glint = engrave(.13), plain = cold || 'INR'.includes(name);

      // the shadow this strip throws on what lies under it
      if (index) { const near = blur(cover, w, h, Math.round(1 * fine)), dy = Math.round(.7 * fine), dx = Math.round(.3 * fine); for (let y = dy; y < h; y++) for (let x = dx; x < w; x++) { const s = near[(y - dy) * w + x - dx], j = (y * w + x) * 4; if (s > .002 && ink[j + 3]) { const m = 1 - .85 * Math.min(1, s * 1.25); ink[j] *= m; ink[j + 1] *= m; ink[j + 2] *= m; } } }

      const [bright, spread] = strip.lit;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x, c = cover[i]; if (c <= 0) continue;
        const ux = (x + .5 - ox) / fine, uy = (y + .5 - oy) / fine, d = D[i] / fine, [v, u] = place(strip.run, ux, uy), at = strip.axis === 'x' ? ux : uy, off = Math.abs(at - bright) / spread;
        // light on the metal: one bright band, a slightly darker shoulder, a hint of light again at the far ends
        let L = level - (deepen && !plain ? .05 : 0) + (strip.base ?? 0) + light * (Math.exp(-off * off) - .175 * Math.exp(-(((off - 1.75) / .7) ** 2)) + .1 * ease(2.4, 3.6, off)), shade = 1;
        if (strip.deep) { const [axis, a, b] = strip.deep; shade = fold + (1 - fold) * ease(-.10, 1, ((axis === 'x' ? ux : uy) - a) / (b - a)) ** 1.15; L *= shade; }
        L += (scratch(u, v, 5.4, .11) * .10 + scratch(u + 40, v, 12, .2) * .06) * (.35 + .65 * shade);
        L += plain && shade > .45 ? glint[i] * .12 - groove[i] * .20 : (groove[i] * .19 - glint[i] * .09) * (.45 + .55 * shade);
        // the edge, as on the S: a bright line on top; underneath, the same line and below it the strip's own thickness
        if (d < 1.4) {
          const gx = D[y * w + Math.min(w - 1, x + 3)] - D[y * w + Math.max(0, x - 3)], gy = D[Math.min(h - 1, y + 3) * w + x] - D[Math.max(0, y - 3) * w + x], l = Math.hypot(gx, gy) || 1, face = -(gx * LIGHT[0] + gy * LIGHT[1]) / l;
          const up = ease(.05, .55, face), down = ease(.05, .55, -face), side = 1 - up - down, line = (a, b, s = .09) => ease(a - s, a + s, d) * (1 - ease(b - s, b + s, d));
          const glow = up * line(.10, .52) + down * line(.62, 1.0) + side * .55 * line(.10, .42), dark = up * .30 * line(.52, .80, .12) + down * line(-1, .62) + side * .4 * line(-1, .12), rim = .30 + .70 * shade;
          L += (Math.max(L, .97) - L) * glow * rim * .92; L += (.12 * (.5 + L) - L) * dark * .9;
          L += (.42 - L) * up * line(-1, .10) * .7;
        }
        tint(ux + shift, clamp(L), colour);
        const j = i * 4, under = ink[j + 3], a = c + under * (1 - c); for (let k = 0; k < 3; k++) ink[j + k] = (colour[k] * c + ink[j + k] * under * (1 - c)) / a; ink[j + 3] = a;
      }
    });
    // four fine points make one
    const X = (from + shift - 5) * scale;
    for (let y = 0; y < H; y++) for (let x = 0; x < w >> 1; x++) {
      let r = 0, g = 0, b = 0, a = 0; for (const [i, k] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const j = ((y * 2 + k) * w + x * 2 + i) * 4, c = ink[j + 3]; r += ink[j] * c; g += ink[j + 1] * c; b += ink[j + 2] * c; a += c; }
      if (!a || X + x < 0 || X + x >= W) continue;
      const j = (y * W + X + x) * 4; [r, g, b].forEach((v, k) => { whole.data[j + k] = Math.round(255 * clamp(v / a) ** (1 / 2.2)); }); whole.data[j + 3] = Math.round(255 * a / 4);
    }
  }
  result.putImageData(whole, 0, 0); return result.canvas;
}
