# v0.4.0 当前 Codex 配置

[简体中文](current.md) | [English](current.en.md)

GPT-6.1 Terra 加入当前八款公开路由。一问仍要求 9×35 个 1–355 的整数，沿用 v0.3.0 的自包含问题。GPT-5.5 保留在历史配置。CLI 用 `traceone identify answer.json --method optimized` 复现 v0.3.0，网页用“历史版”。

## 独立确认

冻结配置之后采集 120 个新会话，每款 15 次。使用 Codex 订阅、CLI 0.167.0-alpha.4.1、Low reasoning，无外部 Schema。120 条均可分析，73 条严格符合输出格式，无工具调用或传输错误。`unknown`、格式失败和误判均计入分母。标签取请求路由。

- GPT-5.6 Luna 15/15，Terra 15/15，Sol 14/15。
- GPT-6 Astra 14/15，Sol 15/15，Luna 15/15。
- GPT-6.1 Sol 15/15，Terra 14/15。

合计 117/120（97.5%）。冻结的 v0.3.0 在同一批回答上为 76/120，上一实验配置为 116/120。当前配置每款均达 14/15，且同批无逐款回退。两条返回 `unknown`，一条 Terra 被识别为 GPT-6 Luna。76/120 包含当时尚未登记的 15 条 Terra，原有七款的同批对照为 103/105 对 76/105。结果适用于此次采样环境。模型指纹只反映行为相似性。

[公开响应](../data/public/confirmation-current-v1.jsonl) · [逐模型统计](../data/confirmation-current-v1-evaluation.json) · [冻结清单](../config/release-v0.4.0.json)

## 方法和适用范围

ModelTrace 作者 xqy2006 的优秀开源工作提供了可复现的参考库、Hellinger 边际分布与有序分块特征，奠定了 TraceOne 的方法基础。当前配置仍使用该参考库，结合数字频次、顺序、重复行为、校准支持域和有限的候选复核。证据薄弱时返回 `unknown`。网页的降智线索只比较用户选择与行为指纹，能力变化由独立的 canary 评测判断。 [ModelTrace](https://github.com/xqy2006/ModelTrace) · [许可与修改说明](../third_party/NOTICE.md)

冻结配置在两组拒识压力测试中误接收 43/191 条重排成九行的上游参考样本和 2/192 组合成均匀数字。v0.3.0 分别误接收 51/191 条和 0/192 组。参考标签已用于 ModelTrace bank，且原采样问题不同，因此这些测试只说明特定输入上的表现。其他供应商、API wrapper、推理档位，以及独立域外拒识率仍待验证。 [压力测试](../data/current-v1-stress.json)
