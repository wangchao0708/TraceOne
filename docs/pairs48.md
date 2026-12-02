# TraceOne 48-pair fingerprint / 一问 48 对

The default Codex website profile and its offline Node entry point share the same classifier and [exact prompt](../prompts/identity-pairs48-v1.txt).
The prompt requests a JSON array of 48 independently chosen integer and brand pairs in a fixed order. Each slot has its own allowed interval and brand category. NAME, RECOMMEND, VALUE and SPECIALIST probe different preferences.

For the other platform, select Antigravity in the website and see the [Gemini method and replay](antigravity.en.md).

## Scoring

- The predecessor ranks the ten enrolled Codex routes using positional brand matches, integer/digit statistics, and class-conditioned slot likelihood, then applies a support threshold. When a response is missing one pair or has one syntactically damaged line, the existing local recovery only uses the remaining values and checks support. No value is invented.
- The expanded ranker uses more independently collected references, sparse logistic features and a support score. It names an otherwise unknown response only when its supported label matches the predecessor's first choice. The final full-catalog branch also includes a frozen Astra/Sol pair check.
- The strict GPT-6 Astra holdout is a separate nine-route branch. It has no Astra training, reference or calibration examples. It combines Sol support and joint number/brand proximity, with a high-joint-similarity reserve calibrated from real Sol responses only. It is invoked explicitly in the offline replay. The website's fingerprint-conformance mode compares the user-selected route against the full catalog and keeps ambiguous nearby-route mismatches inconclusive.

The browser loads the core parameters first and fetches the expanded ranker when needed. The offline classifier and strict holdout use the complete frozen asset in `dist/data/pairs48-v1.json`. To rebuild the two browser assets from it, run `node scripts/split_pairs48_assets.mjs` from the repository root. Use `--check` to verify their contents.

## Frozen evidence

The final version scored 146/150 versus 142/150 for the predecessor on the same fresh responses. Another experiment earlier in development reached 142/150 with Sol strict recall of 12/15. In the final batch, the original strict rule falsely accepted Astra 6/15 and correctly accepted Sol 15/15. The final reserve raised those counts to 7/15 and 15/15 respectively. The pair check had zero net benefit in the final full-catalog batch. The same-batch full-catalog gain came from recovering four additional answers overall. These observations apply to Codex Low reasoning and the frozen protocol.

```sh
node scripts/test_pairs48.mjs
node scripts/identify_pairs48.mjs answer.json
node scripts/identify_pairs48.mjs --without-astra answer.json
```

The [release manifest](../config/release-pairs48-v1.json) pins the scoring artifacts and records the denominators and data digests.
The [public replay](../data/public/confirmation-pairs48-v1.jsonl) contains generated answers, requested route, and frozen labels only. One malformed slot was replaced with invalid JSON syntax in the same position. The public replay preserves every Python blind verdict, including both predecessor and strict labels. Conversation IDs, raw acquisition metadata and development logs are excluded.

品牌任务设计借鉴了 Tapan Parikh 对命名与推荐差异的细致研究。数字侧延续 xqy2006 的 ModelTrace 这一优秀开源工作所建立的可复现行为指纹路线。[Parikh 的论文](https://arxiv.org/abs/2610.28272v1) · [ModelTrace](https://github.com/xqy2006/ModelTrace) · [许可和沿用说明](../third_party/NOTICE.md)
