// The one place that says which layer shows in which reading mode.
// Move a layer between modes by editing its `modes` list. Nothing else needs to change.

export const MODES = ['paper', 'balanced', 'learner'];

const P = ['paper', 'balanced', 'learner'];
const B = ['balanced', 'learner'];
const L = ['learner'];

// order = the order layers should appear inside one idea (the lint warns when a page breaks it)
export const LAYERS = {
  'eli5-context': { label: 'Why we ask', modes: L, family: 'eli5' },
  eli5: { label: 'The idea, simply', modes: L, family: 'eli5' },
  intuition: { label: 'Intuition', modes: B, family: 'plain' },
  rigorous: { label: 'Precisely', modes: P, family: 'rigor' },
  claim: { label: 'Our hypothesis', modes: P, family: 'claim' },
  formula: { label: 'Formula', modes: P, family: 'rigor' },
  visual: { label: 'Picture', modes: B, family: 'eli5' },
  figure: { label: 'Figure', modes: P, family: 'figure' },
  test: { label: 'The test', modes: P, family: 'rigor' },
  'test-eli5': { label: 'The test, simply', modes: L, family: 'eli5' },
  rivals: { label: 'Competing hypotheses', modes: P, family: 'claim' },
  results: { label: 'Results', modes: P, family: 'result' },
  'results-eli5': { label: 'Results, slowly', modes: L, family: 'eli5' },
  'ruled-out': { label: 'Ruled out', modes: P, family: 'claim' },
  prereg: { label: 'Pre-registration verdict', modes: P, family: 'result' },
  meaning: { label: 'What it means', modes: B, family: 'eli5' },
  chain: { label: 'Where this sits', modes: B, family: 'plain' },
  other: { label: 'Other considerations', modes: L, family: 'plain' },
  pending: { label: 'Not final yet', modes: P, family: 'pending' },
};

export const LAYER_ORDER = Object.keys(LAYERS);

// Layers a page must contain, by frontmatter `kind`.
export const REQUIRED = {
  result: [['rigorous'], ['claim'], ['test'], ['rivals'], ['results', 'pending']],
  concept: [['rigorous']],
  reference: [],
  overview: [],
};

// Layers a page should contain for a complete Learner reading (missing ones are reported, not fatal).
export const LEARNER_CHAIN = {
  result: ['eli5-context', 'eli5', 'intuition', 'test-eli5', 'meaning', 'chain'],
  concept: ['eli5', 'intuition'],
  reference: [],
  overview: [],
};
