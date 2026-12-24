// Speaking instead of typing. The browser's own speech service turns what is said into words;
// nothing here sends them anywhere. A page that has a field to fill gives `createVoice` the
// words already written, and is told the new ones as they come. A pause ends it.
const Recognition = globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition;
export const canListen = Boolean(Recognition);
export const UNHEARD = 'Nothing was heard. Try again, or type instead.';
const FAILED = {
  'not-allowed': 'The microphone is off for this page. Allow it in your browser, or type instead.',
  'service-not-allowed': 'Speech is turned off in this browser. Type instead.',
  'no-speech': UNHEARD,
  'audio-capture': 'No microphone was found. Type instead.',
  network: 'The speech service could not be reached. Type instead.',
};
function language() {
  const tags = navigator.languages?.length ? navigator.languages : [navigator.language || 'en-US'];
  return tags.find(tag => /^en-[a-z]{2}$/i.test(tag)) ?? (tags.some(tag => /-IN$/i.test(tag)) ? 'en-IN' : 'en-US');
}

// `before` returns the words already in the field, `write` is given all of them each time more
// are heard, `turn` is told when listening starts and stops, and `end` how it ended: what went
// wrong, if anything did, whether any words came, and whether the page itself broke it off.
export function createVoice({ before, write, turn, end }) {
  let session = null;
  function start(lang = language()) {
    const recognition = new Recognition(), said = before().trim(), base = said ? `${said} ` : '';
    Object.assign(recognition, { lang, continuous: true, interimResults: true, maxAlternatives: 1 });
    const own = { recognition, any: false, quiet: 0, failed: '', retry: false, aborted: false };
    const hush = wait => { clearTimeout(own.quiet); own.quiet = setTimeout(() => recognition.stop(), wait); };
    recognition.onresult = event => {
      let words = [...event.results].map(result => result[0].transcript.trim()).filter(Boolean).join(' ').replace(/\s+/g, ' ');
      if (!base) words = words.charAt(0).toUpperCase() + words.slice(1);
      own.any ||= Boolean(words);
      write(base + words);
      hush(2600);
    };
    recognition.onerror = event => {
      if (event.error === 'language-not-supported' && lang !== 'en-US') { own.retry = true; return; }
      if (event.error === 'aborted') own.aborted = true;
      else own.failed = FAILED[event.error] ?? 'Speech stopped. Try again, or type instead.';
    };
    recognition.onend = () => {
      clearTimeout(own.quiet);
      if (session !== own) return;
      session = null;
      if (own.retry) { start('en-US'); return; }
      turn(false);
      end(own);
    };
    try { recognition.start(); } catch { end({ failed: 'Speech could not start. Type instead.', any: false, aborted: false }); return; }
    session = own;
    turn(true);
    hush(9000);
  }
  return { get on() { return Boolean(session); }, start: () => start(), stop: () => session?.recognition.stop(), abort: () => session?.recognition.abort() };
}
