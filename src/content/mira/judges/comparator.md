---
title: "The comparator"
part: The judges
order: 33
summary: "Chemists compare recipes, so this judge only compares. Each physical channel becomes a rank among the model's own answers, and a verdict is a sum of rank differences: a projection onto the diagonal of a cube."
status: ready
kind: concept
---

## Chemists compare recipes {#why}

:::eli5
Instead of grading one recipe out of ten, the comparator looks at two recipes side by side and says "this one, because the other one melts first." It never gives a score on its own, only which of two is better and by how much.
:::

:::intuition
An absolute score needs an arbitrary scale: is 0.7 good? A chemist instead says "A beats B because B melts first." So the comparator only answers which of two, and by how much. Each of its channels is one physical way a solid-state reaction fails, with a law behind it, and the rules were locked in advance: uniform weights, one design iteration, and the robot lab as the readout, never the calibration.
:::

:::rigorous
| channel | raw value (larger is better) | law |
|---|---|---|
| C2 unspent driving force | mean formation energy per atom of the powders | DFT energies |
| C3 reactive temperature window | $-(\delta_{\text{low}}/w_{\text{low}})^2-(\delta_{\text{high}}/w_{\text{high}})^2$, window from half the highest melting point to the first melting or volatility ceiling | Tammann's rule |
| C4 interface count | $-n(n-1)/2$: every pair of powders is a side-reaction front | combinatorics |
| C5 volatilization | $-\sum_{\text{el}}\exp\!\big((T_{\max}-T_{\text{vol}})/(T_{\text{boil}}/10.6)\big)$ | Trouton's rule and Clausius–Clapeyron |
| C6 decomposition clearance | $\sigma\big((T_{\max}-\max_i T_{\text{dec},i})/40\ \text{K}\big)$ | the width of a DTA peak |
| C7 gas evolution | $-n_{\text{gas}}/n_{\text{target}}$ from the balanced reaction | stoichiometry |

C1, a selectivity margin, is diagnostic only: it could be computed on none of ASTRAL's 35 targets. C8, a diversity term, was specified but never scored.
:::

## Step 1: every channel becomes a rank {#ranks}

:::intuition
The channels are in different units: electron volts, kelvin, counts. Rather than choose weights to put them on one scale, replace each raw value by its rank among the model's own answers. Units vanish, any increasing rescaling of a channel changes nothing, and every channel gets the same spread.
:::

:::rigorous
Over the pool, $F_c$ is uniform on $[0,1]$ (the probability integral transform), so every channel carries the same variance. The cost: ranks stretch dense regions, so a tiny raw difference can become a large rank difference, and channels with many ties pile up at the median.
:::

:::formula
$$
F_c(y)=\frac{\overbrace{\#\{x_c<x_c(y)\}}^{\text{answers it beats}}+\overbrace{\tfrac12\,\#\{x_c=x_c(y)\}}^{\text{half the ties}}}{\underbrace{N}_{\text{a pool of 940 of the model's answers}}}\in[0,1]
$$
:::

## Step 2: a verdict is a projection {#cube}

:::intuition
Six ranks are six coordinates, so a recipe is a point in a cube. The margin between two recipes is the gap between their shadows on the cube's long diagonal.
:::

:::rigorous
$S(y)$ is the set of channels computable for $y$; a channel that cannot be computed for one recipe of a pair is dropped for that pair. So $m(a,b) = -m(b,a)$ and each term lies in $[-1,1]$. If every pair shared the same channel set, the margin would be a difference of heights, and the comparator would be a ranker in disguise. It is not, and [the space of judges](/mira/judges/space/#drop) shows why that matters.
:::

:::formula
$$
\begin{aligned}
m(a,b)&=\sum_{c\,\in\,S(a)\cap S(b)}\big[F_c(a)-F_c(b)\big]=\big\langle F(a)-F(b),\ \mathbf 1_S\big\rangle\\
\text{one shared } S:\quad m(a,b)&=\underbrace{s(a)-s(b)}_{\text{a difference of heights}},\qquad s=\langle F,\mathbf 1_S\rangle
\end{aligned}
$$
:::

## Worked example {#example}



:::pending
How independent the channels were on the starting model's answers, and how much of the margin each contributed, were measured on samples from a truncated-SFT model. They return after Phase 20.
:::

:::chain
The comparator was audited and never trained on: it failed its pre-registered gate ([the lab audit](/mira/audit/lab/)). Next: [the space of all judges](/mira/judges/space/), where its arrows meet Hodge theory.
:::
