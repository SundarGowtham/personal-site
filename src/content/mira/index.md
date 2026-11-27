---
title: "Innovation, or Reweighting?"
part: Overview
order: 0
summary: "Can RLVR craft novel & superior chemical synthesis recipes? If language models are trained with physics informed verifiers, can they be pushed to go above and beyond the base model in finding novel breakthroughs in chemistry, or do they just reweight well established, existing synthesis? If it does innovate, then what type of Reward Design gets it there? Does the reward measure the science?"
status: waits-on-phase20
kind: overview
---

## Prediction is Easy. Making is Hard {#why}

In the past few years, AI models have been able to very rapidly predict theoretically possible chemical compounds that we have not invented yet. The GNoME model from Google DeepMind predicted 380,000 new crystals to be stable :cite[merchant2023gnome]. 

On the contrary, An autonomous robot lab called A-Lab developed at Berkeley, reportedly attempted making 58 of them, and only achieved making 41 over 17 days :cite[szymanski2023alab]. 

Clearly, recipe creation is the critical bottleneck. A synthesis (recipe) has many crucial considerations such as: which initial powders, how hot, in what gas, therodynamic stability etc. GNoME's predictions indeed enable humanity to create better batteries, solar cells, catalysts, and many more futuristic materials; however, the question is not whether a model can write a recipe. It is whether training can make it find one an AI model has never seen.

::fig{name="flows" layer="figure" caption="Spreads over three ways to supply lithium, measured with the Fisher ruler. Under RL (red), a judge that likes bare oxides bends every path toward that corner, and paths that start on an edge stay on it. SFT (blue) runs straight to its data. Judge and data are illustrative. Drag to turn."}

## The first question {#question}

Ask a language model how to make a material and it writes a recipe. Ask it again and it may write a different one. Ask many times and you get a spread of recipes. There are two common ways to fine-tune that spread. **SFT** trains the model on a fixed set of example recipes. **RL** lets the model write recipes, scores them with a verifier, and pushes it toward the higher-scoring ones. After the team at Deepseek used RLVR to produce reasoning models :cite[deepseek2025r1], there have been emerging debates on whether RL actually does produce real innovative solutions. One camp says that RL only narrows (reweights) existing behaviors of a model to be be more prominent :cite[yue2025], while another states that RL, if trained long enough, indeed does expand reasoning capability and behaviors that it didn't previously possess :cite[liu2025prorl]. 

Chemical Synthesis is a clean place to test this: there are many valid answers, an independent robot lab dataset grades them, and novelty is the whole point.

1. Which kind of fine-tuning can put a recipe into the spread that the model never wrote before, and which can only reweight the recipes already there?
2. Do the judges we use as rewards know which recipe works better in a real lab?

:::eli5-context
A cook who only ever makes three kinds of pancakes can get better at choosing between those three. Learning a fourth kind is a different skill. We want to know which kind of training teaches a model a new pancake, and which only helps it choose.
:::

:::eli5
We have a model that writes recipes for making materials, and judges that grade the recipes. We train the model two ways. Then we check two things: did the model learn any recipe it didn't know before, and does the judges' grade match what happens when a robot actually cooks the recipe?
:::

:::rigorous
For a target formula $x$, the policy $\pi_\theta(y\mid x)$ writes a `<think>` block followed by a JSON recipe $y$. Its spread over recipes has a support: the recipes it writes with nonzero probability, which we can only estimate by sampling. Question 1 compares the support after an SFT step and after an on-policy RL step (GDPO) against the starting model's own resampling floor, and measures exactly how much each step raises the log-probability of recipes the starting model never sampled. Question 2 compares each judge's ranking of real recipe pairs with robot-lab outcomes, against chance and against the best trivial rule.
:::

:::intuition
The theory predicts a sharp answer. The best RL policy is the starting spread multiplied by $e^{\text{reward}}$, and zero times anything is zero. SFT's loss is infinite unless the model covers its data, so it pushes on recipes the model never writes. In the geometry of spreads these are two different kinds of straight line, and only one of them can leave the edge of the map.
:::

## What is final {#final}

:::results
**Question 2 has an answer: no judge knows the lab better than a two-line rule.**

- The checker picked the robot's better route in :f[astral.agreement] ASTRAL pairs (:f[astral.agreement_pct]); chance is 50%.
- The ranker failed its pre-registered gate: :f[19.agreement] against a bar of :f[19.bar].
- On :f[27.ybco_n] robot-lab pairs from ARROWS³, the checker's vote agreed with the lab at :f[27.validator] against :f[27.rule] for the rule "prefer the recipe without carbonates", a difference of :f[27.validator_diff] with 95% CI :f[27.validator_ci]. The comparator scored :f[27.comparator], below chance.
- Each judge does carry a little information beyond the rule, at most :f[rf.checker_bits] bits against the rule's :f[rf.rule_bits]; and only the ranker buys real yield when it picks the best of 16 robot-lab recipes, :f[bestofn.ranker] yield points :f[bestofn.ranker_ci].

The tests, rival explanations and failed predictions are on [Does the judge know the lab?](/mira/audit/lab/).
:::

## What is not final yet {#not-final}

:::pending
Question 1 waits on Phase 20. On 2026-11-16 we found that every SFT model in the project had been trained on examples cut off at 1,024 tokens, before the answer ([the bug](/mira/methods/bug/)). Phase 20 retrains them correctly (done; all three passed their training gates) and reruns RL from the corrected model. Its registered predictions, in docs/phases/PHASE20_PREREG.md:

- P-20-1: SFT adds recipes beyond the starting model's resampling floor.
- P-20-2: RL adds none.
- P-20-3: exactly scored, RL raises recipes it never sampled less than recipes it sampled, and SFT the reverse.
- P-20-4 and P-20-5: where in the network each change is written, and how many directions it needs.

If P-20-1 and P-20-2 both hold, the answer to question 1 is "SFT installs recipes; RL reweights them." If either fails, it is reported as failed.
:::

:::chain
Read in order: [Setup](/mira/setup/task/) says what the model writes and how it is graded. [Theory](/mira/theory/spread/) derives why RL and SFT should differ, pictures first. [The judges](/mira/judges/three-judges/) and [the audit](/mira/audit/five-properties/) say what the rewards measure. [Experiments](/mira/experiments/design/) and [Mechanism](/mira/mechanism/where/) hold the registered tests. [Methods](/mira/methods/how/) says how the work was run, including the bug.
:::

## How to read this site {#modes}

Every idea is written once, in labeled layers. The reading mode decides which layers you see.

| mode | for | shows |
|---|---|---|
| **Paper** (default) | researchers | the exact statement, the hypothesis, the test, rivals, results and the pre-registration verdict |
| **Balanced** | technical readers from other disciplines | Paper, plus intuition, a picture, what the result means and where it sits in the argument |
| **Learner** | anyone new to this | everything, starting from a plain-language version of each idea |

Keys: `M` cycles the modes, `1` `2` `3` pick one, `T` switches light and dark, `?` lists the keys. Any layer can be linked; a link to a layer your mode hides opens it anyway.

