---
title: "Where do new ideas come from?"
part: Draft
order: 1
summary: "And how would anyone recognize a good one that nobody expected? We ask both questions of a language model that writes recipes for making materials, where a furnace has the last word."
status: draft
kind: overview
---

## Two old questions {#two-questions}

In 1887 the philosopher Jacob Gould Schurman pointed at a hole in Darwin's theory. Survival of the fittest, he said, does not explain the *arrival* of the fittest ([history](https://ncse.ngo/whence-arrival-fittest)). Selection picks from what is already there. Something else has to put the winner on the table.

A language model has the same hole. Ask it the same thing a thousand times and it writes many different answers. Training can teach it to favor the good ones. But an answer it never writes can't be favored. So where would a new one come from?

Now suppose a new idea does arrive. Who notices? In one experiment, 142 experts scored 150 research proposals. The more novel a proposal was, the worse it tended to score :cite[boudreau2016]. Machine judges can fail the other way: in one test, the research ideas an AI judge called most novel tended to have *less* impact later :cite[jiang2026hindsight].

So a good new idea has two doors to get through. It has to **arrive**, and it has to be **recognized**. This paper watches both doors in a place where the answer can be checked.

## Why recipes {#recipes}

To make a ceramic, you mix powders and heat them until they become something new. The recipe says which powders, how hot and how long. There is no general theory that tells you the right one, so chemists usually start from a recipe that worked for a similar compound :cite[he2023precursor].

That makes recipes a good place to study ideas.

- **A recipe can be new.** The same compound can be made from different powders.
- **A recipe can be better.** Fire it, then measure how much of what comes out is the compound you wanted. We call that share its **purity**.
- **The furnace hasn't read the papers.** It doesn't care which recipe is popular.

A robot lab ran this test for us. It made 35 compounds two ways: from the powders the literature uses, and from powders picked by a calculation :cite[chen2024astral]. So for each compound we have an expected recipe, an unexpected one, and a furnace's verdict on both.

| BaLiBO₃ | powders | purity |
|---|---|---|
| expected | Li₂CO₃ + B₂O₃ + BaO | 32% |
| unexpected | LiBO₂ + BaO | 77% |

The change looks small. Instead of adding lithium and boron separately, the robot started from LiBO₂, a powder where the two are already joined.

## The paper in one picture {#picture}

We took a language model, Qwen3-8B, before any training of ours, and asked it for each compound's recipe 1,024 times. Did it ever write the robot's powders?

::fig{name="pairs" caption="35 compounds, one dot each. Above the dashed line, the robot's powders gave the purer product. Blue dots: the model wrote the robot's powders at least once in 1,024 tries. Open red dots: it never did. Each purity is the best one that recipe reached in the robot lab."}

Look above the line, where the unexpected recipe won. It won clearly, by 10 points or more, for :f[d-pairs.clear] compounds. The model wrote :f[d-pairs.clear_written] of those recipes. The other :f[d-pairs.clear_unwritten] never arrived. They are good ideas, tested in a furnace, that the model did not have once in a thousand tries.

Now look below the line. For :f[d-pairs.worse] compounds the expected recipe was clearly better. **Unexpected is not the same as good.** That is why we need the furnace, and why copying the robot is not our goal.

## What was missing {#missing}

In all, :f[p22d.unseen] of the 35 robot recipes never arrived. We asked what each one lacked.

For :f[p23a.blocked], the answer was a single powder: one ingredient the model never suggested for that compound. It was KPO₃ seven times, LiPO₃ seven times, Li₂TiO₃ twice and KNbO₃ once.

The model had usually met that powder. In :f[p23a.elsewhere] cases it writes the missing ingredient in recipes for *other* compounds. It had the piece. It never brought it to this place.

So we brought it. We offered the model powders taken from its own recipes for other compounds, and it wrote :f[d-offer.own] robot recipes.

That does not mean it secretly knew the answer. It keeps almost any powder it is handed: :f[d-offer.keep_missing] of the time for the missing one, :f[d-offer.keep_other] for the rest. The offer did the work.

:::eli5
A cook knows saffron. He uses it in rice. He has never put it in pancakes, so praising his best pancakes will never make saffron appear. Put the saffron next to the pancake pan, and sometimes he writes the recipe the expert would have written. But he would have used almost anything you put there.
:::

## The question we test {#question}

The big question is the one in the title. Here is the piece of it we can answer:

**When a better recipe needs a familiar ingredient in an unfamiliar place, what puts it on the page? And can anything short of a furnace tell that it is good?**

**Arrival.** We compare five ways a new recipe might show up: rewarding the model's own answers (RL), training it on its own best answers (SFT), training it on the literature (SFT), letting it edit and recombine recipes, and handing it ingredients from elsewhere.

**Recognition.** We built three judges that score a recipe without a furnace. Then we asked whether they prefer the recipe the furnace preferred.

The short version: training the model on its own answers brought in no new recipes that we could detect. Ingredients from elsewhere did. And none of our three judges could reliably tell which recipe was better.

:::rigorous
For a compound $x$, let $p_x(r)$ be the probability that the model writes a recipe with precursor set $r$. A set has **arrived** if it appears in $n = 1{,}024$ samples. If it never appears, $p_x(r)$ is below about $3/n \approx 0.3\%$ with 95% confidence, which is rare but not impossible. A judge $J$ **recognizes** the better recipe of a pair if $J(r_1) > J(r_2)$ whenever the measured purity of $r_1$ is higher. "New" here always means new to the model, never new to the world.
:::

## What we are not claiming {#not-claiming}

- **Not that the robot's recipe is the right answer.** The robot data checks our claims. It was never a training target.
- **Not that the lab settles everything.** This is one lab, 35 compounds, and one way of firing: 8 hours in air. A recipe that lost here might win with a longer firing.
- **Not that our recovered recipes work better.** We recovered recipes the robot had already tested. Nobody fired them again.
- **Not that this holds for every model.** We used one 8-billion-parameter model.
