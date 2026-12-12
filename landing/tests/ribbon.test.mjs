import test from 'node:test';
import assert from 'node:assert/strict';
import { access, readFile, readdir } from 'node:fs/promises';
import { pages } from '../content/pages.mjs';
import { foldName, stills } from '../scripts/shell.mjs';
import { initialSettlements } from '../public/app/data.js';
import { engraving, ink } from '../public/ribbon/engrave.js';
import { EYE, LENGTH, SAMPLES, blend, facing, trace } from '../public/ribbon/fold.js';
import { FOLDS, outline, place, refold } from '../public/ribbon/folds.js';
import { createRun } from '../public/ribbon/run.js';
import { pack, through, unpack } from '../public/ribbon/stage.js';
import { ROOM, SOFT, bake, mapped, studio } from '../public/ribbon/studio.js';
import { frameStrip } from '../public/ribbon/turn.js';
import { STEPS, fitHero, fitStep, isTall, pose, restAt, showing, stepAt } from '../public/ribbon/script.js';

const site = new URL('../public/', import.meta.url);
const inner = pages.map(page => foldName(page.path));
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

test('every page has a fold of its own, drawn live and kept as a still', async () => {
  for (const name of inner) assert.ok(FOLDS[name], `${name} has no fold`);
  for (const [i, a] of inner.entries()) for (const b of inner.slice(0, i)) {
    let difference = 0;
    for (let k = 0; k < SAMPLES; k++) difference += (FOLDS[a].profile.bend[k] - FOLDS[b].profile.bend[k]) ** 2 + (FOLDS[a].profile.roll[k] - FOLDS[b].profile.roll[k]) ** 2;
    assert.ok(Math.sqrt(difference / SAMPLES) > .1, `${a} and ${b} are the same fold`);
  }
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

test('a fold never lies over the text beside it, and never takes its bends out of the window to avoid it', () => {
  // The first two views are those of an upright tablet and of a phone held sideways.
  for (const name of inner) for (const aspect of [1.05, 1.2, 1.35, 1.6, 2.2]) {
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

test('the opening is one unbroken movement from the S to the settled S', () => {
  for (const aspect of [.46, 1, 1.05, 1.6, 2.4]) {
    let last = null, level = -Infinity;
    for (let i = 0; i <= 2000; i++) {
      const state = pose(i / 2000, aspect, .2), points = trace(state.fold, state.pose).slice(0, row);
      if (last) {
        let furthest = 0;
        for (let k = 0; k < row; k += 4) if (Math.abs(points[k]) < aspect && Math.abs(points[k + 1]) < 1) furthest = Math.max(furthest, Math.hypot(points[k] - last.points[k], points[k + 1] - last.points[k + 1]));
        assert.ok(furthest < .15, `the strip jumps by ${furthest} at ${i / 2000}, aspect ${aspect}`);
        assert.ok(Math.abs(state.heat[0] - last.heat) < .02, `the colour jumps at ${i / 2000}, aspect ${aspect}`);
      }
      last = { points, heat: state.heat[0] };
      const step = stepAt(i / 2000, isTall(aspect));
      if (step !== -2) { assert.ok(step >= level, 'steps only ever advance'); level = step; }
    }
    const first = pose(0, aspect, .2), end = pose(1, aspect, .2);
    for (const at of [0, 1]) assert.deepEqual([...pose(at, aspect).fold.bend], [...FOLDS.opening.profile.bend], 'it starts and ends as the letter of the mark');
    assert.ok(first.heat[0] < .5 && end.heat[0] > .9, 'it starts settling and ends settled');
  }
});

test('each step shows its lettering face on, and the settlement step shows the other side', () => {
  for (const aspect of [.46, .75, 1.05, 1.6, 2.4]) for (const step of STEPS) {
    const state = pose(restAt(step), aspect, .2), points = trace(state.fold, state.pose);
    assert.equal(state.record.key, step.key);
    assert.ok(state.record.mix > .99, `${step.key} is cut in full, aspect ${aspect}`);
    const i = Math.round((state.record.at + state.record.length / 2) / LENGTH * (SAMPLES - 1)) * 4;
    const sight = [-points[i], -points[i + 1], EYE - points[i + 2]], far = Math.hypot(...sight);
    const facing = [0, 1, 2].reduce((sum, axis) => sum + points[row + i + axis] * sight[axis], 0) / far;
    assert.ok(Math.abs(facing) > .45, `${step.key} is seen edge on, aspect ${aspect}`);
    assert.equal(state.turned, step.key === 'settlement' ? 1 : 0);
    if (step.key !== 'reconciliation') assert.equal(facing < 0, step.key === 'settlement', `${step.key} shows the wrong side, aspect ${aspect}`);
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

// Where the texts of the opening stand on eight real screens, in view units: each block of
// text as left, right, top, bottom.
const screens = {
  '1440 × 900': { aspect: 1.6, clear: -.49, hero: [[-1.46, -.25, .74, -.05], [-1.46, -.38, -.07, -.35]], intro: [-1.46, -.31, .75, .25], nav: [[-1.46, .17, -.84, -.94], [.91, 1.46, -.89, -.94]], steps: [
    [[-1.46, -.31, .75, .26], [-1.46, -.62, -.48, -.75]], [[-1.46, -.25, .75, .23], [-1.46, 1.4, -.57, -.75]],
    [[-1.46, -.21, .75, .17], [-1.46, 1.46, -.63, -.75]], [[-1.46, -.34, .75, .26], [-1.46, -.52, .2, .07], [-1.46, -.95, .03, -.03]]] },
  '1920 × 1080': { aspect: 1.778, clear: -.42, hero: [[-1.43, -.22, .77, -.03], [-1.43, -.41, -.05, -.3]], intro: [-1.43, -.34, .78, .31], nav: [[-1.43, -.07, -.85, -.95], [.96, 1.43, -.9, -.94]], steps: [
    [[-1.43, -.36, .78, .32], [-1.43, -.67, -.54, -.77]], [[-1.43, -.43, .78, .17], [-1.43, 1.32, -.61, -.77]],
    [[-1.43, -.45, .78, .11], [-1.43, 1.43, -.66, -.77]], [[-1.43, -.38, .78, .32], [-1.43, -.57, .27, .16], [-1.43, -1, .12, .07]]] },
  '1366 × 768': { aspect: 1.779, clear: -.57, hero: [[-1.63, -.42, .72, -.08], [-1.63, -.42, -.1, -.41]], intro: [-1.63, -.35, .73, .17], nav: [[-1.63, .28, -.82, -.95], [.98, 1.63, -.88, -.94]], steps: [
    [[-1.63, -.35, .73, .21], [-1.63, -.69, -.44, -.75]], [[-1.63, -.41, .73, .16], [-1.63, 1.56, -.54, -.75]],
    [[-1.63, -.37, .73, .1], [-1.63, 1.63, -.61, -.75]], [[-1.63, -.29, .73, .34], [-1.63, -.57, .26, .12], [-1.63, -1.03, .07, 0]]] },
  '2560 × 1080': { aspect: 2.37, clear: -.42, hero: [[-1.43, -.22, .77, -.03], [-1.43, -.41, -.05, -.3]], intro: [-1.43, -.34, .78, .31], nav: [[-1.43, -.07, -.85, -.95], [.96, 1.43, -.9, -.94]], steps: [
    [[-1.43, -.36, .78, .32], [-1.43, -.67, -.54, -.77]], [[-1.43, -.43, .78, .17], [-1.43, 1.32, -.61, -.77]],
    [[-1.43, -.45, .78, .11], [-1.43, 1.43, -.66, -.77]], [[-1.43, -.38, .78, .32], [-1.43, -.57, .27, .16], [-1.43, -1, .12, .07]]] },
  '800 × 600': { aspect: 1.333, clear: -.57, hero: [[-1.22, -.18, .69, 0], [-1.22, .28, -.03, -.38]], intro: [-1.22, -.17, .7, .19], nav: [[-1.22, .3, -.78, -.94], [.39, 1.22, -.86, -.93]], steps: [
    [[-1.22, 0, .7, .18], [.29, 1.19, .65, .25]], [[-1.22, -.05, .7, .06], [.29, 1.2, .66, -.16]],
    [[-1.22, .08, .7, .06], [.29, 1.17, .66, .23]], [[-1.22, .08, .7, .28], [-1.22, .09, .19, .01], [-1.22, -.46, -.06, -.14]]] },
  '820 × 1180': { aspect: .695, clear: -.23, hero: [[-.64, .47, .79, .06], [-.64, .13, .05, -.17]], intro: [-.64, .14, .88, .61], nav: [[-.64, .64, -.87, -.95]], steps: [
    [[-.64, .19, .88, .51], [-.64, -.03, -.7, -.87]], [[-.64, .3, .88, .48], [-.64, .38, -.69, -.87]],
    [[-.64, .32, .88, .44], [-.64, .64, -.78, -.88]], [[-.64, .18, .88, .51], [-.64, -.07, .48, .4], [-.64, -.25, .36, .32]]] },
  '390 × 664': { aspect: .587, clear: -.59, hero: [[-.53, .48, .71, .04], [-.53, .51, .01, -.5]], intro: [-.53, .41, .78, .33], nav: [[-.53, .53, -.81, -.94]], steps: [
    [[-.53, .48, .78, .34], [-.53, .34, -.4, -.77]], [[-.53, .53, .78, .23], [-.53, .31, -.44, -.77]],
    [[-.53, .37, .78, .16], [-.53, .53, -.61, -.77]], [[-.53, .47, .78, .36], [-.53, .39, .31, .16], [-.53, .15, .1, .02]]] },
  '320 × 568': { aspect: .563, clear: -.79, hero: [[-.5, .47, .67, .03], [-.5, .39, 0, -.69]], intro: [-.5, .48, .74, .22], nav: [[-.5, .5, -.79, -.93]], steps: [
    [[-.5, .44, .73, .16], [-.5, .46, -.3, -.73]], [[-.5, .48, .73, .11], [-.5, .49, -.34, -.73]],
    [[-.5, .32, .73, -.15], [-.5, .4, -.48, -.73]], [[-.5, .43, .73, .16], [-.5, .44, .09, -.07], [-.5, .3, -.15, -.23]]] },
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

test('the strip keeps clear of the hero copy, and of every text of the story while it is showing', () => {
  const box = ([left, right, top, bottom]) => ({ left, right, top, bottom });
  for (const [name, screen] of Object.entries(screens)) {
    const { aspect, clear } = screen, tall = isTall(aspect), hero = screen.hero.map(box), nav = screen.nav.map(box), steps = screen.steps.map(texts => texts.map(box)), intro = [box(screen.intro)];
    const fits = { hero: tall ? 0 : fitHero(aspect, clear, hero) };
    STEPS.forEach((step, i) => { fits[step.key] = fitStep(step, aspect, [...steps[i], ...nav]); });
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
    for (let i = 1; i < seen.length; i++) assert.ok(seen[i] / whole[i] > .75, `${name}: ${STEPS[i - 1].key} shows for ${seen[i]} of ${whole[i]} positions`);
  }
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
