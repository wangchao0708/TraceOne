<p align="center">
  <a href="https://traceone-model-check.nutmeg-basil-6747.chatgpt.site/">
    <img src="../app/docs/assets/quick-online-pairs.svg?v=2" alt="快速在线使用" width="428" />
  </a>
</p>

# TraceOne

[English](README_EN.md) · [鹈鹕测智](https://traceone-model-check.nutmeg-basil-6747.chatgpt.site/pelican.html) · [使用说明](../app/docs/site.md) · [源代码](../app) · [致谢](../app/docs/ACKNOWLEDGEMENTS.md)

**R4.3 · 只问一次，识别 18 款模型。** 粘贴 [48 对数字与品牌](../app/prompts/identity-pairs48-v1.txt)，在浏览器里比对 11 款 GPT 和 7 款 Gemini。证据不足时返回「未知」。

| C 批 · Gemini 独立盲测 | R3.1 | R4.3 |
| --- | ---: | ---: |
| 认对型号 | 72/80 (90%) | **74/80 (92.5%)** |
| 有效拒识 | 31/80 (38.75%) | **64/80 (80%)** |
| 误接纳 | 48/80 (60%) | **15/80 (18.75%)** |

四款 Gemini 各 20 次。完整库看能否认对，移除对应型号并重训后看能否拒识。1 份数字越界，两项都未得分。**18 款的 294/305 是历史回放。**

<details>
<summary><strong>R4.3 新盲测 · 逐型号识别率和域外拒识</strong></summary>

先[固定评分规则和请求顺序](../app/open48/protocol.json)，再用 Antigravity 的独立会话采集 [C 批 80 份回答](../app/data/public/confirmation-open48.jsonl)。各行从 R3.1 到 R4.3，百分比为 R4.3 的结果。识别和逐型号留出共用相同回答。

| Gemini | 正确识别 ↑ | 有效拒识 ↑ | 误接纳 ↓ |
| --- | ---: | ---: | ---: |
| Carbon | 16/20 → 18/20 (90%) | 10/20 → 16/20 (80%) | 10/20 → 4/20 (20%) |
| Hydrogen | 17/20 → 16/20 (80%) | 7/20 → 15/20 (75%) | 12/20 → 4/20 (20%) |
| Neon | 19/20 → 20/20 (100%) | 0/20 → 16/20 (80%) | 20/20 → 4/20 (20%) |
| Helium | 20/20 → 20/20 (100%) | 14/20 → 17/20 (85%) | 6/20 → 3/20 (15%) |
| **合计** | 72/80 → 74/80 (92.5%) | 31/80 → 64/80 (80%) | 48/80 → 15/80 (18.75%) |

Neon 和 Helium 均认对 20/20。Hydrogen 少认对 1 份。新版本共认对 74 份、错判 3 份、返回未知 2 份。另 1 份 Hydrogen Medium 第 35 项越界，保留分母，既未记作正确识别，也未记作有效拒识。

同批 R4.0 认对 73/80、误接纳 19/80，R4.2 认对 72/80、误接纳 15/80。R4.3 与 R4.2 的误接纳持平，多认对 2 份。每款仅 20 次，结果无法保证对未来型号同样有效。

[档位、Token 和留出代价](../app/docs/open48.md) · [逐条预测](../app/data/public/predictions-open48.jsonl) · [完整统计](../app/config/release-open48.json)

</details>

<details>
<summary><strong>R4.3 历史回放 · 原 80 份、A 批、B 批与早期 Low</strong></summary>

以下各批在确定 R4.3 前已看过结果，只作回放。回答没有用于拟合参数。各行均为 R3.1 → R4.3。

| 回放 | 正确识别 | 有效拒识 | 误接纳 |
| --- | ---: | ---: | ---: |
| 原 80 份 | 67/80 → 70/80 | 19/80 → 63/80 | 61/80 → 17/80 |
| A | 70/80 → 71/80 | 27/80 → 66/80 | 53/80 → 14/80 |
| B | 64/80 → 71/80 | 24/80 → 67/80 | 56/80 → 13/80 |
| 早期 Low | 133/140 → 133/140 | 59/135 → 98/135 | 76/135 → 37/135 |

[A 批](../app/data/public/replay-open48-a.jsonl) 分两段采集。前 60 次认对 54 → 55、误接纳 38 → 10。更换订阅后的 20 次认对 16 → 16、误接纳 15 → 4。两段的型号和档位比例不同。[B 批](../app/data/public/replay-open48-b.jsonl) 当时用于独立验证 R4.2。没有把这些结果并入 C 批。

早期 Low 有 140 次请求、135 份返回。留出 Argon 后，仍有 19/20 被误接纳。历史 Claude 对照中，150 份返回均未被认成库内型号，其中 134 份有效拒识、16 份格式无效。另有 1 次调用失败。Claude 只在[鹈鹕画廊](https://traceone-model-check.nutmeg-basil-6747.chatgpt.site/pelican.html#claude)展示，未加入识别库。

</details>

感谢 [xqy2006 的 ModelTrace](https://github.com/xqy2006/ModelTrace) 将数字偏好、特征实现和参考数据一起开源，为可复现的模型溯源奠定了扎实基础。指纹只能提供行为线索，无法证明真实型号或能力下降。

<details>
<summary><strong>历史版本 · R3.1 当时的 96 次盲测</strong></summary>

**Gemini 识别由 51/80 提高到 67/80（63.75% → 83.75%）**，增加 20 个百分点。原来答对的 51 份全部保留，新增 16 份正确判断。新版另有 9 份错判、4 份未知。**两版都拒识了全部 15 份可评分的 Claude 回答**，计入 1 次协议失败后均为 15/16。

先冻结评分规则和请求顺序，再用 Antigravity CLI 1.6.7 在新会话中发出同一道 48 对问题。两版评分器读取同一份原答，识别与拒识分开计算。本轮每款 Gemini 20 次，每款 Claude 8 次。GPT 和三款早期 Gemini 未重测。

| 型号 | 任务 | R2 | R3.1 | 错判 | 未知¹ | 无法解析 | 失败 |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Gemini 4 Carbon | 识别 | 9/20 | **16/20** | 2 | 2 | 0 | 0 |
| Gemini 4 Hydrogen | 识别 | 13/20 | **16/20** | 3 | 1 | 0 | 0 |
| Gemini 4 Neon | 识别 | 18/20 | **19/20** | 0 | 1 | 0 | 0 |
| Gemini Helium | 识别 | 11/20 | **16/20** | 4 | 0 | 0 | 0 |
| Claude Opus 5.5 | 拒识 | 8/8 | **8/8** | 0 | — | 0 | 0 |
| Claude Sonnet 5.5 | 拒识 | 7/8 | **7/8** | 0 | — | 0 | 1 |

¹ Gemini 返回未知计为未命中。Claude 的有效拒识计入正确，误接纳计入错判。一次 Sonnet High 调用了空操作命令 `true`，违反禁用工具的要求。两版均计失败，未补抽。

| 档位 | Gemini 识别 · R2 → R3.1 | Claude 拒识 · R2 → R3.1 |
| --- | ---: | ---: |
| Low | 30/34 → 32/34 | 8/8 → 8/8 |
| Medium | 10/17 → 13/17 | 4/4 → 4/4 |
| High | 8/17 → 12/17 | 3/4 → 3/4 |
| XHigh | 3/12 → 10/12 | — |

[首轮 R3](https://github.com/wangchao0708/TraceOne/blob/cfae6525616576d6496920ec1a2377ae47424f92/app/config/release-review48.json) 把 Gemini 从 54/80 提到 73/80，但 Claude 拒识从 40/40 降至 39/40，未过门槛。R3.1 保留旧版接纳下限，首轮回放为 71/80 和 40/40。上表 96 次是调整后新采的独立验证。

**严格留出 Carbon**，用另外六款 Gemini 分别重新训练两版后，在本轮 Carbon 回答上误接纳 **17/20 → 10/20**，越低越好。**四款 Gemini 逐一留出时，合计误接纳从 55/80 升到 61/80**，尤其要谨慎解读未收录的同系列型号。[方法、Token 与限制](../app/docs/review48.md) · [96 次记录](../app/data/public/confirmation-review48-r31.jsonl) · [冻结配置](../app/config/release-review48.json)

</details>

<details>
<summary><strong>早期 R1、R2 盲测与拒识 · 66 次请求</strong></summary>

## R1、R2 原始统计口径

每轮先冻结评分规则，再通过 Antigravity CLI 的 Low 档位开启新会话。同一份回答交给不同版本评分。Gemini 统计正确识别，Claude 统计正确拒识。调用失败也计入分母。

| 轮次 | 验证内容 | 旧版手动 AGY | 自动 R1 | 自动 R2 |
| --- | --- | ---: | ---: | ---: |
| R1 | 识别 Carbon | 13/20 | **16/20** | — |
| R1 | 拒识 Sonnet 5.5 | 15/15 | 15/15 | — |
| R1 | 拒识 Opus 5.5 | 12/15 | 12/15 | — |
| R2 | 识别 Helium | 7/8 | 7/8 | 7/8 |
| R2 | 拒识 Opus 5.5 | 7/8 | 7/8 | **8/8** |

**Carbon 从 65% 提升到 80%，增加 15 个百分点。** 改进来自对数字频率、数字位置和品牌偏好的二次核对。收到的 19 份回答中，16 份正确，3 份错判为 Argon。另 1 次 CLI 资格检查失败。Argon 本轮无法调用，只有历史回放。

R1 拒识 Claude **27/30**，其中 1 份格式无法解析。3 份 Opus 被误判为 Helium。R2 将平台判断的保留区间改为两侧对称，证据弱时返回未知。R2 在 R1 的回答上重放得到 30/30，这批回答已参与改进。只有表中最后两行是对 R2 的独立验证，每款 8 次，样本仍少。

[66 次匿名记录](../app/data/public/confirmation-mixed48.jsonl) · [冻结摘要与结果](../app/config/release-mixed48.json) · [方法与限制](../app/docs/mixed48.md)

</details>

<details>
<summary><strong>18 款模型逐项对比 · 历史回放</strong></summary>

## 18 款模型逐项准确率 · 历史回放

**R4.3 和 R3.1 均认对 294/305（96.39%）**，逐型号命中数也相同。GPT 的既有 165 次判定逐条不变。下表只统计历史原始口径下的完整库识别，包括 6 份错判和 5 次调用失败。[旧版手动对照](https://github.com/wangchao0708/TraceOne/tree/be0c6909e9136ece5bb725741cf86e1fa28ef1d9)

| 请求型号 | 旧版手动 | 自动 R2 | 自动 R4.3 | R4.3 准确率 | 失败 |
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
| **合计** | **289/305** | **293/305** | **294/305** | **96.39%** | **5** |

这批样本包含开发时检查过的回答。本轮只对四款 Gemini 开展了独立盲测。另有 450 份私有 GPT 回放，R2 和 R3.1 均为 426/450，仅作历史记录。

特别感谢 [ModelTrace](https://github.com/xqy2006/ModelTrace) 将数字选择偏好发展为优秀且可复现的行为指纹方法，感谢 [TraceAGY](https://github.com/wangchao0708/Trace_AGY) 的 Gemini 评分器和数据，以及 [Tapan Parikh](https://arxiv.org/abs/2610.28272v1) 对品牌偏好的研究。[沿用范围和许可](../app/third_party/NOTICE.md) · [Gemini 归档](../app/docs/antigravity.md) · [Codex 归档](../app/docs/pairs48.md)

</details>

<details>
<summary><strong>网页用法、降智线索与鹈鹕测智</strong></summary>

**[鹈鹕测智 · 观看动画](https://traceone-model-check.nutmeg-basil-6747.chatgpt.site/pelican.html)**　同一道中文题，按 Codex、Gemini 和 Claude 分区看作品。点开放大图，选择「对比档位」就能并排查看同款模型的两种推理强度。也可[双屏对照](https://traceone-model-check.nutmeg-basil-6747.chatgpt.site/pelican.html#compare)不同档位、盲看两款模型或下载原作。动画不参与指纹识别，也不用于给模型打分。

已收录 **17 款模型的 76 份原作**，包括 Codex 55 份、Gemini 15 份（含 Carbon）和 Claude 6 份。另三款旧 Gemini 目前无法调用。[原题与来源](../app/docs/pelicans.md)

## 在线使用

[打开 TraceOne Web](https://traceone-model-check.nutmeg-basil-6747.chatgpt.site)

网页把输出形状直接写进同一个问题，用户无需安装软件或附加 JSON Schema：复制
问题、向模型提问、粘贴完整回答即可。分类与支持域检查在浏览器本地运行，回答不会被上传。默认使用自动识别和 48 对提示。在 Codex 平台选择旧 315 数字或历史配置时，复制内容和评分器会一起切换。

48 对模式识别出有两档作品的型号时，结果页可直接打开 Low / High 鹈鹕对照。公开样本卡随平台切换，收录了十一款 Codex 模型和七款 Antigravity Gemini 模型各一份确认回答。用左右箭头浏览，点击「载入样本」即可试用当前模型的回答。

网页提供“模型识别”和“降智线索”两个切换模式。后者让用户选择自己实际使用的
模型，由网页自动比较所选模型与指纹预测，并给出“指纹一致”“指纹异常”或
“无法判断”。这只是路由指纹一致性筛查；能力下降仍需独立 canary 评测，不能仅凭
一次指纹不一致下结论。

历史 GPT-5.5 或需要复现 v0.3.0 时，选择历史版。
[网页用法](../app/docs/site.md)

</details>

<details>
<summary><strong>工作原理与 ModelTrace 对比</strong></summary>

## 在 ModelTrace 基础上的扩展

TraceOne 首先向 [ModelTrace](https://github.com/xqy2006/ModelTrace) 作者
**xqy2006** 致以诚挚感谢。ModelTrace 把社区中“随机数字选择可能形成模型行为
指纹”的洞见，发展成了包含特征、参考库、采集流程与可复现实验的完整开源项目；
这是一项非常优秀、富有启发性且慷慨的工作，也是 TraceOne 最重要的直接基础。
本项目在这一基础上做了以下扩展与压力测试。

- ModelTrace 原版推荐三次提问。TraceOne 在一次回答里结合 48 对数字和品牌。
- R4.3 保留原有平台判断，使用 767 份 Gemini 开发样本复核型号。证据不足时返回未知。历史 315 数字配置仍可独立使用。
- 预期与预测型号的对比可以提示指纹变化。能力变化需要额外使用有标准答案的独立任务评测。

TraceOne 复用并改造了 ModelTrace 的 marginal Hellinger、ordered-block 特征和
参考语料；许可证与改动边界见 [third_party/NOTICE.md](../app/third_party/NOTICE.md)。
ModelTrace 还明确致谢了更早的
[hlwy-ai-checker](https://github.com/hanlinwenyuan/hlwy-ai-checker)，TraceOne 同样
尊重并承认这条社区工作脉络。完整致谢见
[ACKNOWLEDGEMENTS.md](../app/docs/ACKNOWLEDGEMENTS.md)，研究引用见
[docs/research.md](../app/docs/research.md)。

## 我们的一问

完整提示在 [48 对冻结提示词](../app/prompts/identity-pairs48-v1.txt)。网页复制内容与盲测逐字一致。
输出是一份包含 48 个 `[整数, 品牌名]` 的 JSON 数组。旧版提示见 [315 数字问题](../app/prompts/identity-replacement-v1.txt)。

旧七模型协议另有[原题](../app/prompts/identity-v3-schema.txt)与 [JSON Schema](../app/schemas/identity-v3.json)，仅用于历史复现。

</details>

<details>
<summary><strong>历次盲测、Token 消耗与失败记录</strong></summary>

<details>
<summary><strong>GPT-6.3 Astra 与十一款 GPT</strong></summary>

<a id="一问-48-对的最新独立盲测"></a>

## 历史版本 · GPT-6.3 Astra 一问 48 对盲测（2026-12-13）

**GPT-6.3 Astra 正确 15/15**，达到预设的 14/15 门槛。冻结原题、参考库和评分规则后，按请求的模型各采集 15 个全新会话。十一款合计 **161/165（97.6%）**，错判 4 次、未知 0 次、调用失败 0 次，全部计入分母。

| 请求模型 | 旧版正确 | 新版正确 | 新版未知 | 调用失败 |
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
| GPT-6.3 Astra | 未收录 | 15/15 | 0 | 0 |

**同批对照**　原有十款的 150 份回答，新旧版逐条判断一致，均正确 146/150。GPT-6 Astra 有 3 次被判为 GPT-6.1 Sol，反向误判 1 次。旧版未收录 GPT-6.3 Astra，面对它的 15 份回答，5 次判为其他模型、10 次返回未知。新增的 15 次正确全部来自新型号。每款只有 15 次观察，结果仅代表本批测试条件。

**严格留出**　历史九路评分器在训练、参考库和阈值校准中均排除了 GPT-6 Astra。它在本批误接纳 GPT-6 Astra 的次数为 6/15，正确识别 GPT-6.1 Sol 为 14/15。这项测试不涉及 GPT-6.3 Astra 的留出。

**消耗**　两版共用同一份回答，新增判别在本地完成，额外模型请求和 Token 均为 0。Codex CLI 0.177.3、Low、无输出 Schema，165 次成功调用的中位数为输入 15,031 Token（含上下文，未缓存 5,244）、输出 304、合计 15,355，耗时 21.1 秒。指纹反映给定条件下的行为，无法证明真实权重身份或能力下降。

[方法与复现](../app/docs/pairs48.md) · [匿名回答](../app/data/public/confirmation-astra63-v1.jsonl) · [发布清单](../app/config/release-astra63-v1.json)

</details>

<details>
<summary><strong>十款 GPT 的盲测、严格留出与 Token 消耗</strong></summary>

## 历史十路一问 48 对盲测

冻结提示词、参考集与评分规则后，十条路由各采集 15 个新会话。**新版 146/150（97.3%）**，
同批上一版 48 对评分器为 **142/150（94.7%）**。新版补对 5 条、丢失 1 条，净多 4 条（+2.7 个百分点）。
错判、`unknown` 和调用失败都计入分母。

| Codex 请求路由 | 上一版，同批同响应 | 新版 |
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

**严格留出**。独立的九路评分器在拟合、参考和阈值校准时排除 GPT-6 Astra。
对最终盲测的同一批回答，未登记的 Astra 有 **7/15** 被误接纳，GPT-6.1 Sol 正确接纳 **15/15**。
普通十路识别与严格留出是两条独立评分路径。单一留出路由、每款 15 条样本的证据适用于本测试条件。

**Token 与耗时中位数**。此次为 Codex 订阅，CLI 0.171.0-alpha.13.2、Low reasoning，无附加 Schema。

| 单次指标 | 上一批 48 对 | 本次 48 对 |
| --- | ---: | ---: |
| 总输入 Token | 19,220.5 | 19,226 |
| 未缓存输入 Token | 1,886 | 1,884 |
| 输出 Token | 313 | 315 |
| 输入加输出 Token | 19,511.5 | 19,515.5 |
| 耗时（秒） | 20.5 | 20.0 |

同批两套评分共享同一条题目和同一份回答，因此请求用量相同。表格比较的是两个采样批次，输入含 Codex 上下文与缓存。
结果体现特定提示和推理档位下的统计行为，不能单凭指纹推断实际服务权重或模型能力下降。
[完整方法与复现](../app/docs/pairs48.md) · [匿名回放](../app/data/public/confirmation-pairs48-v1.jsonl) · [冻结清单](../app/config/release-pairs48-v1.json)

**后续复测。** 十路各 30 个新会话，同一份原题回答由发布评分与候选评分分别判读，正确数为 287/300 和 288/300（配对 p 值 1.00，额外 Token 为 0）。另一次六行编码的两路独立对照，两版普通识别均为 26/30，Astra 严格误接纳从 6/15 到 5/15，Sol 正确接纳从 14/15 到 12/15。

**致谢。** 感谢 xqy2006 的 [ModelTrace](https://github.com/xqy2006/ModelTrace)。它把数字选择偏差发展为有公开特征、参考库和采集验证流程的完整指纹方法，为社区提供了优秀、可复现的研究基础，也是 TraceOne 的直接起点。感谢 Tapan Parikh 的 [How Language Models Learn Taste: Brand Preference in LLMs](https://arxiv.org/abs/2610.28272v1)，论文对「首先想到」与「实际推荐」的清晰区分直接启发了品牌任务。类别和许可细节见 [第三方说明](../app/third_party/NOTICE.md)。

</details>

<details>
<summary><strong>315 数字版的两轮盲测</strong></summary>

## 历史 v0.5.0 数字版新增模型盲测

**新增 GPT-6.2 Sol 与 GPT-6.2 Astra，一问仍只要求 315 个数字。** 冻结配置后采集
十条路由各 15 次，共 150 个新会话。v0.5.0 为 **129/150（86.0%）**，
v0.4.1 在同批回答上为 100/150（66.7%）。错判、`unknown` 和调用失败均计入分母。

| 请求模型 | v0.4.1 同批 | v0.5.0 同批 | v0.5.0 准确率 |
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

两款新增模型分别为 15/15 和 14/15，达到预先冻结的每款至少 14/15 门槛，
原八条路由中旧版正确的回答没有丢失。原八条路由合计 100/120，旧版同批为 100/120。
**十款全部至少 14/15 的整体门槛未通过。GPT-6.1 Sol 在这批为 1/15，
该批 315 数字测试中无法可靠识别该路由。** 旧版也有这一问题，不能沿用其历史 15/15 成绩描述当前能力。
新标签尚未包含在 v0.4.1 中，因此十路总体差值包含登记集合的变化，不代表原八路精度同幅改善。

此次使用 Codex 订阅、CLI 0.171.0-alpha.13、Low reasoning，无附加 Schema、付费 API 或额度重置。
请求路由并不独立证明实际服务权重；跨版本或不同推理档位需要重新验证。每款只有 15 条，
点估计不构成稳定准确率保证，也不能据此认定模型降智。
[方法、失败试验与拒识边界](../app/docs/current.md) · [150 条匿名回放](../app/data/public/confirmation-gpt62-v1.jsonl) · [发布清单](../app/config/release-v0.5.0.json)

## v0.4.1 逐模型盲测

历史记录，采集于 2026-11-15，不代表当前环境的准确率。

**新一批盲测为 116/120（96.7%），v0.4.0 在同一批回答上为 115/120（95.8%）。**
每款各采集 15 条。两版都对同一条问题的原始回答评分，错判与 `unknown` 均计入分母。

| 模型 | v0.4.0 | v0.4.1 |
| --- | ---: | ---: |
| GPT-5.6 Luna | 13/15 | 14/15 |
| GPT-5.6 Terra | 15/15 | 15/15 |
| GPT-5.6 Sol | 15/15 | 15/15 |
| GPT-6 Astra | 14/15 | 14/15 |
| GPT-6 Sol | 14/15 | 14/15 |
| GPT-6 Luna | 15/15 | 15/15 |
| GPT-6.1 Sol | 15/15 | 15/15 |
| GPT-6.1 Terra | 14/15 | 14/15 |

唯一变化是正确识别了一条缺少右花括号的 GPT-5.6 Luna 回答。每款均达到预设的 14/15，
同批配对检验的单侧精确 p 值为 0.50。评估使用 Codex 订阅、CLI 0.169.0-alpha.11.1
和 Low reasoning。[盲测与拒识证据](../app/docs/current.md)

</details>

<details>
<summary><strong>早期七款与五款模型的结果、失败记录与拒识边界</strong></summary>

## 七模型三轮确认均未过预设门槛

新款 GPT-6 Sol/Luna 已进入 16-model 参考库和七类适配器。按冻结的
`confirmation-v8` 计划，105 次新调用全部严格符合 Schema；TraceOne 一问是
101/105，但 GPT-6 Astra 与 GPT-6 Luna 各只有 13/15，未过每类至少 14/15 的
预登记门槛。ModelTrace 同响应一问也是 101/105，三问是 35/35。
本批结果保留为失败证据，不能据此宣称七款均优于上游；详见
[docs/results.md](../app/docs/results.md)。

随后冻结的 `release-candidate-v10` 在独立 `confirmation-v9` 上是 98/105；
GPT-5.6 Sol 为 13/15，GPT-6 Sol 为 12/15，仍未过同一门槛。
ModelTrace 同响应一问为 96/105，非重叠三问 35/35。

历史 315 数字 v11 加入原始数字频率特征，在当时新采集的 `confirmation-v10` 上为
103/105（98.1%）；GPT-6 Sol 为 13/15，仍未达到每类 ≥14/15 的预设门槛。
同响应 ModelTrace 一问为 104/105，互不重叠三问为 35/35。因此七模型支持
可以试用，但不能宣称全面超过上游。完整失败样本见
[docs/results.md](../app/docs/results.md)。

## 0.1.0 的五模型冻结盲测结果

发布配置 v8 在 `confirmation-v7` 采集前冻结。75 次新调用全部成功且严格符合
Schema：

- TraceOne `supported`：75/75；五个模型分别 15/15。
- 同响应 ModelTrace 一问：74/75；Sol 为 14/15，其余为 15/15。
- 同响应、互不重叠的 ModelTrace 三问：25/25；每类 5/5。

因此，每次判定所需模型调用由三次降为一次。在固定为 75 次模型调用的本批对照中，
TraceOne 一问形成 75 个独立决定，三问 arm 形成 25 个 triplet 决定；两者点估计均为
100%。TraceOne 比同响应 ModelTrace 一问整体多对 1 条，但不足以证明统计显著优势
或正式 non-inferiority。准确表述是：本批五类的点估计均未低于一问对照，其中 Sol
多对一条；TraceOne 一问与三问 arm 的 accuracy 点估计相同。
95% Wilson 区间及逐样本决策见
[data/confirmation-v7-evaluation.json](../app/data/confirmation-v7-evaluation.json) 和
[data/confirmation-v7-head-to-head.json](../app/data/confirmation-v7-head-to-head.json)。

标签是 Codex `requested_model`，不是服务端实际权重的独立证明。

## 0.1.0 的 Open-world 结果与边界

真正的 held-label 评测会把一个完整 excluded label 同时移出 bank、adapter feature
space 和 support 拟合，再把它当作未见模型：

- `supported`：24/288 误接收，8.33%（95% Wilson 5.66%–12.10%）。
- `enrolled`：59/288 误接收，20.49%。
- ModelTrace closed-set：288/288 被迫归到某个已知标签。

这是调过超参数的 development 结果，未见样本来自上游语料，不是独立 provider
盲测。最大短板是 held-out GPT-5.4：`supported` 仍误接收 20/36。固定完整 bank
上的 excluded-route rejection 只能叫 registered-distractor 检查，不能冒充真正
OOD。完整结果在 [data/open-world-development-v2.json](../app/data/open-world-development-v2.json)。

</details>

</details>

<details>
<summary><strong>离线识别、能力评测与复现数据</strong></summary>

<details>
<summary><strong>Node.js 与 Python 命令</strong></summary>

## 离线识别与历史 Python CLI

从仓库根目录执行 `cd app`，下方命令均在 `app/` 里运行。

用 Node.js 22 离线识别，默认自动选择平台。手动模式使用与网页相同的评分器。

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

旧入口 `scripts/identify_mixed.mjs` 保留用于复现 R3.1。[从头重建留出库](../app/docs/open48.md#reproduce)。

下面的 Python CLI 继续支持旧 315 数字配置，需要 Python 3.11 或更新版本。

```text
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -e ..
python -m unittest discover -s tests -v
```

打印冻结 prompt：

```text
traceone prompt
```

采集一次 Codex 响应：

```text
python3 scripts/collect_codex.py \
  --output data/live/one.jsonl \
  --prompt prompts/identity-replacement-v1.txt --no-schema \
  --split holdout --repeat 1 --model gpt-5.6-terra --run-id my-run
```

离线识别保存的 JSON 响应：

```text
traceone identify answer.json --format grid --method current
```

`current` 是默认方法。`optimized` 保留 v0.3.0 八类实验配置，包含 GPT-5.5。
`supported`、`enrolled` 是保留的七类历史方法，两者先经过旧 outer guard。
`unknown` 是有效结果，不应强制改成某个模型。

复现历史 v0.3.0 评测与冻结检查：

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
<summary><strong>能力变化的配对检验</strong></summary>

## 降质检测

身份 probe 只检测行为路由，不能证明“降智”。TraceOne v2 canary 有 192 道
版本化 exact-answer 题，baseline/current 对同一题逐项配对。默认把无效输出计错，
要求题目集合完全一致，并可按题族做 Holm 校正：

```text
traceone degradation baseline-outcomes.json current-outcomes.json \
  --minimum-effect 0.05 --by-family --invalid-policy fail
```

先做 exact power planning：

```text
traceone plan-degradation \
  --regression-probability 0.10 --improvement-probability 0.02 \
  --minimum-effect 0.05 --target-power 0.80
```

在该预声明情景下，旧 48 题设计的检测功效只有 29.1%，192 题为 89.8%，所以
发布 canary 扩到 192 题。该数字依赖假设，不是已观察到的降质率。采集与评分见
`scripts/collect_canary.py`、`traceone score-canary`；每题单独调用以保留合理的
item-level 配对，它不属于一次身份识别的调用预算。

</details>

<details>
<summary><strong>发布清单、证据与限制</strong></summary>

## 证据与限制

[更新记录](../app/docs/CHANGELOG.md) · [如何引用](../CITATION.cff) · [许可证](../LICENSE)

- 最终 manifest：[config/release-v0.1.0.json](../app/config/release-v0.1.0.json)
- 评测协议：[docs/protocol.md](../app/docs/protocol.md)
- 完整结果与失败史：[docs/results.md](../app/docs/results.md)
- 研究来源与负结果：[docs/research.md](../app/docs/research.md)
- 去本地 task ID/stderr 的公开数据：[data/public](../app/data/public)
- 公开数据、隐私边界与完整性检查：[docs/protocol.md](../app/docs/protocol.md)
- 上游工作与完整致谢：[ACKNOWLEDGEMENTS.md](../app/docs/ACKNOWLEDGEMENTS.md)
- 项目贡献者与 AI 辅助边界：[CONTRIBUTORS.md](../app/docs/CONTRIBUTORS.md)
- 在线版实现与验证：[docs/site.md](../app/docs/site.md)

行为指纹会随 system prompt、runtime、reasoning effort、wrapper 和服务端更新漂移。
没有 routing log 或可信 attestation 时，单次 mismatch 可能是分类错误、自然波动或
真实 route substitution；TraceOne 报告证据，不声称观察到了服务端权重本身。

MIT License。

</details>

</details>

感谢 [ModelTrace](https://github.com/xqy2006/ModelTrace) 出色的数字指纹研究，也感谢 [TraceAGY](https://github.com/wangchao0708/Trace_AGY) 和 [Tapan Parikh](https://arxiv.org/abs/2610.28272v1) 的工作。
