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

### Shared public design

11 December 2026 · The product, industry, partner and resource routes use the homepage palette, typography and navigation. Product, industry and partner detail pages pair their opening copy with workflow-specific labels and visuals. On narrow screens the navigation uses a 44 px disclosure button with keyboard and Escape support. The final visual pass checked all 34 public routes at 320, 768 and 1440 px in both Chrome and WebKit. Across 204 renders the checks found no axe violations, horizontal overflow, clipped workflow labels, failed page resources or browser script errors. The public and private paths also passed the 78-test site suite and a Chrome session that stored four synthetic opportunities and recorded a founder update in temporary PostgreSQL.

The logistics hero of that release, since replaced by a fold of the strip, was a decorative ImageGen illustration exported as a 1200 × 800 WebP. It depicts an illustrative location.

> Use case: ads-marketing. Create one landscape website hero photograph for the Logistics and Trade Services page of INRSettle, a cross-border settlement infrastructure brand. A specific visual subject: aerial three-quarter view of a modern Indian container terminal on the Arabian Sea, orderly rows of dry containers, a large commercial cargo ship and two credible port cranes, morning light. Compose the main detail in the middle and the right, with pale blue mist over open water toward the left edge so that light HTML composition can meet that edge. An institutional technology editorial photograph in the visual language of the INRSettle homepage: cool pearl and steel-blue atmosphere, precise natural geometry, natural reflections, subtle deep-teal and warm amber container/crane details. Crisp daylight, restrained, high-end photographic texture. Scene fills the image, no poster borders, clean sky, no overlaid UI, no logo, no typography, no flags, no stylized data graphics, no flare. Output landscape around 3:2.

### Product pages and corridor handoff

The product directory and six product pages use the landing page’s wide artwork, two-tone typography and workflow navigation. The settlement page has separate inbound and outbound planning views built with native radio controls. The Chrome and WebKit checks selected both directions, followed both links and confirmed the selected direction and INR on the corresponding funding or settlement field. The planner leaves the other currency for the visitor to choose. The product pages retain their commercial review and sandbox availability labels.

## One ribbon

11 December 2026 · The homepage, the 33 inner pages, the 404 page, the workspace entry, the sample workspace and the private operator pages were redrawn around one idea, described in the [site README](../landing/README.md#design-one-ribbon). Routes, claims, structured data, the inquiry and intake paths and the workspace's seven sections are unchanged. The homepage has new text for the four steps of its sample settlement. On the inner pages the small lines above headings are gone, and a link to the next page replaces a repeated call to action. All checks ran against the local preview.

| Acceptance area | Evidence |
| --- | --- |
| Build and regression | Every step of `pnpm run verify` up to the last passed: types, lint, the repository checks, the site suite and the Storybook build. In the last, 1,704 of 1,705 tests passed. The remaining one runs the published Go snippet and needs a Go toolchain, which this machine does not have. The receipt tests ran with `INRSETTLE_CHROMIUM_PATH` set to a local Chromium. The two site tests that need PostgreSQL were skipped in this run. |
| Public pages | 35 pages were opened in Chromium at 320, 390, 768, 800, 1024 and 1440 px with reduced motion, and again at 390 and 1440 px with motion. The WebKit engine of macOS opened the same pages at 390, 820, 1024 and 1440 px. Across the 420 renders there were no axe violations, horizontal overflow, script errors or failed page resources. |
| Text and strip | The 33 inner pages and the 404 page were opened on 30 screens from 320 × 568 to 3440 × 1440. In none of the 1,020 openings did the strip, as drawn, touch a text. On 34 screens up to 5120 × 1440 each text of the homepage story shows only while the strip leaves it alone. |
| Workspace | Axe found no violations in the workspace's views at 390 and 1440 px. The entry was checked while cold, while typing and in its error and unavailable states, and the workspace itself in both engines, in forced colours and at widths up to 3440 px. |
| Scenes | Tests cover the strip's constant length, one fold per page, text left clear at every step of the opening and beside every fold, bends kept in the window, rest while a scene is offscreen or its tab hidden, movement that goes on afterwards, and a single still with reduced motion. |
| Fallbacks | Checked without WebGL2, without scripts, with the main script failing to load, with scripts arriving late and in forced colours. A late script no longer moves the page on phones. |
| Loading | With 1.6 Mbps, 150 ms of latency and a CPU slowed four times, the largest paint came after 1.1 to 1.6 s on the homepage, a product page and the planner, with no layout shift. |

Still to be checked on the hosted preview: physical phones, assistive technology and the deployed cache headers.

## Studio metal and motion

11 December 2026 · The strip is drawn by a new renderer, every page opens with a short movement of its own, content further down settles in as it is reached, and the strip is handed from one page to the next. The [site README](../landing/README.md#how-a-page-moves) describes the motion. Routes, claims, structured data, the inquiry and intake paths and the workspace's seven sections are unchanged. The checks ran against the local preview, and after the release on 12 December against the live site where the table says so.

| Acceptance area | Evidence |
| --- | --- |
| Build and regression | Locally the type check, lint, every repository check and the site suite passed: 101 tests, of which the two that need PostgreSQL were skipped. CI then ran `pnpm run verify` on the released commit. Every step before the application tests passed, the site suite with all 101 tests. Of the 1,705 application tests one failed, and not because of this change: a webhook test searched a whole event for the internal code `T01` and found it in a timestamp written in the hour of 01 UTC. That test no longer searches timestamps. |
| Public pages | 35 pages were opened in Chromium at 390 × 844 and 1440 × 900 px, with motion and with reduced motion. Across the 140 renders there were no axe violations, horizontal overflow, script errors or failed page resources. Every heading that is split into words carried its sentence as a label, and after a walk down each page nothing was left out of sight. |
| Safari engine | The WebKit engine of macOS opened the homepage at five positions and four inner pages at 390 and 1440 px, at three positions each. The opening of two pages and a move from one page to the next were captured frame by frame. |
| Fallbacks | Checked without scripts, without WebGL2, with the main script failing to load, without view transitions between pages, and with back and forward. In each the text is present and the strip or its still is shown. Firefox itself was not run. |
| Loading | With 1.6 Mbps, 150 ms of latency and a CPU slowed four times, the first paint and the largest paint came together: after 1.5 s on the homepage and after 1.2 s on a product page, the planner and the developers page, with no layout shift. |
| Artwork | The 65 stills and the picture for link previews were drawn again by the new renderer. They are saved under new names, because artwork is cached for a year. |
| Live site | After the release the same 35 pages were opened on the live site at both sizes, with motion: no axe violations, horizontal overflow, script errors or failed page resources. Pages are revalidated on every visit. The stills and the picture for link previews are served from their new addresses with a one-year immutable cache, and the old addresses answer 404. The opening of two pages and a move from the homepage to the developers page were captured frame by frame. |

Found and fixed along the way:

- The first version of the opening waited for a script. On the slow connection above, the largest paint then came 1 to 2 s later than before. The opening now lives in the stylesheet and starts with the first paint.
- The homepage used an animation name that the shared stylesheet also used, and replaced it without a word. A test now holds every animation name to one stylesheet.
- A heading that was out of sight while the script split it into words lost its label for screen readers.
- Safari could play the exit of the empty toast as the homepage loaded.

Open: a move to a page whose tab is not being painted logs one console error, because the browser calls the change of pages off before the page can answer it. Nothing on screen is affected.

Still to be checked: physical phones, assistive technology and Firefox.

## Coins, marks and India in the details

12 December 2026 · The strip now carries a print of currency coins, and they turn into rupee coins where its colour crosses from funded to delivered. Every record cut into the strip is led by a sign. The site has one family of 47 pictograms and 8 coins, drawn in [marks.js](../landing/public/marks.js) and used on the homepage and on every inner page. The homepage spells its sample amount the way an Indian cheque does and gives it on the lakh and the million scale, and its corridor guide tells the time at both ends of a corridor. The [site README](../landing/README.md#marks-and-coins) describes all of it. Routes, claims, structured data, the inquiry and intake paths and the workspace's seven sections are unchanged. The checks ran against the local preview.

What the new details leave unsaid: there is no map, no emblem or flag, no logo of a bank, a card scheme or a payment rail, and no rail is named. A coin is a ring or a hexagon around the sign of a currency. The bank code in the sample record, `DEMO0000482`, is not a real IFSC. The clocks give the time in two places and the difference between them, and say nothing about opening hours.

| Acceptance area | Evidence |
| --- | --- |
| Build and regression | Locally the type check, lint, every repository check and the site suite passed: 111 tests, of which the two that need PostgreSQL were skipped. Ten of the tests are new and hold the marks, the coins and the print to their rules. Nothing outside `landing/` changed, and the Storybook build and the application tests were left to CI. |
| Public pages | 35 pages were opened in Chromium at 390 × 844 and 1440 × 900 px, with motion and with reduced motion. Across the 140 renders there were no axe violations, horizontal overflow, script errors or failed page resources, and after a walk down each page nothing was left out of sight. |
| Marks | Every flow, operating step, route stage, sheet row, list step and paired card carries a mark, and a test fails if a page names one that has none. The only headings left without a mark are eight value labels of the homepage's sample record. All marks and coins were looked at together at 56 and 20 px, on the light ground and the dark one, and the way a mark is drawn on was captured frame by frame. |
| Strip | The six moments of the homepage's story were captured at seven sizes from 360 × 740 to 1920 × 1080 px. At each the amount, its coin and the signs can be read, and no coin is left half cleared beside a record. The corridor guide was switched to the other direction and to the euro, and the strip, the coins and the clocks followed. |
| Safari engine | The WebKit engine of macOS opened the homepage at eight positions at 1440 px and at six at 390 px, and four inner pages at two positions each. The strip, its coins and records, the marks and the clocks were drawn, and no page error was logged. |
| Loading | With 1.6 Mbps, 150 ms of latency and a CPU slowed four times, the first paint and the largest paint came together: after 1.6 s on the homepage and after 1.2 s on a product page and the planner, with no layout shift. The drawings are a module of 3.5 kB compressed, and the homepage's document grew from 12.3 to 14.6 kB. |
| Artwork | The 65 stills and the picture for link previews were drawn again with the print of coins. Each still sets its border between two coins. They are saved under new names, because artwork is cached for a year. |
| Without WebGL2 | The picture that stands in for the homepage's scene is now placed by the measures of the hero's text: beside and below it on a wide screen, after it on a tall or narrow one. With WebGL2 switched off, the first screen was measured at 111 window sizes from 320 × 568 to 3440 × 1440 px, and at none did the picture stand under a line of text. Before the change it did at 51 of them. The first screen was then looked at at eight sizes without WebGL2 and at two without scripts. |
| Workspace | The strip of the sample workspace leads its two amounts with their coins. It was looked at at 1440 and 390 px through a local preview with the access gate on. |

Found and fixed along the way:

- A coin of the print could be left half cleared beside the lettering of a record. The print now gives way one whole coin at a time.
- A still could freeze a coin on the border, half changed.
- A mark caught while it was being drawn printed blank. Print now shows every mark whole. A printed homepage still shows its skip link and leaves one sheet empty.
- On a phone the second scale of the amount opened a line with its dot, the two legs of a corridor stood too close, and the two amounts on the workspace's strip nearly met.

Open, as before: a move to a page whose tab is not being painted logs one console error.

Still to be checked: physical phones, assistive technology and Firefox. The browser pane of the desktop app drew about two frames a second during these checks, so motion was judged from frame captures in Chromium.
