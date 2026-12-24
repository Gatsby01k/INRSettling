// The scene that closes the homepage: the payment comes in over the horizon and lands in India
// at night. The camera sinks towards the ground as the visitor scrolls down to it.
import { drawEarth } from './earth.js';
import { clamp, ease } from './fold.js';
import { BEAT, landing, viewOver } from './landing.js';
import { createStage, inked, present, written } from './stage.js';

function scene(canvas) {
  const copy = canvas.closest('section').querySelectorAll('h2, .lead, .button');
  let stage = null, beat = 2, down = null, told = [], foot = 1;
  addEventListener('scroll', () => stage?.run.wake(), { passive: true });
  return createStage({
    canvas, limit: 2.8e6,
    frame({ clock, step, still, resized, aspect, height }) {
      if (resized) {
        const unit = 2 / height, frame = canvas.getBoundingClientRect();
        told = written([...copy].map(element => inked(element, element.matches('a'))).map(box => ({ left: (box.left - frame.left) * unit - aspect, right: (box.right - frame.left) * unit - aspect, top: 1 - (box.top - frame.top) * unit, bottom: 1 - (box.bottom - frame.top) * unit })));
        foot = told[0][2] + .04;
      }
      // How much of the scene has come into the window.
      const reached = still ? 1 : clamp((innerHeight - canvas.getBoundingClientRect().top) / Math.min(height, innerHeight));
      down = down === null || still ? reached : down + (reached - down) * (1 - Math.exp(-step * 7));
      if (Math.abs(reached - down) < .001) down = reached;
      if (!still) beat += step / BEAT;
      return { ...landing(viewOver(aspect, ease(down), foot), beat), told, clock, hex: 0, busy: down !== reached || beat % 1 > .3 };
    },
  }).then(made => {
    stage = made;
    // The planet of the corridors, drawn once for both.
    stage?.metal.setEarth(drawEarth(Math.min(screen.width, screen.height) < 700 ? 1536 : 2048));
    return made;
  });
}
for (const canvas of document.querySelectorAll('canvas[data-landing]')) present(canvas, scene);
