---
title: "Limits and names"
part: Reference
order: 80
summary: "What this project cannot claim, and what each model name means."
status: ready
kind: reference
---

## Limits {#limits}

- **One model, one run per setting.** Every result is for Qwen3-8B trained through QLoRA adapters, with one training run per setting and one seed. Full fine-tuning, other model sizes and run-to-run variation are untested.
- **Idealized pictures.** The tilt and mixture derivations treat every recipe's probability as its own parameter. A network shares weights between recipes; the derivations say what each objective pushes toward, and the exact-reach test measures what the network did.
- **Short RL.** RL runs stop at 300 steps. Whether thousands of steps add recipes :cite[liu2025prorl] is not tested here.
- **Small lab sets.** ASTRAL has 35 targets and gives precursor species without molar ratios, so several ranker channels cannot be computed on it. ARROWS³ is large, but covers three targets, mostly YBCO.
- **"Held out" is relative.** The 40 held-out targets were never used for RL, but 34 of them appear in the RL starting model's SFT training data.
- **Validity, not quality.** Every reward used for training checks validity. No reward in this project measures what the lab measures, so no RL result here can be read as better chemistry.
- **A database is not a chemistry registry.** `precursors_exist` checks Materials Project, which omits real, working precursors such as Y₂(CO₃)₃.
- **Support is estimated.** "Never written" means not seen within a sampling budget. Exact teacher-forced scoring of fixed strings (P-20-3) is the one readout that does not depend on sampling.
- **Pending.** Every claim about what SFT does waits on Phase 20 ([the bug](/mira/methods/bug/)).

## Names {#names}

| name | what it is |
|---|---|
| Base | Qwen3-8B with no adapter |
| Corpus SFT | SFT on the literature corpus (1,217 examples); the RL start for GDPO-300 |
| RS-SFT | SFT on Base's own completions that scored at least 0.9 on the checker (283 examples) |
| E3 | SFT on Base's own checker-valid samples, favoring rare recipes (505 examples) |
| E3c | as E3, without the rarity preference (505 examples) |
| format-only SFT | a short SFT run meant to teach only the output format |
| GDPO-300 | RL from Corpus SFT with the checker reward, 300 steps |
| Phase 12 | RL from RS-SFT with five checker channels, $\beta = 0$, read at step 300 |
| E1 | RL from RS-SFT with the ranker reward, $\beta = 0$, 300 steps |
| `*-full` | the Phase 20 retrains: loss on the assistant turn only, nothing truncated (`sft-rssft-full`, `sft-e3-full`, `sft-e3c-full`, E1-full) |
| S1–S7 | the seven training steps ([the experiments](/mira/experiments/design/#steps)) |
| checker, ranker, comparator | the three judges ([the judges](/mira/judges/three-judges/)) |
| [C], [E] | confirmatory (registered) and exploratory results |
| spread | the model's probabilities over recipes for one target |
| support | the recipes with any probability |
| nat | the unit of energy; one nat higher is $e \approx 2.7$ times rarer |
| exponential tilt | $p \propto p_0\,e^{tr}$: what RL does to a spread |
| mixture | $(1-\lambda)\,p_0 + \lambda q$: what SFT does to a spread |
| textbook, rule-picked | ASTRAL's two precursor sets for each target |
| hit | the rule-picked set written at least once in 32 tries |
| resampling floor | the new-recipe rate the starting model produces when simply sampled again |
| capacity | mean within-group variance of a judge's z-scored votes, 0 to 87.5% |
