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
  const { anchor = .5, x = 0, y = 0, z = 0, yaw = 0, pitch = 0, tilt = 0, spin = level(yaw, pitch) + tilt, bank = 0, scale = 1 } = pose;
  const step = LENGTH / (SAMPLES - 1), row = SAMPLES * 4, m = rotation(yaw, pitch, spin);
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
