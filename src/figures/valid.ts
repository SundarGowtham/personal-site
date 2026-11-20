// One right answer, or many. Eight recipes, three of them valid (V). The same starting spread is run
// under three update rules (tabular, continuous time):
//   graded score, natural gradient:     d ln π_y/dt = r_y − r̄  with graded r      -> one winner
//   valid-set reward, natural gradient:  r = 1_V                                     -> ratios inside V kept
//   valid-set reward, plain gradient:    dθ_y/dt = π_y (r_y − r̄) on logits          -> rich get richer inside V
// Starting spread and scores are illustrative.
import { svgEl, svgText, setAttrs, controls, playButton, button, palette, el, onWidth, frameLoop, reducedMotion, type FigureInstance } from './core';

const P0 = [0.22, 0.08, 0.16, 0.05, 0.2, 0.1, 0.12, 0.07];
const VALID = [true, false, true, false, false, true, false, false];
const GRADED = [0.8, 0.1, 0.95, 0.2, 0.3, 0.7, 0.15, 0.25];
const TMAX = 14;

function run(kind: 0 | 1 | 2, t: number) {
  if (kind < 2) {
    const r = kind === 0 ? GRADED.map((g) => g * 1.6) : VALID.map((v) => (v ? 1 : 0));
    const w = P0.map((p, i) => p * Math.exp(t * r[i]));
    const z = w.reduce((a, b) => a + b, 0);
    return w.map((x) => x / z);
  }
  // plain gradient on logits, integrated with small Euler steps
  const th = P0.map(Math.log);
  const r = VALID.map((v) => (v ? 1 : 0));
  const steps = Math.ceil(t * 40), h = t / Math.max(1, steps);
  let p = P0.slice();
  for (let s = 0; s < steps; s++) {
    const rb = p.reduce((a, x, i) => a + x * r[i], 0);
    for (let i = 0; i < 8; i++) th[i] += h * 6 * p[i] * (r[i] - rb);
    const m = Math.max(...th), e = th.map((x) => Math.exp(x - m)), z = e.reduce((a, b) => a + b, 0);
    p = e.map((x) => x / z);
  }
  return p;
}

const TITLES = ['Graded score', 'Valid set, natural gradient', 'Valid set, plain gradient'];

export function mount(stage: HTMLElement): FigureInstance {
  const bar = controls(stage);
  const box = el('div', '', stage);
  const out = el('p', 'readout', stage);
  out.setAttribute('aria-live', 'polite');
  let t = 0;
  const loop = frameLoop((dt) => { t += dt * (TMAX / 6); if (t >= TMAX) { t = TMAX; loop.stop(); play.set(false); } update(); });
  const play = playButton(bar, (on) => { if (on) { if (t >= TMAX) t = 0; loop.start(); } else loop.stop(); });
  button(bar, 'Reset', () => { loop.stop(); play.set(false); t = 0; update(); });

  let W = 0;
  let bars: SVGRectElement[][] = [], H = 0;
  function build(w: number) {
    W = w;
    box.replaceChildren();
    const pal = palette();
    const cols = W < 640 ? 1 : 3;
    const gap = 28, pw = (W - gap * (cols - 1)) / cols, ph = 210;
    H = Math.ceil(3 / cols) * (ph + 40);
    const svg = svgEl('svg', { class: 'fig-svg', viewBox: `0 0 ${W} ${H}`, height: H, role: 'img', 'aria-label': 'Three update rules on the same eight recipes' }, box);
    bars = [];
    for (let k = 0; k < 3; k++) {
      const ox = (k % cols) * (pw + gap), oy = Math.floor(k / cols) * (ph + 40);
      svgText(svg, ox, oy + 14, TITLES[k], { 'font-size': 12.5, 'font-weight': 600, class: 't-ink' });
      const Y0 = oy + ph, top = oy + 30;
      svgEl('line', { x1: ox, x2: ox + pw, y1: Y0, y2: Y0, stroke: pal.line2 }, svg);
      const bw = pw / 8;
      bars.push([]);
      for (let i = 0; i < 8; i++) {
        const x = ox + i * bw + bw * 0.16;
        if (VALID[i]) svgText(svg, x + bw * 0.34, Y0 + 15, 'valid', { 'text-anchor': 'middle', 'font-size': 10, class: 't-dim' });
        bars[k].push(svgEl('rect', { x, width: bw * 0.68, rx: 2, fill: VALID[i] ? pal.good : pal.faint, 'data-y0': Y0, 'data-top': top }, svg));
      }
    }
    update();
  }
  function update() {
    const res = [0, 1, 2].map((k) => run(k as 0 | 1 | 2, t));
    bars.forEach((row, k) => row.forEach((b, i) => {
      const y0 = +b.getAttribute('data-y0')!, top = +b.getAttribute('data-top')!;
      const h = res[k][i] * (y0 - top);
      setAttrs(b, { y: y0 - h, height: Math.max(0, h) });
    }));
    const share = (p: number[]) => p.reduce((a, x, i) => a + (VALID[i] ? x : 0), 0);
    const top = (p: number[]) => Math.max(...p.filter((_, i) => VALID[i]));
    out.innerHTML = `Time ${t.toFixed(1)}. Top valid recipe holds <b>${(top(res[0]) * 100).toFixed(0)}%</b> / <b>${(top(res[1]) * 100).toFixed(0)}%</b> / <b>${(top(res[2]) * 100).toFixed(0)}%</b> under the three rules; the valid set holds ${(share(res[1]) * 100).toFixed(0)}% under the natural gradient. The graded score crowns one winner; the plain gradient favors whichever valid recipe was already common; only the natural gradient keeps the valid recipes in their starting ratios.`;
  }
  const stopW = onWidth(box, build);
  let played = false;
  const autoplay = () => { if (!played && !reducedMotion()) { played = true; setTimeout(() => { if (t === 0) { play.set(true); loop.start(); } }, 500); } };
  autoplay();
  return {
    resume: autoplay, redraw() { if (W) build(W); }, pause: () => { loop.stop(); play.set(false); }, destroy() { loop.stop(); stopW(); stage.replaceChildren(); } };
}
