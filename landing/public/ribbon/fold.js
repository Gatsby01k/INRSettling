// The ribbon is one strip of metal with a constant length. A fold only says how much
// the strip bends and twists at each point along it, so moving between two folds never
// stretches the metal.
export const SAMPLES = 560;
export const LENGTH = 17;
export const MIDDLE = LENGTH / 2;
// Distance of the camera. The view is always two units high at the depth of the strip.
export const EYE = 1 / Math.tan(11 * Math.PI / 180);

export const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = value => { const t = clamp(value); return t * t * t * (t * (6 * t - 15) + 10); };

// A value a camera takes runs through its keys with no jolt at any of them and never beyond
// them (Fritsch and Butland). `of` reads a key's value.
export function through(keys, of, p) {
  const n = keys.length;
  let k = 1; while (k < n - 1 && keys[k].at < p) k++;
  const i = k - 1, h = keys[k].at - keys[i].at, u = clamp((p - keys[i].at) / h), y = j => of(keys[j]);
  const slope = j => {
    if (j === 0 || j === n - 1) return 0;
    const ha = keys[j].at - keys[j - 1].at, hb = keys[j + 1].at - keys[j].at, a = (y(j) - y(j - 1)) / ha, b = (y(j + 1) - y(j)) / hb;
    return a * b <= 0 ? 0 : 3 * (ha + hb) / ((2 * hb + ha) / a + (hb + 2 * ha) / b);
  };
  const m0 = slope(i) * h, m1 = slope(k) * h, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * y(i) + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * y(k) + (u3 - u2) * m1;
}

// Each segment turns the strip by `turn` degrees over `length`, starting at `at`
// (or where the previous segment stopped). The shoulders ease in and out. A segment
// with `coil: [a, b]` bends at a rate that runs from a to b instead, like a watch spring;
// it eases into the rest of the strip but stays round where the strip itself ends.
export function profile(segments, twists = []) {
  const step = LENGTH / (SAMPLES - 1);
  const lay = list => {
    const out = new Float32Array(SAMPLES);
    let from = 0;
    for (const { turn = 0, coil, length, at = from } of list) {
      from = at + length;
      if (coil) {
        for (let i = 0; i < SAMPLES; i++) {
          const t = (i * step - at) / length;
          if (t >= 0 && t <= 1) out[i] += lerp(coil[0], coil[1], t) * (at > 0 ? ease(t / .12) : 1) * (from < LENGTH ? ease((1 - t) / .12) : 1);
        }
        continue;
      }
      if (!turn) continue;
      const weights = new Float32Array(SAMPLES);
      let total = 0;
      for (let i = 0; i < SAMPLES; i++) {
        const t = (i * step - at) / length;
        if (t <= 0 || t >= 1) continue;
        weights[i] = ease(t / .28) * ease((1 - t) / .28);
        total += weights[i] * step;
      }
      if (total) for (let i = 0; i < SAMPLES; i++) out[i] += weights[i] * turn * Math.PI / 180 / total;
    }
    return out;
  };
  return { bend: lay(segments), roll: lay(twists) };
}

export const emptyFold = () => ({ bend: new Float32Array(SAMPLES), roll: new Float32Array(SAMPLES) });

// Where an evenly heated strip turns teal, which is where its lettering changes sides: the
// place along the strip, the way a payment runs across it, and how plainly the line is drawn.
// A strip of one colour has no such place.
export function drawnBorder([level, slope]) {
  const even = Math.abs(slope) < .002, plain = Math.min(1, Math.abs(slope) / .02);
  return [even ? (level > .5 ? -1e3 : 1e3) : MIDDLE + (.5 - level) / slope, slope < 0 ? -1 : 1, plain * plain * (3 - 2 * plain)];
}

export function blend(a, b, t, out = emptyFold()) {
  for (let i = 0; i < SAMPLES; i++) {
    out.bend[i] = lerp(a.bend[i], b.bend[i], t);
    out.roll[i] = lerp(a.roll[i], b.roll[i], t);
  }
  return out;
}

// The spin that brings the middle of the strip back to horizontal after yaw and pitch.
export const level = (yaw, pitch) => -Math.atan2(Math.sin(pitch) * Math.sin(yaw), Math.cos(yaw));

function rotation(yaw, pitch, spin) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cs = Math.cos(spin), ss = Math.sin(spin);
  const a = [cy, 0, sy], b = [sp * sy, cp, -sp * cy], c = [-cp * sy, sp, cp * cy];
  return [0, 1, 2].map(i => cs * a[i] - ss * b[i]).concat([0, 1, 2].map(i => ss * a[i] + cs * b[i]), c);
}

// Walk outward from the anchor so a fold opens from its middle. Writes three rows of
// SAMPLES texels: position + curvature, normal + distance along the strip, width axis.
export function trace({ bend, roll }, pose = {}, out = new Float32Array(SAMPLES * 12)) {
  const { anchor = .5, x = 0, y = 0, z = 0, yaw = 0, pitch = 0, tilt = 0, spin = level(yaw, pitch) + tilt, bank = 0, scale = 1, axes } = pose;
  const step = LENGTH / (SAMPLES - 1), row = SAMPLES * 4, m = axes ?? rotation(yaw, pitch, spin);
  const held = clamp(anchor) * (SAMPLES - 1), start = Math.round(held);
  let px, py, tx, ty, tz, nx, ny, nz, bx, by, bz, pz;
  const write = i => {
    const o = i * 4;
    out[o] = (m[0] * px + m[1] * py + m[2] * pz) * scale + x;
    out[o + 1] = (m[3] * px + m[4] * py + m[5] * pz) * scale + y;
    out[o + 2] = (m[6] * px + m[7] * py + m[8] * pz) * scale + z;
    out[o + 3] = bend[i] / scale;
    out[row + o] = m[0] * nx + m[1] * ny + m[2] * nz;
    out[row + o + 1] = m[3] * nx + m[4] * ny + m[5] * nz;
    out[row + o + 2] = m[6] * nx + m[7] * ny + m[8] * nz;
    out[row + o + 3] = i * step;
    out[row * 2 + o] = m[0] * bx + m[1] * by + m[2] * bz;
    out[row * 2 + o + 1] = m[3] * bx + m[4] * by + m[5] * bz;
    out[row * 2 + o + 2] = m[6] * bx + m[7] * by + m[8] * bz;
    out[row * 2 + o + 3] = 1;
  };
  // Turn the tangent and normal around the width axis, half before and half after each step.
  const turn = angle => {
    const c = Math.cos(angle), s = Math.sin(angle);
    [tx, ty, tz, nx, ny, nz] = [tx * c + nx * s, ty * c + ny * s, tz * c + nz * s, nx * c - tx * s, ny * c - ty * s, nz * c - tz * s];
  };
  const twist = angle => {
    const c = Math.cos(angle), s = Math.sin(angle);
    [nx, ny, nz, bx, by, bz] = [nx * c + bx * s, ny * c + by * s, nz * c + bz * s, bx * c - nx * s, by * c - ny * s, bz * c - nz * s];
  };
  for (const way of [1, -1]) {
    px = (start - held) * step; py = pz = 0; tx = 1; ty = tz = 0;
    nx = 0; ny = Math.cos(bank); nz = Math.sin(bank); bx = 0; by = -nz; bz = ny;
    if (way === 1) write(start);
    for (let i = start + way; i >= 0 && i < SAMPLES; i += way) {
      const j = Math.min(i, i - way);
      const k = (bend[j] + bend[j + 1]) / 2 * step * way, w = (roll[j] + roll[j + 1]) / 2 * step * way;
      turn(k / 2);
      px += tx * step * way; py += ty * step * way; pz += tz * step * way;
      turn(k / 2);
      if (w) twist(w);
      write(i);
    }
  }
  return out;
}

// What each face of the strip looks at. For every station and both faces: how much of the
// space in front of the face other stretches of the strip fill (0 to 1), and how far along
// the strip those stretches lie on average, which says what colour they are. A fold that
// lies close over itself is dark and coloured there; an open one sees only the room.
// Works on traced frames, so it holds in any pose. Every second station is worked out and
// the ones between take the mean, which is as fine as the picture needs.
export function facing(frames, scale = 1, width = .5, out = new Float32Array(SAMPLES * 4)) {
  const row = SAMPLES * 4, both = row * 2, step = LENGTH / (SAMPLES - 1), long = step * scale, wide = width * scale / 3;
  const reach = (width * 2.2 * scale) ** 2, close = (long * 9) ** 2, apart = (width * 1.3 * scale) ** 2, least = (long * .5) ** 2;
  for (let i = 0; i < SAMPLES; i += 2) {
    const o = i * 4, px = frames[o], py = frames[o + 1], pz = frames[o + 2], nx = frames[row + o], ny = frames[row + o + 1], nz = frames[row + o + 2];
    let front = 0, frontAt = 0, back = 0, backAt = 0;
    for (let j = 0; j < SAMPLES; j += 4) {
      const middle = Math.min(SAMPLES - 1, j + 2), m = middle * 4, cx = frames[m] - px, cy = frames[m + 1] - py, cz = frames[m + 2] - pz, away = cx * cx + cy * cy + cz * cz;
      if (away > reach) continue;
      // Far off, four stations count as one patch across the whole width. Close by, each
      // station counts alone, in three patches across.
      const near = away <= close, first = near ? j : middle, last = near ? Math.min(SAMPLES - 1, j + 3) : middle, sides = away > apart ? 0 : 1;
      const area = long * (near ? 1 : 4) * (sides ? wide : wide * 3) / Math.PI;
      for (let k = first; k <= last; k++) {
        if (k === i) continue;
        const q = k * 4, mx = frames[row + q], my = frames[row + q + 1], mz = frames[row + q + 2];
        for (let side = -sides; side <= sides; side++) {
          const shift = side * wide, x = frames[q] + frames[both + q] * shift - px, y = frames[q + 1] + frames[both + q + 1] * shift - py, z = frames[q + 2] + frames[both + q + 2] * shift - pz;
          const far = Math.max(least, x * x + y * y + z * z), up = x * nx + y * ny + z * nz, share = Math.abs(up * (x * mx + y * my + z * mz)) * area / (far * far);
          if (up > 0) { front += share; frontAt += share * k; } else { back += share; backAt += share * k; }
        }
      }
    }
    // Layers behind the nearest one are hidden by it, so many layers count for little more than one.
    out[o] = 1 - Math.exp(-1.4 * front); out[o + 1] = front ? frontAt / front * step : 0;
    out[o + 2] = 1 - Math.exp(-1.4 * back); out[o + 3] = back ? backAt / back * step : 0;
  }
  for (let i = 1; i < SAMPLES; i += 2) {
    const o = i * 4, a = o - 4, b = i + 1 < SAMPLES ? o + 4 : a;
    for (const face of [0, 2]) {
      const weight = out[a + face] + out[b + face];
      out[o + face] = weight / 2;
      out[o + face + 1] = weight ? (out[a + face] * out[a + face + 1] + out[b + face] * out[b + face + 1]) / weight : 0;
    }
  }
  return out;
}
