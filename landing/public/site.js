// Shared page behaviour: navigation, header state and content that settles in on scroll.
const root = document.documentElement;
root.classList.add('js');

const header = document.querySelector('.site-header');
if (header) {
  const nav = header.querySelector('[data-enterprise-navigation]');
  const toggle = header.querySelector('.menu-button');
  const panels = [...nav.querySelectorAll('details')];
  const closePanels = (except = null) => { for (const panel of panels) if (panel !== except) panel.open = false; };
  const setMobileMenu = open => {
    header.toggleAttribute('data-mobile-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.firstChild.textContent = open ? 'Close' : 'Menu';
    if (!open) closePanels();
  };
  for (const panel of panels) panel.addEventListener('toggle', () => { if (panel.open) closePanels(panel); });
  toggle.addEventListener('click', () => setMobileMenu(!header.hasAttribute('data-mobile-open')));
  matchMedia('(max-width: 60rem)').addEventListener('change', event => {
    const focusInMenu = nav.contains(document.activeElement);
    setMobileMenu(false);
    if (event.matches && focusInMenu) toggle.focus();
  });
  header.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const opened = panels.find(panel => panel.open);
    if (opened) { closePanels(); opened.querySelector('summary').focus(); }
    else if (header.hasAttribute('data-mobile-open')) { setMobileMenu(false); toggle.focus(); }
  });
  const closeOutside = event => {
    if (nav.contains(event.target) || toggle.contains(event.target)) return;
    if (header.hasAttribute('data-mobile-open')) setMobileMenu(false);
    else closePanels();
  };
  document.addEventListener('pointerdown', closeOutside);
  document.addEventListener('focusin', closeOutside);
  nav.addEventListener('click', event => { if (event.target.closest('a')) setMobileMenu(false); });

  let queued = false;
  const mark = () => { queued = false; header.toggleAttribute('data-scrolled', scrollY > 24); };
  addEventListener('scroll', () => { if (!queued) { queued = true; requestAnimationFrame(mark); } }, { passive: true });
  mark();

  // Watch a thin line behind the header, so it changes colour as a dark section passes under it.
  const under = new Set(), line = new IntersectionObserver(entries => {
    for (const entry of entries) under[entry.isIntersecting ? 'add' : 'delete'](entry.target);
    header.classList.toggle('night', under.size > 0);
  }, { rootMargin: '-4% 0px -95% 0px' });
  for (const section of document.querySelectorAll('main .night, .site-footer')) line.observe(section);
}

// Anything already on screen stays put; only content below the fold moves in.
const reveals = [...document.querySelectorAll('[data-reveal]')].filter(element => element.getBoundingClientRect().top > innerHeight * .92);
if (reveals.length && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const seen = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) { entry.target.classList.add('is-seen'); seen.unobserve(entry.target); }
  }, { rootMargin: '0px 0px -8% 0px' });
  for (const element of reveals) { element.classList.add('reveal'); seen.observe(element); }
}
