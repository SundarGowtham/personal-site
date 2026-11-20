---
title: "Three judges"
part: The judges
order: 30
summary: "RL climbs whatever reward it is given, so the judge decides where the model goes. Three judges, three theories of a good recipe, and why a recipe judge has a harder job than a math grader."
status: ready
kind: concept
---

## Three theories of a good recipe {#judges}

:::eli5-context
RL is only as good as its judge. If the judge rewards the wrong thing, the model learns the wrong thing very efficiently.
:::

:::eli5
A **checker** is an inspector with a checklist: pass or fail on each line. A **ranker** is a grader who gives points for the qualities chemists say matter. A **comparator** is a taster who looks at two dishes side by side and says which is better, and by how much.
:::

:::intuition
Each judge is a reward function $r(y)$, and each encodes a different theory of what makes a recipe good. The checker says a good recipe obeys physical law. The ranker says a good recipe follows a robot lab's precursor-selection principles. The comparator says goodness only exists relative to another recipe. RL will climb whichever one it is given, so the theory is the target.
:::

:::rigorous
| | [checker](/mira/judges/checker/) | [ranker](/mira/judges/ranker/) | [comparator](/mira/judges/comparator/) |
|---|---|---|---|
| question | is it physically valid? | how good is it? | which of two is better? |
| input → output | 1 recipe → several scores in $[0,1]$ | 1 recipe → 1 score in $[0,1]$ | 2 recipes → a margin in $[-6,6]$ |
| validity | is the reward | gates that multiply | gates: both must pass |
| scale | fixed piecewise maps | hand-set rails, clipped | ranks among the model's own answers |
| missing value | check left out of the group | objective left out, weights renormalized | channel dropped for that pair only |
| can contain loops? | no | no | yes |
| trained on | GDPO run 1 (10 checks), Phase 12 (5 checks) | E1, E1-full | never; audited only |

Heights can always be climbed. Arrows can be climbed only if they add up to zero around every loop: [the space of judges](/mira/judges/space/) makes that precise.
:::

## One right answer, or many {#modes}

:::eli5
In a math problem there is one right answer. Pushing the model onto it is exactly what you want. A material can be made by several good recipes. If the judge crowns one winner, RL piles everything onto it and the other good recipes disappear.
:::

::fig{name="valid" layer="figure" caption="Three ways to reward many valid recipes, run on the same starting spread over 8 recipes: a graded score, a valid-set reward with the natural gradient, and the same reward with the plain gradient. Press Play."}

:::intuition
RL with a verifier became famous on math :cite[deepseek2025r1], where one correct answer earns reward 1 and collapsing onto it costs nothing. Synthesis is different: carbonate, bare-oxide and rule-picked routes can all make the same compound. A recipe judge should reward the valid set, not one winner. Even then, the update rule decides whether diversity survives.
:::

:::rigorous
With a graded score, the tilt concentrates on the best recipe the model already writes: $\pi_t \propto \pi_0 e^{tr} \to \delta$ on $\arg\max_{\supp\pi_0} r$. With the valid-set reward $r = \mathbf 1_V$, every valid recipe gets the same factor $e^t$, so the natural gradient keeps their ratios: $\pi_\infty = \pi_0(\cdot \mid V)$. The plain gradient on logits does not. For $a, b \in V$ it gives $\frac{d}{dt}\ln\frac{\pi_a}{\pi_b} = (\pi_a - \pi_b)(1 - \bar r)$: the likelier valid recipe pulls away.
:::

:::formula
$$
\begin{gathered}
\underbrace{\pi_t\propto\pi_0e^{tr}\;\to\;\delta_{\arg\max r}}_{\text{graded score: one recipe wins}}\\[8pt]
\underbrace{r=\mathbf 1_V:\ \ \pi_\infty=\pi_0(\,\cdot\mid V)}_{\text{valid set, natural gradient: ratios kept}}\\[8pt]
\underbrace{\tfrac{d}{dt}\ln\tfrac{\pi_a}{\pi_b}=(\pi_a-\pi_b)(1-\bar r)}_{\text{valid set, plain gradient: rich get richer}}
\end{gathered}
$$
:::

:::chain
Next, each judge in turn: [the checker](/mira/judges/checker/), [the ranker](/mira/judges/ranker/), [the comparator](/mira/judges/comparator/). Then [the space of all judges](/mira/judges/space/), and [the audit](/mira/audit/five-properties/) that asks whether any of them points the right way.
:::
