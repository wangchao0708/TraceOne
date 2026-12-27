# TraceOne 48-pair fingerprint / 一问 48 对

The default Codex website profile and its offline Node entry point share the same classifier and [exact prompt](../prompts/identity-pairs48-v1.txt).
The prompt requests a JSON array of 48 independently chosen integer and brand pairs in a fixed order. Each slot has its own allowed interval and brand category. NAME, RECOMMEND, VALUE and SPECIALIST probe different preferences.

For the other platform, select Antigravity in the website and see the [Gemini method and replay](antigravity.en.md).

## GPT-6.3 Astra · Codex Low

The eleven-route scorer checks for GPT-6.3 Astra first. If either check below fails, the existing ten-route scorer handles the answer, including its option to return `unknown`. Both website modes call this same scorer. The selected model is used only after prediction.

- A response needs 48 parseable pairs with at least 45 in-range integers. A balanced logistic regression scores brand at position (1), number frequency (0.45), last digit at position (0.32), exact integer at position (0.48) and floor(integer / 30) at position (0.28). Features appearing in fewer than three training responses were excluded. We used liblinear, C = 1, seed 63, seven-decimal coefficients and a logit cutoff of 1. The displayed sigmoid score is an internal support measure, not a calibrated probability.
- The three closest GPT-6.3 Astra references must also average at least 37 exact normalized brand matches in the same positions out of 48. A response missing an entire pair cannot pass this check.
- Training used the 815 existing expanded references and 63 of 64 new development responses. All 32 Astra 6.3 responses and 31 older controls passed the training parser. One GPT-5.6 Luna control was excluded. We used stratified five-fold development predictions (seed 6301) and archived controls to choose the cutoffs. This included checking for regressions on the earlier 150-row public replay. These checks are development evidence. Only the new 165 calls count in the new blind test.
- To reproduce the fitted weights, use Python 3.12 with NumPy 1.26.4 and scikit-learn 1.4.2, then run `python scripts/verify_astra63_fit.py`. It combines the [normalized development rows](../data/public/development-astra63-v1.jsonl) with the existing reference bank. The development folds yielded 31/32 hits and 0/846 false accepts for the 6.3 gate. The cutoffs were chosen using development evidence, so these are tuning results.
- The [manifest](../config/release-astra63-v1.json) records the pre-collection hashes, route list and denominators. Run `node scripts/test_astra63.mjs` to verify the [new public replay](../data/public/confirmation-astra63-v1.jsonl) against both classifiers and the browser loader. The private session logs are excluded. Public evidence supports replay of the frozen classifier, not independent verification of the provider's internal routing.
- The offline `--without-astra` switch still excludes **GPT-6 Astra** from the historical nine-route experiment. It bypasses the 6.3 extension. To check how the old ten-route scorer handled an unseen GPT-6.3 Astra, inspect the `previous` column of the new replay on rows requested from that route.

## Ten-route scoring and fallback

- The predecessor ranks the ten enrolled Codex routes using positional brand matches, integer/digit statistics, and class-conditioned slot likelihood, then applies a support threshold. When a response is missing one pair or has one syntactically damaged line, the existing local recovery only uses the remaining values and checks support. No value is invented.
- The expanded ranker uses more independently collected references, sparse logistic features and a support score. It names an otherwise unknown response only when its supported label matches the predecessor's first choice. The final full-catalog branch also includes a frozen Astra/Sol pair check.
- The strict GPT-6 Astra holdout is a separate nine-route branch. It has no Astra training, reference or calibration examples. It combines Sol support and joint number/brand proximity, with a high-joint-similarity reserve calibrated from real Sol responses only. It is invoked explicitly in the offline replay. The website's fingerprint-conformance mode compares the user-selected route against the full catalog and keeps ambiguous nearby-route mismatches inconclusive.

The browser loads the core parameters and the [6.3 extension](../dist/data/astra63-v1.json) together and fetches the expanded ranker when needed. The offline classifier and strict holdout use the complete frozen asset in `dist/data/pairs48-v1.json`. To rebuild the two browser assets from it, run `node scripts/split_pairs48_assets.mjs` from the repository root. Use `--check` to verify their contents.

## Earlier ten-route evidence

The final version scored 146/150 versus 142/150 for the predecessor on the same fresh responses. Another experiment earlier in development reached 142/150 with Sol strict recall of 12/15. In the final batch, the original strict rule falsely accepted Astra 6/15 and correctly accepted Sol 15/15. The final reserve raised those counts to 7/15 and 15/15 respectively. The pair check had zero net benefit in the final full-catalog batch. The same-batch full-catalog gain came from recovering four additional answers overall. These observations apply to Codex Low reasoning and the frozen protocol.

从仓库根目录执行 `cd app` 后再运行下列命令。 / Run the commands below from `app/`.

```sh
node scripts/test_pairs48.mjs
node scripts/identify_pairs48.mjs answer.json
node scripts/identify_pairs48.mjs --without-astra answer.json
```

The [release manifest](../config/release-pairs48-v1.json) pins the scoring artifacts and records the denominators and data digests.
The [public replay](../data/public/confirmation-pairs48-v1.jsonl) contains generated answers, requested route, and frozen labels only. One malformed slot was replaced with invalid JSON syntax in the same position. The public replay preserves every Python blind verdict, including both predecessor and strict labels. Conversation IDs, raw acquisition metadata and development logs are excluded.

品牌任务设计借鉴了 Tapan Parikh 对命名与推荐差异的细致研究。数字侧延续 xqy2006 的 ModelTrace 这一优秀开源工作所建立的可复现行为指纹路线。[Parikh 的论文](https://arxiv.org/abs/2610.28272v1) · [ModelTrace](https://github.com/xqy2006/ModelTrace) · [许可和沿用说明](../third_party/NOTICE.md)
