---
title: "Five properties of a judge"
part: Auditing a judge
order: 40
summary: "Five measurements of a judge's arrow, all taken before any training: how strong it is, which way it pushes, whether it loops, whether it points where the lab points, and whether the model can reach what it likes."
status: waits-on-phase20
kind: concept
---

## Five measurements of the arrow {#five}

:::eli5-context
A bad judge wastes a training run at best, and teaches the wrong thing at worst. These five questions can all be answered before training starts.
:::

:::eli5
1. **Strength:** does the judge ever tell the model's answers apart?
2. **Direction:** when the model changes, what else changes with it?
3. **Consistency:** does the judge contradict itself, like rock, paper, scissors?
4. **Aim:** does the judge agree with a real lab?
5. **Reach:** are the judge's favorite recipes ones the model ever writes?
:::

:::intuition
On [the space of judges](/mira/judges/space/#arrow) a reward is an arrow at the model's current spread. Each property is a different measurement of that arrow: its length, its shadow on each feature of a recipe, its curl, its angle to the lab's own arrow, and the region it points into. They are independent: a judge can be strong but badly aimed, aimed but full of loops, consistent but out of reach.
:::

:::rigorous
| | geometry | estimator | page |
|---|---|---|---|
| 1 Strength | length, $\operatorname{sd}_\pi(r)$ | reward capacity | [below](#strength) |
| 2 Direction | shadow on a feature, $\operatorname{Cov}_\pi(r,\varphi)/\operatorname{sd}(\varphi)$ | Price differential | [below](#direction) |
| 3 Consistency | curl, $\lVert Y_{\text{curl}}\rVert^2/\lVert Y\rVert^2$ | Hodge decomposition | [the space of judges](/mira/judges/space/#hodge) |
| 4 Aim | angle to the lab, measured as $I(R;Q\mid\text{rule})$ | information bound, pair agreement | [the lab audit](/mira/audit/lab/) |
| 5 Reach | where it can't go: its top recipes outside $\supp\pi_0$ | unreachable share | [below](#reach) |

Every definition and pass bar was committed before computing (docs/phases/PHASE17_PREREG.md, Block R, commit 790d085). The training outcomes were already known, so the audit was a back-test. Since Phase 17, any new reward runs through it before it trains anything.
:::

## Strength {#strength}

:::eli5
If every answer in a group passes a check, the check can't say which answer was better, so it pushes nothing. A check is useful only when the model sometimes fails it.
:::

::fig{name="ties" layer="figure" caption="One pass/fail check on a group of 8: as the pass rate rises, the chance that all 8 tie, and so push nothing, rises fast. Drag the pass rate or draw groups."}

:::rigorous
Under natural-gradient RL, mean reward rises at a rate equal to its variance: Fisher's fundamental theorem :cite[fisher1930], here the statement that a judge with no spread over the model's answers cannot move it. For a pass/fail check with pass rate $p$, a group of 8 ties with probability $p^8 + (1-p)^8$: 43% of groups at $p = 90\%$, 92% at $p = 99\%$. With GDPO's per-check z-scores, strength is measured as capacity: the mean over checks of the within-group variance of the z-scored votes. A group that is not tied has z-variance exactly $(n-1)/n = 7/8$ (z-scores with $n - 1$ in the denominator, variance with $n$), hence a ceiling of 87.5%. The registered pass bar was 40%.
:::

:::formula
$$
\begin{gathered}
\underbrace{\frac{d}{dt}\E_\pi[r]=\operatorname{Var}_\pi(r)}_{\text{no spread, no movement}}
\qquad\qquad
\underbrace{P_{\text{tie}}=p^8+(1-p)^8}_{\text{a check every answer passes is silent}}\\[8pt]
\text{capacity}=\frac1C\sum_{c=1}^{C}\underbrace{\operatorname{Var}(z_c)}_{\le\,7/8}
\end{gathered}
$$
:::

## Direction {#direction}

:::intuition
Evolutionary biology has an exact bookkeeping identity for selection: a trait's average changes by its covariance with fitness. In RL the "fitness" of an answer is its advantage, and the "trait" can be anything we read off a recipe: whether it uses a carbonate, its top temperature, its number of powders. So the push on every feature, including the ones nobody intended, can be read off the starting model's own answers before training.
:::

:::rigorous
$A$ is the GDPO advantage computed on the starting model's own answers :cite[price1970]. The registered test: wherever $\lvert S_\varphi\rvert \ge 0.1$, the sign of $S_\varphi$ matches the direction the feature actually moved in at least 75% of cases.
:::

:::formula
$$
\begin{gathered}
\Delta\,\E[\varphi]\;\approx\;\eta\,\underbrace{\operatorname{Cov}_\pi(A,\varphi)}_{\text{the judge's pull on feature } \varphi}\\[6pt]
S_\varphi=\frac{\operatorname{Cov}(A,\varphi)}{\operatorname{sd}(\varphi)}\qquad\text{(standardized, with a cluster-bootstrap CI)}
\end{gathered}
$$
:::

## Reach {#reach}

:::rigorous
Score every recipe in each target's universe, and count how many of the judge's top 10% never appear in the starting model's reference samples. A tilt cannot reach those ([RL tilts](/mira/theory/tilt/)). The registered bar was an unreachable share below 50%.
:::

:::formula
$$
u=\frac{\big|\{y\in\operatorname{top}_{10\%}(r):\ \text{count}_{\text{start}}(y)=0\}\big|}{\big|\operatorname{top}_{10\%}(r)\big|}
$$
:::

## The report card {#card}

:::results
**Aim is final:** no judge beats the best trivial rule on robot-lab outcomes, though each knows a little more than the rule. [The lab audit](/mira/audit/lab/) has the numbers. **Consistency on lab data is final too:** the comparator's errors there are not loops ([the space of judges](/mira/judges/space/#measured)).
:::

:::pending
Strength, direction and reach were measured in Phase 17 on samples from models built on the truncated SFT, and consistency on a recipe universe pooled from them (docs/phases/PHASE20_FINDINGS_AUDIT.md, finding 34). Those cells of the card stay empty until Phase 20.
:::

:::chain
Next: [aim, in full](/mira/audit/lab/).
:::
