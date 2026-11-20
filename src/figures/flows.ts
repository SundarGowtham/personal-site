// Two flows on the Fisher sphere of spreads over three choices.
// RL: the exponential tilt p_t ∝ p_0 e^{t s} with an illustrative judge s = (carbonate −1, bare oxide +1, other 0).
// SFT: the mixture p_t = q + (p_0 − q) e^{−t} toward an illustrative data spread q.
// Particles drift along each flow; paths that start on an edge (a share of exactly 0) stay on it under RL.
import { controls, seg, palette, alpha, el, frameLoop, reducedMotion, type FigureInstance } from './core';
import { view3d, simplexTo3D, strokePath, type V3 } from './view3d';
import { drawOctant, dot, label, BASE } from './octant';

const S: V3 = [-1, 1, 0];
const Q: V3 = [0.2, 0.25, 0.55];
const rl = (p0: V3, t: number): V3 => { const w = p0.map((x, i) => x * Math.exp(t * S[i])) as V3; const z = w[0] + w[1] + w[2]; return [w[0] / z, w[1] / z, w[2] / z]; };
const sft = (p0: V3, t: number): V3 => { const e = Math.exp(-t); return [Q[0] + (p0[0] - Q[0]) * e, Q[1] + (p0[1] - Q[1]) * e, Q[2] + (p0[2] - Q[2]) * e]; };

function dirichlet(): V3 {
  const g = () => -Math.log(1 - Math.random());
  const a = g(), b = g(), c = g(), z = a + b + c;
  return [a / z, b / z, c / z];
}

type P = { p0: V3; t: number; kind: 0 | 1; life: number; trail: V3[] };
const STARTS: V3[] = [[0.9, 0.05, 0.05], [0.6, 0.02, 0.38], [0.2, 0.05, 0.75], [0.45, 0.45, 0.1], [0.1, 0.3, 0.6], [0.97, 0, 0.03], [0.5, 0, 0.5], [0.15, 0, 0.85]];

export function mount(stage: HTMLElement): FigureInstance {
  const bar = controls(stage);
  const box = el('div', '', stage);
  const legend = el('div', 'legend', stage);
  legend.style.marginTop = '10px';
  let show = 2;
  seg(bar, ['RL', 'SFT', 'Both'], show, (i) => { show = i; reset(); v.invalidate(); }, 'Flow');

  let parts: P[] = [];
  const spawn = (kind: 0 | 1, warm = false): P => {
    let p0 = dirichlet();
    if (kind === 0 && Math.random() < 0.22) { const a = Math.random(); p0 = [a, 0, 1 - a]; }
    return { p0, t: warm ? Math.random() * 3 : 0, kind, life: warm ? 1 : 0, trail: [] };
  };
  const reset = () => {
    parts = [];
    const n = 46;
    if (show !== 1) for (let i = 0; i < n; i++) parts.push(spawn(0, true));
    if (show !== 0) for (let i = 0; i < n; i++) parts.push(spawn(1, true));
  };
  reset();

  const pathOf = (kind: 0 | 1, p0: V3) => Array.from({ length: 90 }, (_, i) => simplexTo3D(kind ? sft(p0, i * 0.05) : rl(p0, i * 0.06), 1));
  const normal = (p: V3) => p;

  const v = view3d(box, {
    height: (w) => Math.round(Math.min(460, Math.max(320, w * 0.62))),
    center: [0.42, 0.42, 0.52], radius: 0.92, yaw: -3 * Math.PI / 4 + 0.22, pitch: 0.55,
    draw(v) {
      const pal = palette();
      drawOctant(v, 1, pal);
      const cols = [pal.rl, pal.sft];
      // fixed streamlines
      for (const k of [0, 1] as const) {
        if ((k === 0 && show === 1) || (k === 1 && show === 0)) continue;
        for (const s of STARTS) {
          if (k === 1 && s[1] === 0) continue;
          strokePath(v, pathOf(k, s), alpha(cols[k], 0.28), 1.2, normal);
        }
      }
      // particles with fading trails
      const ctx = v.ctx;
      for (const q of parts) {
        const c = cols[q.kind];
        const pts = q.trail.map((p) => v.project(p));
        for (let i = 1; i < pts.length; i++) {
          ctx.strokeStyle = alpha(c, (i / pts.length) * 0.75 * q.life);
          ctx.lineWidth = 1.8;
          ctx.beginPath(); ctx.moveTo(pts[i - 1][0], pts[i - 1][1]); ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke();
        }
        if (pts.length) { ctx.fillStyle = alpha(c, q.life); ctx.beginPath(); ctx.arc(pts[pts.length - 1][0], pts[pts.length - 1][1], 2, 0, 7); ctx.fill(); }
      }
      if (show !== 0) label(v, dot(v, simplexTo3D(Q, 1), pal.sft, 5.5, pal.bg), 'SFT data', pal.sft, 10, -10);
      label(v, dot(v, simplexTo3D(BASE, 1), pal.ink, 4.5, pal.bg), 'Base', pal.ink2, -10, 10);
    },
  });

  const loop = frameLoop((dt) => {
    for (let i = 0; i < parts.length; i++) {
      const q = parts[i];
      q.t += dt * (q.kind ? 0.55 : 0.7);
      const p = q.kind ? sft(q.p0, q.t) : rl(q.p0, q.t);
      q.trail.push(simplexTo3D(p, 1));
      if (q.trail.length > 18) q.trail.shift();
      if (q.t > 4.2) q.life -= dt * 1.5; else q.life = Math.min(1, q.life + dt * 2);
      if (q.life <= 0) parts[i] = spawn(q.kind);
    }
    v.invalidate();
  });

  const paint = () => {
    const pal = palette();
    legend.innerHTML = `<span><i style="background:${pal.rl}"></i>RL: the tilt toward the judge's favorite (bare oxide)</span><span><i style="background:${pal.sft}"></i>SFT: the mixture toward its data</span>`;
  };
  paint();
  if (!reducedMotion()) loop.start();
  return {
    redraw() { paint(); v.invalidate(); },
    pause: () => loop.stop(),
    resume: () => { if (!reducedMotion()) loop.start(); },
    destroy() { loop.stop(); v.destroy(); stage.replaceChildren(); },
  };
}
