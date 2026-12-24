// Documents for every page except the homepage.
import { arrow, SIGNS } from '../content/marks.mjs';
import { mark } from '../public/marks.js';
import { pages } from '../content/pages.mjs';
import { enterpriseForm } from '../content/enterprise.mjs';
import { phrasePage } from '../content/phrase.mjs';
import { carry, escape, foldName, siteFooter, siteHeader, stills, turning } from './shell.mjs';
import { FOLDS } from '../public/ribbon/folds.js';

const named = path => pages.find(page => page.path === path);
// The mark a title goes by, if it has one.
const sign = title => SIGNS[title] ? mark(SIGNS[title]) : '';
const link = ([href, label], kind = 'text-link') => `<a class="${kind}" href="${escape(href)}">${label} ${arrow}</a>`;

// The link at the foot of a page: the next one in its section, then the next section.
const sections = ['/products', '/industries', '/partners', '/intelligence', '/developers'];
const reading = ['/developers', '/docs', '/docs/integration', '/docs/reconciliation', '/security', '/privacy', '/status', '/company', '/products'];
function following(page) {
  if (!pages.includes(page)) return null;
  if (page.phrase) return named('/request');
  if (page.form) return page.form === 'planner' ? named('/request') : null;
  const section = page.parent ?? page.path, children = pages.filter(item => item.parent && item.parent === page.parent);
  const sibling = children[children.indexOf(page) + 1];
  if (sibling) return sibling;
  const next = sections.includes(section) && section !== '/developers' ? sections[sections.indexOf(section) + 1] : reading[reading.indexOf(page.path) + 1];
  return named(next ?? '/products');
}
// A page's scene kept as a picture, in the shape of a wide window and of an upright one.
const picture = (path, kind = '') => `<picture${kind && ` class="${kind}"`}><source media="(max-aspect-ratio: 1/1)" srcset="${stills}/${foldName(path)}-tall.webp" width="780" height="1200"><img src="${stills}/${foldName(path)}.webp" width="1600" height="900" alt="" loading="lazy" decoding="async"></picture>`;
// The hour of a page is where its part of a payment happens: by day before the border, in the
// evening on it, at night in India. A directory opens in the evening, with the whole crossing.
const HOURS = { before: 'day', on: 'evening', after: 'night' };
// The planner and the company show the planet itself, which hangs in the night.
const hourOf = page => page.phrase || page.planet ? 'night' : HOURS[FOLDS[foldName(page.path)]?.side] ?? 'day';
export const isNight = page => !page.index && hourOf(page) === 'night';
function next(page) {
  const after = following(page);
  return after && `<a class="next next--${hourOf(after)}${isNight(after) ? ' night' : ''}" href="${after.path}">${picture(after.path)}<span class="next-copy page" data-reveal><span>Next</span><strong>${after.label}</strong>${arrow}</span></a>`;
}

function crumb(page) {
  const parent = named(page.parent);
  return `<nav class="crumb" aria-label="Breadcrumb" data-enter><a href="/">Home</a>${parent ? `<a href="${parent.path}">${parent.label}</a>` : ''}<span aria-current="page">${page.label}</span></nav>`;
}

// The strip carries this page's own words along its edge.
const engraving = page => [page.label, ...(page.words || page.flow || page.operatingSteps?.map(([title]) => title) || page.index?.items.map(([, title]) => title) || [])].join(' · ').toUpperCase() + ' · ';
const still = page => picture(page.path, 'fold-still');
// The names of the strip's two sides and of the border between them stand above the corridor strip.
const sides = '<p class="sides" aria-hidden="true"><span>Abroad</span><span>Border</span><span>India</span></p>';
const canvas = (page, extra = '') => `<canvas data-fold="${foldName(page.path)}" data-first data-line="${escape(engraving(page))}"${extra}></canvas>${still(page)}`;

// The planet, with the two ends of the road it shows named on it.
const planet = page => `<canvas data-planet="tour" data-first></canvas>${still(page)}<p class="place" data-place="abroad"><span></span></p><p class="place" data-place="india"><span>India</span></p>`;

// The heading is written out a word at a time, each in a window it can rise into, so a page
// opens without waiting for a script. A screen reader is given the sentence whole.
const worded = text => text.trim().split(/\s+/).map(word => `<span class="word" aria-hidden="true"><span>${word}</span></span>`).join(' ');

function copy(page) {
  const second = page.routes ? ['#directions', 'Explore both directions'] : page.operatingSteps ? ['#operating-model', 'See the operating model'] : page.index ? ['#index', page.index.title] : null;
  return `<div class="mast-copy page">
        ${crumb(page)}
        <h1 id="page-title" data-clear data-enter aria-label="${escape(page.heading)}">${worded(page.heading)}</h1>
        <p class="lead" data-clear data-enter>${page.intro}</p>
${page.action || second ? `        <div class="mast-actions" data-clear data-enter>${page.action ? link(page.action, 'button') : ''}${second ? link(second) : ''}</div>\n` : ''}      </div>`;
}

// A page opens on its own place on the strip, which fills the screen under the text. A long
// heading beside the bend is set smaller, so that the strip keeps its size.
const mast = page => `<section class="mast mast--${hourOf(page)}${isNight(page) ? ' night' : ''}${page.form ? ' mast--tool' : ''}${page.planet ? ' mast--planet' : ''}${page.heading.length > 34 ? ' mast--long' : ''}" aria-labelledby="page-title">
      <div class="mast-stage" aria-hidden="true">${page.planet ? planet(page) : canvas(page)}</div>
      ${copy(page)}
    </section>`;

// A directory has a window beside its list, which looks out on whichever page is in focus.
const folio = page => `<section class="folio" aria-labelledby="page-title">
      <div class="folio-track" aria-hidden="true"><div class="folio-stage">${canvas(page, ' data-folio')}</div></div>
      ${copy(page)}
      <nav class="index page" id="index" aria-labelledby="index-title">
        <h2 id="index-title" data-lines>${page.index.title}</h2>
        <ul data-stagger>${page.index.items.map(([href, title, line]) => `<li><a href="${href}" data-refold="${foldName(href)}"><span class="index-copy"><strong>${title}</strong><span>${line}</span></span><img src="${stills}/${foldName(href)}-s.webp" width="176" height="120" alt="" loading="lazy" decoding="async"></a></li>`).join('')}</ul>
      </nav>
    </section>`;

const bars = items => `<ol class="bars page" data-stagger>${items.map(item => `<li>${sign(item)}${item}</li>`).join('')}</ol>`;

const explorer = routes => `<section class="directions" id="directions" aria-labelledby="directions-title">
      <div class="page directions-head"><h2 id="directions-title" data-lines>Either direction, one record.</h2>
        <fieldset class="switch" data-reveal><legend class="sr-only">Choose a settlement direction</legend>${routes.map(({ direction, label }, index) => `<label><input type="radio" name="settlement-direction" value="${direction}"${index ? '' : ' checked'}><span>${label}</span></label>`).join('')}</fieldset></div>
      <div class="corridor-stage" aria-hidden="true"><canvas data-corridor-ribbon data-from="WORLD" data-to="INDIA"></canvas>${sides}<picture><source media="(min-width: 100rem)" srcset="${stills}/corridor-world-wide.webp"><img class="fold-still corridor-still" src="${stills}/corridor-world.webp" width="1600" height="720" alt="" loading="lazy" decoding="async"></picture></div>
${routes.map(({ direction, label, inrField, action, stages }) => `      <div class="directions-route page" data-direction="${direction}"><ol class="scenario-steps" aria-label="${label} settlement requirements" data-stagger>${stages.map(([title, detail]) => `<li>${sign(title)}<h3>${title}</h3><p>${detail}</p></li>`).join('')}</ol>${link([`/plan?direction=${direction}&${inrField}=INR`, action])}</div>`).join('\n')}
    </section>`;

const sheet = ({ title, rows }) => `<aside class="sheet" aria-labelledby="sheet-title" data-reveal><div class="sheet-head"><img src="/assets/inrsettle-logo.webp" width="728" height="104" alt=""><h2 id="sheet-title">${title}</h2></div><dl class="sheet-rows" data-stagger>${rows.map(([name, value]) => `<div><dt>${sign(name)}${name}</dt><dd>${value}</dd></div>`).join('')}</dl><span class="microprint" aria-hidden="true"></span></aside>`;

const model = page => `<section class="model page" id="operating-model" aria-labelledby="model-title">
      <div class="model-steps"><h2 id="model-title" data-lines>Define the operating model.</h2>
        <ol class="strip-list" data-stagger>${page.operatingSteps.map(([title, detail], index) => `<li id="step-${index + 1}">${sign(title)}<h3>${title}</h3><p>${detail}</p></li>`).join('')}</ol></div>
      ${sheet(page.sheet)}
    </section>`;

// What a page says comes up a section at a time, and each section's heading a line at a time.
const told = body => body.replaceAll('<h2>', '<h2 data-lines>').replace(/class="(pairs|states|strip-list)"/g, 'class="$1" data-stagger')
  // A step of a list and a card of a pair lead with their mark.
  .replace(/(<li>|<article>|<a class="pair-link"[^>]*>)<h3>(.*?)<\/h3>/g, (all, open, title) => SIGNS[title] ? `${open}${sign(title)}<h3>${title}</h3>` : all);
const notes = page => `<div class="notes page${page.sheet ? '' : ' notes--plain'}"><div class="prose" data-stagger>${told(page.body)}</div>${page.sheet ? sheet(page.sheet) : ''}</div>`;

const library = page => {
  const others = pages.filter(item => item.library);
  return `<div class="article page"><nav class="library" aria-labelledby="library-title"><h2 id="library-title">Resource library</h2><ul>${others.map(item => `<li><a href="${item.path}"${item === page ? ' aria-current="page"' : ''}>${item.label}</a></li>`).join('')}</ul></nav><article class="prose" data-stagger>${told(page.body)}<section class="ask"><h2>Let’s define your India settlement workflow.</h2>${link(['/request?entry=developers', 'Contact our team'], 'button')}</section></article></div>`;
};

function content(page) {
  if (page.phrase) return phrasePage(page, { crumb, still: still(page), worded });
  if (page.index) return folio(page) + (page.body ? `\n    <div class="leaf">${notes(page)}</div>` : '');
  const parts = [];
  if (page.flow && !page.form) parts.push(bars(page.flow));
  if (page.routes) parts.push(explorer(page.routes));
  if (page.operatingSteps) {
    parts.push(model(page));
    if (page.body) parts.push(notes({ body: page.body }));
  }
  else if (page.form) parts.push(`<section class="tool page" aria-label="${page.label}" data-reveal>${enterpriseForm(page.form)}</section>`);
  else if (page.library) parts.push(library(page));
  else parts.push(notes(page));
  // The rest of the page is the next sheet of paper; the strip runs underneath it.
  return `${mast(page)}
    <div class="leaf">${parts.join('\n    ')}</div>`;
}

export function document(page, metadata) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="${isNight(page) ? '#06131f' : '#eef4f8'}">
${metadata}
  <link rel="icon" type="image/png" sizes="96x96" href="/assets/inrsettle-s-96.png">
  <link rel="icon" type="image/x-icon" href="/assets/inrsettle-s.ico" sizes="16x16 32x32 48x48">
  <link rel="apple-touch-icon" href="/assets/inrsettle-s-180.png">
  <link rel="preload" as="font" type="font/woff2" href="/assets/fonts/sora-latin-variable.woff2" crossorigin>
  <link rel="preload" as="font" type="font/woff2" href="/assets/fonts/instrument-sans-latin-variable.woff2" crossorigin>
  ${turning}
  <script>document.documentElement.classList.add('js');${carry}</script>
  <link rel="stylesheet" href="/system.css">
  <link rel="stylesheet" href="/pages.css">
  <link rel="modulepreload" href="/ribbon/metal.js">
  <script type="module" src="/site.js" onerror="document.documentElement.className = ''"></script>
  <script type="module" src="/ribbon/${page.phrase || page.planet ? 'planet' : 'figure'}.js" onerror="document.documentElement.classList.add('no-ribbon')"></script>
${page.script ? `  <script type="module" src="${page.phrase ? '/phrase.js' : '/commercial.js'}"></script>\n` : ''}</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>
  ${siteHeader(page.path, isNight(page))}
  <main id="main">
    ${[content(page), next(page)].filter(Boolean).join('\n    ')}
  </main>
  ${siteFooter(page.path)}
</body>
</html>
`;
}
