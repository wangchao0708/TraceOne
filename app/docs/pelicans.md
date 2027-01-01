# 鹈鹕测智 / Pelican ride

[作品墙](https://traceone-model-check.nutmeg-basil-6747.chatgpt.site/pelican.html) · [双屏对照](https://traceone-model-check.nutmeg-basil-6747.chatgpt.site/pelican.html#compare) · [English](https://traceone-model-check.nutmeg-basil-6747.chatgpt.site/pelican.html?lang=en)

> 创建一个 HTML，内容是 SVG 绘制一个鹈鹕骑自行车的 2D 动画，你不需要任何测试，不要有任何限制

在识别器的 18 款型号中，有 15 款可从结果页直接跳转至 Low / High 作品对照。另两款 Claude 只用于画廊展示和识别器的域外测试。[识别和拒识的区别](review48.md)

## 看什么

同一道题生成了 76 份可展示的动画，覆盖 17 款模型。作品墙顶部直接展示原题，可一键复制。列表直接展示原作的 SVG 动画。滚动时和离开视野后暂停预览，停下后自动播放可见作品。开启系统的减少动态效果选项时，预览默认暂停。点开一幅作品，可以观察脚蹼有没有踩在踏板上、车轮和路面是否同步、翅膀和车架的遮挡关系是否合理。

作品墙、不同型号的双屏对照和盲看均默认展示 **High**。放大时沿用卡片当前档位，分享链接保留指定的档位。

- Codex 的 11 款模型可用左右箭头在 Low、Medium、High、XHigh、Max 之间循环切换。每款每档各一份，合计 55 份。未调用 Ultra。
- Gemini 共有 15 份。Helium、Neon 和 Hydrogen 各有 Low、Medium、High、XHigh 四档，Carbon 有 Low、Medium、High 三档。三款早期型号 Argon、3.8 Flash 和 3.5 Flash-Lite 在本次客户端列表中不可用。
- Claude Opus 5.5 和 Sonnet 5.5 各有 Low、Medium、High 三档，共 6 份。Gemini 和 Claude 均通过 Antigravity 的单模型选项采集。
- 打开原作，选择「对比档位」即可在双屏保留当前档位，另一侧默认选 Low 或 High。也可以切换成不同模型。「复制对照链接」保留两侧型号与档位，例如 [Opus 5.5 的 Low 和 High](https://traceone-model-check.nutmeg-basil-6747.chatgpt.site/pelican.html#compare/claude-opus-5-5/low/claude-opus-5-5/high)。「盲看一组」隐藏分享入口和地址栏中的型号，随机抽取两款不同模型的 High 原作，揭晓时保持播放进度。「同时重播」会重新加载两份页面。

## 来源和限制

每份原作均在独立的空目录中使用现有订阅生成。Codex 使用 codex-cli 0.180.0-alpha.5.1，首批 Gemini 原作使用 agy 1.6.4，本轮新增的 12 份 Gemini 和 6 份 Claude 原作使用 agy 1.6.7。型号和推理强度来自客户端请求设置。它们不能证明后端运行的具体权重或实际推理量。不同客户端的系统提示、工具和随机性也会影响表现。

每个型号与档位各展示一份通过离线检查的原作，模型画错的细节也原样保留。只在生成失败、记录不完整或无法独立离线展示时重试。GPT-6 Astra 的 Medium 首份作品引用了外部字体，改用同题重采的离线原作。GPT-6.2 Astra 的 Max 首次调用超时，未获得完整的会话记录，因此重新采集。Carbon Low 先前经历六次命令行和两次桌面端尝试，均未得到可核验的原作。本轮使用相同原题和独立空目录，第一次便获得了完整的 HTML。尝试数按发起的任务计，客户端内部自动重试不重复计入。单份作品无法代表稳定能力。该功能独立于 [48 对指纹识别](mixed48.md)，不评分，也不作为降智证据。

[作品数据](../dist/pelicans.json)的 `items` 保存 Low 原作和模型信息，`variants` 按型号和档位保存额外的原作。`attempts` 记录该组合的尝试次数。Antigravity 的 `id` 以 Low 档位标识该模型，实际请求档位以 `effort` 为准。页面在隔离的 iframe 中以统一的 1152 × 792 窗口展示作品，按需等比缩放，限制联网和脚本。下载保留原始 HTML 内容，运行前可先查看代码。

### 更新预览

更新作品或预览脚本后，运行 `node scripts/sync_pelican_previews.mjs` 同步默认档位和脚本校验值。首次打开时，`pelican-wall.json` 只包含各模型默认档位的完整作品和其他档位的索引。第一次切换档位时只加载所选模型的 [其他原作](../dist/pelicans/)，同一页面内再次切换可复用缓存。列表中，脚本驱动的动画最多每秒刷新 30 次，同时可见超过三幅时降至 24 次。放大和双屏对照保留原作的播放节奏。

## English

Fifteen of the 18 fingerprint labels have a direct Low / High comparison. The two Claude models are gallery entries and out-of-scope controls for the [detector](review48.md).

The gallery contains 76 originals from 17 models. Every work uses the Chinese prompt above, in a separate empty directory. Copy the prompt directly from the gallery banner. The gallery displays the original SVG animations. Previews pause during scrolling and off screen. When scrolling stops, visible previews resume. Reduced motion starts the gallery paused. The label records the requested reasoning effort. It does not establish how much reasoning actually occurred.

All 17 models start at **High** on the wall and in comparisons between models. The viewer keeps the selected effort, and shared links preserve their specified settings.

For the 11 Codex models, use the arrows to cycle through Low, Medium, High, XHigh and Max. There is one example per model per setting. Ultra was excluded. Helium, Neon and Hydrogen span Low through XHigh. Carbon, Claude Opus 5.5 and Claude Sonnet 5.5 span Low through High. This gives 15 Gemini and 6 Claude originals. Argon, 3.8 Flash and 3.5 Flash-Lite were unavailable.

The three earlier Gemini works came from agy 1.6.4. The 18 new originals came from agy 1.6.7. Carbon Low succeeded on the first run this round after six previous CLI attempts and two desktop attempts. A client's internal retries count as part of the same attempt. GPT-6 Astra at Medium was retried because the first file referenced an external font. The first GPT-6.2 Astra run at Max timed out without a complete session record and was repeated.

Open any work and select **Compare efforts** to see the current setting beside High or Low. **Copy link** saves the comparison, for example [Opus 5.5 at Low and High](https://traceone-model-check.nutmeg-basil-6747.chatgpt.site/pelican.html?lang=en#compare/claude-opus-5-5/low/claude-opus-5-5/high). Blind mode removes model names from the address bar and draws two different models at High, hiding both names and efforts until reveal. The examples preserve visual mistakes. Client instructions, tools and sampling can affect the result. One sample cannot measure general ability or establish degradation.

The catalog stores Low originals in `items` and additional settings in `variants`. For Antigravity, the Low route ID identifies the model group. Read `effort` for the requested setting. Each record retains its original HTML, version, requested effort, attempt count and SHA-256 digest. The viewer scales a 1152 × 792 viewport. Only the sandboxed display copy receives a restrictive content policy. Downloads contain the original HTML. Review generated code before running it locally.

After changing an original or the preview script, run `node scripts/sync_pelican_previews.mjs` to rebuild the default selection and script hashes. The gallery starts with the default works and an index of other efforts in `pelican-wall.json`. Changing effort loads just the [selected model’s other originals](../dist/pelicans/), cached for subsequent changes. The preview clock limits animation frame callbacks to 30 per second, or 24 with more than three visible works. Enlarged and side-by-side views keep the original timing.

从仓库根目录执行 `cd app` 后再运行下列命令。 / Run the commands below from `app/`.

```sh
node scripts/test_pelicans.mjs
```
