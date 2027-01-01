# Third-party notice

TraceOne includes and adapts the ModelTrace feature extractor, reference bank,
and reference corpus from commit `3f0dd2f4b451ad424f3b165a108a468efe4d4d81`.

The seven-route release additionally incorporates ModelTrace's updated 16-model
reference corpus and bank from commit
`55a2e4a55170423b484d701e9a82ab62b268c811`. Both pinned snapshots remain
in this repository so the historical five-route result can still be audited.

- Source: https://github.com/xqy2006/ModelTrace
- Copyright: 2026 xqy2006
- License: MIT; see `ModelTrace-LICENSE`

ModelTrace is not merely a comparator: it is the direct intellectual and
implementation foundation of TraceOne. We gratefully recognize the originality,
clarity, reproducibility, and generosity of xqy2006's open-source contribution.

TraceOne's guard layer, one-response protocol, grouped evaluation, provenance
capture, and paired degradation test are separate additions. The inclusion of
ModelTrace data does not make the two projects' published metrics directly
comparable.

## 48-pair brand task

The 48-pair probe adapts brand categories from Table 2 of Tapan Parikh's
[How Language Models Learn Taste: Brand Preference in LLMs](https://arxiv.org/abs/2610.28272v1) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)).
TraceOne selects and reorders a subset of the categories, adds numeric ranges, and extends naming and recommendation with value and specialist tasks. TraceOne collected the Codex 48-pair references and responses and fitted the Codex scorer.

## Antigravity Gemini profile

The six-route archive uses the Gemini scorer, fitted model and archived public responses from TraceAGY v0.1.0, commit `d5de777dc017bb74a41ca6baf47b4da3095617c9`. TraceOne adapts the scorer for its shared frontend, local replay and platform selection. The numeric and brand prompt is shared with Codex. Copyright (c) 2026 TraceOne contributors. TraceAGY’s MIT copyright and permission notice are identical to the included root license. [TraceAGY source](https://github.com/wangchao0708/Trace_AGY/tree/d5de777dc017bb74a41ca6baf47b4da3095617c9) · [MIT license](../../LICENSE) · [Gemini results](../docs/antigravity.en.md)


The seven-route Gemini extension uses TraceAGY’s 358 normalized references and training functions at the commit above. TraceOne adds its own Helium and control responses, fits new parameters and adds a platform check using Codex development references. We thank the TraceAGY contributors for publishing the code, parameters and per-response evidence that made this extension reproducible. The new measurements belong to TraceOne.

TraceOne R3.1 adds 81 Gemini development answers collected at multiple reasoning levels, adjusts the brand/number kernel weights, and introduces additional number checks and a Carbon/Argon contrast. The seven-model Gemini reference now has 502 examples. The new Antigravity CLI confirmation records and the paired rejection checks are TraceOne experiments. No Claude response is used to train the R3.1 detector. R3.1 preserves the previous support floors across all Gemini labels. See the [R3.1 evaluation](../docs/review48.md).

[TraceOne R4.3](../docs/open48.md) retains that earlier branch and uses 265
additional TraceOne development replies to fit the expanded 767-example
branch and its verification layer. The base refit uses the same pinned
TraceAGY trainer. The new thresholds, panel C and model-exclusion results
are TraceOne work. Claude replies are controls only.
