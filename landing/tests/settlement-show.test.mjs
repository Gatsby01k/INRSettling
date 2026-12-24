import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { BEATS } from '../public/settlement-tour.js';
import { isUpright, moment, picture, places, stations } from '../public/ribbon/tour.js';
import { seenAt } from '../public/ribbon/camera.js';
import { SAMPLES, trace } from '../public/ribbon/fold.js';

const site = new URL('../public/', import.meta.url);
const read = name => readFile(new URL(name, site), 'utf8');
const [home, css, script, receipt, tour] = await Promise.all(['index.html', 'home.css', 'settlement-tour.js', 'sample-receipt.js', 'ribbon/tour.js'].map(read));
const dialog = home.slice(home.indexOf('<dialog data-nosnippet id="tour-dialog"'), home.indexOf('</dialog>', home.indexOf('id="tour-dialog"')));

test('"See a settlement" plays one payment by itself, held at the border until its invoice comes', () => {
  const order = ['drop', 'write', 'check', 'hold', 'attach', 'ready', 'cross', 'match'];
  for (const [i, name] of order.entries()) {
    const [from, to] = BEATS[name];
    assert.ok(from < to, name);
    if (i) assert.ok(from >= BEATS[order[i - 1]][0], `${name} comes after ${order[i - 1]}`);
  }
  assert.equal(BEATS.hold[1], BEATS.attach[0], 'the payment is held until the invoice is attached');
  assert.ok(BEATS.cross[0] >= BEATS.ready[1], 'and crosses only once the checks are met again');
  assert.ok(BEATS.end <= 15, 'the whole show is over in fifteen seconds');
  // It can always be skipped to its end, which stands still for reduced motion.
  assert.match(dialog, /id="tour-skip"[^>]*>Skip to the end</);
  assert.match(script, /if \(reduced\.matches\) return finish\(true\)/);
});

test('the show reads as a real record and says nothing it cannot promise', () => {
  assert.match(dialog, /Held at preflight\.<\/strong> The supplier invoice is missing, so nothing is funded\. No funds have moved\./);
  const words = dialog.replace(/<[^>]+>/g, ' ');
  assert.doesNotMatch(words, /\b(demo|simulation|simulated|sample|illustrative)\b/i, 'no label calls it a demonstration');
  assert.doesNotMatch(words, /\b(rate|fee|fees|instant|instantly|guaranteed|minutes?|hours?|seconds?)\b|%/i, 'no rate, fee or delivery time');
  // The settlement's number and status stand beside its name, as the workspace shows them.
  assert.match(dialog, /<p class="show-note"><span>STL-10482<\/span> <b data-status>Instructed<\/b><\/p>/);
  for (const status of ['In preflight', 'Held', 'Ready to settle', 'Settling', 'Reconciling', 'Settled']) assert.ok(script.includes(`'${status}'`), status);
  // What the script looks for is all on the page.
  for (const selector of ['id="tour-amount"', 'id="tour-skip"', 'id="demo-replay"', 'id="demo-receipt"', 'id="tour-next"', 'id="demo-announcement"', 'data-border', 'class="show-legs"', 'class="show-stage"', 'class="invoice-paper"', 'class="stamp"', 'data-amount-words', 'data-invoice-note', 'data-status'])
    assert.ok(dialog.includes(selector), selector);
  for (const leg of ['abroad', 'border', 'india']) assert.ok(dialog.includes(`data-leg="${leg}"`), leg);
  for (const check of ['beneficiary', 'purpose', 'route', 'invoice']) assert.ok(dialog.includes(`data-check="${check}"`), check);
  for (const row of ['amount', 'words', 'beneficiary', 'purpose', 'funding', 'funded', 'delivered', 'reference', 'matched']) assert.ok(dialog.includes(`data-row="${row}"`), row);
  // Every class the dialog names is styled.
  for (const name of new Set([...dialog.matchAll(/class="([^"]+)"/g)].flatMap(match => match[1].split(/\s+/))))
    assert.ok(new RegExp(`\\.${name}\\b`).test(css) || ['modal', 'icon', 'icon-button', 'modal-close', 'modal-logo', 'text-link', 'button', 'night', 'place', 'fold-still', 'sr-only'].includes(name), `.${name} has a rule`);
});

// The windows the show is seen in, with what its header and its record leave free in each: from
// their measured layout, in view units.
const ROOMS = {
  '1440x900': { top: .84, bottom: -.162 }, '1280x720': { top: .833, bottom: -.058 }, '1366x625': { top: .808, bottom: .018 }, '1920x1080': { top: .867, bottom: -.3 }, '2560x1080': { top: .867, bottom: -.311 },
  '1024x768': { top: .844, bottom: -.076 }, '768x1024': { top: .859, bottom: -.02 }, '390x844': { top: .839, bottom: .258 }, '360x640': { top: .787, bottom: .206 }, '320x568': { top: .76, bottom: .18 }, '505x390': { top: .733, bottom: -.487, right: 1.13 },
};
test('the coin is held where the evening begins, crosses it as a rupee and comes home to India', () => {
  for (const aspect of [.46, .56, .75, 1.3, 1.6, 2.2, 3]) {
    const spot = places(aspect), { edge, start, rest, home, abroad, india } = spot;
    assert.equal(isUpright(aspect), aspect < 1);
    assert.ok(start < rest && rest < edge && edge < home, `aspect ${aspect}`);
    assert.ok(abroad[0] < abroad[1] && abroad[1] < rest - .2, `aspect ${aspect}: the instruction is cut where the coin has passed`);
    assert.ok(edge < india[0] && india[0] < india[1] && india[1] < home - .2, `aspect ${aspect}: and the delivery too`);
    const at = t => moment(t, spot, BEATS);
    assert.equal(at(0).coin.at, start);
    assert.equal(at(0).coin.size, 0, 'the coin is dropped onto the strip');
    for (const t of [BEATS.hold[0] + .9, BEATS.attach[0], BEATS.ready[1]]) {
      assert.ok(Math.abs(at(t).coin.at - rest) < 1e-9, `t ${t}: held where it stopped`);
      assert.equal(at(t).cool[3], 0, 'nothing is settled');
    }
    assert.ok(at(BEATS.hold[0] + .3).gate[1] > .5, 'the border burns while the payment is held');
    for (const t of [BEATS.check[0], BEATS.attach[1], BEATS.cross[0], BEATS.end]) assert.equal(at(t).gate[1], 0, `t ${t}: and only then`);
    assert.equal(at(BEATS.attach[0]).warm[2], 0, 'nothing is funded while the invoice is missing');
    assert.ok(at(BEATS.cross[0]).warm[0] >= rest && at(BEATS.cross[0]).warm[2] === 1, 'funded, the strip is warm up to the coin');
    const end = at(BEATS.end);
    assert.ok(Math.abs(end.coin.at - home) < 1e-9);
    assert.ok(end.later < start, 'the delivery reads as matched');
    assert.ok(end.cool[0] < start && end.cool[1] > home, 'and the strip is settled from end to end');
  }
});
test('the coin, the amounts and India are in every window when the show is about them', () => {
  const frames = new Float32Array(SAMPLES * 12);
  for (const [name, room] of Object.entries(ROOMS)) {
    const [width, height] = name.split('x').map(Number), aspect = width / height, right = room.right ?? aspect, spot = places(aspect), keys = stations(aspect, { ...room, name: 80 / height }, BEATS, spot);
    const at = (t, ...places) => { const { fold, pose } = picture(t, aspect, null, BEATS, spot, keys); trace(fold, pose, frames); return places.map(s => seenAt(frames, s, 0, pose.scale)); };
    // The coin never leaves the free part of the window, from its drop to its landing.
    for (let t = .2; t <= BEATS.end; t += .1) {
      const now = moment(t, spot, BEATS).coin.at, [[x, y]] = at(t, now);
      assert.ok(x > -aspect * .97 && x < right, `${name} at ${t.toFixed(1)}s: the coin is at ${x.toFixed(2)} of ${right}`);
      assert.ok(y > room.bottom && y < room.top, `${name} at ${t.toFixed(1)}s: the coin is at ${y.toFixed(2)} between ${room.bottom} and ${room.top}`);
    }
    // At the end both amounts and India are seen, over the record and under the header, and the
    // road slopes down to India.
    const [first, line, last, home] = at(BEATS.end, spot.abroad[0], spot.edge, spot.india[1], spot.home);
    for (const [x, y] of [first, line, last, home]) assert.ok(x > -aspect * .95 && x < right && y > room.bottom && y < room.top, `${name}: ${x.toFixed(2)}, ${y.toFixed(2)}`);
    assert.ok(home[1] < line[1] - .05, `${name}: the road comes down to India`);
  }
});

test('the show starts only once its strip is ready, and nothing under it is drawn meanwhile', async () => {
  // The strip is built as soon as a button that opens the show is pointed at or focused, and
  // its records are cut in tasks of their own before the first frame of the show.
  assert.match(script, /for \(const type of \['pointerover', 'focusin'\]\) document\.addEventListener\(type, wanted/);
  assert.match(script, /if \(made && dialog\.open\) await Promise\.race\(\[made\.prime\(\)/);
  assert.doesNotMatch(tour.slice(tour.indexOf('frame({')), /drawRecord\(/, 'no record is cut inside a frame');
  assert.match(tour, /async prime\(\)/);
  // The page under the show is covered, so it is neither blurred nor drawn.
  assert.match(css, /\.settlement-show::backdrop \{ background: var\(--night\); -webkit-backdrop-filter: none; backdrop-filter: none; \}/);
  assert.match(await read('ribbon/run.js'), /page\.hidden \|\| covered\(page, target\)/);
});

test('the receipt is whole, opens in a tab of its own and is marked as a specimen', async () => {
  assert.doesNotMatch(receipt, /['"]\/app\//, 'it reads no file of the workspace');
  assert.match(script, /import\('\.\/sample-receipt\.js'\)/);
  assert.match(script, /const tab = window\.open\('', '_blank'\);/, 'its tab is opened inside the click');
  // Made here with stand-ins for the network, it carries what a receipt carries.
  globalThis.fetch = async () => ({ ok: true, blob: async () => new Blob(['x']) });
  globalThis.FileReader = class { readAsDataURL() { this.result = 'data:,x'; this.onload(); } };
  const { settlementReceipt, RECEIPT_FILE } = await import('../public/sample-receipt.js');
  const html = await settlementReceipt({ value: 2500000, funding: 'USDC', issued: new Date('2026-12-13T10:00:00Z') });
  const text = html.replace(/<style>[\s\S]*?<\/style>|<script>[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  for (const part of ['Settlement receipt', 'RCP-10482', 'Issued 13 December 2026', '25,00,000.00 INR', 'Rupees twenty-five lakh only', 'Calder Trading LLC', 'Meridian Commerce',
    'Bank account ending 4821, India', 'STL-10482', 'PO-77310', 'INV-10482', 'PAY-10482', 'USDC in, INR out', '4 of 4 checks met', 'Met after hold', 'Held at preflight', 'Difference ₹0.00', 'Record fingerprint'])
    assert.ok(text.includes(part), part);
  assert.match(text, /([0-9A-F]{4} ){15}[0-9A-F]{4}/, 'a SHA-256 fingerprint of the record');
  // Anyone can make one for any amount, so it says what it is.
  assert.match(html, /<div class="specimen" aria-hidden="true"><span>Specimen<\/span><\/div>/);
  assert.match(text, /Specimen\. It shows how an INRSettle settlement receipt reads, and it is not proof of payment\./);
  assert.doesNotMatch(text, /\b(rate|fee|fees|instant|instantly|guaranteed|minutes?|hours?|seconds?)\b|%/i, 'no rate, fee or time');
  assert.equal(RECEIPT_FILE, 'INRSettle-receipt-RCP-10482.html');
});
