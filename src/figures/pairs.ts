// The robot lab's 35 compounds, one dot each: purity from the textbook's powders (across) against purity
// from the robot's powders (up). Filled = Base Qwen3-8B wrote the robot's powders at least once in 1,024 tries.
// Real data: src/data/astral-pairs.json.
import { svgEl, svgText, controls, seg, palette, el, onWidth, type FigureInstance } from './core';
import data from '../data/astral-pairs.json';

type Pair = (typeof data)[number];
const sub = (s: string) => s.replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[+d]);
const pct = (v: number) => `${Math.round(v * 100)}%`;
const clearWin = (d: Pair) => Math.round((d.robotPurity - d.textbookPurity) * 100) >= 10;
const VIEWS: { label: string; keep: (d: Pair) => boolean; say: string }[] = [
  { label: 'All 35', keep: () => true, say: 'Tap or hover a dot to see both recipes.' },
  { label: 'Robot clearly better', keep: clearWin, say: '<b>13 clear wins</b> (10 points or more). The model wrote 5 of them. The other 8 never appeared.' },
  { label: 'Never written', keep: (d) => d.written === 0, say: '<b>18 recipes never appeared.</b> The furnace liked 8 of them clearly better and 2 clearly worse.' },
];

export function mount(stage: HTMLElement): FigureInstance {
  const bar = controls(stage);
  const box = el('div', '', stage);
  const out = el('p', 'readout', stage);
  out.setAttribute('aria-live', 'polite');
  let k = 0, W = 0, picked: Pair | null = null;
  let marks: { d: Pair; g: SVGGElement; ring: SVGCircleElement }[] = [];
  seg(bar, VIEWS.map((v) => v.label), 0, (i) => { k = i; picked = null; show(); }, 'Which compounds');

  function show() {
    for (const m of marks) {
      m.g.setAttribute('opacity', VIEWS[k].keep(m.d) ? '1' : '0.13');
      m.ring.setAttribute('opacity', m.d === picked ? '1' : '0');
    }
    out.innerHTML = picked
      ? `<b>${sub(picked.target)}.</b> Textbook: ${picked.textbook.map(sub).join(' + ')}, ${pct(picked.textbookPurity)} pure. Robot: ${picked.robot.map(sub).join(' + ')}, ${pct(picked.robotPurity)}. The model wrote the robot’s powders in ${picked.written ? picked.written : 'none'} of ${picked.answers.toLocaleString('en-US')} readable answers.`
      : VIEWS[k].say;
  }

  function build(w: number) {
    W = w;
    box.replaceChildren();
    marks = [];
    const pal = palette();
    const S = Math.min(W, 560), L = 46, B = 46, T = 26, R = 12;
    const side = S - L - R, H = T + side + B, x0 = (W - S) / 2 + L;
    const X = (v: number) => x0 + (v / 0.9) * side, Y = (v: number) => T + side - (v / 0.9) * side;
    const svg = svgEl('svg', { class: 'fig-svg', viewBox: `0 0 ${W} ${H}`, height: H, role: 'group', 'aria-label': 'Purity from the robot’s powders against purity from the textbook’s powders for 35 compounds' }, box);
    svgEl('path', { d: `M${X(0)},${Y(0)}L${X(0.9)},${Y(0.9)}L${X(0)},${Y(0.9)}Z`, fill: pal.bare, 'fill-opacity': 0.06 }, svg);
    for (const t of [0, 0.2, 0.4, 0.6, 0.8]) {
      svgEl('line', { x1: X(t), x2: X(t), y1: Y(0), y2: Y(0.9), stroke: pal.line }, svg);
      svgEl('line', { x1: X(0), x2: X(0.9), y1: Y(t), y2: Y(t), stroke: pal.line }, svg);
      svgText(svg, X(t), Y(0) + 17, pct(t), { 'text-anchor': 'middle', 'font-size': 12, class: 't-dim num' });
      svgText(svg, X(0) - 7, Y(t) + 4, pct(t), { 'text-anchor': 'end', 'font-size': 12, class: 't-dim num' });
    }
    svgEl('line', { x1: X(0), y1: Y(0), x2: X(0.9), y2: Y(0.9), stroke: pal.ink2, 'stroke-width': 1.2, 'stroke-dasharray': '4 4' }, svg);
    svgText(svg, X(0), 13, '↑ purity, robot’s powders', { 'font-size': 13, class: 't-ink' });
    svgText(svg, X(0.9), H - 6, 'purity, textbook powders →', { 'text-anchor': 'end', 'font-size': 13, class: 't-ink' });
    svgText(svg, X(0.02), Y(0.855), 'robot’s recipe is purer', { 'font-size': 13, class: 't-dim' });
    svgText(svg, X(0.88), Y(0.025), 'textbook is purer', { 'text-anchor': 'end', 'font-size': 13, class: 't-dim' });
    for (const d of data) {
      const cx = X(d.textbookPurity), cy = Y(d.robotPurity);
      const g = svgEl('g', { tabindex: 0, role: 'button', 'aria-label': `${d.target}: textbook ${pct(d.textbookPurity)}, robot ${pct(d.robotPurity)}, ${d.written ? 'written by the model' : 'never written by the model'}`, style: 'cursor:pointer;outline:none' }, svg);
      svgEl('circle', { cx, cy, r: 14, fill: 'transparent' }, g);
      const ring = svgEl('circle', { cx, cy, r: 11, fill: 'none', stroke: pal.ink, 'stroke-width': 1.5, opacity: 0 }, g);
      svgEl('circle', { cx, cy, r: 6, fill: d.written ? pal.sft : pal.bg, stroke: d.written ? pal.bg : pal.rl, 'stroke-width': d.written ? 1.5 : 2.4 }, g);
      const pick = () => { if (VIEWS[k].keep(d)) { picked = d; show(); } };
      g.addEventListener('pointerenter', pick); g.addEventListener('focus', pick); g.addEventListener('click', pick);
      marks.push({ d, g, ring });
    }
    show();
  }

  const key = el('div', 'legend');
  const item = (html: string) => { el('span', '', key).innerHTML = html; };
  item('<i style="border-radius:50%;background:var(--sft)"></i>the model wrote the robot’s powders');
  item('<i style="border-radius:50%;box-sizing:border-box;border:2.4px solid var(--rl)"></i>never, in 1,024 tries');
  stage.insertBefore(key, box);
  const stopW = onWidth(box, build);
  return { redraw() { if (W) build(W); }, destroy() { stopW(); stage.replaceChildren(); } };
}
