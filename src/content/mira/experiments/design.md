---
title: "The experiments"
part: The experiments
order: 50
summary: "Seven training steps, each read the same way: new recipes against a resampling floor, exact reach, where the change is written, how many directions it needs, and lab hits. Phase 20 reruns the steps the bug touched."
status: waits-on-phase20
kind: result
---

## Seven steps {#steps}

:::eli5-context
To compare SFT and RL fairly, read every training step the same way, with the same rulers.
:::

:::eli5
Each experiment takes a model before training and the same model after. We ask both for recipes and compare. Seven before-and-after pairs, four made by SFT and three by RL, all measured with the same five rulers.
:::

:::rigorous
The step table (docs/phases/PHASE17_PREREG.md):

| step | before → after | force | trained on |
|---|---|---|---|
| S1 | Base → Corpus SFT | mixture | 1,217 published recipes |
| S2 | Base → RS-SFT | mixture | Base's answers with checker score ≥ 0.9, 283 targets |
| S3 | Base → E3 | mixture | 505 of Base's valid answers, rare ones favored |
| S4 | Base → E3c | mixture | 505 of Base's valid answers |
| S5 | Corpus SFT → GDPO-300 | tilt | the 10-check checker |
| S6 | RS-SFT → Phase 12 | tilt | the 5-check checker, $\beta = 0$ |
| S7 | RS-SFT → E1 | tilt | the ranker, $\beta = 0$ |

All are QLoRA adapters on Qwen3-8B; every RL step is GDPO, 300 steps, 8 answers per target. S1 to S4 were trained by the truncated SFT path; S5 to S7 start from it. Phase 20 rebuilds S2 to S4 and S7 as `sft-rssft-full`, `sft-e3-full`, `sft-e3c-full` and E1-full, sampled with vLLM at temperature 0.9, top-p 0.95, up to 8,192 new tokens, seed 42, on the 35 ASTRAL targets and the held-out list.
:::

## The resampling floor {#floor}

:::eli5
Ask the same model twice and the second batch of answers will contain a few recipes the first batch missed, just by luck. So "new recipes" only count if a trained model finds more of them than the untrained model finds by being asked again.
:::

:::rigorous
For a step $p \to p'$, draw a reference set from $p$ and a test set of $n$ samples per target from $p'$. The new-recipe rate is the share of test samples whose recipe is absent from the reference set. The floor is the same quantity with the test set drawn from $p$ itself: what resampling alone produces. A step adds support only if its rate exceeds the floor with a CI that excludes zero. Bootstraps cluster by target.
:::

## Five readouts {#readouts}

:::rigorous
1. **New recipes against the floor** (P-20-1, P-20-2).
2. **Exact reach:** log-probability change of fixed recipe strings, sampled against unsampled (P-20-3, [RL tilts](/mira/theory/tilt/#tilt--test)).
3. **Location:** the depth by which half the step's effect is written (P-20-4, [mechanism](/mira/mechanism/where/)).
4. **Dimension:** how much of the effect its top 4 directions carry (P-20-5).
5. **ASTRAL hits:** on how many of the 35 targets the model writes ASTRAL's rule-picked precursor set at least once in 32 tries (the metric of findings 18 and 22). Measured, with no prediction.

Hits are compared target by target with McNemar's exact test, which counts only targets that changed. If $d$ targets change and all change the same way, the two-sided $p$ is $2\cdot2^{-d}$, so fewer than 6 changed targets can never reach $p < 0.05$, however lopsided. With 35 targets and 32 samples each, a hit comparison between two RL checkpoints is underpowered by design, which is why the support readouts, not hits, carry the registered predictions.
:::

:::claim
SFT steps add recipes above the floor; RL steps do not (P-20-1, P-20-2).
:::

:::test
P-20-1: for each of `sft-rssft-full`, `sft-e3-full` and `sft-e3c-full`, the rate above Base's floor is positive with the CI's lower end above 0. P-20-2: E1-full at steps 100, 200 and 300 does not exceed `sft-rssft-full`'s floor. Analyses run only after the pre-registration commit exists, and every analysis script checks for it.
:::

:::test-eli5
Train fresh models the right way, ask each one for recipes, and count the new ones against the "just ask again" baseline.
:::

:::rivals
1. RL adds support given more steps than 300 :cite[liu2025prorl].
2. SFT on self-generated data only reweights, like RL.
3. Both steps add only resampling noise.
:::

:::pending
P-20-1 and P-20-2 are registered in docs/phases/PHASE20_PREREG.md. The step table's new-recipe rates, hits and carbonate shares for S1 to S7 were measured on the old models and are not shown; Phase 20 reports which of them are confirmed, changed or reversed.
:::

:::meaning
The design keeps the comparison honest in two ways: every step is read with the same rulers, and every ruler is calibrated against the starting model itself, not against a number chosen afterwards.
:::

:::chain
The theory for these predictions: [RL tilts](/mira/theory/tilt/), [SFT pours](/mira/theory/pour/). The judges whose rewards S5 to S7 used: [three judges](/mira/judges/three-judges/).
:::

## An instrument we withdrew {#withdrawn}

:::intuition
In Phase 17, three results agreed on a striking headline: RL had reached recipes a pure tilt could not. All three rested on the same estimate of how likely each rare recipe was. We checked that estimate before publishing, found it badly wrong in exactly the range the headline needed, and withdrew the headline.
:::

:::rigorous
The shared estimator computed a recipe's marginal probability from $K = 8$ sampled reasoning traces. A tail-calibration check found it biased low by orders of magnitude in its lowest-probability decade, the range the headline depended on. A split-trace control, which fits the same regression from two independent halves of the traces so that regressor and outcome no longer share noise, removed most of the effect. A literal recount, using raw sample counts and no probability estimate, gave a narrower result than the original claim. The withdrawn headline is recorded as withdrawn (finding 34), and Phase 19 and 20 replaced the estimator with exact teacher-forced scoring of fixed strings.
:::

:::other
Finding 34's numbers come from truncated-SFT models and are not shown. The point here is the method: a result is only as good as its weakest shared instrument, so the instrument is tested before the result is told.
:::
