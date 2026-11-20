---
title: "How the research was run"
part: Methods
order: 70
summary: "Predictions committed before data, instruments tested before results, exploratory work labeled, stopping rules obeyed, and failed predictions reported in the words they were registered in."
status: ready
kind: concept
---

## Predictions before data {#prereg}

:::eli5
Before each experiment, we wrote down what we expected to see and saved it where it could not be quietly changed. Only then did we look at the results. That way, we can't fool ourselves by deciding afterwards what we "meant" to test.
:::

:::rigorous
Each phase from 17 on has a pre-registration file (`docs/phases/PHASE*_PREREG.md`) committed to git before any analysis it governs. Every analysis script checks that the registration's file version is committed before it computes a registered number, and every results file records the registration commit (`prereg_commit`). Results are tagged **[C]** when confirmatory (registered) and **[E]** when exploratory (decided after the commit). An [E] result can motivate the next registration, as Phase 19's exploratory reach check became P-20-3, but it never counts as a confirmation.
:::

## Failed predictions are reported as failed {#failed}

:::intuition
A research record that contains only successes is not believable. These failed as registered and are reported that way:
:::

:::rigorous
- **The hardening probe** (finding 9): making the model's variation matter to the score was predicted to raise reward capacity. It did not, and it falsified the diagnosis behind it.
- **The ranker's ASTRAL gate** (finding 19): failed its registered bar.
- **E3 against E3c** (finding 31): the rarity filter was predicted to add recipes. It added nothing measurable.
- **"RL is written in the last quarter of the network"** (Phase 19, P-19E-2): failed for both RL steps.
:::

## Instruments are tested before results {#instruments}

:::rigorous
- **Calibration checks.** The sample-based probability estimator behind three Phase 17 results was checked against its own tail before publication, failed, and the headline was withdrawn ([an instrument we withdrew](/mira/experiments/design/#withdrawn)).
- **Structural checks.** The comparator's first ASTRAL score looked informative until we noticed that a judge that always prefers "predicted" scores perfectly on that metric (finding 23).
- **Training gates.** Since Phase 20, every SFT run must pass a masking test, a memory test and a tokens-per-example check ([the bug](/mira/methods/bug/#gates)).
:::

## Stopping rules are obeyed {#stopping}

:::rigorous
- Phase 13's comparator did not clear its gate, so Phase 14, which would have trained on it, was not launched.
- Phase 12 was read once, at its registered checkpoint 300, and not resumed toward 600, so that one registered read could not become two reads with the chance to pick the better.
- Phase 12 used $\beta = 0$ after the KL estimator blew up, instead of patching the estimator mid-run: one change, made between runs, recorded with its reason.
:::

## New files only {#files}

:::rigorous
Results files are never overwritten; reruns write new files. The rule exists because one overwrite happened: a rebuild replaced a tracked ASTRAL sample file in October 2026 and had to be restored from git. Long jobs run in `tmux`, log to file, and send a phone notification when they finish or fail. Pre-registrations and results are committed by hand.
:::

:::chain
The clearest test of these habits is [the 1,024-token bug](/mira/methods/bug/): how it hid, what it broke, and what now catches it.
:::
