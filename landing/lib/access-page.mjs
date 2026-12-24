/** Pure entry-page renderer. Authentication and request handling stay on the server. */
const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);

const arrow = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15m-5-5 5 5-5 5"/></svg>';
function localAction(value) {
  const candidate = String(value ?? '/app/sign-in');
  return candidate.startsWith('/') && !candidate.startsWith('//')
    && !/[\s\\\u0000-\u001f]/.test(candidate) ? candidate : '/app/sign-in';
}

/**
 * state: preview (default), unavailable, or signin (explicit future email flow).
 * messageKind: error (default) or status, for expiry and sign-out notices.
 * Only an explicitly configured server should select the signin state.
 */
export function renderAccessPage({
  state = 'preview', action = '/app/sign-in', message = '', messageKind = 'error',
  csrfToken = '', email = '', view = '', copyrightYear = 2026,
} = {}) {
  const unavailable = state === 'unavailable';
  const signin = state === 'signin';
  const notice = String(message ?? '').trim();
  const isError = notice !== '' && messageKind !== 'status' && !unavailable;
  const heading = unavailable ? 'Workspace access is unavailable.'
    : signin ? 'Sign in to your workspace.' : 'Open your workspace.';
  const description = unavailable ? 'Contact our team to arrange access. We’ll help you take the next step.'
    : signin ? 'Use your work email to continue.' : 'Enter the access code shared by INRSettle.';
  const buttonLabel = unavailable ? 'Access unavailable' : signin ? 'Continue with email' : 'Open workspace';
  const pendingLabel = signin ? 'Continuing…' : 'Opening workspace…';
  const noticeHtml = notice ? `<p class="access-notice${isError ? ' access-notice--error' : ''}" id="access-notice" role="${isError ? 'alert' : 'status'}">${escapeHtml(notice)}</p>` : '';
  const field = unavailable ? '' : signin
    ? `<label class="field" for="access-email">Work email<input id="access-email" name="email" type="email" autocomplete="email" autocapitalize="none" spellcheck="false" maxlength="254" placeholder="you@company.com" value="${escapeHtml(email)}" required${isError ? ' aria-invalid="true"' : ''}${notice ? ' aria-describedby="access-notice"' : ''}></label>`
    : `<div class="field"><label for="access-code">Access code</label><div class="access-secret"><input id="access-code" name="code" type="password" autocomplete="current-password" autocapitalize="none" autocorrect="off" spellcheck="false" maxlength="256" required aria-describedby="access-code-hint${notice ? ' access-notice' : ''}"${isError ? ' aria-invalid="true"' : ''}><button type="button" aria-label="Show access code" aria-controls="access-code" aria-pressed="false" data-access-reveal><span>Show</span></button></div><p id="access-code-hint">Use the code provided for your private walkthrough.</p></div>`;

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#06131f">
  <meta name="robots" content="noindex, nofollow, nosnippet">
  <title>${escapeHtml(signin ? 'Sign in' : unavailable ? 'Workspace access' : 'Private preview')} · INRSettle</title>
  <link rel="icon" type="image/png" sizes="96x96" href="/assets/inrsettle-s-96.png">
  <link rel="icon" type="image/x-icon" href="/assets/inrsettle-s.ico" sizes="16x16 32x32 48x48">
  <link rel="apple-touch-icon" href="/assets/inrsettle-s-180.png">
  <link rel="preload" as="font" type="font/woff2" href="/assets/fonts/sora-latin-variable.woff2" crossorigin>
  <link rel="preload" as="font" type="font/woff2" href="/assets/fonts/instrument-sans-latin-variable.woff2" crossorigin>
  <link rel="stylesheet" href="/system.css">
  <link rel="stylesheet" href="/access.css">
  <script type="module" src="/access.js"></script>
  <script type="module" src="/ribbon/figure.js"></script>
</head>
<body class="access night">
  <a class="skip-link" href="#access-main">Skip to workspace access</a>
  <header class="access-header page">
    <a class="site-logo" href="/" aria-label="INRSettle website"><img src="/assets/inrsettle-logo-night.webp" width="728" height="104" alt=""></a>
    <a class="text-link" href="/">Back to website</a>
  </header>
  <main id="access-main" tabindex="-1">
    <section aria-labelledby="access-heading">
      <div class="access-stage" aria-hidden="true"><canvas data-fold="access" data-first data-line="WORKSPACE · PRIVATE PREVIEW · SAMPLE DATA · "></canvas><picture class="fold-still"><source media="(max-aspect-ratio: 13/10)" srcset="/assets/folds-6/access-tall.webp" width="780" height="1200"><img src="/assets/folds-6/access.webp" width="1600" height="900" alt=""></picture></div>
      <div class="access-panel page">
        <h1 id="access-heading" data-clear>${heading}</h1>
        <p class="lead" data-clear>${description}</p>
        ${noticeHtml}
        <form method="POST" action="${escapeHtml(localAction(action))}" data-access-form data-clear data-pending-label="${pendingLabel}"${unavailable ? ' aria-disabled="true"' : ''}>
          ${csrfToken ? `<input type="hidden" name="csrf" value="${escapeHtml(csrfToken)}">` : ''}
          ${view ? `<input type="hidden" name="view" value="${escapeHtml(view)}">` : ''}
          ${field}
          <button class="button" type="submit"${unavailable ? ' disabled' : ''}><span data-access-label>${buttonLabel}</span>${arrow}</button>
          <p class="access-pending" role="status" aria-live="polite" data-access-pending hidden></p>
        </form>
        <p class="access-help">${unavailable ? 'Let’s discuss your workspace.' : signin ? 'Need workspace access?' : 'Need an access code?'} <a href="/#contact-dialog">Contact our team</a></p>
        ${signin ? '' : '<p class="access-note">Private preview. Sample data only. Payments are not connected.</p>'}
      </div>
    </section>
  </main>
  <footer class="access-footer page"><p>© ${escapeHtml(copyrightYear)} INRSettle</p><nav aria-label="Workspace access footer"><a href="/privacy">Privacy</a><a href="/security">Security</a></nav></footer>
</body>
</html>`;
}

export default renderAccessPage;
