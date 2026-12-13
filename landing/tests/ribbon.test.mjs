import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile, readdir } from 'node:fs/promises';
import { pages } from '../content/pages.mjs';
import { foldName, stills } from '../scripts/shell.mjs';
import { initialSettlements } from '../public/app/data.js';
import { engraving, ink } from '../public/ribbon/engrave.js';
import { EYE, LENGTH, SAMPLES, blend, emptyFold, facing, lerp, trace } from '../public/ribbon/fold.js';
import { BORDER, COOL, CROSSING, FOLDS, LEGS, TURN, TURNED, WARM, outline, place, refold, spot, stand } from '../public/ribbon/folds.js';
import { REST, createRun } from '../public/ribbon/run.js';
import { nameSides, pack, through, unpack } from '../public/ribbon/stage.js';
import { ROOM, SOFT, bake, mapped, studio } from '../public/ribbon/studio.js';
import { corridor, frameBorder, frameStrip, standing } from '../public/ribbon/turn.js';
import { BORDER as STORY_BORDER, STEPS, fitHero, isTall, pose, restAt, showing, stepAt } from '../public/ribbon/script.js';
import { COINS, MARKS } from '../public/marks.js';

const site = new URL('../public/', import.meta.url);
const inner = pages.map(page => foldName(page.path));
// The pages that stand at a place on the strip: before the border, on it or after it.
const places = Object.keys(FOLDS).filter(name => FOLDS[name].side);
const row = SAMPLES * 4;
// A point of the strip as the screen shows it: at place `at` along it, `across` of the way from
// its middle to an edge.
function onStrip(state, at, across) {
  const shown = outline(state.fold, state.pose, [across], 1);
  assert.equal(shown.length, SAMPLES, 'part of the strip is behind the camera');
  return shown[Math.round(at / LENGTH * (SAMPLES - 1))];
}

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
    constant(trace(blend(FOLDS.opening.profile, FOLDS['industries-commerce'].profile, t)), 1, `between folds at ${t}`);
    const state = refold({ fold: FOLDS.access.profile, pose: place(FOLDS.access, .5), heat: FOLDS.access.heat }, { fold: FOLDS.corridor.profile, pose: place(FOLDS.corridor, .5), heat: FOLDS.corridor.heat }, t);
    constant(trace(state.fold, state.pose), state.pose.scale, `unrolling into the workspace at ${t}`);
  }
  for (const aspect of [.46, 1.6]) for (let progress = 0; progress <= 1; progress += .02) {
    const state = pose(progress, aspect);
    constant(trace(state.fold, state.pose), state.pose.scale, `opening at ${progress}, aspect ${aspect}`);
  }
});

test('every page shows the one strip folded into the S, at a place on it or whole, drawn live and kept as a still', async () => {
  for (const name of inner) assert.ok(FOLDS[name], `${name} has no fold`);
  // A place is one side of the border or the border itself. The strip is the S there as it is
  // everywhere, and the page's own word and sign are cut into it beside the payment's coin.
  for (const name of places) {
    const { side, word, mark, profile } = FOLDS[name];
    assert.ok(inner.includes(name), `${name} is no page`);
    assert.ok(['before', 'on', 'after'].includes(side), name);
    assert.deepEqual([...profile.bend], [...FOLDS.opening.profile.bend], `${name} has a shape of its own`);
    assert.match(word, /^[A-Z]+( [A-Z]+)?$/, `${name}: ${word}`);
    assert.ok(MARKS[mark], `${name}: there is no mark called ${mark}`);
  }
  assert.equal(new Set(places.map(name => FOLDS[name].word)).size, places.length, 'two pages share a word');
  for (const side of ['before', 'on', 'after']) assert.ok(places.some(name => FOLDS[name].side === side), `no page stands ${side} the border`);
  // Every other page is about the whole of a payment: it shows the letter of the mark, where
  // both sides are seen at once.
  for (const name of inner.filter(name => !FOLDS[name].side)) assert.deepEqual([...FOLDS[name].profile.bend], [...FOLDS.opening.profile.bend], `${name} is neither a place nor the whole`);
  for (const page of pages) {
    const html = await readFile(new URL(`.${page.path}/index.html`, site), 'utf8');
    // The planner's strip is the corridor its sentence describes, drawn at once, and its own
    // place on the strip is the picture the menus show for it.
    if (page.phrase) {
      assert.match(html, /<canvas data-corridor-ribbon data-first data-from="[A-Z]+" data-to="[A-Z]+"><\/canvas>/, page.path);
      assert.doesNotMatch(html, /data-fold=/, page.path);
      assert.match(html, new RegExp(`${stills}/${foldName(page.path)}-s\\.webp`), page.path);
      continue;
    }
    assert.match(html, new RegExp(`<canvas[^>]*data-fold="${foldName(page.path)}"`), page.path);
  }
  const files = (await readdir(site, { recursive: true })).filter(name => name.endsWith('.html'));
  // Artwork is cached for a year, so every still is named in the one folder that holds this drawing of them.
  const entry = await readFile(new URL('../lib/access-page.mjs', import.meta.url), 'utf8');
  for (const [file, html] of [['the workspace entry', entry], ...await Promise.all(files.map(async file => [file, await readFile(new URL(file, site), 'utf8')]))]) {
    for (const [, still] of html.matchAll(/["' ,](\/assets\/folds[^"' ,]+)/g)) {
      assert.ok(still.startsWith(stills + '/'), `${file} shows ${still}`);
      await assert.doesNotReject(access(new URL('.' + still, site)), `${file} shows ${still}`);
    }
  }
  assert.match(entry, /\/assets\/folds/);
});

test('the letter never lies over the text beside it, and never takes its bends out of the window to avoid it', () => {
  // The first two views are those of an upright tablet and of a phone held sideways.
  for (const name of inner.filter(name => !FOLDS[name].side)) for (const aspect of [1.05, 1.2, 1.35, 1.6, 2.2]) {
    const { bend, roll } = FOLDS[name].profile;
    const shown = pose => outline(FOLDS[name].profile, pose, [0], 1).filter(([x, y], i) => Math.abs(bend[i]) + Math.abs(roll[i]) > .25 && Math.abs(x) < aspect && Math.abs(y) < 1).length;
    const most = shown(place(FOLDS[name], aspect, [{ right: -aspect, bottom: .9 }]));
    for (const right of [-.4, .15]) for (const bottom of [-.75, -.4, 0]) {
      const pose = place(FOLDS[name], aspect, [{ right, bottom }]), points = outline(FOLDS[name].profile, pose, [-1, -.5, 0, .5, 1]);
      const where = `text ending at ${right}, ${bottom} in a view of ${aspect}`;
      assert.ok(!points.some(([x, y]) => x > -aspect && y < 1 && x < right && y > bottom), `${name} covers ${where}`);
      assert.ok(shown(pose) > most / 3, `the bends of ${name} are hardly seen beside ${where}`);
    }
  }
});

test('a place is one view of the S, the same whatever the page, with its word and its coin in view', () => {
  // Beside a page's text on a laptop, on a low window, on a wide one and on a small desk; on a
  // directory's stage; under the text on a phone, a tablet and the planner's lower stage.
  const stages = [[1.6, { fade: .58, room: [.84, -1] }], [2, { fade: .58, room: [.78, -1] }], [1.778, { fade: .58, room: [.87, -1] }], [1.333, { fade: .58, room: [.81, -1] }],
    [1.6, { fade: .3 }], [1.333, { fade: .3 }], [1.04, {}], [1.17, {}], [1.56, {}]];
  for (const [aspect, seat] of stages) {
    const left = (2 * (seat.fade ?? 0) - 1) * aspect, [top, bottom] = seat.room ?? [1, -1], where = `aspect ${aspect}, seat ${JSON.stringify(seat)}`;
    for (const side of ['before', 'on', 'after']) {
      const names = places.filter(name => FOLDS[name].side === side), seen = stand(FOLDS[names[0]], aspect, [], false, seat);
      for (const name of names) {
        const { pose, record, coin, reveal } = stand(FOLDS[name], aspect, [], false, seat);
        assert.deepEqual(pose, seen.pose, `${name} is seen from elsewhere, ${where}`);
        assert.deepEqual([record.word, record.mark, record.side, record.mix], [FOLDS[name].word, FOLDS[name].mark, side, 1]);
        // The word lies where the coin has already been, so all of it shows.
        assert.deepEqual([record.at, record.length], LEGS[side].word);
        assert.ok(record.at + record.length <= reveal[0] && reveal[0] < coin.at, `${name}: the word runs on past the coin`);
      }
      // The word is on its own side of the border: before it, on the way to it, or past it.
      const [from, length] = LEGS[side].word;
      assert.ok(side === 'after' ? from > CROSSING : from + length < CROSSING, `${side}: the word lies across the border`);
      // As far as a word is ever cut it is in view and clear of the page's text, and so is the coin.
      const inside = ([x, y]) => x > left && x < aspect - .02 && y < top && y > bottom;
      for (const at of [from + .04 * length, from + .96 * length]) for (const across of [-.35, .35]) assert.ok(inside(onStrip(seen, at, across)), `${side}: the word is cut off at ${at}, ${where}`);
      assert.ok(inside(spot(seen.fold, seen.pose, seen.coin.at)), `${side}: the coin is out of view, ${where}`);
    }
  }
});

test('a place shows what a payment has done by then: checked up to the border, settled beyond it, matched back', () => {
  for (const side of ['before', 'on', 'after']) {
    const fold = FOLDS[places.find(name => FOLDS[name].side === side)], { heat, warm, cool, border, coin, turned, quiet } = stand(fold, 1.6, [], false, { fade: .58, room: [.84, -1] });
    assert.ok(heat[0] < 0 && heat[1] === 0, 'the steel under the colour is bare and even');
    assert.deepEqual(border, [CROSSING, 1, 1], 'the border is the middle of the S');
    assert.deepEqual(warm, [CROSSING, WARM, 1], 'it is checked as far as the border');
    assert.deepEqual([cool[2], cool[3], turned, quiet], [COOL, 1, 0, 0]);
    // Before the border nothing is settled yet. That stretch is empty, and opens from the border
    // when a page further on takes over.
    if (side === 'before') assert.ok(cool[0] === CROSSING && cool[1] < cool[0], 'something is settled before the payment crosses');
    // On the border all of the far side is settled; past it, the match has run back along the rest.
    else assert.ok(cool[0] <= (side === 'after' ? 0 : CROSSING) && cool[1] >= LENGTH, `${side}: it is not settled`);
    // The coin is the sender's, six-sided, until the border, and round and in rupees past it.
    assert.deepEqual([coin.round, coin.face], side === 'after' ? [1, 1] : [0, 0], `${side}: the coin`);
  }
});

test('between the letter and a place the strip is never left pale, and between two places the coin rides the strip', () => {
  const seat = { fade: .58, room: [.84, -1] }, shown = (from, to, t) => { const { warm, cool } = refold(from, to, t, emptyFold()); return [warm[2], cool[3]]; };
  const letter = { fold: FOLDS.products.profile, pose: place(FOLDS.products, 1.6, [], true), heat: FOLDS.products.heat };
  const [before, on, after] = ['products-risk', 'products-settlement', 'products-treasury'].map(name => stand(FOLDS[name], 1.6, [], false, seat));
  assert.deepEqual([before, on, after].map(state => state.record.side), ['before', 'on', 'after']);
  // What a payment has coloured comes in over the first half of the way from the letter, and
  // goes over the second half of the way back to it.
  assert.deepEqual(shown(letter, on, .25), [.5, .5]);
  assert.deepEqual(shown(letter, on, .5), [1, 1]);
  assert.deepEqual(shown(on, letter, .5), [1, 1]);
  assert.deepEqual(shown(on, letter, .75), [.5, .5]);
  assert.deepEqual(shown(on, letter, 1), [0, 0]);
  // From one place to another the colours stay and what is settled goes with the payment. The
  // coin rides the strip from one place to the other, turning over at the border, and a word
  // shows only behind it: one it leaves is read off as it goes, one it brings is cut as it passes.
  for (const [a, b] of [[on, before], [before, on], [before, after], [after, before], [on, after]]) for (const t of [.25, .5, .75]) {
    const { cool, coin, reveal } = refold(a, b, t, emptyFold()), where = `${a.record.side} to ${b.record.side} at ${t}`;
    assert.deepEqual(shown(a, b, t), [1, 1], where);
    assert.ok(cool[0] >= Math.min(a.cool[0], b.cool[0]) && cool[1] <= Math.max(a.cool[1], b.cool[1]), `${where}: settled beyond both places`);
    assert.ok(Math.abs(coin.at - lerp(a.coin.at, b.coin.at, t)) < 1e-9 && coin.size === 1, where);
    assert.equal(coin.face, coin.at > CROSSING ? 1 : 0, where);
    assert.equal(reveal[0], coin.at - .2, where);
  }
  // The homepage's letter already says where its payment will be checked and settled, and
  // shows none of it yet. That is no colour either: a place's colours stay where the place has
  // them and go the same way, and they come the same way from that letter.
  const hero = pose(0, 1.6), half = refold(on, hero, .5, emptyFold());
  assert.deepEqual([hero.warm[2], hero.cool[3]], [0, 0]);
  assert.deepEqual(shown(on, hero, .5), [1, 1]);
  assert.deepEqual(shown(on, hero, .75), [.5, .5]);
  assert.deepEqual(shown(on, hero, 1), [0, 0]);
  assert.deepEqual(shown(hero, on, .25), [.5, .5]);
  assert.deepEqual([half.warm.slice(0, 2), half.cool.slice(0, 3)], [on.warm.slice(0, 2), on.cool.slice(0, 3)]);
});

test('a page tells its place by its word on the strip, and only a corridor names the two sides, with room for both', async () => {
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

test('the S stays the S all the way: only the camera and the payment move, and at the end it is seen whole', () => {
  assert.equal(STORY_BORDER, CROSSING, 'the payment crosses where every page has the border');
  for (const aspect of [.46, 1, 1.05, 1.6, 2.4]) {
    const tall = isTall(aspect);
    let last = null, level = -1;
    for (let i = 0; i <= 2000; i++) {
      const progress = i / 2000, state = pose(progress, aspect, .2), points = trace(state.fold, state.pose).slice(0, row), where = `at ${progress}, aspect ${aspect}`;
      assert.deepEqual([...state.fold.bend], [...FOLDS.opening.profile.bend], `the S changes ${where}`);
      assert.equal(state.flow, 0, `the print runs by itself ${where}`);
      // The coin is the sender's until the border and the recipient's past it.
      const { at, round, face } = state.coin;
      assert.equal(face, at > CROSSING ? 1 : 0, where);
      assert.ok(at < CROSSING - .15 ? round === 0 : at > CROSSING + .15 ? round === 1 : true, where);
      if (last) {
        let furthest = 0;
        for (let k = 0; k < row; k += 4) if (Math.abs(points[k]) < aspect && Math.abs(points[k + 1]) < 1) furthest = Math.max(furthest, Math.hypot(points[k] - last.points[k], points[k + 1] - last.points[k + 1]));
        assert.ok(furthest < .1, `the camera jumps by ${furthest} ${where}`);
        assert.ok(Math.abs(state.heat[0] - last.heat) < .02, `the colour jumps ${where}`);
        assert.ok(at >= last.at, `the coin goes back ${where}`);
      }
      last = { points, heat: state.heat[0], at };
      const step = stepAt(progress, tall);
      assert.ok(step >= level, 'steps only ever advance');
      level = step;
    }
    // The coin is dropped on the top shelf, abroad, waits there while the instruction is written
    // and checked, and is carried once round the S to the bottom shelf, in India.
    assert.ok(pose(.33, aspect).coin.at < CROSSING - 1.5 && pose(.594, aspect).coin.at === pose(.33, aspect).coin.at, `the coin is not on the top shelf, aspect ${aspect}`);
    assert.ok(pose(.8, aspect).coin.at > CROSSING + 1.5 && pose(1, aspect).coin.at === pose(.8, aspect).coin.at, `the coin is not home, aspect ${aspect}`);
    // While it crosses the camera follows it, so it never leaves the middle of the screen.
    for (let progress = .65; progress <= .95; progress += .01) {
      const state = pose(progress, aspect, .2), [x, y] = spot(state.fold, state.pose, state.coin.at);
      assert.ok(Math.abs(x) < .7 * aspect && Math.abs(y) < .7, `the coin is lost at ${progress}, aspect ${aspect}`);
    }
    // At the end the camera draws back: both bends, the coin and its matched record are on screen.
    if (!tall) {
      const end = pose(1, aspect, .2), { at, length } = end.record;
      for (const s of [CROSSING - 1.525, CROSSING, CROSSING + 1.525, at, at + length, end.coin.at]) for (const across of [-1, 1]) {
        const [x, y] = onStrip(end, s, across);
        assert.ok(Math.abs(x) < aspect && Math.abs(y) < 1, `the S is cut off at ${s} at the end, aspect ${aspect}`);
      }
    }
  }
});

test('the strip takes its colour from what the payment has done', () => {
  for (const aspect of [.46, .75, 1.05, 1.6, 2.4]) {
    const at = key => pose(restAt(STEPS.find(step => step.key === key)), aspect, .2);
    const written = at('instruction'), checked = at('preflight'), settled = at('settlement'), matched = at('reconciliation');
    for (const state of [written, checked, settled, matched]) assert.ok(state.heat[0] < 0 && state.heat[1] === 0, 'the steel under the colour is bare and even');
    assert.deepEqual([written.warm[2], written.cool[3]], [0, 0], 'an instruction is written in steel');
    assert.deepEqual([checked.warm[1], checked.warm[2], checked.cool[3]], [WARM, 1, 0], 'checking warms it, and settles nothing');
    assert.ok(Math.abs(checked.warm[0] - checked.border[0]) < 1e-9, 'it is checked as far as the border');
    assert.deepEqual([settled.cool[2], settled.cool[3]], [COOL, 1]);
    // Where the strip is seen to turn over shifts a little with the view, so each moment has its own border.
    assert.ok(settled.cool[0] === settled.border[0] && settled.cool[1] >= settled.coin.at && settled.cool[1] <= settled.coin.at + 2, 'it is settled from the border to where the coin came to rest');
    assert.ok(matched.cool[0] < matched.border[0] - .9 && matched.cool[1] > settled.cool[1], 'the match runs back along the side the payment came from');
    assert.equal(matched.later, matched.cool[0], 'and that side is rewritten as far as the match has run');
    // Half way through a check the line of light is on the strip, between the edge and the border.
    const checking = pose(.52, aspect, .2);
    assert.ok(checking.scan[2] > .3 && checking.warm[0] < checking.border[0] && checking.warm[0] === checking.scan[0], 'the steel warms behind the line that checks it');
  }
});

test('each record is cut where the payment is: the instruction and its checks on the top shelf, the payment on the bottom one', () => {
  const keys = { instruction: 'instruction', preflight: 'preflight', settlement: 'payment', reconciliation: 'payment' };
  // Where the first bend starts and the second one ends.
  const [top, bottom] = [CROSSING - 1.525, CROSSING + 1.525];
  for (const aspect of [.46, .75, 1.05, 1.6, 2.4]) {
    for (const step of STEPS) {
      const state = pose(restAt(step), aspect, .2), points = trace(state.fold, state.pose), { key, at, length, mix } = state.record, where = `${step.key}, aspect ${aspect}`;
      assert.equal(key, keys[step.key]);
      assert.ok(mix > .99, `${where}: it is not cut in full`);
      assert.ok(key === 'payment' ? at > bottom : at + length < top, `${where}: it is on the wrong shelf`);
      // The coin is beside the record, ahead of it.
      assert.ok(state.coin.at >= at + length && state.coin.at - at - length < .5, `${where}: the coin is not beside it`);
      // Both shelves turn the same face to the camera, and the records and the coin are on it.
      const sees = place => {
        const i = Math.round(place / LENGTH * (SAMPLES - 1)) * 4, sight = [-points[i], -points[i + 1], EYE - points[i + 2]];
        return [0, 1, 2].reduce((sum, axis) => sum + points[row + i + axis] * sight[axis], 0) / Math.hypot(...sight);
      };
      for (const place of [at, at + length / 2, at + length, state.coin.at]) assert.ok(sees(place) < -.45, `${where}: the face at ${place} is not seen`);
    }
    // The payment is cut before it crosses and shows only behind the coin until the coin is home.
    const crossing = pose(.75, aspect, .2);
    assert.equal(crossing.record.key, 'payment');
    assert.deepEqual([crossing.reveal[0], crossing.reveal[2]], [crossing.coin.at - .2, 1]);
    assert.equal(pose(.9, aspect, .2).reveal[2], 0, 'once it is home the whole record shows');
  }
});

test('a fold standing under its text leaves by the sides of its stage, never through the top', () => {
  // A phone, a tablet and a window in between; the planner pages have a lower stage.
  const pages = Object.keys(FOLDS).filter(name => !['flat', 'opening', 'closing', 'corridor', 'access'].includes(name));
  for (const name of pages) for (const aspect of ['plan', 'request'].includes(name) ? [1.4, 1.56] : [1.04, 1.1, 1.17]) {
    const pose = place(FOLDS[name], aspect, [], true), cut = outline(FOLDS[name].profile, pose, [-1, 0, 1], 2).find(([x, y]) => Math.abs(x) < aspect && y > .97);
    assert.ok(!cut, `${name} is cut off at ${cut?.map(value => value.toFixed(2))}, aspect ${aspect}`);
  }
});

test('the closing fold lies under its text on every narrow screen, with its middle above the line where the stage fades', () => {
  // Stage width by height, then where the heading, the line under it and the button end.
  const narrow = { '320 × 640': [.435, [[.19, .34], [.33, .15], [.23, -.09]]], '390 × 664': [.53, [[.32, .45], [.33, .26], [.13, .02]]], '390 × 844': [.462, [[.28, .52], [.28, .36], [.12, .14]]], '820 × 1180': [.827, [[0, .5], [.07, .37], [-.3, .18]]] };
  for (const [screen, [aspect, ends]] of Object.entries(narrow)) {
    const copy = ends.map(([right, bottom]) => ({ right, bottom })), points = outline(FOLDS.closing.profile, place(FOLDS.closing, aspect, copy), [-1, -.5, 0, .5, 1], 2).filter(([x]) => Math.abs(x) < aspect);
    assert.ok(!points.some(([x, y]) => copy.some(text => x < text.right && y > text.bottom)), `${screen}: the fold covers the text`);
    const heights = points.map(([, y]) => y);
    assert.ok((Math.max(...heights) + Math.min(...heights)) / 2 > -.72, `${screen}: the fold sinks into the footer`);
  }
});

// Where the texts of the opening stand on nine real screens, in view units. `hero` is each block
// of the first screen's text as left, right, top, bottom, and `clear` where its buttons end.
// `windows` is the part of the screen each text of the story leaves the strip, in the order they
// are told, as the page works it out: on a wide screen from `left` to the right edge and from
// `top` to `bottom`, on a tall one the band from `top` to `bottom`. The last two are the lowest
// phones there are: no step leaves the strip room there, so they read as usual.
const screens = {
  '1440 × 900': { aspect: 1.6, clear: -.55, hero: [[-1.47,-.25,.73,-.41]], windows: [[.064,.84,-.718],[-.024,.84,-.718],[-.024,.84,-.718],[-.024,.84,-.718],[-.024,.84,-.718]] },
  '1920 × 1080': { aspect: 1.778, clear: -.47, hero: [[-1.43,-.21,.76,-.35]], windows: [[-.022,.867,-.756],[-.207,.867,-.756],[-.207,.867,-.756],[-.207,.867,-.756],[-.207,.867,-.756]] },
  '1366 × 768': { aspect: 1.779, clear: -.64, hero: [[-1.63,-.41,.7,-.29],[-1.56,-.45,-.42,-.48]], windows: [[.086,.813,-.68],[-.013,.813,-.68],[-.013,.813,-.68],[-.013,.813,-.68],[-.013,.813,-.68]] },
  '2560 × 1080': { aspect: 2.37, clear: -.47, hero: [[-1.43,-.21,.76,-.35]], windows: [[-.022,.867,-.756],[-.207,.867,-.756],[-.207,.867,-.756],[-.207,.867,-.756],[-.207,.867,-.756]] },
  '800 × 600': { aspect: 1.333, clear: -.67, hero: [[-1.22,.21,.67,-.19],[-1.13,.28,-.4,-.47]], windows: [[.227,.787,-.6],[.147,.787,-.6],[.147,.787,-.6],[.147,.787,-.6],[.357,.787,-.6]] },
  '820 × 1180': { aspect: 0.695, clear: -.28, hero: [[-.64,.47,.78,-.21]], windows: [[.508,-.808],[.41,-.58],[.364,-.62],[.322,-.714],[.41,-.72]] },
  '390 × 664': { aspect: 0.587, clear: -.67, hero: [[-.53,.5,.69,-.14],[-.53,.14,-.34,-.58]], windows: [[.148,-.696],[.205,-.157],[.033,-.328],[-.051,-.491],[.181,-.503]] },
  '375 × 553': { aspect: 0.678, clear: -.91, hero: [[-.61,.51,.66,-.27],[-.61,.19,-.51,-.8]], windows: null },
  '320 × 568': { aspect: 0.563, clear: -.89, hero: [[-.5,.48,.66,-.27],[-.49,.28,-.5,-.78]], windows: null },
};

test('on every screen the story keeps its coin and its records where its texts leave the strip room', () => {
  const box = ([left, right, top, bottom]) => ({ left, right, top, bottom }), told = ['intro', ...STEPS.map(step => step.key)];
  for (const [name, screen] of Object.entries(screens)) {
    const { aspect, clear } = screen, tall = isTall(aspect), hero = screen.hero.map(box);
    const fits = { hero: tall ? 0 : fitHero(aspect, clear, hero) };
    // The first screen's letter keeps clear of the first screen's text.
    const first = pose(0, aspect, clear, fits), points = outline(first.fold, first.pose, [-1, -.5, 0, .5, 1], 3);
    const covered = hero.find(({ left, right, top, bottom }) => points.some(([x, y]) => x > left && x < right && y > bottom && y < top));
    assert.ok(!covered, `${name}: the letter covers ${JSON.stringify(covered)}`);
    if (!screen.windows) continue;
    fits.windows = Object.fromEntries(told.map((key, i) => {
      const part = screen.windows[i];
      return [key, tall ? { left: -aspect, right: aspect, top: part[0], bottom: part[1] } : { left: part[0], right: aspect, top: part[1], bottom: part[2] }];
    }));
    for (const [i, step] of STEPS.entries()) {
      // Each step's text shows for most of the step.
      const [from, to] = showing(i, aspect);
      assert.ok((to - from) / ((step.until ?? step.to) - (tall && step.tall || step.from)) > .9, `${name}: ${step.key} shows too briefly`);
      // Where the step rests, its coin and its record are whole in the part its texts leave free.
      const state = pose(restAt(step), aspect, clear, fits), free = fits.windows[step.key], where = `${name}, ${step.key}`;
      const inside = ([x, y], margin = 0) => x > free.left + margin && x < free.right - margin && y < free.top - margin && y > free.bottom + margin;
      assert.ok(restAt(step) > from && restAt(step) < to, `${where}: its text is gone where it rests`);
      assert.ok(inside(spot(state.fold, state.pose, state.coin.at), .04), `${where}: the coin is out of its window`);
      const { at, length } = state.record;
      for (const s of [at + .04 * length, at + .96 * length]) for (const across of [-.35, .35]) assert.ok(inside(onStrip(state, s, across)), `${where}: the record runs out of its window at ${s}`);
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

// The owner asked for artwork that does not follow the cursor and for no pause control.
test('the strip does not follow the cursor', async () => {
  for (const name of await readdir(new URL('ribbon/', site))) {
    assert.doesNotMatch(await readFile(new URL('ribbon/' + name, site), 'utf8'), /pointermove|mousemove/, name);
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
