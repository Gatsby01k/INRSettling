import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile, readdir } from 'node:fs/promises';
import { pages } from '../content/pages.mjs';
import { foldName, stills } from '../scripts/shell.mjs';
import { initialSettlements } from '../public/app/data.js';
import { engraving, ink } from '../public/ribbon/engrave.js';
import { EYE, LENGTH, SAMPLES, blend, emptyFold, facing, trace } from '../public/ribbon/fold.js';
import { BORDER, COOL, FOLDS, TURN, TURNED, WARM, outline, place, refold, spot, stand } from '../public/ribbon/folds.js';
import { createRun } from '../public/ribbon/run.js';
import { nameSides, pack, through, unpack } from '../public/ribbon/stage.js';
import { ROOM, SOFT, bake, mapped, studio } from '../public/ribbon/studio.js';
import { corridor, frameBorder, frameStrip, standing } from '../public/ribbon/turn.js';
import { STEPS, fitHero, fitStory, isTall, pose, restAt, showing, stepAt } from '../public/ribbon/script.js';
import { COINS, MARKS } from '../public/marks.js';

const site = new URL('../public/', import.meta.url);
const inner = pages.map(page => foldName(page.path));
// The pages that stand at a place on the strip: before the border, on it or after it.
const places = Object.keys(FOLDS).filter(name => FOLDS[name].side);
const row = SAMPLES * 4;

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

test('every page stands at a place on the one strip or shows it whole, drawn live and kept as a still', async () => {
  for (const name of inner) assert.ok(FOLDS[name], `${name} has no fold`);
  // A place is one side of the border or the border itself. The strip has one shape there,
  // whatever the page, and the page's own word and sign are cut into it.
  for (const name of places) {
    const { side, word, mark, profile } = FOLDS[name];
    assert.ok(inner.includes(name), `${name} is no page`);
    assert.ok(['before', 'on', 'after'].includes(side), name);
    assert.equal(profile, TURNED.close, `${name} has a shape of its own`);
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

test('a place on the strip stands in the same spot whatever the page, with its word and the border in view', () => {
  // Beside a page's text, beside a directory's list, and on a stage of its own: a phone, a still.
  const seats = [{ fade: .58, room: [.82, -1] }, { fade: .58, room: [.7, -.4] }, { fade: .3 }, {}];
  for (const aspect of [.6, 1.05, 1.33, 1.6, 1.85, 2.2, 3.3]) for (const seat of seats) {
    const fade = seat.fade ?? 0, left = (2 * fade - 1) * aspect, [top, bottom] = seat.room ?? [1, -1], where = `aspect ${aspect}, seat ${JSON.stringify(seat)}`;
    let level = null;
    for (const name of places) {
      const fold = FOLDS[name], { pose, border, record, ...state } = stand(fold, aspect, [], false, seat);
      // Level, seen square on, at one height and one size.
      assert.deepEqual([pose.yaw, pose.pitch], [0, 1.04]);
      level ??= [pose.y, pose.scale];
      assert.deepEqual([pose.y, pose.scale], level, `${name} stands elsewhere, ${where}`);
      const heights = outline(state.fold, pose, [-1, 1], 4).filter(([x]) => x > left && x < aspect).map(([, y]) => y);
      assert.ok(Math.max(...heights) < top && Math.min(...heights) > bottom, `${name} leaves its room, ${where}`);
      assert.ok(Math.abs((Math.max(...heights) + Math.min(...heights)) / 2 - (top + bottom) / 2) < .12, `${name} is not midway down its room, ${where}`);
      // The border is where the strip is seen to turn over, in the part of the stage that shows.
      const [edge] = spot(state.fold, pose, border[0]);
      assert.ok(edge > left && edge < aspect, `${name}: the border is out of view, ${where}`);
      // The word has its room on the page's own side of the border, all of it in view.
      const [from, to] = [record.at, record.at + record.length].map(at => spot(state.fold, pose, at)[0]);
      assert.ok(from > left - .02 * aspect && to < aspect, `${name}: its word runs from ${from} to ${to}, ${where}`);
      assert.ok(fold.side === 'after' ? from > edge : to < edge, `${name}: its word lies across the border, ${where}`);
      assert.deepEqual([record.word, record.mark, record.side, record.mix], [fold.word, fold.mark, fold.side, 1]);
    }
  }
});

test('a place shows what a payment has done by then: checked up to the border, settled beyond it, matched back', () => {
  for (const side of ['before', 'on', 'after']) {
    const fold = FOLDS[places.find(name => FOLDS[name].side === side)], { heat, warm, cool, border, turned, quiet } = stand(fold, 1.6, [], false, { fade: .58, room: [.8, -1] });
    assert.ok(heat[0] < 0 && heat[1] === 0, 'the steel under the colour is bare and even');
    assert.deepEqual(warm, [border[0], WARM, 1], 'it is checked as far as the border');
    assert.deepEqual([cool[2], cool[3]], [COOL, side === 'before' ? 0 : 1], `${side}: settled`);
    assert.ok(cool[1] > border[0] + 5, 'what is settled is all of the far side');
    assert.ok(side === 'after' ? cool[0] < border[0] - 5 : cool[0] === border[0], `${side}: matched back`);
    assert.deepEqual([turned, quiet, border[1]], [1, 1, 1]);
  }
});

test('between the letter and a place the strip is never left pale', () => {
  const seat = { fade: .58, room: [.82, -1] }, shown = (from, to, t) => { const { warm, cool } = refold(from, to, t, emptyFold()); return [warm[2], cool[3]]; };
  const letter = { fold: FOLDS.products.profile, pose: place(FOLDS.products, 1.6, [], true), heat: FOLDS.products.heat };
  const on = stand(FOLDS['products-settlement'], 1.6, [], false, seat), before = stand(FOLDS['products-risk'], 1.6, [], false, seat);
  // What a payment has coloured comes in over the first half of the way from the letter, and
  // goes over the second half of the way back to it.
  assert.deepEqual(shown(letter, on, .25), [.5, .5]);
  assert.deepEqual(shown(letter, on, .5), [1, 1]);
  assert.deepEqual(shown(on, letter, .5), [1, 1]);
  assert.deepEqual(shown(on, letter, .75), [.5, .5]);
  assert.deepEqual(shown(on, letter, 1), [0, 0]);
  // From one place to another the colours go along with the border. What only one of the two
  // shows, the settled side past the border, goes over the second half like any other.
  assert.deepEqual(shown(on, before, .5), [1, 1]);
  assert.deepEqual(shown(on, before, .75), [1, .5]);
  assert.deepEqual(shown(before, on, .25), [1, .5]);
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

test('a side goes without its name only where there is no room for it', () => {
  const named = (name, aspect, height, seat) => {
    const set = {}, element = { style: { setProperty: (key, value) => { set[key] = value; } }, dataset: {}, toggleAttribute: (key, on) => { set[key] = on; } };
    nameSides(element, stand(FOLDS[name], aspect, [], false, seat), aspect, height, seat.fade);
    assert.equal(set['data-on'], true);
    return element.dataset.short;
  };
  const one = side => places.find(name => FOLDS[name].side === side);
  // Beside a page's text on a laptop and on a tablet lying down; on a phone's own stage.
  for (const [aspect, height, seat] of [[1440 / 780, 780, { fade: .58, room: [.82, -1] }], [1024 / 768, 768, { fade: .58, room: [.82, -1] }], [390 / 375, 375, {}]]) {
    assert.equal(named(one('before'), aspect, height, seat), 'after', 'India has no room next to the edge');
    assert.equal(named(one('on'), aspect, height, seat), '', 'on the border both sides are named');
    assert.equal(named(one('after'), aspect, height, seat), 'before');
  }
});

test('the S opens once into a level strip, and from there on only a payment moves', () => {
  for (const aspect of [.46, 1, 1.05, 1.6, 2.4]) {
    const tall = isTall(aspect);
    let last = null, level = -Infinity;
    for (let i = 0; i <= 2000; i++) {
      const state = pose(i / 2000, aspect, .2), points = trace(state.fold, state.pose).slice(0, row);
      if (last) {
        let furthest = 0;
        for (let k = 0; k < row; k += 4) if (Math.abs(points[k]) < aspect && Math.abs(points[k + 1]) < 1) furthest = Math.max(furthest, Math.hypot(points[k] - last.points[k], points[k + 1] - last.points[k + 1]));
        assert.ok(furthest < .15, `the strip jumps by ${furthest} at ${i / 2000}, aspect ${aspect}`);
        assert.ok(Math.abs(state.heat[0] - last.heat) < .02, `the colour jumps at ${i / 2000}, aspect ${aspect}`);
        assert.ok(state.flow >= last.flow, `the print runs back at ${i / 2000}`);
      }
      last = { points, heat: state.heat[0], flow: state.flow };
      const step = stepAt(i / 2000, tall);
      if (step !== -2) { assert.ok(step >= level, 'steps only ever advance'); level = step; }
    }
    assert.deepEqual([...pose(0, aspect).fold.bend], [...FOLDS.opening.profile.bend], 'it starts as the letter of the mark');
    // By the first step the strip lies level, turned over at the border, and keeps that shape
    // and its place. Only a tall screen slides it along, once, with the payment as it crosses.
    const shape = TURNED[tall ? 'close' : 'wide'], from = tall ? .26 : .25, first = pose(from, aspect, .2), still = ({ pose: { y, scale, pitch, yaw } }) => [y, scale, pitch, yaw];
    let x = first.pose.x;
    for (let p = from; p <= 1; p += .005) {
      const state = pose(p, aspect, .2);
      assert.ok(state.fold.bend.every(value => value === 0), `it bends at ${p}, aspect ${aspect}`);
      assert.deepEqual([...state.fold.roll], [...shape.roll], `the turn changes at ${p}, aspect ${aspect}`);
      assert.deepEqual(still(state), still(first), `the strip is moved at ${p}, aspect ${aspect}`);
      assert.ok(tall ? state.pose.x <= x && (state.pose.x === x || state.flow > 0) : state.pose.x === x, `it slides at ${p}, aspect ${aspect}`);
      x = state.pose.x;
      // The print is still until the payment crosses, and then has moved as far as the payment.
      if (p < .65) assert.equal(state.flow, 0, `the print moves by itself at ${p}`);
    }
    assert.ok(pose(.8, aspect).flow > 1.5 && pose(.8, aspect).flow === pose(1, aspect).flow, 'the payment crosses once');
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
    assert.ok(Math.abs(settled.cool[0] - settled.border[0]) < 1e-9 && Math.abs(settled.cool[1] - settled.border[0] - settled.flow) < 1e-9, 'what has crossed the border is settled, and no more');
    assert.ok(matched.cool[0] < matched.border[0] - .9 && Math.abs(matched.cool[1] - matched.border[0] - matched.flow) < 1e-9, 'the match runs back along the side the payment came from');
    assert.equal(matched.later, matched.cool[0], 'and that side is rewritten as far as the match has run');
    // Half way through a check the line of light is on the strip, between the edge and the border.
    const checking = pose(.52, aspect, .2);
    assert.ok(checking.scan[2] > .3 && checking.warm[0] < checking.border[0] && checking.warm[0] === checking.scan[0], 'the steel warms behind the line that checks it');
  }
});

test('each record lies where the screen shows it: an instruction before the border, a payment across it', () => {
  const keys = { instruction: 'instruction', preflight: 'preflight', settlement: 'payment', reconciliation: 'payment' };
  for (const aspect of [.46, .75, 1.05, 1.6, 2.4]) {
    const turn = TURN[isTall(aspect) ? 'close' : 'wide'];
    for (const step of STEPS) {
      const state = pose(restAt(step), aspect, .2), points = trace(state.fold, state.pose), border = state.border[0], { key, at, length, mix } = state.record;
      assert.equal(key, keys[step.key]);
      assert.ok(mix > .99, `${step.key} is cut in full, aspect ${aspect}`);
      assert.equal(state.turned, 1);
      assert.ok(Math.abs(border - BORDER) < turn / 2, 'the strip is seen to turn over at the border');
      // Which face the viewer sees at a place on the strip, and how squarely.
      const sees = place => {
        const i = Math.round(place / LENGTH * (SAMPLES - 1)) * 4, sight = [-points[i], -points[i + 1], EYE - points[i + 2]];
        return [0, 1, 2].reduce((sum, axis) => sum + points[row + i + axis] * sight[axis], 0) / Math.hypot(...sight);
      };
      for (const off of [.75, 1.3]) {
        assert.ok(sees(BORDER - off) > .45, `${step.key}: the upper face is not seen before the border, aspect ${aspect}`);
        assert.ok(sees(BORDER + off) < -.45, `${step.key}: the underside is not seen beyond the border, aspect ${aspect}`);
      }
      if (key === 'payment') assert.ok(at < BORDER - turn / 2 && at + length > BORDER + turn / 2, 'a payment that has crossed lies on both sides');
      else assert.ok(at + length <= BORDER - turn / 2, `${step.key} is written before the border`);
    }
    // The payment is cut before it crosses, and the print carries it exactly as far as it goes.
    const waiting = pose(.648, aspect, .2), crossed = pose(.79, aspect, .2);
    assert.equal(waiting.record.key, 'payment');
    assert.ok(waiting.record.mix > .99 && waiting.flow === 0);
    assert.ok(waiting.record.at + waiting.record.length < BORDER, 'it waits on the side it is funded from');
    assert.ok(Math.abs(crossed.record.at - waiting.record.at - crossed.flow) < 1e-9);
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

// Where the texts of the opening stand on nine real screens, in view units: each block of
// text as left, right, top, bottom. `band` is the height the names of the strip's sides need
// above it, and `header` where the menu ends. The last two are the lowest phones there are.
const screens = {
  '1440 × 900': { aspect: 1.6, clear: -.55, band: .062, header: .84, hero: [[-1.47,-.25,.73,-.41]], intro: [-1.46,-.32,.75,.26], nav: [[-1.46,.16,-.84,-.94],[.91,1.46,-.89,-.93]], steps: [
    [[-1.46,-.32,.75,.27],[-1.5,-.48,-.41,-.74]], [[-1.46,-.25,.75,.23],[-1.46,1.39,-.57,-.75]],
    [[-1.46,-.22,.75,.17],[-1.46,1.46,-.63,-.75]], [[-1.46,-.34,.75,.16],[-1.46,-.43,-.63,-.75]]] },
  '1920 × 1080': { aspect: 1.778, clear: -.47, band: .052, header: .87, hero: [[-1.43,-.21,.76,-.35]], intro: [-1.42,-.35,.78,.31], nav: [[-1.42,-.07,-.86,-.94],[.97,1.42,-.9,-.94]], steps: [
    [[-1.42,-.37,.77,.32],[-1.46,-.61,-.48,-.76]], [[-1.42,-.43,.77,.17],[-1.42,1.32,-.61,-.77]],
    [[-1.42,-.46,.77,.12],[-1.42,1.42,-.67,-.77]], [[-1.42,-.39,.77,.24],[-1.42,-.5,-.67,-.77]]] },
  '1366 × 768': { aspect: 1.779, clear: -.64, band: .073, header: .81, hero: [[-1.63,-.41,.7,-.29],[-1.56,-.45,-.42,-.48]], intro: [-1.62,-.35,.72,.17], nav: [[-1.62,.28,-.83,-.94],[.98,1.62,-.88,-.93]], steps: [
    [[-1.62,-.36,.72,.21],[-1.67,-.48,-.37,-.74]], [[-1.62,-.41,.72,.17],[-1.62,1.55,-.55,-.75]],
    [[-1.62,-.38,.72,.1],[-1.62,1.62,-.61,-.75]], [[-1.62,-.29,.72,.22],[-1.62,-.47,-.62,-.75]]] },
  '2560 × 1080': { aspect: 2.37, clear: -.47, band: .052, header: .87, hero: [[-1.43,-.21,.76,-.35]], intro: [-1.42,-.35,.78,.31], nav: [[-1.42,-.07,-.86,-.94],[.97,1.42,-.9,-.94]], steps: [
    [[-1.42,-.37,.77,.32],[-1.46,-.61,-.48,-.76]], [[-1.42,-.43,.77,.17],[-1.42,1.32,-.61,-.77]],
    [[-1.42,-.46,.77,.12],[-1.42,1.42,-.67,-.77]], [[-1.42,-.39,.77,.24],[-1.42,-.5,-.67,-.77]]] },
  '800 × 600': { aspect: 1.333, clear: -.67, band: .093, header: .79, hero: [[-1.22,.21,.67,-.19],[-1.13,.28,-.4,-.47]], intro: [-1.21,-.18,.7,.19], nav: [[-1.21,.29,-.79,-.93],[.4,1.21,-.86,-.92]], steps: [
    [[-1.21,1.19,.69,.07]], [[-1.21,1.19,.69,-.16]],
    [[-1.21,1.17,.69,.06]], [[-1.21,1.56,.69,.13]]] },
  '820 × 1180': { aspect: 0.695, clear: -.28, band: .047, header: .89, hero: [[-.64,.47,.78,-.21]], intro: [-.63,.13,.87,.61], nav: [[-.63,.63,-.88,-.95]], steps: [
    [[-.63,.19,.87,.52],[-.66,.11,-.65,-.87]], [[-.63,.29,.87,.49],[-.63,.37,-.69,-.87]],
    [[-.63,.32,.87,.44],[-.63,.63,-.78,-.87]], [[-.63,.17,.87,.44],[-.63,-.07,-.79,-.87]]] },
  '390 × 664': { aspect: 0.587, clear: -.67, band: .084, header: .81, hero: [[-.53,.5,.69,-.14],[-.53,.14,-.34,-.58]], intro: [-.53,.41,.77,.33], nav: [[-.53,.53,-.82,-.94]], steps: [
    [[-.53,.48,.77,.34],[-.58,.34,-.24,-.76]], [[-.53,.52,.77,.23],[-.53,.31,-.44,-.76]],
    [[-.53,.37,.77,.17],[-.53,.52,-.62,-.76]], [[-.53,.46,.77,.23],[-.53,.39,-.63,-.77]]] },
  '375 × 553': { aspect: 0.678, clear: -.91, band: .101, header: .77, hero: [[-.61,.51,.66,-.27],[-.61,.19,-.51,-.8]], intro: [-.61,.52,.73,.2], nav: [[-.61,.61,-.78,-.93]], steps: [
    [[-.61,.6,.73,.22],[-.67,.43,-.3,-.89]], [[-.61,.56,.73,.09],[-.61,.4,-.33,-.71]],
    [[-.61,.44,.73,.01],[-.61,.3,-.47,-.72]], [[-.61,.58,.73,.08],[-.61,.49,-.56,-.72]]] },
  '320 × 568': { aspect: 0.563, clear: -.89, band: .099, header: .77, hero: [[-.5,.48,.66,-.27],[-.49,.28,-.5,-.78]], intro: [-.49,.48,.73,.22], nav: [[-.49,.49,-.79,-.93]], steps: [
    [[-.49,.43,.73,.19],[-.56,.46,-.32,-.89]], [[-.49,.48,.73,.14],[-.49,.48,-.35,-.72]],
    [[-.49,.39,.73,-.02],[-.49,.39,-.49,-.73]], [[-.49,.45,.73,.11],[-.49,.44,-.58,-.73]]] },
};

test('a strip drawn across the page stays inside its canvas, however wide the window', () => {
  const { bend, roll } = FOLDS.corridor.profile;
  for (const options of [{}, { spread: .5, most: 2.5, headroom: .2 }]) for (const aspect of [1.6, 2.5, 4, 5.7, 7.7, 11.4]) {
    const { pose, wave } = frameStrip(aspect, options);
    const heights = outline({ bend: bend.map(value => value * wave), roll }, pose, [-1, 0, 1], 2).filter(([x]) => Math.abs(x) < aspect).map(([, y]) => y);
    assert.ok(Math.max(...heights) < 1 - 2 * (options.headroom ?? 0) && Math.min(...heights) > -1, `cut off at ${aspect}: ${Math.min(...heights)}…${Math.max(...heights)}`);
    assert.ok(wave > .2, `flat at ${aspect}`);
  }
});

test('the strip finds one place clear of every text of the story, and keeps clear of each text while it is showing', () => {
  const box = ([left, right, top, bottom]) => ({ left, right, top, bottom });
  for (const [name, screen] of Object.entries(screens)) {
    const { aspect, clear } = screen, tall = isTall(aspect), hero = screen.hero.map(box), nav = screen.nav.map(box), steps = screen.steps.map(texts => texts.map(box)), intro = [box(screen.intro)];
    const fits = { hero: tall ? 0 : fitHero(aspect, clear, hero) };
    // The strip does not move between the steps, so it is fitted once, to all their texts.
    fits.story = fitStory(aspect, [{ left: -aspect, right: aspect, top: 2, bottom: screen.header }, ...steps.flat(), ...nav], screen.band);
    assert.ok(fits.story, `${name}: the story has no room on the strip`);
    assert.ok(fits.story.scale > .8, `${name}: the strip is ${fits.story.scale} of its size`);
    // Only the lowest phones have no room for the names of the sides as well.
    assert.equal(fits.story.named, !['375 × 553', '320 × 568'].includes(name), `${name}: named`);
    const rests = STEPS.map(step => pose(restAt(step), aspect, clear, fits).pose);
    for (const rest of rests) assert.deepEqual([rest.y, rest.scale], [rests[0].y, rests[0].scale], `${name}: the strip moves between the steps`);
    const texts = [intro, ...steps], shows = texts.map((boxes, i) => showing(i - 1, aspect, clear, fits, boxes)), seen = texts.map(() => 0), whole = texts.map(() => 0);
    for (let progress = 0; progress <= 1; progress += .005) {
      const at = stepAt(progress, tall) + 1, on = at >= 0 && progress >= shows[at][0] && progress <= shows[at][1];
      if (at > 0) whole[at]++;
      if (on) seen[at]++;
      const state = pose(progress, aspect, clear, fits), points = outline(state.fold, state.pose, [-1, -.5, 0, .5, 1], 3);
      const covered = [...progress ? [] : hero, ...on ? texts[at] : [], ...at > 0 ? nav : []].find(({ left, right, top, bottom }) => points.some(([x, y]) => x > left && x < right && y > bottom && y < top));
      assert.ok(!covered, `${name}: the strip covers ${JSON.stringify(covered)} at ${progress.toFixed(3)}`);
    }
    // The strip leaves every text long enough to read it: a step keeps most of its share of the scroll.
    assert.ok(seen[0] >= 7, `${name}: the line before the first step shows for ${seen[0] / 2}% of the scroll`);
    for (let i = 1; i < seen.length; i++) assert.ok(seen[i] / whole[i] > .9, `${name}: ${STEPS[i - 1].key} shows for ${seen[i]} of ${whole[i]} positions`);
  }
  // Where no place is clear the story is not told on the strip at all: a text is never covered.
  assert.equal(fitStory(.6, [{ left: -.6, right: .6, top: 1, bottom: -.1 }, { left: -.6, right: .6, top: -.2, bottom: -1 }], .1), null);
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

function harness({ reduced = false, ...options } = {}) {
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
  const run = createRun({ target: {}, view, page, still, draw(time) { drawn.push(time); return false; }, ...options });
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
  const { run, handlers, page, tick } = harness();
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
