import {
  TARGET_MODELS,
  identifyWithArtifacts,
  loadArtifacts,
  targetRelativeWeights,
} from "./traceone.js";
import { identifyCurrentProfile, loadCurrentProfile } from "./current.js";
import { PAIRS48_PROMPT } from "./pairs48-prompt.js";
import { fingerprintPair } from "./pelican-models.js?v=473dfdc82269";
import { PUBLIC_SAMPLES } from "./public-samples.js";
import { ANTIGRAVITY_MODEL_NAMES, ANTIGRAVITY_SAMPLES } from "./antigravity.js";

import { identifyCodexOnline, identifyMixedOnline, identifyAntigravityOnline } from "./review48-open.js";

const DISPLAY_MODELS = [...TARGET_MODELS, "gpt-6.1-terra", "gpt-6.2-sol", "gpt-6.2-astra"];

const sampleButton = document.querySelector("#loadSample");
const sampleFigure = document.querySelector("#sampleFigure");
const samplePlot = document.querySelector("#samplePlot");
const previousSample = document.querySelector("#previousSample");
const nextSample = document.querySelector("#nextSample");
const copyButton = document.querySelector("#copyPrompt");
const promptDisclosure = document.querySelector("#promptDisclosure");
const promptPreview = document.querySelector("#promptPreview");
const promptText = document.querySelector("#promptText");
const responseInput = document.querySelector("#modelResponse");
const analyzeButton = document.querySelector("#analyzeButton");
const inputStatus = document.querySelector("#inputStatus");
const resultPanel = document.querySelector("#resultPanel");
const languageButton = document.querySelector(".language-button");
const identifyModeButton = document.querySelector("#identifyMode");
const degradationModeButton = document.querySelector("#degradationMode");
const modeSwitch = document.querySelector("#modeSwitch");
const expectedModelField = document.querySelector("#expectedModelField");
const expectedModelSelect = document.querySelector("#expectedModel");
const platformSelect = document.querySelector("#platformSelect");
const profileField = document.querySelector("#profileField");
const similaritySource = document.querySelector("#modelSimilaritySource");
const codexSimilarityUrl = similaritySource.href;
const profileSelect = document.querySelector("#profileSelect");
const historicalPrompt = document.querySelector("#historicalPrompt").content.textContent.trim();
const activePrompt = () => profileSelect.value === "pairs48" ? PAIRS48_PROMPT : historicalPrompt;
const CODEX_MODEL_NAMES = {
  "gpt-5.5": "GPT-5.5",
  "gpt-5.6-luna": "GPT-5.6 Luna",
  "gpt-5.6-terra": "GPT-5.6 Terra",
  "gpt-5.6-sol": "GPT-5.6 Sol",
  "gpt-6-astra": "GPT-6 Astra",
  "gpt-6-sol": "GPT-6 Sol",
  "gpt-6-luna": "GPT-6 Luna",
  "gpt-6.1-sol": "GPT-6.1 Sol",
  "gpt-6.1-terra": "GPT-6.1 Terra",
  "gpt-6.2-sol": "GPT-6.2 Sol",
  "gpt-6.2-astra": "GPT-6.2 Astra",
  "gpt-6.3-astra": "GPT-6.3 Astra",
};

const MODEL_DISPLAY_NAMES = { ...CODEX_MODEL_NAMES, ...ANTIGRAVITY_MODEL_NAMES };

const copy = {
  zh: {
    platformLabel: "检测平台",
    sampleCaption: "公开样本",
    previousSample: "上一个公开样本",
    nextSample: "下一个公开样本",
    loadedSample: "已载入",
    protectResponse: "清空输入框中的回答后即可载入样本",
    sampleCount: "48 个数字选择",
    loadSample: "载入样本",
    validationSummary: "验证条件与参考资料",
    resultsLabel: "Gemini 盲测结果",
    resultsSummary: "R4.3 · Gemini 独立盲测",
    testCaption: "C 批 · 四款型号各 20 次",
    testHeaders: ["型号", "认对", "拒识", "误接纳", "合计"],
    testIntro: "完整参考库中认对 74/80。逐款移除对应型号并重训后，有效拒识 64/80，误接纳从 R3.1 的 48/80 降至 15/80。",
    testLimit: "1 份 Hydrogen 回答有数字越界，保留在分母中，未计入认对或有效拒识。留出测试模拟未收录型号。18 款模型的 294/305 来自历史回放。",
    marginLabel: "复核差值 / 通过线",
    marginNote: "差值达到 0 才通过这项复核。差值不代表身份概率。",
    open_unknown: "回答与已收录的 Gemini 样本差异较大，暂时无法确认型号。",
    open_brand: "品牌选择偏离该型号的参考样本，暂时无法确认型号。",
    invalidPairsHint: "请确认使用的是本页 48 对问题，再粘贴完整的原始 JSON 数组进行分析。",
    unsupportedPairsHint: "请保留本次回答、使用入口和推理档位，连同上方的有效对数和支持分数一起复核。",
    htmlLang: "zh-CN",
    documentTitle: "TraceOne R4.3 — 一次响应，识别模型行为指纹",
    languageButton: "EN",
    languageLabel: "切换到英文",
    methodNav: "方法",
    brandStudy: "品牌任务参考 · Tapan Parikh",
    aboutNav: "关于",
    pageTitle: "一次提问<br />看见模型的行为指纹",
    introCopy: "分析在你的浏览器中完成，不会上传回答。",
    routeNotice: "Codex · 一问 48 对。11 款 GPT 的历史 Low 样本回放为 161/165（97.6%）。",
    modelSimilarityNote: "OpenAI 说明 GPT-6.1 Sol 与 GPT-6 Astra 使用同类数据和训练方法及同一套 safeguards stack（安全防护体系）；这可能是行为指纹相近的背景因素，但不是混淆原因的证明。",
    modelSimilaritySource: "官方说明",
    astraOverlapWarning: "GPT-6 Astra 与 GPT-6.1 Sol 的行为分布有重叠，这两类结果需要谨慎解释。",
    modeLabel: "检测模式",
    identifyMode: "模型识别",
    degradationMode: "降智线索",
    expectedModelLabel: "你正在使用的模型",
    expectedModelHint: "网站会自动将指纹预测与它比较。",
    expectedModelPlaceholder: "请选择模型",
    chooseModel: "请选择你正在使用的模型",
    copyKicker: "复制问题",
    copyTitle: "发送给需要检测的模型",
    degradationCopyTitle: "发送给你正在使用的模型",
    copyButton: "复制问题",
    expandPrompt: "展开全文",
    collapsePrompt: "收起全文",
    copied: "已复制",
    manualCopy: "请按 Ctrl/⌘ + C",
    pasteKicker: "粘贴回答",
    pasteTitle: "保留模型返回的完整 JSON",
    placeholder: "在这里粘贴 9 × 35 的 JSON 数组…",
    waiting: "等待回答",
    input: (count) => `已输入 ${count.toLocaleString()} 个字符`,
    analyze: "分析响应",
    analyzeDegradation: "检查一致性",
    analyzing: "正在分析",
    loadingTitle: "正在比对行为指纹",
    loadingCopy: "数据只在当前浏览器标签页中处理。",
    emptyKicker: "分析结果",
    emptyTitle: "等待一次响应",
    emptyCopy: "完成两步后，这里会显示最接近的模型、支持距离与候选分布。",
    degradationEmptyTitle: "等待一次检查",
    degradationEmptyCopy: "选择当前模型并粘贴回答后，这里会给出指纹一致性结论与预测。",
    principle1Title: "一次响应",
    principle1Copy: "315 个微选择被装入一个严格的 JSON 响应。",
    principle2Title: "分层判断",
    principle2Copy: "结合数字分布、重复和顺序特征判断路由，并检查回答是否落在模型的支持范围内。",
    principle3Title: "允许未知",
    principle3Copy: "证据不足时返回 unknown，而不是强行指定模型。",
    aboutPrefix: "TraceOne 建立在",
    aboutSuffix: " 的优秀开源工作之上。",
    footerCopy: "本地优先的行为证据",
    identified: "支持域内",
    unknown: "证据不足",
    unknownTitle: "未知",
    local: "仅本地处理",
    resultKicker: "判断结果",
    noDegradation: "指纹一致",
    suspectedDegradation: "指纹异常",
    degradationUnknown: "无法判断",
    selectedModel: "所选模型",
    predictedModel: "指纹预测",
    similarity: "绝对相似度",
    format: "有效数字",
    margin: "适配间隔",
    support: "支持距离",
    candidates: "候选模型",
    profile: "识别配置",
    pairsProfile: "当前 Codex（48 对）",
    currentProfile: "315 数字版（v0.5.0）",
    historicalProfile: "历史版（含 GPT-5.5）",
    pairsPlaceholder: "在这里粘贴 48 对数字与品牌的 JSON 数组…",
    pairsPrinciple: "一次回答包含 48 对数字与品牌。",
    pairsRanking: "结合数字和品牌行为排序，支持证据不足时保留未知。",
    pairsFormat: "有效数字与品牌对",
    pairsSupport: "支持分数 / 阈值",
    weak_partial: "回答缺少一项，剩余证据不足。请在新会话中重新提问。",
    number_mismatch: "数字分布偏离参考样本。请粘贴模型的完整原答，避免替换数字或使用随机数工具。",
    outside_archive: "数字和品牌选择与早期参考样本差异较大，目前无法确认型号。",
    pairsInvalid: "未能读取可分析的 48 对 JSON。请粘贴原始完整回答。",
    pairsUnsupported: "本回答的指纹证据不足，无法可靠识别。",
    pairsPartial: "回答有格式偏差。判定只使用可读取的数字和品牌。",
    pairsEmpty: "粘贴完整回答后，这里会显示指纹判断与格式信息。",
    relativeOnly: "相对权重，仅用于可视化",
    geminiWarning: "结果只表示与参考样本相似。未收录的 Gemini 也可能被认成相近型号，单次指纹无法证明身份或能力变化。",
    warning: "行为指纹会随系统提示、推理强度、运行时和服务端更新漂移。结论表示统计相似性，不证明实际服务权重。",
    degradationWarning: "这里检测的是行为指纹是否与所选模型一致。不一致可提示路由变化或指纹漂移，但不能单独证明能力下降。",
    reset: "重新检测",
    repairWarning: "回答有 JSON 语法偏差。已用保留的有效数字完成指纹判定。",
    formatWarning: "格式存在偏差；越界值被丢弃、没有补造数字。保留至少 280 个有效整数时可分析，请谨慎解释。",
    unknownReasons: {
      invalid: "无法读取完整 JSON。请只粘贴数组或 {\"numbers\": [...]}，并移除 ``` 代码围栏。",
      short: (count) => `读取到 ${count}/315 个有效整数；分析范围为 280–350 个，完整响应仍应为 315 个。`,
      guard: "外层参考库认为其他已登记标签更相似，因此没有进入七模型判断。",
      similarity: "响应与参考分布的绝对相似度低于发布阈值。",
      adapter: "目标候选的分数过于接近，无法稳定区分。",
      support: "最接近候选仍超出该模型的经验支持区域。",
      generic: "一个或多个可靠性检查没有通过。",
    },
    errorTitle: "暂时无法完成分析",
    errorCopy: "本地模型资产没有成功载入。请刷新页面后重试。",
  },
  en: {
    platformLabel: "Detection platform",
    sampleCaption: "Public sample",
    previousSample: "Previous public sample",
    nextSample: "Next public sample",
    loadedSample: "Loaded",
    protectResponse: "Clear your response to load a sample",
    sampleCount: "48 number choices",
    loadSample: "Load sample",
    validationSummary: "Validation and sources",
    resultsLabel: "Gemini test results",
    resultsSummary: "R4.3 · Independent Gemini test",
    testCaption: "Panel C · 20 calls per model",
    testHeaders: ["Model", "Hits", "Rejects", "False accepts", "Total"],
    testIntro: "TraceOne identified 74/80 with all models enrolled. Refitting without each tested model yielded 64 valid rejections in 80 attempts. False accepts fell from 48/80 on R3.1 to 15/80.",
    testLimit: "One out-of-range Hydrogen reply stayed in the denominator and earned no credit for identification or rejection. Exclusion simulates an unlisted model. The 18-model result of 294/305 is historical replay.",
    marginLabel: "Margin / cutoff",
    marginNote: "A margin of zero or higher passes this check. It does not measure identity probability.",
    open_unknown: "This reply differs from the registered Gemini samples. The model remains unknown.",
    open_brand: "The brand choices are unusual for this candidate. Its identity remains uncertain.",
    invalidPairsHint: "Check that the question came from the 48-pair profile, then paste the complete original JSON array.",
    unsupportedPairsHint: "Keep the answer, client, reasoning level, usable pair count and support score for review.",
    htmlLang: "en",
    documentTitle: "TraceOne R4.3 — One-response behavioral model trace",
    languageButton: "中文",
    languageLabel: "Switch to Chinese",
    methodNav: "Method",
    brandStudy: "Brand task reference · Tapan Parikh",
    aboutNav: "About",
    pageTitle: "One question<br />See the model's behavioral trace",
    introCopy: "Your browser analyzes the reply locally without uploading it.",
    routeNotice: "Codex · One prompt, 48 pairs. Historical Low replay across 11 GPT models, 161/165 (97.6%).",
    modelSimilarityNote: "OpenAI states that GPT-6.1 Sol and GPT-6 Astra share data and training types and the same safeguards stack; this is a possible background factor for similar fingerprints, not evidence that it caused the overlap.",
    modelSimilaritySource: "Official source",
    astraOverlapWarning: "GPT-6 Astra and GPT-6.1 Sol have overlapping behavioral distributions; interpret these results cautiously.",
    modeLabel: "Check mode",
    identifyMode: "Identify model",
    degradationMode: "Degradation signal",
    expectedModelLabel: "Model you are using",
    expectedModelHint: "The site compares its fingerprint prediction automatically.",
    expectedModelPlaceholder: "Choose a model",
    chooseModel: "Choose the model you are using",
    copyKicker: "Copy the question",
    copyTitle: "Send it to the model you want to check",
    degradationCopyTitle: "Send it to the model you are using",
    copyButton: "Copy question",
    expandPrompt: "Show full question",
    collapsePrompt: "Collapse question",
    copied: "Copied",
    manualCopy: "Press Ctrl/⌘ + C",
    pasteKicker: "Paste the answer",
    pasteTitle: "Keep the model's complete JSON",
    placeholder: "Paste the 9 × 35 JSON array here…",
    waiting: "Waiting for an answer",
    input: (count) => `${count.toLocaleString()} characters entered`,
    analyze: "Analyze response",
    analyzeDegradation: "Check consistency",
    analyzing: "Analyzing",
    loadingTitle: "Comparing behavioral traces",
    loadingCopy: "The data is processed only in this browser tab.",
    emptyKicker: "Analysis result",
    emptyTitle: "Waiting for one response",
    emptyCopy: "After two steps, the nearest model, support distance, and candidate distribution appear here.",
    degradationEmptyTitle: "Waiting for one check",
    degradationEmptyCopy: "Choose the current model and paste its answer to see a fingerprint-consistency result and prediction.",
    principle1Title: "One response",
    principle1Copy: "315 micro-choices are packed into one strict JSON response.",
    principle2Title: "Layered decision",
    principle2Copy: "Use number distributions, repetition and order to identify a route and check its support.",
    principle3Title: "Unknown is valid",
    principle3Copy: "Return unknown when evidence is weak instead of forcing a label.",
    aboutPrefix: "TraceOne builds on the excellent open-source work of",
    aboutSuffix: ".",
    footerCopy: "Local-first behavioral evidence",
    identified: "In support",
    unknown: "Insufficient evidence",
    unknownTitle: "Unknown",
    local: "Processed locally",
    resultKicker: "Result",
    noDegradation: "Fingerprint consistent",
    suspectedDegradation: "Fingerprint anomaly",
    degradationUnknown: "Unable to determine",
    selectedModel: "Selected model",
    predictedModel: "Fingerprint prediction",
    similarity: "Absolute similarity",
    format: "Usable numbers",
    margin: "Adapter margin",
    support: "Support distance",
    candidates: "Candidate models",
    profile: "Identification profile",
    pairsProfile: "Current Codex (48 pairs)",
    currentProfile: "315-number profile (v0.5.0)",
    historicalProfile: "Historical (includes GPT-5.5)",
    pairsPlaceholder: "Paste the JSON array of 48 number and brand pairs…",
    pairsPrinciple: "One response contains 48 number and brand pairs.",
    pairsRanking: "Rank routes from number and brand behavior and report unknown if support is insufficient.",
    pairsFormat: "Usable number and brand pairs",
    pairsSupport: "Support score / threshold",
    weak_partial: "One pair is missing and the remaining evidence is weak. Try a new session.",
    number_mismatch: "The numbers fall outside the reference patterns. Use the complete reply without changing numbers or using a random number generator.",
    outside_archive: "Both numbers and brands differ from the archived examples. The model cannot be confirmed.",
    pairsInvalid: "A usable 48-pair JSON response could not be read. Paste the complete original answer.",
    pairsUnsupported: "This response does not offer enough evidence to identify a model.",
    pairsPartial: "This answer has a format deviation. The result only uses readable numbers and brands.",
    pairsEmpty: "Paste the complete answer to see the fingerprint verdict and format details.",
    relativeOnly: "Relative weight, visualization only",
    geminiWarning: "An unlisted Gemini can resemble a registered model. One fingerprint cannot establish identity or a change in capability.",
    warning: "Behavioral fingerprints can drift with system prompts, reasoning effort, runtime, and server updates. This is statistical similarity, not proof of served weights.",
    degradationWarning: "This checks whether the behavioral fingerprint matches the selected model. A mismatch can flag rerouting or drift, but cannot by itself prove a capability loss.",
    reset: "Check another",
    repairWarning: "The response had a JSON syntax error. Identification used the remaining valid numbers.",
    formatWarning: "The format is imperfect. Out-of-range values are discarded, never fabricated. At least 280 usable integers permit analysis; interpret cautiously.",
    unknownReasons: {
      invalid: "The JSON could not be read. Paste only the array or {\"numbers\": [...]}, without ``` code fences.",
      short: (count) => `${count}/315 usable integers were found; analysis accepts 280–350, while a complete response should contain 315.`,
      guard: "The outer reference bank found another registered label more similar, so the seven-model decision was not entered.",
      similarity: "Absolute similarity to the reference distributions is below the release threshold.",
      adapter: "The target candidates are too close to separate reliably.",
      support: "The nearest candidate still falls outside that model's empirical support region.",
      generic: "One or more reliability checks did not pass.",
    },
    errorTitle: "Analysis is temporarily unavailable",
    errorCopy: "The local model assets did not load. Refresh the page and try again.",
  },
};

const antigravityCopy = {
  zh: {
    ...copy.zh,
    copyTitle: "发送给 Antigravity 中的 Gemini 模型",
    degradationCopyTitle: "发送给你在 Antigravity 使用的模型",
    routeNotice: "支持 7 款 Gemini。Helium、Neon、Hydrogen 和 Carbon 已加入多档位样本，另外 3 款仅有历史样本。",
    modelSimilarityNote: "Claude 只用于测试拒识，未加入识别库。Carbon 与 Argon 等近似型号仍可能混淆。单次指纹无法证明真实型号或能力下降。",
    modelSimilaritySource: "Gemini 数据与验证说明",
    pairsRanking: "先比对数字和品牌选择，再检查候选型号与参考样本是否一致。",
    pairsEmpty: "粘贴 Antigravity 中的完整回答，查看 Gemini 指纹与格式检查结果。",
    expectedModelLabel: "你在 Antigravity 使用的模型",
    candidates: "Gemini 候选路由",
    carbonOverlapWarning: "Carbon 和 Argon 的行为指纹容易混淆，单次结果无法确认模型切换或能力下降。",
    unsupportedPairsHint: "请记录当前 Gemini 路由、思考档位和支持分数，以便复核。",
  },
  en: {
    ...copy.en,
    copyTitle: "Send it to the Gemini model in Antigravity",
    degradationCopyTitle: "Send it to the model you use in Antigravity",
    routeNotice: "Seven Gemini models. Helium, Neon, Hydrogen and Carbon have references at multiple effort levels. Three earlier models have historical data only.",
    modelSimilarityNote: "Claude is used only to test rejection. Similar routes such as Carbon and Argon can still overlap. One fingerprint cannot establish identity or a drop in capability.",
    modelSimilaritySource: "Gemini data and validation",
    pairsRanking: "Compare number and brand choices, then check the candidate against the reference samples.",
    pairsEmpty: "Paste the complete Antigravity response to see its Gemini fingerprint and format checks.",
    expectedModelLabel: "Model you use in Antigravity",
    candidates: "Gemini candidates",
    carbonOverlapWarning: "Carbon and Argon have overlapping fingerprints. A single mismatch cannot establish a model switch or loss of capability.",
    unsupportedPairsHint: "Keep the Gemini route, thinking level and support score for review.",
  },
};

const automaticCopy = {
  zh: {
    ...copy.zh,
    autoOption: "自动识别 · 18 款",
    copyTitle: "发送给需要检测的模型",
    pairsRanking: "先判断回答更符合哪组参考数据，再识别具体型号。证据不足时保留未知。",
    routeNotice: "一问 48 对，识别 11 款 GPT 和 7 款 Gemini。Claude 只在画廊展示，检测时用于验证「未知」。",
    modelSimilarityNote: "平台名称表示回答更接近哪一组参考数据，无法证明实际使用的客户端。不同推理档位或模型更新可能改变结果。",
    modelSimilaritySource: "项目与验证说明",
    pairsEmpty: "粘贴一次完整回答，查看推测的平台和型号。",
    candidates: antigravityCopy.zh.candidates,
    carbonOverlapWarning: antigravityCopy.zh.carbonOverlapWarning,
    pairsUnsupported: "证据不足，无法可靠判断平台和型号。",
  },
  en: {
    ...copy.en,
    autoOption: "Auto · 18 models",
    copyTitle: "Send to the model you want to check",
    pairsRanking: "Compare the response with both platform profiles, then identify the model when the evidence is sufficient.",
    routeNotice: "One prompt covers 11 GPT and 7 Gemini models. Claude is in the pelican gallery and serves as an out-of-scope control in the identification tests.",
    modelSimilarityNote: "The predicted platform indicates which reference group the answer resembles. Actual clients, model versions and reasoning levels can vary.",
    modelSimilaritySource: "Project and evaluation",
    pairsEmpty: "Paste one complete answer to see the estimated platform and model.",
    candidates: antigravityCopy.en.candidates,
    carbonOverlapWarning: antigravityCopy.en.carbonOverlapWarning,
    pairsUnsupported: "Insufficient evidence to identify the platform and model.",
  },
};
const automaticSamples = PUBLIC_SAMPLES.flatMap((sample, i) =>
  ANTIGRAVITY_SAMPLES[i] ? [sample, ANTIGRAVITY_SAMPLES[i]] : [sample]);
const platformNames = {codex: "Codex", antigravity: "Antigravity"};
let platform = "codex";
const platformDrafts = new Map();
let sampleIndex = 0;
let loadedSample = null;
let language = new URLSearchParams(location.search).get("lang") === "en" ? "en" : "zh";
let lastResult = null;
let activeAnalysis = null;
let mode = "identity";

function currentCopy() {
  return ({auto: automaticCopy, antigravity: antigravityCopy, codex: copy})[platform][language];
}

function currentSamples() {
  if (platform === "auto") return automaticSamples;
  return platform === "antigravity" ? ANTIGRAVITY_SAMPLES : PUBLIC_SAMPLES;
}

function switchPlatform(nextPlatform) {
  if (platform === nextPlatform) return;
  platformDrafts.set(platform, {
    response: responseInput.value,
    profile: profileSelect.value,
    expected: expectedModelSelect.value,
    sampleIndex, loadedSample, lastResult,
  });
  // A response still loading for the previous platform must never replace this panel.
  activeAnalysis = null;
  platform = nextPlatform;
  document.documentElement.dataset.platform = platform;
  const draft = platformDrafts.get(platform);
  const pairsOnly = platform !== "codex";
  profileSelect.value = pairsOnly ? "pairs48" : draft?.profile ?? "pairs48";
  profileField.hidden = pairsOnly;
  expectedModelSelect.replaceChildren(new Option(currentCopy().expectedModelPlaceholder, ""));
  const names = {codex: CODEX_MODEL_NAMES, antigravity: ANTIGRAVITY_MODEL_NAMES, auto: MODEL_DISPLAY_NAMES};
  for (const [id, name] of Object.entries(names[platform])) {
    if (platform === "auto" && id === "gpt-5.5") continue;
    expectedModelSelect.add(new Option(name, id));
  }
  expectedModelSelect.value = draft?.expected ?? "";
  responseInput.value = draft?.response ?? "";
  loadedSample = draft?.loadedSample ?? null;
  lastResult = draft?.lastResult ?? null;
  sampleIndex = draft?.sampleIndex ?? 0;
  setLanguage(language);
}

function setText(id, value) {
  const element = document.querySelector(`#${id}`);
  if (element) element.textContent = value;
}

function renderEmptyState() {
  const t = currentCopy();
  const degradation = mode === "degradation";
  resultPanel.removeAttribute("data-state");
  resultPanel.innerHTML = `<div class="result-empty">
    <div class="signal-orbit" aria-hidden="true"><span></span><span></span><span></span></div>
    <p class="step-kicker" id="emptyKicker">${t.emptyKicker}</p>
    <h2 id="emptyTitle">${degradation ? t.degradationEmptyTitle : t.emptyTitle}</h2>
    <p id="emptyCopy">${degradation ? t.degradationEmptyCopy : profileSelect.value === "pairs48" ? t.pairsEmpty : t.emptyCopy}</p>
  </div>`;
}

function setMode(nextMode) {
  mode = nextMode;
  const degradation = mode === "degradation";
  const t = currentCopy();
  identifyModeButton.classList.toggle("is-active", !degradation);
  degradationModeButton.classList.toggle("is-active", degradation);
  identifyModeButton.setAttribute("aria-pressed", String(!degradation));
  degradationModeButton.setAttribute("aria-pressed", String(degradation));
  expectedModelField.hidden = !degradation;
  setText("copyTitle", degradation ? t.degradationCopyTitle : t.copyTitle);
  updateInputStatus();
  if (activeAnalysis) renderLoading();
  else if (lastResult && (!degradation || expectedModelSelect.value)) renderResult(lastResult);
  else renderEmptyState();
}

function setLanguage(nextLanguage) {
  language = nextLanguage;
  const t = currentCopy();
  document.documentElement.lang = t.htmlLang;
  document.title = t.documentTitle;
  languageButton.textContent = t.languageButton;
  languageButton.setAttribute("aria-label", t.languageLabel);
  setText("platformLabel", t.platformLabel);
  platformSelect.options[0].textContent = automaticCopy[language].autoOption;
  setText("methodNav", t.methodNav);
  setText("pelicanLabel", language === "zh" ? "鹈鹕测智" : "Pelican ride");
  document.querySelector("#pelicanNav").href = language === "zh" ? "./pelican.html" : "./pelican.html?lang=en";
  setText("brandStudy", t.brandStudy);
  setText("aboutNav", t.aboutNav);
  modeSwitch.setAttribute("aria-label", t.modeLabel);
  identifyModeButton.textContent = t.identifyMode;
  degradationModeButton.textContent = t.degradationMode;
  setText("expectedModelLabel", t.expectedModelLabel);
  setText("expectedModelHint", t.expectedModelHint);
  expectedModelSelect.options[0].textContent = t.expectedModelPlaceholder;
  document.querySelector("#page-title").innerHTML = t.pageTitle;
  setText("introCopy", t.introCopy);
  previousSample.setAttribute("aria-label", t.previousSample);
  nextSample.setAttribute("aria-label", t.nextSample);
  renderSample();
  setText("sampleCount", t.sampleCount);
  const showGemini = platform !== "codex";
  document.querySelector("#resultsJump").hidden = !showGemini;
  document.querySelector("#geminiTest").hidden = !showGemini;
  setText("resultsLabel", t.resultsLabel);
  setText("validationSummary", showGemini ? t.resultsSummary : t.validationSummary);
  setText("testCaption", t.testCaption);
  setText("testIntro", t.testIntro);
  setText("testLimit", t.testLimit);
  document.querySelectorAll("#geminiTest thead th, #geminiTest tfoot th")
    .forEach((el, i) => { el.textContent = t.testHeaders[i]; });
  setText("routeNotice", t.routeNotice);
  setText("profileLabel", t.profile);
  profileSelect.options[0].textContent = t.pairsProfile;
  profileSelect.options[1].textContent = t.currentProfile;
  profileSelect.options[2].textContent = t.historicalProfile;
  setText("modelSimilarityNote", t.modelSimilarityNote);
  setText("modelSimilaritySource", t.modelSimilaritySource);
  similaritySource.href = platform === "codex" ? codexSimilarityUrl
    : "https://github.com/wangchao0708/TraceOne/blob/main/app/docs/open48.md";
  setText("copyKicker", t.copyKicker);
  copyButton.textContent = t.copyButton;
  setText("expandPrompt", t.expandPrompt);
  setText("collapsePrompt", t.collapsePrompt);
  setText("pasteKicker", t.pasteKicker);
  setText("pasteTitle", t.pasteTitle);
  updateProfileCopy();
  setText("principle1Title", t.principle1Title);
  setText("principle2Title", t.principle2Title);
  setText("principle3Title", t.principle3Title);
  setText("principle3Copy", t.principle3Copy);
  setText("aboutPrefix", t.aboutPrefix);
  setText("aboutSuffix", t.aboutSuffix);
  setText("footerCopy", t.footerCopy);
  setMode(mode);
}

function updateProfileCopy() {
  const t = currentCopy();
  const pairs = profileSelect.value === "pairs48";
  sampleFigure.hidden = !pairs;
  const prompt = activePrompt();
  promptText.textContent = prompt;
  promptPreview.textContent = prompt.split("\n\n", 1)[0];
  responseInput.placeholder = pairs ? t.pairsPlaceholder : t.placeholder;
  setText("principle1Copy", pairs ? t.pairsPrinciple : t.principle1Copy);
  setText("principle2Copy", pairs ? t.pairsRanking : t.principle2Copy);
  for (const option of expectedModelSelect.options) {
    if (!option.value) continue;
    option.disabled = pairs ? option.value === "gpt-5.5"
      : option.value === "gpt-6.3-astra" || (profileSelect.value === "historical" && !TARGET_MODELS.includes(option.value));
  }
  if (expectedModelSelect.selectedOptions[0]?.disabled) expectedModelSelect.value = "";
}

function updateAnalyzeButton() {
  const t = currentCopy();
  const degradation = mode === "degradation";
  analyzeButton.disabled = Boolean(activeAnalysis) || !responseInput.value.trim()
    || (degradation && !expectedModelSelect.value);
  analyzeButton.textContent = activeAnalysis ? t.analyzing : degradation ? t.analyzeDegradation : t.analyze;
}

function updateInputStatus() {
  const length = responseInput.value.trim().length;
  const t = currentCopy();
  const missingModel = mode === "degradation" && !expectedModelSelect.value;
  updateSampleButton();
  updateAnalyzeButton();
  inputStatus.textContent = missingModel ? t.chooseModel : length ? t.input(length) : t.waiting;
}

function candidateWeights(result, models) {
  const scores = result.adapter.adapterScores;
  if (scores && Object.keys(scores).length) {
    if (models === TARGET_MODELS) return targetRelativeWeights(scores);
    const peak = Math.max(...models.map((model) => scores[model] ?? -Infinity));
    const weights = models.map((model) => Math.exp((scores[model] ?? -Infinity) - peak));
    const total = weights.reduce((a, b) => a + b, 0);
    if (total > 0) return weights.map((value) => value / total);
  }
  const candidateMap = new Map(
    result.adapter.outerGuard.candidates.map((candidate) => [candidate.model, candidate.closedSetProbability]),
  );
  const values = models.map((model) => candidateMap.get(model) ?? 0);
  const total = values.reduce((sum, value) => sum + value, 0) || 1;
  return values.map((value) => value / total);
}

function unknownReason(result) {
  const t = currentCopy().unknownReasons;
  const errors = result.parsed.errors;
  if (errors.some((error) => error.startsWith("invalid_json") || error === "missing_grid_array")) return t.invalid;
  if (result.parsed.numbers.length < 280 || result.parsed.numbers.length > 350) return t.short(result.parsed.numbers.length);
  if (result.supportPath === "optimized_margin") return t.adapter;
  if (result.supportPath === "optimized_rejected") return t.support;
  if (result.supportPath === "invalid") return t.generic;
  const reasons = result.adapter.outerGuard.guardReasons;
  if (reasons.includes("guard_model_won")) return t.guard;
  if (reasons.includes("low_absolute_similarity")) return t.similarity;
  if (result.adapter.outerGuard.status === "identified" && result.adapter.status === "unknown") return t.adapter;
  if (result.supportPath === "rejected") return t.support;
  return t.generic;
}

function formatNumber(value, digits = 2) {
  return Number.isFinite(value) ? value.toFixed(digits) : "—";
}

function candidateRow(model, width, percent, primary) {
  const name = MODEL_DISPLAY_NAMES[model];
  return `<div class="candidate-row${primary}">
    <span title="${name}">${name}</span>
    <div class="bar-track"><div class="bar-fill" style="--width:${width.toFixed(2)}%"></div></div>
    <span class="candidate-value">${percent}%</span>
  </div>`;
}

function geminiRanking(payload, t) {
  if (!payload.scores?.length) return "";
  const peak = Math.max(...payload.scores);
  const weights = payload.scores.map(score => Math.exp((score - peak) * 1.35));
  const total = weights.reduce((sum, value) => sum + value, 0);
  const ranked = payload.routes.map((model, i) => ({model, percent: 100 * weights[i] / total}))
    .sort((a, b) => b.percent - a.percent);
  return `<details class="route-ranking"><summary>${t.candidates}</summary>
    <p>${t.relativeOnly}</p><div class="candidate-list">
      ${ranked.map(({model, percent}) => candidateRow(model, percent, Math.round(percent), model === payload.label ? " primary" : "")).join("")}
    </div></details>`;
}

function candidateMarkup(result) {
  const t = currentCopy();
  const models = result.historical || result.label === "gpt-5.5" ? TARGET_MODELS : DISPLAY_MODELS.filter((m) => m !== "gpt-5.5");
  const weights = candidateWeights(result, models);
  const maximum = Math.max(...weights, 1e-12);
  return `
    <div class="distribution">
      <div class="distribution-title">
        <h3>${t.candidates}</h3>
        <span>${t.relativeOnly}</span>
      </div>
      <div class="candidate-list">
        ${models.map((model, index) => {
          const primary = model === (result.label ?? result.adapter.label) ? " primary" : "";
          const width = Math.max(3, (weights[index] / maximum) * 100);
          return candidateRow(model, width, Math.round(weights[index] * 100), primary);
        }).join("")}
      </div>
    </div>`;
}

function resultPresentation(result) {
  const t = currentCopy();
  const identified = result.status === "identified";
  const overlapWarning = ["gpt-6-astra", "gpt-6.1-sol"].includes(result.label) ? ` ${t.astraOverlapWarning}` : "";
  if (mode === "identity") {
    return {
      pillClass: identified ? "" : " unknown",
      pillText: identified ? t.identified : t.unknown,
      title: identified ? MODEL_DISPLAY_NAMES[result.label] : t.unknownTitle,
      comparison: "",
      warning: result.label?.startsWith("gemini-") ? t.geminiWarning : t.warning + overlapWarning,
    };
  }

  const expected = expectedModelSelect.value;
  const expectedName = MODEL_DISPLAY_NAMES[expected] ?? expected;
  const predictedName = identified ? MODEL_DISPLAY_NAMES[result.label] : t.unknownTitle;
  const comparison = `<div class="comparison-card">
    <div><span>${t.selectedModel}</span><strong>${expectedName}</strong></div>
    <span class="comparison-arrow" aria-hidden="true">→</span>
    <div><span>${t.predictedModel}</span><strong>${predictedName}</strong></div>
  </div>`;
  const gemini = result.label?.startsWith("gemini-");
  const closelyRelated = gemini
    ? ["gemini-4-carbon-low", "gemini-pro-orchestrator-argon"]
    : ["gpt-6-astra", "gpt-6.1-sol", "gpt-6.1-terra"];
  const ambiguousPair = expected !== result.label
    && closelyRelated.includes(expected) && closelyRelated.includes(result.label);
  const unreliableCurrentRoute = profileSelect.value === "current"
    && [expected, result.label].includes("gpt-6.1-sol");
  const partialMismatch = expected !== result.label && result.pairs && !result.pairs.valid;
  if (!identified || ambiguousPair || unreliableCurrentRoute || partialMismatch) {
    return {
      pillClass: " unknown",
      pillText: t.degradationUnknown,
      title: t.degradationUnknown,
      comparison,
      warning: ambiguousPair && gemini
        ? t.carbonOverlapWarning : t.degradationWarning + overlapWarning,
    };
  }
  const matches = result.label === expected;
  return {
    pillClass: matches ? "" : " alert",
    pillText: matches ? t.noDegradation : t.suspectedDegradation,
    title: matches ? t.noDegradation : t.suspectedDegradation,
    comparison,
    warning: gemini ? t.geminiWarning : t.degradationWarning + overlapWarning,
  };
}

// Only catalogued labels with both Low and High originals have deep links.
// The hash is constructed from the registered identifier, never the response.
function galleryLink(model) {
  const hash = fingerprintPair(model);
  if (!hash) return "";
  const name = MODEL_DISPLAY_NAMES[model];
  const title = language === "zh" ? name + " 的鹈鹕作品对照" : "Pelican comparison for " + name;
  const label = language === "zh" ? "鹈鹕对照 · Low / High" : "Pelicans · Low / High";
  const path = "./pelican.html" + (language === "en" ? "?lang=en" : "");
  return `<a class="gallery-compare" href="${path}${hash}"
    target="_blank" rel="noopener noreferrer" aria-label="${title} · Low / High" title="${title}">
    ${label}<svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3 13L13 3M4 3H13V12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
    </svg></a>`;
}

function pairMetric(payload, t) {
  if (Number.isFinite(payload.reviewMargin)) {
    const gap = payload.reviewMargin;
    const value = gap !== 0 && Math.abs(gap) < .0005
      ? (gap < 0 ? "−0.000…" : "+0.000…") : formatNumber(gap, 3);
    return [t.marginLabel, value + " / 0"];
  }
  if (payload.path === "carbon_argon" || payload.path === "open_brand") {
    const brands = payload.path === "open_brand";
    return language === "zh"
      ? ["复核依据", brands ? "品牌偏离" : "数字与品牌"]
      : ["Cross-check", brands ? "Brand mismatch" : "Pairs"];
  }
  const display = Number.isFinite(payload.support)
    ? formatNumber(payload.support, 3) + " / " + formatNumber(payload.threshold, 3) : "—";
  return [t.pairsSupport, display];
}

function renderPairsResult(result) {
  const t = currentCopy();
  const view = resultPresentation(result);
  const payload = result.pairs;
  const source = platform === "auto" && payload.platform ? platformNames[payload.platform] : "";
  const [metricName, metricValue] = pairMetric(payload, t);
  const held = ["number_mismatch", "outside_archive", "weak_partial", "open_unknown", "open_brand"].includes(payload.path);
  const detail = result.status === "identified" ? (payload.valid ? "" : t.pairsPartial)
    : held ? t[payload.path] : payload.path === "invalid" ? t.pairsInvalid : t.pairsUnsupported;
  const hint = result.status === "unknown" && !held
    ? (payload.path === "invalid" ? t.invalidPairsHint : t.unsupportedPairsHint) : "";
  resultPanel.dataset.state = "result";
  resultPanel.innerHTML = `<div class="result-content">
    <div class="verdict-topline"><span class="status-pill${view.pillClass}">${view.pillText}</span>
      <span class="privacy-label">${t.local}</span></div>
    <p class="step-kicker result-kicker">${t.resultKicker}${source ? " · " + source : ""}</p>
    <h2 class="model-name">${view.title}</h2>
    ${view.comparison}
    <div class="metrics-grid">
      <div class="metric"><span>${t.pairsFormat}</span><strong>${payload.used} / 48</strong></div>
      <div class="metric"><span>${metricName}</span><strong>${metricValue}</strong></div>
    </div>
    ${payload.routes ? geminiRanking(payload, t) : ""}
    ${detail ? `<div class="error-detail">${detail}${hint ? `<p>${hint}</p>` : ""}</div>` : ""}
    <p class="result-warning">${Number.isFinite(payload.reviewMargin) ? t.marginNote + " " : ""}${view.warning}</p>
    <div class="result-actions">${galleryLink(result.label)}<button class="reset-button" id="resetButton" type="button">${t.reset}</button></div>
  </div>`;
  document.querySelector("#resetButton").addEventListener("click", resetExperience);
}

function renderResult(result) {
  if (result.pairs) { renderPairsResult(result); return; }
  const t = currentCopy();
  const identified = result.status === "identified";
  const presentation = resultPresentation(result);
  const similarity = result.adapter.outerGuard.similarity ?? 0;
  const orbit = Math.max(0, Math.min(1, similarity));
  const boundedRepair = result.parsed.repairs?.some((repair) =>
    ["outer_brace", "outer_array_end", "malformed_expression", "invisible_separator"].includes(repair));
  const formatNote = result.parsed.valid ? ""
    : `<div class="error-detail">${boundedRepair ? t.repairWarning : t.formatWarning}</div>`;
  const reason = identified ? "" : `<div class="error-detail">${unknownReason(result)}</div>`;
  const supportValue = Number.isFinite(result.supportDistance)
    ? `${formatNumber(result.supportDistance, 1)} / ${formatNumber(result.supportThreshold, 1)}`
    : "—";

  resultPanel.dataset.state = "result";
  resultPanel.innerHTML = `
    <div class="result-content">
      <div class="verdict-topline">
        <span class="status-pill${presentation.pillClass}">${presentation.pillText}</span>
        <span class="privacy-label">${t.local}</span>
      </div>
      <p class="step-kicker result-kicker">${t.resultKicker}</p>
      <h2 class="model-name">${presentation.title}</h2>
      ${presentation.comparison}
      <div class="confidence-orbit" style="--orbit:${(orbit * 100).toFixed(1)}%">
        <div class="orbit-value"><strong>${Math.round(orbit * 100)}%</strong><span>${t.similarity}</span></div>
      </div>
      <div class="metrics-grid">
        <div class="metric"><span>${t.format}</span><strong>${result.parsed.numbers.length} / 315</strong></div>
        <div class="metric"><span>${t.margin}</span><strong>${formatNumber(result.adapter.adapterMargin, 3)}</strong></div>
        <div class="metric"><span>${t.support}</span><strong>${supportValue}</strong></div>
      </div>
      ${candidateMarkup(result)}
      ${reason}${formatNote}
      <p class="result-warning">${presentation.warning}</p>
      <div class="result-actions"><button class="reset-button" id="resetButton" type="button">${t.reset}</button></div>
    </div>`;
  document.querySelector("#resetButton").addEventListener("click", resetExperience);
}

function renderError() {
  const t = currentCopy();
  resultPanel.dataset.state = "result";
  resultPanel.innerHTML = `<div class="result-content">
    <span class="status-pill unknown">${t.unknown}</span>
    <h2 class="model-name">${t.errorTitle}</h2>
    <p class="verdict-copy">${t.errorCopy}</p>
  </div>`;
}

function renderLoading() {
  const t = currentCopy();
  resultPanel.dataset.state = "result";
  resultPanel.innerHTML = `<div class="result-loading"><div><div class="loading-ring"></div><h2>${t.loadingTitle}</h2><p>${t.loadingCopy}</p></div></div>`;
}

async function runAnalysis(responseText) {
  const request = Symbol();
  activeAnalysis = request;
  lastResult = null;
  updateAnalyzeButton();
  renderLoading();
  try {
    const profile = profileSelect.value;
    let result;
    if (profile === "pairs48") {
      const pairs = platform === "auto" ? await identifyMixedOnline(responseText)
        : platform === "antigravity" ? await identifyAntigravityOnline(responseText)
        : await identifyCodexOnline(responseText);
      result = {pairs, status: pairs.label ? "identified" : "unknown", label: pairs.label};
    } else {
      const artifacts = await loadArtifacts();
      result = profile === "historical"
        ? { ...identifyWithArtifacts(responseText, artifacts), historical: true }
        : identifyCurrentProfile(responseText, { ...artifacts, current: await loadCurrentProfile() });
    }
    if (activeAnalysis !== request) return result;
    lastResult = result;
    if (mode === "identity" || expectedModelSelect.value) renderResult(result);
    else renderEmptyState();
    const used = result.pairs?.used ?? result.parsed.numbers.length;
    const size = result.pairs ? 48 : 315;
    const valid = result.pairs?.valid ?? result.parsed.valid;
    inputStatus.textContent = `${used} / ${size}${valid ? " JSON" : ""}`;
    if (window.innerWidth <= 820) resultPanel.scrollIntoView({ behavior: "smooth", block: "start" });
    return result;
  } catch (error) {
    console.error(error);
    if (activeAnalysis === request) renderError();
    throw error;
  } finally {
    if (activeAnalysis === request) {
      activeAnalysis = null;
      updateAnalyzeButton();
    }
  }
}

function invalidateResult() {
  activeAnalysis = null;
  lastResult = null;
  if (resultPanel.hasAttribute("data-state")) renderEmptyState();
  updateInputStatus();
}

function resetExperience() {
  loadedSample = null;
  responseInput.value = "";
  invalidateResult();
  responseInput.focus();
}

function updateSampleButton() {
  const t = currentCopy();
  const hasOwnResponse = Boolean(responseInput.value.trim()) && loadedSample !== responseInput.value;
  const isLoaded = loadedSample === currentSamples()[sampleIndex].response && loadedSample === responseInput.value;
  sampleButton.disabled = hasOwnResponse || isLoaded;
  sampleButton.textContent = isLoaded ? t.loadedSample : t.loadSample;
  sampleButton.title = hasOwnResponse ? t.protectResponse : "";
}

function renderSample() {
  const samples = currentSamples();
  const sample = samples[sampleIndex];
  setText("sampleMeta", `${currentCopy().sampleCaption} · ${sampleIndex + 1} / ${samples.length}`);
  setText("sampleModel", MODEL_DISPLAY_NAMES[sample.model]);
  // Some public Gemini replies contain a Markdown fence. Only the chart unwraps it.
  const chartData = sample.response.trim().replace(/^```(?:json)?\s*([\s\S]*?)\s*```$/i, "$1");
  samplePlot.replaceChildren(...JSON.parse(chartData).map(([number]) => {
    const bar = document.createElement("i");
    bar.style.height = `${number / 355 * 100}%`;
    return bar;
  }));
  updateSampleButton();
}

function stepSample(direction) {
  const count = currentSamples().length;
  sampleIndex = (sampleIndex + direction + count) % count;
  renderSample();
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    samplePlot.animate([{ opacity: .35, transform: `translateX(${direction * 7}px)` },
      { opacity: 1, transform: "translateX(0)" }], { duration: 160, easing: "ease-out" });
  }
}

previousSample.addEventListener("click", () => stepSample(-1));
nextSample.addEventListener("click", () => stepSample(1));
sampleFigure.addEventListener("keydown", (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  event.preventDefault();
  stepSample(event.key === "ArrowLeft" ? -1 : 1);
});

let swipeStart = null;
sampleFigure.addEventListener("pointerdown", (event) => {
  swipeStart = event.pointerType === "touch" && event.isPrimary && !event.target.closest("button")
    ? { id: event.pointerId, x: event.clientX, y: event.clientY } : null;
});
sampleFigure.addEventListener("pointercancel", () => { swipeStart = null; });
sampleFigure.addEventListener("pointerup", (event) => {
  const start = swipeStart;
  swipeStart = null;
  if (!start || start.id !== event.pointerId) return;
  const dx = event.clientX - start.x;
  const dy = event.clientY - start.y;
  if (Math.abs(dx) >= 40 && Math.abs(dx) > 1.5 * Math.abs(dy)) stepSample(dx < 0 ? 1 : -1);
});

sampleButton.addEventListener("click", () => {
  if (sampleButton.disabled || profileSelect.value !== "pairs48") return;
  loadedSample = currentSamples()[sampleIndex].response;
  responseInput.value = loadedSample;
  invalidateResult();
  responseInput.focus();
  responseInput.scrollIntoView({ block: "center", behavior: "instant" });
});

copyButton.addEventListener("click", async () => {
  const t = currentCopy();
  try {
    await navigator.clipboard.writeText(activePrompt());
    copyButton.textContent = t.copied;
    setTimeout(() => { copyButton.textContent = currentCopy().copyButton; }, 1600);
  } catch {
    promptDisclosure.open = true;
    promptText.focus();
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(promptText);
    selection.removeAllRanges();
    selection.addRange(range);
    copyButton.textContent = t.manualCopy;
  }
});

responseInput.addEventListener("input", () => {
  loadedSample = null;
  invalidateResult();
});
responseInput.addEventListener("keydown", (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key === "Enter" && !analyzeButton.disabled) {
    event.preventDefault();
    void runAnalysis(responseInput.value).catch(() => {});
  }
});
analyzeButton.addEventListener("click", () => { void runAnalysis(responseInput.value).catch(() => {}); });
identifyModeButton.addEventListener("click", () => setMode("identity"));
degradationModeButton.addEventListener("click", () => setMode("degradation"));
expectedModelSelect.addEventListener("change", () => {
  updateInputStatus();
  if (lastResult && expectedModelSelect.value) renderResult(lastResult);
  else if (!expectedModelSelect.value) renderEmptyState();
});
platformSelect.addEventListener("change", () => switchPlatform(platformSelect.value));
profileSelect.addEventListener("change", () => {
  invalidateResult();
  updateProfileCopy();
  setMode(mode);
});
languageButton.addEventListener("click", () => setLanguage(language === "zh" ? "en" : "zh"));

function registerWebMCP() {
  const context = document.modelContext;
  if (!context?.registerTool) return;
  const lifecycle = new AbortController();
  const register = (tool) => Promise.resolve(context.registerTool(tool, { signal: lifecycle.signal })).catch(console.error);
  void register({
    name: "get_traceone_identity_prompt",
    title: "Get TraceOne identity prompt",
    description: "Return the exact question and the platform and profile selected in TraceOne.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, untrustedContentHint: false },
    execute() {
      return {platform, profile: profileSelect.value, prompt: activePrompt(), expectedShape: profileSelect.value === "pairs48"
        ? "48 [integer, brand name] pairs" : "9 arrays × 35 integers"};
    },
  });
  void register({
    name: "analyze_traceone_model_response",
    title: "Analyze model response",
    description: "Analyze a TraceOne response using the platform and profile selected on the page, and update the result panel.",
    inputSchema: {
      type: "object",
      properties: { response: { type: "string", minLength: 2, description: "The complete JSON response from the tested model." } },
      required: ["response"],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: false, untrustedContentHint: true },
    async execute(input) {
      if (!input || typeof input.response !== "string" || input.response.trim().length < 2) {
        throw new Error("response must be a non-empty JSON string");
      }
      loadedSample = null;
      responseInput.value = input.response;
      updateInputStatus();
      const selected = {platform, profile: profileSelect.value};
      const result = await runAnalysis(input.response);
      return {
        ...selected,
        ...(selected.platform === "auto" ? {predictedPlatform: result.pairs.platform} : {}),
        status: result.status,
        label: result.label,
        ...(result.pairs
          ? {usablePairs: result.pairs.used, formatCompliant: result.pairs.valid, supportPath: result.pairs.path}
          : {usableNumbers: result.parsed.numbers.length, formatCompliant: result.parsed.valid, supportPath: result.supportPath}),
      };
    },
  });
}

const validation = document.querySelector("#validation");
document.querySelector("#resultsJump").addEventListener("click", () => {
  validation.open = true;
});
if (location.hash === "#validation") validation.open = true;

platformSelect.value = "auto";
switchPlatform("auto");
registerWebMCP();
