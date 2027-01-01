# TraceOne Web

[简体中文](site.md) | [English](site.en.md)

[打开 TraceOne Web](https://traceone-model-check.nutmeg-basil-6747.chatgpt.site)

## 当前网页

点击首页的 **R4.3 · Gemini 盲测结果** 可查看 C 批逐型号统计。80 次全新盲测覆盖四款 Gemini，18 款结果属于历史回放。自动识别和手动 Antigravity 共用 R4.3 复核。页面显示复核差值时，达到 0 才能通过该项检查。差值不能解读为型号概率。

首次打开默认自动识别平台。将同一份 48 对回答与 11 款 GPT 和 7 款 Gemini 的特征比对。左上角可手动选择 Codex 或 Antigravity，只在对应库中判定。预期型号只用于预测后的核对。[自动识别与验证](open48.md)

样本卡每款各一份回答。用左右箭头浏览，点击「载入样本」再分析。切换平台时分别保留输入。历史 315 数字配置只在 Codex 下可选。Helium、Neon、Hydrogen 参考 Low 至 XHigh，Carbon 参考 Low 至 High。结果只给出型号，不推断推理档位。Flash-Lite、Flash 和 Argon 只有归档结果。

[鹈鹕测智](https://traceone-model-check.nutmeg-basil-6747.chatgpt.site/pelican.html) 独立展示模型生成的 SVG 动画，和指纹检测不共用回答，也不改变模型判定。

**鹈鹕对照 · Low / High** 用于并排查看同一型号的两份作品。识别到 15 款已有两档原作的型号时，结果下方会显示这个入口。链接片段只携带画廊编号和档位，不会带上回答。Claude Opus 5.5 和 Sonnet 5.5 只在画廊展示，检测时作为域外对照。

结果出乎意料时，请先检查原答是否完整、有效对数是否达到 48。缺项且预测与预期不符、证据不足、Carbon 与 Argon 互相混淆时，「降智线索」会显示无法判断。自行替换数字会影响判定。

## 历史 315 数字配置

「315 数字版（v0.5.0）」新增 GPT-6.2 Sol 与 Astra。
两款在该版盲测为 15/15、14/15，整体 129/150。十款逐类门槛未通过，
该批 GPT-6.1 Sol 的识别不可靠。选择这个配置后，两种模式使用同一份 315 数字题。
GPT-5.5 使用“历史版”，对应 `--method optimized`。
[逐模型证据与限制](current.md)

## 历史发布记录

2026-09-30 按后续请求将八模型实验版发布到同一公开地址，包含 GPT-6.1 Sol。
线上第7版源提交为 `f9ab16d`，使用仓库相同的315数字问题与冻结分类器；
发布成功不改变未通过研究门槛的结论。也可运行相同网页源码：

```text
python3 -m http.server 8000 --bind 127.0.0.1 --directory app/dist
```

在同一机器打开http://127.0.0.1:8000。仅绑定loopback，不对外发布；Ctrl+C停止。

## 八模型网页的工作流

同一工作区切换模型识别和降智线索。识别模式复制一个自包含315数字问题，粘贴
回答后预测八条登记路由之一或unknown。降智线索模式先选择使用的模型，自动将
预测与所选标签比较，显示指纹一致、指纹异常或无法判断。

Astra和6.1 Sol互相混淆时，降智线索直接显示无法判断，不把困难分类当作路由异常。
任何指纹不一致都不能单独证明能力下降；严格能力降质仍需独立paired canary。

[OpenAI 系统卡补充说明](https://deploymentsafety.openai.com/gpt-6-1-sol)指出，
两者使用同类数据和训练方法及同一 safeguards stack（安全防护体系）。页面将其
解释为指纹相近的可能背景因素，不当作已证明的混淆原因；也不意味着训练样本或权重相同。

两种语言保持完整问题展示、不自动折行的输入、居中单行结果及简洁上游致谢。
格式偏差明确提示：越界值丢弃，不补造整数。容错为九行、每行25–45个有效整数、
总数280–350；完整回答仍应为9×35个1–355整数。不可读或不合格时返回未知。

## 八模型历史版的实现与证据

1. 未改写的ModelTrace衍生16-model bank提供分布及ordered-block特征。
2. 48 bank + 355 raw-frequency + 188 repetition/order特征进入八类ridge。
3. 独立校准的73维目标支持范围及margin允许拒识，没有high-margin bypass。
4. 原bank外层结论仅作诊断，不用旧标签集合否决新登记的6.1 Sol。

登记、校准和确认使用Codex订阅CLI 0.159.2、Low reasoning。后两者不附加Schema，
与页面问题完全一致；其他平台、API wrapper和推理设置未获这批数据验证。

新确认101/120（84.2%）、严格格式61/120，未过每类≥14/15门槛，详见[结果](results.md)。
它不是八款全面优于上游或模型身份认证。旧七类Schema的103/105不能移作当前网页准确率。

test_eight_classifier.mjs核对120条新响应的标签、格式、有效数、分数、间隔、
支持距离、阈值和empirical p-value，最大误差约3.4×10⁻¹³，容差1e-9。
旧105条结果继续用历史资产复核。当时的test_site_assets.mjs检查两份部署资产与
Python源资产逐字节一致、网页与CLI及采集问题相同。线上发布另由云端成功状态确认，
发布记录保存在[release manifest](../config/release-v0.3.0.json)。

## 隐私、解释和致谢

应用无需API Key，计算留在当前浏览器标签页，应用代码不会上传回答。候选条形图
只是相对分数，不是实际权重身份概率；相似度与经验支持也不是可信attestation。
system prompt、reasoning、runtime及服务更新均可能使行为漂移。

页面简洁致谢[ModelTrace](https://github.com/xqy2006/ModelTrace)。仓库具体感谢作者
xqy2006的优秀开源贡献，并说明方法继承和MIT复用边界，见[研究说明](research.md)
和[third-party NOTICE](../third_party/NOTICE.md)。
