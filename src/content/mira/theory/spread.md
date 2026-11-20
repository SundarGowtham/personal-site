---
title: "A spread is an energy landscape"
part: Theory
order: 20
summary: "Ask the model many times and you get a spread of recipes. A softmax is a Boltzmann distribution, so the spread reads as energies: likely recipes sit low, rare ones high, and a recipe the model never writes sits at infinity."
status: ready
kind: concept
---

## Ask again and again {#spread}

:::eli5-context
Ask one friend for a pancake recipe and you learn one recipe. Ask a hundred friends and you learn which recipes are common, which are rare, and which nobody mentions. A language model is a hundred friends in one: every time you ask, it can answer differently.
:::

:::eli5
Give every possible recipe its own jar. Each time the model answers, drop a marble in that recipe's jar. After many answers, tall jars are recipes the model likes, short jars are recipes it writes now and then, and empty jars are recipes it never wrote. The row of jars is the model's **spread**.
:::

::fig{name="spread" layer="figure" caption="Base Qwen3-8B asked for BaLiBO₃ 231 times. Each row is one recipe, colored by how it supplies lithium; its length is how often Base wrote it."}

:::intuition
The spread is a probability distribution over recipes, and sampling estimates it. A recipe with probability $p$ shows up about $np$ times in $n$ samples. With 32 samples per target, a recipe needs a probability near 1/32 to be expected even once. The jars we can see are the ones tall enough for our sampling budget.
:::

:::rigorous
Let $\pi_\theta(y\mid x)$ be the model's distribution over completions for target $x$, and let $\rho(y)$ map a completion to its recipe: its set of precursors, the definition every readout on this site uses unless it says otherwise. The spread is
$$
p_x(r) = \sum_{y:\ \rho(y) = r} \pi_\theta(y\mid x),
$$
and its support is $\supp p_x = \{r : p_x(r) > 0\}$. From $n$ independent samples, recipe $r$ is seen at least once with probability $1 - (1 - p_x(r))^n$, which is about $n\,p_x(r)$ when that is small.
:::

## A softmax is a Boltzmann distribution {#energy}

:::eli5
Now put each recipe on a staircase. Recipes on low steps are easy for the model to reach, so it writes them often. Recipes on high steps are hard to reach. Every step up makes a recipe the same number of times rarer.
:::

:::intuition
Physics already has a name for a spread over states: the Boltzmann distribution. In a warm gas, low energy levels are crowded and each step up holds fewer particles. A language model's softmax has exactly this form, with the network's raw score for an answer playing the role of minus its energy. So any spread can be read backwards as a staircase of energies. Energy is measured in **nats**: one nat higher means $e \approx 2.7$ times rarer, and 2.3 nats means 10 times rarer.
:::

:::rigorous
A softmax over answers with logits $z_y$ at temperature $\tau$ is a Boltzmann distribution with energies $E_y = -z_y$ at temperature $T = \tau$. Conversely every distribution is the Boltzmann distribution of its own energy, $E_y = -\ln p_y + c$ for any constant $c$. Only energy differences are observable: they fix probability ratios, and $c$ cancels in the partition function.
:::

:::formula
$$
\begin{gathered}
\underbrace{\pi_\theta(y\mid x)=\frac{\exp(z_y/\tau)}{Z}}_{\text{the model's softmax}}
\quad\Longleftrightarrow\quad
\underbrace{p_y=\frac{e^{-E_y/T}}{Z}}_{\text{a Boltzmann distribution}}\\[6pt]
\underbrace{E_y=-\ln p_y+\text{const}}_{\text{read any spread as energies}}
\end{gathered}
$$

$$
\begin{gathered}
\frac{p_{y_1}}{p_{y_2}} = e^{\overbrace{E_{y_2} - E_{y_1}}^{\text{energy gap in nats}}}\\[6pt]
Z=\underbrace{\textstyle\sum_{y} e^{-E_y/T}}_{\text{the partition function: shares add to } 1}
\end{gathered}
$$
:::

::fig{name="energy" layer="figure" caption="Base's BaLiBO₃ spread read as energies: −ln(share), in nats, above the most common recipe. Common recipes sit low; the never-written recipe sits at infinity."}

## Never written means infinite energy {#infinity}

:::eli5
A recipe the model never writes sits on a step so high it might as well be infinitely high. No amount of asking will reach it.
:::

:::rigorous
$p_y = 0$ exactly when $E_y = +\infty$. A softmax never outputs an exact zero, so for a neural model "never written" means an energy so high that no affordable sampling budget reaches it. With $n$ samples the expected count $n\,e^{-E}$ falls below one once $E > \ln n$: at 32 samples that is about 3.5 nats, and at 30 nats a recipe is about one in $10^{13}$. The support we can measure is the set of recipes below about $\ln n$.
:::

:::chain
Every later page uses this picture. [RL](/mira/theory/tilt/) lowers the energy of rewarded recipes by a finite amount. [SFT](/mira/theory/pour/) pours in a new population. The project's first question is which of the two can bring a recipe down from infinity.
:::

:::other
**Temperature, precisely.** A recipe is a long string of tokens, and sampling temperature divides each token's logits before that token's softmax. The sequence's probability is a product of token probabilities, each renormalized at its own step, and a recipe sums over many token sequences. So token-level temperature reshapes the spread, but it is not exactly $E/T$ at the recipe level. It still cannot make an exact zero nonzero. This matters for the project: some ASTRAL sample sets were drawn at temperature 1.0 and others at 0.9, and every comparison across them is flagged in [the bug write-up](/mira/methods/bug/#temperature).
:::
