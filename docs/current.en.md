# v0.4.0 current Codex profile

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
