// Covering versus picking. A two-lump data spread q, and the best single bell curve p under each
// direction of KL: SFT minimizes KL(q || p) and must cover both lumps; RL with a KL leash pays
// KL(p || q), only where p puts weight, so it can sit on one lump. Shapes are illustrative.
import { svgEl, svgText, setAttrs, controls, seg, palette, el, onWidth, tween, lerp, type FigureInstance } from './core';

const N = (x: number, m: number, s: number) => Math.exp(-0.5 * ((x - m) / s) ** 2) / (s * Math.sqrt(2 * Math.PI));
const q = (x: number) => 0.55 * N(x, -2, 0.7) + 0.45 * N(x, 2.2, 0.8);
const XS = Array.from({ length: 481 }, (_, i) => -6 + (i * 12) / 480);
const DX = 12 / 480;

function fits() {
  // forward KL: match the moments of q
  let m = 0, v = 0;
  for (const x of XS) m += x * q(x) * DX;
  for (const x of XS) v += (x - m) ** 2 * q(x) * DX;
  const fwd = { m, s: Math.sqrt(v) };
  // reverse KL: grid search
  let best = { m: 0, s: 1, kl: Infinity };
  for (let mm = -4; mm <= 4; mm += 0.05) for (let ss = 0.3; ss <= 3; ss += 0.025) {
    let kl = 0;
    for (const x of XS) { const p = N(x, mm, ss); if (p > 1e-12) kl += p * Math.log(p / Math.max(q(x), 1e-300)) * DX; }
    if (kl < best.kl) best = { m: mm, s: ss, kl };
  }
  return { fwd, rev: { m: best.m, s: best.s } };
}

export function mount(stage: HTMLElement): FigureInstance {
  const bar = controls(stage);
  const box = el('div', '', stage);
  const out = el('p', 'readout', stage);
  out.setAttribute('aria-live', 'polite');
  const { fwd, rev } = fits();
  let k = 0, cur = { ...fwd }, cancel = () => {};
  seg(bar, ['SFT: KL(data ‖ model)', 'RL with a leash: KL(model ‖ data)'], 0, (i) => {
    cancel();
    k = i;
    const from = { ...cur }, to = i ? rev : fwd;
    cancel = tween(900, (t) => { cur = { m: lerp(from.m, to.m, t), s: lerp(from.s, to.s, t) }; update(); });
    text();
  }, 'Objective');

  let W = 0;
  const H = 240;
  let fitPath!: SVGPathElement, fitFill!: SVGPathElement, X = (x: number) => x, Y = (y: number) => y;
  function build(w: number) {
    W = w;
    box.replaceChildren();
    const pal = palette();
    X = (x) => 16 + ((x + 6) / 12) * (W - 32);
    Y = (y) => H - 30 - (y / 0.62) * (H - 50);
    const svg = svgEl('svg', { class: 'fig-svg', viewBox: `0 0 ${W} ${H}`, height: H, role: 'img', 'aria-label': 'A two-lump data spread and the single bell curve each objective fits to it' }, box);
    svgEl('line', { x1: X(-6), x2: X(6), y1: Y(0), y2: Y(0), stroke: pal.line2 }, svg);
    const d = XS.map((x, i) => `${i ? 'L' : 'M'}${X(x).toFixed(1)},${Y(q(x)).toFixed(1)}`).join('');
    svgEl('path', { d: d + `L${X(6)},${Y(0)}L${X(-6)},${Y(0)}Z`, fill: pal.ink, 'fill-opacity': 0.06 }, svg);
    svgEl('path', { d, fill: 'none', stroke: pal.ink2, 'stroke-width': 1.4 }, svg);
    svgText(svg, X(-2), Y(q(-2)) - 10, 'data, lump 1', { 'text-anchor': 'middle', 'font-size': 12, class: 't-dim' });
    svgText(svg, X(2.2), Y(q(2.2)) - 10, 'lump 2', { 'text-anchor': 'middle', 'font-size': 12, class: 't-dim' });
    fitFill = svgEl('path', { 'fill-opacity': 0.1 }, svg);
    fitPath = svgEl('path', { fill: 'none', 'stroke-width': 2.6, 'stroke-linejoin': 'round' }, svg);
    update();
  }
  function update() {
    if (!fitPath) return;
    const pal = palette();
    const c = k ? pal.rl : pal.sft;
    const d = XS.map((x, i) => `${i ? 'L' : 'M'}${X(x).toFixed(1)},${Y(Math.min(0.62, N(x, cur.m, cur.s))).toFixed(1)}`).join('');
    setAttrs(fitPath, { d, stroke: c });
    setAttrs(fitFill, { d: d + `L${X(6)},${Y(0)}L${X(-6)},${Y(0)}Z`, fill: c });
  }
  function text() {
    out.innerHTML = k
      ? '<b>Picks one lump.</b> KL(model ‖ data) only charges where the model puts weight, so ignoring lump 2 is free.'
      : '<b>Covers both lumps.</b> KL(data ‖ model) is infinite if the model misses any data, so the bell spreads over both, and over the gap between them.';
  }
  text();
  const stopW = onWidth(box, build);
  return { redraw() { if (W) build(W); }, destroy() { cancel(); stopW(); stage.replaceChildren(); } };
}
