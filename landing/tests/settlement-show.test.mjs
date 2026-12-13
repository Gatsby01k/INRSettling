import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { BEATS } from '../public/settlement-tour.js';
import { moment, places } from '../public/ribbon/tour.js';

const site = new URL('../public/', import.meta.url);
const read = name => readFile(new URL(name, site), 'utf8');
const [home, css, script, receipt] = await Promise.all(['index.html', 'home.css', 'settlement-tour.js', 'sample-receipt.js'].map(read));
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

test('the show names the simulation and says nothing a sample cannot promise', () => {
  assert.match(dialog, /Simulation · No funds move/);
  assert.match(dialog, /Held at preflight\.<\/strong> The supplier invoice is missing, so nothing is funded\. No funds have moved\./);
  const words = dialog.replace(/<[^>]+>/g, ' ');
  assert.doesNotMatch(words, /\b(rate|fee|fees|instant|instantly|guaranteed|minutes?|hours?|seconds?)\b|%/i, 'no rate, fee or delivery time');
  // What the script looks for is all on the page.
  for (const selector of ['id="tour-amount"', 'id="tour-skip"', 'id="demo-replay"', 'id="demo-receipt"', 'id="tour-next"', 'id="demo-announcement"', 'data-border', 'class="show-legs"', 'class="show-stage"', 'class="invoice-paper"', 'class="stamp"', 'data-amount-words', 'data-invoice-note'])
    assert.ok(dialog.includes(selector), selector);
  for (const leg of ['abroad', 'border', 'india']) assert.ok(dialog.includes(`data-leg="${leg}"`), leg);
  for (const check of ['beneficiary', 'purpose', 'route', 'invoice']) assert.ok(dialog.includes(`data-check="${check}"`), check);
  for (const row of ['amount', 'words', 'beneficiary', 'purpose', 'funding', 'funded', 'delivered', 'matched']) assert.ok(dialog.includes(`data-row="${row}"`), row);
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

test('the sample receipt opens on its own and needs nothing behind the workspace sign-in', () => {
  assert.doesNotMatch(receipt, /['"]\/app\//, 'it reads no file of the workspace');
  assert.match(receipt, /Simulation only\. No funds moved\. This sample document is not proof of payment\./);
  assert.match(receipt, /Held at preflight/);
  assert.match(script, /import\('\.\/sample-receipt\.js'\)/);
});
