import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { ELSEWHERE, PLACES } from '../public/phrase-model.js';
import { between, heldAt, seenAt } from '../public/ribbon/camera.js';
import { CITIES } from '../public/ribbon/cities.js';
import { ABROAD, INDIA } from '../public/ribbon/earth.js';
import { EYE, LENGTH, SAMPLES, clamp, ease, trace } from '../public/ribbon/fold.js';
import { CROSSING } from '../public/ribbon/folds.js';
import { landing, viewOver } from '../public/ribbon/landing.js';
import { nail } from '../public/ribbon/nail.js';
import { DOWN, OVER, RING, ROADS, WIDER, WRAP, above, along, angleOf, facing, ground, over, place, posed, road, unfold } from '../public/ribbon/orbit.js';
import { createRoads } from '../public/ribbon/roads.js';
import { AWAY, SCREENS, pose } from '../public/ribbon/script.js';
import { BEAT, HOME, noon, payments, viewOf, viewTo, world } from '../public/ribbon/world.js';
import { currencies } from '../public/settlement-planner.js';

const site = new URL('../public/', import.meta.url);
const dot = (a, b) => a.reduce((sum, value, i) => sum + value * b[i], 0);
const far = (a, b) => Math.hypot(...a.map((value, i) => value - b[i]));
// Where the strip is above an angle from India, in the picture.
const seen = (state, angle, across = 0) => seenAt(trace(state.fold, state.pose), over(angle), across, state.pose.scale);
// Whether the planet hides the strip there from the camera.
function hidden({ fold, pose, globe }, angle) {
  const frames = trace(fold, pose), i = Math.round(clamp(over(angle) / LENGTH) * (SAMPLES - 1)) * 4, point = [frames[i], frames[i + 1], frames[i + 2]];
  const way = [point[0], point[1], point[2] - EYE], long = Math.hypot(...way), dir = way.map(value => value / long), to = [globe.x, globe.y, globe.z - EYE], near = dot(to, dir);
  return near > 0 && near < long && Math.sqrt(Math.max(0, dot(to, to) - near * near)) < globe.r * .995;
}
// The planet's edge as the camera sees it: its middle and its radius in the picture.
const disc = ({ x, y, z, r }) => { const d = EYE - z; return { x: x * EYE / d, y: y * EYE / d, r: EYE * r / Math.sqrt(d * d - r * r) }; };

// The room the pages leave the planet on real screens, as they measure it, in view units.
const HOMES = {
  '1440 × 900': { aspect: 1.6, left: -.36, roof: .738 }, '2560 × 1080': { aspect: 2.37, left: -.5, roof: .781 }, '1024 × 768': { aspect: 1.333, left: -.28, roof: .693 }, '1280 × 640': { aspect: 2, left: -.42, roof: .631 },
  '768 × 1024': { aspect: .75, top: .62, bottom: -.42 }, '820 × 1180': { aspect: .695, top: .64, bottom: -.49 }, '390 × 844': { aspect: .462, top: .64, bottom: -.33 }, '390 × 664': { aspect: .587, top: .59, bottom: -.15 },
  '375 × 553': { aspect: .678, top: .51, bottom: .02 }, '320 × 568': { aspect: .563, top: .54, bottom: -.01 }, '360 × 560': { aspect: .643, top: .53, bottom: .01 },
};
const ROOMS = {
  'the company at 1440 × 900': { left: -.05, right: 1.6, top: .84, bottom: -1 }, 'the company at 2560 × 1080': { left: -.32, right: 2.45, top: .86, bottom: -1 }, 'the company at 1024 × 768': { left: -.03, right: 1.33, top: .81, bottom: -1 },
  'the company at 820 × 1180': { left: -.69, right: .69, top: .34, bottom: -1 }, 'the company at 390 × 844': { left: -.46, right: .46, top: -.12, bottom: -1 }, 'the company at 390 × 664': { left: -.56, right: .56, top: -.28, bottom: -.9 },
  'the company at 375 × 553': { left: -.54, right: .54, top: -.26, bottom: -.6 }, 'the planner at 1440 × 900': { left: .17, right: 1.6, top: .84, bottom: -1 }, 'the planner on a phone': { left: -1.34, right: 1.34, top: .94, bottom: -.94 },
  'the planner beside a brief at 1440 × 900': { left: -1.6, right: .38, top: -.42, bottom: -1, over: .15 }, 'the planner beside a brief at 2560 × 1080': { left: -2.37, right: .35, top: -.29, bottom: -1, over: .19 },
};
const codes = Object.keys(currencies).filter(code => code !== 'INR');

test('the planet has the places the site speaks of, where they are', () => {
  // Mumbai and the four cities a corridor starts from, against the distances an atlas gives.
  const km = (a, b) => Math.acos(clamp(dot(place(a), place(b)), -1, 1)) * 6371;
  for (const [code, name, distance] of [['USD', 'New York', 12540], ['EUR', 'Frankfurt', 6560], ['AED', 'Dubai', 1930], ['SGD', 'Singapore', 3910]]) {
    assert.equal(ABROAD[code].name, name);
    assert.deepEqual(ABROAD[code].at, CITIES[name], `${name} is in two places`);
    const long = km(ABROAD[code].at, INDIA.at);
    assert.ok(Math.abs(long - distance) < distance * .02, `${name} is ${Math.round(long)} km from India`);
    assert.ok(Math.abs(ROADS[code].far * 6371 - long) < 1, code);
  }
  // Each place the planner knows by name has the city whose hour it tells on the map.
  for (const [country, [first, city]] of [...Object.entries(PLACES), ...Object.entries(ELSEWHERE).map(([country, [city]]) => [country, ['', city]])]) if (country !== 'India') assert.ok(CITIES[city], `${country}: ${city} ${first}`);
  // A digital dollar is held in no city, and its road comes round the far side.
  for (const code of ['USDT', 'USDC']) { assert.equal(ABROAD[code].at, null); assert.ok(ROADS[code].far > Math.PI); }
  // The road is the shortest one: it leaves India on its bearing and ends in the city.
  for (const at of Object.values(CITIES)) { const { way, far: long } = road(at); assert.ok(far(along(way, long), place(at)) < 1e-9); }
});

test('the strip is the same strip, bent round the planet, and it comes down in India', () => {
  assert.ok(Math.abs(RING.bend[0] * LENGTH - WRAP) < 1e-6 && RING.roll.every(value => !value));
  for (const angle of [-.4, 0, .3, 1.2, 2.9]) assert.ok(Math.abs(angleOf(over(angle)) - angle) < 1e-12);
  for (const code of codes) for (const [name, { aspect, ...room }] of Object.entries(HOMES)) {
    const view = viewOf(code, aspect, aspect < 1.02, room), state = world({ view }), frames = trace(state.fold, state.pose), { globe } = state;
    const at = s => { const i = Math.round(s / LENGTH * (SAMPLES - 1)) * 4; return [frames[i] - globe.x, frames[i + 1] - globe.y, frames[i + 2] - globe.z]; };
    // Where it touches down it is over India, and further off it is over the road, higher and higher.
    const turn = facing(view.lon, view.lat, view.lean), shown = v => turn.map(line => dot(line, v) * view.r);
    for (const angle of [0, .2, .8, 1.4, 2.6]) if (over(angle) > 0) assert.ok(far(at(over(angle)), shown(above(view.way, angle))) < .02 * view.r, `${code}, ${name}: the strip leaves its road at ${angle}`);
    assert.ok(Math.abs(Math.hypot(...at(DOWN)) / view.r - 1 - OVER) < .01, `${code}, ${name}: it does not touch the ground`);
    assert.ok(Math.hypot(...at(over(1.7))) / view.r > 1.1 && Math.hypot(...at(over(1.7))) / view.r < 2 * WIDER - 1, `${code}, ${name}: it runs through the ground`);
  }
  // The map under the strip is the map in the window.
  const view = viewOf('EUR', 1.6, false), globe = ground(posed(view), view), turn = facing(view.lon, view.lat, view.lean);
  for (const v of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) assert.ok(far([0, 1, 2].map(i => globe.turn[i] * v[0] + globe.turn[i + 3] * v[1] + globe.turn[i + 6] * v[2]), turn.map(line => dot(line, v))) < 1e-6);
});

test('on every screen each corridor can be seen from end to end, clear of the page', () => {
  for (const [name, { aspect, ...room }] of Object.entries(HOMES)) for (const code of codes) {
    const tall = aspect < 1.02, view = viewOf(code, aspect, tall, room), state = world({ view, coins: payments(2, view, false) }), where = `${code}, ${name}`, city = Boolean(ABROAD[code].at);
    const ends = [0, view.border, ...(city ? [view.far] : [])];
    assert.ok(view.border > .1 && view.border < view.far * .7, `${where}: the evening is not between the two`);
    for (const angle of ends) {
      const [x, y] = seen(state, angle);
      assert.ok(!hidden(state, angle), `${where}: the planet hides the strip at ${angle}`);
      assert.ok(Math.abs(x) < aspect - .02 && Math.abs(y) < .94, `${where}: ${angle} is out of the window at ${x.toFixed(2)}, ${y.toFixed(2)}`);
      if (tall) assert.ok(y < room.top + .02 && y > room.bottom, `${where}: ${angle} is behind the page's text at ${y.toFixed(2)}`);
      else assert.ok(x > room.left + .02, `${where}: ${angle} is behind the page's text at ${x.toFixed(2)}`);
    }
    // The planet's edge, which glows by day, does not come up to the words beside it.
    if (!tall) { const { x, r } = disc(state.globe); assert.ok(x - r > room.left + .05, `${where}: the planet comes up to the text, to ${(x - r).toFixed(2)}`); }
    // The far city's name has room over the strip, under the header.
    if (!tall && city) { const high = Math.max(...[-1, 1].map(across => seen(state, view.far, across)[1])); assert.ok(high < room.roof + .015, `${where}: the city's name goes under the header, from ${high.toFixed(3)}`); }
    // The ends and the evening stand apart, so three payments do not lie on one another.
    for (let i = 1; i < ends.length; i++) assert.ok(far(seen(state, ends[i]), seen(state, ends[i - 1])) > (tall ? .045 : .14), `${where}: the road is too short to read`);
    if (tall) {
      // India's name has room under it, above the controls, and the planet does not come up behind the heading.
      assert.ok(Math.min(...[-1, 1].map(across => seen(state, 0, across)[1])) - .09 > room.bottom, `${where}: India's name lies on the controls`);
      const { y, r } = disc(state.globe);
      assert.ok(y + r < room.top + .06, `${where}: the planet comes up behind the heading, to ${(y + r).toFixed(2)}`);
    }
  }
});

test('whatever place a person names, its road to India fits the room there is', () => {
  for (const [name, room] of Object.entries(ROOMS)) for (const [city, at] of [...Object.entries(CITIES), ['', null]]) {
    const view = viewTo(at, room), state = world({ view, coins: payments(2, view, false) }), where = `${city || 'no city'}, ${name}`;
    assert.ok(Object.values(view).every(Number.isFinite), where);
    for (const angle of [0, view.border, ...(city ? [Math.min(view.far, 2.1)] : [])]) {
      const [x, y] = seen(state, angle);
      assert.ok(!hidden(state, angle), `${where}: the planet hides the strip at ${angle.toFixed(2)}`);
      assert.ok(x > room.left - .03 && x < room.right + .02 && y < room.top + .05 && y > room.bottom - .02, `${where}: ${angle.toFixed(2)} is at ${x.toFixed(2)}, ${y.toFixed(2)}`);
    }
    const { y, r } = disc(state.globe);
    assert.ok(y + r < (room.over ?? room.top) + .08, `${where}: the planet comes up behind the text, to ${(y + r).toFixed(2)}`);
  }
});

test('the camera draws back from one payment to the whole planet without a jump, and the strip keeps its length', () => {
  for (const { aspect, ...room } of [HOMES['1440 × 900'], HOMES['390 × 844'], HOMES['390 × 664']]) {
    const tall = aspect < 1.02, view = viewOf('USDT', aspect, tall, room);
    const story = share => { const state = pose((AWAY[0] + (AWAY[1] - AWAY[0]) * share) / SCREENS, aspect); return { pose: heldAt(trace(state.fold, state.pose), state.pose.scale, DOWN), fold: state.fold, border: CROSSING, size: 1 }; };
    // It is the same picture told from the place on the strip that comes down in India.
    const last = pose(AWAY[0] / SCREENS, aspect), told = story(0), a = trace(last.fold, last.pose).slice(0, SAMPLES * 4), b = trace(told.fold, told.pose);
    for (let i = 0; i < a.length; i += 4) assert.ok(far([a[i], a[i + 1], a[i + 2]], [b[i], b[i + 1], b[i + 2]]) < .02, `the picture changes as it is taken over, aspect ${aspect}`);
    let before = null;
    for (let i = 0; i <= 200; i++) {
      const share = i / 200, state = share < 1 ? world({ view, from: story(share), share }) : world({ view }), points = trace(state.fold, state.pose), step = LENGTH / (SAMPLES - 1) * state.pose.scale;
      for (let k = 1; k < SAMPLES; k += 7) assert.ok(Math.abs(Math.hypot(...[0, 1, 2].map(axis => points[k * 4 + axis] - points[k * 4 - 4 + axis])) / step - 1) < .002, 'the strip is stretched');
      const now = Array.from({ length: SAMPLES }, (_, k) => { const near = EYE / (EYE - points[k * 4 + 2]); return [points[k * 4] * near, points[k * 4 + 1] * near, near]; });
      if (before) for (let k = 0; k < SAMPLES; k += 5) {
        const [x, y, near] = now[k];
        if (near > 0 && Math.abs(x) < aspect && Math.abs(y) < 1) assert.ok(far([x, y], before[k].slice(0, 2)) < .13, `the strip jumps at ${share}, aspect ${aspect}`);
      }
      before = now;
      // The payment that came home is on the ground in India all the way.
      if (share < 1) assert.deepEqual([state.coin[0].at, state.coin[0].whole], [DOWN, true]);
    }
  }
  const from = unfold(pose(1, 1.6).fold, 0), to = unfold(pose(1, 1.6).fold, 1);
  assert.deepEqual([...from.bend.slice(0, 5)], [...pose(1, 1.6).fold.bend.slice(0, 5)]); assert.equal(to, RING);
  const one = posed(viewOf('EUR', 1.6, false)), two = posed(viewOf('SGD', 1.6, false));
  for (const [t, end] of [[0, one], [1, two]]) { const between_ = between(one, two, t); for (const key of ['x', 'y', 'z', 'scale']) assert.ok(Math.abs(between_[key] - end[key]) < 1e-9, key); assert.ok(far(between_.axes, end.axes) < 1e-6); }
});

test('payments on the planet keep to three stops and never jump, whichever way they run', () => {
  for (const code of codes) for (const outward of [false, true]) {
    const view = viewOf(code, 1.6, false), end = Math.min(view.far, 2.4), stops = [0, view.border, end];
    let last = null;
    for (let beat = 2; beat < 6; beat += .01) {
      const coins = payments(beat, view, outward);
      for (const { at, size } of coins) { assert.ok(size > 0 && size <= HOME + 1e-9); assert.ok(at <= DOWN + 1e-9 && at >= over(end) - 1e-9); }
      if (last) for (const coin of coins) assert.ok(coin.size < .1 || last.some(old => Math.abs(old.at - coin.at) < .35), `${code}: a payment jumps to ${coin.at}`);
      last = coins;
    }
    // At rest there is one in India, one on the evening and one abroad.
    assert.deepEqual(payments(3, view, outward).map(({ at }) => +angleOf(at).toFixed(6)).sort((a, b) => a - b), stops.map(angle => +angle.toFixed(6)), code);
  }
  // One that INRSettle does not accept stops on the border, and nothing is delivered.
  const held = createRoads({ plan: { key: 'x', out: false, held: true }, view: () => viewOf('EUR', 1.6, false) });
  let state = null; for (let i = 0; i < 600; i++) state = held.next(1 / 60);
  const border = over(viewOf('EUR', 1.6, false).border);
  assert.ok(state.coin.filter(coin => coin.size > .02).every(coin => coin.at <= border + 1e-6), 'a payment that is held goes on to India');
  assert.equal(state.cool[3], 0, 'and nothing is settled');
  assert.equal(state.busy, false, 'and the planet rests');
});

test('the colours are those of the strip: paid in by day, settled at night, and turned round for a payment out of India', () => {
  const view = viewOf('EUR', 1.6, false), roads = createRoads({ plan: { key: 'EUR', out: false }, view: () => view });
  const settle = () => { let state; for (let i = 0; i < 400; i++) state = roads.next(1 / 60); return state; };
  const into = settle();
  assert.deepEqual([into.warm[0], into.cool[0], into.border[0], into.split].map(at => at === over(view.border)), [true, true, true, true]);
  // The sun stands on the side the payment comes from.
  const light = (state, angle) => dot(state.globe.sun, [0, 1, 2].map(i => { const v = along(view.way, angle); return state.globe.turn[i] * v[0] + state.globe.turn[i + 3] * v[1] + state.globe.turn[i + 6] * v[2]; }));
  assert.ok(light(into, 0) < 0 && light(into, view.far) > 0 && Math.abs(light(into, view.border)) < .02, 'night in India, day abroad and the evening on the border');
  roads.choose({ key: 'EUR', out: true });
  const out = settle();
  assert.ok(light(out, 0) > 0 && light(out, view.far) < 0, 'a payment out of India sets out by day');
  assert.ok(out.swap < 0 && into.swap > LENGTH, 'and the colours have changed places');
});

test('the planner’s planet is lit as the real one is', () => {
  // Noon over the Greenwich meridian, on the equator in March and on the tropics at the solstices.
  for (const [moment, lon, lat] of [['2026-03-20T12:00:00Z', 2, 0], ['2026-06-21T12:00:00Z', .5, 23.4], ['2026-12-21T12:00:00Z', -.5, -23.4], ['2026-12-21T06:30:00Z', 82, -23.4], ['2026-09-23T00:00:00Z', 178, 0]]) {
    const [at, north] = noon(new Date(moment));
    assert.ok(Math.abs(((at - lon) % 360 + 540) % 360 - 180) < 3 && Math.abs(north - lat) < 1.2, `${moment}: the sun is over ${at.toFixed(1)}, ${north.toFixed(1)}`);
  }
});

// The texts of the closing scene on real screens, in the units of its own picture: the heading,
// the line under it and the button, as left, right, top and bottom.
const closings = {
  '1440 × 900': { aspect: 1.429, text: [[-1.31, .17, .58, -.08], [-1.3, -.64, -.09, -.19], [-1.3, -.86, -.26, -.38]] }, '1366 × 768': { aspect: 1.588, text: [[-1.46, .13, .56, -.15], [-1.45, -.71, -.16, -.28], [-1.45, -.93, -.36, -.49]] },
  '1024 × 768': { aspect: 1.19, text: [[-1.09, .14, .55, 0], [-1.08, -.4, -.02, -.13], [-1.08, -.56, -.21, -.34]] }, '2560 × 1080': { aspect: 2.116, text: [[-1.28, .29, .61, -.09], [-1.27, -.65, -.09, -.19], [-1.27, -.9, -.25, -.34]] },
  '820 × 1180': { aspect: .62, text: [[-.57, .07, .62, .33], [-.57, -.12, .31, .24], [-.57, -.23, .18, .1]] }, '390 × 844': { aspect: .413, text: [[-.37, .32, .58, .27], [-.37, .25, .23, .13], [-.37, .1, .06, -.06]] },
  '390 × 664': { aspect: .498, text: [[-.45, .38, .57, .19], [-.45, .31, .15, .03], [-.45, .13, -.06, -.2]] }, '375 × 553': { aspect: .487, text: [[-.44, .41, .61, .23], [-.43, .33, .19, .06], [-.43, .15, -.03, -.17]] },
  '360 × 640': { aspect: .461, text: [[-.42, .19, .58, .09], [-.41, .34, .05, -.07], [-.41, .16, -.16, -.31]] }, '320 × 568': { aspect: .414, text: [[-.37, .24, .6, .11], [-.36, .31, .07, -.05], [-.36, .22, -.14, -.29]] },
};
test('the page ends where its payment lands: in India, at night, under the words', () => {
  for (const [name, { aspect, text }] of Object.entries(closings)) {
    const state = landing(viewOver(aspect, 1, Math.min(...text.map(([, , , bottom]) => bottom))), 3), { globe } = state, home = state.coin.reduce((near, coin) => coin.at > near.at ? coin : near);
    assert.equal(home.at, DOWN, `${name}: the last payment is not home`);
    const [x, y] = seen(state, 0);
    assert.ok(Math.abs(x) < aspect - .1 && y > -.86 && y < -.4, `${name}: it lands out of sight, at ${x.toFixed(2)}, ${y.toFixed(2)}`);
    // It is night there, and the strip comes out of the evening over the horizon.
    assert.ok(dot(globe.sun, globe.down) < -.2, `${name}: India is not in the night`);
    assert.ok(state.sky.y >= 2.4 && state.stars === 1 && globe.show === 1);
    // Neither the strip nor a payment lies under the words. On a desk they stand to the left of it.
    const frames = trace(state.fold, state.pose);
    for (let s = over(.8); s <= DOWN + 1; s += .1) for (const across of [-1, 0, 1]) {
      const [px, py] = seenAt(frames, s, across, state.pose.scale), under = text.find(([left, right, top, bottom]) => px > left && px < right && py > bottom && py < top);
      assert.ok(!under, `${name}: the strip lies under ${JSON.stringify(under)} at ${px.toFixed(2)}, ${py.toFixed(2)}`);
    }
  }
  // The camera sinks to it, and comes to rest where the scene stands still.
  assert.ok(viewOver(1.6, 0).y < viewOver(1.6, 1).y);
});

test('a box is laid on the strip by its four corners', () => {
  const corners = [[120, 40], [900, 90], [100, 260], [930, 330]], m = nail(800, 200, corners).match(/-?\d+\.\d+/g).map(Number);
  for (const [i, [x, y]] of [[0, 0], [800, 0], [0, 200], [800, 200]].entries()) {
    const w = m[3] * x + m[7] * y + m[15];
    assert.ok(far([(m[0] * x + m[4] * y + m[12]) / w, (m[1] * x + m[5] * y + m[13]) / w], corners[i]) < .01, `corner ${i}`);
  }
});

test('the map shows land and light, and draws no border between countries', async () => {
  const source = await readFile(new URL('ribbon/earth.js', site), 'utf8');
  assert.match(source, /red is land, green the light of its cities/);
  assert.doesNotMatch(source, /\b(?:Kashmir|Aksai|Crimea|Taiwan|line of control|frontier)\b/i);
  // The two ends are named in the page's own text, not in the picture.
  assert.doesNotMatch(source, /fillText/);
  const home = await readFile(new URL('index.html', site), 'utf8'), company = await readFile(new URL('company/index.html', site), 'utf8');
  for (const html of [home, company]) assert.match(html, /<p class="place" data-place="india"[^>]*><span>India<\/span><\/p>/);
  // The page says that the corridor is an illustration.
  assert.match(home, /Illustrative corridor\. Coverage and execution require separate confirmation\./);
});

test('no star shines through a text: the sky is told where the page is written on', async () => {
  const { written } = await import('../public/ribbon/stage.js');
  // Two texts and nothing above them: one box round both.
  const texts = [{ left: -1, right: -.4, top: .5, bottom: .3 }, { left: -.9, right: .1, top: .2, bottom: -.1 }];
  assert.deepEqual(written(texts).map(box => box.map(value => +value.toFixed(2))), [[-1.04, .14, -.14, .54]]);
  // At the top of a page the box is open upwards, and the header across the window is kept clear.
  const [box, header] = written(texts, 900);
  assert.equal(box[3], 2);
  assert.ok(header[0] < -4 && header[1] > 4 && Math.abs(header[2] - (1 - 144 / 900)) < 1e-9);
  assert.deepEqual(written([]), []);
});

test('it takes a few seconds for the payments to move on by one', () => assert.ok(BEAT > 3 && BEAT < 8 && ease(0) === 0));
