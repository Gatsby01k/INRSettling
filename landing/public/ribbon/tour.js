// The strip of "See a settlement": the corridor's level strip, abroad on the left and India on
// the right, the border between them where it turns over. One coin carries the sample payment
// along it, in time with the show the dialog plays, whose second `clock` gives:
//   dropped abroad, the coin is carried towards the border and the instruction is cut behind it;
//   a check runs along the record and stops at the coin, which is held at the border while the
//   supplier invoice is missing; once the invoice is attached the check runs again and the
//   steel behind it warms; the coin is carried over, turning from the sender's six-sided coin
//   into a rupee, and the delivery is cut behind it; matching it to the invoice runs back
//   along the strip and leaves it teal from end to end.
import { LENGTH, clamp, ease, lerp } from './fold.js';
import { BORDER, COOL, TURN, TURNED, WARM, turnsAt } from './folds.js';
import { createStage, nameSides } from './stage.js';
import { drawRecord } from './surface.js';

const STEEL = [-.7, 0];
const span = (t, [from, to]) => clamp((t - from) / (to - from));
const beam = share => share > 0 && share < 1 ? Math.sqrt(Math.sin(Math.PI * share)) * .5 : 0;

// How a stage of this shape shows the strip, and where on it the coin starts, waits and comes
// home. A record is only seen behind the coin that carries it, so each side's lettering ends
// short of where the coin stops. All in strip units.
export function places(aspect) {
  const scale = clamp(aspect / 2.6, 1.05, 1.6), seen = aspect / scale, view = seen >= 1.8 ? 'wide' : 'close', turn = TURN[view];
  const fold = TURNED[view], pose = { anchor: (BORDER - turn / 2) / LENGTH, yaw: 0, pitch: 1.24, x: -turn / 2 * scale, y: .02, scale };
  const edge = turnsAt(fold, pose, turn) ?? BORDER;
  // A coin stands nearer the lens than the metal, so it is kept further from the window's edge
  // the more strip the window shows.
  const start = edge - seen + .3, rest = edge - turn / 2 - .02, home = edge + seen * .94 - .45;
  return { fold, pose, edge, seen, turn, start, rest, home, abroad: [start - .1, rest - .28], india: [edge + turn / 2 + .18, home - .28] };
}

// The two records the strip carries: the instruction abroad, written as the sender groups the
// amount, and the delivery in India, read in lakh, first delivered and then matched.
function records({ abroad, india }, { sent, received }) {
  const from = abroad[0] - .05, length = india[1] + .05 - from, at = x => (x - from) / length, room = ([a, b]) => (b - a) / length;
  const front = [{ text: sent, icon: 'rupee', at: at(abroad[0]), line: .5, size: .34, room: room(abroad) }];
  const under = status => [
    { text: received, icon: 'rupee', at: at(india[0]), line: .44, size: .3, room: room(india) },
    { text: status, ...(status === 'MATCHED' ? { icon: 'seal' } : {}), at: at(india[0]), line: .8, size: .09, track: .12, room: room(india) },
  ];
  return { from, length, delivered: { front, under: under('DELIVERED') }, matched: { front, under: under('MATCHED') } };
}

// Where everything is at second `t` of the show.
export function moment(t, spot, beats) {
  const { edge, start, rest, home } = spot;
  const drop = span(t, beats.drop), carry = ease(span(t, beats.write)), crossing = ease(span(t, beats.cross));
  // Where the check finds the invoice missing, the coin is knocked back from the border and
  // settles where it stood.
  const knock = t >= beats.hold[0] ? Math.min(1, (t - beats.hold[0]) / .7) : 0;
  const recoil = knock > 0 && knock < 1 ? .07 * Math.sin(knock * Math.PI * 2.5) * (1 - knock) ** 2 : 0;
  const at = t < beats.cross[0] ? lerp(start, rest, carry) - recoil : lerp(rest, home, crossing);
  // Through the turn the coin rises a little off the metal, and changes faces where the strip
  // stands on its edge.
  const inTurn = clamp((at - (edge - spot.turn / 2)) / spot.turn);
  const coin = { at, side: at < edge ? 1 : -1, flip: at < edge ? 0 : 1, size: ease(drop), lift: .32 * (1 - drop * drop) + .22 * Math.sin(Math.PI * inTurn), round: clamp((at - edge + .15) / .3), face: at > edge ? 1 : 0 };

  // The checks: the first stops at the coin and waits there while the invoice is missing, the
  // second runs the length of the record and warms it, and the match runs back from home.
  const front = rest + .14;
  let scan = [start, .13, 0];
  if (t >= beats.check[0] && t < beats.hold[0]) { const s = span(t, beats.check); scan = [lerp(start - .2, front, ease(s)), .13, s < .5 ? beam(s) : .5]; }
  else if (t >= beats.hold[0] && t < beats.attach[1]) scan = [front, .13, (.36 + .14 * Math.cos((t - beats.hold[0]) * Math.PI * 1.6)) * (1 - span(t, beats.attach))];
  else if (t >= beats.ready[0] && t < beats.ready[1]) { const s = span(t, beats.ready); scan = [lerp(start - .2, front, ease(s)), .13, beam(s)]; }
  else if (t >= beats.match[0] && t < beats.match[1]) { const s = span(t, beats.match); scan = [lerp(home + .2, start - .2, ease(s)), .13, beam(s)]; }

  const warmed = t < beats.ready[0] ? null : t < beats.cross[0] ? lerp(start - .2, front, ease(span(t, beats.ready))) : edge;
  const matched = lerp(edge, start - .6, ease(span(t, beats.match)));
  const held = t >= beats.hold[0] && t < beats.attach[1] ? (1 - span(t, beats.attach)) * (.7 + .3 * Math.cos((t - beats.hold[0]) * Math.PI * 1.6)) : 0;
  return {
    heat: STEEL,
    warm: warmed === null ? [0, WARM, 0] : [warmed, WARM, 1],
    cool: t < beats.cross[0] ? [0, 0, COOL, 0] : [Math.min(edge, matched), coin.at >= home - .01 ? home + 9 : Math.max(edge, at), COOL, 1],
    border: [edge, 1, .4 + .6 * held],
    scan, coin,
    reveal: [at - .2, 1, 1],
    // The delivery reads MATCHED from the moment the match passes over it.
    key: t >= beats.match[0] && scan[0] < (spot.india[0] + spot.india[1]) / 2 || t >= beats.match[1] ? 'matched' : 'delivered',
  };
}

// A task of its own, so the work before it and after it never shares a frame.
const pause = () => new Promise(resolve => setTimeout(resolve, 0));
const frames = count => new Promise(resolve => { const next = () => (count-- > 0 ? requestAnimationFrame(next) : resolve()); next(); });

export async function tourStrip({ canvas, sides, beats, clock, playing, amounts }) {
  let spot = null, made = null, stage = null, cutFor = '', cutting = null;
  // The two records are cut for the stage's size, each in a task of its own and never inside
  // a frame: cut in the frame that first shows them, they held it for a quarter of a second
  // in Safari, just as the coin was dropped. Until a new cut is ready the last one is drawn.
  function cut(width, height) {
    const size = `${Math.round(width)}x${Math.round(height)}`;
    if (size === cutFor) return Promise.resolve();
    if (cutting?.size === size) return cutting.done;
    const job = { size };
    cutting = job;
    job.done = (async () => {
      const next = records(places(width / height), amounts()), resolution = Math.min(4096, Math.max(2048, Math.round(width * 1.6)));
      const cuts = {};
      for (const key of ['delivered', 'matched']) {
        await pause();
        if (cutting !== job) return;
        cuts[key] = drawRecord(next[key].front, { under: next[key].under, length: next.length, resolution });
      }
      await pause();
      if (cutting !== job) return;
      stage.metal.setRecord('delivered', cuts.delivered);
      stage.metal.setRecord('matched', cuts.matched);
      made = next; cutFor = size; cutting = null;
      stage.run.wake();
    })();
    return job.done;
  }
  stage = await createStage({
    canvas, limit: 2.4e6, sharp: 1.5,
    frame({ clock: time, still, resized, aspect, height, width }) {
      if (resized || !spot) spot = places(aspect);
      if (stage) cut(width, height);
      const t = still ? beats.end : clock(), now = moment(t, spot, beats);
      const state = {
        fold: spot.fold, pose: spot.pose, heat: now.heat, warm: now.warm, cool: now.cool, border: now.border,
        turned: 1, quiet: 1, calm: 1, clock: time, flow: 0, scan: now.scan, reveal: now.reveal, coin: now.coin,
        record: made ? { key: now.key, at: made.from, length: made.length, mix: 1 } : { mix: 0 },
      };
      nameSides(sides, state, aspect, height);
      return { ...state, busy: !still && playing() };
    },
  });
  if (!stage) return null;
  stage.run.wake();
  return {
    ...stage,
    // Everything the first frame of the show needs: the records cut and one picture drawn
    // with them, which makes the browser ready every program and texture it draws with.
    async prime() {
      const { width, height } = canvas.getBoundingClientRect();
      if (width && height) await cut(width, height);
      stage.run.wake();
      await frames(2);
    },
    recut() { cutFor = ''; cutting = null; const { width, height } = canvas.getBoundingClientRect(); if (width && height) cut(width, height); },
  };
}
