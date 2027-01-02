---
title: "The Missing Atom"
part: Overview
order: 0
summary: "A language model can write a lab-proven synthesis recipe it has never written before, if it is handed the one building block it never thinks to use. RL, SFT on its own outputs and search do not supply that block. A database does."
status: draft
kind: overview
---

## Prediction is easy. Making is hard {#why}

AI models now predict new materials far faster than anyone can make them. GNoME predicted 380,000 new stable crystals :cite[merchant2023gnome]. A-Lab, an autonomous robot lab at Berkeley, attempted 58 predicted materials over 17 days :cite[szymanski2023alab]. The slow step is the recipe: which starting powders, how hot, how long. A recipe that works is a small invention. So the question is whether a model that writes recipes can invent one: write a recipe it has never written, that is also better than the ones it already knows.

## Innovation is new times better {#innovation}

An innovation has two halves. It is **new**: outside what the system already produces. It is **better**: it beats what came before, by some judge. Every approach to machine innovation makes a choice on each half.

- **Where does the new come from?** From inside the model (reweighting what it already writes, by RL or by SFT on its own outputs), or from outside it (search over a population, data, databases, experiments).
- **Who judges better?** An exact, cheap judge (a proof checker, a unit test) or an approximate, expensive one (a heuristic, a learned model, a robot lab).

Mathematics and code have exact judges, which is why search with a language model has produced real discoveries there. Chemical synthesis has only approximate judges, and the truth sits in a lab. That makes it a hard, honest place to ask where the new half comes from, and what stops it.

## The questions {#question}

1. **Where can a recipe the model has never written come from?** From training on the model's own outputs (RL, SFT), from search, or only from outside the model?
2. **When the model misses a recipe that a robot lab has shown is better, what exactly is missing?**
3. **Can any judge we have tell a better recipe from a worse one, as the lab does?**

:::eli5-context
A cook who only ever makes three kinds of pancakes can get better at choosing between those three. Learning a fourth kind is a different skill. We want to know where the fourth kind can come from.
:::

:::eli5
We have a model that writes recipes for making materials. We try every way we know to make it write recipes it has never written: rewarding it, retraining it on its own best recipes, and breeding new recipes from old ones. Then we look at the recipes a robot lab has proven better, and ask why the model never writes them.
:::

:::rigorous
For a target formula $x$, the policy $\pi_\theta(y\mid x)$ writes a recipe $y$: a set of precursor compounds and firing conditions. Each output is compared with the base model's own samples for that target ($n = 1{,}024$ on the 35 ASTRAL targets) and labeled by where its novelty lies: a **new atom** (a precursor the base model never wrote for that target), a **new combination** (known precursors in an unseen set), or **new conditions** (a known set fired differently). The lab-proven better sets are ASTRAL's 35 robot-validated routes :cite[chen2024astral]; :f[p22d.unseen] of them never appear in the base model's :f[p22d.n] samples.
:::

## What we found {#found}

:::results
**1. Training reweights; it does not invent.** RL leaves new atoms at the base model's own rate (:f[p23a.rl_atom] against :f[p23a.floor_atom]); what it changes is firing conditions (:f[p23a.rl_cond] against :f[p23a.floor_cond]). Paying RL directly for novelty does not help: :f[p22c1.rate] new recipes at step 300 against a resampling floor of :f[p22c1.floor]. SFT on the model's own outputs, trained on full sequences, adds no new-support mass (:f[p20.e3], 95% CI :f[p20.e3_ci]).

**2. Search adds new recipes, but not the lab's.** Breeding recipes with the base model as the mutation step adds :f[p22a.diff] of new recipes over an equal-budget floor (95% CI :f[p22a.ci]). Hits on lab-proven routes do not move (:f[p22a.hits] against :f[p22a.base_hits]).

**3. What is missing is one atom, in the right place.** Of the 18 lab-proven sets the base model never writes, :f[p23a.blocked] are blocked by a single precursor it never proposes for that target, mostly alkali metaphosphates such as LiPO₃ and KPO₃. For :f[p23a.elsewhere], the model does propose that precursor for other targets. It knows the atom; it never brings it to this problem.

**4. Hand it the atom and it writes the recipe.** Search that swaps in a compound from a materials database, filtered to the target's elements, recovers :f[p23b.swap] never-written lab sets, against :f[p23b.mutation] for ordinary mutation (chance :f[p23b.chance]; p = :f[p23b.p]). The same swap without the element filter recovers :f[p23b.unfiltered]. When the missing atom was supplied, the model kept it and wrote the lab's exact set in :f[p23b.completed] cases. The price is validity: :f[p23b.valid_swap] of swap children pass the checks, against :f[p23b.valid_mutation] for mutation.

**5. No judge knows the lab better than a two-line rule.** On robot-lab pairs, no judge we built, hand-made or learned, beats "prefer the recipe without carbonates". Details are on [Does the judge know the lab?](/mira/audit/lab/).
:::

:::claim
A scientific generator's novelty is limited by association, not vocabulary: it rarely brings a building block it already knows to a problem where it has never seen that block used. Training on its own outputs retunes conditions; outside data and search move building blocks between problems; an element-filtered database supplies the missing block, and the model completes the lab-proven recipe. Whether the result is *better* still cannot be judged without the lab.
:::

:::intuition
The cook knows saffron. He uses it in rice. He has never put it in pancakes, so no amount of rewarding his pancakes will make saffron appear. Hand him the saffron at the pancake station, and four times in ten he writes the recipe the expert would have written.
:::

## Limits {#limits}

One model (Qwen3-8B, QLoRA), RL run for 300 steps, and 35 lab-proven targets. Recovery means writing the lab's exact precursor set; the recovered recipes were not fired again. The database swap supplies atoms at the pool's base rate, so recovery is limited by supply, and most swap children fail the validity checks. ASTRAL's routes are a small sample of all good recipes: a recipe that misses them is not shown to be worse. Full list on [Limits and names](/mira/reference/limits/).

:::chain
Read in order: [Setup](/mira/setup/task/) says what the model writes and how it is graded. [Theory](/mira/theory/spread/) derives why RL and SFT differ. [The judges](/mira/judges/three-judges/) and [the audit](/mira/audit/five-properties/) say what the rewards measure. [Experiments](/mira/experiments/design/) and [Mechanism](/mira/mechanism/where/) hold the registered tests. [Methods](/mira/methods/how/) says how the work was run, including the bug.
:::

## How to read this site {#modes}

Every idea is written once, in labeled layers. The reading mode decides which layers you see.

| mode | for | shows |
|---|---|---|
| **Paper** (default) | researchers | the exact statement, the hypothesis, the test, rivals, results and the pre-registration verdict |
| **Balanced** | technical readers from other disciplines | Paper, plus intuition, a picture, what the result means and where it sits in the argument |
| **Learner** | anyone new to this | everything, starting from a plain-language version of each idea |

Keys: `M` cycles the modes, `1` `2` `3` pick one, `T` switches light and dark, `?` lists the keys. Any layer can be linked; a link to a layer your mode hides opens it anyway.

