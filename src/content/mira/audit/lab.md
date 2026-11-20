---
title: "Does the judge know the lab?"
part: Auditing a judge
order: 41
summary: "Three judges against two robot labs. None beats the two-line rule 'prefer the recipe without carbonates', and the checker agrees with the robot exactly at chance. Each knows a little more than the rule, and the ranker alone buys real yield under best-of-n."
status: ready
kind: result
---

## Aim: agreement with the lab {#aim}

:::eli5-context
A cooking judge who only checks that a recipe is written correctly cannot tell a great cake from a dry one. Before we train a model to please our judge, we should check whether pleasing the judge means anything in a real kitchen.
:::

:::eli5
Robot labs have already cooked pairs of recipes for the same material and measured which came out better. We show each pair to our judge and ask it to pick. A judge that picks right about half the time is flipping a coin. We also try a silly rule, "pick the recipe without carbonate powders", because a good judge should at least beat that.
:::

:::intuition
RL with a verifier works where the verifier can rank, and this test asks whether ours can. Chance is not the right bar on its own. One trivial rule is known to carry real signal in this chemistry: avoid carbonates. A judge earns its keep only if it knows more than that rule.
:::

:::rigorous
A judge **agrees** on a pair $(a, b)$ when the sign of its score difference matches the sign of the measured outcome difference. Datasets:

- **ASTRAL** :cite[chen2024astral]: 35 targets, each made by a robot lab twice, once from a textbook precursor set and once from a set its rules picked, with measured phase purity. Every textbook set has exactly 3 precursors and every rule-picked set exactly 2, by ASTRAL's own selection principle. The rule-picked set was purer for :f[astral-data.rule_purer] targets.
- **ARROWS³** :cite[szymanski2023arrows]: :f[27.pairs] outcome pairs with measured yields, failures included. The primary endpoint is YBCO pairs whose yields differ by at least 5 wt%: :f[27.ybco_n] pairs.

Baselines: chance (0.5), and the carbonate-free rule, which prefers the recipe without a carbonate precursor. Differences carry 95% bootstrap CIs.
:::

:::claim
None of the three judges ranks real lab outcomes better than the best trivial baseline. The checker, the reward most of the project trained on, agrees with the robot at chance.
:::

:::formula
$$
\text{agreement} = \frac{1}{|P|}\sum_{(a,b)\in P} \mathbf 1\Big[\underbrace{\operatorname{sign}\big(J(a) - J(b)\big)}_{\text{judge's pick}} = \underbrace{\operatorname{sign}\big(Q(a) - Q(b)\big)}_{\text{lab's winner}}\Big]
$$

$$
\underbrace{\text{agreement}_{\text{judge}} - \text{agreement}_{\text{carbonate-free rule}}}_{\text{what the judge knows beyond the rule}} \quad \text{with a 95\% CI that must exclude } 0
$$
:::

::fig{name="agreement" layer="figure" caption="Each judge's agreement with robot-lab outcomes, against chance and the carbonate-free rule. Switch to the second view for the differences and their 95% CIs."}

:::test
Each gate was registered before scoring:

- **Ranker on ASTRAL:** clear :f[19.bar] agreement.
- **Comparator on ASTRAL (Phase 13):** discriminate between ASTRAL's pairs; if not, Phase 14, which would have trained on it, does not launch.
- **Checker and comparator on ARROWS³ (Phase 15):** beat the best trivial baseline on YBCO with a CI that excludes zero; LTOPO and NTMO as secondary replications.

The checker's ASTRAL agreement comes from scoring the 70 published ASTRAL routes with the unmodified validator, each at its own best temperature.
:::

:::test-eli5
For each judge, we wrote down the passing grade before looking at any result. Then we showed it the robot's recipe pairs and counted how often it picked the winner.
:::

:::rivals
1. **The datasets are too small or too narrow.** ASTRAL has 35 pairs and no molar ratios, so some ranker channels cannot be computed on it.
2. **The judge measures something real that the lab does not reward.** A thermodynamic channel could be computed correctly and still not decide which recipe works.
3. **The comparator's channels are fine and only its gates are wrong.**
4. **Agreement is too blunt.** A judge could know something about the lab that sign agreement on all pairs hides. The information test below asks this directly.
:::

:::results
**Checker on ASTRAL.** It picked the robot's better route in :f[astral.agreement] pairs (:f[astral.agreement_pct]); Spearman correlation with measured purity :f[astral.spearman] ($p$ = :f[astral.p], not significant), over :f[astral.routes] routes.

**Ranker on ASTRAL.** :f[19.agreement] (:f[19.agreement_pct]) against the registered :f[19.bar]: failed. Spearman :f[19.spearman], weaker than the checker's :f[astral.spearman]. :f[19.ungradeable] channels could not be computed on any ASTRAL pair, so the gate tested a ranker running on about half its channels.

**Comparator on ASTRAL.** It preferred the rule-picked set on :f[23.npref] pairs: its sign never varied. Because the textbook set always has 3 precursors and the rule-picked set 2, any channel that reads precursor count is a function of the label. Its agreement therefore equals the dataset's base rate, :f[23.base_rate] (:f[23.base_rate_pct]): zero demonstrated power. The first iteration's apparent signal came from one channel whose robust scale was :f[23.mad_scale], inflating it :f[23.inflation].

**ARROWS³, YBCO, :f[27.ybco_n] pairs.** The checker's vote agreed at :f[27.validator] against :f[27.rule] for the carbonate-free rule: a difference of :f[27.validator_diff], CI :f[27.validator_ci]. The comparator agreed at :f[27.comparator], below chance and below every baseline: :f[27.comparator_diff] against the rule, CI :f[27.comparator_ci]. The rule itself beats chance, :f[27.rule_vs_chance], CI :f[27.rule_vs_chance_ci]. LTOPO and NTMO replicate the failure, underpowered ($n$ = :f[27.secondary_n]).

**Inside the checker.** Its best single channel, `thermodynamic_favorable`, agrees :f[27.thermo_alone] alone but is :f[27.thermo_redundant] redundant with the carbonate-free rule. Holding carbonate status fixed, it agrees at :f[27.thermo_held], CI :f[27.thermo_held_ci]: chance.

**Inside the comparator.** Gates decided :f[27.gate_n] pairs at :f[27.gate_agree] agreement, below chance; its scored channels decided :f[27.channel_n] pairs at :f[27.channel_agree].
:::

:::results-eli5
The checker picked the better recipe half the time: a coin flip. The ranker did a little better than a coin but missed the passing grade we set. The comparator always picked the same kind of recipe on one dataset, so it was not judging at all, and on the other dataset it did worse than a coin. Our silly carbonate rule beat chance. No judge beat the silly rule.
:::

:::ruled-out
- **"Too small"** is out for ARROWS³: with :f[27.ybco_n] YBCO pairs, the checker's advantage over the rule has 95% CI :f[27.validator_ci], which rules out a gain of more than about 0.11. It stands only for ASTRAL.
- **"Only the comparator's scales are wrong"** is out: the second iteration fixed the scale, and ASTRAL's 3-against-2 structure still left it no power.
- **"Only the gates are wrong"** is not supported: on the pairs its scored channels decided, the comparator reached :f[27.channel_agree], barely above chance.
- **"A real thermodynamic signal the lab ignores"** stands, and it explains the carbonate shift ([below](#construct)).
- **"Agreement is too blunt"** is half right: each judge does carry a little information beyond the rule ([below](#information)), too little to matter for training.
:::

:::prereg
Ranker gate: **failed** as registered. Comparator gate (Phase 13): **not cleared**, so Phase 14 did not launch. ARROWS³ gates (Phase 15): **neither judge beats the baseline**. Every external judge evaluation this project ran failed to clear a baseline-matched bar with a CI that excludes zero.
:::

:::meaning
RL against these judges optimizes validity, not quality. A model can get better at pleasing them without getting any better at making materials. That limits what any RL result in this project can mean: "the reward went up" is evidence that the model learned the checklist, nothing more.
:::

:::chain
Aim is the fourth of [the five properties](/mira/audit/five-properties/). It also changes how to read [the experiments](/mira/experiments/design/): hits on ASTRAL are counted against the lab's picks, never against a judge's.
:::

## Information beyond the rule {#information}

:::eli5
A coin-flip score can hide a little knowledge. Maybe the judge is right more often on the hard pairs, where the carbonate rule has nothing to say. So we measured how much the judge's pick tells you about the lab's answer once you already know the rule's pick.
:::

:::intuition
Training on a judge can never teach the model more about the lab than the judge itself knows. That is the data-processing inequality: the lab's verdict, the judge's verdict and the training update form a chain, and information can only leak along it. So the information a judge carries about the lab, beyond the carbonate rule, is an upper bound on what training on it could ever learn about the lab.
:::

:::rigorous
Let $Q$ be which recipe of a pair the lab found better, and $R$ which one the judge prefers. Training on $R$ forms a Markov chain $Q \to R \to$ update, so by the data-processing inequality no update can carry more information about $Q$ than $R$ does. Because the carbonate rule already carries some, the quantity that matters is the conditional mutual information $I(R;Q\mid\text{rule})$, estimated by plug-in with 10,000 bootstrap resamples and checked against a 2,000-permutation null, since plug-in mutual information is biased upward. Mutual information ignores sign, so sign agreement on the pairs the rule cannot decide is reported next to it.
:::

:::formula
$$
\begin{gathered}
Q\;\to\;R\;\to\;\text{update}
\quad\Longrightarrow\quad
I(\text{update};\,Q)\;\le\;I(R;\,Q)\\[6pt]
\underbrace{I(R;\,Q\mid\text{rule})}_{\text{what the judge knows beyond the carbonate rule}}
\end{gathered}
$$
:::

::fig{name="information" layer="figure" caption="Information about the lab: the carbonate rule in bits, and each judge beyond the rule, with 95% CIs (log scale). The second view: sign agreement on the 1,112 pairs the rule cannot decide."}

:::results
On the :f[27.ybco_n] YBCO pairs, the carbonate rule carries :f[rf.rule_bits] bits about the lab's verdict, 95% CI :f[rf.rule_ci]. Beyond the rule, the 5-check checker carries :f[rf.checker_bits] bits :f[rf.checker_ci], the ranker :f[rf.ranker_bits] :f[rf.ranker_ci] and the comparator :f[rf.comparator_bits] :f[rf.comparator_ci]: each above a 2,000-permutation null, and each a third or less of what the rule alone knows. On the :f[rf.tie_n] pairs the rule cannot decide, only the 5-check checker agrees with the lab above chance, at :f[rf.tie_checker] :f[rf.tie_checker_ci]; the 10-check checker reaches :f[rf.tie_checker10] :f[rf.tie_checker10_ci], the ranker :f[rf.tie_ranker] :f[rf.tie_ranker_ci] and the comparator :f[rf.tie_comparator] :f[rf.tie_comparator_ci].
:::

:::prereg
R-f registered that each judge's information beyond the rule would have a CI including zero (docs/phases/PHASE17_PREREG.md, Block R). **Failed for all three:** each knows a little, measurably.
:::

## Best-of-n: a free preview of RL {#best-of-n}

:::intuition
Before training on a judge, you can simulate what climbing it buys. Draw $n$ recipes the robot lab actually ran, let the judge pick its favorite, and look up the real yield. Picking the best of $n$ moves a distribution by a bounded amount, so the curve shows what each judge buys per unit of movement.
:::

:::rigorous
For each target, draw $n$ recipes from the pool the robot lab ran, let the judge pick one, and record the pick's measured yield; 2,000 draws per $n$ per target, $n$ from 1 to 16. Best-of-$n$ selection moves a distribution by at most the bound below :cite[beirami2024bon], so yield against that bound shows what each judge buys per nat of movement, a free preview of training on it. The comparator has no per-recipe score, so it picks by counting pairwise wins within the draw.
:::

:::formula
$$
\KL\big(\pi_{\text{best-of-}n}\,\|\,\pi\big)\;\le\;\log n-\frac{n-1}{n}
$$
:::

::fig{name="bestofn" layer="figure" caption="Best-of-n on ARROWS³ recipes: the mean measured yield of the judge's pick as n grows, with 95% CIs. Under each n, how far best-of-n moves the distribution."}

:::results
Registered test: best-of-16 minus best-of-1, in measured yield points, averaged over the three ARROWS³ targets. The ranker climbs, :f[bestofn.ranker] :f[bestofn.ranker_ci]. The comparator does not, :f[bestofn.comparator] :f[bestofn.comparator_ci], and neither does the checker, :f[bestofn.checker] :f[bestofn.checker_ci]: it rises, then falls, the shape of over-optimization.
:::

## Made to admit doubt {#abstain}

:::intuition
A judge forced to answer every pair will guess. Conformal prediction lets it answer "A", "B" or "not sure", with a guarantee on how often it is right :cite[angelopoulos2023conformal]. How often a judge still commits, at a fixed guarantee, measures how much it really knows.
:::

:::results
At a 90% coverage guarantee on YBCO pairs (the answer set contains the lab's winner 90% of the time, and "not sure" always does), the checker commits to a single answer on :f[18h.checker] of pairs, the ranker on :f[18h.ranker] and the comparator on :f[18h.comparator]. P-18H-1 registered that each would commit on at most 20% (docs/phases/PHASE18_PREREG.md): it held for the checker and the comparator and **failed for the ranker**.
:::

## Does a judge read the recipe, or how it is written? {#representation}

:::rigorous
Phase 18D rewrote the same 200 routes in equivalent ways and checked whether each judge's score changed by more than $10^{-3}$. Writing temperatures in kelvin changed the checker's score on :f[18d.kelvin_checker] routes, the ranker's on :f[18d.kelvin_ranker] and the comparator's on :f[18d.kelvin_comparator]: the parser drops the unit, so 1073 K is read as 1073 °C. Writing hours as minutes, splitting a hold into two identical halves, or adding a zero-length hold changed nothing in any judge. That is not a pass. "720 min" is read as 720 hours and still nothing changes, because no check of any judge reads duration: a heating schedule is a function of time, and the judges never see it. Listing the precursors in another order changed the comparator on :f[18d.order_comparator] routes, traced to floating-point round-off in C7 crossing a rank step.
:::

## Right physics, wrong construct {#construct}

:::intuition
The checker's thermodynamic channel is not broken. It computes a real reaction energy correctly, and that energy favors bare oxides over carbonates. Real chemists, and real robot labs, overwhelmingly use carbonates anyway, for reasons the checker has no channel for: handling, kinetics, how a reaction actually nucleates.
:::

:::rigorous
`thermodynamic_favorable` uses a Gibbs-corrected reaction energy (Bartel descriptor :cite[bartel2018] plus tabulated gas thermochemistry, CO₂ entropy included). It favors bare alkali oxides over carbonates, and the preference survives the finite-temperature correction. Across 80,806 text-mined records :cite[lee2025], chemists chose a carbonate for :f[lee.carbonate] of :f[lee.choices] lithium, sodium and potassium sources and a bare oxide for :f[lee.oxide], about :f[lee.ratio] as often, with no significant difference in reported impurity rates between the two. The channel is correctly computed and measures the wrong construct.
:::

## The database is not chemistry {#database}

:::rigorous
`precursors_exist` asks whether a formula is in Materials Project, a database of computed structures, not a registry of real chemicals. On ARROWS³'s YBCO data, every failure of this gate traces to one precursor, Y₂(CO₃)₃, which is absent from Materials Project. It appears in :f[29.y_share] (:f[29.y_share_pct]) of YBCO's real precursor sets and performs comparably to the alternatives: at 900 °C, :f[29.y_900] against :f[29.other_900] for other yttrium sources. All :f[29.other_formulas] other distinct precursor formulas parse and are present.
:::

:::other
**The gradeability flap** (finding 8): for :f[8.flap] of fractional-composition targets, different samples for the same target were graded by different sets of channels, so the reward for one target changed meaning from sample to sample. Later runs filter to targets with a stable channel set.
:::
