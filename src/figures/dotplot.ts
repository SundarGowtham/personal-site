// A dot plot with confidence intervals, grouped rows, a reference line, and an eased entrance.
// Used by the agreement and information figures.
import { svgEl, svgText, setAttrs, palette, tween, lerp, type Palette } from './core';

export type Row = { group: string; label: string; v: number; lo?: number; hi?: number; note: string; kind: 'judge' | 'rule'; tick?: number };
export type Spec = { rows: Row[]; ref: number; refLabel: string; domain: [number, number]; ticks: number[]; fmt: (v: number) => string; log?: boolean; aria: string };

export function dotplot(box: HTMLElement, W: number, spec: Spec, onHover: (r: Row | null) => void, animate = true) {
  box.replaceChildren();
  const pal: Palette = palette();
  const narrow = W < 600;
  const labW = narrow ? 0 : 230, padR = 58, rowH = narrow ? 50 : 36, groupH = 34, top = 4;
  const groups = [...new Set(spec.rows.map((r) => r.group))];
  const H = top + groups.length * groupH + spec.rows.length * rowH + 30;
  const [d0, d1] = spec.domain;
  const t = (v: number) => (spec.log ? Math.log10(v) : v);
  const X = (v: number) => labW + 12 + ((t(Math.max(v, spec.log ? 1e-4 : -Infinity)) - t(d0)) / (t(d1) - t(d0))) * (W - labW - 12 - padR);
  const svg = svgEl('svg', { class: 'fig-svg', viewBox: `0 0 ${W} ${H}`, height: H, role: 'img', 'aria-label': spec.aria }, box);
  const bottom = H - 24;
  for (const k of spec.ticks) {
    svgEl('line', { x1: X(k), x2: X(k), y1: top + 20, y2: bottom, stroke: pal.line }, svg);
    svgText(svg, X(k), H - 6, spec.fmt(k), { 'text-anchor': 'middle', 'font-size': 11, class: 't-dim num' });
  }
  if (spec.refLabel) {
    svgEl('line', { x1: X(spec.ref), x2: X(spec.ref), y1: top + 14, y2: bottom, stroke: pal.ink2, 'stroke-width': 1.2, 'stroke-dasharray': '4 4' }, svg);
    svgText(svg, X(spec.ref) + 6, top + 12, spec.refLabel, { 'font-size': 11, class: 't-dim' });
  }

  const anim: { ci?: SVGLineElement; dot: SVGCircleElement; r: Row }[] = [];
  let y = top;
  for (const g of groups) {
    y += groupH;
    svgText(svg, 0, y - 10, g.toUpperCase(), { 'font-size': 10.5, 'font-weight': 600, 'letter-spacing': '0.06em', class: 't-dim' });
    for (const r of spec.rows.filter((q) => q.group === g)) {
      const cy = narrow ? y + 34 : y + rowH / 2;
      const color = r.kind === 'rule' ? pal.gold : r.v < spec.ref ? pal.bad : pal.violet;
      const row = svgEl('g', { tabindex: 0, role: 'button', 'aria-label': `${r.label}: ${r.note}`, style: 'cursor:pointer;outline:none' }, svg);
      svgEl('rect', { x: 0, y, width: W, height: rowH, fill: 'transparent' }, row);
      const hl = svgEl('rect', { x: -6, y: y + 1, width: W + 12, height: rowH - 2, rx: 6, fill: pal.bg2, opacity: 0 }, row);
      svgText(row, narrow ? 0 : labW, narrow ? y + 15 : cy + 4, r.label, { 'text-anchor': narrow ? 'start' : 'end', 'font-size': 13, class: 't-ink' });
      const ci = r.lo !== undefined ? svgEl('line', { y1: cy, y2: cy, stroke: color, 'stroke-width': 2.5, 'stroke-linecap': 'round', 'stroke-opacity': 0.55 }, row) : undefined;
      if (r.tick !== undefined) {
        svgEl('line', { x1: X(r.tick), x2: X(r.tick), y1: cy - 8, y2: cy + 8, stroke: pal.ink, 'stroke-width': 2 }, row);
        svgText(row, X(r.tick), cy - 11, 'bar', { 'text-anchor': 'middle', 'font-size': 10, class: 't-dim' });
      }
      const dot = svgEl('circle', { cy, r: 6, fill: color, stroke: pal.bg, 'stroke-width': 2 }, row);
      svgText(row, W, cy + 4, spec.fmt(r.v), { 'text-anchor': 'end', 'font-size': 12, class: 't-dim num' });
      anim.push({ ci, dot, r });
      const on = () => { hl.setAttribute('opacity', '1'); onHover(r); };
      const off = () => { hl.setAttribute('opacity', '0'); onHover(null); };
      row.addEventListener('pointerenter', on); row.addEventListener('focus', on);
      row.addEventListener('pointerleave', off); row.addEventListener('blur', off);
      row.addEventListener('click', on);
      y += rowH;
    }
  }
  const place = (k: number) => anim.forEach(({ ci, dot, r }) => {
    const from = X(spec.ref);
    setAttrs(dot, { cx: lerp(from, X(r.v), k) });
    if (ci) setAttrs(ci, { x1: lerp(from, X(r.lo!), k), x2: lerp(from, X(r.hi!), k) });
  });
  return animate ? tween(850, place, undefined, (q) => 1 - Math.pow(1 - q, 4)) : (place(1), () => {});
}
