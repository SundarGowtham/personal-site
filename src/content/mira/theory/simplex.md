---
title: "Every spread is a point"
part: Theory
order: 21
summary: "Spreads over three recipes fill a triangle. It has two honest kinds of straight line: mixing, straight in probabilities, and tilting, straight in log-probabilities. A tilt that starts on an edge never leaves it."
status: ready
kind: concept
---

## Every spread is a point {#point}

:::eli5
Sort the model's answers into three families, say by how they supply lithium: a carbonate, a bare oxide, or something else. Three shares that add up to 100% make one dot in a triangle. A dot near a corner means the model almost always picks that family. A dot in the middle means it picks all three equally. A dot on an edge means one family never shows up at all.
:::

::fig{name="simplex" layer="figure" caption="Every spread over three choices is one point in a triangle. Drag the point: each share is its distance from the opposite edge, and on an edge one share is 0."}

:::intuition
Each share is a coordinate, so a spread is a point in space. Two rules cut that space down: shares can't be negative, and they must add to one. What is left is a triangle. A real model has one coordinate for every answer it could write, so its spreads live in the same shape in millions of dimensions. Three is the most we can draw, and everything on this page holds in any number of dimensions.
:::

:::rigorous
Spreads over $n$ recipes form the probability simplex $\Delta^{n-1} = \{p \in \R^n : p_i \ge 0,\ \sum_i p_i = 1\}$. For a set of recipes $S$, the face $\Delta(S) = \{p : \supp p \subseteq S\}$ holds the spreads that write only recipes in $S$. The triangle's edges and corners are faces. Changing a spread's support means moving from one face to another.
:::

:::formula
$$
\begin{aligned}
&\underbrace{p=(p_1,p_2,p_3)\in\R^3}_{\text{each share is a coordinate}}\\
\xrightarrow{\;p_i\,\ge\,0\;}\quad&\underbrace{\text{the positive corner}}_{\text{shares can't be negative}}\\
\xrightarrow{\;\sum_i p_i\,=\,1\;}\quad&\underbrace{\Delta^2}_{\text{corner}\,\cap\,\text{plane}\,=\,\text{a triangle}}
\end{aligned}
$$
:::

## Two kinds of straight line {#lines}

:::eli5
There are two ways to walk from one spread to another. You can **mix**: pour in a little of the other spread at a time. Or you can **lean**: multiply each family's weight by the same factor again and again, then rescale so the weights add up to one. Mixing walks a straight line across the triangle. Leaning walks a curve.
:::

:::intuition
A spread has two natural sets of coordinates: its probabilities, and its log-probabilities. Each set has its own straight lines. Mixing is straight in probabilities; it is what SFT does when it pours in training data. Leaning is straight in log-probabilities; it is what RL does when it multiplies each recipe's probability by $e^{\text{reward}}$. Information geometry treats both as geodesics of the same space, a pair dual to each other :cite[amari2016].
:::

:::rigorous
The **m-geodesic** from $p$ to $q$ is $p_t = (1-t)\,p + t\,q$, straight in the mixture coordinates $p$. The **e-geodesic** is $\ln p_t = (1-t)\ln p + t\ln q - \ln Z_t$, straight in the exponential coordinates $\ln p$ up to normalization. An exponential tilt $p\,e^{tR}/Z_t$ is an e-geodesic through $p$ in the direction $R$. In log coordinates an edge of the triangle sits at $\ln 0 = -\infty$.
:::

:::formula
$$
\begin{gathered}
\underbrace{p_t = (1-t)\,p + t\,q}_{\text{m-geodesic: straight in } p \text{ (mixing, SFT)}}\\[8pt]
\underbrace{\ln p_t = (1-t)\ln p + t\ln q - \overbrace{\ln Z_t}^{\text{rescale to sum to } 1}}_{\text{e-geodesic: straight in } \ln p \text{ (tilting, RL)}}
\end{gathered}
$$
:::

::fig{name="geodesics" layer="figure" caption="The two straight lines between the same two spreads: the mixture, straight in probabilities, and the tilt, straight in log-probabilities. Drag P and Q, then press Play."}



## Edges are walls for a tilt {#edges}

:::eli5
Start on an edge, a spread that never writes bare oxides. Leaning multiplies the bare-oxide weight, and zero times anything is zero, so the walk never leaves the edge. Mixing pours some bare oxide in as soon as you take the first step.

Before you press Play below, guess: will the tilt curve ever leave the edge?
:::

:::rigorous
If $p(y) = 0$, then on the e-geodesic $p_t(y) \propto p(y)^{1-t}\,q(y)^t = 0$ for every $t < 1$: the e-geodesic stays in $p$'s face until it arrives at $q$. On the m-geodesic, $p_t(y) = t\,q(y) > 0$ for every $t > 0$ when $q(y) > 0$: it leaves the face at once. A tilt keeps the support exactly: $\supp(p\,e^{tR}/Z_t) = \supp p$ for every finite $t$.
:::

::fig{name="walls" layer="figure" caption="Start on the edge where the bare-oxide share is 0. The mixture leaves the edge at once; the tilt slides along it and never leaves. Press Play, or drag P along the edge."}

## Two projections {#projections}

:::intuition
Training is a projection: find the spread the model can reach that is closest to a target spread. "Closest" can be measured in two directions, because KL divergence is not symmetric, and SFT and RL use opposite ones. Each kind of closest point is reached from the target by one of the two kinds of straight line, meeting the reachable set at a right angle.
:::

:::rigorous
The **m-projection** of $q$ onto a family $M$ minimizes $\KL(q\,\|\,p)$ over $p \in M$: SFT's objective, with $q$ the data. The **e-projection** minimizes $\KL(p\,\|\,q)$ over $p \in M$. The KL-regularized RL objective is an e-projection onto the family of reachable policies, because
$$
\E_{\pi}[R] - \beta\,\KL(\pi\,\|\,\pi_{\text{ref}}) = -\beta\,\KL(\pi\,\|\,\pi^*) + \beta\ln Z, \qquad \pi^* \propto \pi_{\text{ref}}\,e^{R/\beta}.
$$
The generalized Pythagorean theorem :cite[amari2016]: if the m-geodesic from $p$ to $q$ meets the e-geodesic from $q$ to $r$ at a right angle in the Fisher metric, then $\KL(p\,\|\,r) = \KL(p\,\|\,q) + \KL(q\,\|\,r)$. The minimizer of $\KL(q\,\|\,p)$ over an e-flat family is where an m-geodesic from $q$ meets the family at a right angle, and the minimizer of $\KL(p\,\|\,q)$ over an m-flat family is reached by an e-geodesic.
:::

:::formula
$$
\begin{gathered}
\underbrace{\KL(p\,\|\,r)}_{\text{long side}} \;=\; \underbrace{\KL(p\,\|\,q)}_{\text{along the m-geodesic}} \;+\; \underbrace{\KL(q\,\|\,r)}_{\text{along the e-geodesic}}\\[4pt]
\text{when the two geodesics meet at a right angle at } q
\end{gathered}
$$
:::



:::chain
Next: [measured properly, the triangle is a sphere](/mira/theory/sphere/). Then the two flows that travel these lines: [RL tilts](/mira/theory/tilt/) and [SFT pours](/mira/theory/pour/).
:::

:::other
Online RL's tendency to land on the KL-closest solution has been described before :cite[shenfeld2025razor]. We derived the projection picture independently and use that paper as a check on the math, not as its source.
:::
