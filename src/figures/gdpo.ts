// GDPO on one reward channel for one group of 8 completions: raw scores, then z-scores within the
// group, which are the channel's contribution to each completion's advantage. Scores are illustrative.
import { svgEl, svgText, setAttrs, controls, seg, button, palette, el, onWidth, tween, lerp, type FigureInstance } from './core';

const N = 8;
const draw = () => Array.from({ length: N }, () => Math.round(Math.min(1, Math.max(0, 0.55 + (Math.random() - 0.5) * 0.9)) * 20) / 20);
const stats = (r: number[]) => {
  const m = r.reduce((a, b) => a + b, 0) / r.length;
  const s = Math.sqrt(r.reduce((a, b) => a + (b - m) ** 2, 0) / r.length);
  return { m, s, z: r.map((x) => (x - m) / (s + 1e-6)) };
};

export function mount(stage: HTMLElement): FigureInstance {
  const bar = controls(stage);
  const box = el('div', '', stage);
  const out = el('p', 'readout', stage);
  out.setAttribute('aria-live', 'polite');

  let scores = [0.9, 0.35, 0.6, 0.75, 0.2, 0.55, 0.85, 0.4];
  let shown = scores.slice(); // what is drawn (tweened)
  let b = 0; // 0 raw, 1 z-scores
  let cancel = () => {};
  const view = seg(bar, ['Raw scores', 'Within-group z-scores'], 0, (i) => animate(scores, i), 'View');
  button(bar, 'New group', () => animate(draw(), b > 0.5 ? 1 : 0));
  button(bar, 'All tie', () => animate(Array(N).fill(0.75), b > 0.5 ? 1 : 0));

  function animate(next: number[], toB: number) {
    cancel();
    const from = shown.slice(), fromB = b;
    scores = next;
    view.set(toB);
    cancel = tween(700, (t) => { shown = from.map((x, i) => lerp(x, next[i], t)); b = lerp(fromB, toB, t); update(); }, () => update());
    text();
  }

  let W = 0, H = 270;
  let parts: { stem: SVGLineElement; dot: SVGCircleElement; val: SVGTextElement }[] = [];
  let mean!: SVGLineElement, meanLab!: SVGTextElement, ticksRaw!: SVGGElement, ticksZ!: SVGGElement;
  let Y0 = 0, Y1 = 0, xs: number[] = [];

  function build(w: number) {
    W = w;
    box.replaceChildren();
    const pal = palette();
    const L = 40, R = 16;
    Y0 = H - 40; Y1 = 24;
    const svg = svgEl('svg', { class: 'fig-svg', viewBox: `0 0 ${W} ${H}`, height: H, role: 'img', 'aria-label': 'Scores of 8 completions, raw and normalized within the group' }, box);
    ticksRaw = svgEl('g', {}, svg); ticksZ = svgEl('g', {}, svg);
    for (const t of [0, 0.25, 0.5, 0.75, 1]) {
      const y = lerp(Y0, Y1, t);
      svgEl('line', { x1: L, x2: W - R, y1: y, y2: y, stroke: pal.line, 'stroke-width': 1 }, ticksRaw);
      svgText(ticksRaw, L - 8, y + 4, t.toFixed(2).replace(/0$/, ''), { 'text-anchor': 'end', 'font-size': 11, class: 't-dim num' });
    }
    for (const t of [-2, -1, 0, 1, 2]) {
      const y = lerp(Y0, Y1, (t + 2.5) / 5);
      svgEl('line', { x1: L, x2: W - R, y1: y, y2: y, stroke: pal.line, 'stroke-width': 1 }, ticksZ);
      svgText(ticksZ, L - 8, y + 4, (t > 0 ? '+' : '') + String(t).replace('-', '−'), { 'text-anchor': 'end', 'font-size': 11, class: 't-dim num' });
    }
    mean = svgEl('line', { x1: L, x2: W - R, stroke: pal.ink, 'stroke-width': 1.2, 'stroke-dasharray': '5 4' }, svg);
    meanLab = svgText(svg, W - R, 0, '', { 'text-anchor': 'end', 'font-size': 11.5, class: 't-dim' });
    xs = Array.from({ length: N }, (_, i) => L + 20 + (i + 0.5) * ((W - R - L - 40) / N));
    parts = xs.map((x, i) => {
      svgText(svg, x, H - 16, `#${i + 1}`, { 'text-anchor': 'middle', 'font-size': 11, class: 't-dim' });
      return {
        stem: svgEl('line', { x1: x, x2: x, 'stroke-width': 3, 'stroke-linecap': 'round' }, svg),
        dot: svgEl('circle', { cx: x, r: 6.5, stroke: pal.bg, 'stroke-width': 2 }, svg),
        val: svgText(svg, x + 11, 0, '', { 'font-size': 11, class: 't-dim num' }),
      };
    });
    update();
  }

  function update() {
    if (!parts.length) return;
    const pal = palette();
    const st = stats(shown);
    const yRaw = (v: number) => lerp(Y0, Y1, v);
    const yZ = (z: number) => lerp(Y0, Y1, (Math.max(-2.5, Math.min(2.5, z)) + 2.5) / 5);
    const base = lerp(yRaw(st.m), yZ(0), b);
    setAttrs(mean, { y1: base, y2: base });
    setAttrs(meanLab, { y: base - 7 });
    meanLab.textContent = W < 560 ? '' : b < 0.5 ? `group mean ${st.m.toFixed(2)}` : 'z = 0';
    ticksRaw.style.opacity = String(1 - b); ticksZ.style.opacity = String(b);
    shown.forEach((r, i) => {
      const y = lerp(yRaw(r), yZ(st.s < 1e-3 ? 0 : st.z[i]), b);
      const up = y < base - 0.5, down = y > base + 0.5;
      const c = up ? pal.good : down ? pal.bad : pal.faint;
      setAttrs(parts[i].stem, { y1: base, y2: y, stroke: c });
      setAttrs(parts[i].dot, { cy: y, fill: c });
      setAttrs(parts[i].val, { y: y + 4 });
      parts[i].val.textContent = b < 0.5 ? r.toFixed(2) : (st.s < 1e-3 ? 0 : st.z[i]).toFixed(1).replace('-', '−');
    });
  }

  function text() {
    const st = stats(scores);
    out.innerHTML = st.s < 1e-3
      ? '<b>All eight tie.</b> Every completion sits at the mean, every z-score is 0, and this channel pushes nothing.'
      : `Mean ${st.m.toFixed(2)}, spread ${st.s.toFixed(2)}. Green completions score above their own group and are pushed up; red ones are pushed down. Only position within the group matters.`;
  }

  const stopW = onWidth(box, build);
  text();
  return { redraw() { if (W) build(W); }, destroy() { cancel(); stopW(); stage.replaceChildren(); } };
}
