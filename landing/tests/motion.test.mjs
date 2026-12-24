import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { pages } from '../content/pages.mjs';
import { carry, turning } from '../scripts/shell.mjs';

const site = new URL('../public/', import.meta.url);
const read = name => readFile(new URL(name, site), 'utf8');
const files = ['index.html', '404.html', ...pages.map(page => page.path.slice(1) + '/index.html')];
const documents = new Map(await Promise.all(files.map(async name => [name, await read(name)])));
const [system, script, app, stage] = await Promise.all(['system.css', 'site.js', 'app.js', 'ribbon/stage.js'].map(read));

const plain = text => text.replaceAll('&quot;', '"').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&');

test('every page opens with its heading written out a word at a time, and read out as one sentence', () => {
  for (const [name, html] of documents) {
    const headings = [...html.matchAll(/<h1\b([^>]*)>(.*?)<\/h1>/gs)];
    assert.equal(headings.length, 1, name);
    const [, attributes, inside] = headings[0], label = attributes.match(/ aria-label="([^"]+)"/)?.[1];
    assert.match(attributes, /\bdata-enter\b/, name);
    assert.ok(label, name);
    const word = /<span class="word" aria-hidden="true"><span>([^<]+)<\/span><\/span>/g;
    assert.equal(plain([...inside.matchAll(word)].map(match => match[1]).join(' ')), plain(label), name);
    assert.equal(inside.replace(word, '').trim(), '', `${name}: the heading holds its words and nothing else`);
    // What moves further down is the script's to mark. None of its classes is written into a page.
    assert.doesNotMatch(html, /class="[^"]*\b(?:reveal|lines|is-seen|is-still)\b/, name);
  }
  // The owner's headline, word for word.
  assert.match(documents.get('index.html'), /<h1 id="hero-heading" data-enter aria-label="Cross-border settlement infrastructure for India">/);
});

test('a page opens without a script, and nothing further down waits for one that never runs', () => {
  // The opening is two animations that say only where things come from, so they end where the page stands.
  assert.match(system, /^\[data-enter\]:not\(h1\) \{ animation: enter [\d.]+s var\(--out\) backwards;/m);
  assert.match(system, /^h1\[data-enter\] \.word > span \{ animation: enter-word [\d.]+s var\(--out\) backwards;/m);
  for (const name of ['enter', 'enter-word']) assert.match(system, new RegExp(`^@keyframes ${name} \\{ from \\{[^}]+\\} \\}$`, 'm'));
  // The text under the heading is on the page from the first paint: faint, never absent.
  const faint = Number(system.match(/^@keyframes enter \{ from \{ opacity: ([\d.]+);/m)?.[1]);
  assert.ok(faint >= .1 && faint <= .3, `${faint}`);
  // Further down, only the script's own classes hide anything.
  assert.doesNotMatch(system.replace(/^\.js .*$/gm, ''), /^[^@\n]*\.reveal[^\n]*opacity: 0/m, 'nothing is faded out without the script');
  assert.match(system, /^\.lines \.word > span \{ translate: 0 118%; \}$/m);
  assert.doesNotMatch(system, /^\.word[^{\n]*\{[^}\n]*translate/m, 'a word is out of sight only while its heading waits');
  // Reduced motion and paper get everything at once.
  const still = system.slice(system.indexOf('@media (prefers-reduced-motion: reduce)'));
  assert.match(still, /\.js \.reveal \{ opacity: 1; translate: none; \}/);
  assert.match(still, /\[data-enter\], \.word > span \{ animation: none; \}/);
  // On paper nothing waits to be scrolled to, and only the words are printed.
  const print = system.slice(system.indexOf('@media print {'));
  assert.match(print, /\*, \*::before, \*::after \{[^\n]*animation: none !important; transition: none !important; \}/);
  assert.match(print, /\.js \.reveal, \[data-enter\], \.word > span \{ opacity: 1 !important; translate: none !important; \}/);
  assert.match(print, /\.skip-link, [^\n]*\.site-footer, \.next, [^\n]*canvas, \.fold-still, [^\n]*\{ display: none !important; \}/);
  assert.match(script, /if \(!matchMedia\('\(prefers-reduced-motion: reduce\)'\)\.matches\) \{/);
  // If the script itself cannot be fetched, the page forgets that scripts run.
  for (const [name, html] of documents) assert.match(html, /<script type="module" src="\/site\.js" onerror="document\.documentElement\.className = ''"><\/script>/, name);
});

test('a heading the script splits into words is still read out as one sentence', () => {
  assert.match(script, /word\.setAttribute\('aria-hidden', 'true'\)/);
  assert.match(script, /heading\.setAttribute\('aria-label', sentence\)/);
  // Hidden text has no innerText, and a heading may be out of sight when its words are made.
  assert.doesNotMatch(script, /innerText/);
  // Only headings below the first are split, so nothing else takes a name of its own from a screen reader.
  for (const [name, html] of documents) for (const [tag] of html.matchAll(/<[a-z0-9]+\b[^>]*\bdata-lines\b[^>]*>/g)) assert.match(tag, /^<h[2-4]\b/, `${name}: ${tag}`);
});

test('no two stylesheets give an animation the same name', async () => {
  // Where two do, the sheet that comes later replaces the other's animation without a word.
  const sheets = ['system.css', 'home.css', 'pages.css', 'access.css', 'control.css', 'app/workspace.css', 'app/receipt.css'], named = new Map();
  for (const sheet of sheets) for (const [, name] of (await read(sheet)).matchAll(/@keyframes ([\w-]+)/g)) {
    assert.ok(!named.has(name), `${name} is in ${named.get(name)} and in ${sheet}`);
    named.set(name, sheet);
  }
  assert.ok(named.size > 10);
});

test('every page hands the strip on, and takes it, with the same script', () => {
  assert.match(carry, /sessionStorage\.getItem\('inrsettle:strip'\)/);
  assert.match(stage, /STRIP = 'inrsettle:strip'/);
  assert.match(stage, /globalThis\.stripDrawn\?\.\(\)/, 'the stage says when the strip is drawn');
  assert.match(carry, /globalThis\.stripDrawn=/, 'and the page is listening');
  // A browser may call a change of pages off. That is answered, never left as an error in the console.
  assert.match(carry, /const ready=t\.ready\.catch\(/);
  assert.doesNotMatch(carry, /t\.ready\.then\(/);
  // The page that arrives holds its opening back while the page before it fades.
  assert.match(carry, /classList\.add\('arriving'\)/);
  assert.match(system, /^\.arriving \{ --held: \.\d+s; \}$/m);
  // The opening is held with the change of pages. It finds the opening by the names of its animations.
  const held = carry.match(/\/\^([a-z]+)\/\.test\(a\.animationName/)?.[1];
  for (const [, name] of system.matchAll(/^(?:\[data-enter\]|h1\[data-enter\])[^{\n]*\{ animation: ([\w-]+) /gm)) assert.ok(name.startsWith(held), `${name} is held`);
  for (const [name, html] of documents) assert.ok(html.includes(carry), name);
  // A browser asks whether pages turn into one another before it has fetched a stylesheet, so
  // the answer stands in the page itself, ahead of the script that takes the strip over. A
  // person who asked for less movement gets none.
  assert.match(turning, /@view-transition\{navigation:auto\}@media \(prefers-reduced-motion:reduce\)\{@view-transition\{navigation:none\}\}/);
  for (const [name, html] of documents) assert.ok(html.indexOf(turning) > 0 && html.indexOf(turning) < html.indexOf(carry), name);
});

test('each capability in the register carries the line its dialog opens with', async () => {
  const home = documents.get('index.html');
  const rows = [...home.matchAll(/<li><(?:button type="button" data-feature="([a-z]+)" aria-haspopup="dialog"|a href="([^"]+)")><svg class="mark" data-mark="[a-z]+"[^>]*>.*?<\/svg><span class="register-name">([^<]+)<\/span><span class="register-line">([^<]+)<\/span>/g)];
  assert.equal(rows.length, 6);
  for (const [, feature, link, name, line] of rows) {
    if (feature) assert.equal(app.match(new RegExp(`\\b${feature}: \\{\\s*title: '([^']+)'`))?.[1], line, name);
    else {
      assert.equal(link, '/developers', name);
      assert.ok(app.includes(`<h2 id="detail-title">${line}</h2>`), name);
    }
  }
});

test('the name at the foot of a page lies cold under its colours, and the one in the menu does not', () => {
  for (const [name, html] of documents) {
    const foot = html.slice(html.indexOf('<footer'));
    assert.equal(html.split('class="mark-cold"').length - 1, 1, name);
    assert.equal(foot.split('class="mark-cold"').length - 1, 1, name);
    assert.equal(foot.split('class="mark-heat"').length - 1, 1, name);
    assert.match(foot, /class="site-footer-mark"[^>]* data-reveal="whole"/, name);
  }
  // Shown whole unless the script has asked it to wait.
  assert.match(system, /^\.js \.site-footer-mark\.reveal:not\(\.is-seen\) \.mark-heat \{ clip-path: inset\(/m);
});
