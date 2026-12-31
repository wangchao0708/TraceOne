# Antigravity 平台的 Gemini 指纹

[English](antigravity.en.md) · [在线使用](https://traceone-model-check.nutmeg-basil-6747.chatgpt.site/)

在左上角选择 Antigravity，将同一份「一问 48 对」发给待测 Gemini 路由，再把完整回答粘贴回来。浏览器按 Gemini 的独立参考库、排序器与支持阈值评估。公开样本卡包含每款 Gemini 的一份回答。「降智线索」模式将指纹预测与用户所选路由比较，单次指纹异常仍需要独立能力评测来解释。[原题](../prompts/identity-pairs48-v1.txt) · [使用说明](site.md)

> **当前版本** · [R3.1 评测](review48.md) 收录 7 款 Gemini，其中 4 款有多档位样本。下文保留先前 Low 档和早期型号的历史实验。

## Gemini Helium · 四款模型新盲测

**合计正确 70/80（87.5%），Helium 正确 18/20**。冻结题面、参考库和评分规则后，使用官方 Antigravity CLI 1.6.4，四款各安排 20 次。每次在独立空目录和新会话中使用 Low，只问一次 48 对，不附加输出 Schema。采集时核对会话初始化返回的型号。结果对应 CLI 请求的型号，无法核验服务端权重，也不能直接推广到其他思考档位或桌面端。此次 CLI 未列出 Flash-Lite、Flash 和 Argon，仍保留它们的历史支持。

| 请求型号 | 旧版正确 | 新版正确 | 错判 | 未知 | 调用失败 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Gemini Helium | 未收录 | 18/20 | 0 | 0 | 2 |
| Gemini 4 Hydrogen | 19/20 | 19/20 | 0 | 0 | 1 |
| Gemini 4 Neon | 18/20 | 18/20 | 0 | 0 | 2 |
| Gemini 4 Carbon | 13/20 | 15/20 | 4 | 1 | 0 |

其中 5 次 CLI 未返回回答，2 次拒绝档位参数，3 次账户资格检查失败。只看实际收到的回答，整体正确 70/75，Helium 正确 18/18。盲测中没有与训练参考完全相同的规范化序列。

所有尝试计入分母，失败不补抽。事先约定常规支持需要 Helium 至少 18/20，且原有三款合计不退步。原有三款的同批 60 份回答，旧版正确 50/60，新版正确 52/60。旧版未收录 Helium，面对它的 20 次请求，误接纳为其他型号 4/20，返回未知 14/20。新版将原有三款误判成 Helium 的次数为 0/60。75 份回答均符合 48 对格式。

本轮 4 次错判全部是 Carbon 被判成 Argon，另有 1 份 Carbon 返回未知。为避免误报，网页在「降智线索」下遇到这两款型号互相冲突时显示「无法判断」。这项展示规则未改变盲测分类结果。

75 次成功调用的中位数为输入 13,294 Token（含上下文）、输出 1,806 Token、耗时 17.2 秒。新版评分在本地运行，额外模型调用为零。每款只有 20 次观察，指纹异常本身无法证明推理能力下降。

[全部盲测记录](../data/public/confirmation-helium-v1.jsonl) · [冻结参数与审计摘要](../config/release-antigravity-helium-v1.json) · [规范化开发数据](../data/public/development-helium-v1.jsonl)

### 本次改动

- 沿用 TraceAGY 的 358 份参考，增加 39 份 Helium 和 Hydrogen、Neon、Carbon 各 8 份。开发阶段的 64 次调用中有一次未收到回答，未参与拟合。另行采集 80 次盲测。
- 先用 421 份 Gemini 和 847 份 Codex 开发参考训练的逻辑回归筛查跨平台回答，再用 TraceAGY 的核方法和品牌偏好排序，检查支持度。首轮证据不足时，只有数字与品牌联合分类器通过阈值且与首选型号一致，才恢复判定。支持分数不等于真实身份概率。
- 开发时检查过历史样本。新版对旧 Gemini 回放正确 116/120，对 Claude 和 Codex 回放分别返回未知 30/30 和 165/165。这些是回归检查，不能据此推断任意未知模型的拒识率。
- 旧六款参数和原有 Carbon 留出分支均保留。离线命令使用 `--without-helium` 可重放旧版六款，使用 `--strict-holdout` 可重放旧版五款的 Carbon 留出实验。

## 六条路由的归档确认结果

本次接入重放了 TraceAGY 随包提供的 120 份确认回答，每条路由 20 份。正确 115 份（95.8%），错判 3 份，未知 2 份。比较目标是采集时请求的路由。Hydrogen、Carbon、Neon 的参考档位为 Low。

| 请求路由 | 正确 | 其余判定 |
| --- | ---: | --- |
| Gemini 3.5 Flash-Lite | 19/20 | 1 条未知 |
| Gemini 3.8 Flash | 20/20 | — |
| Gemini 4 Hydrogen | 19/20 | 1 条判为 Neon |
| Gemini 4 Carbon | 19/20 | 1 条未知 |
| Gemini 4 Neon | 20/20 | — |
| Gemini 4 Argon | 18/20 | 2 条判为 Carbon |

120 份最终确认回答与 358 条训练参考的完整规范化数字和品牌序列重合数为零。较早的 RC1 确认集有 120 份回答，全部用于最终参考库开发。公开回放省略了会话 ID 和采集时间，支持逐条复算模型判定；仅靠公开数据无法独立核验每次请求的采样时间和服务端权重。[最终确认回放](../data/public/confirmation-pairs48-gemini-v1.jsonl) · [发布清单](../config/release-antigravity-gemini-v1.json)

## 旧版六款的拒识边界

- 跨家族回放包含 Claude Sonnet 5.5 和 Opus 5.5 各 15 份回答，30 份全部返回未知。其中 29 份可进入评分，另 1 份因格式无效返回未知。这组样本也用于早期候选的检查。
- 独立的五路评分器在拟合、参考与阈值校准中移除 Carbon 后，仍将该路由的 17/20 份回答误接纳为已登记路由。其余五路正确归因 99/100。未登记的同代 Gemini 是当前拒识的薄弱处。
- 根据实际获取回答的客户端选择平台。同题交叉回放中，Codex 评分器接纳了 120 份 Gemini 回答中的 6 份。网页先依据用户选择确定参考库，再在库内归因。[Claude 公开回放](../data/public/ood-antigravity-pairs48-gemini-v1.jsonl)

## 离线复现

请先在仓库根目录执行 `cd app`，再用 Node.js 22 或更高版本运行。第一条重放确认与拒识数据，第二条识别保存在本地的 Gemini 回答。

```sh
node scripts/test_antigravity.mjs
node scripts/identify_antigravity.mjs answer.json
```

本地重新拟合使用 Python 3.12、NumPy 1.26.4、scikit-learn 1.4.2 和可信的 [TraceAGY 固定版本 d5de777](https://github.com/wangchao0708/Trace_AGY/tree/d5de777dc017bb74a41ca6baf47b4da3095617c9)。下方命令会运行该版本的训练代码，输出到新文件。不同环境的浮点数可能略有差异。

```sh
python scripts/refit_antigravity.py --traceagy ../../Trace_AGY --output gemini-refit.json
```

感谢 TraceAGY 公开六路 Gemini 的专用参考库、训练参数和逐条确认数据，使本次移植可以核对每一条判定。数字指纹沿用 xqy2006 的 ModelTrace，品牌任务借鉴 Tapan Parikh 对命名与推荐偏好的研究。[TraceAGY](https://github.com/wangchao0708/Trace_AGY) · [ModelTrace](https://github.com/xqy2006/ModelTrace) · [Parikh 的论文](https://arxiv.org/abs/2610.28272v1) · [许可与归属](../third_party/NOTICE.md)
