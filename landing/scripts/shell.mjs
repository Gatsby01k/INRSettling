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

// A browser asks whether a page wants the change at the page's first chance to be shown, which can
// come before its style sheets have. So the page says it in its own head as well.
export const turning = '<style>@view-transition{navigation:auto}@media (prefers-reduced-motion:reduce){@view-transition{navigation:none}}</style>';

export const escape = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
// Browsers keep everything under /assets for a year, so stills that are drawn again go into a
// new folder. The homepage and the workspace entry name it by hand.
export const stills = '/assets/folds-6';
export const foldName = path => path === '/' ? 'opening' : path.slice(1).replaceAll('/', '-');

// The logo on paper, and over it the same one for dark ground, whose steel is a tone lighter: it comes up when the
// header turns to night. The colours that every mark on a page is filled with are kept beside it.
const logo = `<img src="/assets/inrsettle-logo.webp" width="728" height="104" alt=""><img src="/assets/inrsettle-logo-night.webp" width="728" height="104" alt=""><svg width="0" height="0" aria-hidden="true"><defs>${heatGradient}</defs></svg>`;
// At the foot of a page the name is there twice: in cold steel, and in the colours that run along it once it is reached.
const signed = ['cold', 'heat'].map(name => `<img class="mark-${name}" src="/assets/inrsettle-name-${name === 'cold' ? name : 'night'}.webp" width="2236" height="180" alt="" loading="lazy" decoding="async">`).join('');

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
  return `<header class="site-header${night ? ' night' : ''}"><div class="site-header-bar"><a class="site-logo" href="/" aria-label="INRSettle home">${logo}</a><nav class="site-nav" id="site-navigation" aria-label="Main navigation" data-enterprise-navigation>${menus.map(menu).join('')}<a href="/developers"${current(path, '/developers')}>Developers</a><a href="/plan"${current(path, '/plan')}>Planner</a><a class="site-nav-contact" href="${href}">${label}</a></nav><button class="menu-button" type="button" aria-controls="site-navigation" aria-expanded="false">Menu<span aria-hidden="true"></span></button><a class="button button--small site-header-cta" href="${href}">${label}</a></div></header>`;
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
    <a class="site-footer-mark" href="/" aria-label="INRSettle home" data-reveal="whole">${signed}</a>
    <div class="page"><span class="microprint" aria-hidden="true"></span><div class="site-footer-bottom"><p>© ${new Date().getUTCFullYear()} INRSettle</p>${link('Inquiry privacy', '/privacy')}</div></div>
  </footer>`;
}
