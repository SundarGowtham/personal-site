---
title: "The validator, and how a score becomes a push"
part: Setup
order: 11
summary: "A deterministic physics checker scores each recipe on ten channels. GDPO turns those scores into a push, one channel at a time, using only differences inside a group of eight."
status: ready
kind: concept
---

## The validator: a physics oracle {#validator}

:::eli5-context
RL needs a judge. Ours is a program, not a person, so every grade can be recomputed exactly.
:::

:::eli5
Picture a kitchen inspector with a checklist. Do the ingredients exist? Do the amounts add up to the dish you said you'd make? Is the oven temperature possible? Would the reaction release energy? The inspector checks each line and writes a score. The inspector never tastes the cake.
:::

:::intuition
The validator checks whether a recipe is physically valid: atoms balance, charges balance, the reaction is downhill in energy, the temperatures are possible. Valid is not the same as good. Two valid recipes can differ a lot in how pure the product comes out, and the checklist has no line for that.
:::

:::rigorous
`validator.py` is deterministic. It uses pymatgen :cite[ong2013pymatgen] and Materials Project phase diagrams :cite[jain2013mp], with a Gibbs-energy correction for finite temperature :cite[bartel2018]. Each recipe gets ten channel scores in $[0, 1]$:

| channel | checks | weight in the aggregate score |
|---|---|---|
| `target_match` | the balanced reaction yields the requested target | gate |
| `stoichiometry` | the reaction balances exactly | 0.10 |
| `amount_accuracy` | the stated amounts match the solved ratios | 0.10 |
| `thermodynamic_favorable` | reaction energy from the computed reaction | 0.20 |
| `target_stability` | the target's energy above the convex hull | 0.15 |
| `chempot_atmosphere` | oxygen chemical potential against the stated atmosphere | 0.10 |
| `charge_neutrality` | oxidation states balance | 0.10 |
| `precursors_exist` | each precursor's formula is in Materials Project | 0.10 |
| `operation_order` | operations come in a sensible order | 0.075 |
| `temperature_plausible` | every temperature lies in 100 to 2,000 °C | 0.075 |

The weights combine the channels into one aggregate score, used for example by RS-SFT's 0.9 filter. GDPO does not use them: there, every channel is its own equal vote (below). The site calls this judge **the checker**; [its page](/mira/judges/checker/) gives each channel's equation. Two more judges, the ranker and the comparator, are on [the judges pages](/mira/judges/three-judges/).
:::

## How scores become a push {#gdpo}

:::eli5
The model writes 8 recipes for the same target. For each line of the checklist, we ask: which of these 8 did better than the others on this line? Recipes that beat their group get pushed up, and recipes that lost get pushed down. If all 8 got the same score on a line, that line can't tell them apart, so it pushes nothing.
:::

:::intuition
GDPO grades on a curve, separately for each channel. A recipe's advantage is how far above its group it sits, channel by channel, added up. This keeps one loud channel from drowning the others. It also means a channel only matters when the model sometimes fails it.
:::

:::rigorous
For a prompt $x$, sample a group of $G = 8$ completions. Let $r_{ik}$ be completion $i$'s score on channel $k$. GDPO (TRL's `normalize_then_sum` aggregation) z-scores each channel inside the group, then adds the channels as equal votes: weight 1 for every check, 0.2 for a light format check. Four properties follow, and each matters later:

- **Scale-free.** Multiplying a channel by 100 changes nothing; only the order of answers inside the group matters.
- **Ties are silent.** A channel on which all 8 answers agree contributes exactly 0.
- **Equal votes.** Every live channel counts the same, however much it matters chemically.
- **Abstention.** A channel that cannot be computed for an answer is left out for that group, never paid as 0.5.
:::

:::formula
$$
z_{ik} = \frac{\overbrace{r_{ik} - \bar r_k}^{\text{above or below the group}}}{\underbrace{s_k + \epsilon}_{\text{the group's spread on channel } k}}, \qquad A_i = \sum_k \underbrace{w_k}_{1 \text{ per check, } 0.2 \text{ for format}}\, z_{ik}
$$

If every completion in the group has the same score on channel $k$, then $r_{ik} - \bar r_k = 0$ for all $i$, so $z_{ik} = 0$: the channel adds nothing to any advantage.
:::

::fig{name="gdpo" layer="figure" caption="One reward channel for a group of 8 completions: raw scores, then z-scores within the group, which become each completion's advantage. Scores are illustrative; try All tie."}

::fig{name="ties" layer="visual" caption="One pass/fail check on a group of 8: as the pass rate rises, the chance that all 8 tie, and so push nothing, rises fast. Drag the pass rate or draw groups."}

## Reward capacity {#capacity}

:::intuition
A channel is live only when the model fails it sometimes. A checklist line the model always passes is a line RL cannot learn from, however important the line is.
:::

:::rigorous
Reward capacity is the share of the reward that can produce a push: the average over channels of the within-group variance of the channel's z-scores. A channel that never varies contributes 0. A channel that varies in every group contributes $(G-1)/G = 7/8$, because z-scores use $G - 1$ in their denominator and the variance uses $G$, so capacity tops out at 87.5% ([strength](/mira/audit/five-properties/#strength)). Capacity is a property of the pair (judge, model): the same checker has different capacity on a model that fails more often.
:::

:::pending
The project's capacity numbers for the checker and the ranker were measured on samples from models built on the truncated SFT (Phase 20 findings audit, findings 1 and 32). They return after Phase 20.
:::

:::chain
This is the first of the [five properties of a judge](/mira/audit/five-properties/): strength. Next: [what a spread is](/mira/theory/spread/).
:::
