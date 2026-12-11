for (const nav of document.querySelectorAll('[data-enterprise-navigation]')) {
  const panels = [...nav.querySelectorAll('details')];
  const close = (except = null) => { for (const panel of panels) if (panel !== except) panel.open = false; };
  for (const panel of panels) panel.addEventListener('toggle', () => { if (panel.open) close(panel); });
  nav.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    const opened = panels.find(panel => panel.open);
    if (!opened) return;
    close();
    opened.querySelector('summary').focus();
  });
  const closeOutside = event => { if (!nav.contains(event.target)) close(); };
  document.addEventListener('pointerdown', closeOutside);
  document.addEventListener('focusin', closeOutside);
}
