# R1 / R2 · 自动识别归档 / Earlier automatic identification

[中文结果](../../.github/README.md) · [English results](../../.github/README_EN.md) · [试用 / Try it](https://traceone-model-check.nutmeg-basil-6747.chatgpt.site/)

> [R3.1 多档位评测 / Current evaluation](review48.md) · 以下为 R1、R2 的历史实验。This page preserves the R1 and R2 protocols.

## 从回答到判定

1. 用户复制[原始问题](../prompts/identity-pairs48-v1.txt)，获取 48 对数字和品牌。自动识别、手动 Codex 及手动 Antigravity 使用同一题。两种手动模式只在对应平台的库里判定。用户选定的预期型号在预测后才参与核对。
2. 自动模式沿用 [Gemini 平台分类器](antigravity.md)。对完整可解析的回答，R1 在 logit 低于或等于 −1.5 时检查 Codex，在 0 及以上检查 Gemini。3 份 Opus 被误收为 Helium 后，R2 将 Gemini 侧的门槛提到 +1.5。中间区间返回未知。原有解析器可恢复的缺项回答另走兼容逻辑。
3. 如果 Codex 给出具体型号，自动模式用该型号的品牌位置和数字出现频率检查离群程度。以 847 条 Codex 开发参考按型号留一计算均值、标准差。两项标准化偏离值之和大于 6 时返回未知。这项额外检查仅用于自动模式，且需要能读取全部数对。
4. 对已被 Gemini 评分器接纳为 Carbon 或 Argon 的完整回答，分别比较数字总体分布、数字在题中各位置的分布和品牌偏好。三组对数似然比采用 0.5 平滑，权重依次为 1、1、0.5。两项数字证据与总分方向一致，且总分绝对值大于 4 才复核标签。这个步骤不会把未知变成确定型号。选择 Carbon 但预测为 Argon，或相反时，一致性检查仍返回无法判断。

### 区分试验与历史回放

- 主表取 [Codex 165 次](../data/public/confirmation-astra63-v1.jsonl)、[Helium 批次的 80 次](../data/public/confirmation-helium-v1.jsonl)和[旧 Gemini 批次](../data/public/confirmation-pairs48-gemini-v1.jsonl)中未重复的 Flash-Lite、Flash、Argon 共 60 次。仅将回答交给自动评分器再核对标签。历史回答用于方法选择，开发阶段的回放不能代替新盲测。
- [两次独立采集](../data/public/confirmation-mixed48.jsonl)均使用 Antigravity CLI 1.6.4、Low、新会话和独立目录。R1 共 50 次。R2 在查看 R1 后重新冻结，只用随后追加的 16 次检验修订。以请求型号核对初始化事件。失败保留在分母，未知型号必须收到回答才有机会算成功拒识。R1 的 30 份 Claude 中有 1 份不可解析，排除它后拒识 26/29。
- Carbon 的新盲测增加 3 份正确判断，没有丢失旧版正确项。只算收到的回答，旧版 13/19，新版 16/19。Argon 无法重新调用。开发集按采集批次留出时，首轮排序加复核的 Argon 命中从 55/60 变成 54/60，Carbon 保持 68/68。这个诊断没有模拟全部拒识流程。
- 旧五款 Carbon 留出分支在旧确认批次误接纳 17/20，加入平台判断后仍为 17/20。另一次保留 Helium 并排除 Carbon 重新拟合的六款检查，在较新的 20 份历史 Carbon 上误接纳 20/20。这两组测试的模型库和样本不同。GPT-6 Astra 的历史九款留出分支在 6.3 批次误接纳 6/15，加入平台判断后仍为 6/15。旧版 450 份 GPT 补充回放从 427/450 变为 426/450。补充诊断的私有采集记录不随包发布。
- [发布清单](../config/release-mixed48.json)保留了冻结时间、摘要和分母。回放可核对公开回答及判定，不能仅凭公开记录证明服务器端权重。未公开会话标识、账户和运行日志。

## How the decision works

Auto and both manual modes use the [same prompt](../prompts/identity-pairs48-v1.txt). The model selected for comparison never enters prediction. Auto uses the Gemini platform classifier on parsed pairs. R1 considered Codex at logits of −1.5 or lower and Gemini at 0 or higher. After the Opus errors, R2 raised the Gemini threshold to +1.5. The gap returns unknown. The existing parsers retain their partial recovery paths.

For a Codex label, Auto can also reject a readable response if the sum of two standardized surprise scores exceeds 6. Their means and standard deviations come from leave-one-out brand and integer statistics on 847 Codex development references. For a complete, accepted Carbon or Argon prediction, both Auto and manual Gemini compare overall number frequencies, position-specific numbers and position-specific brands. The log likelihood ratios use 0.5 smoothing and weights of 1, 1 and 0.5. Both numeric components must agree with the total and its magnitude must exceed 4. This step cannot override an abstention.

The historical table combines 165 Codex attempts, 80 recent Gemini attempts and 60 earlier attempts covering the three older Gemini models. R1 and R2 separately tested 50 and 16 new attempts through the official Antigravity CLI 1.6.4 at Low. We counted all failures. Excluding one unparseable Claude reply, R1 rejected 26/29. The R2 threshold was chosen after reviewing R1. Only the 16 later attempts independently test that change.

The original five-route Carbon exclusion accepted 17/20 archived Carbon responses, unchanged with the platform check. A different six-route fit retaining Helium and excluding Carbon accepted 20/20 in the newer archive. The legacy GPT-6 Astra test accepted 6/15 omitted responses in the 6.3 batch with or without platform selection. A separate earlier GPT replay fell from 427/450 to 426/450. Grouped development checks on the Carbon and Argon ranking step preserved Carbon at 68/68 and reduced Argon from 55/60 to 54/60. These supplementary checks use local records. Public replays verify classifier decisions, not server-side weights.

## 复算 / Replay

From the repository root, run `cd app` first. Use Node.js 22. The last two commands select a platform explicitly. The optional Python script rebuilds only the Codex support data from public development references.

```sh
node scripts/test_mixed48.mjs
node scripts/identify_mixed.mjs answer.json
node scripts/identify_mixed.mjs --platform codex answer.json
node scripts/identify_mixed.mjs --platform antigravity answer.json
```

[Support fit](../scripts/fit_mixed_support.py) · [Classifier](../dist/mixed48.js) · [Licenses](../third_party/NOTICE.md)

感谢 xqy2006 的 [ModelTrace](https://github.com/xqy2006/ModelTrace) 将数字选择偏好做成开放、可验证的研究基础，感谢 [TraceAGY](https://github.com/wangchao0708/Trace_AGY) 发布模型和参考数据，以及 [Tapan Parikh](https://arxiv.org/abs/2610.28272v1) 对品牌偏好的研究。

We thank ModelTrace for the strong, reproducible foundation for number fingerprints, TraceAGY for its public Gemini models and references, and Tapan Parikh for the work on brand preferences.
