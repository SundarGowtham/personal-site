---
title: "The 1,024-token bug"
part: Methods
order: 71
summary: "From May to November 2026, every SFT model trained on reasoning traces saw only the prompt and the start of its reasoning, never an answer. How it hid, what it broke, what it did not, and the gates that now catch it."
status: ready
kind: concept
---

## What happened {#what}

:::eli5-context
Every SFT result in this project rested on one assumption: that the model was trained on whole examples. On 2026-11-16 we found it was not.
:::

:::eli5
Imagine teaching someone to cook by showing them recipe cards, but a photocopier cuts every card off after the first few lines. They read the title and the first steps, and never the end where the dish comes together. They would still learn something, just not what we thought we were teaching. That is what happened to every SFT model here.
:::

:::rigorous
`experiments/sft.py` passed `max_length=1024` to TRL's SFT trainer, which truncates from the end (`truncation_mode=keep_start`). The value was set on 2026-05-17 from an audit of an early dataset with no reasoning traces, whose 99th-percentile length was 858 tokens. Every later dataset has `<think>` traces: median lengths of 4,825 tokens (Corpus SFT), 5,468 (RS-SFT) and 5,843 (E3, E3c), and a maximum of 14,648. So each run trained on the prompt plus the first ~550 (Corpus SFT) or ~180 (RS-SFT, E3, E3c) reasoning tokens. The loss also covered the prompt, about 82% of all trained tokens for RS-SFT, E3 and E3c. 0 of 1,217 Corpus SFT examples, 0 of 283 RS-SFT examples and 2 of 505 E3/E3c examples reached their answer.
:::

::fig{name="truncation" layer="figure" caption="One median training example per dataset. Red: what the old trainer kept and put in the loss. Switch to 'After the fix' for the corrected loss."}

:::formula
$$
\begin{gathered}
\underbrace{\frac{\text{prompt tokens}}{1{,}024}}_{\text{share of the loss spent on the prompt}} \approx \frac{847}{1{,}024} \approx 0.8 \qquad\text{(RS-SFT median example)}\\[8pt]
\underbrace{1{,}024 - 847}_{\text{reasoning tokens kept}} \approx 180 \;\ll\; \underbrace{4{,}621}_{\text{assistant tokens in the example}}
\end{gathered}
$$
:::

## Why it hid {#why}

:::intuition
Three things kept it quiet for six months.

1. **A stale comment.** The 1,024 was right for the data it was chosen for, and the comment explaining it stayed true about that data. Nobody re-audited it when reasoning traces made the examples five times longer.
2. **A silent trainer.** TRL truncates without warning, and its default `max_length` is also 1,024, so the setting looked ordinary.
3. **Plausible results.** The loss went down, the models still produced parseable JSON, and their recipes changed in interesting ways. Every symptom had a story.
:::

## What it broke, and what it did not {#impact}

:::rigorous
**Affected:** every claim about what SFT does (findings 1–5, 9–16, 18, 24–26, 28, 31, 32, 34, and Phase 18 and 19 steps S1–S4), and every RL run that started from a truncated SFT model (findings 1, 2, 4–7, 11, 12, 16, 20–22, 24–26, 28, 30, 33, 34 and steps S5–S7).

**Unaffected:** RL itself was not truncated (TRL's GRPO trainer has no prompt cap, and its completion cap of 8,192 equals the sampling cap). The self-generated SFT data are fine. Findings 8, 17, 19, 23, 27 and 29, about the validator, the comparator, the KL reference and the external lab data, use no truncated model and stand as they are ([the lab audit](/mira/audit/lab/)).
:::

:::results-eli5
Everything the judges taught us still holds, because the judges never touched the cut-off models. Everything about what SFT does, and every comparison between SFT and RL, has to be measured again.
:::

## A second issue, found in the same audit {#temperature}

:::rigorous
Seven ASTRAL sample sets (Base, Corpus SFT, GDPO-300, RS-SFT, format-only SFT, Phase 12 at step 300 and E1 at step 300) were drawn with Hugging Face generation at temperature 1.0; every other ASTRAL set came from vLLM at 0.9. Comparisons inside either group are consistent. Comparisons that cross them (findings 30, 31's hit comparison, 33, 34's Price and reachability checks, Phase 18A and 18E) are listed in docs/phases/PHASE20_FINDINGS_AUDIT.md, and Phase 20 resamples four of the temperature-1.0 models at 0.9 to recompute them.
:::

## The gates that now catch it {#gates}

:::rigorous
- **Gate T (masking).** For every row of every training and validation file, the tokens in the loss must equal the assistant turn exactly: nothing from the prompt, nothing cut. It runs as a regression test (`tests/test_sft_masking.py`). It passed for all four datasets on 2026-11-17, after one recorded decision about two capped completions (below).
- **Gate M (memory).** One optimizer step on each dataset's single longest example must fit in memory, with no truncation and no dropped examples. Peak memory was 12.1 GiB for RS-SFT, E3 and E3c, and 14.3 GiB for Corpus SFT's 14,648-token example, on a 32 GiB RTX 5090.
- **Gate R (after each run).** The trainer's logged tokens per example must be within 5% of the dataset's mean full length, prompt included; this is the check that would have caught the bug on day one. And 64 completions on 8 held-out targets must parse at least 70% of the time.

All three corrected SFT models passed Gate R. Logged tokens per example matched the dataset's mean full length to within :f[gate-r.rssft_diff] (`sft-rssft-full`), :f[gate-r.e3_diff] (`sft-e3-full`) and :f[gate-r.e3c_diff] (`sft-e3c-full`), where the truncated runs had trained on 1,024 tokens of examples five times longer. Their parse rates were :f[gate-r.rssft_parse], :f[gate-r.e3_parse] and :f[gate-r.e3c_parse].
:::

:::intuition
Each gate tests the thing that failed, not a proxy for it. Gate T compares the exact tokens in the loss to the exact tokens we meant to train on. Gate R compares what the trainer says it saw to what the data contains.
:::

:::meaning
The bug did not change the judge results, and it may or may not change the SFT story. What it changed for certain is what the project is allowed to claim until Phase 20 reports, which is why every SFT number on this site is a pending block.
:::

:::other
**Two capped completions.** Gate T's first run failed on 4 rows: the same two completions (CaFe₃O(PO₄)₃ and CsLuP₂O₇), each in both E3 and E3c. Each is a Base sample that hit the 8,192-token cap without closing `</think>`, so its JSON answer sits inside unfinished reasoning. Decision, recorded before any Phase 20 training: train on them as sampled, with no inserted end-of-turn token, because the model never stopped. They were neither dropped nor edited.
:::

:::chain
Back to [how the research was run](/mira/methods/how/). The registered reruns are on [the experiments page](/mira/experiments/design/).
:::
