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

## Two sides and one border

13 December 2026 · The strip no longer changes shape as the homepage scrolls. The S opens once into a level strip that turns over at one place, the border: abroad is before it and India after it. From there on scrolling moves only what a payment moves. The instruction is cut in bare steel, a line of light checks it and the steel behind the line turns saffron, the payment is drawn through the border and its figure changes from `1,250,000` to `12,50,000`, and the match runs back along the side it came from. The print of coins lies still until the payment crosses. Every inner page about one part of a payment now shows that same strip at its place, before the border, on it or after it, with the page's own word and mark, in place of some forty separate shapes. A page about the whole of a payment keeps the S. The corridor guide keeps abroad on the left and India on the right and runs the strip the other way for a payment out of India. The [site README](../landing/README.md#design-one-ribbon) describes all of it. Routes, copy, claims, structured data, the inquiry and intake paths and the workspace are unchanged; the workspace's own strip still shows one settlement by its five milestones. The checks ran against the local preview, and after the release against the live site.

What the strip leaves unsaid, as before: no rate, no route and no rail are named, the six currencies are choices to scope and not coverage, and the names over the strip are `Abroad`, `Border` and `India`, with no map and no flag.

| Acceptance area | Evidence |
| --- | --- |
| Build and regression | Locally the type check, lint, every repository check and the site suite passed: 118 tests, of which the two that need PostgreSQL were skipped. The tests of the strip were rewritten for the one strip, and there are seven more of them. They hold that the strip keeps its shape and its place after it opens, that the print moves only with the payment, that each colour has its cause, that every place shows its word and the border at any stage, that the strip keeps its colour between a letter and a place, and that it is clear of every text of the story on nine measured screens. Nothing outside `landing/` and this file changed, and the Storybook build and the application tests were left to CI. CI then ran `pnpm run verify` on the released commit and passed: all 118 tests of the site suite, the two for PostgreSQL among them, and all 1,705 application tests. |
| Public pages | 35 pages were opened in Chromium at 390 × 844 and 1440 × 900 px, with motion and with reduced motion. Across the 140 renders there were no axe violations, horizontal overflow, script errors or failed page resources, and after a walk down each page nothing was left out of sight. With reduced motion the homepage, two places and a directory were also looked at: each shows its strip at rest, and a place the names of its sides. |
| Homepage story | Filmed at twelve scroll positions at 1440 × 900 and 390 × 844 px, and at the lowest phones, 320 × 568 and 375 × 553 px. The strip stands in one place through all four steps and every step's heading and text are shown; on the two lowest phones the note under the amount is the one line left out. On a phone the strip is slid along once, with the payment as it crosses, because both sides do not fit at a size that can be read. |
| Inner pages | The 24 pages that stand at a place on the strip were measured at ten window sizes from 844 × 390 to 2560 × 1300 px, among them the low laptop sizes 1366 × 657 and 1280 × 620. At every one the strip is drawn on the first screen with the names of its sides over it, and no line of the text beside it reaches into its band. Places before the border, on it and after it were then looked at at four desktop sizes and on a phone, the two directories with the pointer on four of their entries, and the two night screens, the homepage's closing and the workspace entry, at 1440 and 390 px. |
| Corridor guide | Switched between currencies and between the two directions at 1440 and 390 px. Abroad stays on the left and India on the right, and the colours follow the money: funded is saffron, delivered is teal. |
| Safari engine | The WebKit engine of macOS opened the homepage at seven positions of the story at 1440 px and at six at 390 px, the corridor guide through three currencies and both directions, and five inner pages. Everything was drawn as in Chromium, and no page error was logged. The corridor guide out of India and one inner page were opened again after the light along a record was changed. |
| Without the scene | With WebGL2 switched off, four places on the strip were looked at at laptop, tablet and phone sizes and the homepage at three sizes. With scripts off the whole homepage was read through, and its corridor strip shows its still. |
| From page to page | Four real clicks were filmed through the compositor: from one place on the strip to another, from a directory to a place, from a place back to the homepage and from the homepage to a place. The strip is handed on and slides, opens out or folds back into the letter, it keeps its colour all the way, and the new text comes up as the old one goes. |
| Loading | With 1.6 Mbps, 150 ms of latency and a CPU slowed four times, the released site and this one were loaded in turn from the same machine, the homepage and a product page several times each. Other programs were using the machine, so the first paint came later than in the earlier passes and moved by up to 0.8 s from one load to the next: 2.4 to 2.9 s for the released homepage and 2.8 to 3.0 s for this one, 1.9 to 2.7 s for the released product page and 2.2 to 2.6 s for this one. That is no difference this measurement can show, and there was no layout shift. What a page sends before it paints, its document and its stylesheets, grew by 0.5 kB compressed, and the strip's modules by 7.1 kB on the homepage and 5.6 kB on an inner page. |
| Live site | After the release the same 35 pages were opened on the live site at both sizes, with motion: no axe violations, horizontal overflow, script errors or failed page resources, beyond the 404 that the page for an unknown address answers with. Pages and scripts are revalidated on every visit. The stills are served from `assets/folds-4/` with a one-year immutable cache, and the old addresses answer 404. The homepage story was filmed there at eight positions at 1440 px and five at 390 px, four inner pages and the corridor guide in both directions were looked at, and all of it is drawn as on the local preview. |
| Artwork | The 67 stills were drawn again and saved in a new folder, `assets/folds-4/`, because artwork is cached for a year. The picture for link previews shows the S, which did not change, and was kept. |
| Workspace | The strip of the sample workspace was looked at at 1440 and 390 px through a local preview with the access gate on. It tells a settlement as before; only the light along its two amounts is the gentler one described below. |

Found and fixed along the way:

- On a low laptop screen a place on the strip stood under the text and fell below the first screen. It now stands beside the text, midway down the first screen, in the same spot on every page.
- On the lowest phones the strip had no place clear of all four steps of the story, and two of the steps lost their text. The strip now goes without the names of its sides there, the note under the amount is read out but not shown, and a window with no clear place at all gets the story as an ordinary page.
- With money running out of India, a lamp burned out the `INR` on the saffron side. Along a record the colour is now kept from burning out.
- Without WebGL2 the still of a place lost its mark or the border on a narrow desktop window. It is now drawn with room on its left and shown whole.
- Between a letter and a place the strip went pale halfway, and on the way back to the homepage it turned to bare steel before the letter took its colour. What a payment has coloured now comes in over the first half of the way and goes over the second.

Open, as before: a move to a page whose tab is not being painted logs one console error, and a printed homepage shows its skip link and leaves one sheet empty. Print was not looked at again in this pass.

Still to be checked: physical phones, assistive technology and Firefox. The browser pane of the desktop app does not animate while its window is out of view, so motion was judged from frame captures in headless Chromium and in the WebKit engine.

## The S, the coin and the engraving

13 December 2026 · The strip keeps the shape of the S on every page and in every step of the homepage story; only the camera moves along it. One coin carries the sample payment: it is dropped on the top shelf as the instruction is written, carried round the first bend and under the bar, which is the border, and out onto the bottom shelf. Until the border it is six-sided and shows a dollar; past it, it is round and shows the rupee. The small print on the strip has gone. Abroad the steel is engraved with a guilloche of woven waves, and in India with loops drawn round a row of dots, as a kolam is drawn, over a lattice of petals. Each record is cut beside the coin. Each step of the story leaves the strip its own part of the screen, and at the end the camera draws back to the whole S. Every inner page is a view of the same S, with the coin where the payment is by then and the page's word cut behind it. The 67 stills were drawn again into `assets/folds-5/`, and the picture for link previews into `share-one-ribbon-4.png`.

What the strip leaves unsaid, as before: no rate, no route and no rail are named, the coins are plain drawings and not the logo of an issuer or a network, and no map or flag is drawn.

| Acceptance area | Evidence |
| --- | --- |
| Build and regression | Locally the type check, lint, every repository check and the site suite passed: 118 tests, of which the two that need PostgreSQL were skipped. The tests of the strip were rewritten for the S. They hold that the S keeps its shape through the story, that the coin only moves forward and changes at the border, that the end of the story shows the whole S on a wide screen, that each record is cut where the payment is, and that on each of the seven screens in their table where the story is told, from 2560 × 1080 to 390 × 664 px, every step keeps the coin and its record in the part of the screen its texts leave. |
| Public pages | 35 pages were opened in Chromium at 390 × 844 and 1440 × 900 px, with motion and with reduced motion. Across the 140 renders there were no axe violations, horizontal overflow, script errors or failed page resources. After the last change to the story the homepage was opened again at those sizes and at 800 × 600 and 1024 × 520 px, both ways, with the same result. |
| Homepage story | Filmed at 1440 × 900, 800 × 600 and 1024 × 520 px and on a 390 × 664 phone, the size of an iPhone's window with its browser bars showing, through every step. The coin and its record stay in view, no line of text stands over the strip, and the end draws back to the whole S on wide screens and stays with the coin on a phone. At 18 window sizes from 1920 × 1080 to 390 × 664 px it was measured whether a step's text runs into its details: it did at 800 × 600 and 1024 × 640 px and no longer does. The closest they now come is 20 px, at 1024 × 520 px, and at 1100 × 480 px the story reads as an ordinary page. |
| Inner pages | Places before the border, on it and after it were looked at at 1440 × 900, 1366 × 768 and 390 × 844 px, and the products directory at 1440 × 900 px. The coin and the page's word are in view at each, and the longest words on the border pages, `OTC DESK` and `LIQUIDITY`, end clear of the right edge. |
| Corridor guide | Switched through USDC, EUR and AED and to the other direction at 1440 and 390 px. Each currency comes in as its own coin, and the other direction swaps the colours with the money. |
| Safari engine | The system's WebKit opened the homepage story at six positions at 1440 × 900 and 390 × 664 px, two inner pages and the corridor guide through a change of currency and of direction. Everything was drawn as in Chromium, and no page error was logged. |
| Without the scene | With WebGL2 switched off, the homepage, three places on the strip and the products directory were looked at at 1440 × 900 and 390 × 844 px: each shows its new still, with its word and coin. With scripts off the whole homepage was read through. |
| Loading | Not measured again in this pass. |
| Artwork | The stills were drawn after the last change to the views. The workspace entry named a still in a folder that had been removed and now names the new folder. |
| Workspace | The strip of the sample workspace was not changed in this pass. |

Found and fixed along the way:

- With one part of the screen for the whole story, a phone with its browser bars showing, such as 390 × 664 px, lost the scene. Each step now has a part of its own, and of the phones in the tests only 375 × 553 and 320 × 568 px read the story as an ordinary page.
- The longest words on the border pages reached the right edge. On those pages the camera now stands a little further back.
- The link to the last step of the story scrolled past its text. It now stops while the text is on screen.
- On a low, wide window a step's text ran into its details, after the texts moved into one column at the left. The details are set as single rows there, and a window where they would still meet reads the story as an ordinary page.
- A record ran past the edge of the screen at 800 × 600 px and on a phone.

Open, as before: a move to a page whose tab is not being painted logs one console error, and a printed homepage shows its skip link and leaves one sheet empty. Print was not looked at again in this pass.

Still to be checked: physical phones, assistive technology and Firefox. Motion was judged from frame captures in headless Chromium and in the system's WebKit.

Released as `ef65444`. The Vercel deployment completed and CI passed: 118 of 118 site tests, PostgreSQL ones included, and 1,705 of 1,705 application tests. On the live site the new stills and share image are served with a year's immutable cache, the old ones answer 404, and the 35 pages at 1440 × 900 and 390 × 844 px with motion showed no problem beyond the expected 404 of the unknown page.

## Smooth scrolling and a stage that is never empty

13 December 2026 · After the release of the S the strip was reported to stutter and lag, and in Safari not to open at all. This pass finds four causes and removes them. The strip looks as it did.

- **The story caught three times on the way down.** Cutting a record, the lettering of a step, held a frame for 30 to 80 ms in the system's WebKit, and it was done on the very frame that first showed its step, so the story stopped just as it turned. The three records are now cut before the strip is first seen, each in a task of its own, and again in a quiet moment after the amount or the screen's shape changes. A record also goes to the graphics chip with four channels, as the canvas holds it. The cost is that the strip appears a little later: 0.52 s instead of 0.43 s after the page starts loading, in the system's WebKit at 1440 × 900 px.
- **A scene at rest drew every frame.** At rest only the light drifts round the strip, yet the homepage drew 60 pictures a second from a canvas of up to 3.6 million pixels, keeping the graphics chip busy and a fanless laptop warm. A scene at rest is now drawn ten times a second, and on every frame again as soon as it is scrolled, resized or has something to do. The resolution steps down sooner on a device that falls behind.
- **A strip that failed left an empty stage.** Once scripts ran the homepage hid its still at once, and an error while drawing, a rejected start or a script that could not be loaded never brought it back. An error while drawing or a rejected start now hands the stage back to the still on every page, and on the homepage so does a script that cannot be loaded.
- **375-wide iPhones had no story.** With its browser bars showing, an iPhone mini, X, XS or 11 Pro (375 × 629 to 375 × 635 px) read the story as an ordinary page, because each text was measured below where it stands while it waits to rise. Texts are now measured where they stand, and those phones have the story. The note in the previous section that only 375 × 553 and 320 × 568 px read the story as an ordinary page was wrong for this reason.

| Acceptance area | Evidence |
| --- | --- |
| Build and regression | Locally the type check, lint, every repository check and the site suite passed: 119 tests, of which the two that need PostgreSQL were skipped. A new test holds that a scene at rest is drawn every 100 ms with one frame always pending, and on the very next frame once something wakes it. |
| Frames in the Safari engine | The story was scrolled through in six seconds at a steady pace in the system's WebKit, the engine of this Mac's Safari 18.6, counting every frame over 30 ms. The version now on the site dropped three to six frames of 32 to 79 ms in each of four runs at 1440 × 900 px, and three in a run at 390 × 664 px. This tree dropped none in five of six runs at 1440 × 900 px and none in the run at 390 × 664 px, whether the scroll began 0.7 s, 1.2 s or 3 s after the page started loading. The sixth, made while the page checks were running in another browser, dropped one frame of 35 ms. |
| Graphics load | Timed on this Mac's M1 in Chromium through ANGLE Metal, with one timer per frame: a moving frame of the story takes a median 6.5 ms of graphics time, against 6.9 ms for the version on the site, so a frame costs what it did. At rest the homepage is drawn 9.7 times a second instead of 60. Chromium showed no long animation frame while the story was scrolled. |
| Phones | The story plays at 375 × 629, 375 × 635, 375 × 667, 390 × 664, 393 × 659 and 430 × 739 px, and 375 × 553 and 320 × 568 px still read it as an ordinary page. At 375 × 635 px the story was filmed through every step: the strip stands in the band between each text and its details. |
| Failure | With WebGL2 refused, and with drawing made to throw on the first frame, the homepage showed its still in both cases. With drawing made to throw, the version now on the site showed an empty stage: its still was hidden and nothing was drawn in its place. |
| Public pages | 35 pages were opened in Chromium at 390 × 844 and 1440 × 900 px, with motion and with reduced motion. Across the 140 renders there were no axe violations, horizontal overflow, script errors or failed page resources. The corridor guide still switches currency and direction without an error. |
| Safari | In the system's WebKit the homepage story, its records, two inner pages and the moves between them were drawn without a page error, as they were before this pass. The report that the strip does not open in Safari was not reproduced on this Mac, and the device it came from is not known. In the window of an iPhone SE, 375 × 553 px, the S of the first screen stands mostly below the fold and the story reads as an ordinary page, so the strip is hardly seen there. |

Open, as before: a move to a page whose tab is not being painted logs one console error, and a printed homepage shows its skip link and leaves one sheet empty.

Still to be checked: Safari on a physical iPhone and on the Mac the report came from, Firefox, and assistive technology. Frame times were measured in headless Chromium and in the system's WebKit, not on a phone.

## A settlement played from end to end

13 December 2026 · "See a settlement" was a small form in three clicks: an amount field, a choice of USDT or USDC, and a dark summary card. It is now a show that opens the whole window and plays one sample payment by itself in fourteen seconds, on the corridor's level strip, with the record of each part standing under that part of the strip. Nothing in it is new commercial copy: the sample is the one the page already used (₹12,50,000 to Meridian Commerce, supplier invoice INV-10482), and it names no rate, fee or delivery time.

- **The payment is held at the border.** Preflight meets three checks and finds the supplier invoice missing; the coin is knocked back from the border, the border's label reads Held, and the record says that nothing is funded and no funds have moved. The invoice then arrives, the checks run again, and the coin crosses as a rupee. Matching the delivery to the invoice runs teal back along the strip and ends with a stamp.
- **It can be stopped and kept.** Skip to the end is there from the first frame, and reduced motion shows only the end. At the end the amount and the funding currency can be changed, which cuts the strip again, and a sample receipt is downloaded as one HTML file that opens offline and states the hold and that no funds moved. The workspace's own receipt sits behind its sign-in, so the sample builds its own and reads nothing from `/app/`.
- **A phone gets the same show.** The strip is a band along the top, the record of the part that is moving is open under it and scrolls there, and what has just happened is brought into view.

| Acceptance area | Evidence |
| --- | --- |
| Build and regression | Locally the type check, lint, every repository check and the site suite passed: 123 tests, of which the two that need PostgreSQL were skipped. A new suite holds the order of the beats, the hold until the invoice, the fifteen-second limit, the copy of the simulation and the absence of a rate, fee or time, every element the script looks for, a rule for every class the dialog names, the coin's path for five window shapes, and that the receipt reads nothing behind the workspace sign-in. |
| The show | Filmed in Chromium at 1440 × 900, 1366 × 768, 1280 × 640, 390 × 844 and 390 × 664 px through every beat: the strip does not move when the end's controls appear, the coin comes home inside the window, and on a 640 px high laptop the whole show fits without scrolling. |
| Controls | Skip moves focus to Explore the workspace and reads out a summary; a new amount and USDC reach the record, the words and the strip; the receipt downloads with the new amount and currency; Run again starts over; Escape closes; the preflight entries start at the checks; the page address `#settlement-demo` opens it; reduced motion shows the end without Run again. |
| Accessibility | axe on the open dialog, during the hold and at the end, at 1440 × 900, 1280 × 640 and 390 × 844 px: no violations, after two found on the way were fixed (a faded heading of a step not yet reached, and a scrolling record on a phone that a keyboard could not reach). |
| Safari | In the system's WebKit, the engine of this Mac's Safari 18.6, the show was played at 1440 × 900 and 390 × 844 px through the hold, the invoice, the crossing and the end, drawn as in Chromium. |
| Public pages | 35 pages were opened in Chromium at 1440 × 900 and 390 × 844 px with motion: no axe violations, horizontal overflow, script errors or failed page resources. They were not swept again with reduced motion in this pass; the show's own reduced-motion end was checked as above. |

Not yet checked: the show on a physical phone and in Firefox, and with a screen reader. The open items of the passes before stay open.
