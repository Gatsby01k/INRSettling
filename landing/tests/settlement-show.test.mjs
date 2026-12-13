import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { BEATS } from '../public/settlement-tour.js';
import { moment, places } from '../public/ribbon/tour.js';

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
    assert.ok(new RegExp(`\\.${name}\\b`).test(css) || ['modal', 'icon', 'icon-button', 'modal-close', 'modal-logo', 'text-link', 'button', 'sides', 'fold-still', 'sr-only'].includes(name), `.${name} has a rule`);
});

test('the coin waits short of the turn, crosses it as a rupee and comes home inside the window', () => {
  for (const aspect of [1.6, 2.2, 3.6, 5, 9]) {
    const spot = places(aspect), { edge, seen, start, rest, home, abroad, india } = spot;
    assert.ok(edge - seen < start - .1 && start < rest && rest < edge && edge < home && home < edge + seen - .3, `aspect ${aspect}`);
    assert.ok(abroad[0] < abroad[1] && abroad[1] < rest - .2, `aspect ${aspect}: the instruction is cut where the coin has passed`);
    assert.ok(edge < india[0] && india[0] < india[1] && india[1] < home - .2, `aspect ${aspect}: and the delivery too`);
    const at = t => moment(t, spot, BEATS);
    assert.equal(at(0).coin.at, start);
    assert.equal(at(0).coin.size, 0, 'the coin is dropped onto the strip');
    for (const t of [BEATS.hold[0] + .9, BEATS.attach[0], BEATS.ready[1]]) {
      const now = at(t);
      assert.ok(Math.abs(now.coin.at - rest) < 1e-9, `t ${t}: held where it stopped`);
      assert.equal(now.coin.side, 1); assert.equal(now.coin.face, 0); assert.equal(now.cool[3], 0, 'nothing is settled');
    }
    assert.ok(at(BEATS.hold[0] + .3).border[2] > at(BEATS.cross[0]).border[2], 'the border stands out while the payment is held');
    const end = at(BEATS.end);
    assert.ok(Math.abs(end.coin.at - home) < 1e-9);
    assert.deepEqual([end.coin.side, end.coin.flip, end.coin.face, end.coin.round], [-1, 1, 1, 1], 'a round rupee, upright on the far face');
    assert.equal(end.key, 'matched');
    assert.ok(end.cool[0] < start && end.cool[1] > home, 'matched, the strip is settled from end to end');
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
  assert.match(css, /\.settlement-show::backdrop \{ background: var\(--paper\); -webkit-backdrop-filter: none; backdrop-filter: none; \}/);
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
