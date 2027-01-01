# Changelog

## 2027-01-01 · [R4.3](open48.md)

- Updated Gemini verification in Auto and Antigravity with the original one-prompt, 48-pair question. Codex scoring and the 315-number profiles remain available.
- On independent panel C, correct identifications rose from 72 to 74 of 80. Strict model exclusions produced 64 valid rejections, 15 false accepts and one invalid response. The earlier panels are listed as replays for R4.3.
- Added the offline entry point `scripts/identify_open.mjs` and a reproducible exclusion check. The earlier `identify_mixed.mjs` continues to reproduce R3.1.

## 2026-11-28 · 48-pair profile

- Default website and offline Node classifier now use the frozen one-question, 48-pair prompt.
- Independent ten-route blind confirmation: 146/150, compared with 142/150 on the same responses. Strict Astra holdout: 7/15 false accepts, GPT-6.1 Sol 15/15 correct accepts.
- Preserved the historical 315-number classifiers and added the 48-pair replay and attribution.


## 0.5.0 — 2026-11-21

- Added GPT-6.2 Sol/Astra using the unchanged one-question, 315-integer prompt.
- Froze a compact discrete-digit ridge extension and calibrated joint support before a fresh 150-call confirmation.
- New routes scored 15/15 and 14/15, passing their gate with no loss of old-route correct decisions.
- Overall 129/150. The all-ten-route gate FAILED; GPT-6.1 Sol is unreliable under current conditions.
- Published per-route same-batch comparisons, all 150 anonymous responses, failed-trial history, and Python/browser replay checks.
- Retained conservative degradation screening, unknown, historical evidence, and ModelTrace credit.

## 0.4.1 — 2026-11-15

- Kept one question requesting 315 integers in the CLI and web.
- Added score-based abstention recovery and bounded JSON repairs with independent agreement checks.
- Passed independent confirmation with 116/120 versus 115/120 for v0.4.0 on the same responses. Each route reached 14/15 or higher.
- Published per-model results and a sanitized replay set.

## 0.4.0 — 2026-11-13

- Added GPT-6.1 Terra using the same one-question, 315-integer format.
- Frozen confirmation reached 117/120 on eight current Codex routes, with at least 14/15 per route. The v0.3.0 classifier matched 76/120 on the same responses.
- Retained the v0.3.0 classifier and GPT-5.5 through the Historical web profile and `--method optimized`.
- Published the complete confirmation data with private collector fields removed, and documented the reference and synthetic rejection checks.

## Website synchronization — 2026-09-30

- Published the same frozen eight-route experiment to the existing public Site,
  including GPT-6.1 Sol in both modes, without changing the 315-choice algorithm.
- Added a linked OpenAI system-card explanation in Chinese and English: shared
  training types and safeguards are possible context, not proven causes of overlap.
- Retained the failed research gate, conservative Astra/6.1 screening and upstream credit.

## 0.3.0 — 2026-09-30 (experimental eight-route source; repository-only update)

- Added GPT-6.1 Sol to the eight-class CLI and local browser implementation; one
  self-contained question still requests 315 integers.
- Selected a frozen ridge configuration on 576 development calls, with 571 fitted
  rows and 124 analyzable responses from a separate 128-call web calibration.
- Published the complete 120-call fresh web-condition confirmation: 101/120, with
  Astra 9/15, 6 Luna 10/15 and 6.1 Sol 10/15. The per-route gate FAILED; no overall
  improvement or comprehensive-superiority claim.
- Verified 120 Python/browser decisions at 1e-9 tolerance and retained every
  historical seven-route result. Astra/6.1 mismatches are inconclusive in screening.
- Kept raw private logs and unused exploratory runners out of the repository.
- The initial source release updated GitHub only; the later website synchronization is recorded above.

## Earlier 6.1 compatibility preparation (historical)

- Prepared `gpt-6.1-sol` as an opt-in Codex collection route and updated detection
  of the desktop-bundled Codex executable. The public classifier and web picker
  remain seven-route until independent evidence supports an eighth.
- Documented the eight-route refit, freeze, confirmation, and retirement gates.

## 0.2.0 — 2026-09-23 (experimental seven-route support)

- Selected the 315-choice one-call v11 classifier for the seven-route Python package
  and browser workflow. The 945-choice exploration is not the published default.
- Published all 105 fresh `confirmation-v10` decisions: 103/105 requested-route
  matches, but GPT-6 Sol 13/15 missed the prespecified per-route gate.
- Kept the same-response ModelTrace comparison visible: its one-call result was
  104/105 and its three-call arm 35/35. No comprehensive-superiority claim.
- Verified browser/Python numeric and decision parity on those 105 responses.

- Added a single-surface mode switch for model identification and route-fingerprint
  consistency screening, with an explicit selected-versus-predicted comparison.
- Clarified that the web comparison provides a degradation signal, not evidence of
  capability loss; rigorous capability claims remain in the paired canary workflow.
- Curated the release surface by removing superseded configurations and exploratory
  raw artifacts while retaining final evidence, frozen assets, and negative-result
  summaries.
- Refined the web layout from browser feedback: the full prompt now wraps without
  horizontal dragging, result titles stay centered on one line, method typography is
  larger, and the visible ModelTrace acknowledgement is reduced to one linked line.
- Added a public, bilingual, local-first web workflow for copying the self-contained
  probe, pasting one response, and visualizing the supported or unknown decision.
- Ported the release classifier to dependency-free browser JavaScript and verified
  exact decision/numeric parity on 75 frozen calls plus a five-route web-prompt pilot.
- Added a five-call compatibility pilot, static-site integrity checks, and a dedicated
  GitHub Actions web-classifier job.

## 0.1.0 — 2026-09-15

- Added one-response attribution for GPT-5.5, GPT-5.6 Luna/Terra/Sol, and GPT-6 Astra.
- Added a 13-model outer guard, ridge enrollment adapter, empirical target support,
  and explicit `unknown` decisions.
- Added a frozen 75/75 confirmation and same-response ModelTrace comparison.
- Added held-label open-world evaluation with limitations and public sanitized data.
- Added paired degradation testing, exact McNemar power planning, 192-item canary v2,
  invalid/missing-data gates, and Holm-corrected family tests.
- Added Chinese/English documentation, CI, release hashes, and third-party notices.

Known limitation: held-out GPT-5.4 remains difficult (20/36 false accepts in tuned
development data); no independent-provider OOD blind set or served-weight attestation
is available.
