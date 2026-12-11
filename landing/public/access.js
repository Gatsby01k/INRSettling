/* Progressive enhancement only: the server owns access and form validation. */
const strip = document.querySelector('canvas[data-fold]');
// The strip is bare steel with a warm core. It heats outwards as the code is typed, and settles on the way in.
const warm = level => strip?.dispatchEvent(new CustomEvent('inrsettle:heat', { detail: [level, .1] }));

document.querySelectorAll('[data-access-form]').forEach(form => {
  const submit = form.querySelector('button[type="submit"]');
  const submitLabel = submit?.querySelector('[data-access-label]');
  const pending = form.querySelector('[data-access-pending]');
  const originalLabel = submitLabel?.textContent;
  const unavailable = form.getAttribute('aria-disabled') === 'true';
  // Fragments are not sent to the server. Pass only a known route name; the
  // server independently validates it before building its fixed app redirect.
  const route = location.hash.replace(/^#\/?/, '').split('?')[0];
  if (['overview', 'settlements', 'liquidity', 'beneficiaries', 'batches', 'reconciliation', 'developers', 'settings'].includes(route)) {
    const view = form.querySelector('input[name="view"]') || document.createElement('input');
    view.type = 'hidden'; view.name = 'view'; view.value = route;
    if (!view.parentElement) form.append(view);
  }

  function resetPending() {
    form.dataset.busy = 'false';
    form.removeAttribute('aria-busy');
    if (submit) {
      submit.disabled = unavailable;
    }
    if (submitLabel) submitLabel.textContent = originalLabel;
    if (pending) { pending.hidden = true; pending.textContent = ''; }
  }

  form.addEventListener('submit', event => {
    if (unavailable || form.dataset.busy === 'true') {
      event.preventDefault();
      return;
    }
    form.dataset.busy = 'true';
    form.setAttribute('aria-busy', 'true');
    if (submit) submit.disabled = true;
    warm(.9);
    if (submitLabel) submitLabel.textContent = form.dataset.pendingLabel || 'Opening workspace…';
    if (pending) { pending.hidden = false; pending.textContent = 'Please wait while your access is checked.'; }
  });

  const field = form.querySelector('.field input');
  field?.addEventListener('input', () => warm(-.7 + Math.min(1, field.value.length / 12) * .75));
  window.addEventListener('pageshow', resetPending);
  resetPending();
});

document.querySelectorAll('[data-access-reveal]').forEach(toggle => {
  const input = document.getElementById(toggle.getAttribute('aria-controls'));
  const label = toggle.querySelector('span');
  if (!input) return;
  toggle.addEventListener('click', () => {
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    toggle.setAttribute('aria-pressed', String(show));
    toggle.setAttribute('aria-label', show ? 'Hide access code' : 'Show access code');
    if (label) label.textContent = show ? 'Hide' : 'Show';
  });
});
