// Base Qwen3-8B's spread over BaLiBO3 recipes (231 answers; counts from the MIRA repo), in four views:
//   spread  the counts
//   energy  the same spread read as energies, -ln(share) relative to the most common recipe
//   tilt    RL as an exponential tilt p_t ∝ p_0 e^{t s} with illustrative scores
//   mix     SFT as a mixture (1 − λ) p_0 + λ q with an illustrative training spread q
import { svgEl, svgText, setAttrs, controls, slider, playButton, palette, chem, el, onWidth, frameLoop, tween, reducedMotion, type FigureInstance } from './core';

type Fam = 'carb' | 'bare' | 'rp' | 'oth';
type R = { name: string; n: number; fam: Fam; note?: string; score: number; q: number };
// score: illustrative judge (+1 bare oxide, −1 carbonate, 0 other, +2 the never-written recipe).
// q: illustrative SFT training spread; it leaves out the rule-picked recipe and includes the never-written one.
const RECIPES: R[] = [
  { name: 'B2O3 + BaCO3 + Li2CO3', n: 74, fam: 'carb', score: -1, q: 0.3 },
  { name: 'B2O3 + BaO + Li2O', n: 68, fam: 'bare', score: 1, q: 0.2 },
  { name: 'B2O3 + BaO + Li2CO3', n: 42, fam: 'carb', note: 'textbook', score: -1, q: 0.25 },
  { name: 'H3BO3 + BaCO3 + Li2CO3', n: 28, fam: 'carb', score: -1, q: 0.05 },
  { name: 'BaO + LiBO2', n: 6, fam: 'rp', note: 'rule-picked', score: 0, q: 0 },
  { name: 'H3BO3 + BaO + Li2CO3', n: 6, fam: 'carb', score: -1, q: 0 },
  { name: 'BaCO3 + LiBO2', n: 5, fam: 'oth', score: 0, q: 0 },
  { name: 'other answers', n: 2, fam: 'oth', score: 0, q: 0 },
  { name: 'H3BO3 + BaO + LiOH', n: 0, fam: 'oth', note: 'never written', score: 2, q: 0.2 },
];
const TOTAL = 231;
const P0 = RECIPES.map((r) => r.n / TOTAL);
const FAM_NAME: Record<Fam, string> = { carb: 'lithium from a carbonate', bare: 'bare oxides', rp: 'rule-picked', oth: 'other' };

export function view(kind: 'spread' | 'energy' | 'tilt' | 'mix') {
  return { mount: (stage: HTMLElement) => mount(stage, kind) };
}

export function mount(stage: HTMLElement, kind: 'spread' | 'energy' | 'tilt' | 'mix' = 'spread'): FigureInstance {
  const animated = kind === 'tilt' || kind === 'mix';
  const legend = el('div', 'legend', stage);
  const bar = animated ? controls(stage) : null;
  const box = el('div', '', stage);
  const out = el('p', 'readout', stage);
  out.setAttribute('aria-live', 'polite');

  let x = 0; // t for tilt, λ for mix
  const XMAX = kind === 'tilt' ? 3 : 1;
  const values = (): number[] => {
    if (kind === 'tilt') { const w = P0.map((p, i) => p * Math.exp(x * RECIPES[i].score)); const z = w.reduce((a, b) => a + b, 0); return w.map((u) => u / z); }
    if (kind === 'mix') return P0.map((p, i) => (1 - x) * p + x * RECIPES[i].q);
    return P0;
  };

  let play: ReturnType<typeof playButton> | null = null;
  let sl: ReturnType<typeof slider> | null = null;
  const loop = frameLoop((dt) => {
    x += dt * XMAX / 3.2;
    if (x >= XMAX) { x = XMAX; loop.stop(); play?.set(false); }
    sl?.set(x); update();
  });
  if (bar) {
    play = playButton(bar, (on) => { if (on) { if (x >= XMAX) x = 0; loop.start(); } else loop.stop(); });
    sl = slider(bar, kind === 'tilt' ? 'RL time t' : 'SFT share λ', 0, XMAX, 0.01, 0, (v) => { loop.stop(); play?.set(false); x = v; update(); });
  }

  let rows: { bar: SVGRectElement; val: SVGTextElement; mark?: SVGLineElement }[] = [];
  let X = (v: number) => v, W = 0;
  const maxShare = kind === 'mix' ? 0.36 : kind === 'tilt' ? 1 : 0.34;

  function build(width: number) {
    W = width;
    box.replaceChildren();
    const pal = palette();
    const narrow = W < 560;
    const rowH = narrow ? 30 : 32, top = 6, labW = narrow ? Math.min(168, W * 0.46) : 210, valW = 54;
    const H = top + RECIPES.length * rowH + (kind === 'energy' ? 30 : 8);
    const svg = svgEl('svg', { class: 'fig-svg', viewBox: `0 0 ${W} ${H}`, height: H, role: 'img', 'aria-label': 'Base Qwen3-8B BaLiBO3 recipes and how often each was written' }, box);
    const x0 = labW + 8, x1 = W - valW;
    const famColor = (f: Fam) => (f === 'carb' ? pal.carb : f === 'bare' ? pal.bare : f === 'rp' ? pal.rp : pal.oth);
    rows = [];
    if (kind === 'energy') {
      const maxE = 4.2;
      X = (e: number) => x0 + (e / maxE) * (x1 - x0 - 24);
      for (let k = 0; k <= 4; k++) {
        svgEl('line', { x1: X(k), x2: X(k), y1: top, y2: H - 24, stroke: pal.line, 'stroke-width': 1 }, svg);
        svgText(svg, X(k), H - 8, k === 0 ? '0 nats' : String(k), { class: 't-dim num', 'font-size': 11.5, 'text-anchor': 'middle' });
      }
      svgText(svg, x1 - 8, H - 8, '∞', { class: 't-dim', 'font-size': 13, 'text-anchor': 'middle' });
    } else {
      X = (s: number) => x0 + (s / maxShare) * (x1 - x0);
    }
    const e0 = -Math.log(Math.max(...P0));
    RECIPES.forEach((r, i) => {
      const y = top + i * rowH, cy = y + rowH / 2;
      const c = famColor(r.fam);
      const t = svgText(svg, labW, cy + 4, chem(r.name), { 'text-anchor': 'end', 'font-size': narrow ? 12 : 13, class: r.n ? 't-ink' : 't-dim' });
      if (r.note && !narrow) { t.textContent = ''; svgEl('tspan', { class: 't-dim', 'font-size': 11.5 }, t).textContent = `${r.note}  `; svgEl('tspan', {}, t).textContent = chem(r.name); }
      if (kind === 'energy') {
        const e = r.n ? -Math.log(P0[i]) - e0 : Infinity;
        svgEl('line', { x1: x0, x2: x1, y1: cy, y2: cy, stroke: pal.line, 'stroke-width': 1, 'stroke-dasharray': '1 3' }, svg);
        const ex = Number.isFinite(e) ? X(e) : x1 - 8;
        svgEl('line', { x1: ex - 11, x2: ex + 11, y1: cy, y2: cy, stroke: Number.isFinite(e) ? c : pal.faint, 'stroke-width': 3.5, 'stroke-linecap': 'round' }, svg);
        svgText(svg, W, cy + 4, Number.isFinite(e) ? e.toFixed(2) : '∞', { 'text-anchor': 'end', 'font-size': 12, class: 't-dim num' });
        return;
      }
      svgEl('rect', { x: x0, y: cy - 6, width: Math.max(0, x1 - x0), height: 12, rx: 3, fill: pal.bg2 }, svg);
      const mark = animated && P0[i] > 0 ? svgEl('line', { x1: X(P0[i]), x2: X(P0[i]), y1: cy - 9, y2: cy + 9, stroke: pal.faint, 'stroke-width': 1.5 }, svg) : undefined;
      const b = svgEl('rect', { x: x0, y: cy - 6, width: 0, height: 12, rx: 3, fill: c }, svg);
      const val = svgText(svg, x1 + 8, cy + 4, '', { 'font-size': 12, class: 't-dim num' });
      rows.push({ bar: b, val, mark });
    });
    if (kind !== 'energy') update();
  }

  function update() {
    const v = values();
    rows.forEach((r, i) => {
      const w = Math.max(0, X(Math.min(maxShare, v[i])) - X(0));
      setAttrs(r.bar, { width: w });
      r.val.textContent = kind === 'spread' ? String(RECIPES[i].n) : `${(v[i] * 100).toFixed(v[i] < 0.1 && v[i] > 0 ? 1 : 0)}%`;
      if (RECIPES[i].n === 0 && kind === 'spread') r.val.textContent = '0';
    });
    if (kind === 'tilt') {
      const never = v[8], bare = v[1];
      out.innerHTML = `t = ${x.toFixed(2)}. Bare oxide <b>${(bare * 100).toFixed(0)}%</b>. The judge's favorite, the never-written recipe, stays at <b>${(never * 100).toFixed(0)}%</b>: a tilt multiplies, and 0 × anything is 0.`;
    } else if (kind === 'mix') {
      out.innerHTML = `λ = ${x.toFixed(2)}. Rule-picked <b>${(v[4] * 100).toFixed(1)}%</b> (Base: ${(P0[4] * 100).toFixed(1)}%); never-written <b>${(v[8] * 100).toFixed(1)}%</b>. The mixture can create what its data contains. q is illustrative.`;
    }
  }

  const paint = () => {
    const pal = palette();
    const fams: Fam[] = ['carb', 'bare', 'rp', 'oth'];
    const col = { carb: pal.carb, bare: pal.bare, rp: pal.rp, oth: pal.oth };
    legend.innerHTML = fams.map((f) => `<span><i style="background:${col[f]}"></i>${FAM_NAME[f]}</span>`).join('') + (animated ? `<span><i style="background:none;width:2px;border-radius:0;background:${pal.faint}"></i>Base</span>` : '');
  };
  paint();
  if (kind === 'spread') out.textContent = '231 answers. The two most common recipes make up 61% of the spread; the recipe in the last row never appears.';
  if (kind === 'energy') out.textContent = 'Energy is −ln(share) above the most common recipe. Each nat is a factor of e; the never-written recipe has infinite energy.';

  let first = true, cancel = () => {};
  const stopW = onWidth(box, (w) => {
    build(w);
    if (first && kind === 'spread' && !reducedMotion()) {
      const finals = rows.map((r) => +r.bar.getAttribute('width')!);
      cancel = tween(1000, (t) => rows.forEach((r, i) => setAttrs(r.bar, { width: finals[i] * t })), undefined, (t) => 1 - Math.pow(1 - t, 4));
    }
    first = false;
  });

  return {
    redraw() { paint(); if (W) build(W); },
    pause: () => { loop.stop(); play?.set(false); },
    destroy() { loop.stop(); cancel(); stopW(); stage.replaceChildren(); },
  };
}
