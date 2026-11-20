// One pass/fail check on a group of 8: the chance that all 8 tie (and so the check pushes nothing)
// is p^8 + (1 − p)^8. Drag the pass rate, or draw groups and count the ties.
import { svgEl, svgText, setAttrs, controls, slider, playButton, palette, el, onWidth, frameLoop, type FigureInstance } from './core';

const tie = (p: number) => p ** 8 + (1 - p) ** 8;

export function mount(stage: HTMLElement): FigureInstance {
  const bar = controls(stage);
  const box = el('div', '', stage);
  const out = el('p', 'readout', stage);
  out.setAttribute('aria-live', 'polite');

  let p = 0.85, draws = 0, ties = 0, group: boolean[] = Array.from({ length: 8 }, () => Math.random() < p);
  slider(bar, 'Pass rate', 0, 1, 0.01, p, (v) => { p = v; draws = ties = 0; update(); });
  let acc = 0;
  const loop = frameLoop((dt) => { acc += dt; if (acc > 0.55) { acc = 0; sample(); } });
  const play = playButton(bar, (on) => (on ? (sample(), loop.start()) : loop.stop()), 'Draw groups');

  function sample() {
    group = Array.from({ length: 8 }, () => Math.random() < p);
    draws++;
    if (group.every((g) => g === group[0])) ties++;
    update();
  }

  let W = 0;
  const H = 250;
  let marker!: SVGCircleElement, guideV!: SVGLineElement, guideH!: SVGLineElement, dots: SVGCircleElement[] = [], tieLab!: SVGTextElement;
  let X = (v: number) => v, Y = (v: number) => v;

  function build(w: number) {
    W = w;
    box.replaceChildren();
    const pal = palette();
    const narrow = W < 560;
    const L = 44, R = 16, T = 14, B = 34;
    const plotR = narrow ? W - R : W * 0.66;
    X = (v) => L + v * (plotR - L);
    Y = (v) => T + (1 - v) * (H - T - B);
    const svg = svgEl('svg', { class: 'fig-svg', viewBox: `0 0 ${W} ${narrow ? H + 70 : H}`, height: narrow ? H + 70 : H, role: 'img', 'aria-label': 'Chance that a group of 8 ties against the pass rate' }, box);
    for (const t of [0, 0.25, 0.5, 0.75, 1]) {
      svgEl('line', { x1: L, x2: plotR, y1: Y(t), y2: Y(t), stroke: pal.line }, svg);
      svgText(svg, L - 8, Y(t) + 4, `${t * 100}%`, { 'text-anchor': 'end', 'font-size': 11, class: 't-dim num' });
      svgText(svg, X(t), H - B + 18, `${t * 100}%`, { 'text-anchor': 'middle', 'font-size': 11, class: 't-dim num' });
    }
    svgText(svg, (L + plotR) / 2, H - 2, 'pass rate', { 'text-anchor': 'middle', 'font-size': 11.5, class: 't-dim' });
    const d = Array.from({ length: 201 }, (_, i) => { const v = i / 200; return `${i ? 'L' : 'M'}${X(v).toFixed(1)},${Y(tie(v)).toFixed(1)}`; }).join('');
    svgEl('path', { d: d + `L${X(1)},${Y(0)}L${X(0)},${Y(0)}Z`, fill: pal.amber, 'fill-opacity': 0.07 }, svg);
    svgEl('path', { d, fill: 'none', stroke: pal.amber, 'stroke-width': 2.2 }, svg);
    guideV = svgEl('line', { stroke: pal.faint, 'stroke-dasharray': '3 3' }, svg);
    guideH = svgEl('line', { stroke: pal.faint, 'stroke-dasharray': '3 3' }, svg);
    marker = svgEl('circle', { r: 6.5, fill: pal.amber, stroke: pal.bg, 'stroke-width': 2.5 }, svg);

    // the group of eight
    const gx = narrow ? L : plotR + 36, gy = narrow ? H + 20 : T + 40, gw = narrow ? W - L - R : W - R - gx;
    svgText(svg, gx, gy - 16, 'one group of 8', { 'font-size': 11.5, class: 't-dim' });
    const step = Math.min(30, gw / 8);
    dots = Array.from({ length: 8 }, (_, i) => svgEl('circle', { cx: gx + step * (i + 0.5), cy: gy + 8, r: Math.min(10, step / 2 - 3), 'stroke-width': 1.6 }, svg));
    tieLab = svgText(svg, gx, gy + 44, '', { 'font-size': 12.5, class: 't-ink' });
    update();
  }

  function update() {
    if (!marker) return;
    const pal = palette();
    const t = tie(p);
    setAttrs(marker, { cx: X(p), cy: Y(t) });
    setAttrs(guideV, { x1: X(p), x2: X(p), y1: Y(t), y2: Y(0) });
    setAttrs(guideH, { x1: X(0), x2: X(p), y1: Y(t), y2: Y(t) });
    const same = group.every((g) => g === group[0]);
    dots.forEach((d, i) => setAttrs(d, { fill: group[i] ? pal.good : pal.bg, stroke: group[i] ? pal.good : pal.bad }));
    tieLab.textContent = same ? `all ${group[0] ? 'pass' : 'fail'}: a tie, no push` : `${group.filter(Boolean).length} pass, ${group.filter((g) => !g).length} fail: a signal`;
    out.innerHTML = `At a pass rate of ${(p * 100).toFixed(0)}%, a group ties with chance <b>${(t * 100).toFixed(1)}%</b>.` +
      (draws ? ` Drawn: ${ties} ties in ${draws} groups.` : ' A check most answers pass is mostly silent.');
  }

  const stopW = onWidth(box, build);
  return {
    redraw() { if (W) build(W); },
    pause: () => { loop.stop(); play.set(false); },
    destroy() { loop.stop(); stopW(); stage.replaceChildren(); },
  };
}
