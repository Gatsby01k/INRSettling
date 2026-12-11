for (const nav of document.querySelectorAll('[data-enterprise-navigation]')) {
  const panels = [...nav.querySelectorAll('details')];
  const close = (except = null) => { for (const panel of panels) if (panel !== except) panel.open = false; };
  for (const panel of panels) panel.addEventListener('toggle', () => { if (panel.open) close(panel); });

  const header = nav.closest('.site-page-header');
  const toggle = header?.querySelector('.site-menu-toggle');
  const setMobileMenu = open => {
    if (!toggle) return;
    header.toggleAttribute('data-mobile-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    if (!open) close();
  };
  if (toggle) {
    header.setAttribute('data-menu-ready', '');
    toggle.hidden = false;
    toggle.addEventListener('click', () => setMobileMenu(!header.hasAttribute('data-mobile-open')));
    matchMedia('(max-width: 900px)').addEventListener('change', event => {
      const focusInMenu = nav.contains(document.activeElement);
      setMobileMenu(false);
      if (event.matches && focusInMenu) toggle.focus();
    });
  }

  const escape = event => {
    if (event.key !== 'Escape') return;
    const opened = panels.find(panel => panel.open);
    if (opened && nav.contains(event.target)) {
      close();
      opened.querySelector('summary').focus();
    } else if (header?.hasAttribute('data-mobile-open')) {
      setMobileMenu(false);
      toggle.focus();
    }
  };
  nav.addEventListener('keydown', escape);
  toggle?.addEventListener('keydown', escape);
  const closeOutside = event => {
    if (nav.contains(event.target) || toggle?.contains(event.target)) return;
    if (header?.hasAttribute('data-mobile-open')) setMobileMenu(false);
    else close();
  };
  document.addEventListener('pointerdown', closeOutside);
  document.addEventListener('focusin', closeOutside);
}
