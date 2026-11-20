---
title: "The task, the model and the data"
part: Setup
order: 10
summary: "A target formula goes in; reasoning and a JSON recipe come out. Qwen3-8B with QLoRA, trained by SFT and by RL, and graded at the end by two robot labs."
status: ready
kind: concept
---

## Making a material is like baking {#task}

:::eli5-context
Before asking what training does to a model, we need to know what the model is asked to do.
:::

:::eli5
To make a solid material, a chemist picks some starting powders, grinds them together and heats them in a furnace. If the recipe works, the atoms rearrange into the material you wanted. It is like baking: ingredients, amounts, oven temperatures and times. Our model is asked to write that recipe.
:::

:::intuition
The same target can be made by many recipes, and the textbook one is not always the best. For BaLiBO₃, the textbook supplies lithium as a carbonate; a robot lab's rules picked a two-powder route instead, and it came out much purer. That is what makes recipes a good test: there is no single right answer to memorize, and the best answer can be one the textbook never wrote.
:::

:::rigorous
| recipe for BaLiBO₃ | powders | lithium source | robot-lab purity |
|---|---|---|---|
| textbook | Li₂CO₃ + B₂O₃ + BaO | a carbonate | :f[astral-data.bal_textbook] |
| bare oxide | Li₂O + B₂O₃ + BaO | a bare oxide | not tested |
| rule-picked | LiBO₂ + BaO | a borate | :f[astral-data.bal_rule] |

Purities are ASTRAL's measurements at each recipe's best temperature :cite[chen2024astral]. Carbonates like Li₂CO₃ are the textbook choice and give off CO₂ as they heat; bare oxides like Li₂O skip that step. Unless a page says otherwise, a **recipe** means the set of starting powders.
:::

## What the model writes {#output}

:::rigorous
Input: a target formula $x$ in a closed-book prompt, with no phase-diagram context. Output: a `<think>` block of reasoning, then a JSON recipe $y$: precursors with amounts, and an ordered list of operations (mixing, heating with temperature, duration and atmosphere). A parser turns the JSON into a structured route, and the judges score the route. Completions are capped at 8,192 new tokens.
:::

:::eli5
The model thinks out loud first ("Ba is +2, Li is +1, B is +3… LiBO₂ already holds the Li–B–O unit…"), then writes the recipe in a fixed format a program can read.
:::

## The model and the two kinds of fine-tuning {#model}

:::intuition
Both SFT and RL are fine-tuning: both change the same adapter weights. They differ in where the training text comes from. SFT reads text it is given. RL reads text it wrote itself, weighted by a judge.
:::

:::rigorous
- **Model:** Qwen3-8B :cite[qwen3], trained through 4-bit QLoRA adapters :cite[dettmers2023qlora] with TRL :cite[trl].
- **SFT:** cross-entropy on a fixed set of completions. Since Phase 20 the loss covers the assistant turn only and nothing is truncated; before Phase 20 it did not ([the bug](/mira/methods/bug/)).
- **RL:** GDPO, a GRPO variant :cite[shao2024grpo], on-policy: for each prompt the current model writes a group of 8 completions, a judge scores each on several channels, and the update pushes toward the completions that scored above the group's average ([how scores become a push](/mira/setup/reward/#gdpo)). The objective is clipped like PPO's, with a KL leash of strength $\beta$; Phase 12 and E1 ran 300 steps at $\beta = 0$, no leash.
:::

:::formula
$$
\begin{aligned}
\mathcal J_{\text{RL}}(\theta)=\E\Big[\frac1G\sum_{i=1}^{G}\min\Big(&\underbrace{\tfrac{\pi_\theta(y_i)}{\pi_{\text{old}}(y_i)}}_{\text{importance ratio}}\underbrace{\hat A_i}_{\text{advantage}},\ \underbrace{\operatorname{clip}(\cdot,1\pm\epsilon)}_{\text{trust region}}\hat A_i\Big)\Big]\\
&-\underbrace{\beta\,\KL(\pi_\theta\,\|\,\pi_{\text{ref}})}_{\text{leash}}
\end{aligned}
$$

$$
\mathcal L_{\text{SFT}}(\theta)=-\E_{y\sim q}\big[\underbrace{\ln\pi_\theta(y)}_{\text{log-likelihood of the data}}\big]=\KL(q\,\|\,\pi_\theta)+\text{const}
$$
:::

The models trained in this project have short names (Base, Corpus SFT, RS-SFT, E3, E3c, GDPO-300, Phase 12, E1). [Names](/mira/reference/limits/#names) lists what each one is.

## The data {#data}

:::eli5
Three kinds of data. Published recipes, which SFT can copy. A robot lab that made 35 materials twice, once the textbook way and once its own way, which tests the model. And a second robot lab that tried many recipes for a few materials and measured how much of each it got, which tests the judges.
:::

:::rigorous
- **Literature:** 17.6k text-mined synthesis routes :cite[kononova2019], every one a recipe that worked, since failures go unpublished. Corpus SFT trained on a cleaned subset (1,217 training examples). A second text-mined set of 80,806 records :cite[lee2025] shows chemists' carbonate habit: a carbonate is chosen :f[lee.ratio] as often as a bare oxide.
- **Base's own samples:** RS-SFT trains on Base's completions that scored at least 0.9 on the checker (283 training examples); E3 and E3c train on Base's own checker-valid samples (505 training examples; E3 also favors rare recipes).
- **RL prompts:** 6,568 target formulas, disjoint from the SFT data.
- **ASTRAL** :cite[chen2024astral], the test: 35 targets made by a robot lab twice, once by the textbook precursor set and once by the set its rules picked, with measured purity. A **hit** means the model writes the rule-picked set at least once in 32 tries. The rule-picked set was purer for :f[astral-data.rule_purer] targets, so a hit means "wrote the unusual recipe", not "wrote the better one". A clean subset of 22 targets is the primary read.
- **ARROWS³** :cite[szymanski2023arrows], the referee for judges: 4,870 pairs of robot-lab outcomes for three targets (YBCO, LTOPO, NTMO), with measured yields, failures included.
- **Held-out targets:** 40 targets used by the Phase 18 to 20 readouts, never trained on by RL.
:::

:::intuition
The two robot-lab datasets matter most. They are the only places where a recipe meets a furnace. Everything else in the project is scored by software.
:::

:::chain
Next: [the validator and how its scores become a push](/mira/setup/reward/).
:::

