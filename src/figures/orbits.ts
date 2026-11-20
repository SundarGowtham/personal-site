// A judge as a flow on the policies over three answers A, B, C. Each answer is trained on its average
// win, giving the replicator dynamics dp_a/dt = p_a (f_a − f̄), with f = (1 − w) h + w M p:
//   h = (1, 0.4, 0)  the ranker part (heights)
//   M               the loop A → B → C → A (B beats A, C beats B, A beats C)
// w = 0: straight to the top answer; w = 1: closed orbits; in between: spirals. Idealized.
import { controls, slider, palette, alpha, el, onWidth, frameLoop, hiDpiCanvas, reducedMotion, type FigureInstance } from './core';

type P3 = [number, number, number];
const H: P3 = [1, 0.4, 0];
const M = [[0, -1, 1], [1, 0, -1], [-1, 1, 0]];

function deriv(p: P3, w: number): P3 {
  const f = [0, 1, 2].map((a) => (1 - w) * H[a] + w * (M[a][0] * p[0] + M[a][1] * p[1] + M[a][2] * p[2]));
  const fb = p[0] * f[0] + p[1] * f[1] + p[2] * f[2];
  return [p[0] * (f[0] - fb), p[1] * (f[1] - fb), p[2] * (f[2] - fb)];
}
function step(p: P3, w: number, h: number): P3 {
  const add = (a: P3, b: P3, s: number): P3 => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
  const k1 = deriv(p, w), k2 = deriv(add(p, k1, h / 2), w), k3 = deriv(add(p, k2, h / 2), w), k4 = deriv(add(p, k3, h), w);
  const q: P3 = [0, 1, 2].map((i) => Math.max(1e-9, p[i] + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]))) as P3;
  const z = q[0] + q[1] + q[2];
  return [q[0] / z, q[1] / z, q[2] / z];
}
const rnd = (): P3 => { const g = () => -Math.log(1 - Math.random()); const a = g(), b = g(), c = g(), z = a + b + c; return [a / z, b / z, c / z]; };
const SEEDS: P3[] = [[0.2, 0.4, 0.4], [0.1, 0.2, 0.7], [0.3, 0.6, 0.1], [0.45, 0.15, 0.4], [0.25, 0.3, 0.45]];

export function mount(stage: HTMLElement): FigureInstance {
  const bar = controls(stage);
  const box = el('div', '', stage);
  const out = el('p', 'readout', stage);
  out.setAttribute('aria-live', 'polite');
  let w = 0.25;
  slider(bar, 'Loop share w', 0, 1, 0.01, w, (v) => { w = v; lines = streamlines(); text(); paintStatic(); });

  const hc = hiDpiCanvas(box, 400);
  let corner: [number, number][] = [];
  const xy = (p: P3): [number, number] => [p[0] * corner[0][0] + p[1] * corner[1][0] + p[2] * corner[2][0], p[0] * corner[0][1] + p[1] * corner[1][1] + p[2] * corner[2][1]];
  const streamlines = () => SEEDS.map((s) => { let p = s; const pts: P3[] = [p]; for (let i = 0; i < 900; i++) { p = step(p, w, 0.02); pts.push(p); } return pts; });
  let lines = streamlines();

  type Part = { p: P3; trail: [number, number][]; age: number; life: number };
  const parts: Part[] = Array.from({ length: 70 }, () => ({ p: rnd(), trail: [], age: Math.random() * 6, life: 1 }));

  // static layer drawn into an offscreen canvas so each frame only blits it
  let bg = document.createElement('canvas');
  function paintStatic() {
    if (!corner.length) return;
    const pal = palette();
    const dpr = Math.min(2, devicePixelRatio || 1);
    bg.width = hc.canvas.width; bg.height = hc.canvas.height;
    const c = bg.getContext('2d')!;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.beginPath(); corner.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath();
    c.fillStyle = alpha(pal.ink, 0.03); c.fill();
    c.strokeStyle = alpha(pal.ink, 0.6); c.lineWidth = 1.2; c.stroke();
    c.lineWidth = 1.3;
    for (const l of lines) {
      c.strokeStyle = alpha(pal.violet, 0.35);
      c.beginPath(); l.forEach((p, i) => { const [x, y] = xy(p); if (i) c.lineTo(x, y); else c.moveTo(x, y); }); c.stroke();
    }
    c.font = '500 12.5px "Inter Variable", system-ui, sans-serif';
    c.fillStyle = pal.ink; c.textAlign = 'center';
    const names = ['A  (height 1)', 'B  (0.4)', 'C  (0)'];
    corner.forEach(([x, y], i) => { c.textBaseline = i === 2 ? 'bottom' : 'top'; c.fillText(names[i], x, y + (i === 2 ? -10 : 10)); });
    frame();
  }
  function frame() {
    if (!corner.length) return;
    const pal = palette();
    const ctx = hc.ctx;
    ctx.clearRect(0, 0, hc.w, hc.h);
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(bg, 0, 0); ctx.restore();
    for (const q of parts) {
      for (let i = 1; i < q.trail.length; i++) {
        ctx.strokeStyle = alpha(pal.ink, (i / q.trail.length) * 0.6 * q.life);
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(q.trail[i - 1][0], q.trail[i - 1][1]); ctx.lineTo(q.trail[i][0], q.trail[i][1]); ctx.stroke();
      }
    }
  }
  const loop = frameLoop((dt) => {
    if (!corner.length) return;
    for (const q of parts) {
      q.p = step(q.p, w, dt * 1.6);
      q.trail.push(xy(q.p)); if (q.trail.length > 22) q.trail.shift();
      q.age += dt;
      if (q.age > 7) q.life -= dt * 1.5; else q.life = Math.min(1, q.life + dt * 2);
      if (q.life <= 0) Object.assign(q, { p: rnd(), trail: [], age: 0, life: 0 });
    }
    frame();
  });

  const stopW = onWidth(box, (width) => {
    const h = Math.round(Math.min(420, Math.max(300, width * 0.58)));
    hc.size(width, h);
    const side = Math.min(width - 60, (h - 70) * 2 / Math.sqrt(3));
    const ox = (width - side) / 2, oy = 34, th = (side * Math.sqrt(3)) / 2;
    corner = [[ox, oy + th], [ox + side, oy + th], [ox + side / 2, oy]];
    parts.forEach((q) => (q.trail = []));
    paintStatic();
  });

  function text() {
    out.innerHTML = w < 0.02 ? '<b>A pure ranker.</b> Every policy flows straight to A, the answer with the greatest height.'
      : w > 0.98 ? '<b>A pure loop.</b> The flow orbits forever: A loses to B, B to C, C to A, and nothing settles.'
      : `<b>A mixture</b> (loop share ${w.toFixed(2)}). The flow spirals as it goes${w > 0.375 ? '; with this much loop, B can invade A, and the flow keeps circling instead of settling' : ' and still ends at A'}.`;
  }
  text();
  if (!reducedMotion()) loop.start();
  return {
    redraw: paintStatic,
    pause: () => loop.stop(),
    resume: () => { if (!reducedMotion()) loop.start(); },
    destroy() { loop.stop(); stopW(); stage.replaceChildren(); bg = document.createElement('canvas'); },
  };
}
