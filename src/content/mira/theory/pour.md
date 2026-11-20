---
title: "SFT pours in a new population"
part: Theory
order: 24
summary: "SFT's loss is infinite unless the model covers every recipe in its data, so SFT pushes a recipe up whether or not the model would ever write it. Measured with the Fisher ruler, SFT is a mixture: it can add recipes, and it can erase them."
status: waits-on-phase20
kind: result
---

## SFT pours {#pour}

:::eli5-context
If RL can only lean toward recipes the model already writes, how does a model ever learn a recipe it has never written?
:::

:::eli5
You show it. SFT is like handing the model a stack of recipe cards and asking it to copy them. It doesn't matter whether the model would ever have thought of a recipe on its own: if the recipe is in the stack, the model is pushed toward it. It is like pouring a second bag of marbles into the jars, including jars that were empty. And jars the new bag has no marbles for slowly drain.
:::

:::intuition
SFT minimizes cross-entropy: how surprised the model is by each training recipe. A recipe the model gives zero probability is infinitely surprising, so the loss forbids empty jars wherever the data has marbles. The push SFT gives a recipe depends on how much of it is in the data, not on how often the model writes it. That is the opposite of RL.
:::

:::rigorous
SFT minimizes $\mathcal L(\theta) = -\E_{y\sim q}[\ln \pi_\theta(y)] = \KL(q\,\|\,\pi_\theta) + H(q)$: a forward KL, infinite if $\pi_\theta(y) = 0$ for any $y \in \supp q$. The model never has to sample the data's recipes. For a softmax over answers, the push on recipe $y$'s logit is $q_y - \pi_y$: when $\pi_y \approx 0$ and $q_y > 0$, the logit rises at rate $q_y$ whether or not the model would sample $y$.
:::

:::formula
$$
\mathcal L(\theta)=\underbrace{\KL(q\,\|\,\pi_\theta)}_{=\,\infty \text{ if } \pi_\theta(y)=0 \text{ for some } y\,\in\,\supp q}\;+\;\underbrace{H(q)}_{\text{fixed by the data}}
$$

$$
\underbrace{-\frac{\partial \mathcal L}{\partial z_y}=q_y-\pi_y}_{\text{SFT: the data's mass pulls, even at } \pi_y\,\approx\,0}
\qquad\qquad
\underbrace{\frac{\partial J}{\partial z_y}=\pi_y\,A_y}_{\text{RL: vanishes at } \pi_y\,\approx\,0}
$$
:::

## SFT is a mixture {#natural}

:::intuition
Measure SFT's steps with the Fisher ruler, as for RL, and the path is a straight line in probability: the model's spread is blended with the data's. Anything in the data appears at once, even if the model never wrote it. Anything missing from the data drains away.
:::

:::rigorous
Natural-gradient descent on the SFT loss, with $G^{-1} = \operatorname{diag}(\pi)$ and $\partial\KL(q\,\|\,\pi)/\partial\pi_y = -q_y/\pi_y$, cancels the $\pi_y$ and leaves a linear equation. Its solution is the m-geodesic from $\pi_0$ toward $q$ ([the geometry](/mira/theory/simplex/#lines)), with mixing weight $\lambda = 1 - e^{-t}$. Its support is $\supp\pi_0 \cup \supp q$ for every $t > 0$, and every recipe outside $\supp q$ decays as $e^{-t}$: SFT creates support, and erases it.
:::

:::formula
$$
\begin{aligned}
\dot\pi&=-G^{-1}\nabla_\pi\KL(q\,\|\,\pi),\qquad \frac{\partial\KL}{\partial\pi_y}=-\frac{q_y}{\pi_y}\\
\Longrightarrow\quad\dot\pi_y&=\pi_y\Big(\frac{q_y}{\pi_y}-1\Big)=q_y-\pi_y &&\text{the } \pi_y \text{ cancels}\\
\Longrightarrow\quad\pi(t)&=\underbrace{e^{-t}}_{\text{weight on the start}}\,\pi_0+\underbrace{(1-e^{-t})}_{\text{weight on the data}}\,q &&\text{straight in probability}
\end{aligned}
$$
:::

::fig{name="mixture" layer="figure" caption="SFT as a mixture: a fraction λ of a training spread q is poured into Base's BaLiBO₃ spread. The rule-picked recipe, absent from q, drains; the never-written recipe, present in q, appears. q is illustrative. Press Play or drag λ."}

::fig{name="cover" layer="figure" caption="SFT covers every lump of its data, because missing any part is infinitely costly; RL with a leash is penalized only where it puts weight, so it can commit to one lump."}

## Two forces, side by side {#forces}

:::rigorous
| | RL: exponential tilt | SFT: mixture |
|---|---|---|
| objective | maximize reward on its own samples | maximize likelihood of someone else's answers |
| natural-gradient flow | $\dot\pi=\pi\,(r-\bar r)$ | $\dot\pi=q-\pi$ |
| path | $\pi_0e^{tr}/Z$, straight in log-probability | $(1-\lambda)\pi_0+\lambda q$, straight in probability |
| moves weight between recipes it already writes | yes | yes |
| adds a recipe it never wrote | no | yes, if it is in the data |
| erases a recipe | no, only makes it rarer | yes, if it is missing from the data |
:::

:::claim
SFT adds recipes. After SFT, on targets outside its training set, the model writes recipes absent from the starting model's reference samples at a rate above the starting model's own resampling floor.
:::

:::test
**P-20-1 (SFT adds support).** Phase 20 uses the new-support measure of P-18A-2 with the same code (`research/phase18_a_transport_exact.py`), the same λ, the same floor definition and the same targets. Prediction: the rate above Base's resampling floor is positive, with the lower end of its CI above 0, for each of `sft-rssft-full`, `sft-e3-full` and `sft-e3c-full`. P-20-3's SFT half adds the exact version: for Base → `sft-e3-full` and Base → `sft-e3c-full`, recipes Base never sampled gain more log-probability than recipes it sampled.
:::

:::test-eli5
We train three fresh, correctly built SFT models. We ask each for recipes on targets it never trained on and count recipes the starting model didn't write. Some new recipes show up any time you ask again, so we compare against what we get by asking the starting model a second time.
:::

:::rivals
1. **Self-made data only reweights.** RS-SFT, E3 and E3c learn from Base's own answers, so their training recipes are already in Base's support on the training targets. SFT on them could act like a tilt. The readouts look for spillover onto other targets, which a tilt cannot produce.
2. **Resampling noise.** Fresh samples always contain some recipes the reference set missed. The floor measures exactly this.
3. **The new recipes are junk.** SFT could add support by writing broken recipes. The checker pass rate of the new recipes is reported next to the rate.
:::

:::pending
P-20-1 waits on `sft-rssft-full`, `sft-e3-full` and `sft-e3c-full` (registered in docs/phases/PHASE20_PREREG.md). All three are trained and passed their training gates; their samples and readouts are next. Every earlier number about what SFT did came from models trained on examples cut off before the answer ([the bug](/mira/methods/bug/)), so none is shown here.
:::

:::prereg
P-20-1: pending.
:::

:::meaning
If SFT adds recipes and RL does not, order matters. Whatever a model will ever be able to choose between has to be put in before RL starts, and the data used for SFT decides it. RL then decides which of those the model prefers.
:::

:::chain
Before: [RL tilts](/mira/theory/tilt/). This ends the theory. Next: [the judges](/mira/judges/three-judges/) that supply the reward $r$, and whether their $r$ points anywhere useful.
:::

:::other
Gradient descent on the weights is neither of the two idealized flows: Adam on shared weights sits somewhere between the plain gradient and the natural gradient, and a recipe's probability is not its own parameter. The flows say what each objective pushes toward; the readouts say what the network did. This page is also the one the 1,024-token bug hit hardest. The old SFT models trained on the prompt and the first 180 to 550 tokens of reasoning, and almost none ever saw a recipe.
:::
