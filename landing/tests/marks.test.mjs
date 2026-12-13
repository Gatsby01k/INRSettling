import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { pages } from '../content/pages.mjs';
import { SIGNS } from '../content/marks.mjs';
import { COINS, HEAT, MARKS, coin, heatGradient, mark } from '../public/marks.js';
import { HEAT as STRIP_HEAT, printLength } from '../public/ribbon/metal.js';
import { PRINT } from '../public/ribbon/surface.js';
import { rupeesInWords, scales } from '../public/ribbon/stage.js';
import { clocks, currencies } from '../public/settlement-planner.js';

const site = new URL('../public/', import.meta.url);
const read = name => readFile(new URL(name, site), 'utf8');
const files = ['index.html', '404.html', ...pages.map(page => page.path.slice(1) + '/index.html')];
const documents = new Map(await Promise.all(files.map(async name => [name, await read(name)])));
const [system, metal, surface, opening, market] = await Promise.all(['system.css', 'ribbon/metal.js', 'ribbon/surface.js', 'ribbon/opening.js', 'market.js'].map(read));
const home = documents.get('index.html');

test('every mark is a few strokes of ink and one length of strip', () => {
  const drawn = /^M[\d\s.,MLHVCSQTAZmlhvcsqtaz-]+$/;
  assert.ok(Object.keys(MARKS).length >= 40);
  for (const [name, { ink, fill, strip, ...other }] of Object.entries(MARKS)) {
    assert.match(name, /^[a-z]+$/, name);
    assert.deepEqual(other, {}, `${name} is ink, fill and strip only`);
    assert.match(ink, drawn, name);
    if (fill !== undefined) assert.match(fill, /Z$/, `${name}: a fill is closed`);
    // One closed shape, so it can be laid in one piece and filled with one gradient.
    assert.match(strip, drawn, name);
    assert.equal(strip.match(/M/gi).length, 1, `${name} has one length of strip`);
    assert.match(strip, /Z$/, name);
    const svg = mark(name, 'large');
    assert.ok(svg.startsWith(`<svg class="mark large" data-mark="${name}" viewBox="0 0 32 32" aria-hidden="true" focusable="false">`), name);
    assert.ok(svg.includes(`<path class="mark-ink" pathLength="1" d="${ink}"/>`), `${name} can be drawn on`);
    assert.ok(svg.includes(`<path class="mark-strip" fill="url(#strip-heat) currentColor" d="${strip}"/>`), `${name} falls back to ink where the gradient cannot be reached`);
  }
  assert.throws(() => mark('nothing'), RangeError);
});

test('there is a coin for every currency a corridor is planned in, and only the rupee is in colour', () => {
  for (const code of ['INR', ...Object.keys(currencies)]) {
    const [sign, digital] = COINS[code] ?? [];
    assert.ok(sign, code);
    const svg = coin(code);
    assert.ok(svg.startsWith(`<svg class="mark coin" data-coin="${code}"`), code);
    // A digital currency has six sides.
    assert.equal(svg.includes('M16 2.6l11.6 6.7'), Boolean(digital), code);
    assert.equal(svg.includes('mark-strip'), code === 'INR', code);
    assert.equal(svg.includes('<text class="coin-sign'), code !== 'INR', code);
  }
  assert.ok(coin('INR').includes(MARKS.rupee.ink), 'the rupee in its coin is the site’s own drawing');
  assert.deepEqual([COINS.USDT[1], COINS.USDC[1], COINS.USD[1], COINS.INR[1]], [true, true, undefined, undefined]);
  assert.throws(() => coin('XYZ'), RangeError);
});

test('the strip of a mark has the colours of the strip, and every page carries them once', () => {
  assert.deepEqual(HEAT, STRIP_HEAT);
  const css = system.match(/--heat: linear-gradient\(90deg, ([^;]+)\);/)[1].split(', ').map(stop => stop.split(' ')[0]);
  assert.deepEqual(HEAT.map(([, colour]) => colour), css);
  for (const [name, html] of documents) {
    assert.equal(html.split('id="strip-heat"').length - 1, 1, name);
    assert.ok(html.includes(heatGradient), name);
    // It sits in the header's wordmark, which is never hidden while a page is on screen.
    assert.ok(html.indexOf('id="strip-heat"') < html.indexOf('</header>'), name);
  }
});

test('whatever a page names in a flow, a model, a sheet or a route has its mark', () => {
  for (const [title, name] of Object.entries(SIGNS)) assert.ok(MARKS[name], `${title} is signed ${name}`);
  for (const page of pages) {
    const html = documents.get(page.path.slice(1) + '/index.html');
    const named = [...(page.form ? [] : page.flow ?? []), ...(page.operatingSteps ?? []).map(([title]) => title), ...(page.routes ?? []).flatMap(route => route.stages.map(([title]) => title)),
      ...(page.form ? [] : page.sheet?.rows ?? []).map(([name]) => name)];
    for (const title of named) {
      assert.ok(SIGNS[title], `${page.path} names “${title}”, which has no mark`);
      assert.ok(html.includes(`data-mark="${SIGNS[title]}"`), `${page.path}: ${title}`);
    }
    // A list of steps and a pair of cards written out in a page's own words are signed too.
    for (const [, title] of (page.body ?? '').matchAll(/(?:<li>|<article>|<a class="pair-link"[^>]*>)<h3>(.*?)<\/h3>/g)) {
      assert.ok(SIGNS[title], `${page.path} lists “${title}”, which has no mark`);
      assert.ok(html.includes(`${mark(SIGNS[title])}<h3>${title}</h3>`), `${page.path}: ${title}`);
    }
  }
  // No heading of a step, a card or a flow is left without one on any built page.
  for (const [name, html] of documents) {
    assert.doesNotMatch(html, /(?:<li[^>]*>|<article[^>]*>|<a class="pair-link"[^>]*>)<h3>/, name);
    for (const [, flow] of html.matchAll(/<ol class="bars[^>]*>(.*?)<\/ol>/gs)) assert.doesNotMatch(flow, /<li>(?!<svg class="mark")/, name);
  }
});

test('the marks written into a page are the drawings themselves', () => {
  let marks = 0, coins = 0;
  for (const [name, html] of documents) {
    for (const [all, extra, sign] of html.matchAll(/<svg class="mark(?: ([^"]*))?" data-mark="([a-z]+)"[^>]*>[\s\S]*?<\/svg>/g)) { assert.equal(all, mark(sign, extra), `${name}: ${sign}`); marks++; }
    for (const [all, extra, code] of html.matchAll(/<svg class="mark coin(?: ([^"]*))?" data-coin="([A-Z]+)"[^>]*>[\s\S]*?<\/svg>/g)) { assert.equal(all, coin(code, extra), `${name}: ${code}`); coins++; }
    // A mark is an ornament beside words that already say it.
    assert.doesNotMatch(html, /<svg class="mark[^>]*(?<!aria-hidden="true" focusable="false")>/, name);
  }
  assert.ok(marks > 150, `${marks} marks`);
  assert.ok(coins >= 10, `${coins} coins`);
});

test('the homepage opens on the marks its script would draw', () => {
  // The first role, as written into the page, is the first the script holds.
  const first = market.slice(market.indexOf('psps: {'), market.indexOf('merchants: {'));
  const role = first.match(/mark: '(\w+)'/)[1], steps = [...first.matchAll(/', '(\w+)'\]/g)].map(([, name]) => name);
  assert.equal(steps.length, 3);
  assert.ok(home.includes(`<span class="role-mark" id="scenario-mark">${mark(role)}</span>`));
  const panel = home.slice(home.indexOf('id="scenario-steps"'), home.indexOf('id="scenario-contact"'));
  assert.deepEqual([...panel.matchAll(/data-mark="(\w+)"/g)].map(([, name]) => name), steps);
  // Every capability, every check and every call has one; every currency has its coin.
  const count = (from, to, pattern) => [...home.slice(home.indexOf(from), home.indexOf(to)).matchAll(pattern)].length;
  assert.equal(count('class="register"', 'class="corridor"', /<(?:button|a)[^>]*><svg class="mark" data-mark=/g), 6);
  assert.equal(count('class="calls"', 'class="integration-links"', /<li><svg class="mark" data-mark=/g), 5);
  assert.equal(count('class="sheet-rows"', 'class="sheet-foot"', /<dt><svg class="mark" data-mark=/g), 4);
  for (const code of Object.keys(currencies)) assert.ok(home.includes(`value="${code}"${code === 'USDC' ? ' checked' : ''}><span>${coin(code)}${code}</span>`), code);
  assert.ok(home.includes(`<i class="leg-coin" id="plan-destination-coin">${coin('INR')}</i>`));
});

test('an amount is spelt as an Indian cheque spells it, and counted on both scales', () => {
  const spelt = { 0: 'zero', 1: 'one', 19: 'nineteen', 20: 'twenty', 99: 'ninety-nine', 105: 'one hundred five', 1000: 'one thousand', 12345: 'twelve thousand three hundred forty-five',
    100000: 'one lakh', 1250000: 'twelve lakh fifty thousand', 10000000: 'one crore', 25000000: 'two crore fifty lakh',
    999999999: 'ninety-nine crore ninety-nine lakh ninety-nine thousand nine hundred ninety-nine', 1000000000: 'one hundred crore' };
  for (const [value, words] of Object.entries(spelt)) assert.equal(rupeesInWords(Number(value)), `Rupees ${words} only`);
  assert.equal(rupeesInWords(1250000.75), 'Rupees twelve lakh fifty thousand only', 'paise are not spelt');
  assert.equal(scales(99999), '', 'below a lakh the figure says it all');
  assert.equal(scales(100000), '1 lakh · 100 thousand');
  assert.equal(scales(1250000), '12.5 lakh · 1.25 million');
  assert.equal(scales(10000000), '1 crore · 10 million');
  assert.equal(scales(1000000000), '100 crore · 1 billion');
  // A figure that had to be shortened says so, and is never rounded up past the amount.
  assert.equal(scales(1234567), '≈ 12.34 lakh · ≈ 1.23 million');
  assert.equal(scales(999999999), '≈ 99.99 crore · ≈ 999.99 million');
  // What the page says before the script runs is what the script would say.
  assert.ok(home.includes(`<span data-story-words>${rupeesInWords(1250000)}</span> <span data-story-scale>${scales(1250000)}</span>`));
  assert.ok(home.includes(`data-story-words>${rupeesInWords(1250000)}</span></p><p>Confirm`), 'the sample record spells the same amount');
  // The strip carries the figure itself on both sides of the border: grouped as the world
  // groups it where it is funded, and in lakh where it is delivered.
  assert.match(opening, /const world = amount => new Intl\.NumberFormat\('en-US', \{ maximumFractionDigits: 2 \}\)\.format\(amount\);/);
  assert.match(opening, /const india = rupees\(value\)\.slice\(1\), abroad = world\(value\)/);
  assert.match(opening, /front: \[[^\n]*amount\(abroad, [.\d]+\)[^\n]*\n\s+back: \[amount\(india, [.\d]+\)/, 'and only the commas differ');
});

test('each side of a corridor tells its own time, and India is half an hour off the rest', () => {
  const winter = new Date('2026-12-12T09:14:00Z'), summer = new Date('2026-07-01T09:14:00Z');
  assert.deepEqual(clocks('USD', 'INR', winter), { funding: 'New York 04:14', delivery: 'India 14:44 IST', gap: 'India is 10 h 30 min ahead of New York' });
  assert.equal(clocks('USD', 'INR', summer).gap, 'India is 9 h 30 min ahead of New York', 'daylight saving is the other side’s');
  assert.equal(clocks('EUR', 'INR', winter).gap, 'India is 4 h 30 min ahead of Frankfurt');
  assert.equal(clocks('AED', 'INR', winter).gap, 'India is 1 h 30 min ahead of Dubai');
  assert.equal(clocks('SGD', 'INR', winter).gap, 'India is 2 h 30 min behind Singapore');
  // A digital currency has no home market, so its clock is UTC.
  for (const code of ['USDT', 'USDC']) assert.deepEqual(clocks(code, 'INR', winter), { funding: 'UTC 09:14', delivery: 'India 14:44 IST', gap: 'India is 5 h 30 min ahead of UTC' });
  // Out of India the legs change places and the difference does not.
  assert.deepEqual(clocks('INR', 'USD', winter), { funding: 'India 14:44 IST', delivery: 'New York 04:14', gap: 'India is 10 h 30 min ahead of New York' });
  for (const code of Object.keys(currencies)) assert.match(clocks(code, 'INR', winter).gap, /^India is \d+ h 30 min (ahead of|behind) /, code);
});

test('the strip is lettered in the currencies of the world on one side of the border and in rupees on the other', () => {
  // The print holds both letterings; the shader chooses between them where the colour turns.
  const funded = surface.match(/const FUNDED = \[([^\]]+)\]/)[1].split(', ').map(code => code.slice(1, -1));
  assert.deepEqual([...funded].sort(), Object.keys(currencies).sort(), 'the coins on the strip are the currencies of the planner');
  for (const code of funded) assert.ok(COINS[code], code);
  assert.match(surface, /const funded = lettered\(FUNDED\), delivered = lettered\(FUNDED\.map\(\(\) => 'INR'\)\)/);
  assert.match(surface, /data\[i\] = funded\[i\]; data\[i \+ 3\] = delivered\[i\]/);
  assert.match(metal, /float lettered\(vec4 ink, float side\)\{ return mix\(ink\.r,ink\.a,side\); \}/);
  assert.match(metal, /float along=uBorder\.y\*\(vS\.x-uBorder\.x\)\+\(vS\.y-\.5\)\*\.16/, 'the lettering changes sides at the border, wherever the strip turns over');
  assert.match(metal, /side=mix\(1\.-past,past,front\?uTrade\.x:uTrade\.y\)/, 'and a payment out of India is lettered the other way round');
  // The upload keeps the alpha channel as it was painted.
  assert.doesNotMatch(metal, /UNPACK_PREMULTIPLY_ALPHA_WEBGL, ?(true|1)/);
  // The rupee on the metal is the drawing on the page, not a letter of a typeface.
  assert.match(surface, /new Path2D\(MARKS\.rupee\.ink\)/);
});

test('beside a record a coin is there whole or not at all, and a still keeps the border clear of every coin', async () => {
  // The shader knows where the print's coins stand from the print itself.
  assert.equal(PRINT.coins, 6);
  assert.ok(PRINT.field > .4 && PRINT.field < .5, 'a coin and its code take under half of the coin’s share of the print');
  assert.ok(metal.includes('float cell=at.x*${PRINT.coins.toFixed(1)}, own=step(fract(cell),${PRINT.field.toFixed(4)})'));
  assert.match(metal, /float gone=max\(uTrade\.z,uRecord\.z\*smoothstep\(-lead-half_,-\.8\*lead-half_,mid\)\*smoothstep\(1\.\+lead\+half_,1\.\+\.8\*lead\+half_,mid\)\)/);
  assert.match(metal, /away=mix\(cleared,gone\*band,own\)/);
  assert.match(metal, /etch\*=1\.-away; rise\*=1\.-away; border\*=1\.-held;/);
  // One length of print is 32 strip widths to 3, and the uniform is set from the same sum.
  assert.equal(printLength(.5), 16 / 3);
  assert.match(metal, /gl\.uniform1f\(u\.uTile, printLength\(width\)\)/);
  // The stills are drawn with the border on the dotted route between two coins: half a pitch
  // from the start of a coin's field is past its code on the upper face and the underside alike.
  const tool = await readFile(new URL('../scripts/render-folds.mjs', import.meta.url), 'utf8');
  assert.match(tool, /return border - \(Math\.round\(\(border - \.4\) \/ pitch - \.5\) \+ \.5\) \* pitch;/);
  assert.ok(PRINT.field < .5 - .03 && 1 - PRINT.field > .5 + .03, 'half a pitch along is clear of the field on either face, slant included');
});
