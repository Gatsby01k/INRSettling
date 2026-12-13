// How an amount is written. Nothing here draws, so a page can use it without loading the strip.

export const rupees = value => '₹' + new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(value);
// The sender writes the amount as the world groups it, and India reads it in lakh.
export const world = value => new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(value);

// An amount as an Indian cheque spells it: in crore, lakh and thousand.
const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const tens = n => n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '');
const hundreds = n => [n >= 100 ? ONES[Math.floor(n / 100)] + ' hundred' : '', tens(n % 100)].filter(Boolean).join(' ');
export function rupeesInWords(value) {
  const n = Math.floor(Math.max(0, value));
  const parts = [[Math.floor(n / 1e7), 'crore'], [Math.floor(n / 1e5) % 100, 'lakh'], [Math.floor(n / 1e3) % 100, 'thousand'], [n % 1000, '']];
  const words = parts.filter(([count]) => count).map(([count, unit]) => hundreds(count) + (unit && ' ' + unit)).join(' ') || 'zero';
  return `Rupees ${words} only`;
}
// The same amount on the two scales a cross-border team meets: lakh and crore in India,
// million and billion elsewhere. A rounded figure says so.
const scaled = (n, steps) => {
  const [size, name] = steps.find(([size]) => n >= size) ?? [], share = n / size, shown = Math.floor(share * 100) / 100;
  return size ? `${shown === share ? '' : '≈ '}${shown} ${name}` : '';
};
export const scales = value => {
  const n = Math.floor(Math.max(0, value));
  return n < 1e5 ? '' : [scaled(n, [[1e7, 'crore'], [1e5, 'lakh']]), scaled(n, [[1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']])].join(' · ');
};
