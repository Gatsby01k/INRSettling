# Commercial release verification

10 December 2026 · Repository-root build, temporary PostgreSQL, Chrome and synthetic brief data. No production data or credentials were used for tests.

| Acceptance area | Evidence |
| --- | --- |
| Build and regression | `pnpm run verify` passed 87 test files and 1,705 tests, plus the 78-test site suite and a production Storybook build. TypeScript, lint, repository guardrails, migration checks and secret checks passed. Storybook’s existing bundle-size warnings and jsdom’s canvas notices did not fail the checks. |
| Public routes and SEO | 34 public canonical routes built and checked for titles, descriptions, breadcrumbs, structured data, internal links, robots and sitemap consistency. Legacy contact, privacy and document redirects were exercised in the local HTTP preview. The clean production-only install rebuilt the static output and imported the contact, intake, control and preview middleware entry points. Root and landing Vercel configurations validated against the published schema for their settings. |
| Commercial journeys | Chrome submitted one merchant brief through the planner and one each for payment, liquidity and OTC review from the contact path. All four appeared in an actual temporary database with stable references, correct attribution and the expected introduction choices. Application routes used the documented non-owner database role. Chrome verified downloadable briefs, responsive navigation, focus handling, a saved opportunity change and audit presentation. |
| Security, identity and data | The site suite exercised OAuth-state/PKCE contract checks with a synthetic identity provider, allowed identity, wrong identity, unauthenticated access, session revocation, origin and CSRF checks, bounds and prohibited use, duplicate retries, a conflict, distributed quotas, stale writes, consent gates, activity and revenue evidence, and erasure. The additive migration was applied twice to the same disposable database and the legacy workspace and contact tests passed. |
| Accessibility and visuals | Chrome screenshots captured homepage, product directory, partner page, planner and private queue. Axe reported zero violations on the six checked browser surfaces. The homepage also passed at 320, 393 and 1440 pixels with no horizontal overflow. These are automated and representative manual reviews, with assistive technology and device testing still valuable during preview acceptance. |
| Performance | Local Lighthouse measured desktop homepage performance 99/100 and accessibility 100/100, with LCP 0.9 s and CLS 0. Mobile planner performance and accessibility both measured 100/100, with LCP 1.1 s and CLS 0. These are lab measurements on the temporary local site. |
| Sandbox separation | The existing runtime migrated and provisioned a fresh dedicated database. The HTTP smoke test verified a synthetic beneficiary, created a quote, reused a stable authorization key, settled through the simulator and returned a hashed receipt. The runtime refused production mode and rejected a live-shaped key with HTTP 403. |
| Deployment review | Public read-only tests reached the current `www` homepage, developer guides, workspace sign-in and sitemap. Vercel identifies both domains on `inr-set-settled` and has an apex redirect configured. The apex did not resolve in the test environment. The release runbook specifies preview sign-off, exact rollback deployment confirmation and data-preserving rollback. |

## Changes discovered in verification

Chrome surfaced a native form Origin failure that direct HTTP tests missed. The control center now uses the same-origin referrer policy, and the native update returns a redirect to the saved record. The server still enforces strict origin and CSRF validation. Browser and Lighthouse checks also identified legacy colour contrast and a planner layout shift. Updated caption colours, font preloads and first-render form layout resolved those checks. [MDN referrer policy reference](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Referrer-Policy)

## Pending production acceptance

The release has been validated locally. A protected hosted preview still needs the production-style PostgreSQL role and TLS connection, a real GitHub OAuth registration and the designated founder sign-in, deployment rewrite checks, apex DNS verification and exercised rollback. Confirm privacy and retention handling before collecting production briefs. Financial services, provider credentials, licensing and agreements and the INRP2P handoff have independent launch gates in the [release runbook](commercial-release.md).

## Integration with current main

11 December 2026 · The release was rebased over five upstream commits. The merged homepage retains the upstream design and settlement tour, with commercial navigation, corridor prefill and partner intake links connected to the new routes. Chrome verified the missing-invoice branch, simulated delivery and receipt download, the OTC and corridor handoffs, four database-backed submissions, and the founder update. Axe again found zero violations on the six tested surfaces. The Lighthouse figures above describe the 10 December build.

## Site-wide quality pass

11 December 2026 · Unified the public navigation and promoted tailored actions on 17 product, industry and partner pages. Reordered the planner on mobile so requirements, brief and contact follow the same visual and keyboard sequence. Verified all 34 routes in Chrome at 320, 768 and 1440 px. Across the 102 renders there were no axe violations, browser script errors, failed page resources or clipped navigation. The 78-test site suite passed. Chrome also verified the intake-closed state and four end-to-end submissions against the restricted test database role. The published site's readiness endpoint returned `available: false` during this review.

### Planner controls in WebKit

The planner and contact form share flat, 48 px controls with a single arrow on dropdowns. Volume and delivery preferences progressively disclose three optional choices without clearing prefilled values. WebKit and Chrome passed at 320, 393 and 1440 px. The browser checks covered required-field focus, default and prefilled preferences, brief generation and download, and the contact route. The site suite and the four database-backed commercial submissions also passed.
