// The strip as it goes round the planet. It is the same strip, bent evenly all along, and it
// comes down in India: `DOWN` is the place on it that touches the ground there, where the
// story's payment has come to rest. The planet is worked out from the strip, so the two never
// part, and the camera can pull back from one coin on one shelf to the whole Earth.
import { LENGTH, SAMPLES, blend, clamp, emptyFold } from './fold.js';
import { axes, column, cross, dot, less, sum, unit } from './camera.js';
import { ABROAD, INDIA } from './earth.js';

// `WRAP` is how far round the planet the strip reaches, in radians, `WIDER` how much wider its
// circle is than the planet, and `OVER` how far it stands off the ground in India.
export const DOWN = 12.22, WRAP = 3.5, WIDER = 1.24, OVER = .012;
const ROUND = LENGTH / WRAP, RAD = Math.PI / 180;
export const RING = { bend: new Float32Array(SAMPLES).fill(WRAP / LENGTH), roll: new Float32Array(SAMPLES) };
// The place on the strip that stands over a point of the road, an angle away from India, and back.
export const over = angle => DOWN - angle * ROUND;
export const angleOf = s => (DOWN - s) / ROUND;

// The map's own axes: east of the meridian, north, and out through the meridian at the equator.
export const place = ([lon, lat]) => [Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD), Math.cos(lat * RAD) * Math.cos(lon * RAD)];
const HERE = place(INDIA.at), NORTH = unit(sum([0, 1, 0], 1, HERE, -HERE[1])), EAST = cross(NORTH, HERE);
const bearing = angle => sum(NORTH, Math.cos(angle), EAST, Math.sin(angle));
// The place that lies an angle away from India on that bearing, and the place of the strip over
// it, both from the middle of a planet of radius one.
export const along = (way, angle) => sum(HERE, Math.cos(angle), bearing(way), Math.sin(angle));
export const above = (way, angle) => sum(HERE, WIDER * (Math.cos(angle) - 1) + 1 + OVER, bearing(way), WIDER * Math.sin(angle));
// The window's axes on the map of a planet that shows `lon`, `lat` in its middle, north up but
// for `lean`: to the right, up, and towards the viewer.
export function facing(lon, lat, lean = 0) {
  const out = place([lon, lat]), east = [Math.cos(lon * RAD), 0, -Math.sin(lon * RAD)], north = cross(out, east), c = Math.cos(lean), s = Math.sin(lean);
  return [sum(east, c, north, -s), sum(east, s, north, c), out];
}
// The same for a camera that stands to the south of a road, by the angle `tilt`, over the place on
// it that lies `at` away from India. The road crosses the window level there, but for `lean`.
export function beside(way, at, tilt, lean = 0) {
  const middle = along(way, at), flank = cross(HERE, bearing(way)), south = flank[1] > 0 ? less(flank) : flank, c = Math.cos(lean), s = Math.sin(lean);
  const out = unit(sum(middle, Math.cos(tilt), south, Math.sin(tilt))), up = unit(sum(middle, Math.sin(tilt), south, -Math.cos(tilt))), right = cross(up, out);
  return [sum(right, c, up, s), sum(right, -s, up, c), out];
}
// Which way one sets out from India to reach a place by the shortest road, clockwise from north
// in radians, and how far round the planet it is.
export function road(to) {
  const there = place(to), out = unit(sum(there, 1, HERE, -dot(there, HERE)));
  return { way: Math.atan2(dot(out, EAST), dot(out, NORTH)), far: Math.acos(clamp(dot(there, HERE), -1, 1)) };
}
// Where a payment for India comes from in each currency. A digital dollar is held in no city:
// its strip comes round the far side of the planet.
export const ROADS = Object.fromEntries(Object.entries(ABROAD).map(([code, { at }]) => [code, at ? road(at) : { way: 1.75, far: 3.4 }]));

// The strip on a planet that stands at x, y, z with radius r and shows `lon`, `lat` in its
// middle, north up but for `lean`, or is turned as `turn` says. The strip comes to India from the
// bearing `way`.
export function posed({ x, y, z, r, lon, lat, lean = 0, turn = facing(lon, lat, lean), way }) {
  const shown = v => turn.map(row => dot(row, v));
  const down = shown(HERE), back = shown(bearing(way)), foot = r * (1 + OVER), along = less(back), inward = less(down);
  return { anchor: DOWN / LENGTH, axes: axes(along, inward, cross(along, inward)), x: x + down[0] * foot, y: y + down[1] * foot, z: z + down[2] * foot, scale: r * WIDER / ROUND };
}
// The planet that lies under a strip held at DOWN, whatever its fold. `border` is how far from
// India the evening is, and `sun` where the sun stands on the strip's own circle: a quarter
// turn beyond the evening, so that India has night and the other side day.
export function ground(pose, { way, far, border, sun = border + Math.PI / 2, show = 1, pitch }) {
  const back = less(column(pose.axes, 0)), down = less(column(pose.axes, 1)), side = cross(down, back), r = pose.scale * ROUND / WIDER, foot = r * (1 + OVER);
  const mapped = bearing(way), flank = cross(HERE, mapped);
  // Takes a direction on the map to one in the window, written column by column.
  const turn = [0, 1, 2].flatMap(j => [0, 1, 2].map(i => down[i] * HERE[j] + back[i] * mapped[j] + side[i] * flank[j]));
  return { x: pose.x - down[0] * foot, y: pose.y - down[1] * foot, z: pose.z - down[2] * foot, r, turn, down, back, across: side, sun: sum(down, Math.cos(sun), back, Math.sin(sun)), legs: [border, Math.min(far, 2.6)], show, pitch };
}
const opened = emptyFold();
export const unfold = (fold, share) => share >= 1 ? RING : blend(fold, RING, share, opened);
