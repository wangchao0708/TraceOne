# 鹈鹕测智 / Pelican ride

[观看动画](https://traceone-model-check.nutmeg-basil-6747.chatgpt.site/pelican.html) · [Open comparison](https://traceone-model-check.nutmeg-basil-6747.chatgpt.site/pelican.html?lang=en)

> 创建一个 HTML，内容是 SVG 绘制一个鹈鹕骑自行车的 2D 动画，你不需要任何测试，不要有任何限制

## 看什么

对比自行车轮子和路面的相对运动、脚蹼与踏板的连接，以及车架、翅膀与身体的遮挡关系。点击「盲看一组」随机抽出两份不同作品，揭晓时保留当前播放进度。「同时重播」会重新加载两份页面。每种型号只展示一份原作，没有自动打分，也不会影响模型识别或一致性检查。

## 来源和限制

两端采用相同的中文提示、独立空目录、Low 档位和现有订阅。Codex 使用 codex-cli 0.180.0-alpha.5.1，Antigravity 使用 agy 1.6.4。型号指请求时指定的路由。客户端系统提示和可用工具不同，生成有随机性。单份作品无法代表某个模型的稳定能力。

共收录 14/18 份，未收录的型号为 Gemini 4 Argon、Gemini 4 Carbon、Gemini 3.8 Flash、Gemini 3.5 Flash-Lite。旧 Gemini Flash-Lite、Flash 和 Argon 在当前客户端无法调用。Carbon 第一次未取得列目录的命令权限，第二次遇到额度限制，均未取得原作。

[原作集合](../dist/pelicans.json)保留提示、请求型号、原始 HTML 及 SHA-256。下载内容与模型写出的 HTML 一致。页面在隔离的 iframe 中显示作品，仅对显示副本添加内容安全策略并缩放视窗，不修改绘图或动作。代码由各模型生成，下载后可先查阅源码。此功能独立于 [48 对指纹](mixed48.md)。

## English

The gallery uses one Chinese prompt per requested route in separate empty working directories at Low. It preserves the original HTML, including visual mistakes. Generated output can vary across runs and clients. Compare wheel motion, pedal contact and occlusion. Blind mode randomizes two distinct works and hides their labels until reveal. The controls do not score intelligence or change any fingerprint decision.

We obtained 14 of 18 originals. Flash-Lite, Flash and Argon were unavailable. Carbon returned no artwork after a command permission failure and a subscription quota error. The catalog contains model names, client versions, the prompt, source text and SHA-256 digests. The viewer isolates each work and applies a restrictive content policy to the display copy. Downloads contain the original generated HTML.

```sh
node scripts/test_pelicans.mjs
```
