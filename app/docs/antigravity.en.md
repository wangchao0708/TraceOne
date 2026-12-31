# Gemini fingerprints on Antigravity

[简体中文](antigravity.md) · [Open TraceOne](https://traceone-model-check.nutmeg-basil-6747.chatgpt.site/)

Select Antigravity at the upper left, send the 48-pair question to the Gemini route under test, and paste its complete answer. The browser uses Gemini-specific references, ranking and support thresholds. The sample carousel contains one recorded answer per Gemini route. “Degradation signal” compares the fingerprint with the route you select. A claim about capability loss requires a separate capability evaluation. [Exact prompt](../prompts/identity-pairs48-v1.txt) · [Web guide](site.en.md)

> **Current version** · The [R3.1 evaluation](review48.md) uses seven Gemini profiles with multiple efforts for four active models. The results below document earlier Low and archival releases.

## Gemini Helium · Four-model blind test

**70/80 correct (87.5%)**, including **18/20 Helium**. After freezing the model, references and prompt, we scheduled 20 independent calls per route with the official Antigravity CLI 1.6.4. Each call used Low, a fresh directory and session, one 48-pair question and no output schema. We checked the route reported at session initialization. This tests the requested route in the CLI. It cannot attest to the server weights, other thinking levels or identical behavior in the desktop app. Flash-Lite, Flash and Argon were absent from this CLI roster and retain archived support.

| Requested model | Previous correct | Current correct | Wrong label | Unknown | Failed |
| --- | ---: | ---: | ---: | ---: | ---: |
| Gemini Helium | Unlisted | 18/20 | 0 | 0 | 2 |
| Gemini 4 Hydrogen | 19/20 | 19/20 | 0 | 0 | 1 |
| Gemini 4 Neon | 18/20 | 18/20 | 0 | 0 | 2 |
| Gemini 4 Carbon | 13/20 | 15/20 | 4 | 1 | 0 |

Of 5 CLI failures before a response, 2 were rejected effort selections and 3 were eligibility check failures. Among returned answers, the scorer got 70/75 correct overall and 18/18 on Helium. No complete normalized response matched a training reference.

We counted all attempts, with no retries. The pre-set criterion for regular support was at least 18/20 Helium and no net loss on the three existing routes combined. On those three, the same 60 replies yielded 50/60 previously and 52/60 now. The previous six-route scorer had never seen Helium. It accepted 4/20 Helium attempts as another model and returned unknown on 14/20. The new scorer labeled 0/60 existing-route replies as Helium. All 75 returned answers met the 48-pair format.

All four wrong labels were Carbon responses classified as Argon. One additional Carbon response returned unknown. The website reports an inconclusive consistency check when these two models disagree. The blind test still counts all four as wrong labels.

CLI medians across 75 completed calls were 13,294 input tokens including context, 1,806 output tokens and 17.2 seconds. The local classifier uses no extra model calls. Each route has only 20 trials. A mismatch by itself cannot establish a loss of reasoning ability.

[All attempts](../data/public/confirmation-helium-v1.jsonl) · [Frozen parameters and audit](../config/release-antigravity-helium-v1.json) · [Normalized development rows](../data/public/development-helium-v1.jsonl)

### What changed

- The new reference bank adds 39 Helium and 8 each from Hydrogen, Neon and Carbon to the 358 TraceAGY references. One of 64 development attempts failed before returning a response and was excluded from fitting. The 80 scheduled test calls were separate.
- A logistic classifier trained on 421 Gemini and 847 Codex development references can reject a response before ranking. TraceAGY’s kernel and brand-likelihood ranker then checks support. The sparse joint ranker can recover an unsupported answer only if its supported decision matches the first ranker's top choice. Scores measure model fit, not calibrated probabilities.
- During development we checked existing archives. The seven-route scorer got 116/120 on the older Gemini set and returned unknown on 30/30 Claude and 165/165 Codex answers. These are regression checks. They do not measure general rejection of unseen models.
- The archived six-route parameters and original Carbon holdout remain available. Use `--without-helium` for the original six routes or `--strict-holdout` for the archived five-route Carbon experiment.

## Archived confirmation on six routes

TraceOne replayed the 120 confirmation responses supplied by TraceAGY, 20 per requested route. The released scorer identified 115 correctly (95.8%), assigned three to another route and returned unknown twice. The labels refer to the requested route. Hydrogen, Carbon and Neon references use the Low thinking setting.

| Requested route | Correct | Other outcomes |
| --- | ---: | --- |
| Gemini 3.5 Flash-Lite | 19/20 | 1 unknown |
| Gemini 3.8 Flash | 20/20 | — |
| Gemini 4 Hydrogen | 19/20 | 1 assigned to Neon |
| Gemini 4 Carbon | 19/20 | 1 unknown |
| Gemini 4 Neon | 20/20 | — |
| Gemini 4 Argon | 18/20 | 2 assigned to Carbon |

None of the 120 final confirmation responses shared an entire normalized sequence of numbers and brands with the 358 training references. All 120 earlier RC1 confirmation responses were incorporated into development of the final reference bank. The public replay omits session IDs and collection times. It supports reproducing individual verdicts. Independent verification of request timing and served weights would require additional records. [Final confirmation replay](../data/public/confirmation-pairs48-gemini-v1.jsonl) · [Release manifest](../config/release-antigravity-gemini-v1.json)

## Earlier six-route rejection checks

- All 30 Claude responses returned unknown, 15 each from Sonnet 5.5 and Opus 5.5. The scorer rejected all 29 usable responses. One response returned unknown during parsing. This set was also checked during evaluation of the earlier candidate.
- A separate five-route scorer excluded Carbon from fitting, references and threshold calibration. It still accepted 17/20 Carbon responses as enrolled routes. Among the five enrolled routes it identified 99/100 correctly. Closely related, unenrolled Gemini routes remain a difficult case.
- Select the platform where the answer was generated. In a cross-platform replay with the same prompt, the Codex scorer accepted 6 of the 120 Gemini responses. The chosen platform determines which reference bank the site uses. [Public Claude replay](../data/public/ood-antigravity-pairs48-gemini-v1.jsonl)

## Offline replay

From the repository root, run `cd app` first. Use Node.js 22 or newer. The first replays the confirmation and rejection data. The second identifies a locally saved Gemini response.

```sh
node scripts/test_antigravity.mjs
node scripts/identify_antigravity.mjs answer.json
```

To refit locally, use Python 3.12, NumPy 1.26.4, scikit-learn 1.4.2 and a trusted local checkout of [TraceAGY at d5de777](https://github.com/wangchao0708/Trace_AGY/tree/d5de777dc017bb74a41ca6baf47b4da3095617c9). This runs its training code. Use a fresh output path. Floating-point results may differ across systems.

```sh
python scripts/refit_antigravity.py --traceagy ../../Trace_AGY --output gemini-refit.json
```

We thank TraceAGY for publishing its six-route Gemini reference bank, fitted parameters and individual confirmation responses, which made it possible to check every verdict during this integration. Numerical fingerprinting builds on xqy2006’s ModelTrace. The brand tasks draw on Tapan Parikh’s work on naming and recommendation preferences. [TraceAGY](https://github.com/wangchao0708/Trace_AGY) · [ModelTrace](https://github.com/xqy2006/ModelTrace) · [Parikh’s paper](https://arxiv.org/abs/2610.28272v1) · [Licensing and attribution](../third_party/NOTICE.md)
