---
title: "Where in the network the change is written"
part: Mechanism
order: 60
summary: "Patch one model's activations into another, layer by layer, to find how deep each training step writes its change and how many directions it needs."
status: waits-on-phase20
kind: result
---

## Location: how deep is the change? {#location}

:::eli5-context
Two models give different answers. Somewhere inside the network, their computations part ways. We want to know where, and whether SFT and RL change the network in different places.
:::

:::eli5
Imagine two copies of a long assembly line, one before training and one after. Swap the first few stations of the "before" line for the "after" stations and see how much of the difference in the final product appears. Keep swapping more stations until half the difference shows up. That station number is how deep the change is written.
:::

:::intuition
If RL only re-weights recipes the model already writes, a light touch near the output might be enough: the knowledge is there, only the final preference changes. If SFT installs new recipes, it might need to change earlier computation too. Location is how we check.
:::

:::rigorous
The method is adapter swapping. For a step before → after and a depth $L$, build a hybrid model with the after-model's LoRA adapter in blocks $0..L$ and the before-model's adapter above (for an SFT step from Base, "before" means no adapter). Score a fixed set of recipe strings exactly, by teacher forcing, with the before-model, the after-model and the hybrid. $R(L)$ is the share of the step's change in log-probability that the hybrid reproduces, pooled over targets; $L_{50}$ and $L_{80}$ are the first depths where it reaches 0.5 and 0.8. Qwen3-8B has 36 blocks, scanned at even depths. The reverse hybrid (before-adapter below, after-adapter above) is the check, and residual-stream activation patching is run as exploratory comparison.
:::

:::claim
RL writes its change later in the network than SFT does.
:::

:::formula
$$
\begin{gathered}
R_s(L)=1-\frac{\sum_{x,y}\big(\Delta^{\text{hybrid}}_s(y)-\Delta_s(y)\big)^2}{\sum_{x,y}\Delta_s(y)^2}\\[6pt]
\underbrace{\Delta_s(y)=\ell_{\text{after}}(y)-\ell_{\text{before}}(y)}_{\text{the step's change in a string's log-probability}}
\end{gathered}
$$

$$
L_{50}=\min\big\{L:\ \underbrace{R_s(L)}_{\text{share reproduced by the after-adapter in blocks } 0..L}\ge 0.5\big\}
$$
:::

:::test
**P-20-4 (location).** $L_{50}$ for `sft-rssft-full` → E1-full@300 is greater than $L_{50}$ for Base → `sft-e3-full` and greater than $L_{50}$ for Base → `sft-e3c-full`, with Phase 19's Block E code unchanged. Both orderings must hold.
:::

:::test-eli5
We find the "halfway station" for the RL step and for two SFT steps. The prediction is that RL's halfway station comes later than both SFT ones.
:::

:::rivals
1. **No difference in depth.** Both methods write wherever the adapter can reach; location reflects the data, not the method.
2. **The truncated SFT made SFT look shallow.** The old SFT models trained on prompt and reasoning text only, so where they wrote their change says little about SFT on answers. Phase 20 removes this rival or confirms it.
:::

:::pending
Phase 19 measured location on the old models: RL steps wrote later than SFT steps in all four registered orderings, while the registered "last quarter of the network" prediction failed for both RL steps. Those models carry the truncation bug, so their numbers are not shown. P-20-4 is the registered rerun (docs/phases/PHASE20_PREREG.md).
:::

## Dimension: how many directions? {#dimension}

:::intuition
A change can be spread across many directions in activation space or packed into a few. If you can recover most of a step's effect by moving activations along only four directions, the step is low-dimensional.
:::

:::rigorous
Take $L^* = L_{80}$ from the location scan (or the last block if there is none). On half the probe targets, collect the after-minus-before activation differences $\delta = h_{\text{after}} - h_{\text{before}}$ at $L^*$, at every position of the teacher-forced sequence, and find their top $k$ principal directions. On the other half, run the before-model with $h_{\text{before}} + P_k\delta$ patched in, where $P_k$ projects onto those $k$ directions. $R(k)$ is the share of the step's change in the answer string's log-probability this reproduces, with the same recovery formula, for $k$ from 1 to 64; 20 random $k$-dimensional subspaces give the null. Fitting the directions on one half and testing on the other keeps the measurement honest.
:::

:::test
**P-20-5 (dimension).** $R(4)$ for each SFT step (Base → `sft-e3-full`, Base → `sft-e3c-full`) is greater than $R(4)$ for `sft-rssft-full` → E1-full@300, with the Phase 19 F1 code unchanged and $L^*$ from Phase 20's Block E. This registers the direction Phase 19 measured exploratorily.
:::

:::pending
P-20-5 waits on the Phase 20 models. Phase 19's exploratory measurement used the truncated models and is not shown.
:::

## Weight geometry {#weights}

:::rigorous
Phase 18C measured the LoRA updates themselves: how much of each update lies in the top 64 singular directions of the base weights, and the update's effective rank. Phase 20 repeats it for the new adapters, as a measurement with no prediction.
:::

:::pending
Phase 18C's numbers describe the old adapters. Phase 20 reports the new ones.
:::

:::meaning
If P-20-4 and P-20-5 hold, the two kinds of fine-tuning leave different fingerprints inside the network, not only in what it writes: SFT reaches deeper, and its change is carried by fewer directions. If they fail on the corrected models, the Phase 19 pattern was a product of training on truncated examples.
:::

:::other
Related work measured RL's weight changes directly under full-parameter training and found them off the base model's principal directions, with the spectrum preserved, while SFT's changes targeted principal weights :cite[zhu2025pathnottaken]. LoRA changes the question: an adapter's update is a low-rank product whose input matrix moves little in any training, so weight geometry under QLoRA has to be measured, not borrowed.
:::

:::chain
Location and dimension are readouts 3 and 4 of [the experiments](/mira/experiments/design/#readouts). Exact reach, readout 2, is on [RL tilts](/mira/theory/tilt/#tilt--test).
:::
