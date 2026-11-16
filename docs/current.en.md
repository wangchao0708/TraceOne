# Current Codex profile

## v0.4.1 independent confirmation

The CLI and web share frozen parameters. The profile keeps one question requesting
315 integers and adds two checks after a v0.4.0 abstention. For a conforming grid,
it combines classifier scores, frequency evidence, local support and reference-bank
scores from inside and outside the enrolled routes. For three bounded JSON syntax
failures, it evaluates the remaining numbers only when the evidence agrees and
the support checks pass. It can restore one outer delimiter or skip one malformed
subtraction-like entry. The output retains the format warning.

The November 15, 2026 blind batch covered eight routes at 15 replies each.
v0.4.1 scored 116/120 and v0.4.0 scored 115/120 on those replies. One GPT-5.6 Luna
abstention became correct. The other 119 decisions agreed. All routes met the
preset 14/15 floor. Of the 120 replies, 68 strictly followed the prompt format
and 118 were analyzable by v0.4.0. The recovered reply had 314 usable values and
retained the format warning.

Both versions named 43/191 reference samples and 14/768 new uniform controls.
Each version named zero controls under each of the three deliberate malformations
applied to those uniform samples and 252 matched-length ModelTrace slices.
These related variants and reference samples measure stress-test behavior.
Real outside-API rejection remains unvalidated.

[Per-model results](../README_EN.md#v041-per-model-blind-confirmation) · [Public replay samples](../data/public/confirmation-bounded-repairs-v1.jsonl) · [Frozen manifest](../config/release-v0.4.1.json)

## v0.4.0 historical confirmation

[简体中文](current.md) | [English](current.en.md)

GPT-6.1 Terra joins the eight current public routes. The self-contained v0.3.0 question still requests nine rows of 35 integers in 1–355. Select Historical on the site or run `traceone identify answer.json --method optimized` for the v0.3.0 profile, which includes GPT-5.5.

## Independent confirmation

The frozen profile was evaluated on 120 new sessions, 15 per route. Collection used Codex subscription, CLI 0.167.0-alpha.4.1, Low reasoning, and no external schema. All 120 replies were analyzable and 73 met the strict output contract. There were no tool events or transport failures. Abstentions, invalid formats, and wrong labels count in the denominator. Labels identify requested routes.

- GPT-5.6 Luna 15/15, Terra 15/15, Sol 14/15.
- GPT-6 Astra 14/15, Sol 15/15, Luna 15/15.
- GPT-6.1 Sol 15/15, Terra 14/15.

The new profile matched 117/120 (97.5%), the frozen v0.3.0 matched 76/120, and the immediate experimental predecessor matched 116/120 on the same responses. Every current route passed the 14/15 floor and none fell below the published baseline. Two replies received `unknown`; one Terra reply was named GPT-6 Luna. The baseline did not include Terra. On the shared seven routes the comparison is 103/105 versus 76/105. The measured accuracy is specific to this sampling setup.

[Public responses](../data/public/confirmation-current-v1.jsonl) · [Evaluation](../data/confirmation-current-v1-evaluation.json) · [Frozen manifest](../config/release-v0.4.0.json)

## Method and scope

xqy2006's excellent ModelTrace project made numeric fingerprints reproducible through its reference bank, Hellinger marginal features, and ordered-block features. TraceOne builds on that contribution with frequency, order, repetition, calibrated support, and limited candidate rechecks. It abstains when evidence is weak. The site's degradation signal compares the selected route with the behavioral label; the separate canary evaluates capability change. [ModelTrace](https://github.com/xqy2006/ModelTrace) · [Reuse and license](../third_party/NOTICE.md)

The frozen profile accepted 43/191 upstream references repacked into nine rows and 2/192 uniform synthetic grids. The v0.3.0 classifier accepted 51/191 and 0/192. The bank already included the reference labels, and those responses came from different prompts. These diagnostics do not establish rejection rates for new providers, API wrappers, reasoning settings, or independently held-out models. [Stress results](../data/current-v1-stress.json)
