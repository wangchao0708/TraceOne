<p align="center">
  <a href="https://traceone-model-check.nutmeg-basil-6747.chatgpt.site/?lang=en">
    <img src="../app/docs/assets/quick-online-pairs.svg?v=2#en" alt="Open TraceOne online" width="428" />
  </a>
</p>

# TraceOne

[简体中文](README.md) · [Gallery](https://traceone-model-check.nutmeg-basil-6747.chatgpt.site/pelican.html?lang=en) · [Guide](../app/docs/site.en.md) · [Source](../app)

**R4.3 · One prompt, 18 models.** Paste [48 number–brand pairs](../app/prompts/identity-pairs48-v1.txt) to compare 11 GPT and 7 Gemini profiles locally in your browser. Weak evidence returns `unknown`.

| Gemini · Independent panel C | R3.1 | R4.3 |
| --- | ---: | ---: |
| Correct ID | 72/80 (90%) | **74/80 (92.5%)** |
| Valid rejections | 31/80 (38.75%) | **64/80 (80%)** |
| False accepts | 48/80 (60%) | **15/80 (18.75%)** |

Each of four Gemini models contributed 20 replies. Identification uses the full bank. Rejection uses a refit without the tested model. One out-of-range reply earned no credit in either test. **The 18-model score of 294/305 is historical replay.**

<details>
<summary><strong>R4.3 independent test · Identification and rejection by model</strong></summary>

We [froze the rules and request order](../app/open48/protocol.json) before collecting [80 fresh panel C replies](../app/data/public/confirmation-open48.jsonl) in separate Antigravity sessions. Both tests use the same replies. Each cell shows R3.1 → R4.3 with the R4.3 percentage.

| Gemini | Correct ID ↑ | Valid rejections ↑ | False accepts ↓ |
| --- | ---: | ---: | ---: |
| Carbon | 16/20 → 18/20 (90%) | 10/20 → 16/20 (80%) | 10/20 → 4/20 (20%) |
| Hydrogen | 17/20 → 16/20 (80%) | 7/20 → 15/20 (75%) | 12/20 → 4/20 (20%) |
| Neon | 19/20 → 20/20 (100%) | 0/20 → 16/20 (80%) | 20/20 → 4/20 (20%) |
| Helium | 20/20 → 20/20 (100%) | 14/20 → 17/20 (85%) | 6/20 → 3/20 (15%) |
| **Total** | 72/80 → 74/80 (92.5%) | 31/80 → 64/80 (80%) | 48/80 → 15/80 (18.75%) |

Neon and Helium each scored 20/20. Hydrogen lost one correct identification. R4.3 produced 74 correct labels, three wrong labels and two unknowns. One Hydrogen Medium reply was out of range at position 35. It stayed in the denominator and earned no identification or rejection credit.

On these replies R4.0 had 73/80 correct and 19/80 false accepts. R4.2 had 72/80 and 15/80, respectively. R4.3 matched R4.2 on false accepts and gained two correct identifications. With just 20 calls per model, results may differ on future models.

[Effort, tokens and trade-offs](../app/docs/open48.md) · [Paired decisions](../app/data/public/predictions-open48.jsonl) · [Full results](../app/config/release-open48.json)

</details>

<details>
<summary><strong>R4.3 historical replay · Original 80, A, B and archived Low</strong></summary>

We saw these results before selecting R4.3. The replies stayed out of parameter fitting. Each row shows R3.1 → R4.3 on an earlier set.

| Replay | Correct ID | Valid rejections | False accepts |
| --- | ---: | ---: | ---: |
| Original 80 | 67/80 → 70/80 | 19/80 → 63/80 | 61/80 → 17/80 |
| A | 70/80 → 71/80 | 27/80 → 66/80 | 53/80 → 14/80 |
| B | 64/80 → 71/80 | 24/80 → 67/80 | 56/80 → 13/80 |
| Archived Low | 133/140 → 133/140 | 59/135 → 98/135 | 76/135 → 37/135 |

[Panel A](../app/data/public/replay-open48-a.jsonl) used two subscriptions. In the first 60 calls, correct identifications went from 54 to 55 and false accepts from 38 to 10. In the last 20, both versions got 16 correct and false accepts fell from 15 to 4. The model and effort mixes differed. [Panel B](../app/data/public/replay-open48-b.jsonl) originally tested R4.2 independently. All these sets remain separate from C.

The Low archive contains 140 attempts and 135 replies. With Argon excluded, 19/20 still received a known label. None of the 150 historical Claude replies received a label. There were 134 valid rejections, 16 invalid replies and one additional failed call. Claude appears in the [pelican gallery](https://traceone-model-check.nutmeg-basil-6747.chatgpt.site/pelican.html?lang=en#claude) and stays outside the identification bank.

</details>

Special thanks to [xqy2006 and ModelTrace](https://github.com/xqy2006/ModelTrace) for making number preferences, feature code and reference data reproducible together. A behavioral match cannot establish identity or a drop in capability.

<details>
<summary><strong>Earlier versions · R3.1 blind test at the time of release (96 calls)</strong></summary>

**Gemini identification rose from 51/80 to 67/80 (63.75% → 83.75%).** All 51 previous matches were retained. R3.1 gained 16 correct decisions, gave 9 wrong labels and abstained 4 times. **Both versions rejected all 15 usable Claude responses.** One disqualified attempt brings the rate over all requests to 15/16.

We froze both scorers and the attempt order before collection. We used the same 48-pair prompt in new Antigravity CLI 1.6.7 sessions. Both versions scored the same answers. The two tasks have separate denominators. Each Gemini had 20 trials and each Claude control had 8. No GPT or archived Gemini model was retested in this round.

| Model | Task | R2 | R3.1 | Wrong | Unknown¹ | Invalid | Failed |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Gemini 4 Carbon | ID | 9/20 | **16/20** | 2 | 2 | 0 | 0 |
| Gemini 4 Hydrogen | ID | 13/20 | **16/20** | 3 | 1 | 0 | 0 |
| Gemini 4 Neon | ID | 18/20 | **19/20** | 0 | 1 | 0 | 0 |
| Gemini Helium | ID | 11/20 | **16/20** | 4 | 0 | 0 | 0 |
| Claude Opus 5.5 | Reject | 8/8 | **8/8** | 0 | — | 0 | 0 |
| Claude Sonnet 5.5 | Reject | 7/8 | **7/8** | 0 | — | 0 | 1 |

¹ An unknown Gemini reply is a miss. For Claude a valid rejection counts as correct. An accepted Claude reply is a wrong label. One Sonnet High request issued the no-op command `true` and failed the no-tools rule. It counts as a miss for both versions.

| Effort | Gemini identification · R2 → R3.1 | Claude rejection · R2 → R3.1 |
| --- | ---: | ---: |
| Low | 30/34 → 32/34 | 8/8 → 8/8 |
| Medium | 10/17 → 13/17 | 4/4 → 4/4 |
| High | 8/17 → 12/17 | 3/4 → 3/4 |
| XHigh | 3/12 → 10/12 | — |

The [initial R3 test](https://github.com/wangchao0708/TraceOne/blob/cfae6525616576d6496920ec1a2377ae47424f92/app/config/release-review48.json) improved Gemini from 54/80 to 73/80 but rejected only 39/40 Claude controls, down from 40/40. It missed the release criterion. Preserving the earlier support floors recovered that rejection and lost two Gemini matches on replay. Only the 96 new attempts above independently test R3.1.

**Excluding Carbon before fitting** both six-model Gemini banks gave **17/20 → 10/20** false acceptances on the new Carbon replies. Lower is better. Across four separate exclusions of the active Gemini models, false acceptances rose from 55/80 to 61/80. Unlisted siblings remain a limitation. [Protocol, token use and limitations](../app/docs/review48.md) · [96 trials](../app/data/public/confirmation-review48-r31.jsonl) · [Frozen settings](../app/config/release-review48.json)

</details>

<details>
<summary><strong>Earlier R1 and R2 blind tests · 66 calls</strong></summary>

## R1 and R2 · original scoring rules

We froze the scoring rules before each round and used new Antigravity CLI sessions at Low. Both versions scored the same answers. Correct outcomes are model matches for Gemini and rejections for Claude. A failed request counts as a miss.

| Round | Task | Previous manual AGY | Auto R1 | Auto R2 |
| --- | --- | ---: | ---: | ---: |
| R1 | Carbon identification | 13/20 | **16/20** | — |
| R1 | Sonnet 5.5 rejection | 15/15 | 15/15 | — |
| R1 | Opus 5.5 rejection | 12/15 | 12/15 | — |
| R2 | Helium identification | 7/8 | 7/8 | 7/8 |
| R2 | Opus 5.5 rejection | 7/8 | 7/8 | **8/8** |

**Carbon gained 15 percentage points (65% to 80%)** from a second check of number frequencies, positions and brand choices. Of 19 returned answers, 16 were correct and three were attributed to Argon. One CLI eligibility check failed. Argon was unavailable for a fresh test.

R1 rejected **27/30 Claude requests**, including one unparsable answer. Three Opus responses were attributed to Helium. R2 added symmetric abstention for uncertain platform decisions. It rejects 30/30 on the R1 answers in hindsight. Only the last two rows independently test this revision. Eight trials per route give limited evidence.

[66 anonymized attempts](../app/data/public/confirmation-mixed48.jsonl) · [Frozen hashes and results](../app/config/release-mixed48.json) · [Method and limits](../app/docs/mixed48.md)

</details>

<details>
<summary><strong>Replay results for all 18 models</strong></summary>

## Historical replay across 18 models

**Both R4.3 and R3.1 identified 294/305 (96.39%)** with the same hit counts for each model. All 165 GPT decisions stayed unchanged. This table uses the original full-bank replay convention and includes six wrong labels and five failed calls. [Earlier manual baseline](https://github.com/wangchao0708/TraceOne/tree/be0c6909e9136ece5bb725741cf86e1fa28ef1d9)

| Model | Old manual | Auto R2 | Auto R4.3 | R4.3 rate | Failed |
| --- | ---: | ---: | ---: | ---: | ---: |
| GPT-5.6 Luna | 15/15 | 15/15 | 15/15 | 100.0% | 0 |
| GPT-5.6 Terra | 15/15 | 15/15 | 15/15 | 100.0% | 0 |
| GPT-5.6 Sol | 15/15 | 15/15 | 15/15 | 100.0% | 0 |
| GPT-6 Astra | 12/15 | 12/15 | 12/15 | 80.0% | 0 |
| GPT-6 Sol | 15/15 | 15/15 | 15/15 | 100.0% | 0 |
| GPT-6 Luna | 15/15 | 15/15 | 15/15 | 100.0% | 0 |
| GPT-6.1 Sol | 14/15 | 14/15 | 14/15 | 93.3% | 0 |
| GPT-6.1 Terra | 15/15 | 15/15 | 15/15 | 100.0% | 0 |
| GPT-6.2 Sol | 15/15 | 15/15 | 15/15 | 100.0% | 0 |
| GPT-6.2 Astra | 15/15 | 15/15 | 15/15 | 100.0% | 0 |
| GPT-6.3 Astra | 15/15 | 15/15 | 15/15 | 100.0% | 0 |
| Gemini Helium | 18/20 | 18/20 | 18/20 | 90.0% | 2 |
| Gemini 4 Hydrogen | 19/20 | 19/20 | 19/20 | 95.0% | 1 |
| Gemini 4 Neon | 18/20 | 18/20 | 18/20 | 90.0% | 2 |
| Gemini 4 Carbon | 15/20 | 19/20 | 20/20 | 100.0% | 0 |
| Gemini 3.5 Flash-Lite | 20/20 | 20/20 | 20/20 | 100.0% | 0 |
| Gemini 3.8 Flash | 20/20 | 20/20 | 20/20 | 100.0% | 0 |
| Gemini 4 Argon | 18/20 | 18/20 | 18/20 | 90.0% | 0 |
| **Total** | **289/305** | **293/305** | **294/305** | **96.39%** | **5** |

Development used this historical set. The new blind test covered only four Gemini models. The earlier private GPT replay of 426/450 for R2 and R3.1 remains a historical result.

We thank [ModelTrace](https://github.com/xqy2006/ModelTrace) for its excellent, reproducible number fingerprinting work, [TraceAGY](https://github.com/wangchao0708/Trace_AGY) for the Gemini scorer and data, and [Tapan Parikh](https://arxiv.org/abs/2610.28272v1) for the brand preference research. [Reuse and licensing](../app/third_party/NOTICE.md) · [Gemini archive](../app/docs/antigravity.en.md) · [Codex archive](../app/docs/pairs48.md)

</details>

<details>
<summary><strong>Web guide and pelican gallery</strong></summary>

**[Pelican comparison](https://traceone-model-check.nutmeg-basil-6747.chatgpt.site/pelican.html?lang=en)** groups the original animations by Codex, Gemini and Claude. Open a work and choose **Compare efforts** to place two settings of the same model side by side. [Compare two efforts](https://traceone-model-check.nutmeg-basil-6747.chatgpt.site/pelican.html?lang=en#compare), try a blind pair or download the originals. This visual comparison is separate from the classifier and carries no intelligence score.

The gallery has **76 originals from 17 models**. There are 55 Codex animations, 15 Gemini animations including Carbon, and 6 Claude animations. Three older Gemini models were unavailable. [Prompt and provenance](../app/docs/pelicans.md)

## Use it online

[Open TraceOne Web](https://traceone-model-check.nutmeg-basil-6747.chatgpt.site)

The web question embeds the output shape in the same prompt, so users need no
installation or separate JSON Schema: copy the question, ask the model, and paste the
complete answer. The default 48-pair profile and both historical profiles run locally in the browser.
Selecting a historical Codex profile changes its question and classifier together.

In 48-pair mode, a match with both originals offers a direct Low / High pelican comparison. The carousel follows the platform selection and includes one public confirmation response per model, eleven on Codex and seven on Antigravity. Browse with the arrows and choose “Load sample” to try the response on display.

The page switches between “Identify model” and “Degradation signal.” In the latter,
users choose the model they are actually using; the page automatically compares that
selection with the fingerprint prediction and returns “Fingerprint consistent,”
“Fingerprint anomaly,” or “Unable to determine.” This is only a route-fingerprint
consistency screen. Capability loss still requires the separate canary evaluation and
cannot be concluded from one fingerprint mismatch alone.

Auto is selected initially. Choose Codex to access older profiles. Use the historical profile for GPT-5.5
or to reproduce v0.3.0. [Web workflow](../app/docs/site.en.md)

</details>

<details>
<summary><strong>Method and ModelTrace comparison</strong></summary>

## Extensions built on ModelTrace

TraceOne begins with sincere thanks to **xqy2006**, the author of
[ModelTrace](https://github.com/xqy2006/ModelTrace). ModelTrace turned the community
insight that random-number choices can carry behavioral fingerprints into a complete,
reproducible open-source project with features, a reference bank, collection tooling,
and careful experiments. It is an excellent, insightful, and generous contribution,
and the most important direct foundation of TraceOne. Our work extends this foundation and tests its limits.

- TraceOne combines 48 numeric and brand choices in one response. The original ModelTrace workflow recommended three probes.
- R4.3 keeps the platform decision and uses 767 Gemini development replies to check the model match. It can abstain. The two 315-number profiles remain available.
- Comparing the expected and predicted labels can flag fingerprint drift. Capability loss requires independent tasks with known answers and a separate evaluation.

TraceOne reuses and adapts ModelTrace's marginal Hellinger and ordered-block features
and reference corpus. See [third_party/NOTICE.md](../app/third_party/NOTICE.md) for the
license and modification boundary. ModelTrace also credits the earlier
[hlwy-ai-checker](https://github.com/hanlinwenyuan/hlwy-ai-checker); TraceOne respects
and acknowledges that community lineage as well. See
[ACKNOWLEDGEMENTS_EN.md](../app/docs/ACKNOWLEDGEMENTS_EN.md) for full acknowledgements and
[docs/research.en.md](../app/docs/research.en.md) for research references.

## The single question

The [exact frozen 48-pair question](../app/prompts/identity-pairs48-v1.txt) matches what the
website copies and what the blind test used. The answer is one JSON array of 48
`[integer, brand name]` pairs. The older [315-number question](../app/prompts/identity-replacement-v1.txt)
and [historical schema-based question](../app/prompts/identity-v3-schema.txt) remain available.

</details>

<details>
<summary><strong>Earlier tests and token usage</strong></summary>

<details>
<summary><strong>GPT-6.3 Astra and the 11-model test</strong></summary>

## Earlier release · GPT-6.3 Astra blind test, 2026-12-13

**GPT-6.3 Astra scored 15/15** and met the pre-set 14/15 minimum. We froze the prompt, model and decision rules before collecting 15 fresh sessions per requested route. Across the eleven routes there were **161/165 correct (97.6%)**, 4 wrong labels, 0 unknowns and 0 failed calls. Every attempt counts.

| Requested route | Previous ten | Current eleven | Unknown | Failed |
| --- | ---: | ---: | ---: | ---: |
| GPT-5.6 Luna | 15/15 | 15/15 | 0 | 0 |
| GPT-5.6 Terra | 15/15 | 15/15 | 0 | 0 |
| GPT-5.6 Sol | 15/15 | 15/15 | 0 | 0 |
| GPT-6 Astra | 12/15 | 12/15 | 0 | 0 |
| GPT-6 Sol | 15/15 | 15/15 | 0 | 0 |
| GPT-6 Luna | 15/15 | 15/15 | 0 | 0 |
| GPT-6.1 Sol | 14/15 | 14/15 | 0 | 0 |
| GPT-6.1 Terra | 15/15 | 15/15 | 0 | 0 |
| GPT-6.2 Sol | 15/15 | 15/15 | 0 | 0 |
| GPT-6.2 Astra | 15/15 | 15/15 | 0 | 0 |
| GPT-6.3 Astra | Unlisted | 15/15 | 0 | 0 |

**Same responses.** Both scorers gave identical predictions on the original ten routes (146/150). Three GPT-6 Astra answers were attributed to GPT-6.1 Sol and one went the other way. The previous classifier had no GPT-6.3 Astra label and returned five other labels and ten unknowns on its 15 answers. All 15 gains came from the added route. Each route has only 15 observations.

**Strict holdout.** With GPT-6 Astra omitted from the separate historical nine-route classifier, it accepted 6/15 of those Astra requests and correctly identified 14/15 GPT-6.1 Sol requests. This check only evaluates the omission of GPT-6 Astra.

**Cost.** Both scorers used the same answer, adding zero model calls or tokens. Medians over 165 successful calls on Codex CLI 0.177.3, Low, without an output schema were 15,031 input tokens including context (5,244 uncached), 304 output, 15,355 total and 21.1 seconds. Fingerprints measure behavior under these conditions and cannot establish model identity or a loss of capability.

[Method](../app/docs/pairs48.md) · [Anonymized replay](../app/data/public/confirmation-astra63-v1.jsonl) · [Release manifest](../app/config/release-astra63-v1.json)

</details>

<details>
<summary><strong>Ten GPT models, strict holdouts and token costs</strong></summary>

## Earlier ten-route 48-pair blind test

After freezing the prompt, references, and scoring rules, we collected 15 new sessions for each of ten Codex routes.
The new classifier scored **146/150 (97.3%)**, compared with **142/150 (94.7%)** for the preceding 48-pair
classifier on the same responses. It gained five correct decisions and lost one, a net gain of four (+2.7 percentage points).
Wrong labels, `unknown`, and failed calls count toward the denominator.

| Requested Codex route | Previous, same responses | New |
| --- | ---: | ---: |
| GPT-5.6 Luna | 13/15 | 14/15 |
| GPT-5.6 Terra | 15/15 | 15/15 |
| GPT-5.6 Sol | 15/15 | 15/15 |
| GPT-6 Astra | 13/15 | 14/15 |
| GPT-6 Sol | 15/15 | 15/15 |
| GPT-6 Luna | 13/15 | 14/15 |
| GPT-6.1 Sol | 15/15 | 14/15 |
| GPT-6.1 Terra | 14/15 | 15/15 |
| GPT-6.2 Sol | 14/15 | 15/15 |
| GPT-6.2 Astra | 15/15 | 15/15 |

**Strict holdout.** A separate nine-route classifier excludes GPT-6 Astra from fitting, references, and threshold calibration.
On the same blind batch, the omitted Astra route was falsely accepted **7/15** times and GPT-6.1 Sol was correctly accepted **15/15** times.
The full ten-route classifier and strict holdout use separate scoring paths. These are measurements from one held-out route and 15 samples per route.

**Median usage and latency.** This was run with a Codex subscription, CLI 0.171.0-alpha.13.2, Low reasoning and no added Schema.

| Per request | Previous 48-pair batch | This 48-pair batch |
| --- | ---: | ---: |
| Total input tokens | 19,220.5 | 19,226 |
| Uncached input tokens | 1,886 | 1,884 |
| Output tokens | 313 | 315 |
| Input plus output tokens | 19,511.5 | 19,515.5 |
| Elapsed seconds | 20.5 | 20.0 |

The paired comparison shares prompts, responses, and request usage. The table compares two acquisition batches.
Input includes Codex context and cached tokens. The result measures behavior under the tested prompt and reasoning setting.
A fingerprint result alone cannot establish served weights or a loss of capability.
[Method and replay](../app/docs/pairs48.md) · [Anonymized responses](../app/data/public/confirmation-pairs48-v1.jsonl) · [Frozen manifest](../app/config/release-pairs48-v1.json)

**Follow-up checks.** On 30 new sessions per route, the published and candidate scorers scored 287/300 and 288/300 on the same answers (paired p-value 1.00, zero extra tokens). In a separate two-route test of a six-row coding prompt, both versions scored 26/30 for identification. Strict holdout false accepts for Astra went from 6/15 to 5/15, while correct accepts for Sol went from 14/15 to 12/15.

**Acknowledgements.** We thank xqy2006 for [ModelTrace](https://github.com/xqy2006/ModelTrace). Its original,
generously shared work turned numerical selection bias into a reproducible fingerprinting method with public features,
references, and evaluation workflows, and directly made TraceOne possible. We thank Tapan Parikh for
[How Language Models Learn Taste: Brand Preference in LLMs](https://arxiv.org/abs/2610.28272v1).
The paper's clear separation of first-recalled and recommended brands directly inspired our brand tasks.
[Adaptations and attribution](../app/third_party/NOTICE.md)

</details>

<details>
<summary><strong>Two blind tests of the 315-number prompt</strong></summary>

## Historical v0.5.0 315-number confirmation for new routes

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
[Method, failed trials, and rejection limits](../app/docs/current.en.md) · [150 anonymous responses](../app/data/public/confirmation-gpt62-v1.jsonl) · [Release manifest](../app/config/release-v0.5.0.json)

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
[Confirmation and rejection evidence](../app/docs/current.en.md)

</details>

<details>
<summary><strong>Early seven- and five-model tests, failures and rejection limits</strong></summary>

## All three seven-model confirmations failed their prespecified gate

GPT-6 Sol and Luna are present in the 16-model reference bank and seven-class
adapter. All 105 fresh `confirmation-v8` calls conformed to the strict Schema.
TraceOne one-call matched 101/105, but GPT-6 Astra and Luna were each 13/15,
below the preregistered 14/15 per-route threshold. The same-response ModelTrace
one-call result was also 101/105; its three-call arm was 35/35. This failed
batch remains visible and cannot support a comprehensive superiority claim.
See [docs/results.en.md](../app/docs/results.en.md).

The subsequently frozen `release-candidate-v10` matched 98/105 on independent
`confirmation-v9`: GPT-5.6 Sol was 13/15 and GPT-6 Sol 12/15, again below the
same gate. ModelTrace one-call on those responses was 96/105, while disjoint
three-call decisions were 35/35.

The historical 315-choice v11 adds raw number-frequency features. On its fresh
`confirmation-v10` it matched 103/105 (98.1%), but GPT-6 Sol was 13/15, below the
prespecified ≥14/15 per-route gate. On the same responses, ModelTrace one-call
matched 104/105 and disjoint three-call decisions matched 35/35. Seven-route
support is usable experimentally, not a verified comprehensive advantage over
upstream. See [docs/results.en.md](../app/docs/results.en.md) for the complete failures.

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
decision are in [data/confirmation-v7-evaluation.json](../app/data/confirmation-v7-evaluation.json)
and [data/confirmation-v7-head-to-head.json](../app/data/confirmation-v7-head-to-head.json).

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
[data/open-world-development-v2.json](../app/data/open-world-development-v2.json).

</details>

</details>

<details>
<summary><strong>Offline scoring and replication</strong></summary>

<details>
<summary><strong>Node.js and Python commands</strong></summary>

## Identify offline and use the historical Python CLI

From the repository root, enter `app/` with `cd app`. Run the examples below from that directory. Use Node.js 22 for offline scoring. Auto and the manual profiles use the website classifiers.

```sh
# Auto
node scripts/identify_open.mjs answer.json
node scripts/test_open48.mjs
node scripts/test_review48.mjs
node scripts/test_mixed48.mjs

# Codex
node scripts/identify_open.mjs --platform codex codex-answer.json
node scripts/test_astra63.mjs
node scripts/test_pairs48.mjs

# Antigravity
node scripts/identify_open.mjs --platform antigravity gemini-answer.json
node scripts/test_antigravity.mjs
```

The earlier `scripts/identify_mixed.mjs` entry point reproduces R3.1. [Rebuild the exclusion banks](../app/docs/open48.md#reproduce).

The Python CLI below continues to support the 315-number profiles.

Requires Python 3.11 or newer.

```text
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -e ..
python -m unittest discover -s tests -v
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

</details>

<details>
<summary><strong>Paired tests for capability changes</strong></summary>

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

</details>

<details>
<summary><strong>Release manifests, evidence and limitations</strong></summary>

## Evidence and limitations

[Changelog](../app/docs/CHANGELOG.md) · [Citation](../CITATION.cff) · [License](../LICENSE)

- Release manifest: [config/release-v0.1.0.json](../app/config/release-v0.1.0.json)
- Protocol: [docs/protocol.en.md](../app/docs/protocol.en.md)
- Results and failure history: [docs/results.en.md](../app/docs/results.en.md)
- Research and negative results: [docs/research.en.md](../app/docs/research.en.md)
- Sanitized public data: [data/public](../app/data/public)
- Public-data, privacy, and integrity checks: [docs/protocol.en.md](../app/docs/protocol.en.md)
- Upstream work and full acknowledgements: [ACKNOWLEDGEMENTS_EN.md](../app/docs/ACKNOWLEDGEMENTS_EN.md)
- Contributors and AI-assistance boundary: [CONTRIBUTORS.md](../app/docs/CONTRIBUTORS.md)
- Web implementation and validation: [docs/site.en.md](../app/docs/site.en.md)

Fingerprints can drift with the system prompt, runtime, reasoning effort, wrapper,
and service updates. Without routing logs or trusted attestation, a mismatch may be
a detector error, natural variation, or real route substitution. TraceOne reports
observable evidence; it does not claim to observe server weights.

MIT License.

</details>

</details>

Our thanks to [ModelTrace](https://github.com/xqy2006/ModelTrace) for its excellent fingerprinting research, [TraceAGY](https://github.com/wangchao0708/Trace_AGY) and [Tapan Parikh](https://arxiv.org/abs/2610.28272v1). [Full credits](../app/docs/ACKNOWLEDGEMENTS_EN.md)
