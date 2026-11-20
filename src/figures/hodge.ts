// With three answers a comparator is a point Y = (Y_ab, Y_bc, Y_ca) in 3D. Rankers (gradients) fill
// the plane Y_ab + Y_bc + Y_ca = 0; loops (curl) fill the line along (1, 1, 1). HodgeRank drops Y onto
// the plane; the loop share is sin² of Y's latitude above it. MIRA's comparator: 0.9% (finding 18B).
import { controls, slider, button, palette, alpha, el, type FigureInstance } from './core';
import { view3d, type V3 } from './view3d';

const n: V3 = [1 / Math.sqrt(3), 1 / Math.sqrt(3), 1 / Math.sqrt(3)];
const u: V3 = [1 / Math.sqrt(2), -1 / Math.sqrt(2), 0];
const w: V3 = [1 / Math.sqrt(6), 1 / Math.sqrt(6), -2 / Math.sqrt(6)];
const comb = (a: number, A: V3, b: number, B: V3, c = 0, C: V3 = [0, 0, 0]): V3 => [a * A[0] + b * B[0] + c * C[0], a * A[1] + b * B[1] + c * C[1], a * A[2] + b * B[2] + c * C[2]];

export function mount(stage: HTMLElement): FigureInstance {
  const bar = controls(stage);
  const box = el('div', '', stage);
  const out = el('p', 'readout', stage);
  out.setAttribute('aria-live', 'polite');
  let share = 0.3, dir = 0.6;
  const s1 = slider(bar, 'Loop share', 0, 1, 0.001, share, (x) => { share = x; v.invalidate(); text(); }, (x) => `${(x * 100).toFixed(1)}%`);
  slider(bar, 'Direction in the plane', 0, 6.283, 0.01, dir, (x) => { dir = x; v.invalidate(); text(); }, (x) => `${Math.round((x * 180) / Math.PI)}°`);
  button(bar, "MIRA's comparator: 0.9%", () => { share = 0.009; s1.set(share); v.invalidate(); text(); });

  const point = (): V3 => {
    const lat = Math.asin(Math.sqrt(share));
    return comb(Math.cos(lat) * Math.cos(dir), u, Math.cos(lat) * Math.sin(dir), w, Math.sin(lat), n);
  };

  const v = view3d(box, {
    height: (W) => Math.round(Math.min(440, Math.max(320, W * 0.6))),
    center: [0, 0, 0], radius: 1.5, yaw: -3 * Math.PI / 4 + 1.0, pitch: 0.3,
    draw(v) {
      const pal = palette();
      const ctx = v.ctx;
      const P = (p: V3) => v.project(p);
      const line = (a: V3, b: V3, c: string, wd: number, dash: number[] = []) => {
        const [x1, y1] = P(a), [x2, y2] = P(b);
        ctx.setLineDash(dash); ctx.strokeStyle = c; ctx.lineWidth = wd;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.setLineDash([]);
      };
      const text = (p: V3, s: string, c: string, dx = 6, dy = -6, align: CanvasTextAlign = 'left') => {
        const [x, y] = P(p);
        ctx.font = '500 12px "Inter Variable", system-ui, sans-serif'; ctx.textAlign = align; ctx.textBaseline = 'middle';
        ctx.lineWidth = 4; ctx.strokeStyle = pal.bg; ctx.strokeText(s, x + dx, y + dy);
        ctx.fillStyle = c; ctx.fillText(s, x + dx, y + dy);
      };
      // the plane of rankers, as a disc
      const R = 1.15;
      const ring = Array.from({ length: 97 }, (_, i) => { const a = (i / 96) * Math.PI * 2; return comb(R * Math.cos(a), u, R * Math.sin(a), w); });
      ctx.beginPath(); ring.forEach((p, i) => { const [x, y] = P(p); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.closePath();
      ctx.fillStyle = alpha(pal.gold, 0.08); ctx.fill(); ctx.strokeStyle = alpha(pal.gold, 0.55); ctx.lineWidth = 1.2; ctx.stroke();
      for (let k = -2; k <= 2; k++) {
        const c = (k * R) / 3, h = Math.sqrt(R * R - c * c);
        line(comb(c, u, -h, w), comb(c, u, h, w), alpha(pal.gold, 0.18), 1);
        line(comb(-h, u, c, w), comb(h, u, c, w), alpha(pal.gold, 0.18), 1);
      }
      // axes
      const axes: [V3, string][] = [[[1.3, 0, 0], 'Y_ab'], [[0, 1.3, 0], 'Y_bc'], [[0, 0, 1.3], 'Y_ca']];
      for (const [a, name] of axes) { line([0, 0, 0], a, alpha(pal.ink, 0.45), 1); text(a, name, pal.dim, 4, 0); }
      // the loop line
      line(comb(-1.35, n, 0, n), comb(1.35, n, 0, n), pal.violet, 2);
      text(comb(1.35, n, 0, n), 'loops (1, 1, 1)', pal.violet, 8, 0);
      text(comb(R * Math.cos(dir + 2.4), u, R * Math.sin(dir + 2.4), w), 'rankers: Y_ab + Y_bc + Y_ca = 0', pal.gold, 8, 10);
      // the point, its drop onto the plane, and the latitude arc
      const Y = point();
      const d = Y[0] * n[0] + Y[1] * n[1] + Y[2] * n[2];
      const proj = comb(1, Y, -d, n);
      line([0, 0, 0], proj, alpha(pal.gold, 0.9), 1.6);
      line(proj, Y, pal.violet, 1.6, [4, 4]);
      line([0, 0, 0], Y, pal.ink, 2);
      const lat = Math.asin(Math.sqrt(share));
      const base = comb(Math.cos(dir), u, Math.sin(dir), w);
      const arc = Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * lat; return comb(0.35 * Math.cos(a), base, 0.35 * Math.sin(a), n); });
      ctx.beginPath(); arc.forEach((p, i) => { const [x, y] = P(p); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
      ctx.strokeStyle = pal.ink2; ctx.lineWidth = 1.2; ctx.stroke();
      const dotAt = (p: V3, c: string, r: number) => { const [x, y] = P(p); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = c; ctx.fill(); ctx.strokeStyle = pal.bg; ctx.lineWidth = 2; ctx.stroke(); };
      dotAt(proj, pal.gold, 4.5);
      dotAt(Y, pal.ink, 6);
      text(Y, 'comparator Y', pal.ink, 10, -10);
      text(proj, 'HodgeRank', pal.gold, 10, 12);
    },
  });

  function text() {
    const lat = Math.asin(Math.sqrt(share));
    out.innerHTML = `Latitude ${((lat * 180) / Math.PI).toFixed(1)}°, so the loop share sin²(latitude) is <b>${(share * 100).toFixed(1)}%</b>. ${share < 0.02 ? 'Almost all of this comparator is a ranker in disguise.' : 'The rest, ' + ((1 - share) * 100).toFixed(1) + '%, is a ranking.'}`;
  }
  text();
  return { redraw: () => v.invalidate(), destroy() { v.destroy(); stage.replaceChildren(); } };
}
