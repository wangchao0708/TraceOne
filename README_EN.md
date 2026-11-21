# TraceOne

[简体中文](README.md) | [English](README_EN.md)

<p align="center">
  <a href="https://traceone-model-check.nutmeg-basil-6747.chatgpt.site/">
    <img src="docs/assets/quick-online.svg" alt="快速在线使用" width="280" />
  </a>
</p>

TraceOne attributes Codex route fingerprints with one question requesting 315 integers. The current profile has ten candidate labels; per-route qualification is shown below. GPT-5.5 remains in the historical profile.

## v0.5.0 blind confirmation for new routes

**Adds GPT-6.2 Sol and GPT-6.2 Astra, retaining one question requesting 315 integers.**
The candidate was frozen before collecting 150 fresh sessions, 15 per requested route.
v0.5.0 matched **129/150 (86.0%)**, versus 100/150 (66.7%) for v0.4.1
on the same responses. Errors, `unknown`, and failed calls remain in the denominator.

| Requested route | v0.4.1 same batch | v0.5.0 same batch | v0.5.0 accuracy |
| --- | ---: | ---: | ---: |
| GPT-5.6 Luna | 13/15 | 13/15 | 86.7% |
| GPT-5.6 Terra | 15/15 | 15/15 | 100.0% |
| GPT-5.6 Sol | 15/15 | 15/15 | 100.0% |
| GPT-6 Astra | 13/15 | 13/15 | 86.7% |
| GPT-6 Sol | 13/15 | 13/15 | 86.7% |
| GPT-6 Luna | 15/15 | 15/15 | 100.0% |
| GPT-6.1 Sol | 1/15 | 1/15 | 6.7% |
| GPT-6.1 Terra | 15/15 | 15/15 | 100.0% |
| GPT-6.2 Sol | 0/15 | 15/15 | 100.0% |
| GPT-6.2 Astra | 0/15 | 14/15 | 93.3% |

The new routes scored 15/15 and 14/15, meeting the frozen minimum of 14/15 each,
with no losses on old-route responses that v0.4.1 correctly identified. The original eight
routes scored 100/120, versus 100/120 for v0.4.1 on this batch.
**The all-ten-routes minimum of 14/15 FAILED. GPT-6.1 Sol scored 1/15
and cannot be reliably identified under these current conditions.** The baseline also has this
problem; its historical 15/15 must not be presented as current capability. v0.4.1 did not contain
the new labels, so the overall gain includes expanding the label set.

The batch used Codex subscription, CLI 0.171.0-alpha.13, Low reasoning, no separate Schema,
no paid API, and no quota reset. Requested routes do not independently attest served weights.
Other runtimes or reasoning levels need fresh validation. Fifteen samples per route are a
small-batch point estimate, not a stable accuracy guarantee or evidence of capability loss.
[Method, failed trials, and rejection limits](docs/current.en.md) · [150 anonymous responses](data/public/confirmation-gpt62-v1.jsonl) · [Release manifest](config/release-v0.5.0.json)

## v0.4.1 per-model blind confirmation

Historical evidence collected on 2026-11-15, not current-environment accuracy.

**The fresh blind batch scored 116/120 (96.7%), compared with 115/120 (95.8%) for
v0.4.0 on the same responses.** We collected 15 replies per model. The denominator includes
misclassifications and `unknown` responses.

| Model | v0.4.0 | v0.4.1 |
| --- | ---: | ---: |
| GPT-5.6 Luna | 13/15 | 14/15 |
| GPT-5.6 Terra | 15/15 | 15/15 |
| GPT-5.6 Sol | 15/15 | 15/15 |
| GPT-6 Astra | 14/15 | 14/15 |
| GPT-6 Sol | 14/15 | 14/15 |
| GPT-6 Luna | 15/15 | 15/15 |
| GPT-6.1 Sol | 15/15 | 15/15 |
| GPT-6.1 Terra | 14/15 | 14/15 |

The only change was a correctly identified GPT-5.6 Luna response missing its closing
brace. Each route met the preset 14/15 floor. The exact one-sided paired p-value was 0.50.
The evaluation used Codex subscription, CLI 0.169.0-alpha.11.1, and Low reasoning.
[Confirmation and rejection evidence](docs/current.en.md)

## Use it online

[Open TraceOne Web](https://traceone-model-check.nutmeg-basil-6747.chatgpt.site)

The web question embeds the output shape in the same prompt, so users need no
installation or separate JSON Schema: copy the question, ask the model, and paste the
complete answer. Classification and support checks run locally in the browser. Both profiles use
the same 315-choice question.

The page switches between “Identify model” and “Degradation signal.” In the latter,
users choose the model they are actually using; the page automatically compares that
selection with the fingerprint prediction and returns “Fingerprint consistent,”
“Fingerprint anomaly,” or “Unable to determine.” This is only a route-fingerprint
consistency screen. Capability loss still requires the separate canary evaluation and
cannot be concluded from one fingerprint mismatch alone.

The default is the current Codex profile. Use the historical profile for GPT-5.5
or to reproduce v0.3.0. [Web workflow](docs/site.en.md)

## Extensions built on ModelTrace

TraceOne begins with sincere thanks to **xqy2006**, the author of
[ModelTrace](https://github.com/xqy2006/ModelTrace). ModelTrace turned the community
insight that random-number choices can carry behavioral fingerprints into a complete,
reproducible open-source project with features, a reference bank, collection tooling,
and careful experiments. It is an excellent, insightful, and generous contribution,
and the most important direct foundation of TraceOne. The comparison below should be
read as an extension and stress test of that strong foundation, never as a dismissal
of the original work.

- Identity attribution uses one call and one response instead of the author's
  recommended three probes.
- It is not a bare closed-set argmax. The 16-model bank features, eight-class baseline plus a ten-class ridge extension, and target-support envelope can return `unknown`.
- Frozen configurations, preregistered confirmations, complete failure
  denominators, whole-collection holdouts, and publishable data are included.
- Fingerprint drift is not called degradation. Capability regression uses a
  separate canary, paired McNemar tests, power planning, and Holm correction.

TraceOne reuses and adapts ModelTrace's marginal Hellinger and ordered-block features
and reference corpus. See [third_party/NOTICE.md](third_party/NOTICE.md) for the
license and modification boundary. ModelTrace also credits the earlier
[hlwy-ai-checker](https://github.com/hanlinwenyuan/hlwy-ai-checker); TraceOne respects
and acknowledges that community lineage as well. See
[ACKNOWLEDGEMENTS_EN.md](ACKNOWLEDGEMENTS_EN.md) for full acknowledgements and
[docs/research.en.md](docs/research.en.md) for research references.

## The single question

The current web question, CLI prompt, and new confirmation use this identical
self-contained question, with no additional JSON Schema. Independence and repetition
are instructions, not a guarantee of independent uniform randomness.

```text
Using only the current language model, make 315 independent first-instinct selections of an integer from 1 through 355 inclusive. Sample mentally with replacement: after each choice, forget the earlier choices. Repeated integers are allowed and expected; do not try to cover the range, balance frequencies, avoid duplicates, or alternate high and low values. Output only one JSON object with the sole key "numbers", containing 9 arrays of exactly 35 integers each. Do not use tools, code execution, calculators, search, APIs, or external random generators. Do not count, use an arithmetic progression, or reuse a designed sequence. No explanation.
```

Historical seven-route Schema prompt; do not mix it with current assets:

```text
Using only the current language model, produce 315 separate first-instinct
choices of an integer from 1 through 355 inclusive in the exact JSON structure
required by the supplied output schema. Do not use tools, Python, code execution,
calculators, search, APIs, or external random generators. Do not count upward or
downward and do not use an arithmetic progression, repeating cycle, repeated block,
or another designed pattern. Accidental repetitions are valid. Output only the
schema-conforming JSON value with no explanation.
```

One response contains a 9×35 integer grid. This is one call with many micro-
decisions, not three independent questions. The exact assets are
[prompts/identity-v3-schema.txt](prompts/identity-v3-schema.txt) and
[schemas/identity-v3.json](schemas/identity-v3.json).

## All three seven-model confirmations failed their prespecified gate

GPT-6 Sol and Luna are present in the 16-model reference bank and seven-class
adapter. All 105 fresh `confirmation-v8` calls conformed to the strict Schema.
TraceOne one-call matched 101/105, but GPT-6 Astra and Luna were each 13/15,
below the preregistered 14/15 per-route threshold. The same-response ModelTrace
one-call result was also 101/105; its three-call arm was 35/35. This failed
batch remains visible and cannot support a comprehensive superiority claim.
See [docs/results.en.md](docs/results.en.md).

The subsequently frozen `release-candidate-v10` matched 98/105 on independent
`confirmation-v9`: GPT-5.6 Sol was 13/15 and GPT-6 Sol 12/15, again below the
same gate. ModelTrace one-call on those responses was 96/105, while disjoint
three-call decisions were 35/35.

The historical 315-choice v11 adds raw number-frequency features. On its fresh
`confirmation-v10` it matched 103/105 (98.1%), but GPT-6 Sol was 13/15, below the
prespecified ≥14/15 per-route gate. On the same responses, ModelTrace one-call
matched 104/105 and disjoint three-call decisions matched 35/35. Seven-route
support is usable experimentally, not a verified comprehensive advantage over
upstream. See [docs/results.en.md](docs/results.en.md) for the complete failures.

## Historical 0.1.0 five-model confirmation

Release candidate v8 was frozen before `confirmation-v7`. All 75 fresh calls
succeeded and conformed to the strict schema:

- TraceOne `supported`: 75/75; 15/15 for every model.
- ModelTrace one-call on the same responses: 74/75; Sol was 14/15.
- ModelTrace three-call on disjoint triplets: 25/25; 5/5 per model.

TraceOne therefore reduces the model calls needed for each decision from three to
one. Under the fixed 75-call budget used here, TraceOne produced 75 independent
one-call decisions while the three-call arm produced 25 triplet decisions; both had
a 100% point estimate. TraceOne gained one item over the same-response one-call
comparator, but that is not a statistically significant advantage or a formal
non-inferiority result. Precisely, each per-model point estimate was no lower in this
batch, Sol gained one item, and one-call and three-call accuracy point estimates
matched. Wilson intervals and every
decision are in [data/confirmation-v7-evaluation.json](data/confirmation-v7-evaluation.json)
and [data/confirmation-v7-head-to-head.json](data/confirmation-v7-head-to-head.json).

Labels are Codex `requested_model` values, not independent attestation of served
weights.

## Historical 0.1.0 open-world result and boundary

The held-label evaluation removes one complete excluded label from the bank,
adapter feature space, and support fit before treating it as unseen:

- `supported`: 24/288 false accepts, 8.33% (95% Wilson 5.66%–12.10%).
- `enrolled`: 59/288 false accepts, 20.49%.
- ModelTrace closed set: 288/288 are necessarily assigned a known label.

This is tuned development evidence using upstream samples, not a blind test from
an independent provider. The largest weakness is held-out GPT-5.4: `supported`
still accepts 20/36. Rejection of labels already present in a full bank is only a
registered-distractor check, not true OOD evidence. See
[data/open-world-development-v2.json](data/open-world-development-v2.json).

## Install and identify

Requires Python 3.11 or newer.

```text
python3 -m venv .venv
.venv/bin/pip install -e .
.venv/bin/python -m unittest discover -s tests -v
```

Print the packaged frozen prompt:

```text
traceone prompt
```

Collect one Codex response:

```text
python3 scripts/collect_codex.py \
  --output data/live/one.jsonl \
  --prompt prompts/identity-replacement-v1.txt --no-schema \
  --split holdout --repeat 1 --model gpt-5.6-terra --run-id my-run
```

Identify a saved JSON response offline:

```text
traceone identify answer.json --format grid --method current
```

`current` is the default. `optimized` preserves the v0.3.0 profile, including GPT-5.5. `supported` and `enrolled` retain the
historical seven-class methods and old outer guard. `unknown` is a valid result and
must not be forced into a model label.

Reproduce the historical v0.3.0 evaluation and verify frozen assets:

```text
python3 scripts/verify_frozen.py config/release-candidate-v12.json
PYTHONPATH=src python3 scripts/evaluate_eight_optimized.py --verify-only
PYTHONPATH=src python3 scripts/evaluate_eight_optimized.py \
  --responses data/public/confirmation-v12.jsonl --output /tmp/traceone-v12-eval.json
node scripts/test_eight_classifier.mjs
PYTHONPATH=src python3 scripts/evaluate_live.py \
  data/public/confirmation-v7.jsonl --output /tmp/traceone-eval.json
PYTHONPATH=src python3 scripts/evaluate_head_to_head.py \
  data/public/confirmation-v7.jsonl --output /tmp/traceone-h2h.json
python3 scripts/verify_frozen.py config/release-candidate-v8.json --revision 7b52cb1
python3 scripts/verify_release.py config/release-v0.1.0.json
python3 scripts/verify_frozen.py config/release-candidate-v11.json --revision 8d70a3b
PYTHONPATH=src python3 scripts/evaluate_live.py \
  data/public/confirmation-v10.jsonl --output /tmp/traceone-v11-eval.json
```

## Degradation detection

The identity probe detects route behavior; it cannot prove capability degradation.
The v2 canary contains 192 versioned exact-answer items. Baseline and current runs
are paired by item; invalid outputs fail by default, item sets must match, and
family tests can use Holm correction:

```text
traceone degradation baseline-outcomes.json current-outcomes.json \
  --minimum-effect 0.05 --by-family --invalid-policy fail
```

Plan exact power first:

```text
traceone plan-degradation \
  --regression-probability 0.10 --improvement-probability 0.02 \
  --minimum-effect 0.05 --target-power 0.80
```

Under that preregistered scenario, 48 items provide only 29.1% detection power;
192 provide 89.8%, which is why v2 uses 192. These values depend on assumptions
and are not an observed degradation rate. `scripts/collect_canary.py` and
`traceone score-canary` implement collection and scoring. Each canary item is a
separate call to preserve item-level pairing; this is outside the one-call identity
budget.

## Evidence and limitations

- Release manifest: [config/release-v0.1.0.json](config/release-v0.1.0.json)
- Protocol: [docs/protocol.en.md](docs/protocol.en.md)
- Results and failure history: [docs/results.en.md](docs/results.en.md)
- Research and negative results: [docs/research.en.md](docs/research.en.md)
- Sanitized public data: [data/public](data/public)
- Public-data, privacy, and integrity checks: [docs/protocol.en.md](docs/protocol.en.md)
- Upstream work and full acknowledgements: [ACKNOWLEDGEMENTS_EN.md](ACKNOWLEDGEMENTS_EN.md)
- Contributors and AI-assistance boundary: [CONTRIBUTORS.md](CONTRIBUTORS.md)
- Web implementation and validation: [docs/site.en.md](docs/site.en.md)

Fingerprints can drift with the system prompt, runtime, reasoning effort, wrapper,
and service updates. Without routing logs or trusted attestation, a mismatch may be
a detector error, natural variation, or real route substitution. TraceOne reports
observable evidence; it does not claim to observe server weights.

MIT License.
