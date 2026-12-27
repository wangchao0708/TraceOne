# Current Codex profile

The default website now uses the frozen [48-pair profile](pairs48.md). The 315-number profile described below remains available as a historical option.


## v0.5.0 current extension and independent confirmation

The default profile adds GPT-6.2 Sol and Astra while retaining the original question and
315 requested integers. Fresh confirmation matched 129/150; the two new routes scored
15/15 and 14/15. The new-route gate passed. The original eight scored 100/120;
the all-ten-route gate failed, with 6.1 Sol at 1/15 and unreliable under current conditions.
[Per-route results](../../.github/README_EN.md#historical-v050-315-number-confirmation-for-new-routes) · [Anonymous replay](../data/public/confirmation-gpt62-v1.jsonl) · [Manifest](../config/release-v0.5.0.json)

### Extension of ModelTrace

xqy2006's excellent ModelTrace work remains the direct foundation, including marginal
Hellinger features, ordered blocks, and reference data. See [reuse boundaries](../third_party/NOTICE.md).
The v0.4.1 eight-route decision is retained as the baseline. New labels are checked only
when the baseline selects Astra or 6.1 Sol, with narrower allowed parents per new label.
A ten-class ridge combines existing bank features, 355 frequency features, 188 repetition/order
features, and 360 ones/tens/hundreds one-hot features from the first 12 existing choices.
It requests no extra numbers or questions. The additional runtime asset is approximately 0.53 MB.

Acceptance requires a unique ranking, an allowed baseline label, and joint empirical support.
The statistic is the maximum standardized local distance, two smoothed negative frequency
log-likelihoods, negative ranking margin, and conflict with a baseline Astra margin, clipped
below at zero. The support-distance field on this path is this joint statistic. Its empirical
rank p-value is not an identity probability or a guaranteed conformal coverage statement.
A failed extension check returns the baseline result, which may already name a model.
This does not guarantee rejection of all out-of-domain models.

Published artifacts include runtime parameters, the complete anonymous confirmation replay,
and aggregate evidence. Raw private collection logs are excluded. Release decisions and
cross-language results can be replayed; fully recollecting training data requires your own Codex account.

From the repository root, run `cd app` before using the commands below.

```text
python3 scripts/verify_release.py config/release-v0.5.0.json
PYTHONPATH=src python3 -m unittest discover -s tests -p test_gpt62_release.py -v
node scripts/test_gpt62_classifier.mjs
```

### Separation, failed trials, and limits

The final fit uses 1114 usable development responses. Seven inspected cohorts include the
first two failed confirmations; they are now development data, not independent validation.
The first trial scored Sol/Astra 12/15 and 14/15. The second scored 12/15 and 13/15 and lost
two previously correct Astra responses. Both failed. Whole-cohort held-out predictions
normalized support features, followed by 80 fresh calibration calls, 40 per new route.
Only 38 and 40 calibration proposals met the ranking and allowed-parent conditions;
all calls remain in the collection denominator. The final asset was frozen before 150
new confirmation calls, with no intermediate label-based tuning or replacement of failed calls.
Collector and implementation hashes were recorded at freeze time.

The frozen new-route gate requires each new route >=14/15 and no old-route correct-to-wrong
changes; the all-route gate requires all ten >=14/15. Only the former passed. The observed
6.1 Sol fingerprint drift does not establish substituted weights, aliasing, or degradation.
Labels are requested routes. Python/browser parity covers the same 150 responses and boundary cases.

Registered reference controls had 43/191 named decisions for both baseline and extension;
uniform synthetic controls had 9/768 for both, with no newly named decisions. Some controls
already misaccepted by the baseline changed to new labels, so unchanged coverage does not mean
no new-label false positives. These inspected controls are not independent real-API OOD evidence.
Bounded syntax recovery preserves format warnings and usable-number counts, never evaluates
expressions, joins digits, or fabricates values.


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

[Per-model results](../../.github/README_EN.md#v041-per-model-blind-confirmation) · [Public replay samples](../data/public/confirmation-bounded-repairs-v1.jsonl) · [Frozen manifest](../config/release-v0.4.1.json)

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
