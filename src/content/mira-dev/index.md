---
title: "The Origins of New Chemical Synthesis in Language Models"
part: Draft
order: 1
summary: "And how would anyone recognize a good one that nobody expected?"
status: draft
kind: overview
---

## Prediction is easy. Making is hard {#prediction-vs-making}

AI models now predict new materials far faster than anyone can make them. Google DeepMind's GNoME model proposed 2.2 million new crystals and rated about 380,000 of them as the most stable.:cite[merchant2023gnome,deepmind2023gnome] <!-- n-ok: DeepMind's numbers -->

Making them, however, is another story. A-Lab, an autonomous robot lab at Berkeley, ran for 17 days straight and was only able to make 36 of the 57 compounds it tried:cite[szymanski2023alab,szymanski2026correction]: roughly at a rate of two a day. <!-- n-ok: A-Lab's numbers -->

Chemical Synthesis is now the major bottleneck.:cite[kononova2019] AI models have vastly sped up the prediction of new compounds, but can it also be used to augment the rate at which we find innovative new synthesis of said compounds?

## What is a recipe? {#what-is-a-recipe}

A recipe for a solid-state material usually consists of: which starting powders to mix and how hot to fire them. No general theory in chemical synthesis gives you a single correct answer -- the way Newton's equations tell you exactly where a ball will land. The very nature of chemical synthesis is also multi-answer: there is no "one" "correct" way to get the desired product. So chemists typically borrow a recipe that worked for something similar.:cite[he2023precursor] 

For instance, take $\mathrm{KNiPO_4}$ (potassium nickel phosphate), a compound studied for supercapacitors:cite[singh2023knipo4] and for its unusual magnetic properties.:cite[pages2022knipo4] Samsung's ASTRAL robot lab:cite[chen2024astral] manufactured it two ways: the conventional textbook recipe and also an unconventional, novel method from researchers. Both methods performed best at :f[knipo4.robot_temp] 

> Samsung's ASTRAL robot lab is an automated inorganic materials synthesis lab where researchers craft the synthesis and robots execute them

| | starting powders | $\mathrm{KNiPO_4}$ purity |
|---|---|---|
| The conventional textbook choice | $\mathrm{K_2CO_3}$ + $\mathrm{NH_4H_2PO_4}$ + $\mathrm{NiO}$ | :f[knipo4.textbook] |
| The researchers' choice | $\mathrm{KPO_3}$ + $\mathrm{NiO}$ | :f[knipo4.robot] |

The conventional textbook answer starts from 3 common powders (Potassium carbonate, Ammonium dihydrogen phosphate, Nickel oxide). The researchers from University of Michigan and Samsung, however, used methods based on thermodynamics and started with 2 powders by intentionally picking $\mathrm{KPO_3}$ which has potassium and phosphorus joined together. The robot carried it out, and the product came out almost 3x as pure.

The researcher's choice is far from obvious because in our dataset of 17,616 published recipes, $\mathrm{K_2CO_3}$ appears :f[corpus.k2co3] times and $\mathrm{KPO_3}$ does not appear at all. The researchers expected models trained on the literature to miss choices like this one.:cite[chen2024astral]

> Our primary dataset for training is the Kononova Dataset:cite[kononova2019] from UC Berkeley provided by Materials Project API:cite[jain2013mp]

Most open-source Language models have been trained on many volumes of chemistry and can write a whole synthesis in seconds. Could anyone of them have found the same solution as the researchers at ASTRAL Laboratory? To find out, we selected Qwen3-8B:cite[qwen3] as our choice of model.

We gave Qwen3-8B a total of :f[knipo4.tries] attempts to formulate this unique solution to $\mathrm{KNiPO_4}$, and curiously, Qwen3-8B does actually mention $\mathrm{KPO_3}$ exactly :f[knipo4.mentions] times in its thinking traces; however, it **never** once wrote $\mathrm{KPO_3}$ in its final answer as a starting powder. Why is this the case: where the unconventional choice comes up but never gets used?

## The Big Question {#central-question}

> Where do **_innovative_** syntheses come from? And if one did appear, how would anyone know it was indeed better?

To be able to understand how to bring about **innovativeness** in chemical synthesis, we must better define what are its components. 

Psychologist Dean Simonton, who studies creativity, scores any idea on three things: novelty, utility, and surprise :cite[simonton2012]. We borrow this concept of innovation as guidance during evaluation. 

By **INNOVATIVE** in chemical synthesis, we mean three things at once:

`INNOVATIVE = NEW x BETTER x SURPRISING`

| Criteria |  |
|---|---|
| **NEW** | nobody has published it for that compound, as far as we can find |
| **BETTER** | in the lab, more of the product is the compound you wanted |
| **SURPRISING** | the published recipes would not have pointed you to it |


**NEW** alone is noise. **BETTER** alone is just choosing well. **NEW** and **BETTER** without the **SURPRISE** is just the obvious next step.

The researchers' recipe for $\mathrm{KNiPO_4}$ qualifies for all three. Not only is it absent among our 17,616 conventional, published recipes, but it boosted the purity from :f[knipo4.textbook] to :f[knipo4.robot], and key powder, $\mathrm{KPO_3}$, also doesn't show up in those recipes even once.

The difficulty we had during this study in judging **innovativeness** is how to correctly check for **BETTER**? A computer can made to check for **NEW** and for **SURPRISING**, however, it cannot check for better: someone has to mix the powders and fire them. 


So asking whether a model can innovate is really asking two questions:

1. **Can it reach an innovation that people already found?** Here the lab has already spoken. ASTRAL made 35 compounds in both the conventional and researchers' new ways, and for :f[d-pairs.clear] of them the researchers' recipe came out clearly purer.
2. **Can it come up with one of its own?** A model can write a recipe that nobody has published. But until a lab makes it, that recipe is a candidate, not an innovation.

This paper measures the first. The second requires a furnace.

## Our Answer {#our-answer}

For one model and one kind of chemistry:

> New recipes came from changing what the model sees, not from rewarding what it already writes. And none of the automatic verifiers we built could reliably score which ones were **BETTER**.


## References {#references}

::bibliography
