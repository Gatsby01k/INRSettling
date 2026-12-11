import {escapeHtml as esc} from './data.js';

export const currencies = {
  INR: {name:'Indian rupee',file:'inr.svg'},
  USDC: {name:'USD Coin',file:'usdc.svg'},
  USDT: {name:'Tether USD',file:'usdt.svg'},
  EURC: {name:'Euro Coin',file:'eurc.png'},
  AED: {name:'UAE dirham',file:'aed.svg'},
  USD: {name:'US dollar',file:'usd.svg'},
  SGD: {name:'Singapore dollar',file:'sgd.svg'}
};

export function currencyIcon(code,modifier='') {
  const asset=currencies[code];
  if(!asset)return `<span class="asset-icon asset-icon--unknown" aria-label="${esc(code)}">${esc(code.slice(0,3))}</span>`;
  return `<span class="asset-icon asset-icon--${code.toLowerCase()} ${modifier}" role="img" aria-label="${asset.name}"><img src="/assets/currencies/${asset.file}" width="32" height="32" alt="" decoding="async"></span>`;
}

export function currencyPair({from,to}) {
  return `<span class="route">${esc(from)}<svg viewBox="0 0 16 12" role="img" aria-label="to"><path d="M1 6h13m-4.5-4.5L14 6l-4.5 4.5"/></svg>${esc(to)}</span>`;
}
