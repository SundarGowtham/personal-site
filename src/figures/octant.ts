// The space of spreads over three choices, drawn either flat (the triangle) or bent onto the
// Fisher sphere (p -> sqrt p). Used by the sphere and flows figures.
import { alpha, type Palette } from './core';
import { simplexTo3D, strokePath, type View3D, type V3 } from './view3d';

export const CORNERS = ['carbonate', 'bare oxide', 'other'] as const;
/** Base Qwen3-8B on BaLiBO3, 231 answers, pooled by how lithium is supplied: carbonate 150, bare oxide 68, other 13. */
export const BASE: V3 = [150 / 231, 68 / 231, 13 / 231];

export const normalFor = (m: number) => (p: V3): V3 => {
  // normal of the morphed surface: blend the flat normal (1,1,1) with the sphere normal (the point itself)
  const s = simplexTo3D(p, 1);
  const n: V3 = [1 / Math.sqrt(3) * (1 - m) + s[0] * m, 1 / Math.sqrt(3) * (1 - m) + s[1] * m, 1 / Math.sqrt(3) * (1 - m) + s[2] * m];
  return n;
};

const curve = (f: (u: number) => V3, n = 64) => Array.from({ length: n + 1 }, (_, i) => f(i / n));

/** Shares along a grid line: share i fixed at c, the rest split by angle phi. */
const gridLine = (i: number, c: number) => (u: number): V3 => {
  const phi = (u * Math.PI) / 2, r = 1 - c;
  const out: V3 = [0, 0, 0];
  out[i] = c; out[(i + 1) % 3] = r * Math.cos(phi) ** 2; out[(i + 2) % 3] = r * Math.sin(phi) ** 2;
  return out;
};

export function drawOctant(v: View3D, m: number, pal: Palette, opts: { grid?: boolean; labels?: boolean } = {}) {
  const ctx = v.ctx;
  const nrm = normalFor(m);
  const edge = (i: number) => curve((u) => { const p: V3 = [0, 0, 0]; const phi = (u * Math.PI) / 2; p[i] = Math.cos(phi) ** 2; p[(i + 1) % 3] = Math.sin(phi) ** 2; return simplexTo3D(p, m); }, 72);

  // the surface
  const outline = [...edge(0), ...edge(1), ...edge(2)].map((p) => v.project(p));
  ctx.beginPath();
  outline.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  const [cx, cy] = v.project(simplexTo3D([1 / 3, 1 / 3, 1 / 3], m));
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(v.w, v.h) * 0.45);
  g.addColorStop(0, alpha(pal.ink, 0.045));
  g.addColorStop(1, alpha(pal.ink, 0.015));
  ctx.fillStyle = g;
  ctx.fill();

  // grid: evenly spaced in angle on the sphere, so it crowds toward the edges when flat
  if (opts.grid !== false) {
    for (let i = 0; i < 3; i++) for (let k = 1; k < 6; k++) {
      const c = Math.cos((k * Math.PI) / 12) ** 2;
      strokePath(v, curve(gridLine(i, c), 48).map((p) => simplexTo3D(p, m)), alpha(pal.ink, 0.13), 0.8, (q) => nrm(q), 0.4);
    }
  }
  for (let i = 0; i < 3; i++) strokePath(v, edge(i), alpha(pal.ink, 0.55), 1.1);

  if (opts.labels !== false) {
    ctx.font = '500 12.5px "Inter Variable", system-ui, sans-serif';
    ctx.fillStyle = pal.ink2;
    const [mx, my] = v.project(simplexTo3D([1 / 3, 1 / 3, 1 / 3], m));
    CORNERS.forEach((name, i) => {
      const p: V3 = [0, 0, 0]; p[i] = 1;
      const [x, y] = v.project(p);
      const dx = x - mx, dy = y - my, d = Math.hypot(dx, dy) || 1;
      let lx = x + (dx / d) * 16;
      const ly = y + (dy / d) * 16;
      ctx.textAlign = Math.abs(dx / d) < 0.3 ? 'center' : dx > 0 ? 'left' : 'right';
      // keep the label inside the canvas
      const tw = ctx.measureText(name).width;
      const left = ctx.textAlign === 'left' ? lx : ctx.textAlign === 'right' ? lx - tw : lx - tw / 2;
      if (left < 4) lx += 4 - left;
      if (left + tw > v.w - 4) lx -= left + tw - (v.w - 4);
      ctx.textBaseline = Math.abs(dy / d) < 0.3 ? 'middle' : dy > 0 ? 'top' : 'bottom';
      ctx.fillText(name, lx, ly);
      ctx.beginPath(); ctx.arc(x, y, 2.5, 0, 7); ctx.fill();
    });
  }
}

export function dot(v: View3D, p: V3, color: string, r: number, ring?: string) {
  const [x, y] = v.project(p);
  const ctx = v.ctx;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7);
  ctx.fillStyle = color; ctx.fill();
  if (ring) { ctx.lineWidth = 2; ctx.strokeStyle = ring; ctx.stroke(); }
  return [x, y] as const;
}

export function label(v: View3D, at: readonly [number, number], text: string, color: string, dx = 10, dy = -10) {
  const ctx = v.ctx;
  ctx.font = '500 12px "Inter Variable", system-ui, sans-serif';
  ctx.textAlign = dx >= 0 ? 'left' : 'right';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4; ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  ctx.strokeText(text, at[0] + dx, at[1] + dy);
  ctx.fillStyle = color;
  ctx.fillText(text, at[0] + dx, at[1] + dy);
}
