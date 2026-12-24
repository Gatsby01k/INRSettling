import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile, readdir } from 'node:fs/promises';
import { pages } from '../content/pages.mjs';
import { foldName, stills } from '../scripts/shell.mjs';
import { initialSettlements } from '../public/app/data.js';
import { engraving, ink } from '../public/ribbon/engrave.js';
import { seenAt } from '../public/ribbon/camera.js';
import { EYE, LENGTH, SAMPLES, blend, emptyFold, facing, trace } from '../public/ribbon/fold.js';
import { BEAT, BORDER, COOL, CROSSING, FOLDS, GAP, TURN, TURNED, WARM, detour, dip, outline, payments, place, refold, shotOf, spot, stand } from '../public/ribbon/folds.js';
import { REST, createRun } from '../public/ribbon/run.js';
import { nameSides, pack, through, unpack } from '../public/ribbon/stage.js';
import { ROOM, SOFT, bake, mapped, studio } from '../public/ribbon/studio.js';
import { corridor, frameBorder, frameStrip, standing } from '../public/ribbon/turn.js';
import { ALL, AWAY, BORDER as STORY_BORDER, SCREENS, STEPS, fitHero, isTall, pose, regions, restAt, showing, stepAt } from '../public/ribbon/script.js';
import { COINS, MARKS } from '../public/marks.js';

const site = new URL('../public/', import.meta.url);
const inner = pages.map(page => foldName(page.path));
// The pages that have a word of their own on the strip; a directory shows the whole crossing.
const places = inner.filter(name => FOLDS[name]?.word);
const row = SAMPLES * 4;
// A point of the strip as the screen shows it: at place `at` along it, `across` of the way from
// its middle to an edge.
const onStrip = (state, at, across) => seenAt(trace(state.fold, state.pose), at, across, state.pose.scale);
const covered = (points, boxes, gap = 0) => boxes.find(box => points.some(([x, y]) => x > box.left - gap && x < box.right + gap && y > box.bottom - gap && y < box.top + gap));
const FULL = [-1, -.5, 0, .5, 1];

function segments(points) {
  return Array.from({ length: SAMPLES - 1 }, (_, i) => Math.hypot(...[0, 1, 2].map(axis => points[(i + 1) * 4 + axis] - points[i * 4 + axis])));
}
const constant = (points, scale, message) => {
  const step = LENGTH / (SAMPLES - 1) * scale;
  assert.ok(segments(points).every(length => Math.abs(length / step - 1) < .001), message);
};

test('the strip keeps its length in every fold, between folds and through the whole opening', () => {
  for (const [name, fold] of Object.entries(FOLDS)) constant(trace(fold.profile), 1, name);
  for (const t of [.2, .5, .8]) {
    constant(trace(blend(FOLDS.opening.profile, FOLDS.access.profile, t)), 1, `between folds at ${t}`);
    const state = refold({ fold: FOLDS.access.profile, pose: place(FOLDS.access, .5), heat: FOLDS.access.heat }, { fold: FOLDS.corridor.profile, pose: place(FOLDS.corridor, .5), heat: FOLDS.corridor.heat }, t);
    constant(trace(state.fold, state.pose), state.pose.scale, `unrolling into the workspace at ${t}`);
  }
  for (const aspect of [.46, 1.6]) for (let progress = 0; progress <= 1; progress += .02) {
    const state = pose(progress, aspect);
    constant(trace(state.fold, state.pose), state.pose.scale, `opening at ${progress}, aspect ${aspect}`);
  }
});

test('every page stands at its own place on the one strip, drawn live and kept as a still', async () => {
  for (const name of inner) {
    const { side, word, mark, profile } = FOLDS[name] ?? assert.fail(`${name} has no place on the strip`);
    // A place is one side of the border or the border itself, and the strip is the S there as
    // it is everywhere.
    assert.ok(['before', 'on', 'after'].includes(side), name);
    assert.deepEqual([...profile.bend], [...FOLDS.opening.profile.bend], `${name} has a shape of its own`);
    const directory = pages.some(page => page.parent && foldName(page.parent) === name && page.parent !== '/docs');
    if (directory) { assert.equal(side, 'on', `${name} shows the whole crossing`); assert.equal(word, undefined, name); continue; }
    assert.match(word, /^[A-Z][A-Z0-9/ ]{3,19}$/, `${name}: ${word}`);
    assert.ok(MARKS[mark], `${name}: there is no mark called ${mark}`);
  }
  assert.equal(new Set(places.map(name => FOLDS[name].word)).size, places.length, 'two pages share a word');
  for (const side of ['before', 'on', 'after']) assert.ok(places.filter(name => FOLDS[name].side === side).length > 4, `hardly a page stands ${side} the border`);
  const folder = await readdir(new URL('.' + stills, site));
  for (const page of pages) {
    const html = await readFile(new URL(`.${page.path}/index.html`, site), 'utf8'), name = foldName(page.path);
    // The planner's strip lies on the planet along the road its words describe, and the
    // company's along the roads there are.
    if (page.phrase || page.planet) {
      assert.match(html, new RegExp(`<canvas data-planet="${page.phrase ? 'planner' : 'tour'}" data-first`), page.path);
      assert.doesNotMatch(html, /data-fold=/, page.path);
    } else assert.match(html, new RegExp(`<canvas[^>]*data-fold="${name}"`), page.path);
    for (const size of ['', '-tall']) assert.ok(folder.includes(`${name}${size}.webp`), `${name}${size} has no still`);
    assert.ok(html.includes(`${stills}/${name}.webp`) && html.includes(`${stills}/${name}-tall.webp`), `${page.path} does not show its still`);
  }
  const files = (await readdir(site, { recursive: true })).filter(name => name.endsWith('.html'));
  // Artwork is cached for a year, so every still is named in the one folder that holds this drawing of them.
  const entry = await readFile(new URL('../lib/access-page.mjs', import.meta.url), 'utf8'), named = new Set();
  for (const [file, html] of [['the workspace entry', entry], ...await Promise.all(files.map(async file => [file, await readFile(new URL(file, site), 'utf8')]))]) {
    for (const [, still] of html.matchAll(/["' ,](\/assets\/folds[^"' ,]+)/g)) {
      assert.ok(still.startsWith(stills + '/'), `${file} shows ${still}`);
      await assert.doesNotReject(access(new URL('.' + still, site)), `${file} shows ${still}`);
      named.add(still.slice(stills.length + 1));
    }
  }
  assert.match(entry, /\/assets\/folds/);
  assert.deepEqual(folder.filter(name => name.endsWith('.webp') && !named.has(name)), [], 'a still that no page shows is sent to nobody');
});

// The text of an inner page as it stands beside the strip on wide screens and above it on
// upright ones, in view units: a heading, the lines under it and the buttons.
const written = aspect => isTall(aspect)
  ? [[-.93, .8, .56, .2], [-.93, .86, .14, -.14], [-.93, .4, -.2, -.24]].map(([left, right, top, bottom]) => ({ left: left * aspect, right: right * aspect, top, bottom }))
  : [[-1.46, -.2, .6, .2], [-1.46, -.42, .16, -.04], [-1.46, -.36, -.1, -.24]].map(([left, right, top, bottom]) => ({ left: left + 1.6 - aspect, right: right + 1.6 - aspect, top, bottom }));

test('a page is one view of the S, with its word whole and its payment in sight, clear of the text', () => {
  for (const aspect of [.462, .56, .695, 1.2, 1.333, 1.6, 1.778, 2.37]) {
    const text = written(aspect), views = new Map();
    for (const name of places) {
      const fold = FOLDS[name], state = stand(fold, aspect, text), where = `${name}, aspect ${aspect}`, { word: [at, length], coin } = shotOf(fold, aspect);
      // Pages that share a shot are seen from the same place.
      if (views.has(fold.shot)) assert.deepEqual(state.pose, views.get(fold.shot), `${where} is seen from elsewhere`);
      views.set(fold.shot, state.pose);
      assert.deepEqual([state.record.word, state.record.mark, state.record.at, state.record.length, state.record.mix], [fold.word, fold.mark, at, length, 1]);
      const under = covered(outline(state.fold, state.pose, FULL, 2), text);
      assert.ok(!under, `${where}: the strip lies under ${JSON.stringify(under)}`);
      const inside = ([x, y]) => Math.abs(x) < aspect + .02 && Math.abs(y) < 1.02;
      for (const s of [at + .06 * length, at + .94 * length]) for (const across of [-.35, .35]) assert.ok(inside(onStrip(state, s, across)), `${where}: the word is cut off at ${s}`);
      assert.ok(inside(spot(state.fold, state.pose, coin)), `${where}: the payment is out of sight`);
      // The word is on its own side of the border, and the payment rests beside it or on the edge.
      assert.ok(fold.side === 'before' ? at + length < CROSSING : at > CROSSING, `${where}: the word lies across the border`);
      assert.ok(fold.side === 'on' ? coin === CROSSING : coin > at + length, `${where}: the payment lies on the word`);
    }
  }
});

test('a place shows what a payment has done by then, and the hour it is there', () => {
  const at = side => stand(FOLDS[places.find(name => FOLDS[name].side === side)], 1.6);
  const [before, on, after] = ['before', 'on', 'after'].map(at);
  for (const { heat, border, split, side } of [before, on, after]) {
    assert.ok(heat[0] < 0 && heat[1] === 0, 'the steel under the colour is bare and even');
    assert.deepEqual([border, split, side], [[CROSSING, 1, 1], CROSSING, -1], 'the border is the middle of the S, and its upper shelf is read from above');
  }
  // Before the border it is checked as far as the payment has come, and nothing is settled yet.
  assert.ok(before.warm[0] > before.stop && before.warm[0] < CROSSING - 1.5 && before.warm[1] === WARM && before.warm[2] === 1);
  assert.equal(before.cool[0], before.cool[1], 'nothing is settled before a payment crosses');
  // On the border and past it all of the way there is checked, and all of the far side settled.
  for (const { warm, cool } of [on, after]) assert.deepEqual([warm, cool], [[CROSSING, WARM, 1], [CROSSING, LENGTH, COOL, 1]]);
  // Day before the border, evening on it and night past it.
  assert.ok(before.sky.y < -1.2 && before.stars === 0, 'by day the horizon is below the picture');
  assert.ok(on.sky.y > -.9 && on.sky.y < .1 && on.stars === 0, 'in the evening it is in the picture');
  assert.ok(after.sky.y > 1.5 && after.stars > 0, 'at night it is above the picture, and there are stars');
  // The evening's text is dark, so the dark part of the sky begins under it.
  for (const low of [-.1, -.4, -.7]) assert.ok(stand(FOLDS['products-settlement'], 1.6, [{ left: -1.4, right: -.6, top: .5, bottom: low }]).sky.y < low, `the evening comes up behind text that ends at ${low}`);
});

test('payments keep their distance, stop beside the word and never jump', () => {
  for (const stop of [3.3, CROSSING, 12.26]) {
    let last = null;
    for (let clock = 0; clock < BEAT * 6; clock += .05) {
      const coins = payments(clock, { stop });
      for (const { at, size, side } of coins) assert.ok(at > 0 && at < LENGTH && size === 1 && side === -1);
      for (let i = 1; i < coins.length; i++) assert.ok(Math.abs(Math.abs(coins[i].at - coins[i - 1].at) - GAP) < 1e-9, 'they are a gap apart');
      if (last) for (const { at } of coins) assert.ok(at < .7 || at > LENGTH - .7 || last.some(coin => Math.abs(coin.at - at) < .5), `a payment jumps to ${at}`);
      last = coins;
    }
    // At the start of every move one of them rests in its place.
    for (let n = 2; n < 6; n++) assert.ok(payments(n * BEAT, { stop }).some(({ at }) => Math.abs(at - stop) < 1e-9), `no payment rests at ${stop}`);
  }
  // One stands upright where it goes over the edge, and lies the way its shelf is read elsewhere.
  const turn = at => payments(0, { stop: at }).find(coin => coin.at === at).turn;
  assert.ok(Math.abs(turn(CROSSING) + Math.PI / 2) < 1e-9 && Math.abs(turn(3.3)) < 1e-9 && Math.abs(turn(12.26)) < 1e-9);
});

test('from page to page the strip is never left pale, and its payment rides along', () => {
  const text = written(1.6), shown = (from, to, t) => { const { warm, cool } = refold(from, to, t, emptyFold()); return [warm[2], cool[3]]; };
  const [before, on, after] = ['products-risk', 'products-settlement', 'products-treasury'].map(name => stand(FOLDS[name], 1.6, text));
  for (const [a, b] of [[on, before], [before, on], [before, after], [after, before], [on, after]]) for (const t of [.25, .5, .75]) {
    const { cool, stop, size, sky } = refold(a, b, t, emptyFold()), where = `from ${a.stop} to ${b.stop} at ${t}`;
    assert.deepEqual(shown(a, b, t), [1, 1], where);
    assert.ok(cool[0] >= Math.min(a.cool[0], b.cool[0]) && cool[1] <= Math.max(a.cool[1], b.cool[1]), `${where}: settled beyond both places`);
    assert.ok(Math.abs(stop - (a.stop + (b.stop - a.stop) * t)) < 1e-9 && size === 1, where);
    assert.ok(sky.y > Math.min(a.sky.y, b.sky.y) - 1e-9 && sky.y < Math.max(a.sky.y, b.sky.y) + 1e-9, `${where}: the hour runs on past both`);
  }
  // One word goes before the other comes, and each is whole on its own page.
  const word = t => { const { record } = refold(before, after, t, emptyFold()); return [record?.word, Math.round((record?.mix ?? 0) * 100) / 100]; };
  assert.deepEqual([word(0), word(.4), word(.6), word(1)], [['PREFLIGHT', 1], ['PREFLIGHT', 0], ['TREASURY', 0], ['TREASURY', 1]]);
  // Bare steel has neither word nor payment: they come in over the second half of the way.
  const bare = { fold: FOLDS.access.profile, pose: place(FOLDS.access, 1.6), heat: FOLDS.access.heat };
  assert.deepEqual(shown(bare, on, .25), [.5, .5]); assert.deepEqual(shown(bare, on, .5), [1, 1]); assert.deepEqual(shown(on, bare, .75), [.5, .5]);
  assert.deepEqual([refold(bare, on, .5, emptyFold()).size, refold(bare, on, 1, emptyFold()).size, refold(on, bare, 1, emptyFold()).size], [0, 1, 0]);
  // The hour can go ahead of the strip, so that a page's text never stands on another page's sky.
  assert.equal(refold(before, after, .1, emptyFold(), 1).sky.y, after.sky.y);
  // A strip that lies on a page of its own colour has no sky, and is given none on its way.
  const plain = { fold: FOLDS.corridor.profile, pose: place(FOLDS.corridor, 2), heat: FOLDS.corridor.heat };
  assert.ok(!('sky' in refold(bare, plain, .5, emptyFold())), 'the workspace strip is drawn on a sky');
});

test('on its way to the next page the strip goes round under the text, not behind it', () => {
  assert.ok(Math.abs(dip(0)) < 1e-9 && Math.abs(dip(1)) < 1e-9, 'it sets out from one place and comes to the other');
  const names = ['products-risk', 'products-settlement', 'products-treasury', 'security', 'partners-otc', 'industries-commerce'];
  let went = 0;
  for (const aspect of [1.6, 1.778]) for (const a of names) for (const b of names) if (a !== b) {
    const text = written(aspect), [from, to] = [a, b].map(name => stand(FOLDS[name], aspect, text)), deep = detour(from, to, text);
    went += deep > 0;
    // While the new text can be read, hardly any of the strip is behind it.
    for (const t of [.45, .6, .75, .9]) {
      const { fold, pose } = refold(from, to, t, emptyFold()), points = outline(fold, { ...pose, y: pose.y - deep * dip(t) }, FULL, 4);
      const behind = points.filter(point => covered([point], text)).length / points.length;
      assert.ok(behind < .06, `${a} to ${b}, aspect ${aspect}: ${Math.round(behind * 100)}% of the strip is behind the text at ${t}`);
    }
  }
  assert.ok(went > 10, 'and it does have to go round');
  assert.equal(detour(stand(FOLDS.products, 1.2), stand(FOLDS['products-risk'], 1.2), []), 0, 'where there is no text it goes straight');
});

test('only a corridor names the two sides of the border on the strip, with room for both', async () => {
  for (const page of pages) {
    const html = await readFile(new URL(`.${page.path}/index.html`, site), 'utf8');
    assert.equal(html.includes('class="sides"'), html.includes('data-corridor-ribbon'), `${page.path}: the sides are named away from a corridor`);
  }
  // On every corridor stage, from a phone's to the widest desk's, each side has room for its
  // name, and the border's is over the middle.
  for (const [aspect, height] of [[2.2, 180], [3.4, 300], [5.7, 320], [7.7, 330]]) {
    const set = {}, element = { style: { setProperty: (key, value) => { set[key] = value; } }, dataset: {}, toggleAttribute: (key, on) => { set[key] = on; } };
    nameSides(element, standing(aspect, corridor('USDC', 'INR')).state, aspect, height);
    assert.deepEqual([set['data-on'], element.dataset.short], [true, ''], `aspect ${aspect}`);
    assert.ok(Math.abs(parseFloat(set['--border']) - 50) < 3, `aspect ${aspect}: the border is named at ${set['--border']}`);
  }
});

const rest = key => restAt(STEPS.find(step => step.key === key));
// Where the story's one payment is. On the first screen there are several, and none of them is it.
const coinOf = state => Array.isArray(state.coin) ? null : state.coin.at;

test('the S stays the S all the way: only the camera and the payment move, and neither ever jumps', () => {
  assert.equal(STORY_BORDER, CROSSING, 'the payment crosses where every page has the border');
  for (const aspect of [.46, 1, 1.05, 1.6, 2.4]) {
    let last = null, level = -1;
    for (let i = 0; i <= 3000; i++) {
      const progress = i / 3000, state = pose(progress, aspect, {}, 0), points = trace(state.fold, state.pose).slice(0, row), at = coinOf(state), where = `at ${progress.toFixed(3)}, aspect ${aspect}`;
      assert.deepEqual([...state.fold.bend], [...FOLDS.opening.profile.bend], `the S changes ${where}`);
      assert.equal(state.flow, 0, `the print runs by itself ${where}`);
      if (last) {
        let furthest = 0;
        for (let k = 0; k < row; k += 4) if (Math.abs(points[k]) < aspect && Math.abs(points[k + 1]) < 1) furthest = Math.max(furthest, Math.hypot(points[k] - last.points[k], points[k + 1] - last.points[k + 1]));
        assert.ok(furthest < .1, `the camera jumps by ${furthest} ${where}`);
        assert.ok(Math.abs(state.sky.y - last.sky) < .06, `the hour jumps ${where}`);
        if (at !== null && last.at !== null) assert.ok(at > last.at - 1e-9 && at - last.at < .12, `the payment goes from ${last.at} to ${at} ${where}`);
        else if (at !== null) assert.ok(state.coin.size < .02, `the payment comes from nowhere ${where}`);
      }
      last = { points, at, sky: state.sky.y };
      const step = stepAt(progress);
      assert.ok(step >= level, 'steps only ever advance');
      level = step;
    }
    // The payment is dropped on the upper shelf, abroad, waits there while the instruction is
    // written, and is carried once round the bend to the lower shelf, in India.
    const [written, checked, crossing, home] = ['instruction', 'preflight', 'settlement', 'reconciliation'].map(key => coinOf(pose(rest(key), aspect)));
    assert.ok(written < CROSSING - 3 && checked < CROSSING - 1.5 && checked > written, `it is not on the upper shelf, aspect ${aspect}`);
    assert.ok(Math.abs(crossing - CROSSING) < .15, `it does not stand on the border, aspect ${aspect}`);
    assert.ok(home > CROSSING + 4 && Math.abs(coinOf(pose(1, aspect)) - home) < 1e-6, `it is not home, aspect ${aspect}`);
    // While it crosses the camera has it in the middle of the screen, cut in two by the edge.
    const edge = pose(rest('settlement'), aspect), [x, y] = spot(edge.fold, edge.pose, coinOf(edge));
    assert.ok(Math.abs(x) < .5 * aspect && Math.abs(y) < .4, `the payment is lost on the border, aspect ${aspect}`);
    // The hour goes with the camera: day abroad, evening on the border, night in India.
    assert.ok(pose(rest('instruction'), aspect).sky.y < -1.9 && pose(rest('preflight'), aspect).sky.y < -1.9);
    assert.ok(Math.abs(edge.sky.y) < .4 && pose(rest('reconciliation'), aspect).sky.y >= 2.4 - 1e-9);
  }
});

test('the strip takes its colour from what the payment has done', () => {
  for (const aspect of [.46, .75, 1.05, 1.6, 2.4]) {
    const [writing, checked, settled, matched] = ['instruction', 'preflight', 'settlement', 'reconciliation'].map(key => pose(rest(key), aspect));
    for (const state of [writing, checked, settled, matched]) assert.ok(state.heat[0] < 0 && state.heat[1] === 0, 'the steel under the colour is bare and even');
    assert.equal(writing.warm[2], 0, 'an instruction is written in bare steel');
    // Each requirement that is met leaves the strip warm behind the payment.
    let last = 0;
    for (let progress = rest('instruction') + .06; progress < rest('settlement'); progress += .004) {
      const { warm, cool, at } = pose(progress, aspect);
      if (!warm[2]) continue;
      assert.ok(warm[0] >= last - 1e-9 && warm[0] <= CROSSING, 'the warmth goes back'); last = warm[0];
      if (at < CROSSING - .2) assert.ok(cool[1] - cool[0] < 1e-6 || cool[3] === 0, `settled before it crosses, at ${progress}`);
    }
    assert.ok(checked.warm[0] > coinOf(checked) - .3 && checked.warm[0] < CROSSING, 'it is checked as far as the payment has come');
    assert.deepEqual([settled.warm[0], settled.cool[0], settled.cool[2], settled.cool[3]], [CROSSING, CROSSING, COOL, 1], 'it is settled from the border on');
    assert.ok(matched.cool[1] > CROSSING + 6, 'and as far as India goes');
    // The match runs back along the payment, and the record is rewritten as far as it has run.
    const { payment: [from, length] } = regions(isTall(aspect));
    assert.ok(matched.later <= from + 1e-9 || matched.later < from + length * .1, 'the record says that it is matched');
    assert.ok(pose(rest('settlement') + .1, aspect).later > from + length, 'and not before it is');
  }
});

test('each record is cut in full where the payment is: the instruction and its checks on the upper shelf, the payment on the lower one', () => {
  const keys = { instruction: 'instruction', preflight: 'preflight', reconciliation: 'payment' };
  // Where the first bend starts and the second one ends.
  const [top, bottom] = [CROSSING - 1.525, CROSSING + 1.525];
  for (const aspect of [.46, .75, 1.05, 1.6, 2.4]) for (const [step, name] of Object.entries(keys)) {
    const state = pose(rest(step), aspect), points = trace(state.fold, state.pose), { key, at, length, mix } = state.record, where = `${step}, aspect ${aspect}`;
    assert.equal(key, name);
    assert.ok(mix > .99, `${where}: it is cut only to ${mix.toFixed(2)}`);
    assert.ok(key === 'payment' ? at > bottom : at + length < top, `${where}: it is on the wrong shelf`);
    // Both shelves turn the same face to the camera, and the records and the coin are on it.
    const sees = place => {
      const i = Math.round(place / LENGTH * (SAMPLES - 1)) * 4, sight = [-points[i], -points[i + 1], EYE - points[i + 2]];
      return [0, 1, 2].reduce((sum, axis) => sum + points[row + i + axis] * sight[axis], 0) / Math.hypot(...sight);
    };
    for (const place of [at, at + length / 2, at + length, coinOf(state)]) assert.ok(sees(place) < -.45, `${where}: the face at ${place} is not seen`);
  }
  for (const aspect of [.46, 1.6]) {
    // The payment shows only behind the coin until the coin is home, and then all of it does.
    assert.equal(pose(rest('reconciliation') - .12, aspect).reveal[0] < CROSSING + 6, true);
    assert.equal(pose(rest('reconciliation'), aspect).reveal[2], 0, 'once it is home the whole record shows');
    // It goes as the camera draws back to the planet, where the corridors are.
    assert.ok(pose((AWAY[0] + .3) / SCREENS, aspect).record.mix < .01, 'the record goes along to the planet');
  }
  assert.ok(AWAY[0] < SCREENS && AWAY[1] < ALL, 'the camera leaves as the story ends, and gets there before the page goes on');
});

test('a strip that stops short or is wound up stands whole under its text', () => {
  // No such page, and the way into the workspace, on a phone and on a tablet.
  for (const name of ['404', 'access']) for (const aspect of [.6, .8, 1.04, 1.2]) {
    const pose = place(FOLDS[name], aspect, [], true), cut = outline(FOLDS[name].profile, pose, [-1, 0, 1], 2).find(([x, y]) => Math.abs(x) < aspect && y > 1);
    assert.ok(!cut, `${name} is cut off at ${cut?.map(value => value.toFixed(2))}, aspect ${aspect}`);
  }
});

// Where the texts of the opening stand on ten real screens, in view units, as left, right, top
// and bottom: on the first screen, and at each step where it comes to rest.
const screens = {
  '1440 × 900': { aspect: 1.6, hero: [[-1.47,-.25,.74,-.06],[-1.46,-.38,-.08,-.2],[-1.46,-.94,-.27,-.31],[-1.46,-.18,-.34,-.47],[-.54,-.18,-.24,-.34]], instruction: [[-1.46,-.37,.75,.39],[.54,1.4,.71,.56],[-1.46,-1.23,.22,.18],[-1.51,-.29,-.5,-.56],[.67,1.46,-.5,-.54]], preflight: [[-1.46,.09,.75,.39],[.54,1.36,.71,.56],[.54,1.15,.51,.41],[-1.44,-1.25,-.39,-.43],[-1.44,-.96,-.45,-.56],[-.62,-.48,-.39,-.43],[-.62,-.21,-.45,-.51],[.22,.37,-.39,-.43],[.22,.59,-.45,-.56],[1.08,1.18,-.39,-.43],[1.08,1.41,-.45,-.56]], settlement: [[-1.46,-.47,.75,-.5],[-1.46,-1.27,.37,.33],[-1.46,-1.33,.32,.26],[-1.46,-1.27,-.52,-.56],[-1.46,-.6,-.57,-.63]], reconciliation: [[-1.46,-.51,.75,.39],[-1.46,-.29,.37,.22],[-1.46,-1.31,-.49,-.53],[-1.46,-1.2,-.55,-.61],[-1.12,-.97,-.49,-.53],[-1.12,-.86,-.55,-.61],[-.78,-.67,-.49,-.53],[-.78,-.52,-.55,-.61],[.96,1.46,-.49,-.58]] },
  '1920 × 1080': { aspect: 1.778, hero: [[-1.43,-.21,.76,-.04],[-1.42,-.41,-.05,-.17],[-1.42,-.99,-.23,-.27],[-1.42,-.36,-.29,-.4],[-.66,-.36,-.21,-.29]], instruction: [[-1.42,-.28,.78,.4],[.53,1.33,.74,.6],[-1.42,-1.23,.23,.2],[-1.46,-.45,-.52,-.57],[.77,1.42,-.52,-.55]], preflight: [[-1.42,.21,.78,.4],[.53,1.41,.74,.65],[.53,1.04,.5,.42],[-1.59,-1.43,-.41,-.45],[-1.59,-1.15,-.46,-.57],[-.68,-.57,-.41,-.45],[-.68,-.31,-.46,-.52],[.25,.37,-.41,-.45],[.25,.59,-.46,-.57],[1.2,1.28,-.41,-.45],[1.2,1.59,-.46,-.57]], settlement: [[-1.42,-.38,.78,-.52],[-1.42,-1.27,.39,.35],[-1.42,-1.31,.34,.29],[-1.42,-1.27,-.53,-.56],[-1.42,-.64,-.57,-.63]], reconciliation: [[-1.42,-.43,.78,.4],[-1.42,-.33,.39,.24],[-1.42,-1.3,-.51,-.54],[-1.42,-1.18,-.56,-.61],[-1.12,-1,-.51,-.54],[-1.12,-.88,-.56,-.61],[-.81,-.72,-.51,-.54],[-.81,-.58,-.56,-.61],[1.01,1.42,-.5,-.58]] },
  '1366 × 768': { aspect: 1.779, hero: [[-1.63,-.41,.71,-.09],[-1.62,-.42,-.11,-.24],[-1.62,-1.02,-.31,-.36],[-1.62,-.12,-.39,-.55],[-.54,-.12,-.28,-.39]], instruction: [[-1.62,-.48,.73,.35],[.6,1.55,.69,.51],[-1.62,-1.35,.26,.21],[-1.68,-.25,-.53,-.6],[.7,1.62,-.53,-.58]], preflight: [[-1.62,.01,.73,.35],[.6,1.51,.69,.51],[.6,1.32,.48,.37],[-1.59,-1.37,-.43,-.48],[-1.59,-1.05,-.5,-.63],[-.68,-.52,-.43,-.48],[-.68,-.23,-.5,-.56],[.25,.42,-.43,-.48],[.25,.66,-.5,-.63],[1.2,1.31,-.43,-.48],[1.2,1.56,-.5,-.63]], settlement: [[-1.62,-.58,.73,-.52],[-1.62,-1.4,.32,.27],[-1.62,-1.48,.26,.19],[-1.62,-1.4,-.54,-.59],[-1.62,-.67,-.6,-.67]], reconciliation: [[-1.62,-.63,.73,.35],[-1.62,-.32,.32,.15],[-1.62,-1.45,-.52,-.57],[-1.62,-1.33,-.59,-.66],[-1.24,-1.07,-.52,-.57],[-1.24,-.95,-.59,-.66],[-.86,-.73,-.52,-.57],[-.86,-.57,-.59,-.66],[1.04,1.62,-.52,-.63]] },
  '2560 × 1080': { aspect: 2.37, hero: [[-1.43,-.21,.76,-.04],[-1.42,-.41,-.05,-.17],[-1.42,-.99,-.23,-.27],[-1.42,-.36,-.29,-.4],[-.66,-.36,-.21,-.29]], instruction: [[-1.42,-.28,.78,.4],[.53,1.33,.74,.6],[-1.42,-1.23,.31,.27],[-1.46,-.45,-.61,-.66],[.77,1.42,-.61,-.64]], preflight: [[-1.42,.21,.78,.4],[.53,1.41,.74,.65],[.53,1.04,.5,.42],[-2.11,-1.96,-.54,-.58],[-2.11,-1.67,-.59,-.69],[-.91,-.79,-.54,-.58],[-.91,-.54,-.59,-.64],[.33,.46,-.54,-.58],[.33,.67,-.59,-.69],[1.61,1.7,-.54,-.58],[1.61,2,-.59,-.69]], settlement: [[-1.42,-.38,.78,-.52],[-1.42,-1.27,.39,.35],[-1.42,-1.31,.34,.29],[-1.42,-1.27,-.53,-.56],[-1.42,-.64,-.57,-.63]], reconciliation: [[-1.42,-.43,.78,.4],[-1.42,-.33,.39,.24],[-1.42,-1.3,-.59,-.62],[-1.42,-1.18,-.64,-.69],[-1.12,-1,-.59,-.62],[-1.12,-.88,-.64,-.69],[-.81,-.72,-.59,-.62],[-.81,-.58,-.64,-.69],[1.01,1.42,-.58,-.67]] },
  '1024 × 768': { aspect: 1.333, hero: [[-1.22,-.18,.71,.02],[-1.22,-.1,0,-.13],[-1.22,-.61,-.19,-.24],[-1.22,.28,-.28,-.43],[-.14,.28,-.16,-.28]], instruction: [[-1.22,-.31,.72,.42],[.45,1.21,.69,.45],[-1.22,-.94,.2,.15],[-1.27,.16,-.46,-.54],[.29,1.22,-.47,-.52]], preflight: [[-1.22,.08,.72,.42],[.45,1.21,.69,.51],[.45,1.17,.51,.39],[-1.22,-1.01,-.35,-.4],[-1.22,-.71,-.42,-.54],[-.52,-.36,-.35,-.4],[-.52,-.09,-.42,-.48],[.19,.37,-.35,-.4],[.19,.58,-.42,-.54],[.92,1.03,-.35,-.4],[.92,1.26,-.42,-.54]], settlement: [[-1.22,-.39,.72,-.44],[-1.22,-1,.39,.34],[-1.22,-1.08,.33,.27],[-1.22,-1,-.47,-.52],[-1.22,-.31,-.54,-.6]], reconciliation: [[-1.22,-.43,.72,.42],[-1.22,-.21,.39,.22],[-1.22,-1.04,-.46,-.51],[-1.22,-.94,-.53,-.59],[-.87,-.7,-.46,-.51],[-.87,-.59,-.53,-.59],[-.52,-.4,-.46,-.51],[-.52,-.25,-.53,-.59],[.63,1.22,-.46,-.57]] },
  '820 × 1180': { aspect: 0.695, hero: [[-.64,.47,.79,.06],[-.63,.09,.04,-.04],[-.63,-.24,-.1,-.14],[-.63,.34,-.16,-.26],[.07,.34,-.08,-.16]], instruction: [[-.63,.13,.88,.63],[-.63,.1,.61,.49],[-.63,-.46,.19,.16],[-.67,.16,-.32,-.36],[-.63,-.04,-.38,-.41]], preflight: [[-.63,.45,.88,.63],[-.63,.09,.61,.53],[-.63,-.17,.51,.44],[-.63,-.46,-.27,-.31],[-.63,-.07,-.32,-.35],[.02,.16,-.27,-.31],[.02,.26,-.32,-.35],[-.63,-.48,-.38,-.42],[-.63,-.27,-.43,-.46],[.02,.13,-.38,-.42],[.02,.38,-.43,-.46]], settlement: [[-.63,.32,.88,-.45],[-.63,-.49,.62,.58],[-.63,-.55,.57,.54],[-.63,-.49,-.45,-.49],[-.63,-.1,-.5,-.54]], reconciliation: [[-.63,.56,.88,.74],[-.63,.06,.72,.6],[-.63,-.52,-.26,-.29],[-.63,-.48,-.3,-.34],[-.43,-.32,-.26,-.29],[-.43,-.28,-.3,-.34],[-.22,-.14,-.26,-.29],[-.22,-.07,-.3,-.34],[-.63,-.25,-.38,-.45]] },
  '390 × 844': { aspect: 0.462, hero: [[-.42,.38,.74,.21],[-.41,.39,.18,.07],[-.41,.13,0,-.04],[-.41,.41,-.07,-.22],[-.41,-.03,-.23,-.34]], instruction: [[-.41,.18,.82,.63],[-.41,.38,.61,.46],[-.41,-.17,.14,.1],[-.46,.27,-.26,-.38],[-.41,.27,-.41,-.51]], preflight: [[-.41,.18,.82,.54],[-.41,.41,.52,.37],[-.41,.24,.36,.26],[-.41,-.23,-.22,-.26],[-.41,-.03,-.27,-.32],[.02,.16,-.22,-.26],[.02,.36,-.27,-.32],[-.41,-.27,-.36,-.41],[-.41,-.11,-.41,-.51],[.02,.12,-.36,-.41],[.02,.37,-.41,-.51]], settlement: [[-.41,.32,.82,-.42],[-.41,-.28,.6,.56],[-.41,-.3,.55,.5],[-.41,-.28,-.44,-.48],[-.41,.33,-.49,-.54]], reconciliation: [[-.41,.19,.82,.63],[-.41,.36,.61,.4],[-.41,-.26,-.21,-.25],[-.41,-.2,-.27,-.32],[-.16,-.01,-.21,-.25],[-.16,.05,-.27,-.32],[.09,.21,-.21,-.25],[.09,.3,-.27,-.32],[-.41,.12,-.36,-.47]] },
  '390 × 664': { aspect: 0.587, hero: [[-.54,.48,.7,.03],[-.53,.5,.01,-.14],[-.53,.17,-.2,-.26],[-.53,.53,-.3,-.48],[-.53,-.04,-.5,-.63]], instruction: [[-.53,.08,.78,.58],[-.53,.48,.55,.36],[-.53,-.21,.2,.14],[-.59,.34,-.31,-.46],[-.53,.34,-.49,-.62]], preflight: [[-.53,.34,.78,.58],[-.53,.52,.55,.36],[-.53,.3,.34,.21],[-.53,-.29,-.27,-.33],[-.53,-.04,-.33,-.4],[.03,.2,-.27,-.33],[.03,.45,-.33,-.4],[-.53,-.34,-.45,-.51],[-.53,-.14,-.52,-.64],[.03,.15,-.45,-.51],[.03,.47,-.52,-.64]], settlement: [[-.53,.23,.78,-.42],[-.53,-.36,.54,.49],[-.53,-.39,.48,.41],[-.53,-.36,-.45,-.51],[-.53,.41,-.52,-.58]], reconciliation: [[-.53,.43,.78,.67],[-.53,.46,.64,.38],[-.53,-.33,-.26,-.32],[-.53,-.26,-.33,-.4],[-.2,-.01,-.26,-.32],[-.2,.07,-.33,-.4],[.12,.27,-.26,-.32],[.12,.39,-.33,-.4],[-.53,.15,-.46,-.59]] },
  '375 × 553': { aspect: 0.678, hero: [[-.61,.5,.66,-.07],[-.61,.51,-.1,-.27],[-.61,.23,-.35,-.42],[-.61,.61,-.47,-.68],[-.61,-.02,-.7,-.86]], instruction: [[-.61,.1,.73,.5],[-.61,-.23,.25,.17],[-.68,.44,-.35,-.53],[-.61,.43,-.57,-.73]], preflight: [[-.61,.39,.73,.5],[-.61,.39,.51,.34],[-.61,-.33,-.29,-.36],[-.61,-.06,-.37,-.44],[.04,.24,-.29,-.36],[.04,.51,-.37,-.44],[-.61,-.38,-.48,-.55],[-.61,-.17,-.56,-.7],[.04,.18,-.48,-.55],[.04,.53,-.56,-.7]], settlement: [[-.61,.27,.73,-.44],[-.61,-.4,.46,.39],[-.61,-.44,.38,.31],[-.61,-.4,-.47,-.54],[-.61,.52,-.55,-.63]], reconciliation: [[-.61,.49,.73,.6],[-.61,.58,.57,.26],[-.61,-.37,-.3,-.37],[-.61,-.28,-.39,-.47],[-.22,.02,-.3,-.37],[-.22,.1,-.39,-.47],[.17,.34,-.3,-.37],[.17,.49,-.39,-.47],[-.61,.21,-.54,-.7]] },
  '320 × 568': { aspect: 0.563, hero: [[-.5,.48,.67,.02],[-.49,.39,-.01,-.27],[-.49,.32,-.34,-.41],[-.49,.49,-.46,-.67],[-.49,.08,-.69,-.85]], instruction: [[-.49,.13,.74,.53],[-.49,-.12,.21,.14],[-.56,.49,-.31,-.58],[-.49,.46,-.62,-.77]], preflight: [[-.49,.39,.74,.53],[-.49,.48,.54,.38],[-.49,-.22,-.25,-.32],[-.49,-.2,-.33,-.47],[.04,.24,-.25,-.32],[.04,.27,-.33,-.47],[-.49,-.27,-.51,-.58],[-.49,-.07,-.59,-.72],[.04,.18,-.51,-.58],[.04,.41,-.59,-.72]], settlement: [[-.49,.28,.74,-.42],[-.49,-.29,.49,.43],[-.49,-.33,.41,.34],[-.49,-.29,-.46,-.53],[-.49,.19,-.54,-.69]], reconciliation: [[-.49,.48,.74,.62],[-.49,.43,.59,.28],[-.49,-.26,-.26,-.33],[-.49,-.22,-.36,-.42],[-.17,.07,-.26,-.33],[-.17,.11,-.36,-.42],[.16,.33,-.26,-.33],[.16,.43,-.36,-.42],[-.49,.3,-.5,-.65]] },
};

test('on every screen the story keeps its strip, its payment and its records clear of its texts', () => {
  const box = ([left, right, top, bottom]) => ({ left, right, top, bottom });
  for (const [name, { aspect, hero, ...told }] of Object.entries(screens)) {
    const tall = isTall(aspect), first = hero.map(box), fits = fitHero(aspect, first);
    // The first screen's strip makes way for the first screen's words. On a phone they stand
    // above it, and a coin may rest behind the end of the field.
    const opening = pose(0, aspect, fits);
    if (!tall) assert.ok(!covered(outline(opening.fold, opening.pose, FULL, 3), first), `${name}: the strip lies under the first words`);
    else assert.ok(!covered(outline(opening.fold, opening.pose, FULL, 3), first.slice(0, 2)), `${name}: the strip lies under the heading`);
    for (const [i, step] of STEPS.entries()) {
      const [from, to] = showing(i), at = restAt(step), state = pose(at, aspect, fits), where = `${name}, ${step.key}`, texts = told[step.key].map(box);
      // Each step's text shows for most of the step, and while it rests.
      assert.ok((to - from) / ((step.until ?? step.to) - step.from) > .85, `${where}: it shows too briefly`);
      assert.ok(at > from && at < to, `${where}: its text is gone where it rests`);
      if (step.key === 'settlement') {
        // Two headings stand to the left of the payment, one by day and one at night.
        const [x, y] = spot(state.fold, state.pose, coinOf(state)), facts = texts.slice(1);
        assert.ok(Math.abs(x) < aspect - .1 && Math.abs(y) < .5 && !covered([[x, y]], facts), `${where}: the payment is under a text`);
        continue;
      }
      const { at: start, length } = state.record, edge = step.key === 'preflight' ? .08 : .04, record = [edge, .5, 1 - edge].map(share => start + share * length).flatMap(s => [-.35, 0, .35].map(across => onStrip(state, s, across)));
      for (const [x, y] of record) assert.ok(Math.abs(x) < aspect && Math.abs(y) < 1, `${where}: the record runs out of the window at ${x.toFixed(2)}, ${y.toFixed(2)}`);
      // The shelf the record is on lies between the texts, and touches none of them.
      const shelf = outline(state.fold, state.pose, [-.98, 0, .98], 1).filter((_, k) => { const s = Math.floor(k / 3) / (SAMPLES - 1) * LENGTH; return s > start - .2 && s < start + length + .2; });
      const under = covered(shelf, texts);
      assert.ok(!under, `${where}: the strip lies under ${JSON.stringify(under)}`);
    }
  }
});

test('a strip drawn across the page stays inside its canvas, however wide the window', () => {
  const { bend, roll } = FOLDS.corridor.profile;
  for (const options of [{}, { spread: .5, most: 2.5, headroom: .2 }]) for (const aspect of [1.6, 2.5, 4, 5.7, 7.7, 11.4]) {
    const { pose, wave } = frameStrip(aspect, options);
    const heights = outline({ bend: bend.map(value => value * wave), roll }, pose, [-1, 0, 1], 2).filter(([x]) => Math.abs(x) < aspect).map(([, y]) => y);
    assert.ok(Math.max(...heights) < 1 - 2 * (options.headroom ?? 0) && Math.min(...heights) > -1, `cut off at ${aspect}: ${Math.min(...heights)}…${Math.max(...heights)}`);
    assert.ok(wave > .2, `flat at ${aspect}`);
  }
});

test('the corridor strip keeps abroad before the border and India after it, whichever way the money runs', () => {
  assert.deepEqual(corridor('USDC', 'INR'), { abroad: 'USDC', india: 'INR', way: 1 });
  assert.deepEqual(corridor('INR', 'EUR'), { abroad: 'EUR', india: 'INR', way: -1 });
  assert.deepEqual(corridor('WORLD', 'INDIA'), { abroad: 'WORLD', india: 'INDIA', way: 1 });
  assert.deepEqual(corridor('INDIA', 'WORLD'), { abroad: 'WORLD', india: 'INDIA', way: -1 });
  // The corridor stage is low and wide: from a phone's to the widest desk's.
  for (const aspect of [2.2, 2.7, 3.4, 4, 5.7, 7.7]) {
    const { fold, pose, edge, room, reach, far, view } = frameBorder(aspect), turn = TURN[view], where = `aspect ${aspect}`;
    assert.equal(fold, TURNED[view]);
    assert.ok(Math.abs(spot(fold, pose, BORDER)[0]) < .02, `the border is not in the middle, ${where}`);
    assert.ok(Math.abs(edge - BORDER) < turn / 2);
    // Each side has room for its sign and code between the turn and the edge of the stage.
    assert.ok(room >= 1 && reach - room / 2 >= turn / 2 + .1, `${room} of room, ${where}`);
    for (const way of [-1, 1]) assert.ok(Math.abs(spot(fold, pose, BORDER + way * (reach + room / 2))[0]) < aspect, `a side runs off the stage, ${where}`);
    // A pair that waits its turn is out of sight.
    for (const way of [-1, 1]) assert.ok(Math.abs(spot(fold, pose, BORDER + way * (far - reach - room / 2))[0]) > aspect, `a waiting pair shows, ${where}`);

    const into = standing(aspect, corridor('USDC', 'INR')), out = standing(aspect, corridor('INR', 'EUR'));
    // What is paid abroad is on the upper face and what is paid in India on the underside,
    // each once on either side of the border; the side that shows is the one facing up there.
    assert.deepEqual(into.cut.front.map(mark => mark.text), ['USDC', 'USDC']);
    assert.deepEqual(into.cut.back.map(mark => mark.text), ['INR', 'INR']);
    assert.deepEqual(out.cut.front.map(mark => mark.coin), ['EUR', 'EUR']);
    // Every currency is set at one size: the size the widest code fits.
    for (const mark of [...into.cut.front, ...out.cut.back]) assert.deepEqual(mark.sized, Object.keys(COINS));
    assert.deepEqual(standing(aspect, corridor('WORLD', 'INDIA')).cut.front[0].sized, ['WORLD', 'INDIA']);
    assert.deepEqual([into.cut.front[0].icon, standing(aspect, corridor('WORLD', 'INDIA')).cut.front[0].icon, standing(aspect, corridor('WORLD', 'INDIA')).cut.back[0].icon], [undefined, 'globe', 'rupee']);
    const middle = cut => cut.front.map(mark => mark.at * cut.length);
    assert.ok(Math.abs(into.state.record.at + middle(into.cut)[0] - (BORDER - reach)) < 1e-9 && Math.abs(into.state.record.at + middle(into.cut)[1] - (BORDER + reach)) < 1e-9, `the pair is not centred on its rooms, ${where}`);
    // Funded is saffron and delivered is teal: into India the far side is delivered, out of India the near one.
    for (const { state } of [into, out]) assert.deepEqual([state.heat, state.cool[2], state.cool[3], state.turned, state.quiet, state.calm], [[WARM, 0], COOL, 1, 1, 1, 1]);
    assert.ok(Math.abs(into.state.cool[0] - edge) < 1e-9 && into.state.cool[1] > edge + 2, 'into India the Indian side is the delivered one');
    assert.ok(Math.abs(out.state.cool[1] - edge) < 1e-9 && out.state.cool[0] < edge - 2, 'out of India the side abroad is the delivered one');
  }
});

test('the print stays where it is unless a payment moves it', async () => {
  const [metal, figure, opening, turn] = await Promise.all(['metal.js', 'figure.js', 'opening.js', 'turn.js'].map(name => readFile(new URL('ribbon/' + name, site), 'utf8')));
  // The print is placed along the strip by `flow` alone, and no scene adds the clock to it.
  assert.match(metal, /m=vS\.x-uFlow/);
  assert.match(metal, /gl\.uniform1f\(u\.uFlow, flow\)/);
  for (const [name, source] of Object.entries({ figure, opening, turn })) assert.doesNotMatch(source, /flow[^\n;]*clock/, name);
  assert.match(figure, /flow: carried\?\.flow \?\? 0,/, 'an inner page holds the print where the last page left it');
  assert.match(opening, /flow = \(carried\?\.flow \?\? 0\) \+ state\.flow;/, 'the opening moves it as far as the payment has been drawn across');
  assert.match(turn, /flow: drawn \+ way \* travel,/, 'the corridor strip moves it with the pair that is drawn in');
});

function harness({ reduced = false, busy = false, ...options } = {}) {
  const frames = new Map(), handlers = {}, drawn = [];
  const listen = (name, fn) => { handlers[name] = fn; };
  const still = { matches: reduced, addEventListener: listen, removeEventListener: name => delete handlers[name] };
  const page = { hidden: false, addEventListener: listen, removeEventListener: name => delete handlers[name] };
  let next = 1;
  const view = {
    requestAnimationFrame(fn) { frames.set(next, fn); return next++; },
    cancelAnimationFrame: id => frames.delete(id),
    IntersectionObserver: class { constructor(fn) { handlers.seen = on => fn([{ isIntersecting: on }]); } observe() {} disconnect() {} },
  };
  const run = createRun({ target: {}, view, page, still, draw(time) { drawn.push(time); return busy; }, ...options });
  return {
    run, frames, handlers, drawn, still, page,
    tick(now) {
      assert.equal(frames.size, 1, 'exactly one frame may be pending');
      const [[id, fn]] = frames; frames.delete(id); fn(now);
      return drawn.at(-1);
    },
  };
}

test('a scene draws only while it is on screen in a visible tab, with one pending frame', () => {
  const { run, frames, handlers, page, tick } = harness();
  assert.equal(frames.size, 0, 'nothing runs before the scene is seen');
  handlers.seen(true); run.wake(); handlers.visibilitychange();
  for (const now of [1000, 1016, 1033]) { run.wake(); tick(now); assert.equal(frames.size, 1); }
  page.hidden = true; tick(1050);
  assert.equal(frames.size, 0); run.wake(); handlers.visibilitychange();
  assert.equal(frames.size, 0, 'a hidden tab stays at rest');
  page.hidden = false; handlers.visibilitychange(); tick(1066);
  handlers.seen(false); tick(1083); run.wake();
  assert.equal(frames.size, 0, 'an offscreen scene stays at rest');
  handlers.seen(true); run.end(); run.wake();
  assert.equal(frames.size, 0, 'a lost canvas ends the loop');
});

test('time spent away never moves the scene', () => {
  const { run, handlers, page, tick } = harness({ busy: true });
  handlers.seen(true);
  tick(1000); tick(1016);
  const before = tick(1032).clock;
  page.hidden = true; tick(1048); page.hidden = false; handlers.visibilitychange();
  assert.equal(tick(65000).clock, before);
  assert.ok(tick(65016).clock > before, 'and it carries on afterwards');
  handlers.seen(false); const left = tick(65032); handlers.seen(true);
  assert.equal(tick(125000).clock, run.clock);
  assert.ok(run.clock - left.clock < .05);
});

test('a scene at rest is drawn ten times a second, and on every frame again once woken', () => {
  const { run, handlers, drawn, tick } = harness();
  handlers.seen(true);
  tick(1000);
  for (let now = 1016; now < 1000 + REST; now += 16) tick(now);
  assert.equal(drawn.length, 1, 'at rest a picture is drawn only every REST milliseconds, with a frame always pending');
  tick(1000 + REST);
  assert.equal(drawn.length, 2);
  assert.ok(Math.abs(drawn.at(-1).step - REST / 1000) < 1e-9, 'and the light drifts on at its own pace');
  run.wake(); tick(1000 + REST + 16);
  assert.equal(drawn.length, 3, 'a scene that is woken is drawn on the very next frame');
  assert.ok(drawn.at(-1).step <= .05);
});

test('reduced motion gives one still image, redrawn only when something changes', () => {
  const { run, frames, handlers, drawn, still, tick } = harness({ reduced: true });
  handlers.seen(true);
  assert.deepEqual(tick(1000), { clock: 0, step: 0, still: true });
  assert.equal(frames.size, 0);
  run.wake(); tick(2000);
  assert.equal(frames.size, 0);
  assert.equal(run.clock, 0);
  still.matches = false; handlers.change(); tick(3000); tick(3016);
  assert.equal(drawn.at(-1).still, false);
  assert.equal(frames.size, 1);
  still.matches = true; handlers.change(); tick(3033);
  assert.equal(frames.size, 0);
});

test('a scene without idle motion rests as soon as it has nothing left to do', () => {
  let busy = 3;
  const { run, frames, handlers, tick } = harness({ idle: false, draw: () => --busy > 0 });
  handlers.seen(true);
  for (const now of [1000, 1016, 1032]) tick(now);
  assert.equal(frames.size, 0);
  busy = 2; run.wake(); tick(2000); tick(2016);
  assert.equal(frames.size, 0);
});

test('a movement cut short by scrolling away goes on when the scene is back', () => {
  let left = 4;
  const { frames, handlers, tick } = harness({ idle: false, draw: () => --left > 0 });
  handlers.seen(true); tick(1000); tick(1016);
  handlers.seen(false); frames.values().next().value(1032); frames.clear();
  assert.equal(left, 2, 'nothing is drawn while the scene is away');
  handlers.seen(true); tick(5000); tick(5016);
  assert.equal(left, 0);
  assert.equal(frames.size, 0);
  handlers.seen(false); handlers.seen(true);
  assert.equal(frames.size, 0, 'a finished scene does not start again');
});

test('the room the metal reflects is worked out once, each copy half the size of the last', () => {
  const room = bake();
  assert.equal(bake(), room, 'baked once');
  assert.equal(room.length, SOFT.length);
  for (const [level, { size, data }] of room.entries()) {
    assert.equal(size, ROOM >> level);
    assert.equal(data.length, size * size * 4);
    assert.ok(data.every(value => Number.isFinite(value) && value >= 0), `copy ${level} holds only light`);
  }
  // A softer copy spreads its lamps out, so none is brighter in it than in the copy before.
  const peak = ({ data }) => data.reduce((most, value, i) => i % 4 < 3 ? Math.max(most, value) : most, 0);
  for (let level = 1; level < room.length; level++) assert.ok(peak(room[level]) <= peak(room[level - 1]), `copy ${level}`);
  assert.ok(peak(room[0]) > 8, 'the sharpest copy holds the bare tubes');
});

test('a lamp hides the wall behind it, and the room is read as the metal reads it', () => {
  const key = [-.5, .58, .64], length = Math.hypot(...key), [red, green, blue, wall] = studio(key.map(value => value / length));
  assert.ok(red > 4 && green > 4 && blue > 3.5, 'the key light is bright');
  assert.equal(wall, 0, 'and no wall shows through it');
  const floor = studio([0, -1, 0]);
  assert.deepEqual(floor.slice(0, 3), [0, 0, 0], 'no lamp stands under the strip');
  assert.ok(floor[3] > 0, 'only the wall is seen there');
  // Straight at the viewer is the middle of the picture; the far wall is its rim, met without a jump.
  assert.deepEqual(mapped([0, 0, 1]), [0, 0]);
  for (const angle of [0, 1.1, 2.6, 4.4]) {
    const side = [Math.cos(angle) * .8, Math.sin(angle) * .8], near = mapped([...side, -.6 + 1e-9]), far = mapped([...side.map(value => value * .5), -.95]);
    assert.ok(Math.abs(Math.hypot(...near) - 1) < 1e-6 && Math.abs(Math.hypot(...far) - 1) < 1e-9);
    assert.ok(Math.hypot(near[0] - far[0], near[1] - far[1]) < 1e-6);
  }
});

test('a face of the strip is shaded only by what lies in front of it, in any pose', () => {
  assert.ok(facing(trace({ bend: new Float32Array(SAMPLES), roll: new Float32Array(SAMPLES) })).every(value => value === 0), 'a flat strip faces nothing');
  const looks = facing(trace(FOLDS.opening.profile));
  let most = 0;
  for (let i = 0; i < SAMPLES; i++) for (const face of [0, 2]) {
    const cover = looks[i * 4 + face], along = looks[i * 4 + face + 1];
    assert.ok(cover >= 0 && cover <= 1 && along >= 0 && along <= LENGTH + 1e-4, `station ${i}`);
    most = Math.max(most, cover);
  }
  assert.ok(most > .35, 'the layers of the S cover each other');
  // Turned, moved and drawn larger, it is the same strip and is covered the same.
  const scale = 1.7, turned = facing(trace(FOLDS.opening.profile, { yaw: .6, pitch: -.3, x: .4, y: -.2, scale }), scale);
  let apart = 0;
  for (let i = 0; i < SAMPLES; i++) for (const face of [0, 2]) apart = Math.max(apart, Math.abs(turned[i * 4 + face] - looks[i * 4 + face]));
  assert.ok(apart < .02, `${apart}`);
});

test('a strip handed from one page to the next stays on the same pixels of the window', () => {
  const bend = Float32Array.from({ length: SAMPLES }, (_, i) => Math.sin(i * .37) * 3.2);
  assert.deepEqual(unpack(pack(bend)), bend, 'its shape survives the journey');
  // Where a renderer puts a point: a pose magnifies about the middle of its canvas and shifts by parts of it.
  const pixel = ({ zoom = 1, shiftX = 0, shiftY = 0 }, { left, top, width, height }, [u, v]) =>
    [left + (zoom * u * height / width + shiftX + 1) / 2 * width, top + (1 - zoom * v - shiftY) / 2 * height];
  const list = ({ left, top, width, height }) => [left, top, width, height];
  const was = { left: 0, top: -240, width: 1440, height: 900 }, pose = { x: .3, yaw: .2, scale: 1.1 };
  const boxes = [{ left: 0, top: 0, width: 1440, height: 900 }, { left: 677, top: 0, width: 763, height: 900 }, { left: 0, top: 96, width: 390, height: 540 }];
  for (const now of boxes) {
    const next = through(pose, list(was), now);
    assert.deepEqual([next.x, next.yaw, next.scale], [.3, .2, 1.1], 'the fold itself is not touched');
    for (const point of [[0, 0], [-1.4, .8], [2.1, -.95]]) {
      const before = pixel(pose, was, point), after = pixel(next, now, point);
      assert.ok(Math.hypot(before[0] - after[0], before[1] - after[1]) < 1e-9, `${before} and ${after}`);
    }
    // Handing it on twice comes to the same as handing it on once.
    const twice = through(next, list(now), boxes[2]), once = through(pose, list(was), boxes[2]);
    for (const name of ['zoom', 'shiftX', 'shiftY']) assert.ok(Math.abs(twice[name] - once[name]) < 1e-9, name);
  }
});

// The owner asked for artwork that does not follow the cursor and for no pause control. The
// planet can be turned by hand: it listens to the pointer that holds it, and to no other.
test('nothing on the page follows the cursor', async () => {
  for (const name of await readdir(new URL('ribbon/', site))) {
    const source = await readFile(new URL('ribbon/' + name, site), 'utf8');
    if (name !== 'roads.js') { assert.doesNotMatch(source, /pointermove|mousemove/, name); continue; }
    assert.equal(source.match(/pointermove|mousemove/g).length, 1, name);
    assert.match(source, /addEventListener\('pointermove', event => \{\n\s+if \(grip\?\.id !== event\.pointerId\) return;/, 'the planet turns only while it is held');
  }
});

test('the workspace strip is as warm as the settlement is far', async t => {
  const past = globalThis.document;
  globalThis.document = { createElement: () => ({ setAttribute() {} }) };
  t.after(() => { globalThis.document = past; });
  const { stripLevel } = await import('../public/app/strip.js');
  const sample = initialSettlements[0], level = status => stripLevel({ ...sample, status });
  assert.ok(level('Cancelled') < 0, 'a cancelled settlement is bare steel');
  assert.ok(level('Ready') >= 0 && level('Ready') < level('Settling'));
  assert.ok(level('Settling') < 1 && level('Settled') > 1);
  for (const record of initialSettlements) assert.ok(Number.isFinite(stripLevel(record)), record.id);
});

test('the engraved mark prints cleanly, follows the settlement and differs between records', () => {
  const options = { profile: FOLDS.opening.profile, pose: { yaw: .62, pitch: .62 } };
  const settled = engraving(options), other = engraving({ ...options, wave: [.1, 7, .5] }), started = engraving({ ...options, front: .4 });
  for (const { viewBox, ratio, body } of [settled, other, started]) {
    assert.doesNotMatch(body + viewBox, /NaN|Infinity|undefined/);
    assert.ok(ratio > 1 && ratio < 2);
    assert.ok(body.length < 600_000, `${body.length} characters`);
  }
  assert.notEqual(settled.body, other.body);
  const inks = body => new Set(body.match(/rgb\([^)]+\)/g));
  assert.ok(!inks(settled.body).has('rgb(132 147 161)'), 'no steel is left once it has settled');
  assert.ok(inks(started.body).has('rgb(132 147 161)'), 'what has not happened yet stays steel');
  assert.deepEqual(ink(.9, .4), [132, 147, 161]);
  assert.deepEqual(ink(0, 1.4), [0, 124, 112]);
});

test('a scene under an open dialog rests, and goes on once the dialog is closed', () => {
  const { run, frames, handlers, page, tick } = harness();
  const holds = { contains: () => true }, covers = { contains: () => false };
  let open = [];
  page.querySelectorAll = () => open;
  handlers.seen(true); run.wake();
  tick(1000); assert.equal(frames.size, 1);
  open = [holds]; tick(1016);
  assert.equal(frames.size, 1, 'a dialog the scene stands in does not stop it');
  open = [holds, covers]; tick(1033);
  assert.equal(frames.size, 0, 'a dialog over it does');
  open = []; handlers.close();
  assert.equal(frames.size, 1, 'and closing that dialog wakes it');
});
