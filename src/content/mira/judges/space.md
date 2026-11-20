---
title: "The space of judges: gradient plus curl"
part: The judges
order: 34
summary: "A reward is an arrow at the policy. A pairwise judge is a flow on a graph, and Hodge theory splits it into a gradient, which a reward can express, and loops, which no reward can. The comparator's loops come only from channels it drops."
status: waits-on-phase20
kind: result
---

## A reward is an arrow {#arrow}

:::eli5-context
A reward gives every recipe one number. A taster who compares recipes two at a time does not have to agree with any such number. Before asking how much of a taster's opinion survives being turned into a reward, we need a picture of what a reward does to a model.
:::

:::eli5
At any moment, a reward says which way the model should move: which recipes to write more, which to write less. Draw that as an arrow. A long arrow means the model moves fast. Two rewards whose arrows point the same way teach the same thing.
:::

:::intuition
With the Fisher ruler from [the sphere](/mira/theory/sphere/#ruler), the arrow a reward draws at a policy has a clean meaning. Its length is the reward's spread over the model's own answers: a reward that scores every answer the same draws no arrow. The angle between two rewards' arrows is their correlation. And how fast any feature of the recipes moves, such as the share of carbonates, is the covariance of that feature with the reward. Evolutionary biologists know that last fact as the Price equation.
:::

:::rigorous
The tangent space of the simplex at $\pi$, with the Fisher metric, is the space of mean-zero functions with the $L^2(\pi)$ inner product :cite[amari2016]. A reward $r$ acts through its advantage $A = r - \E_\pi[r]$, so shifting $r$ by a constant changes nothing :cite[ng1999shaping], and two rewards are the same judge to RL exactly when their advantages agree. These quantities are what [the audit](/mira/audit/five-properties/) measures: strength is the arrow's length, direction its shadow on each feature :cite[price1970], aim its angle to the lab's own arrow.
:::

:::formula
$$
\begin{gathered}
\underbrace{\dot\pi_y=\pi_y A_y}_{\text{the arrow, } A=r-\E_\pi[r]}\\[6pt]
\langle u,v\rangle_\pi=\sum_y\frac{\dot\pi^u_y\,\dot\pi^v_y}{\pi_y}=\underbrace{\operatorname{Cov}_\pi(r_u,r_v)}_{\text{length}^2=\operatorname{Var},\ \cos=\operatorname{Corr}}\\[6pt]
\underbrace{\frac{d}{dt}\E_\pi[\varphi]=\operatorname{Cov}_\pi(r,\varphi)}_{\text{the Price equation}}
\end{gathered}
$$
:::

## A comparison is a flow on a graph {#flow}

:::eli5
Draw every recipe as a dot, and for every pair the taster compared, draw an arrow from the loser to the winner, thicker when the win is bigger. If there is a clear order, all arrows lead uphill. But a taster can say A beats B, B beats C and C beats A, like rock, paper, scissors. Those arrows go round in a circle, and no ranking can say who is on top.
:::

:::rigorous
Recipes are vertices, compared pairs are edges, and a verdict $Y_{ab} = -Y_{ba}$ is a flow along its edge. Three operators from discrete calculus describe flows :cite[lim2020hodge]: the gradient of a height function, the curl around a triangle, and the divergence at a vertex. Heights can never make a loop: going round a triangle, the height differences cancel. A ranker is exactly a gradient flow.
:::

:::formula
$$
\begin{aligned}
(\operatorname{grad}h)_{ab}&=h_a-h_b &&\text{flows made from heights: the rankers}\\
(\operatorname{curl}Y)_{abc}&=Y_{ab}+Y_{bc}+Y_{ca} &&\text{net gain once round a triangle}\\
(\operatorname{div}Y)_a&=\textstyle\sum_b Y_{ab} &&\text{net wins of } a
\end{aligned}
$$

$$
\operatorname{curl}\operatorname{grad}h=(h_a-h_b)+(h_b-h_c)+(h_c-h_a)=0\qquad\text{(the discrete } \nabla\times\nabla h=0\text{)}
$$
:::

## The best ranker is an orthogonal projection {#hodge}

:::intuition
Given any set of verdicts, find the heights that explain them best. What is left over has no net wins anywhere, so it is perpendicular to every ranker. Every comparator is a ranker plus a loop, at right angles, and the share of its energy in the loop is how far it is from being a reward.
:::

:::rigorous
This is HodgeRank :cite[jiang2011hodge]. On a complete graph the least-squares heights are the row means of $Y$, and the residual is pure curl.
:::

::fig{name="hodge" layer="figure" caption="With three answers a comparator is a point in 3D. Rankers fill the plane Y_ab + Y_bc + Y_ca = 0; loops fill the line along (1, 1, 1). HodgeRank drops the point onto the plane, and the loop share is sin² of its latitude. Drag to turn."}

:::formula
$$
\begin{aligned}
h^*&=\arg\min_h\sum_{a<b}\big(Y_{ab}-(h_a-h_b)\big)^2\\
\Longrightarrow\quad L\,h^*&=\operatorname{div}Y &&L \text{ the graph Laplacian}\\
\xrightarrow{\;L\,=\,nI-\mathbf 1\mathbf 1^\top\;}\quad h^*_a&=\tfrac1n\textstyle\sum_b Y_{ab} &&\text{Borda: the mean margin}
\end{aligned}
$$

$$
\begin{aligned}
R=Y-\operatorname{grad}h^*,\quad\operatorname{div}R&=0\\
\Longrightarrow\quad\langle R,\operatorname{grad}g\rangle&=\langle\operatorname{div}R,\,g\rangle=0 &&\text{perpendicular to every ranker}\\
\Longrightarrow\quad\lVert Y\rVert^2&=\lVert\operatorname{grad}h^*\rVert^2+\lVert R\rVert^2 &&\text{Pythagoras}\\
\text{loop share}&=\lVert R\rVert^2/\lVert Y\rVert^2
\end{aligned}
$$
:::

## A dropped channel is the only source of loops {#drop}

:::intuition
The comparator adds rank differences over the channels both recipes share. If every pair shared the same channels, each verdict would be a difference of two heights, and loops would be impossible. Loops can only come from pairs that drop different channels, such as a recipe with no carbonate, for which "decomposition clearance" means nothing.
:::

:::rigorous
**Lemma.** If every pair uses the same channel set $S$, then $Y_{ab} = s_a - s_b$ with $s = \sum_{c\in S}F_c$, so every loop sums to 0. Hence all of the comparator's curl comes from triangles whose pairs use different channel sets. The checker and the ranker score one recipe at a time, so their curl is 0 by construction.
:::

:::formula
$$
S(a)=\{3\},\quad S(b)=S(c)=\{3,6\}\qquad\text{(}a\text{ has no carbonate)}
$$

$$
\begin{aligned}
&m(a,b)+m(b,c)+m(c,a)\\
&=\underbrace{\big[F_3(a)-F_3(b)+F_3(b)-F_3(c)+F_3(c)-F_3(a)\big]}_{\text{channel 3 is shared by all three pairs: telescopes to } 0}\\
&\quad+\underbrace{\big[F_6(b)-F_6(c)\big]}_{\text{channel 6 is on one edge only: the curl}}
\end{aligned}
$$
:::

## Averaged over a group, a comparator is a ranker {#borda}

:::intuition
Here is the fair objection. In training, each answer would be pushed by its average margin against the other answers in its group. Loops cancel in that average. So does the curl matter at all?
:::

:::rigorous
In a group of $n$ answers, answer $a$'s push is its row mean $A_a = \frac1n\sum_b Y_{ab}$. Write $Y = \operatorname{grad}h + Y_{\text{curl}}$. A curl flow is divergence-free, so its row sums vanish, and $A_a = h_a - \bar h$ whatever the loop share is. The objection is right to first order: over many groups, the push is the HodgeRank ranker. What remains different from a ranker: a comparator's heights depend on who else is in the group; its ruler is a ranking among the model's own answers, so it moves as the model moves; and its channel set changes from pair to pair. Whether those differences change training was never measured, because the comparator was never trained.
:::

## The space of all judges {#space}

:::intuition
There are infinitely many judges, and they form a space. What matters is what training can see: two judges that produce the same update are the same judge. Counted that way, rankers are a thin slice of all pairwise judges, and most of the space is loops.
:::

:::rigorous
For $n$ answers to one prompt:

| a judge is… | space | training can't see | what is left | $n=8$ |
|---|---|---|---|---|
| a ranker: a height per answer | $\R^n$ | shifts $r + c\mathbf 1$ | $\R^n/\R\mathbf 1$, the tangent space of policies | 7 |
| a checker: $k$ heights per answer | $\R^{n\times k}$ | per-check shift and scale (GDPO's z-scores) | one ranker per weight vector on $\Delta^{k-1}$ | 7 per check |
| a comparator: an arrow per pair | $\R^{n(n-1)/2}$ | nothing: every pair counts | gradient $\oplus$ curl | 28 = 7 + 21 |

Gradient flows have dimension $n-1$ and loops $(n-1)(n-2)/2$, so rankers are a share $2/n$ of the space: at $n = 8$, a random comparator is 75% loop.
:::

## A judge is a flow on the sphere {#sphere}

:::intuition
Put the pieces together on [the sphere of policies](/mira/theory/sphere/). A ranker's flow runs straight to its highest answer. A pure loop's flow goes round and round: nobody ever wins. A comparator mixes the two, and its flow spirals in.
:::

:::rigorous
If each answer is trained on its average win $(Yp)_a$, the policy follows the replicator dynamics $\dot p_a = p_a\,(Yp)_a$. The gradient part gives the tilt $\pi_0e^{th}$. The curl part conserves $\KL(\text{uniform}\,\|\,p)$, so its orbits close, as in rock, paper, scissors. A mixture of the two spirals toward the winner.
:::

::fig{name="orbits" layer="figure" caption="A judge as a flow on the policies over three answers. Slide the loop share: a ranker flows straight to the top answer, a pure loop orbits forever, and a little loop spirals in. Idealized: heights (1, 0.4, 0) and the loop A → B → C → A."}

## Holes {#topology}

:::intuition
If some pairs are never compared, the graph has holes, and a flow can circle a hole while looking consistent on every triangle. A test that only checks triangles will miss it.
:::

:::rigorous
Fill in every triangle whose three pairs were all compared. The Hodge decomposition then has three orthogonal parts :cite[lim2020hodge]: a gradient, a local curl that shows up inside compared triangles, and a harmonic flow that is consistent on every triangle yet still gains going round. The dimension of the harmonic part is the first Betti number $\beta_1$, the number of holes. Inside a training group of 8 every triple is compared, so $\beta_1 = 0$ and all curl is local. Merging several criteria into one ranking can fail for topological reasons in general (Arrow's theorem); the comparator's six channels are a small case of that question, as an analogy, not a measurement.
:::

:::formula
$$
Y=\underbrace{d_0h}_{\text{gradient}}+\underbrace{d_1^{*}\psi}_{\text{local curl}}+\underbrace{Y_H}_{\text{harmonic: one dimension per hole}}
$$
:::

## What was measured {#measured}

:::claim
A usable reward has zero curl. The comparator, which drops channels pair by pair, does not; and if its loops sat where it disagrees with the lab, they would show where to spend robot-lab experiments.
:::

:::test
Two registered tests. Phase 17 (Block R, docs/phases/PHASE17_PREREG.md) decomposed the comparator's margins over a universe of model-written recipes and split triangles by whether their pairs share channel sets. Phase 18B (docs/phases/PHASE18_PREREG.md) built the comparator's flow on the ARROWS³ YBCO graph, where every edge has a lab verdict, and asked whether an edge's loop size predicts the comparator's mistakes: AUC above 0.5 with a CI excluding 0.5, beating a permutation null.
:::

:::test-eli5
First we checked how much of the taster's opinion goes round in circles. Then, on recipes a robot lab really tested, we checked whether the circling happens where the taster is wrong.
:::

:::rivals
1. **Scale artifacts.** Loops come from miscalibrated channel scales, not from real intransitivity. The lemma above rules this out as a source of curl: only dropped channels make loops.
2. **Real chemistry.** Three precursor sets can beat each other in a cycle when channels conflict.
3. **Loops mark errors.** Where the comparator circles, it is unsure, and so more often wrong.
:::

:::results
**On robot-lab data the comparator is wrong consistently, not in loops.** On the ARROWS³ YBCO graph (29 recipes, 247 edges with a lab verdict), its loop share is :f[18b.loop_share]. It disagrees with the lab on :f[18b.wrong] of edges, and an edge's loop size does not predict where: AUC :f[18b.auc], 95% CI :f[18b.auc_ci], permutation $p$ = :f[18b.perm_p]. The comparator is almost a pure ranking on this data, and that ranking is about half wrong. Its errors are not cycles, so curl cannot find them.
:::

:::ruled-out
Rival 3 is out on lab data (18B). Rival 1 is out by the lemma.
:::

:::pending
The loop share and the triangle split on model-written recipes come from a recipe universe pooled from model samples that include truncated-SFT models ("pooled only" in docs/phases/PHASE20_FINDINGS_AUDIT.md). They return after Phase 20 rebuilds that universe from corrected models.
:::

:::prereg
P-18B-1 (loops predict lab disagreement): **failed**. Phase 17's loop-share prediction: verdict withheld with its number, pending Phase 20.
:::

:::meaning
Curl is real and measurable, but it was not where this comparator's problem lay. The comparator's problem was aim: [it did not know the lab](/mira/audit/lab/). A judge can be perfectly consistent and still point the wrong way.
:::

:::chain
Consistency is the third of [the five properties of a judge](/mira/audit/five-properties/).
:::

:::other
On a complete graph the harmonic part vanishes, which is why the decomposition must be computed on the graph actually compared, not inferred from triangle checks. Training on any scalar derived from a comparator, such as each recipe's win rate, keeps only the gradient part; the loop part is lost silently, and the training curves look normal.
:::
