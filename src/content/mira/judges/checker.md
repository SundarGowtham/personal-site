---
title: "The checker"
part: The judges
order: 31
summary: "Verify, don't rank: each check is a law a working recipe must obey. Its flaw is built in: a law every answer obeys pushes nothing, so the checker goes quiet exactly when the model gets good."
status: ready
kind: concept
---

## Could this recipe physically work? {#why}

:::eli5
The checker is an inspector with a checklist. Do the atoms balance? Do the amounts match? Does the reaction run downhill in energy? Is the furnace gas right? Are the steps in order? Each line is pass or fail, or somewhere in between.
:::

:::intuition
The checker carries the habit of RL with verifiable rewards into chemistry: verify, don't rank. Each check is a law a working recipe must obey, and the intended effect is to pull the model toward recipes that obey the laws. The flaw is built in. A law every answer obeys gives all 8 answers in a group the same score, and [GDPO](/mira/setup/reward/#gdpo) turns a tie into zero push. So the checker goes quiet exactly when the model gets good.
:::

:::rigorous
`validator.py` computes ten checks ([the table](/mira/setup/reward/#validator)). GDPO run 1 trained on all ten. Phase 12 kept five: Balances, Amounts, Downhill, Atmosphere and Step order. The other five were dropped because they could not separate answers inside a group: target stability and target match depend only on the target, so all 8 answers score the same; precursor existence and plausible temperature were almost always passed; charge neutrality was always tied. In GDPO each kept check is one equal vote, plus a format check at weight 0.2. A check that cannot be computed for an answer (no balanced reaction found, no phase diagram) is left out of the group, never paid as 0.5.
:::

## Five laws, each turned into a score {#math}

:::rigorous
| check | score | law |
|---|---|---|
| Balances | 1 if some $\nu > 0$ solves $\sum_i \nu_i P_i \to T + \sum_g \mu_g G_g$ with gases $G \subset \{\mathrm{CO_2}, \mathrm{H_2O}, \mathrm{O_2}, \mathrm{N_2}, \mathrm{NH_3}\}$, else 0 | conservation of atoms; a gas may be consumed only if the atmosphere supplies it |
| Amounts | piecewise linear in $e = \sum_i \lvert a_i/\kappa - \nu_i\rvert / \sum_i \nu_i$, $\kappa = \sum a / \sum \nu$, with knots at 0.10, 0.30 and 0.75 | the stated amounts match the balanced ratios; $\kappa$ removes the batch size |
| Downhill | piecewise linear in $\Delta G_{\text{rxn}}(T)$ per atom, knots at −0.025, +0.025 and +0.150 eV/atom | reaction energy from Materials Project, with a Gibbs correction for solids :cite[bartel2018] and tabulated values for gases |
| Atmosphere | 1 if the declared gas matches the oxygen chemical-potential window where the target is stable (air if $\Delta\mu_O^{\text{lo}} > -1$ eV, inert or reducing if $\Delta\mu_O^{\text{hi}} < -3$ eV), else 0 | thermodynamic stability under the furnace gas |
| Step order | $1 - \dfrac{\text{out-of-order adjacent steps}}{\text{assessed pairs}}$; heat, grind, heat counts as a regrind | operations in a sensible order |
:::

:::formula
$$
A_i=\underbrace{\sum_{k=1}^{5} z_{ik}}_{\text{five equal votes, each z-scored in the group}}+\underbrace{0.2\,z_i(\text{format})}_{\text{a light format check}}
$$
:::

## A worked example {#example}

:::eli5
Two real answers for BaLiBO₃. One uses a bare oxide for lithium, the other a carbonate. Watch which checks disagree.
:::

:::rigorous
Both answers balance, use the right amounts, suit air and order their steps correctly, so four of the five votes tie and contribute nothing to the advantage. The whole push between them comes from Downhill: Li₂O starts higher in energy than Li₂CO₃, so the bare-oxide route drops further. The computed reaction-energy gap in favor of the bare oxide is 0.19 to 0.32 eV/atom. That direction is the checker's, not the lab's ([right physics, wrong construct](/mira/audit/lab/#construct)).
:::

:::chain
Next: [the ranker](/mira/judges/ranker/), built to fix the checker's silence.
:::
