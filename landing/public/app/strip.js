// The overview's strip is one settlement: what goes in on the left, what arrives on the
// right, and the colour between them as far along as the settlement is.
import { turningStrip } from '../ribbon/turn.js';
import { FOLDS } from '../ribbon/folds.js';
import { recall } from '../ribbon/stage.js';
import { money, settlementTimeline } from './data.js';

const STEPS = 5, SLOPE = 1.05;
const canvas = document.createElement('canvas');
canvas.setAttribute('aria-hidden', 'true');
let strip = null, started = false, face = null, slot = null, works = null;

// 0 is bare steel, 1 is the last milestone. A cancelled settlement never warms the strip.
export function stripLevel(record) {
  if (record.status === 'Cancelled') return -.4;
  const steps = settlementTimeline(record), done = steps.filter(step => step.phase === 'complete').length;
  if (done === STEPS) return 1.4;
  return (done + (steps[done].phase === 'pending' ? .12 : .62)) / STEPS;
}

// Each amount is led by the coin of its currency, so the sign is not written twice.
const bare = (value, currency) => money(value, currency).replace(/^\S+\s/, '');
const read = record => ({ from: bare(record.send, record.from), to: bare(record.receive, record.to), coins: [record.from, record.to], level: stripLevel(record), home: record.to === 'INR' ? 1 : 0 });
const present = () => { if (slot && works !== null) { slot.classList.toggle('is-live', works); slot.classList.toggle('is-still', !works); } };

export function showOnStrip(record) {
  face = read(record);
  slot?.style.setProperty('--front', `${Math.min(1, Math.max(0, face.level)) * 100}%`);
  strip?.turnTo(face);
}

// Coming in through the entry page, the coil that the code has just heated unrolls here.
function unrolled() {
  const past = FOLDS[recall('corridor')];
  if (!past || past === FOLDS.flat || past === FOLDS.corridor) return undefined;
  return past === FOLDS.access ? { ...past, heat: [.9, .1] } : past;
}

// The canvas outlives each render of the overview, and with it the strip's own state.
export function mountStrip(place, record) {
  slot = place;
  slot.append(canvas);
  present();
  showOnStrip(record);
  if (started) return;
  started = true;
  turningStrip({
    canvas, faces: [face, null], from: unrolled(), headroom: .2, spread: .5, most: 2.5, resolution: 2560, idle: false,
    // The strip runs the width of the window; what it says, and its heat, keep to the steps below.
    share: width => Math.min(1, (slot.closest('#workspace')?.clientWidth ?? width) / width),
    lines: { upper: 'SETTLEMENT READY · COMPLIANCE CLEARED · LIQUIDITY SECURED · PAYOUT CONFIRMED · SETTLED · ', lower: 'SAMPLE WORKSPACE · NO FUNDS MOVE · ' },
    marks: value => value ? [
      // The two amounts keep a clear space between them, however long they are.
      { text: value.from, coin: value.coins[0], at: .012, size: .4, room: .445 },
      { text: value.to, coin: value.coins[1], at: .988, size: .4, align: 'right', room: .445 },
    ] : [],
    heat: ({ level }, reach) => [SLOPE * reach * (2 * level - 1), -SLOPE],
    trade: value => value?.home ?? 1,
    onlost() { works = false; present(); },
  }).then(made => {
    strip = made; works = Boolean(made); present();
    strip?.turnTo(face);
  }, () => { works = false; present(); });
}
