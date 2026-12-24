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
  const under = new Set(), story = document.querySelector('[data-opening]'), dusk = () => header.classList.toggle('night', [...under].some(section => section !== story || document.documentElement.dataset.sky === 'night'));
  addEventListener('sky', dusk);
  const line = new IntersectionObserver(entries => {
    for (const entry of entries) under[entry.isIntersecting ? 'add' : 'delete'](entry.target);
    dusk();
  }, { rootMargin: '-4% 0px -95% 0px' });
  for (const section of document.querySelectorAll('main .night, [data-opening], .site-footer')) line.observe(section);
}

// Content settles in as it is reached. A heading marked `data-lines` comes up a line at a
// time; anything marked `data-reveal`, and each child of `data-stagger`, rises after it. What
// arrives together does so in reading order, a beat apart. Anything already on screen stays
// put. `data-reveal="whole"` waits until all of the element is in the window. The opening of
// a page, marked `data-enter`, needs none of this: the stylesheet brings it in by itself.
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const headings = [...document.querySelectorAll('[data-lines]')];
  // Which line each word stands on depends on the width of the heading and on its typeface.
  const number = heading => {
    let line = -1, top = null;
    for (const word of heading.querySelectorAll('.word')) {
      if (top === null || Math.abs(word.offsetTop - top) > 3) { line++; top = word.offsetTop; }
      word.style.setProperty('--line', line);
    }
  };
  const widths = new ResizeObserver(entries => { for (const { target } of entries) number(target); });
  for (const heading of headings) {
    // The words are wrapped for the eye only. A screen reader is given the sentence whole.
    const sentence = [...heading.childNodes].map(node => node.nodeName === 'BR' ? ' ' : node.textContent).join('').replace(/\s+/g, ' ').trim(), texts = [], walk = document.createTreeWalker(heading, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) texts.push(walk.currentNode);
    for (const text of texts) {
      const pieces = document.createDocumentFragment();
      for (const part of text.data.split(/(\s+)/)) {
        if (!part.trim()) { pieces.append(part); continue; }
        const word = document.createElement('span'), inner = document.createElement('span');
        word.className = 'word'; word.setAttribute('aria-hidden', 'true'); inner.textContent = part;
        word.append(inner); pieces.append(word);
      }
      text.replaceWith(pieces);
    }
    heading.setAttribute('aria-label', sentence);
    heading.classList.add('lines');
    widths.observe(heading);
  }
  document.fonts?.ready.then(() => headings.forEach(number));

  const waiting = [...new Set([...headings, ...document.querySelectorAll('[data-reveal], [data-stagger] > *')])], pending = new Map();
  const below = element => element.getBoundingClientRect().top > innerHeight * .92;
  const arrive = (entries, watch) => {
    const arrived = entries.filter(entry => entry.isIntersecting && (entry.target.dataset.reveal !== 'whole' || entry.intersectionRatio > .96)).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left);
    let wait = 0;
    for (const { target } of arrived) {
      target.style.setProperty('--wait', wait + 'ms');
      target.classList.add('is-seen');
      watch.unobserve(target); pending.delete(target);
      // Once it has settled, a block answers to its own styles again.
      if (!target.classList.contains('lines')) setTimeout(() => target.classList.remove('reveal', 'is-seen'), wait + 1300);
      // A heading takes a beat for each of its lines before what follows it sets out.
      const lines = target.classList.contains('lines') ? 1 + Number([...target.querySelectorAll('.word')].pop()?.style.getPropertyValue('--line') || 0) : 0;
      wait = Math.min(wait + (lines ? 60 + lines * 70 : 70), 1000);
    }
    // Whatever the reader went straight past is simply there when they come back up.
    for (const [element, watcher] of pending) {
      if (element.getBoundingClientRect().bottom >= 0) continue;
      watcher.unobserve(element); pending.delete(element);
      if (element.classList.contains('lines')) element.classList.add('is-seen', 'is-still'); else element.classList.remove('reveal');
    }
  };
  const seen = new IntersectionObserver(arrive, { rootMargin: '0px 0px -8% 0px' }), whole = new IntersectionObserver(arrive, { threshold: .97 });
  for (const element of waiting) {
    const heading = element.classList.contains('lines');
    // Already on screen: it is simply there.
    if (!below(element)) { if (heading) element.classList.add('is-seen', 'is-still'); continue; }
    if (!heading) element.classList.add('reveal');
    const watcher = element.dataset.reveal === 'whole' ? whole : seen;
    pending.set(element, watcher); watcher.observe(element);
  }
}
