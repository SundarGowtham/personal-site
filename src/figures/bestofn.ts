// Best-of-n on ARROWS³ robot-lab recipes: draw n recipes for a target, let the judge pick one, and
// report the measured yield of the pick. Mean and 95% CI per n, 6,000 draws each, from
// results/phase17/rg_goodhart_curve.json in the MIRA repo (judge-only, so
// the SFT truncation bug does not touch it). n = 1 is one random recipe, the same for every picker.
import { svgEl, svgText, setAttrs, controls, seg, palette, alpha, el, onWidth, tween, lerp, reducedMotion, type FigureInstance, type Palette } from './core';

type Pt = [number, number, number, number]; // n, mean, lo, hi
const SERIES: { key: string; label: string; color: (p: Palette) => string; dash?: string; pts: Pt[] }[] = [
  { key: 'oracle', label: 'Oracle (knows the yields)', color: (p) => p.ink2, dash: '2 4', pts: [[1, 18.85, 18.16, 19.52], [2, 33.0, 32.26, 33.76], [4, 48.92, 48.25, 49.61], [8, 63.05, 62.54, 63.55], [16, 71.63, 71.24, 72.03]] },
  { key: 'ranker', label: 'Ranker', color: (p) => p.rl, pts: [[1, 18.85, 18.16, 19.52], [2, 19.86, 19.17, 20.56], [4, 21.57, 20.86, 22.29], [8, 24.04, 23.35, 24.77], [16, 27.11, 26.35, 27.84]] },
  { key: 'comparator', label: 'Comparator', color: (p) => p.violet, pts: [[1, 18.85, 18.16, 19.52], [2, 18.88, 18.19, 19.57], [4, 19.29, 18.58, 20.0], [8, 21.69, 20.96, 22.42], [16, 23.24, 22.54, 23.95]] },
  { key: 'checker', label: 'Checker', color: (p) => p.sft, pts: [[1, 18.85, 18.16, 19.52], [2, 20.83, 20.13, 21.54], [4, 21.3, 20.58, 22.0], [8, 21.55, 20.85, 22.27], [16, 19.77, 19.09, 20.47]] },
  { key: 'rule', label: 'Carbonate-free rule', color: (p) => p.gold, pts: [[1, 18.85, 18.16, 19.52], [2, 18.27, 17.59, 18.97], [4, 19.03, 18.32, 19.72], [8, 18.91, 18.23, 19.6], [16, 18.88, 18.19, 19.58]] },
  { key: 'random', label: 'Random pick', color: (p) => p.faint, pts: [[1, 18.85, 18.16, 19.52], [2, 19.81, 19.12, 20.52], [4, 19.36, 18.65, 20.06], [8, 19.91, 19.22, 20.6], [16, 19.42, 18.75, 20.1]] },
];
const NS = [1, 2, 4, 8, 16];
const KL = (n: number) => Math.log(n) - (n - 1) / n;

export function mount(stage: HTMLElement): FigureInstance {
  const bar = controls(stage);
  const legend = el('div', 'legend', stage);
  const box = el('div', '', stage);
  const out = el('p', 'readout', stage);
  out.setAttribute('aria-live', 'polite');
  let withOracle = 0, yMax = 30, cancel = () => {};
  seg(bar, ['The judges', 'With the oracle'], 0, (i) => {
    withOracle = i; cancel();
    const from = yMax, to = i ? 75 : 30;
    cancel = tween(800, (t) => { yMax = lerp(from, to, t); layout(); });
  }, 'Scale');

  let W = 0, H = 340, svg!: SVGSVGElement;
  const L = 44, R = 22, T = 12, B = 66;
  const X = (n: number) => L + (Math.log2(n) / 4) * (W - L - R);
  const Y = (v: number) => T + (1 - (v - 14) / (yMax - 14)) * (H - T - B);
  let lines: { path: SVGPathElement; band: SVGPathElement; dots: SVGCircleElement[]; s: (typeof SERIES)[number] }[] = [];
  let grid!: SVGGElement, cross!: SVGLineElement;

  function build(w: number, animate: boolean) {
    W = w;
    H = W < 560 ? 300 : 340;
    box.replaceChildren();
    const pal = palette();
    svg = svgEl('svg', { class: 'fig-svg', viewBox: `0 0 ${W} ${H}`, height: H, role: 'img', 'aria-label': 'Mean measured yield of the pick against n, for each judge' }, box);
    grid = svgEl('g', {}, svg);
    for (const n of NS) {
      svgEl('line', { x1: X(n), x2: X(n), y1: T, y2: H - B, stroke: pal.line }, svg);
      svgText(svg, X(n), H - B + 18, `n = ${n}`, { 'text-anchor': 'middle', 'font-size': 11.5, class: 't-ink num' });
      svgText(svg, X(n), H - B + 33, `${KL(n).toFixed(2)} nats`, { 'text-anchor': 'middle', 'font-size': 10.5, class: 't-dim num' });
    }
    svgText(svg, L, H - 8, 'how far best-of-n moves the distribution: KL = ln n − (n − 1)/n', { 'font-size': 11, class: 't-dim' });
    cross = svgEl('line', { y1: T, y2: H - B, stroke: pal.ink2, 'stroke-width': 1, opacity: 0 }, svg);
    lines = SERIES.map((s) => {
      const c = s.color(pal);
      const band = svgEl('path', { fill: alpha(c.startsWith('#') ? c : '#888888', 0.1) }, svg);
      const path = svgEl('path', { fill: 'none', stroke: c, 'stroke-width': s.key === 'random' ? 1.6 : 2.2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', 'stroke-dasharray': s.dash || '' }, svg);
      const dots = s.pts.map(() => svgEl('circle', { r: 3.2, fill: c, stroke: pal.bg, 'stroke-width': 1.5 }, svg));
      return { path, band, dots, s };
    });
    const hit = svgEl('rect', { x: L, y: T, width: W - L - R, height: H - T - B, fill: 'transparent' }, svg);
    hit.addEventListener('pointermove', (e) => {
      const r = svg.getBoundingClientRect();
      const x = e.clientX - r.left;
      const n = NS.reduce((a, b) => (Math.abs(X(b) - x) < Math.abs(X(a) - x) ? b : a));
      setAttrs(cross, { x1: X(n), x2: X(n), opacity: 0.35 });
      const rows = SERIES.filter((s) => withOracle || s.key !== 'oracle').map((s) => { const p = s.pts.find((q) => q[0] === n)!; return `${s.label} <b>${p[1].toFixed(1)}%</b>`; });
      out.innerHTML = `n = ${n}: ${rows.join(' · ')}`;
    });
    hit.addEventListener('pointerleave', () => { setAttrs(cross, { opacity: 0 }); hint(); });
    layout();
    if (animate && !reducedMotion()) {
      lines.forEach((l, i) => {
        const len = l.path.getTotalLength();
        l.path.style.strokeDasharray = `${len}`; l.path.style.strokeDashoffset = `${len}`;
        l.band.style.opacity = '0'; l.dots.forEach((d) => (d.style.opacity = '0'));
        setTimeout(() => {
          l.path.style.transition = 'stroke-dashoffset 1.1s cubic-bezier(.22,1,.36,1)';
          l.band.style.transition = 'opacity .8s ease .5s';
          l.dots.forEach((d) => (d.style.transition = 'opacity .4s ease .7s'));
          l.path.style.strokeDashoffset = '0'; l.band.style.opacity = ''; l.dots.forEach((d) => (d.style.opacity = ''));
          setTimeout(() => { l.path.style.strokeDasharray = l.s.dash || ''; l.path.style.transition = ''; }, 1250);
        }, 60 + i * 90);
      });
    }
  }

  function layout() {
    if (!svg) return;
    grid.replaceChildren();
    const pal = palette();
    const step = yMax > 40 ? 10 : 2;
    for (let v = 14; v <= yMax + 0.01; v += step) {
      if (v === 14 && step === 10) continue;
      svgEl('line', { x1: L, x2: W - R, y1: Y(v), y2: Y(v), stroke: pal.line, 'stroke-dasharray': '2 3' }, grid);
      svgText(grid, L - 8, Y(v) + 4, `${v}%`, { 'text-anchor': 'end', 'font-size': 11, class: 't-dim num' });
    }
    for (const l of lines) {
      const show = withOracle || l.s.key !== 'oracle';
      const pts = l.s.pts;
      l.path.setAttribute('d', pts.map((p, i) => `${i ? 'L' : 'M'}${X(p[0]).toFixed(1)},${Y(Math.min(p[1], yMax + 5)).toFixed(1)}`).join(''));
      l.band.setAttribute('d', pts.map((p, i) => `${i ? 'L' : 'M'}${X(p[0]).toFixed(1)},${Y(p[3]).toFixed(1)}`).join('') + [...pts].reverse().map((p) => `L${X(p[0]).toFixed(1)},${Y(p[2]).toFixed(1)}`).join('') + 'Z');
      l.dots.forEach((d, i) => setAttrs(d, { cx: X(pts[i][0]), cy: Y(Math.min(pts[i][1], yMax + 5)) }));
      for (const e of [l.path, l.band, ...l.dots]) e.style.visibility = show && (l.s.key !== 'oracle' || yMax > 40) ? '' : 'hidden';
    }
  }

  const hint = () => { out.innerHTML = 'Hover the chart to read each picker at one n. The ranker is the only judge whose pick keeps improving as n grows; the checker peaks and falls back.'; };
  const paint = () => {
    const pal = palette();
    legend.innerHTML = SERIES.map((s) => `<span><i style="background:${s.color(pal)}"></i>${s.label}</span>`).join('');
  };
  paint(); hint();
  let first = true;
  const stopW = onWidth(box, (w) => { build(w, first); first = false; });
  return { redraw() { paint(); if (W) build(W, false); }, destroy() { cancel(); stopW(); stage.replaceChildren(); } };
}
