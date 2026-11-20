// The triangle of spreads over three choices, and the same triangle measured with the Fisher ruler:
// p -> sqrt(p) bends it onto one-eighth of a sphere. The grid is evenly spaced on the sphere.
import { controls, seg, palette, tween, el, type FigureInstance } from './core';
import { view3d, simplexTo3D } from './view3d';
import { drawOctant, dot, label, BASE } from './octant';

export function mount(stage: HTMLElement): FigureInstance {
  const bar = controls(stage);
  const box = el('div', '', stage);
  const out = el('p', 'readout', stage);
  let m = 1, stop = () => {};
  const text = () => {
    out.innerHTML = m > 0.5
      ? 'On the sphere the grid lines are evenly spaced: every step is the same distance. Drag to turn.'
      : 'Flattened, the same grid crowds toward the edges: near an edge, a small change in shares is a long way.';
  };
  seg(bar, ['Flat triangle', 'Fisher sphere'], 1, (i) => {
    stop();
    const from = m, to = i;
    stop = tween(900, (t) => { m = from + (to - from) * t; v.invalidate(); }, text);
    text();
  }, 'Geometry');

  const v = view3d(box, {
    height: (w) => Math.round(Math.min(440, Math.max(300, w * 0.6))),
    center: [0.42, 0.42, 0.52], radius: 0.92, yaw: -3 * Math.PI / 4 + 0.18, pitch: 0.55,
    draw(v) {
      const pal = palette();
      drawOctant(v, m, pal);
      const at = dot(v, simplexTo3D(BASE, m), pal.carb, 5, pal.bg);
      label(v, at, 'Base on BaLiBO₃', pal.ink, 10, -10);
    },
  });
  text();
  return { redraw: () => v.invalidate(), destroy() { stop(); v.destroy(); stage.replaceChildren(); } };
}
