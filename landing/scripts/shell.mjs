// The header and footer shared by the homepage and every generated page.
import { arrow } from '../content/marks.mjs';
import { heatGradient } from '../public/marks.js';
import { pages, socialProfiles } from '../content/pages.mjs';

// Runs in the head of every page, before anything is shown and before the strip is built. A
// page reached from another one of ours that handed its strip over stays as the last page's
// picture until the strip has been drawn here, or for two thirds of a second at most; the
// two then change places at once. The opening of the new page waits with them, so its text
// comes up as the old page's text goes. A page that arrives by such a change is marked
// `arriving`, and `carried` when the strip came with it. A browser may call the change off, when
// the tab is hidden for one; that is not an error, and is not left to be reported as one.
export const carry = `(()=>{let s;try{s=JSON.parse(sessionStorage.getItem('inrsettle:strip'))}catch{}const fresh=s&&Date.now()-s.at<=9e3;let held=[],done=0;const go=()=>{done=1;for(const a of held)a.play();held=[]};if(fresh)globalThis.stripDrawn=go;addEventListener('pagereveal',e=>{const t=e.viewTransition;if(!t)return;const ready=t.ready.catch(()=>1),root=document.documentElement;root.classList.add('arriving');if(!fresh)return;root.classList.add('carried');if(done)return;setTimeout(go,650);ready.then(skipped=>{if(skipped||done)return;held=document.getAnimations().filter(a=>/^::view-transition/.test(a.effect?.pseudoElement??'')||/^enter/.test(a.animationName??''));for(const a of held)a.pause()})},{once:true})})()`;

export const escape = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
// Browsers keep everything under /assets for a year, so stills that are drawn again go into a
// new folder. The homepage and the workspace entry name it by hand.
export const stills = '/assets/folds-3';
export const foldName = path => path === '/' ? 'opening' : path.slice(1).replaceAll('/', '-');

// Drawn in the page so the first three letters can follow the text colour.
const LETTERS = {
  inr: 'M5 5h15v73.5H5zM58.5 78.5V14.5A9.5 9.5 0 0 1 68 5h2.6a9.5 9.5 0 0 1 6.5 2.6L130 57.3V5h15v64a9.5 9.5 0 0 1-9.5 9.5h-1.6a9.5 9.5 0 0 1-6.5-2.6L73.5 25.6V78.5zM182.5 5H245.4a24.6 24.6 0 0 1 5.4 48.6L270.6 78.5H251.6L232.4 53.8H197V78.5H182.5V41.2H245a11.5 11.5 0 0 0 0-23H182.5z',
  settle: 'M325.8 5H389.4L381.6 18.2H325.8a8.6 8.6 0 0 0 0 17.2H368.6a21.55 21.55 0 0 1 0 43.1H303.4L311 65.3H368.6a8.35 8.35 0 0 0 0-16.7H325.8a21.8 21.8 0 0 1 0-43.6zM429 5H501L493.5 18.2H421.5zM421.5 35.4H494.5L487 48.6H436.1V58.8a6.5 6.5 0 0 0 6.5 6.5H501L493.5 78.5H437A15.5 15.5 0 0 1 421.5 63zM526.6 5h79.6v13.2H574V78.5h-15V18.2H526.6zM631.6 5h79.6v13.2H678.6V78.5h-15V18.2H631.6zM739.5 5h15V58.3a7 7 0 0 0 7 7H812.2L809 78.5H759a19.5 19.5 0 0 1-19.5-19.5zM846 5H918L910.5 18.2H838.5zM838.5 35.4H911.5L904 48.6H853.1V58.8a6.5 6.5 0 0 0 6.5 6.5H918L910.5 78.5H854A15.5 15.5 0 0 1 838.5 63z',
};
const STOPS = [[0, '#fba407'], [.2, '#dbb308'], [.42, '#b4b91b'], [.6, '#83b63f'], [.8, '#35b26f'], [1, '#04b5a1']];
// At the foot of a page the second word is there twice: in cold steel, and in the colours
// that run along it once it is reached.
const wordmark = (id, cold = false) => `<svg viewBox="5 5 913 73.5" width="913" height="74" aria-hidden="true"><defs><linearGradient id="${id}" x1="303" x2="918" y1="0" y2="0" gradientUnits="userSpaceOnUse">${STOPS.map(([at, colour]) => `<stop offset="${at}" stop-color="${colour}"/>`).join('')}</linearGradient>${cold ? '' : heatGradient}</defs><path fill="currentColor" d="${LETTERS.inr}"/>${cold ? `<path class="mark-cold" d="${LETTERS.settle}"/>` : ''}<path${cold ? ' class="mark-heat"' : ''} fill="url(#${id})" d="${LETTERS.settle}"/></svg>`;

const menus = [
  ['/products', 'Products', 'Explore the infrastructure and operating controls for an India-linked payment.'],
  ['/industries', 'Industries', 'Review the payment and reconciliation requirements specific to your business.'],
  ['/partners', 'Partners', 'Define how your payment business, desk or network could work with INRSettle.'],
];
const current = (path, href) => path === href ? ' aria-current="page"' : '';
const thumb = path => `<img src="${stills}/${foldName(path)}-s.webp" width="176" height="120" alt="" loading="lazy" decoding="async">`;

export function siteHeader(path, night = false) {
  const item = (href, label) => `<li><a href="${href}"${current(path, href)}>${thumb(href)}<span>${label}</span></a></li>`;
  const menu = ([root, label, intro]) => {
    const items = pages.filter(page => page.parent === root).map(page => item(page.path, page.label));
    if (root === '/products') items.push(item('/plan', 'Corridor planner'));
    const inside = path === root || path.startsWith(root + '/');
    return `<details><summary${inside ? ' class="current-group"' : ''}>${label}</summary><div class="site-menu-panel"><div class="site-menu-intro"><strong>${label}</strong><p>${intro}</p><a class="text-link" href="${root}"${current(path, root)}>All ${label.toLowerCase()} ${arrow}</a></div><ul class="site-menu-list">${items.join('')}</ul></div></details>`;
  };
  const [href, label] = path === '/request' ? ['/plan', 'Plan a corridor'] : ['/request', 'Contact sales'];
  return `<header class="site-header${night ? ' night' : ''}"><div class="site-header-bar"><a class="site-logo" href="/" aria-label="INRSettle home">${wordmark('mark-header')}</a><nav class="site-nav" id="site-navigation" aria-label="Main navigation" data-enterprise-navigation>${menus.map(menu).join('')}<a href="/developers"${current(path, '/developers')}>Developers</a><a href="/plan"${current(path, '/plan')}>Planner</a><a class="site-nav-contact" href="${href}">${label}</a></nav><button class="menu-button" type="button" aria-controls="site-navigation" aria-expanded="false">Menu<span aria-hidden="true"></span></button><a class="button button--small site-header-cta" href="${href}">${label}</a></div></header>`;
}

function socials() {
  const icons = {
    LinkedIn: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M7 10v7m4 0v-7m0 3a3 3 0 0 1 6 0v4"/><circle cx="7" cy="7" r=".8" fill="currentColor" stroke="none"/>',
    X: '<path d="m4 4 12 16h4L8 4H4Zm0 16 6.7-7.7M20 4l-6.7 7.7"/>',
    Telegram: '<path d="m21 3-4 18-6-6-4 3 .8-6L3 10 21 3ZM8 12l9-5-6 8"/>',
  };
  return `<nav class="site-footer-socials" aria-label="Social media">${socialProfiles.map(profile =>
    `<a href="${escape(profile.url)}" aria-label="${escape(profile.label)}" title="${escape(profile.label)}" target="_blank" rel="noopener noreferrer"><svg viewBox="0 0 24 24" aria-hidden="true">${icons[profile.label]}</svg></a>`).join('')}</nav>`;
}

export function siteFooter(path) {
  const link = (label, href) => `<a href="${href}"${current(path, href)}>${label}</a>`;
  return `<footer class="site-footer night">
    <div class="site-footer-grid page" data-stagger>
      <div class="site-footer-brand"><p>Cross-border settlement infrastructure for India.</p></div>
      <nav class="site-footer-column" aria-label="Footer platform"><h2>Platform</h2>${link('Products', '/products')}${link('Industries', '/industries')}${link('Partnerships', '/partners')}${link('Corridor planner', '/plan')}</nav>
      <nav class="site-footer-column" aria-label="Footer resources"><h2>Resources</h2>${link('Developers', '/developers')}${link('Documentation', '/docs')}${link('Intelligence', '/intelligence')}${link('Security', '/security')}${link('Platform status', '/status')}</nav>
      <div class="site-footer-connect"><h2>Connect</h2>${link('Company', '/company')}${link('Commercial contact', '/request')}<a href="mailto:info@inrsettle.com">info@inrsettle.com</a>${socials()}</div>
    </div>
    <a class="site-footer-mark" href="/" aria-label="INRSettle home" data-reveal="whole">${wordmark('mark-footer', true)}</a>
    <div class="page"><span class="microprint" aria-hidden="true"></span><div class="site-footer-bottom"><p>© ${new Date().getUTCFullYear()} INRSettle</p>${link('Inquiry privacy', '/privacy')}</div></div>
  </footer>`;
}
