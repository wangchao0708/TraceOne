# TraceOne R3.1 · 一问 48 对 / Multi-effort Gemini evaluation

> 历史版本 / Archive · [R4.3 当前识别与留出评测 / Current evaluation](open48.md)

[试用](https://traceone-model-check.nutmeg-basil-6747.chatgpt.site/) · [冻结题面](../prompts/identity-pairs48-v1.txt) · [采样顺序、文件摘要和结果](../config/release-review48.json) · [96 次新验证](../data/public/confirmation-review48-r31.jsonl) · [R1 / R2](mixed48.md)

**识别库有 11 款 GPT、7 款 Gemini。** 两款 Claude 只在[鹈鹕画廊](pelicans.md)展示作品。这里用它们验证识别器是否愿意回答「未知」。测到型号特征相近，无法证明提供方、底层权重、推理强度或能力变化。

特别感谢 **xqy2006** 的 [ModelTrace](https://github.com/xqy2006/ModelTrace)。把数字选择偏好做成有特征实现、参考数据和验证流程的可复现项目，是这条研究路线最有价值的起点之一。感谢 [TraceAGY](https://github.com/wangchao0708/Trace_AGY) 发布 Gemini 专用参考数据和训练代码，也感谢 [Tapan Parikh 对品牌偏好的研究](https://arxiv.org/abs/2610.28272v1) 启发我们区分命名和推荐。这里比较 TraceOne 自己的 R2、R3.1。[复用与许可](../third_party/NOTICE.md) · [完整致谢](ACKNOWLEDGEMENTS.md)

## 先看新盲测 / Fresh paired tests

**Gemini 识别由 51/80 提高到 67/80（63.75% → 83.75%）**，增加 20 个百分点。原来答对的 51 份全部保留，新增 16 份正确判断。新版另有 9 份错判、4 份未知。**两版都拒识了全部 15 份可评分的 Claude 回答**，计入 1 次协议失败后均为 15/16。

**Gemini identification rose from 51/80 to 67/80 (63.75% → 83.75%).** All 51 previous matches were retained. R3.1 gained 16 correct decisions, gave 9 wrong labels and abstained 4 times. **Both versions rejected all 15 usable Claude responses.** One disqualified attempt brings the rate over all requests to 15/16.

| 型号 / Model | 任务 / Task | R2 | R3.1 | 错判 / Wrong | 未知¹ / Unknown | 无法解析 / Invalid | 失败 / Failed |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Gemini 4 Carbon | 识别 / ID | 9/20 | **16/20** | 2 | 2 | 0 | 0 |
| Gemini 4 Hydrogen | 识别 / ID | 13/20 | **16/20** | 3 | 1 | 0 | 0 |
| Gemini 4 Neon | 识别 / ID | 18/20 | **19/20** | 0 | 1 | 0 | 0 |
| Gemini Helium | 识别 / ID | 11/20 | **16/20** | 4 | 0 | 0 | 0 |
| Claude Opus 5.5 | 拒识 / Reject | 8/8 | **8/8** | 0 | — | 0 | 0 |
| Claude Sonnet 5.5 | 拒识 / Reject | 7/8 | **7/8** | 0 | — | 0 | 1 |

¹ Gemini 返回未知计为未命中。Claude 的有效拒识计入正确，误接纳计入错判。一次 Sonnet High 调用了空操作命令 `true`，违反禁用工具的要求。两版均计失败，未补抽。

| Effort | Gemini identification · R2 → R3.1 | Claude rejection · R2 → R3.1 |
| --- | ---: | ---: |
| Low | 30/34 → 32/34 | 8/8 → 8/8 |
| Medium | 10/17 → 13/17 | 4/4 → 4/4 |
| High | 8/17 → 12/17 | 3/4 → 3/4 |
| XHigh | 3/12 → 10/12 | — |

- 每款 Gemini 各发 20 次，每款 Claude 各发 8 次。通过 Antigravity CLI 1.6.7，在空目录中逐次建立新会话。核对初始化型号、请求档位、单轮回答和工具调用记录。一次 Sonnet High 调用执行了空操作命令 `true`，依照冻结条件记为协议失败，省略该次答复。模型名与档位仅用于事后统计。两版打分时收到同一份原答，网站选择的预期型号也只在打分后使用。
- 自动识别的 Gemini 成功条件是命中请求的型号。Claude 成功条件是能够解析并拒绝归入已知型号。兼容解析可处理部分格式偏差。解析失败和调用失败均留在分母，不替换已启动的请求。开始前冻结代码、开发数据、顺序和判断条件。零错误只描述本批有限样本。
- 识别和拒识是不同任务，不计算六款混合准确率。每个档位的型号构成不同，XHigh 只有三款 Gemini。只有这四款 Gemini 和两款域外 Claude 参加本轮新采集。11 款 GPT、Argon、Flash、Flash-Lite 没有复测。
- 新会话在同一客户端和短时段内采集。一次请求的输出不一定统计独立。公开记录省略账户、目录、会话号和原始日志，可复算判定，无法单靠这些记录独立证明采集时间或服务端实际使用的权重。

| 类别 / Task | 完整原始 JSON / Plain | 手动 R3.1 / Manual | CLI 总 Token 中位数 / Median total | CLI 输出 Token 中位数 / Median output | 用时中位数 / Median seconds |
| --- | ---: | ---: | ---: | ---: | ---: |
| Gemini | 66/80 | 67/80 | 16,673.5 | 2,677.0 | 17.5 |
| Claude | 11/16 | 15/16 | 9,448 | 515 | 12.6 |

完整项要求 48 对均在范围内且没有 Markdown 围栏。原始记录只公开去标识回答、档位、请求型号、错误类别与数值型耗时或用量，不含账户、会话号和日志。手动模式先选 Antigravity。用量取客户端有记录的成功调用，Gemini 80 份、Claude 15 份。包含客户端环境和推理开销，不能直接当作题面 Token、账单或跨平台成本。R2 和 R3.1 共用同一答案，评分本身没有新增模型调用。与早期样本重复的规范化回答 0 份，本批内另有 0 份重复，均按实际请求保留。

Plain means 48 in-range pairs without a Markdown fence. Published records include numeric duration and token counters where available. Manual results use the Antigravity selector. Medians use successful calls with usage reports, 80 Gemini and 15 Claude. CLI totals can include runtime context and reasoning. They are unsuitable for billing comparisons. R3.1 does not require a second model call.

## 为什么重测 / Why we repeated the test

[第一轮完整记录](../data/public/confirmation-review48.jsonl) · [当时的代码与冻结清单](https://github.com/wangchao0708/TraceOne/tree/cfae6525616576d6496920ec1a2377ae47424f92/app) · [第一轮统计](https://github.com/wangchao0708/TraceOne/blob/cfae6525616576d6496920ec1a2377ae47424f92/app/config/release-review48.json)

第一轮冻结的 R3 得到 73/80，但误收了 1 份 Opus Low，因此未通过预先规定的拒识条件。R3 新训练的两条分支把支持度阈值从 0.18、0.31 降至 0.11、0.30。被判为 Helium 的那份回答得分约 0.124。R3.1 对每个分支取两版阈值的较大值。该规则适用于整个 Gemini 库，没有为 Claude 单独训练分类器。训练参考和题面不变。

| 首轮任务 / First set | R2 | R3 | R3.1 回放 / Replay |
| --- | ---: | ---: | ---: |
| Carbon | 12/20 | 16/20 | 15/20 |
| Helium | 12/20 | 19/20 | 18/20 |
| Hydrogen | 14/20 | 19/20 | 19/20 |
| Neon | 16/20 | 19/20 | 19/20 |
| Gemini 合计 / Identification | 54/80 | 73/80 | 71/80 |
| Opus 5.5 拒识 / Rejection | 20/20 | 19/20 | 20/20 |
| Sonnet 5.5 拒识 / Rejection | 20/20 | 20/20 | 20/20 |

收紧条件后，第一轮的一份 Carbon High 和一份 Helium XHigh 从正确识别变成了未知。第一轮的 120 次只作为 R3.1 回放。重新锁定配置和采样顺序后，另采 96 次。两轮不合并计分。第二轮用 R3 初版旁路复算为 68/80 和 15/16。按事先冻结的 R3.1 规则，一份原本匹配的 Neon XHigh 转为未知。第二轮 Claude 样本有限，不能将这两款模型上的表现外推到其他型号。

The first R3 candidate scored 73/80 on Gemini but accepted one Opus Low as Helium and failed its rejection criterion. Its score was about 0.124. The two fitted thresholds had fallen from 0.18 and 0.31 to 0.11 and 0.30. R3.1 applies the higher of each corresponding pair of thresholds across all Gemini labels. It uses the same question and training data. Replaying the first 120 attempts recovered that rejection but changed one Carbon High and one Helium XHigh match to unknown. Only the next 96 attempts independently test the revised rule. We report the two sets separately. On the second set, the original R3 candidate would have scored 68/80 and 15/16. R3.1 withheld one Neon XHigh match under the stricter support floor. In the second set, one Sonnet High session invoked the no-op command `true`. The predeclared no-tools rule disqualified this attempt for both scorers. Its answer was withheld and the attempt stays in the denominator.

## R3.1 做了什么

1. **同一道题。** 仍然只要求一份 48 对整数与品牌的 JSON。保留两个手动平台和独立的历史 315 数字配置。自动模式先看平台，强 Gemini 证据进入 Gemini 分支，强 Codex 证据再检查 GPT，中间区域返回未知。分界沿用 R2 的 −1.5 和 +1.5。手动 Antigravity 也要求 Gemini 证据达到 +1.5。手动模式不会跳往另一平台。
2. **补足不同档位。** 在 421 份 Gemini 参考上增加 [81 份开发回答](../data/public/development-review48.jsonl)，共 502 份。Helium、Hydrogen 和 Neon 覆盖 Low、Medium、High、XHigh，Carbon 覆盖 Low、Medium、High。三款旧 Gemini 仅使用归档数据。沿用 847 份 GPT 开发参考，Claude 不参与拟合。Gemini 排序核的品牌与数字权重从 0.85 / 0.15 调为 0.70 / 0.30。两条排序分支共享相同数据，减少重复加载。
3. **复核相近型号。** 仅在已接纳为 Carbon 或 Argon 时使用。先沿用 R2 规则。若尚未改判，再按整体数字频率、同位置数字和同位置品牌计算三项对数似然比。每次从本类统计中排除被评分的整份开发回答，使用平衡类别权重的逻辑回归拟合三项系数。仅当绝对分差至少为 2，且至少两项同方向，才改判。不会把未知改成具体型号。
4. **排除异常数字。** 对可用的完整数对检查不同整数的数量、每种区间内相邻项的循环步长，以及相对均匀抽样的平滑频率。少于 24 个不同数字、至少三个区间各只有一到两种步长、或累计对数比分低于 −ln(10,000)，会阻止接纳。这些是诊断规则。真实模型也可能给出规则序列。
5. **保护拒识。** 参考开发回答逐条留一，计算数字偏离程度。自动模式对 GPT 和三款旧 Gemini 的上限为 4 个标准差，四款活跃 Gemini 为 6。归档 Gemini 还检查品牌和数字同时偏离的尾部。Codex 的自动模式保留 R2 支持度复核，手动模式只在两项合计超过 6 且单项超过 4 时额外拒绝。Codex 缺项恢复要求支持度至少 0.5。支持度和候选相对分数没有校准成真实身份概率。

## 把 Carbon 移出参考库 / Carbon exclusion

下表是**误接纳数，越低越好**。两版均在拟合前去掉全部 Carbon 记录，保留另外六款 Gemini。R3.1 使用对应留出版本的支持度下限。两版同时停用 Carbon / Argon 复核。仅对存在回答的请求计算误接纳，每批独立展示。此处的 6 款实验与更早的[五款留出实验](antigravity.md)条件不同。

| 批次 / Dataset | Carbon 原答 / Returned | R2 误接纳 / False accepts | R3.1 误接纳 / False accepts |
| --- | ---: | ---: | ---: |
| [早期归档 / Early](../data/public/confirmation-pairs48-gemini-v1.jsonl) | 20 | 19 | 14 |
| [Helium 归档 / Helium](../data/public/confirmation-helium-v1.jsonl) | 20 | 20 | 9 |
| [R1](../data/public/confirmation-mixed48.jsonl) | 19 | 19 | 11 |
| [开发期 / Pilot](../data/public/replay-review48.jsonl) | 18 | 16 | 3 |
| [首轮 / First](../data/public/confirmation-review48.jsonl) | 20 | 19 | 7 |
| [本轮新采 / Fresh](../data/public/confirmation-review48-r31.jsonl) | 20 | 17 | 10 |

本轮共发出 20 次 Carbon 请求，收到 20 份原答。留出是对同系列未收录型号的压力测试。上表每一行都是两版各自重新训练后，比较同一批回答。

There were 20 returned answers out of 20 fresh Carbon attempts. Each row compares the two refits on the same answers.

## 逐款移除 Gemini / Additional exclusions

这是首轮规则冻结后追加的检查。R3.1 沿用同一组留出训练结果，另用对应的 R2 留出版本提供接纳下限。每次移除一个完整型号，用其余六款重新训练。历史列使用与 305 次回放相同的 140 次 Gemini 请求，共 135 份有效回答。首轮和新采列分别使用两批 Gemini 实际返回的回答，与上表的 Carbon 行有重合。每格为 **R2 → R3.1 误接纳数**。

| 移除型号 / Omitted | 历史 / Replay | 首轮 / First | 本轮 / Fresh |
| --- | ---: | ---: | ---: |
| Gemini Helium | 7/18 → 7/18 | 8/20 → 11/20 | 9/20 → 15/20 |
| Gemini 4 Hydrogen | 10/19 → 11/19 | 14/20 → 17/20 | 14/20 → 16/20 |
| Gemini 4 Neon | 18/18 → 18/18 | 16/20 → 19/20 | 15/20 → 20/20 |
| Gemini 4 Carbon | 20/20 → 9/20 | 19/20 → 7/20 | 17/20 → 10/20 |
| Gemini 3.5 Flash-Lite | 0/20 → 0/20 | — | — |
| Gemini 3.8 Flash | 5/20 → 11/20 | — | — |
| Gemini 4 Argon | 20/20 → 20/20 | — | — |

**第二轮逐款留出时，合计误接纳从 55/80 增至 61/80**，拒识率从 31.25% 降至 23.75%。Carbon 少误收 7 份，Helium、Hydrogen、Neon 共多误收 13 份。这项压力测试在训练时有意移除待测型号，正常识别保留全部七款参考。

历史误接纳由 80/135 变为 76/135。Carbon 降幅最大，但 3.8 Flash 从 5/20 升到 11/20，Hydrogen 增加 1 份误接纳。移除 Argon 时，新版把 20 份全部认成 Carbon。移除 Neon 时，18 份都被认成其他型号。这些结果说明识别库内的准确率无法代表未知型号的拒识能力。

This supplementary diagnostic was added after the initial R3 freeze. R3.1 uses the same fitted banks with thresholds from the matching R2 exclusions as floors. Each cell counts false acceptances, R2 → R3.1, when the requested model is absent. In the fresh four-model exclusions, false acceptances rose from 55/80 to 61/80. Removing Carbon led to seven fewer errors, while exclusions of the other three models added 13. Historical false acceptances fell from 80/135 to 76/135 overall. The gains on Carbon came with more false acceptances on Flash and Hydrogen. The fresh column uses returned answers from the same four-model collection as the main test, including the Carbon cases already shown.

## 其他检查 / Retrospective checks

- **18 款历史回放**为 293/305 → 294/305。R3.1 正确 294、错判 6、调用失败 5。Carbon 多识别 1 份。Argon 纠正 1 份、另有 1 份由对变错，总数不变。GPT 165 次的判定不变。逐型号见 [README](../../.github/README.md)。
- **开发期间的回放**包括 66 份 Gemini，41/66 → 60/66，以及 95 份 Claude。自动模式两版均未误接纳 Claude，92 份可解析并拒识，另 3 份无法解析。手动 AGY 的有效拒识从 86/95 到 92/95。95 份由 [30 份早期对照](../data/public/ood-antigravity-pairs48-gemini-v1.jsonl)、[38 份 R1 / R2 对照](../data/public/confirmation-mixed48.jsonl) 和 [27 份开发期对照](../data/public/replay-review48.jsonl) 组成。历史回放用于开发检查，与新盲测分开统计。
- **人为改写**从每个型号选 1 份完整的历史回答，保留规范化品牌，分别用固定偏移、均匀随机、循环等步长生成数字，每类每款 5 次。两版共用这 270 份输入。固定偏移误接纳 30/90 → 0/90，均匀随机 50/90 → 4/90，循环等步长 50/90 → 0/90。这些样例用于规则开发，不能据此估计真实域外拒识率。

## English

**The detector covers 11 GPT and seven Gemini models.** Claude Opus 5.5 and Sonnet 5.5 appear in the gallery and serve as out-of-scope controls. Neither Claude responses nor gallery artwork enter R3.1 training. Predicted labels indicate similarity to reference behaviour. They cannot authenticate a service or diagnose a capability drop.

We owe a special debt to **xqy2006** for the outstanding [ModelTrace](https://github.com/xqy2006/ModelTrace) project. Its public features, reference data and collection workflow make number-based fingerprinting reproducible. We also thank [TraceAGY](https://github.com/wangchao0708/Trace_AGY) for the Gemini training code and reference bank, and [Tapan Parikh](https://arxiv.org/abs/2610.28272v1) for distinguishing brand recall from recommendations. This comparison is between TraceOne versions. [Credits](ACKNOWLEDGEMENTS_EN.md) · [Reuse and licences](../third_party/NOTICE.md)

The fresh tables above compare Auto on identical responses. Each of four Gemini models received 20 attempts and each of two Claude controls received eight using Antigravity CLI 1.6.7. For each trial we started a new session in an empty directory and checked the initialized route, effort, single turn and absence of tools. Only the answer entered the scorer. We froze the scoring files, development data, request order and release criteria first. We kept every started request. For Gemini we require the requested label. For Claude a usable answer must be rejected. Failed calls and unusable replies never earn credit. Recoverable formatting deviations can still be scored. The two tasks have separate denominators. We did not retest GPT or the three archived Gemini models. The effort mix varies by model, and calls from the same environment can be correlated. Public records omit session IDs and client logs. They support replay, without independently verifying timestamps or backend identity.

The same prompt still requests 48 number–brand pairs. R3.1 retains the R2 platform thresholds of −1.5 and +1.5 and applies the upper threshold in manual Antigravity too. Manual modes stay on the selected platform. The Gemini reference grows from 421 to 502 examples, including multiple efforts for Helium, Hydrogen, Neon and Carbon. We reuse 847 GPT development references. Gemini kernel weights for brands and numbers change from 0.85 / 0.15 to 0.70 / 0.30. Both ranking branches share references. If the R2 Carbon/Argon check leaves an accepted prediction unchanged, a leave-one-out logistic model rechecks frequency, slot and brand contrasts. A switch requires at least two agreeing signals and an absolute score of at least 2.

Additional checks flag low variety, regular steps, frequencies inconsistent with the reference, joint departures on archived routes and weak partial Codex matches. The exact conditions are in [review48.js](../dist/review48.js). A legitimate model can also produce a regular sequence. The Carbon exclusion table counts **false acceptances among returned answers**. Both training pipelines omit all Carbon examples before fitting. Six Gemini models remain and both Carbon/Argon checks are disabled. Unknown siblings can resemble known models even when Claude is rejected.

Historical Auto replay moves from 293 to 294 correct out of 305. One Carbon case was recovered. Argon gained one and lost one. All 165 GPT decisions were unchanged. In separate development checks, 66 earlier Gemini answers moved from 41 to 60 correct. Both versions rejected 92 usable Claude answers out of 95, with three unparseable replies. Manual AGY improved from 86 to 92 valid rejections. Replacing the numbers in historical answers led to 130/270 accepted controls in R2 and 4/270 in R3.1. These constructed inputs and prior observations informed development and do not measure general rejection of unseen models.

## 离线复现 / Reproduction

从仓库根目录运行。回放使用 Node.js 22，构造对照使用 Python 3.11 以上。无需联网或模型调用。Run from the repository root. These commands do not call any model.

~~~sh
cd app
node scripts/test_mixed48.mjs
node scripts/test_review48.mjs
python3 scripts/audit_review48.py
~~~

如需重建参考库，使用已核对的 [TraceAGY 固定版本](https://github.com/wangchao0708/Trace_AGY/tree/d5de777dc017bb74a41ca6baf47b4da3095617c9)，将下方路径指向该本地仓库。参考环境为 Python 3.12.3、NumPy 1.26.4、SciPy 1.13.1、scikit-learn 1.4.2。输出路径应为空。不同硬件的浮点实现可能影响文件摘要。

For an optional rebuild, point the variable below at the pinned TraceAGY checkout. Use the reference versions above and fresh output paths. Floating-point differences may change file hashes. The exclusion audit checks both rebuilt files against the recorded hashes.

~~~sh
TRACEAGY=/path/to/Trace_AGY
OUT=$(mktemp -d)
export OPENBLAS_NUM_THREADS=1 MKL_NUM_THREADS=1 OMP_NUM_THREADS=1 VECLIB_MAXIMUM_THREADS=1
python3 scripts/fit_review48.py --traceagy "$TRACEAGY" --output "$OUT/r3.json"
cmp "$OUT/r3.json" dist/data/pairs48-gemini-v3.json
python3 scripts/fit_review48.py --traceagy "$TRACEAGY" --exclude-carbon --baseline --output "$OUT/r2-minus.json"
python3 scripts/fit_review48.py --traceagy "$TRACEAGY" --exclude-carbon --output "$OUT/r3-minus.json"
python3 scripts/audit_review48.py --exclude-carbon "$OUT/r2-minus.json" "$OUT/r3-minus.json"
~~~

如需重跑七款逐项留出，在上述环境中执行以下命令。耗时高于普通回放。移除 Helium 的那一轮会在临时目录复制通过摘要检查的旧训练脚本，并取消它自动追加 Helium 的一行。原文件保持不变。R3.1 的门槛在加载参考库时生效，重建的参数文件与首轮一致。移除 Carbon 或 Argon 时，同时停用两者之间的专用复核。

To rerun all 14 fits, use the same environment. Only the Helium exclusion suppresses the fixed trainer’s automatic addition of that class, using a temporary copy. Both pair checks are disabled if either Carbon or Argon is absent.

~~~sh
python3 scripts/audit_gemini_holdouts.py --traceagy "$TRACEAGY" --jobs 2
~~~

采集前清单可从发布清单的前七个字段恢复。The pre-collection manifest consists of the first seven fields in the order shown below.

~~~sh
python3 - <<'PY'
import hashlib, json, pathlib
data = json.loads(pathlib.Path("config/release-review48.json").read_bytes())
keys = ("id", "baseline", "frozen_utc", "assets", "traceagy", "exclusion_sha256", "protocol")
frozen = json.dumps({k: data[k] for k in keys}, indent=2, ensure_ascii=False) + "\n"
assert hashlib.sha256(frozen.encode()).hexdigest() == data["frozen_sha256"]
print(data["frozen_sha256"])
PY
~~~
