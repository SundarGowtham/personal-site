// The 1,024-token bug: one median training example per dataset, what the old trainer kept, and what the loss covered.
// Lengths: docs/phases/PHASE20_RESULTS.md (Gate T table, medians) and PHASE20_FINDINGS_AUDIT.md (draft finding 35).
// prompt ≈ median full length − median loss tokens; the cut is at 1,024 tokens (TRL truncation_mode=keep_start).
import { svgEl, svgText, setAttrs, controls, seg, palette, alpha, el, onWidth, tween, lerp, type FigureInstance } from './core';

const SETS = [
  { name: 'Corpus SFT', full: 4825, prompt: 497, reached: '0 of 1,217' },
  { name: 'RS-SFT', full: 5468, prompt: 847, reached: '0 of 283' },
  { name: 'E3 / E3c', full: 5843, prompt: 841, reached: '2 of 505' },
];
const CUT = 1024, MAXT = 6200;

export function mount(stage: HTMLElement): FigureInstance {
  const bar = controls(stage);
  const box = el('div', '', stage);
  const out = el('p', 'readout', stage);
  out.setAttribute('aria-live', 'polite');
  let k = 0, fixed = 0, cur = { full: SETS[0].full, prompt: SETS[0].prompt, fix: 0 }, cancel = () => {};
  seg(bar, SETS.map((s) => s.name), 0, (i) => { k = i; go(); }, 'Dataset');
  seg(bar, ['Before the fix', 'After the fix'], 0, (i) => { fixed = i; go(); }, 'Trainer');

  function go() {
    cancel();
    const from = { ...cur }, s = SETS[k];
    cancel = tween(750, (t) => { cur = { full: lerp(from.full, s.full, t), prompt: lerp(from.prompt, s.prompt, t), fix: lerp(from.fix, fixed, t) }; update(); });
    text();
  }

  let W = 0;
  const H = 168;
  let X = (t: number) => t;
  let e: Record<string, SVGElement> = {};
  function build(w: number) {
    W = w;
    box.replaceChildren();
    const pal = palette();
    X = (t: number) => 2 + (t / MAXT) * (W - 4);
    const svg = svgEl('svg', { class: 'fig-svg', viewBox: `0 0 ${W} ${H}`, height: H, role: 'img', 'aria-label': 'A median training example, the 1,024-token cut, and what the loss covered' }, box);
    const y0 = 50, h = 30;
    for (const t of [0, 1000, 2000, 3000, 4000, 5000, 6000]) {
      svgEl('line', { x1: X(t), x2: X(t), y1: y0 - 6, y2: H - 24, stroke: pal.line }, svg);
      svgText(svg, X(t), H - 6, t ? t.toLocaleString('en-US') : '0 tokens', { 'text-anchor': t ? 'middle' : 'start', 'font-size': 11, class: 't-dim num' });
    }
    e.prompt = svgEl('rect', { y: y0, height: h, rx: 4, fill: alpha(pal.oth, 0.45) }, svg);
    e.reason = svgEl('rect', { y: y0, height: h, rx: 4, fill: alpha(pal.sft, 0.22) }, svg);
    e.answer = svgEl('rect', { y: y0, height: h, rx: 3, width: 16, fill: pal.gold }, svg);
    e.dropped = svgEl('rect', { y: y0 - 2, height: h + 4, fill: pal.bg, opacity: 0.72 }, svg);
    e.tPrompt = svgText(svg, 0, y0 - 10, 'prompt', { 'font-size': 11.5, class: 't-dim' });
    e.tReason = svgText(svg, 0, y0 - 10, 'reasoning', { 'font-size': 11.5, class: 't-dim' });
    e.tAnswer = svgText(svg, 0, y0 - 10, 'answer', { 'font-size': 11.5, 'font-weight': 600, 'text-anchor': 'end', fill: pal.gold });
    e.loss = svgEl('rect', { y: y0 + h + 12, height: 6, rx: 3 }, svg);
    e.tLoss = svgText(svg, 0, y0 + h + 34, '', { 'font-size': 12 });
    e.cut = svgEl('line', { x1: X(CUT), x2: X(CUT), y1: y0 - 26, y2: y0 + h + 22, stroke: pal.bad, 'stroke-width': 1.6, 'stroke-dasharray': '4 3' }, svg);
    e.tCut = svgText(svg, X(CUT) + 6, y0 - 20, 'cut at 1,024 tokens', { 'font-size': 11.5, 'font-weight': 600, fill: pal.bad });
    update();
  }
  function update() {
    if (!e.prompt || !W) return;
    const pal = palette();
    const f = cur.fix;
    setAttrs(e.prompt, { x: X(0), width: X(cur.prompt) - X(0) - 1 });
    setAttrs(e.reason, { x: X(cur.prompt) + 1, width: Math.max(0, X(cur.full) - X(cur.prompt) - 1) });
    setAttrs(e.answer, { x: X(cur.full) - 16 });
    setAttrs(e.dropped, { x: X(CUT), width: Math.max(0, X(cur.full) - X(CUT) + 2), opacity: 0.72 * (1 - f) });
    setAttrs(e.tPrompt, { x: X(0) });
    setAttrs(e.tReason, { x: X(cur.prompt) + 6 });
    setAttrs(e.tAnswer, { x: X(cur.full) });
    setAttrs(e.cut, { opacity: 1 - f }); setAttrs(e.tCut, { opacity: 1 - f });
    const a = lerp(0, cur.prompt, f), b = lerp(CUT, cur.full, f);
    setAttrs(e.loss, { x: X(a), width: X(b) - X(a), fill: f > 0.5 ? pal.good : pal.bad });
    setAttrs(e.tLoss, { x: X(a), fill: f > 0.5 ? pal.good : pal.bad });
    e.tLoss.textContent = f > 0.5 ? 'the loss covers the whole assistant turn, answer included' : 'the loss covered the prompt and the first reasoning tokens';
  }
  function text() {
    const s = SETS[k], kept = CUT - s.prompt;
    out.innerHTML = fixed
      ? `${s.name}, median example: ${s.full.toLocaleString('en-US')} tokens. The loss now covers the ${(s.full - s.prompt).toLocaleString('en-US')} assistant tokens, answer included, and none of the ${s.prompt} prompt tokens.`
      : `${s.name}, median example: ${s.full.toLocaleString('en-US')} tokens, cut to 1,024: the prompt (${s.prompt}) plus the first ~${Math.round(kept / 10) * 10} reasoning tokens. <b>${Math.round((100 * s.prompt) / CUT)}%</b> of trained tokens were prompt. Examples that reached their answer: <b>${s.reached}</b>.`;
  }
  text();
  const stopW = onWidth(box, build);
  return { redraw() { if (W) build(W); }, destroy() { cancel(); stopW(); stage.replaceChildren(); } };
}
