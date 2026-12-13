// The corridor planner: say or type what the business needs to move, in your own words, and the
// brief writes itself beside it. The words that were understood are marked under the text, the
// facts read from them stand in a row for a tap to correct, the strip runs the corridor they
// describe, and sending asks only who is sending. The words are read in the browser: nothing
// reaches INRSettle until the brief is sent.
import { arrow } from './marks.mjs';
import { mark } from '../public/marks.js';
import { START, ends, view } from '../public/phrase-model.js';
import { briefRow, esc, routeMarkup } from '../public/phrase-view.js';

// The clocks hold their room before the script tells the hour, so nothing below them moves when
// it does. The hour they are written with is fixed, so the page builds the same every time.
const waiting = ends(START, new Date('2026-01-15T12:00:00Z'));

// Three ways in, each a whole brief in a few words. The field suggests them while it is empty.
export const EXAMPLES = [
  ['A SaaS company paying India', 'We’re a SaaS company in Germany paying developers in India, about €80k a month.'],
  ['An Indian exporter paid in dollars', 'We’re an IT services firm in Bangalore. Our US clients pay our invoices in dollars, about $250k a month.'],
  ['Payouts to sellers in India', 'Marketplace in Dubai paying out sellers in India from USDT, starting next month.'],
];

// What the brief listens for, until it has something to write.
const LISTENS = [['business', 'What your business does'], ['entity', 'Where it is based'], ['border', 'Which way the money goes'],
  ['exchange', 'Which currency'], ['purpose', 'What the payments are for'], ['chart', 'Roughly how much']];

const sheet = brief => `<aside class="sheet planner-brief" id="brief" aria-labelledby="brief-name" data-tone="${brief.tone}" data-empty tabindex="-1" data-enter>
          <div class="sheet-head"><img src="/assets/inrsettle-wordmark.svg" width="923" height="84" alt=""><p id="brief-name">Corridor brief</p></div>
          <div class="brief-empty" data-brief="empty">
            <p class="brief-empty-title">Your brief writes itself here.</p>
            <p>As you type or speak, it notes:</p>
            <ul class="brief-listen">${LISTENS.map(([name, text]) => `<li>${mark(name)}<span>${text}</span></li>`).join('')}</ul>
            <p class="brief-empty-fine">Whatever you leave out stays open. Tap it to settle it, or leave it for the team.</p>
          </div>
          <div class="brief-made" data-brief="made">
            <p class="brief-status" data-brief="status">${esc(brief.status)}</p>
            <h2 class="brief-route" id="brief-title" data-brief="route">${routeMarkup(START, brief)}</h2>
            <p class="brief-way" data-brief="way">${esc(brief.way)}</p>
            <div class="brief-do" data-brief="actions">
              <button class="button" type="button" data-send>Send this brief ${arrow}</button>
              <span class="brief-more"><button class="text-link" type="button" data-open>Open as a document</button><button class="text-link" type="button" data-copy>Copy link</button></span>
            </div>
            <p class="brief-say" data-brief="say" role="status"></p>
            <h3 class="brief-label" data-brief="label">What to prepare</h3>
            <dl class="sheet-rows brief-rows" data-brief="items">${brief.items.map(briefRow).join('')}</dl>
            <p class="brief-note" data-brief="summary">${esc(brief.summary)}</p>
          </div>
          <noscript><p class="brief-note">This page writes the brief with a script in your browser. Without it, email <a href="mailto:info@inrsettle.com">info@inrsettle.com</a> or use the <a href="/request">full intake form</a>.</p></noscript>
          <span class="microprint" aria-hidden="true"></span>
        </aside>`;

// Sending asks for the person behind the words, in a sentence of its own.
const send = `<dialog class="send-brief" id="send-brief" aria-labelledby="send-title">
      <form class="send-form" id="send-form" method="post" action="/api/opportunities" novalidate>
        <div class="send-head"><h2 id="send-title">Send this brief</h2><button class="send-close" type="button" data-close aria-label="Close and keep editing"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div>
        <p class="send-quote" data-quote></p>
        <p class="send-who">I’m <span class="keep"><label class="inline-field"><span class="sr-only">Your name</span><input name="name" maxlength="100" minlength="2" required autocomplete="name" placeholder="your name"></label> at</span> <span class="keep"><label class="inline-field"><span class="sr-only">Legal or trading name</span><input name="company" maxlength="150" minlength="2" required autocomplete="organization" placeholder="company"></label>.</span> Write to me at <span class="keep"><label class="inline-field inline-field--wide"><span class="sr-only">Work email</span><input name="email" type="email" maxlength="254" required autocomplete="email" placeholder="work email"></label>.</span></p>
        <label class="field send-note" for="send-note">Anything else the team should know? <span>Optional</span><textarea id="send-note" name="note" maxlength="280" rows="2" aria-describedby="send-sensitive"></textarea></label>
        <p class="send-fine" id="send-sensitive">Use business information only. Keep bank details, identity documents, customer data, wallet addresses and credentials out of the brief.</p>
        <div class="brief-trap" aria-hidden="true"><label>Leave empty<input name="website" tabindex="-1" autocomplete="off"></label></div>
        <label class="check"><input name="consent" type="checkbox" required><span>I agree to the use of this information to assess and respond to my inquiry under the <a href="/privacy">inquiry privacy notice</a>.</span></label>
        <label class="check" data-introduction hidden><input name="introduction" type="checkbox" disabled><span>Consider me for a possible INRP2P introduction. Ask me to confirm the recipient and information before sharing. This is optional.</span></label>
        <div class="send-do"><button class="button" type="submit" data-submit>Send brief ${arrow}</button><button class="text-link" type="button" data-close>Keep editing</button></div>
        <p class="send-status" data-intake role="status" tabindex="-1"></p>
      </form>
    </dialog>`;

// One chooser serves every fact: a list of what it can be, and a box to type a place.
const chooser = `<div class="chooser" id="chooser" role="dialog" aria-labelledby="chooser-title" hidden>
      <p class="chooser-title" id="chooser-title"></p>
      <label class="chooser-find" hidden><span class="sr-only">Type a country or region</span><input type="text" maxlength="100" autocomplete="off" spellcheck="false" placeholder="Type a country or region" aria-controls="chooser-list"></label>
      <ul class="chooser-list" id="chooser-list" role="listbox" aria-labelledby="chooser-title" tabindex="0"></ul>
    </div>`;

// The field is sized by an echo of its own words, so it grows with them; until there are words,
// the echo holds the longest suggestion, so the suggestions never change its height.
const longest = EXAMPLES.map(([, words]) => words).sort((a, b) => b.length - a.length)[0];

export function phrasePage(page, { crumb, stills, worded }) {
  const brief = view(START);
  return `<section class="planner" aria-labelledby="page-title">
      <div class="planner-grid page">
        <div class="planner-say">
          ${crumb(page)}
          <h1 class="planner-title" id="page-title" data-enter aria-label="${esc(page.heading)}">${worded(page.heading)}</h1>
          <div class="ask" data-enter data-empty>
            <div class="ask-field">
              <div class="ask-echo" aria-hidden="true" data-echo>${esc(longest)}</div>
              <textarea id="ask" name="ask" rows="3" maxlength="600" autocomplete="off" spellcheck="false" aria-label="What your business needs to pay or receive, in your own words" aria-describedby="ask-note" placeholder="${esc(EXAMPLES[0][1])}" data-examples="${esc(JSON.stringify(EXAMPLES.map(([, words]) => words)))}"></textarea>
            </div>
            <div class="ask-bar">
              <p class="ask-status" data-ask-status role="status"></p>
              <button class="text-link ask-clear" type="button" data-clear hidden>Clear</button>
              <button class="ask-voice" type="button" data-voice hidden>${mark('voice')}<span data-voice-label>Speak</span></button>
            </div>
          </div>
          <p class="ask-note" id="ask-note">Type it<span data-voice-note> or say it</span>, in your own words. <span data-voice-note>Speech is turned into text by your browser’s own speech service, such as Google’s in Chrome or Apple’s in Safari. </span>Nothing reaches INRSettle until you send the brief.</p>
          <noscript><p class="ask-note">This page reads your words with a script in your browser. Without it, email <a href="mailto:info@inrsettle.com">info@inrsettle.com</a> or use the <a href="/request">full intake form</a>.</p></noscript>
          <div class="ask-try" data-try><span class="ask-try-label">Try</span>${EXAMPLES.map(([label, words]) => `<button class="ask-example" type="button" data-example="${esc(words)}">${esc(label)}</button>`).join('')}</div>
          <ul class="heard" data-heard aria-label="What the brief has understood. Choose one to change it" hidden></ul>
          <p class="phrase-held" id="phrase-held" hidden>${mark('alert')}<span>INRSettle does not accept this activity, so there is no brief to send. Change what the payments are for to go on.</span></p>
          <div class="corridor-stage planner-stage" aria-hidden="true"><canvas data-corridor-ribbon data-first data-from="${START.currency}" data-to="${START.settlementCurrency}"></canvas><p class="sides" aria-hidden="true"><span>Abroad</span><span>Border</span><span>India</span></p><picture><source media="(min-width: 100rem)" srcset="${stills}/corridor-usd-wide.webp"><img class="fold-still corridor-still" src="${stills}/corridor-usd.webp" width="1600" height="720" alt="" loading="lazy" decoding="async"></picture></div>
          <p class="planner-clocks is-waiting" data-clocks><span data-clock="abroad">${waiting.abroad}</span><span class="planner-gap" data-clock="gap">${waiting.gap}</span><span data-clock="india">${waiting.india}</span></p>
          <a class="planner-dock" href="#brief" data-dock hidden><span class="dock-status" data-dock="status"></span><span class="dock-route" data-dock="route"></span><span class="dock-go">See the brief</span></a>
        </div>
        ${sheet(brief)}
      </div>
    </section>
    ${send}
    ${chooser}`;
}
