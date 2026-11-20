---
title: "RL tilts the spread"
part: Theory
order: 23
summary: "The best leashed RL policy is the starting spread times e to the reward: an exponential tilt. It lowers rewarded energies by a finite amount, so zero stays zero, and in real training a recipe the model never samples gets no direct push."
status: waits-on-phase20
kind: result
---

## Where the tilt comes from {#tilt}

:::eli5-context
If you give a child a sticker every time they pick a certain recipe from a cookbook, they pick it more often. But you can only reward a recipe they actually picked. A recipe they never open never earns a sticker.
:::

:::eli5
RL works the same way. The model writes some recipes, the judge scores them, and the model leans toward the better-scored ones. Every recipe it writes slides up or down a little. A recipe it never writes is never scored, so nothing pulls it up.
:::

:::intuition
Ask what the best possible RL policy looks like, if the model could set every recipe's probability freely but were kept on a leash to its starting spread. The answer is short: take the starting spread and multiply each recipe by $e^{\text{reward}}$, then rescale. In energy terms, the reward is subtracted from each recipe's energy. Subtracting a finite number from infinity still leaves infinity, so an empty jar stays empty.
:::

:::rigorous
Treat each recipe's probability as a free parameter and maximize reward minus a KL leash of strength $\beta$ toward the starting policy $\pi_0$. The Lagrangian, its stationarity condition and its solution are below; $t = 1/\beta$. This is the Gibbs variational principle, and the same closed form underlies DPO :cite[levine2018,rafailov2023dpo]. The family $\pi_0\,e^{tr}/Z(t)$ is an e-geodesic ([the geometry](/mira/theory/simplex/#lines)). Because a share is multiplied, never added to, $0 \cdot e^{tr} = 0$ for every $t$ and every $r$.
:::

:::formula
$$
\begin{aligned}
&\underbrace{\max_\pi\ \E_\pi[r]-\beta\,\KL(\pi\,\|\,\pi_0)}_{\text{reward minus leash}}\\
\mathcal L&=\sum_y\pi_y r_y-\beta\sum_y\pi_y\ln\frac{\pi_y}{\pi_{0,y}}-\underbrace{\lambda\Big(\sum_y\pi_y-1\Big)}_{\text{shares add to } 1}\\
0=\frac{\partial\mathcal L}{\partial\pi_y}&=r_y-\beta\ln\frac{\pi_y}{\pi_{0,y}}-\beta-\lambda\\
\Longrightarrow\quad\ln\pi_y&=\ln\pi_{0,y}+\frac{r_y}{\beta}+\text{const}
\end{aligned}
$$

$$
\begin{gathered}
\pi^*_y=\frac{1}{Z(t)}\;\underbrace{\pi_{0,y}}_{\text{starting spread}}\;\underbrace{e^{\,t\,r_y}}_{\text{exponential tilt}},\qquad t=\frac1\beta\\[8pt]
\Longleftrightarrow\qquad
E^*_y=\underbrace{E_{0,y}}_{\text{old energy}}-\underbrace{t\,r_y}_{\text{a finite drop}}+\ln Z(t)
\end{gathered}
$$
:::

::fig{name="tilt" layer="figure" caption="RL as a tilt of Base's BaLiBO₃ spread: each share is multiplied by e^(t × score), then renormalized. Illustrative scores: +1 bare oxide, −1 carbonate, 0 other, +2 for the never-written recipe. The gray tick marks Base. Press Play."}

## The same tilt, reached by training {#natural}

:::intuition
The tilt is not only where leashed RL ends up. It is also the path RL takes, if each step is measured with the Fisher ruler from [the sphere](/mira/theory/sphere/#ruler). Then every recipe's log-probability changes at a steady rate set by how much better than average it scores, and the log-odds between two recipes change at a constant rate.
:::

:::rigorous
Natural-gradient ascent on expected reward, with the Fisher metric $G = \operatorname{diag}(1/\pi)$, gives the replicator equation; dividing by $\pi_y$ and integrating gives a straight line in log-probability, which is the tilt again, now reached by training time $t$ :cite[amari1998natural].
:::

:::formula
$$
\begin{aligned}
\dot\pi&=G^{-1}\nabla_\pi\E_\pi[r], \qquad G=\operatorname{diag}(1/\pi)\\
\Longrightarrow\quad\dot\pi_y&=\pi_y\,(r_y-\bar r) &&\text{the replicator equation}\\
\Longrightarrow\quad\tfrac{d}{dt}\ln\pi_y&=r_y-\bar r(t)\\
\Longrightarrow\quad\ln\pi_y(t)&=\ln\pi_{0,y}+t\,r_y-\ln Z(t) &&\text{straight in log-probability}
\end{aligned}
$$
:::

## What real training sees {#sampling}

:::eli5
Each training step, the model writes 8 answers for one target. The judge scores them, and the answers above the group's average get nudged up. A recipe that never shows up among the 8 is never scored, so it never moves.
:::

:::rigorous
Real training estimates the gradient from the model's own samples and follows it through shared weights with Adam, which sits between the plain and the natural gradient. In the tabular picture, the plain gradient's push on recipe $y$'s logit is $\pi_y A_y$, with advantage $A_y = r_y - \bar r$: proportional to how often $y$ is written. Under this gradient the log-odds between two recipes move as $\pi_a A_a - \pi_b A_b$, so the already likely recipe moves faster ("rich get richer"); the natural gradient divides $\pi$ back out. In a network, logits share parameters, so a sampled recipe's update also moves recipes that were never sampled. To first order, one step changes the log-probability of any string $y'$ by $\eta\,\langle\nabla_\theta \ln\pi(y'),\, g\rangle$, where $g = \sum_i A_i\,\nabla_\theta\ln\pi(y_i)$ is the step's update from its sampled answers. That inner product, an empirical kernel between strings, is the only route by which RL can reach a recipe it never sampled.
:::

:::formula
$$
\begin{gathered}
\underbrace{\frac{\partial J}{\partial z_y}=\pi_y\,A_y}_{\text{RL: needs } y \text{ to be written}}
\qquad\qquad
\underbrace{\frac{d}{dt}\ln\frac{\pi_a}{\pi_b}=\pi_a A_a-\pi_b A_b}_{\text{plain gradient: rich get richer}}\\[10pt]
\underbrace{\Delta\ln\pi(y')\approx\eta\,\Big\langle\nabla_\theta\ln\pi(y'),\ \textstyle\sum_i A_i\nabla_\theta\ln\pi(y_i)\Big\rangle}_{\text{reach through shared weights: an empirical kernel}}
\end{gathered}
$$
:::

:::claim
On-policy RL with these judges reweights recipes the model already writes. After RL the model writes no more new recipes than resampling the starting model would produce, and recipes the starting model never sampled gain less log-probability than recipes it did sample.
:::

:::test
Phase 20 registers two tests on corrected models: `sft-rssft-full` trained by RL into E1-full (ranker reward, $\beta = 0$, 300 steps, the same seed as E1).

- **P-20-2 (RL adds none).** E1-full's new-recipe rate at steps 100, 200 and 300 does not exceed `sft-rssft-full`'s resampling floor ([the floor](/mira/experiments/design/#floor)).
- **P-20-3 (exact reach).** Score 671 fixed recipe strings exactly, by teacher forcing, before and after the step. Let $\Delta$ be each string's change in log-probability, centered within its target. Per target, take the mean $\Delta$ of strings the before-model never sampled minus the mean $\Delta$ of strings it sampled; the statistic is the median over targets, with a 95% CI from a 10,000-draw bootstrap over targets. Prediction: the CI lies entirely below 0 for the RL step, and entirely above 0 for each SFT step.
:::

:::test-eli5
We train a corrected model with RL, then ask it for recipes many times. If RL only leans, its answers should hold no more never-seen recipes than we get by just asking the starting model again. We also measure, recipe by recipe, how much more likely each one became. If RL only leans, the recipes it tried should gain more than the recipes it never tried.
:::

:::rivals
1. **Prolonged RL expands the boundary.** With enough steps, RL adds new solutions :cite[liu2025prorl]. Our runs stop at 300 steps, so this rival is not tested at its own scale.
2. **Indirect reach.** The shared-weight kernel above carries the push from sampled recipes to unsampled ones, so RL raises recipes it never wrote. P-20-3 tests this directly.
3. **A weak judge.** The reward varied too little inside groups to move anything. E1 uses the ranker, a judge with more live channels than the checker, to separate this rival from the mechanism.
4. **The KL anchor.** The penalty toward the reference model holds RL in place.
:::

:::results
**The KL anchor was never what held RL in place.** In every GDPO run the reference model was Base, not the SFT model: its logits matched a freshly loaded Base to a maximum absolute difference of :f[17.ref_vs_base], against :f[17.ref_vs_sft] for the SFT policy. Phase 12 and E1 also ran at $\beta = 0$, with no KL term at all. Whatever holds the support in place, it is the sampling distribution, not the reference.

**Measured on the old models** (GDPO from the truncated Corpus SFT, before Phase 20): over 200 targets, pass@16 went from :f[4.sft] to :f[4.gdpo] after 300 GDPO steps, a paired difference of :f[4.diff] against a pre-set bar of :f[4.bar], with :f[4.ties] targets tied. The gap shrank as $k$ grew, from :f[4.gap_k1] at $k = 1$ to :f[4.gap_k16] at $k = 16$ (McNemar $p$ = :f[4.mcnemar_p]). That is the signature of sharpening, not expansion :cite[yue2025]. Its starting model never saw an answer during SFT, so the result says what GDPO did from that start and nothing more.
:::

:::pending
P-20-2 and P-20-3 are registered in docs/phases/PHASE20_PREREG.md (commit 2ac94de) and wait on E1-full. The corrected SFT start, `sft-rssft-full`, has been trained and has passed its training gates. No new-recipe rate or reach statistic appears here until docs/phases/PHASE20_RESULTS.md reports them.
:::

:::results-eli5
One thing is settled. The rope that is supposed to tie RL back to the starting model was not what stopped it, because in the main runs there was no rope. Everything else is being measured again on fixed models.
:::

:::ruled-out
Rival 4 is out: the reference was Base (finding 17), and the decisive runs used $\beta = 0$. Rivals 1 to 3 stand until Phase 20 reports.
:::

:::prereg
P-20-2: pending. P-20-3: pending. Phase 19 ran an exploratory version of the reach check on the old models; P-20-3 is its registered version.
:::

:::meaning
If P-20-2 and P-20-3 hold, RL here is a tool for choosing, not for discovering. It can make the model prefer the better of the recipes it already writes. A recipe the model has never written has to come from somewhere else: the training data, the prompt, or the sampler.
:::

:::chain
Before: [the sphere and its two flows](/mira/theory/sphere/#flows). Next: [what SFT does instead](/mira/theory/pour/). Which recipes survive a tilt when many are valid is on [the judges page](/mira/judges/three-judges/#modes).
:::

:::other
The tabular derivations are the cleanest case, not the whole story: a transformer's logits for different recipes share almost all their parameters, which is why reach has to be measured rather than derived. The test scores fixed strings exactly instead of estimating probabilities from samples, because the sample-based estimator used earlier in the project was badly biased for rare recipes and was withdrawn ([an instrument we withdrew](/mira/experiments/design/#withdrawn)).
:::
