// The end of the page: night over India, seen from low above it. The strip comes over the
// horizon, out of the evening on the far side, and brings its payment down in rupees. It is the
// planet of the corridors again, much nearer. Pure arithmetic, no browser needed.
import { EYE, LENGTH, clamp } from './fold.js';
import { axes, cross, dot, less, sum, unit } from './camera.js';
import { DOWN, OVER, RING, WIDER, WRAP, ground, over } from './orbit.js';
import { BEAT, payments } from './world.js';
export { BEAT };

const ROUND = LENGTH / WRAP;
// The place on the planet that is seen at x, y on the screen, or the one on its edge nearest to
// it, as a direction from the planet's middle.
function under([x, y], { x: px, y: py, z: pz, r }) {
  const way = unit([x, y, -EYE]), from = [-px, -py, EYE - pz], b = dot(from, way), c = dot(from, from) - r * r, inside = b * b - c;
  return unit(sum(from, 1, way, -b - Math.sqrt(Math.max(0, inside))));
}
// `land` is where India is seen and `from` where the strip comes over the horizon, both on the
// screen; `way` is the bearing it comes from on the map, and `border` how far from India the
// evening stands, in radians.
export function approach({ land, from, ...planet }) {
  const { x, y, z, r } = planet, down = under(land, planet), there = under(from, planet), back = unit(sum(there, 1, down, -dot(there, down)));
  const along = less(back), inward = less(down), foot = r * (1 + OVER);
  return { anchor: DOWN / LENGTH, axes: axes(along, inward, cross(along, inward)), x: x + down[0] * foot, y: y + down[1] * foot, z: z + down[2] * foot, scale: r * WIDER / ROUND };
}
export function landing({ way, far, border, ...view }, beat = 2, share = 1) {
  const pose = approach(view), line = over(border), globe = ground(pose, { way, far, border, show: 1, pitch: view.pitch });
  return {
    fold: RING, pose, globe, heat: [-.7, 0], warm: [line, .14, 1], cool: [line, LENGTH + 1, .97, 1], border: [line, 1, 1], split: line,
    start: over(far) - .02, lead: [over(far) - .3, 1.1], dim: [DOWN + (view.past ?? .62), .5, 1],
    side: -1, turned: 0, flow: 0, quiet: 0, night: 0, eve: 1, sky: { y: 2.4, bend: 6, soft: .42, sun: 0 }, stars: 1,
    coin: payments(beat, { far, border }, false, share).map(coin => ({ ...coin, side: -1, upright: 1 })),
  };
}

// Where the planet stands on a wide screen and on a tall one, which sees it nearer the wider it
// is. The text has the upper left; the strip crosses the horizon near the right edge, so that its
// far side leaves the screen there, and comes to India below. `down` is how far the camera has
// sunk to it, and `foot` where the text ends, which on a tall screen stands over it.
const WAY = { way: -1.2, far: 2.2 };
const WIDE = { ...WAY, x: .8, y: -4.3, z: -2, r: 4.3, land: [.52, -.5], from: [1.18, 0], border: .27, past: 1.7 };
function tall(aspect) {
  const k = clamp((aspect - .462) / .233), broad = clamp((aspect - .462) / .47);
  return { ...WAY, x: .02 + .08 * k, y: -2.55 - .75 * k, z: -1.2, r: 2.3 + .75 * k, land: [-.04 + .09 * broad, -.56], from: [aspect * .84, -.17 + .05 * broad], border: .3, past: 1.1 };
}
export function viewOver(aspect, down = 1, foot = 1) {
  const upright = aspect < 1.02, view = upright ? tall(aspect) : WIDE, side = upright ? 0 : (aspect - 1.6) * .42, low = (1 - down) * -.62 - (upright ? Math.max(0, -.07 - foot) : 0);
  const shift = ([x, y]) => [x + side, y + low];
  return { ...view, x: view.x + side, y: view.y + low, land: shift(view.land), from: shift(view.from) };
}
