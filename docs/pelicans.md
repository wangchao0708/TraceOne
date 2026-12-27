# 鹈鹕测智 / Pelican ride

[作品墙](https://traceone-model-check.nutmeg-basil-6747.chatgpt.site/pelican.html) · [双屏对照](https://traceone-model-check.nutmeg-basil-6747.chatgpt.site/pelican.html#compare) · [English](https://traceone-model-check.nutmeg-basil-6747.chatgpt.site/pelican.html?lang=en)

> 创建一个 HTML，内容是 SVG 绘制一个鹈鹕骑自行车的 2D 动画，你不需要任何测试，不要有任何限制

## 看什么

同一道题生成了 58 份可展示的动画，覆盖 14/18 款模型。作品墙顶部直接展示原题，可一键复制。列表用原作的静态画面做封面，鼠标悬停或键盘聚焦时只播放当前一幅。手机上点图即可放大播放。点开一幅作品，可以观察脚蹼有没有踩在踏板上、车轮和路面是否同步、翅膀和车架的遮挡关系是否合理。

- Codex 的 11 款模型默认显示 High。用左右箭头在 Low、Medium、High、XHigh、Max 之间循环切换。每款每档各一份，合计 55 份。未调用 Ultra。
- Gemini 收录 3 款的 Low 原作。暂缺 Gemini 4 Argon、Gemini 4 Carbon、Gemini 3.8 Flash、Gemini 3.5 Flash-Lite。
- 双屏可以选同一款模型的两个不同档位，或对比不同模型。「盲看一组」随机抽取两款不同模型的 Low 原作，揭晓时保持播放进度。「同时重播」会重新加载两份页面。

## 来源和限制

每份原作均在独立的空目录中使用现有订阅生成。Codex 使用 codex-cli 0.180.0-alpha.5.1，Antigravity 使用 agy 1.6.4。型号和推理强度来自客户端请求设置。它们不能证明后端运行的具体权重或实际推理量。不同客户端的系统提示、工具和随机性也会影响表现。

每个型号与档位各展示一份通过离线检查的原作，模型画错的细节也原样保留。只在生成失败、记录不完整或无法独立离线展示时重试。GPT-6 Astra 的 Medium 首份作品引用了外部字体，改用同题重采的离线原作。GPT-6.2 Astra 的 Max 首次调用超时，未获得完整的会话记录，因此重新采集。Carbon 的采集遇到命令权限、订阅额度和会话超时问题，暂未取得可验证的原作。Flash-Lite、Flash 和 Argon 在采集时无法调用。单份作品无法代表稳定能力。该功能独立于 [48 对指纹识别](mixed48.md)，不评分，也不作为降智证据。

[作品数据](../dist/pelicans.json)的 `items` 保存 Low 原作和模型信息，`variants` 按型号和档位保存额外的原作。`attempts` 记录该组合的尝试次数。页面在隔离的 iframe 中以统一的 1152 × 792 窗口展示作品，按需等比缩放，限制联网和脚本。下载保留原始 HTML 内容，运行前可先查看代码。

### 更新封面

新增或替换作品时，截取该作品 1152 × 792 窗口的完整画面，保存为 448 × 308 的 WebP，用原作的 SHA-256 命名。运行 `node scripts/sync_pelican_previews.mjs <封面目录>` 可按校验值复用其余图片。页面首先读取 `pelican-wall.json`，换档时才载入 `pelican-levels.json`，播放或下载时才读取 `pelicans.json`。

## English

The gallery contains 58 originals from 14 of 18 models. Every work uses the Chinese prompt above, in a separate empty directory. Copy the prompt directly from the gallery banner. The gallery initially shows still frames from the originals. Hover or focus a card to play just that work. On touchscreens, tap to open the animation. The label records the requested reasoning effort. It does not establish how much reasoning actually occurred.

The 11 Codex models start at High. Use the arrows to cycle through Low, Medium, High, XHigh and Max. There is one example per model per setting. Ultra was excluded. We have Low originals from 3 Gemini models. Carbon encountered a permission failure, a quota limit and a timeout. Three earlier Gemini models were unavailable. GPT-6 Astra at Medium was retried because the first file referenced an external font. The first GPT-6.2 Astra run at Max timed out without a complete session record and was repeated.

Choose two different efforts of a single model for a side-by-side comparison. Blind mode draws two different models at Low, hiding both names and efforts until reveal. The examples preserve visual mistakes. Client instructions, tools and sampling can affect the result. One sample cannot measure general ability or establish degradation.

The catalog stores Low originals in `items` and additional settings in `variants`. Each record retains its original HTML, version, requested effort, attempt count and SHA-256 digest. The viewer scales a 1152 × 792 viewport. Only the sandboxed display copy receives a restrictive content policy. Downloads contain the original HTML. Review generated code before running it locally.

For a new or changed original, capture the complete 1152 × 792 viewport as a 448 × 308 WebP named `<source-sha256>.webp`. Run `node scripts/sync_pelican_previews.mjs <cover-directory>` to refresh the gallery. It reuses existing covers by hash. The page loads the default covers first, additional covers on effort changes, and the original HTML on playback or download.

```sh
node scripts/test_pelicans.mjs
```
