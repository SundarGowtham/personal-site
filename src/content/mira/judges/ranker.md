---
title: "The ranker"
part: The judges
order: 32
summary: "Validity becomes a gate and quality becomes a gradient: graded objectives drawn from a robot lab's precursor-selection principles, which never all agree. Temperature is where they fight."
status: ready
kind: concept
---

## Validity is a gate, quality is a gradient {#why}

:::eli5
The ranker first checks that a recipe is valid at all. A recipe that fails is simply out. A valid recipe then gets points for good qualities: few starting powders, a strong push toward the target, a furnace no hotter than needed. The points are averaged into one score.
:::

:::intuition
"The validator checks; the ranker ranks." Validity stops being a reward and becomes a filter: gates multiply, so passing costs nothing and failing zeroes the score. Quality comes from objectives that are graded, never all satisfied at once, and in tension with each other. The design rule: every objective must be one the model fails at a useful rate, or it is a dead vote. The intended effect is to move the model toward the robot lab's precursor-selection principles :cite[chen2024astral], plus cooler heating.
:::

:::rigorous
`core/ranker.py` scores a recipe $y$ as the product of five gates and the weighted mean of the objectives $K(y)$ that apply to it. Gates: the reaction balances; every powder exists in Materials Project; charge neutrality at least 0.9; the route is readable; every temperature lies in 100 to 2,200 °C. In GDPO each objective $f_k$ is its own z-scored vote, and a gate failure sets every objective to missing (left out), never to 0.
:::

:::formula
$$
r(y)=\underbrace{\prod_{g=1}^{5}\mathbf 1\big[g(y)\big]}_{\text{gates: all or nothing}}\;\cdot\;\underbrace{\sum_{k\in K(y)}\frac{w_k}{\sum_{j\in K(y)}w_j}\,f_k(y)}_{\text{mean of the objectives that apply}},\qquad w_k=\tfrac17
$$
:::

:::rigorous
| objective | $f_k(y)$, clipped to $[0,1]$ | source |
|---|---|---|
| `n_precursors` | $1-(n-2)_+/2$ | ASTRAL principle 1: start from two precursors |
| `precursor_instability` | mean energy above hull of the powders $/\,0.05$ eV | principle 2: high-energy precursors |
| `driving_force_margin` | $-\Delta G/0.3$ eV | principle 3: the target is the deepest point of the reaction hull |
| `slice_competing_phases` | $1-N_{\text{comp}}/4$, two-powder routes only | principle 4: few competing phases between the two precursors |
| `temperature_economy` | $(T_{\text{lit}}+150-T_{\max})/800$, only if $\Delta G \le +25$ meV/atom | cooler, if it still reacts |
| `volatility_risk` | $1-\max_{\text{el}}\,(T_{\max}-T_{\text{vol,el}})_+/400$ | don't boil off Li, Na, K, P |
| `decomposition_match` | $0.5+(T_{\max}-\max_i T_{\text{dec},i})/610$ | heat past carbonate breakdown |

ASTRAL's principle 5, a large inverse hull energy, was removed because it depends only on the target, so it ties every group. Two earlier objectives were deleted: `step_economy`, which rewarded shortcuts chemists avoid on purpose, and `precursor_availability`, which rewarded being common in the literature and so penalized ASTRAL's winners.
:::

## Where the objectives fight {#tradeoff}

:::eli5
The furnace temperature is a tug of war. One objective wants it cooler to save energy. Another wants it hot enough to break down the carbonate. A third caps it before lithium starts to evaporate. The ranker's favorite temperature is where the three balance.
:::

:::rigorous
A recipe's ranker score as a function of its maximum temperature is a sum of clipped linear ramps with opposite slopes (the other objectives do not depend on temperature), so it is piecewise linear and its maximum sits at a kink, where one ramp reaches its rail or switches on. That makes the ranker's preferred temperature sensitive to the hand-set scales (150, 400, 610 and 800 K above), which is one reason the comparator replaces scales with ranks.
:::

:::pending
How often each objective sat on its rail, and how far E1 moved temperature and carbonate use, were measured on models built on the truncated SFT. They return after Phase 20, which reruns E1 from the corrected start.
:::

:::chain
Next: [the comparator](/mira/judges/comparator/), built to fix the ranker's hand-set scales.
:::
