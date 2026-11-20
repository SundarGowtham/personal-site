// The triangle of spreads over three choices (carbonate, bare oxide, other), flat, in three views:
//   point  one spread is one point; drag it and read its shares
//   lines  the two straight lines between two spreads: the mixture (straight in probabilities) and
//          the tilt curve p_t ∝ P^{1−t} Q^t (straight in log coordinates); Play runs a dot along each
//   walls  the same, starting on the edge where the bare-oxide share is exactly 0
import { svgEl, svgText, setAttrs, controls, playButton, palette, el, onWidth, frameLoop, clamp, ease, type FigureInstance } from './core';

type B = [number, number, number];
const NAMES = ['carbonate', 'bare oxide', 'other'];

export function view(kind: 'point' | 'lines' | 'walls') { return { mount: (s: HTMLElement) => mount(s, kind) }; }

export function mount(stage: HTMLElement, kind: 'point' | 'lines' | 'walls' = 'point'): FigureInstance {
  const bar = kind === 'point' ? null : controls(stage);
  const legend = el('div', 'legend', stage);
  const box = el('div', '', stage);
  const out = el('p', 'readout', stage);
  out.setAttribute('aria-live', 'polite');

  let P: B = kind === 'walls' ? [0.7, 0, 0.3] : kind === 'lines' ? [0.78, 0.07, 0.15] : [0.55, 0.3, 0.15];
  let Q: B = kind === 'walls' ? [0.25, 0.55, 0.2] : [0.12, 0.76, 0.12];
  let t = 0;
  const loop = frameLoop((dt) => { t += dt / 2.6; if (t >= 1) { t = 1; loop.stop(); play?.set(false); } update(); });
  const play = bar ? playButton(bar, (on) => { if (on) { if (t >= 1) t = 0; loop.start(); } else loop.stop(); }) : null;
  if (bar) el('span', '', bar, 'Drag P and Q.');

  const mix = (u: number): B => [P[0] + (Q[0] - P[0]) * u, P[1] + (Q[1] - P[1]) * u, P[2] + (Q[2] - P[2]) * u];
  const tilt = (u: number): B => {
    const w = P.map((p, i) => (p === 0 && u < 1 ? 0 : Math.pow(Math.max(p, 1e-300), 1 - u) * Math.pow(Q[i], u))) as B;
    const z = w[0] + w[1] + w[2];
    return [w[0] / z, w[1] / z, w[2] / z];
  };

  let W = 0, H = 0, A: [number, number][] = [];
  let svg!: SVGSVGElement, gP!: SVGGElement, gQ!: SVGGElement | null, mixPath!: SVGPathElement, tiltPath!: SVGPathElement, mixDot!: SVGCircleElement, tiltDot!: SVGCircleElement;
  let drops: SVGLineElement[] = [], shareBars: SVGRectElement[] = [], shareVals: SVGTextElement[] = [];

  const toXY = (p: B): [number, number] => [p[0] * A[0][0] + p[1] * A[1][0] + p[2] * A[2][0], p[0] * A[0][1] + p[1] * A[1][1] + p[2] * A[2][1]];
  const toB = (x: number, y: number): B => {
    const [[x1, y1], [x2, y2], [x3, y3]] = A;
    const d = (y2 - y3) * (x1 - x3) + (x3 - x2) * (y1 - y3);
    let a = ((y2 - y3) * (x - x3) + (x3 - x2) * (y - y3)) / d;
    let b = ((y3 - y1) * (x - x3) + (x1 - x3) * (y - y3)) / d;
    let c = 1 - a - b;
    a = Math.max(0, a); b = Math.max(0, b); c = Math.max(0, c);
    const z = a + b + c;
    return [a / z, b / z, c / z];
  };

  function build(w: number) {
    W = w;
    box.replaceChildren();
    const pal = palette();
    const narrow = W < 600;
    const side = Math.min(narrow ? W - 64 : W * 0.56, 440);
    const th = (side * Math.sqrt(3)) / 2;
    const ox = kind === 'point' && !narrow ? Math.max(32, (W - side - 240) / 2) : (W - side) / 2;
    const oy = 30;
    H = th + oy + 34 + (kind === 'point' && narrow ? 110 : 0);
    A = [[ox, oy + th], [ox + side, oy + th], [ox + side / 2, oy]];
    svg = svgEl('svg', { class: 'fig-svg', viewBox: `0 0 ${W} ${H}`, height: H, role: 'img', 'aria-label': 'The triangle of spreads over three choices' }, box);

    // faint grid every 10%
    for (let k = 1; k < 10; k++) for (let i = 0; i < 3; i++) {
      const c = k / 10, a: B = [0, 0, 0], b: B = [0, 0, 0];
      a[i] = c; a[(i + 1) % 3] = 1 - c; b[i] = c; b[(i + 2) % 3] = 1 - c;
      const [x1, y1] = toXY(a), [x2, y2] = toXY(b);
      svgEl('line', { x1, y1, x2, y2, stroke: pal.line, 'stroke-width': 1 }, svg);
    }
    svgEl('polygon', { points: A.map((p) => p.join(',')).join(' '), fill: 'none', stroke: pal.ink2, 'stroke-width': 1.3, 'stroke-linejoin': 'round' }, svg);
    if (kind === 'walls') {
      const [x1, y1] = toXY([1, 0, 0]), [x2, y2] = toXY([0, 0, 1]);
      svgEl('line', { x1, y1, x2, y2, stroke: pal.bare, 'stroke-width': 4, 'stroke-opacity': 0.22, 'stroke-linecap': 'round' }, svg);
      const [mx, my] = toXY([0.5, 0, 0.5]);
      svgText(svg, mx - 14, my - 8, 'bare oxide = 0', { 'text-anchor': 'middle', 'font-size': 11.5, class: 't-dim', transform: `rotate(-60 ${mx - 14} ${my - 8})` });
    }
    const pos = [['middle', 0, 22], ['middle', 0, 22], ['middle', 0, -12]] as const;
    NAMES.forEach((n, i) => svgText(svg, A[i][0] + pos[i][1], A[i][1] + pos[i][2], n, { 'text-anchor': pos[i][0], 'font-size': 12.5, class: 't-ink', 'font-weight': 500 }));

    drops = []; shareBars = []; shareVals = [];
    if (kind === 'point') {
      const cols = [pal.carb, pal.bare, pal.oth];
      drops = [0, 1, 2].map((i) => svgEl('line', { stroke: cols[i], 'stroke-width': 1.5, 'stroke-dasharray': '3 3' }, svg));
      const bx = narrow ? 40 : ox + side + 56, by = narrow ? oy + th + 46 : oy + th / 2 - 50, bw = narrow ? W - 120 : Math.min(180, W - bx - 60);
      NAMES.forEach((n, i) => {
        const y = by + i * 34;
        svgText(svg, bx, y, n, { 'font-size': 12, class: 't-dim' });
        svgEl('rect', { x: bx, y: y + 6, width: bw, height: 8, rx: 4, fill: pal.bg2 }, svg);
        shareBars.push(svgEl('rect', { x: bx, y: y + 6, width: 0, height: 8, rx: 4, fill: cols[i] }, svg));
        shareVals.push(svgText(svg, bx + bw + 10, y + 14, '', { 'font-size': 12, class: 't-ink num' }));
      });
    } else {
      mixPath = svgEl('path', { fill: 'none', stroke: pal.gold, 'stroke-width': 2.4, 'stroke-linecap': 'round' }, svg);
      tiltPath = svgEl('path', { fill: 'none', stroke: pal.violet, 'stroke-width': 2.4, 'stroke-linecap': 'round' }, svg);
      mixDot = svgEl('circle', { r: 5, fill: pal.gold, stroke: pal.bg, 'stroke-width': 2 }, svg);
      tiltDot = svgEl('circle', { r: 5, fill: pal.violet, stroke: pal.bg, 'stroke-width': 2 }, svg);
    }
    const handle = (name: string, color: string, get: () => B, set: (b: B) => void) => {
      const g = svgEl('g', { class: 'drag', tabindex: 0, role: 'slider', 'aria-label': `Spread ${name}; arrow keys move it` }, svg);
      svgEl('circle', { r: 20, fill: 'transparent' }, g);
      svgEl('circle', { r: 8, fill: color, stroke: pal.bg, 'stroke-width': 2.5 }, g);
      if (name) svgText(g, 12, -10, name, { 'font-size': 13, 'font-weight': 600, class: 't-ink' });
      g.addEventListener('pointerdown', (e) => {
        g.setPointerCapture(e.pointerId);
        const move = (ev: PointerEvent) => {
          const r = svg.getBoundingClientRect();
          let b = toB(ev.clientX - r.left, ev.clientY - r.top);
          if (kind === 'walls' && name === 'P') b = [b[0] / (b[0] + b[2] || 1), 0, b[2] / (b[0] + b[2] || 1)];
          else if (kind !== 'point') { b = b.map((x) => Math.max(x, 0.01)) as B; const z = b[0] + b[1] + b[2]; b = [b[0] / z, b[1] / z, b[2] / z]; }
          set(b); update();
        };
        const up = () => { g.removeEventListener('pointermove', move); g.removeEventListener('pointerup', up); };
        g.addEventListener('pointermove', move);
        g.addEventListener('pointerup', up);
        move(e);
      });
      g.addEventListener('keydown', (e) => {
        const [x, y] = toXY(get());
        const d = { ArrowLeft: [-6, 0], ArrowRight: [6, 0], ArrowUp: [0, -6], ArrowDown: [0, 6] }[e.key];
        if (!d) return;
        e.preventDefault();
        let b = toB(x + d[0], y + d[1]);
        if (kind === 'walls' && name === 'P') b = [b[0] / (b[0] + b[2] || 1), 0, b[2] / (b[0] + b[2] || 1)];
        set(b); update();
      });
      return g;
    };
    gQ = kind === 'point' ? null : handle('Q', pal.ink, () => Q, (b) => (Q = b));
    gP = handle(kind === 'point' ? '' : 'P', pal.ink, () => P, (b) => (P = b));
    update();
  }

  function update() {
    if (!svg) return;
    const [px, py] = toXY(P);
    setAttrs(gP, { transform: `translate(${px},${py})` });
    if (kind === 'point') {
      // perpendicular drops to the opposite edges show each share
      [0, 1, 2].forEach((i) => {
        const [ax, ay] = A[(i + 1) % 3], [bx, by] = A[(i + 2) % 3];
        const vx = bx - ax, vy = by - ay, s = clamp(((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy), 0, 1);
        setAttrs(drops[i], { x1: px, y1: py, x2: ax + vx * s, y2: ay + vy * s });
        const bw = +(shareBars[i].previousElementSibling as SVGRectElement).getAttribute('width')!;
        setAttrs(shareBars[i], { width: bw * P[i] });
        shareVals[i].textContent = `${(P[i] * 100).toFixed(0)}%`;
      });
      out.textContent = `This spread: ${(P[0] * 100).toFixed(0)}% carbonate, ${(P[1] * 100).toFixed(0)}% bare oxide, ${(P[2] * 100).toFixed(0)}% other. Each share is the distance to the opposite edge; on an edge, one share is 0.`;
      return;
    }
    const [qx, qy] = toXY(Q);
    setAttrs(gQ!, { transform: `translate(${qx},${qy})` });
    const path = (f: (u: number) => B, n = 120, end = 1) => Array.from({ length: n + 1 }, (_, i) => { const [x, y] = toXY(f((i / n) * end)); return `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`; }).join('');
    setAttrs(mixPath, { d: path(mix) });
    setAttrs(tiltPath, { d: path(tilt, 160, kind === 'walls' ? 0.999 : 1) });
    const u = ease.inOut(t);
    const [mx, my] = toXY(mix(u)), [tx, ty] = toXY(tilt(kind === 'walls' ? Math.min(u, 0.999) : u));
    setAttrs(mixDot, { cx: mx, cy: my, opacity: t > 0 ? 1 : 0 });
    setAttrs(tiltDot, { cx: tx, cy: ty, opacity: t > 0 ? 1 : 0 });
    if (kind === 'walls') {
      const m = mix(u);
      out.innerHTML = `Bare-oxide share along the mixture: <b>${(m[1] * 100).toFixed(0)}%</b>; along the tilt: <b>0%</b>, for every step short of the end. A tilt multiplies shares, so a 0 stays 0: the edge is a wall.`;
    } else {
      out.innerHTML = 'The gold line is straight in probabilities; the violet curve is straight in log-probabilities. Both join P and Q.';
    }
  }

  const paint = () => {
    const pal = palette();
    legend.innerHTML = kind === 'point' ? '' : `<span><i style="background:${pal.gold}"></i>mixture (1 − u)P + uQ, the SFT straight line</span><span><i style="background:${pal.violet}"></i>tilt ∝ P^(1−u) Q^u, the RL straight line</span>`;
    legend.style.display = kind === 'point' ? 'none' : '';
  };
  paint();
  const stopW = onWidth(box, build);
  return {
    redraw() { paint(); if (W) build(W); },
    pause: () => { loop.stop(); play?.set(false); },
    destroy() { loop.stop(); stopW(); stage.replaceChildren(); },
  };
}
