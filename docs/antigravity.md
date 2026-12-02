# Antigravity 平台的 Gemini 指纹

[English](antigravity.en.md) · [在线使用](https://traceone-model-check.nutmeg-basil-6747.chatgpt.site/)

在左上角选择 Antigravity，将同一份「一问 48 对」发给待测 Gemini 路由，再把完整回答粘贴回来。浏览器按 Gemini 的独立参考库、排序器与支持阈值评估。公开样本卡包含每款 Gemini 的一份回答。「降智线索」模式将指纹预测与用户所选路由比较，单次指纹异常仍需要独立能力评测来解释。[原题](../prompts/identity-pairs48-v1.txt) · [使用说明](site.md)

## 六条路由的归档确认结果

本次接入重放了 TraceAGY 随包提供的 120 份确认回答，每条路由 20 份。正确 115 份（95.8%），错判 3 份，未知 2 份。比较目标是采集时请求的路由。Hydrogen、Carbon、Neon 的参考档位为 Low。

| 请求路由 | 正确 | 其余判定 |
| --- | ---: | --- |
| Gemini 3.5 Flash-Lite | 19/20 | 1 条未知 |
| Gemini 3.8 Flash | 20/20 | — |
| Gemini 4 Hydrogen · Low | 19/20 | 1 条判为 Neon · Low |
| Gemini 4 Carbon · Low | 19/20 | 1 条未知 |
| Gemini 4 Neon · Low | 20/20 | — |
| Gemini 4 Argon · Orchestrator | 18/20 | 2 条判为 Carbon · Low |

120 份最终确认回答与 358 条训练参考的完整规范化数字和品牌序列重合数为零。较早的 RC1 确认集有 120 份回答，全部用于最终参考库开发。公开回放省略了会话 ID 和采集时间，支持逐条复算模型判定；仅靠公开数据无法独立核验每次请求的采样时间和服务端权重。[最终确认回放](../data/public/confirmation-pairs48-gemini-v1.jsonl) · [发布清单](../config/release-antigravity-gemini-v1.json)

## 拒识的适用范围

- 跨家族回放包含 Claude Sonnet 5.5 和 Opus 5.5 各 15 份回答，30 份全部返回未知。其中 29 份可进入评分，另 1 份因格式无效返回未知。这组样本也用于早期候选的检查。
- 独立的五路评分器在拟合、参考与阈值校准中移除 Carbon · Low 后，仍将该路由的 17/20 份回答误接纳为已登记路由。其余五路正确归因 99/100。未登记的同代 Gemini 是当前拒识的薄弱处。
- 根据实际获取回答的客户端选择平台。同题交叉回放中，Codex 评分器接纳了 120 份 Gemini 回答中的 6 份。网页先依据用户选择确定参考库，再在库内归因。[Claude 公开回放](../data/public/ood-antigravity-pairs48-gemini-v1.jsonl)

## 离线复现

在仓库根目录用 Node.js 22 或更高版本运行。第一条重放确认与拒识数据，第二条识别保存在本地的 Gemini 回答。

```sh
node scripts/test_antigravity.mjs
node scripts/identify_antigravity.mjs answer.json
```

感谢 TraceAGY 公开六路 Gemini 的专用参考库、训练参数和逐条确认数据，使本次移植可以核对每一条判定。数字指纹沿用 xqy2006 的 ModelTrace，品牌任务借鉴 Tapan Parikh 对命名与推荐偏好的研究。[TraceAGY](https://github.com/wangchao0708/Trace_AGY) · [ModelTrace](https://github.com/xqy2006/ModelTrace) · [Parikh 的论文](https://arxiv.org/abs/2610.28272v1) · [许可与归属](../third_party/NOTICE.md)
