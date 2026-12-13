// The site's pictograms. Each is drawn on a square of 32 units from a few strokes of ink and
// one length of strip, cut on the slant like the end of the strip itself. The same drawings
// are printed on a page as SVG and cut into the metal, so a page and its strip speak in the
// same signs. Pure data, so a test can check every mark without a browser.
//   ink    stroked, two units wide, with square ends
//   fill   small solid parts in the colour of the ink
//   strip  the length of strip, filled with the colours of a settlement
export const MARKS = {
  // Money and where it is held
  bank: { ink: 'M4 12 16 5l12 7Z M9 15v7 M16 15v7 M23 15v7', strip: 'M4.6 25h24l-1.2 4h-24Z' },
  card: { ink: 'M5 7h22a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z M7 20.5h6', strip: 'M4 11.5h24v4H4Z' },
  wallet: { ink: 'M27 13v-3a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h19a2 2 0 0 0 2-2v-3', strip: 'M21.5 14H30l-1.5 5H20Z' },
  treasury: { ink: 'M6.8 13h18L23 19H5Z M9.8 21h18L26 27H8Z', strip: 'M9.8 5h18L26 11H8Z' },
  token: { ink: 'M16 4l10.4 6v12L16 28 5.6 22V10Z', strip: 'M11.5 13.5h11l-1.5 5h-11Z' },
  rupee: { ink: 'M8 12.5h16 M11 7c4.5 0 7 2.2 7 5.5S15.5 18 11 18H8.5l10 10', strip: 'M8.9 5.5h16l-.9 3H8Z' },
  drop: { ink: 'M16 4c5 6.5 8 10.5 8 14.5a8 8 0 0 1-16 0C8 14.5 11 10.5 16 4Z', strip: 'M11.9 17h10l-.9 3h-10Z' },

  // Money on its way
  send: { ink: 'M19 9l7 7-7 7', strip: 'M4.2 14h17L20 18H3Z' },
  exchange: { ink: 'M5 11h21 M21 6l5 5-5 5 M11 16l-5 5 5 5', strip: 'M9.9 19.5h17.2l-.9 3H9Z' },
  route: { ink: 'M9 23a3 3 0 1 1-6 0a3 3 0 0 1 6 0Z M6 20v-5a5 5 0 0 1 5-5h1 M29 10a3 3 0 1 1-6 0a3 3 0 0 1 6 0Z', strip: 'M12.6 8h9l-1.2 4h-9Z' },
  border: { ink: 'M14 3v3 M14 8.5v3 M14 20.5v3 M14 26v3 M22 10l6 6-6 6', strip: 'M4.9 13h18l-1.8 6h-18Z' },
  batch: { ink: 'M3 13h6v6H3Z M9 16h5 M14 16l5-8h4 M14 16l5 8h4 M23 5.5 26 8l-3 2.5 M23 21.5l3 2.5-3 2.5', strip: 'M15.9 14.5h13l-.9 3h-13Z' },
  globe: { ink: 'M27 16a11 11 0 1 1-22 0a11 11 0 0 1 22 0Z M16 5c-5.5 6-5.5 16 0 22 M16 5c5.5 6 5.5 16 0 22', strip: 'M3.9 14.5h25l-.9 3h-25Z' },
  network: { ink: 'M19 7a3 3 0 1 1-6 0a3 3 0 0 1 6 0Z M10 24a3 3 0 1 1-6 0a3 3 0 0 1 6 0Z M28 24a3 3 0 1 1-6 0a3 3 0 0 1 6 0Z M14.6 9.7 8.4 21.3 M17.4 9.7l6.2 11.6', strip: 'M11.4 22.5h10l-.9 3h-10Z' },

  // The record of it
  invoice: { ink: 'M8 4h11l6 6v18H8Z M19 4v6h6 M12 15h9 M12 19h6', strip: 'M12.9 22h9l-.9 3h-9Z' },
  receipt: { ink: 'M7 4h18v24l-3-2-3 2-3-2-3 2-3-2-3 2Z M11 10h10 M11 14h6', strip: 'M11.9 18h10l-.9 3h-10Z' },
  evidence: { ink: 'M8 4h11l6 6v18H8Z M19 4v6h6', strip: 'M12.4 17.9l2.4 2.5 5.9-6.9 2.2 2-7.9 9.3-4.8-4.7Z' },
  match: { ink: 'M4 7h9v18H4Z M19 7h9v18h-9Z', strip: 'M8.6 14h18l-1.2 4h-18Z' },
  checklist: { ink: 'M5 6h4v4H5Z M13 8h14 M13 16h14 M5 22h4v4H5Z M13 24h14', strip: 'M6.2 14h4L9 18H5Z' },
  chart: { ink: 'M5 4v24 M8 7h9v4H8Z M8 21h6v4H8Z', strip: 'M8 14h17.2L24 18H8Z' },
  book: { ink: 'M16 8c-3-2-7-2.5-12-2v19c5-.5 9 0 12 2 3-2 7-2.5 12-2V6c-5-.5-9 0-12 2Z M16 8v19', strip: 'M19.9 12h6l-.9 3h-6Z' },
  calendar: { ink: 'M5 7h22v20H5Z M5 13h22 M10 4v5 M22 4v5 M9 23h7', strip: 'M9.9 16.5h11l-.9 3h-11Z' },

  // Who is party to it
  user: { ink: 'M20.5 9.5a4.5 4.5 0 1 1-9 0a4.5 4.5 0 0 1 9 0Z', strip: 'M8.4 18h18L24 26H6Z' },
  users: { ink: 'M15 10a4 4 0 1 1-8 0a4 4 0 0 1 8 0Z M25 10a4 4 0 1 1-8 0a4 4 0 0 1 8 0Z', strip: 'M6.4 18h22L26 26H4Z' },
  business: { ink: 'M6 11h20a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V13a2 2 0 0 1 2-2Z M12 11V8a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v3', strip: 'M13.2 16h7L19 20h-7Z' },
  entity: { ink: 'M6 26V7h12v19 M18 13h8v13 M10 11.5h4 M10 15.5h4 M10 19.5h4', strip: 'M3.9 26h26l-.9 3h-26Z' },
  store: { ink: 'M6 15v12h20V15 M13 27v-7h6v7', strip: 'M5.9 6h23L27 12.5H4Z' },
  platform: { ink: 'M5 5h9v9H5Z M18 5h9v9h-9Z M5 18h9v9H5Z', strip: 'M19.7 18H28l-2.7 9H17Z' },
  desk: { ink: 'M4 14h24 M8 14v13 M24 14v13', strip: 'M11.5 7h11L21 12H10Z' },
  terminal: { ink: 'M9 4h14v24H9Z M12 8h8v5h-8Z', fill: 'M12 16.5h2v2h-2Z M15 16.5h2v2h-2Z M18 16.5h2v2h-2Z', strip: 'M5.9 21.5h22l-.9 3h-22Z' },
  cart: { ink: 'M3 6h4l3 14h15l3-10H9', fill: 'M13.5 25.5a2 2 0 1 1-4 0a2 2 0 0 1 4 0Z M25.5 25.5a2 2 0 1 1-4 0a2 2 0 0 1 4 0Z', strip: 'M12.9 13h11l-.9 3h-11Z' },
  truck: { ink: 'M3 9h15v13H3Z M18 13h6l4 5v4H18 M10.5 24.5a2.5 2.5 0 1 1-5 0a2.5 2.5 0 0 1 5 0Z M25.5 24.5a2.5 2.5 0 1 1-5 0a2.5 2.5 0 0 1 5 0Z', strip: 'M6.4 13.5h9l-.9 3h-9Z' },
  game: { ink: 'M10 9h12a7 7 0 0 1 7 7v3a4 4 0 0 1-7.2 2.4L20.5 20h-9l-1.3 1.4A4 4 0 0 1 3 19v-3a7 7 0 0 1 7-7Z M10 12.5v5 M7.5 15h5', strip: 'M20.4 13.5h5l-.9 3h-5Z' },
  contact: { ink: 'M5 6h22v15H14l-6 5v-5H5Z M10 17h7', strip: 'M9.9 10.5h12l-.9 3h-12Z' },
  voice: { ink: 'M12 9a4 4 0 0 1 8 0v6a4 4 0 0 1-8 0Z M7 14a9 9 0 0 0 18 0 M16 23v3', strip: 'M10.9 26h11l-.9 3h-11Z' },

  // The checks around it
  shield: { ink: 'M16 4l10 3v8c0 6.5-4.2 10.6-10 13C10.2 25.6 6 21.5 6 15V7Z', strip: 'M12.1 14.9l2.4 2.5 5.9-6.9 2.2 2-7.9 9.3-4.8-4.7Z' },
  seal: { ink: 'M27 16a11 11 0 1 1-22 0a11 11 0 0 1 22 0Z', strip: 'M12.1 14.9l2.4 2.5 5.9-6.9 2.2 2-7.9 9.3-4.8-4.7Z' },
  purpose: { ink: 'M4 8h14l10 8-10 8H4Z', fill: 'M10.6 16a1.8 1.8 0 1 1-3.6 0a1.8 1.8 0 0 1 3.6 0Z', strip: 'M14.2 14h8L21 18h-8Z' },
  flag: { ink: 'M7 4v24', strip: 'M8 6h19l-2.7 9H8Z' },
  key: { ink: 'M16 16a6 6 0 1 1-12 0a6 6 0 0 1 12 0Z M23 18v5 M27.5 18v3.5', strip: 'M16.9 14.5h13l-.9 3h-13Z' },
  lock: { ink: 'M10 14v-4a6 6 0 0 1 12 0v4 M6 14h20v14H6Z', strip: 'M13.2 19h7L19 23h-7Z' },
  review: { ink: 'M22 14a8 8 0 1 1-16 0a8 8 0 0 1 16 0Z', strip: 'M19.6 21.7l2.1-2.1 7.1 7.1-2.1 2.1Z' },
  eye: { ink: 'M3 16c3.5-6 8-9 13-9s9.5 3 13 9c-3.5 6-8 9-13 9s-9.5-3-13-9Z', strip: 'M14.8 13h5L18 19h-5Z' },
  clock: { ink: 'M27 16a11 11 0 1 1-22 0a11 11 0 0 1 22 0Z M16 9v7', strip: 'M16.9 14.5h7l-.9 3h-7Z' },
  pulse: { ink: 'M3 16h6l3-7 5 14 3-7h2', strip: 'M23.9 14.5h6l-.9 3h-6Z' },
  alert: { ink: 'M16 5l12 21H4Z', fill: 'M15.2 21h2v2h-2Z', strip: 'M15.1 12h3l-.9 7h-1.5Z' },
  sliders: { ink: 'M4 8h13 M25 8h3 M4 16h6 M18 16h10 M4 24h15 M27 24h1 M19 5.5h4v5h-4Z M21 21.5h4v5h-4Z', strip: 'M11.7 13.5h6l-1.5 5h-6Z' },
  code: { ink: 'M11 9l-7 7 7 7 M21 9l7 7-7 7', strip: 'M17.6 7h3l-6.2 18h-3Z' },
};

// The sign each currency goes by, and whether it is a digital one. A digital coin is six-sided.
export const COINS = { INR: ['₹'], USD: ['$'], EUR: ['€'], GBP: ['£'], AED: ['Dh'], SGD: ['S$'], USDT: ['$', true], USDC: ['$', true], EURC: ['€', true] };

// The colours of a settlement, as the strip of a mark carries them. Every page has this
// gradient in its header; where it cannot be reached, as in print, the strip is ink.
export const HEAT = [[0, '#f28a00'], [.2, '#fd990a'], [.38, '#e3ae1c'], [.52, '#93b53c'], [.68, '#169f78'], [1, '#00837c']];
export const heatGradient = `<linearGradient id="strip-heat">${HEAT.map(([at, colour]) => `<stop offset="${at}" stop-color="${colour}"/>`).join('')}</linearGradient>`;
const STRIP = 'class="mark-strip" fill="url(#strip-heat) currentColor"';
// Where the rupee sits inside its coin, and how heavy its strokes must be drawn to match the rim.
export const RUPEE_IN_COIN = { x: 6.1, y: 5.95, scale: .6 };

// A coin as SVG. The rupee is the site's own drawing, with a length of strip for its top bar:
// it is the one coin in colour.
export function coin(code, extra = '') {
  const [sign, digital] = COINS[code] ?? [];
  if (!sign) throw new RangeError(`No coin is called ${code}`);
  const rim = `<path class="mark-ink" pathLength="1" d="${digital ? 'M16 2.6l11.6 6.7v13.4L16 29.4 4.4 22.7V9.3Z' : 'M16 3a13 13 0 1 1 0 26a13 13 0 1 1 0-26Z'}"/>`;
  const { x, y, scale } = RUPEE_IN_COIN;
  const face = code === 'INR'
    ? `<g transform="translate(${x} ${y}) scale(${scale})"><path class="mark-ink coin-rupee" pathLength="1" d="${MARKS.rupee.ink}"/><path ${STRIP} d="${MARKS.rupee.strip}"/></g>`
    : `<text class="coin-sign${sign.length > 1 ? ' coin-sign--pair' : ''}" x="16" y="${sign.length > 1 ? 20 : 21.9}" text-anchor="middle">${sign}</text>`;
  return `<svg class="mark coin${extra ? ' ' + extra : ''}" data-coin="${code}" viewBox="0 0 32 32" aria-hidden="true" focusable="false">${rim}${face}</svg>`;
}

// A mark as SVG.
export function mark(name, extra = '') {
  const { ink, fill, strip } = MARKS[name] ?? {};
  if (!ink) throw new RangeError(`No mark is called ${name}`);
  return `<svg class="mark${extra ? ' ' + extra : ''}" data-mark="${name}" viewBox="0 0 32 32" aria-hidden="true" focusable="false"><path class="mark-ink" pathLength="1" d="${ink}"/>${fill ? `<path class="mark-fill" d="${fill}"/>` : ''}<path ${STRIP} d="${strip}"/></svg>`;
}
