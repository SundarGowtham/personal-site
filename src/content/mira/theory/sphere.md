---
title: "Measured properly, it is a sphere"
part: Theory
order: 22
summary: "The fair distance between two spreads is how many samples it takes to tell them apart. Measured that way, the triangle curls into part of a sphere, and rare recipes turn out to be far from everything."
status: ready
kind: concept
---

## The Fisher ruler {#ruler}

:::eli5-context
The triangle hides a trap: its distances are unfair. Moving 10% of the marbles from a full jar to a half-full jar barely changes anything you'd notice. Moving 10% into a nearly empty jar changes a lot. We need a ruler that knows this.
:::

:::eli5
Here is a fair ruler. Two spreads are far apart if a few samples are enough to tell which one you are drawing from, and close if you would need thousands. With that ruler, nudging a common recipe is a short step and nudging a rare one is a long step.
:::

:::intuition
Each sample you draw is a little piece of evidence about which spread produced it. The variance of that evidence is the Fisher information. Small variance means you need many samples to tell two spreads apart, so they are close. Change coordinates by drawing each share at its square root, and this curved ruler becomes ordinary length on a sphere.
:::

:::rigorous
Compare $p$ with $p + dp$. One sample $y$ gives evidence $\ell_y = \ln\frac{p_y + dp_y}{p_y} \approx \frac{dp_y}{p_y}$ (its log-likelihood ratio). Its variance under $p$ is the Fisher information, $ds^2 = \E_p[\ell^2] = \sum_y dp_y^2/p_y$, and about $1/ds^2$ samples are needed to tell the two spreads apart :cite[wootters1981]. Substituting $u_y = \sqrt{p_y}$ gives $du_y = dp_y/(2\sqrt{p_y})$, so $ds^2 = 4\sum_y du_y^2$: ordinary length, scaled by 4, on the set $\sum_y u_y^2 = \sum_y p_y = 1$, which is the unit sphere. The geodesic distance is $d(p, q) = 2\arccos\sum_y\sqrt{p_y q_y}$. KL divergence is the same metric to second order: $\KL(p\,\|\,p + dp) = \tfrac12\,ds^2 + O(|dp|^3)$ :cite[amari2016].
:::

:::formula
$$
\begin{aligned}
\underbrace{\ell_y \approx \frac{dp_y}{p_y}}_{\text{evidence from one sample}}
\;&\Longrightarrow\;
\underbrace{ds^2 = \E_p[\ell^2] = \sum_y \frac{dp_y^2}{p_y}}_{\text{Fisher information}}\\
&\xrightarrow{\;u_y\,=\,\sqrt{p_y}\;}\;
\underbrace{ds^2 = 4\sum_y du_y^2,\quad \sum_y u_y^2 = 1}_{\text{length on the unit sphere}}
\end{aligned}
$$

$$
d(p,q) \;=\; 2\arccos\Big(\underbrace{\textstyle\sum_y \sqrt{p_y\,q_y}}_{\text{overlap of the two spreads}}\Big)
$$
:::

::fig{name="sphere" layer="figure" caption="Measured with the Fisher ruler, the triangle bends into one-eighth of a sphere: each share p moves to √p. The grid is evenly spaced on the sphere; flatten it and the lines crowd toward the edges. Drag to turn."}

## Rare recipes are far {#far}

:::eli5
On this ball, a rare recipe sits near the rim, and steps near the rim are long. Adding a little to a recipe the model almost never writes is a big move. And RL hardly ever draws rare recipes in the first place, so it has two reasons not to move them.
:::

:::rigorous
With two recipes the sphere is a quarter circle and $d = 2\,|\arcsin\sqrt{p_2} - \arcsin\sqrt{p_1}|$. Moving a recipe from 1% to 11% costs 0.48; moving one from 50% to 60% costs 0.20. The same ten points are 2.4 times as far near the edge. Putting mass $\varepsilon$ on a recipe that had none costs exactly $2\arcsin\sqrt\varepsilon$, finite. But in logit coordinates, where a softmax policy's parameters live, the same face sits at $\ln 0 = -\infty$: infinitely far for any optimizer that moves logits by finite steps.
:::

## Two flows {#flows}

:::intuition
Steepest ascent depends on how you measure steps. Measure them with the Fisher ruler and the two kinds of training become the two kinds of straight line from [the last page](/mira/theory/simplex/#lines). RL flows along a tilt and treats edges as walls. SFT flows along a mixture, straight to the data, crossing edges freely.
:::

:::rigorous
Natural-gradient ascent on expected reward, $\dot\pi = G^{-1}\nabla_\pi\E_\pi[r]$ with the Fisher metric $G = \operatorname{diag}(1/\pi)$ on the simplex, is the replicator equation $\dot\pi_y = \pi_y\,(r_y - \bar r)$ :cite[amari1998natural,taylor1978replicator]. Its solution is the exponential tilt $\pi_t \propto \pi_0\,e^{tr}$, so every face is invariant. Natural-gradient descent on the SFT loss gives $\dot\pi_y = q_y - \pi_y$, whose solution $\pi_t = e^{-t}\pi_0 + (1 - e^{-t})\,q$ is the mixture path. Both are steepest descent with the same ruler; they differ only in what drives them. The derivations are on [RL tilts](/mira/theory/tilt/#natural) and [SFT pours](/mira/theory/pour/#natural).
:::

::fig{name="flows" layer="figure" caption="Two flows on the sphere. RL with a judge that likes bare oxides bends toward that corner, and paths that start on an edge stay on it. SFT runs straight to its data. Drag to turn."}

## Free energy {#free-energy}

:::intuition
The RL objective with a KL leash is the physicist's free energy: average energy minus entropy, at a temperature set by the leash. Its minimum is a Boltzmann spread, which closes the loop with [the energy picture](/mira/theory/spread/). A loose leash means a strong pull from the reward; a tight leash keeps the model near where it started.
:::

:::rigorous
Dividing the KL-regularized objective by $-\beta$ gives a free energy,
$$
-\frac{J(\pi)}{\beta} = \E_\pi\big[\underbrace{E_{\text{ref}}(y) - R(y)/\beta}_{\text{tilted energy}}\big] - H(\pi) + \text{const},
$$
whose minimizer is the Boltzmann distribution of the tilted energy: $\pi^* \propto \pi_{\text{ref}}\,e^{R/\beta}$. The main runs of this project used $\beta = 0$, no leash; then training time plays the role of $1/\beta$, and the model slides along the same tilt path. All of this is exact for an idealized model in which every recipe's probability is its own parameter. A network shares weights between recipes, so read it as the lens, not a proof about Qwen3-8B.
:::

:::chain
Next: the two flows in detail. [RL tilts](/mira/theory/tilt/) derives the tilt from the RL objective; [SFT pours](/mira/theory/pour/) derives the mixture from the SFT loss.
:::
