// Judges against robot-lab outcomes. Two figures share this module:
//   agreement  agreement rates, and differences from the baseline with 95% CIs
//   aim        information about the lab beyond the carbonate rule (bits, log scale), and sign agreement
//              on the pairs the rule cannot decide (the tie stratum)
// Numbers: findings 19, 23, 27, ASTRAL step 1, and rf in src/data/findings.yaml. All are judge-only
// results on robot-lab data, unaffected by the SFT truncation bug. Keep in sync with findings.yaml.
import { controls, seg, el, onWidth, type FigureInstance } from './core';
import { dotplot, type Row, type Spec } from './dotplot';

const signed = (d: number) => (v: number) => (v > 0 ? '+' : '') + v.toFixed(d).replace('-', '−');

const RATES: Spec = {
  aria: 'Agreement of each judge with robot-lab outcomes',
  ref: 0.5, refLabel: 'chance', domain: [0.35, 0.75], ticks: [0.4, 0.5, 0.6, 0.7], fmt: (v) => v.toFixed(3),
  rows: [
    { group: 'ASTRAL, 35 targets', label: 'Checker', v: 17 / 34, note: '17 of 34 decided pairs: exactly chance.', kind: 'judge' },
    { group: 'ASTRAL, 35 targets', label: 'Ranker v2', v: 21 / 35, tick: 24 / 35, note: '21 of 35. The registered bar was 24 of 35 (the tick): failed.', kind: 'judge' },
    { group: 'ASTRAL, 35 targets', label: 'Comparator', v: 20 / 35, note: 'Prefers the predicted set on all 35 pairs, so it scores the base rate, 20 of 35: no power.', kind: 'judge' },
    { group: 'ARROWS³ YBCO, 1,915 pairs', label: 'Carbonate-free rule', v: 0.583, note: 'The two-line baseline: prefer the recipe without a carbonate.', kind: 'rule' },
    { group: 'ARROWS³ YBCO, 1,915 pairs', label: 'Checker vote', v: 0.616, note: '0.616: +0.033 over the rule, 95% CI [−0.043, +0.112]. Not significant.', kind: 'judge' },
    { group: 'ARROWS³ YBCO, 1,915 pairs', label: 'Comparator', v: 0.474, note: '0.474: below chance; −0.109 against the rule, 95% CI [−0.226, +0.007].', kind: 'judge' },
  ],
};
const DIFFS: Spec = {
  aria: 'Differences from the baseline with 95% confidence intervals',
  ref: 0, refLabel: 'no difference', domain: [-0.25, 0.2], ticks: [-0.2, -0.1, 0, 0.1, 0.2], fmt: signed(3),
  rows: [
    { group: 'Against the carbonate-free rule', label: 'Checker vote − rule', v: 0.033, lo: -0.043, hi: 0.112, note: 'The CI includes 0: no evidence the checker knows more than the rule.', kind: 'judge' },
    { group: 'Against the carbonate-free rule', label: 'Comparator − rule', v: -0.109, lo: -0.226, hi: 0.007, note: 'Worse than the rule; the CI barely reaches 0.', kind: 'judge' },
    { group: 'Against chance', label: 'Best channel, carbonate fixed', v: 0.022, lo: -0.005, hi: 0.057, note: 'Agreement 0.522, CI [0.495, 0.557]: once carbonate status is fixed, the best channel is at chance.', kind: 'judge' },
    { group: 'Against chance', label: 'Carbonate-free rule − chance', v: 0.083, lo: 0.010, hi: 0.154, note: 'The rule itself beats chance: the CI excludes 0.', kind: 'rule' },
  ],
};
const BITS: Spec = {
  aria: 'Information about the lab, in bits, on a log scale, with 95% confidence intervals',
  ref: 0.001, refLabel: '', domain: [0.001, 0.3], ticks: [0.001, 0.003, 0.01, 0.03, 0.1, 0.3], fmt: (v) => String(+v.toFixed(3)), log: true,
  rows: [
    { group: 'The rule alone', label: 'Carbonate-free rule', v: 0.079, lo: 0.019, hi: 0.189, note: '0.079 bits, 95% CI [0.019, 0.189].', kind: 'rule' },
    { group: 'Each judge, beyond the rule', label: 'Checker', v: 0.025, lo: 0.006, hi: 0.085, note: '0.025 bits, CI [0.006, 0.085]: about a third of what the rule carries.', kind: 'judge' },
    { group: 'Each judge, beyond the rule', label: 'Ranker', v: 0.008, lo: 0.003, hi: 0.055, note: '0.008 bits, CI [0.003, 0.055].', kind: 'judge' },
    { group: 'Each judge, beyond the rule', label: 'Comparator', v: 0.013, lo: 0.001, hi: 0.067, note: '0.013 bits, CI [0.001, 0.067].', kind: 'judge' },
  ],
};
const TIES: Spec = {
  aria: 'Sign agreement with the lab on the 1,112 pairs the rule cannot decide',
  ref: 0.5, refLabel: 'chance', domain: [0.34, 0.68], ticks: [0.4, 0.5, 0.6], fmt: (v) => v.toFixed(3),
  rows: [
    { group: '1,112 pairs the rule ties', label: 'Checker, 5 checks', v: 0.584, lo: 0.517, hi: 0.648, note: '0.584, CI [0.517, 0.648]: the one judge whose CI clears chance here.', kind: 'judge' },
    { group: '1,112 pairs the rule ties', label: 'Checker, 10 checks', v: 0.532, lo: 0.463, hi: 0.596, note: '0.532, CI [0.463, 0.596].', kind: 'judge' },
    { group: '1,112 pairs the rule ties', label: 'Ranker', v: 0.523, lo: 0.444, hi: 0.601, note: '0.523, CI [0.444, 0.601].', kind: 'judge' },
    { group: '1,112 pairs the rule ties', label: 'Comparator', v: 0.462, lo: 0.361, hi: 0.565, note: '0.462, CI [0.361, 0.565].', kind: 'judge' },
  ],
};

export function view(kind: 'agreement' | 'aim') { return { mount: (s: HTMLElement) => mount(s, kind) }; }

export function mount(stage: HTMLElement, kind: 'agreement' | 'aim' = 'agreement'): FigureInstance {
  const specs = kind === 'aim' ? [BITS, TIES] : [RATES, DIFFS];
  const labels = kind === 'aim' ? ['Bits about the lab', 'Where the rule ties'] : ['Agreement with the lab', 'Difference, with 95% CI'];
  const hints = kind === 'aim'
    ? ['Mutual information with the lab outcome, in bits; judges measured beyond what the rule already says. Hover a row.', 'Sign agreement on the pairs where both or neither recipe has a carbonate. Hover a row.']
    : ['Dashed line: chance. Hover a row for its numbers.', 'Dashed line: no difference. Bars are 95% CIs.'];
  const bar = controls(stage);
  const box = el('div', '', stage);
  const out = el('p', 'readout', stage);
  out.setAttribute('aria-live', 'polite');
  let k = 0, W = 0, cancel = () => {};
  const hover = (r: Row | null) => { out.innerHTML = r ? `<b>${r.label}.</b> ${r.note}` : hints[k]; };
  const draw = (animate: boolean) => { cancel(); cancel = dotplot(box, W, specs[k], hover, animate); hover(null); };
  seg(bar, labels, 0, (i) => { k = i; draw(true); }, 'View');
  let first = true;
  const stopW = onWidth(box, (w) => { W = w; draw(first); first = false; });
  return { redraw: () => W && draw(false), destroy() { cancel(); stopW(); stage.replaceChildren(); } };
}
