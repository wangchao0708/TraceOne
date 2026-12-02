# Gemini fingerprints on Antigravity

[简体中文](antigravity.md) · [Open TraceOne](https://traceone-model-check.nutmeg-basil-6747.chatgpt.site/)

Select Antigravity at the upper left, send the 48-pair question to the Gemini route under test, and paste its complete answer. The browser uses Gemini-specific references, ranking and support thresholds. The gallery contains one recorded answer per Gemini route. “Degradation signal” compares the fingerprint with the route you select. A claim about capability loss requires a separate capability evaluation. [Exact prompt](../prompts/identity-pairs48-v1.txt) · [Web guide](site.en.md)

## Archived confirmation on six routes

TraceOne replayed the 120 confirmation responses supplied by TraceAGY, 20 per requested route. The released scorer identified 115 correctly (95.8%), assigned three to another route and returned unknown twice. The labels refer to the requested route. Hydrogen, Carbon and Neon references use the Low thinking setting.

| Requested route | Correct | Other outcomes |
| --- | ---: | --- |
| Gemini 3.5 Flash-Lite | 19/20 | 1 unknown |
| Gemini 3.8 Flash | 20/20 | — |
| Gemini 4 Hydrogen · Low | 19/20 | 1 assigned to Neon · Low |
| Gemini 4 Carbon · Low | 19/20 | 1 unknown |
| Gemini 4 Neon · Low | 20/20 | — |
| Gemini 4 Argon · Orchestrator | 18/20 | 2 assigned to Carbon · Low |

None of the 120 final confirmation responses shared an entire normalized sequence of numbers and brands with the 358 training references. All 120 earlier RC1 confirmation responses were incorporated into development of the final reference bank. The public replay omits session IDs and collection times. It supports reproducing individual verdicts. Independent verification of request timing and served weights would require additional records. [Final confirmation replay](../data/public/confirmation-pairs48-gemini-v1.jsonl) · [Release manifest](../config/release-antigravity-gemini-v1.json)

## Open-set rejection

- All 30 Claude responses returned unknown, 15 each from Sonnet 5.5 and Opus 5.5. The scorer rejected all 29 usable responses. One response returned unknown during parsing. This set was also checked during evaluation of the earlier candidate.
- A separate five-route scorer excluded Carbon · Low from fitting, references and threshold calibration. It still accepted 17/20 Carbon responses as enrolled routes. Among the five enrolled routes it identified 99/100 correctly. Closely related, unenrolled Gemini routes remain a difficult case.
- Select the platform where the answer was generated. In a cross-platform replay with the same prompt, the Codex scorer accepted 6 of the 120 Gemini responses. The chosen platform determines which reference bank the site uses. [Public Claude replay](../data/public/ood-antigravity-pairs48-gemini-v1.jsonl)

## Offline replay

Run these commands at the repository root with Node.js 22 or newer. The first replays the confirmation and rejection data. The second identifies a locally saved Gemini response.

```sh
node scripts/test_antigravity.mjs
node scripts/identify_antigravity.mjs answer.json
```

We thank TraceAGY for publishing its six-route Gemini reference bank, fitted parameters and individual confirmation responses, which made it possible to check every verdict during this integration. Numerical fingerprinting builds on xqy2006’s ModelTrace. The brand tasks draw on Tapan Parikh’s work on naming and recommendation preferences. [TraceAGY](https://github.com/wangchao0708/Trace_AGY) · [ModelTrace](https://github.com/xqy2006/ModelTrace) · [Parikh’s paper](https://arxiv.org/abs/2610.28272v1) · [Licensing and attribution](../third_party/NOTICE.md)
