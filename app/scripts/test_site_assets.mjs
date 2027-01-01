import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { identifyCodex, preparePairs48 } from "../dist/pairs48.js";
import { PUBLIC_SAMPLES } from "../dist/public-samples.js";
import { ANTIGRAVITY_SAMPLES } from "../dist/antigravity.js";
import { fingerprintPair, groupOriginals, parsePairFragment } from "../dist/pelican-models.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (relativePath) => fs.readFileSync(path.join(root, relativePath));
const text = (relativePath) => read(relativePath).toString("utf8");
const hash = (relativePath) => crypto.createHash("sha256").update(read(relativePath)).digest("hex");

const mirroredAssets = [
  "unified_bank_v2_16.json",
  "codex_low_v8_optimized.json",
  "codex_low_current.json",
  "codex_low_gpt62.json",
];
const requiredAssets = [
  ...mirroredAssets, "open48.json", "open48-prior.json", "pairs48-gemini-v3.json", "codex-support-v1.json", "astra63-v1.json", "pairs48-v1.json", "pairs48-v1-core.json", "pairs48-v1-expanded.json", "pairs48-gemini-v1.json", "pairs48-gemini-v2.json",
];
const deployedAssets = fs.readdirSync(path.join(root, "dist/data")).filter((name) => name.endsWith(".json"));
if (JSON.stringify(deployedAssets.sort()) !== JSON.stringify(requiredAssets.sort())) {
  throw new Error("site data directory contains missing or superseded model assets");
}
for (const asset of mirroredAssets) {
  const sourceHash = hash(`src/traceone/data/${asset}`);
  const siteHash = hash(`dist/data/${asset}`);
  if (sourceHash !== siteHash) throw new Error(`${asset} is not synchronized`);
}

const html = text("dist/index.html");
const css = text("dist/styles.css");
const app = text("dist/app.js");
assert(app.includes('from "./review48-open.js"'), "The website must use the R4.3 scorer");
assert(html.includes('id="geminiTest"') && app.includes("open_unknown") && app.includes("open_brand"));
assert(app.includes("Number.isFinite(payload.reviewMargin)"), "Use the actual review margin");
const panel = JSON.parse(text("config/release-open48.json")).panels.C;
const comparison = html.match(/<div id="geminiTest">([\s\S]*?)<\/table>/)?.[1];
const cells = [...comparison.matchAll(/<th scope="row">([^<]+)<\/th>(.*)<\/tr>/g)];
assert.equal(cells.length, 5);
for (const [,name,markup] of cells) {
  const stats = name === "合计" ? panel.total : panel.byModel[name];
  assert(stats && stats.attempts === stats.returned, name);
  const expected = ["id", "rejected", "fa"].map(key => stats[key][1] + "/" + stats.attempts);
  assert.deepEqual([...markup.matchAll(/<td>([^<]+)<\/td>/g)].map(row => row[1]), expected, name);
}
const platformOptions = html.match(/<select\b[^>]*\bid="platformSelect"[^>]*>([\s\S]*?)<\/select>/)?.[1];
assert(platformOptions, "the platform selector must be available in the page header");
assert.deepEqual(
  [...platformOptions.matchAll(/<option\b[^>]*\bvalue="([^"]+)"/g)].map(match => match[1]),
  ["auto", "codex", "antigravity"],
);
assert(html.indexOf('id="platformSelect"') < html.indexOf("</header>"), "both platforms must be reachable from the header");
const promptDisclosure = html.match(/<details class="prompt-disclosure" id="promptDisclosure">([\s\S]*?)<\/details>/)?.[1];
if (!promptDisclosure?.includes('id="promptPreview"') || !promptDisclosure.includes("<summary")) {
  throw new Error("prompt must have a preview and a disclosure that starts closed");
}
if (!app.includes("navigator.clipboard.writeText(activePrompt())") || !app.includes("promptDisclosure.open = true;")) {
  throw new Error("copy must use the full question and reveal it if clipboard access fails");
}
const promptMatch = promptDisclosure.match(/<div class="prompt-box" id="promptText"[^>]*>([\s\S]*?)<\/div>/);
if (!promptMatch) throw new Error("prompt box not found");
const normalize = (value) => value.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const exactPairs = promptMatch[1].replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&");
if (exactPairs !== text("prompts/identity-pairs48-v1.txt")) throw new Error("visible 48-pair prompt was changed");
const publicRows = text("data/public/confirmation-pairs48-v1.jsonl").trim().split("\n").map(line => JSON.parse(line));
const newRows = text("data/public/confirmation-astra63-v1.jsonl").trim().split("\n").map(line => JSON.parse(line));
const extension = JSON.parse(text("dist/data/astra63-v1.json"));
const scoringData = preparePairs48(JSON.parse(text("dist/data/pairs48-v1.json")));
assert.deepEqual(PUBLIC_SAMPLES.map(sample => sample.model).sort(), [...scoringData.legacy.rank.routes, extension.route].sort(),
  "the gallery must have exactly one sample per current route");
assert.equal(PUBLIC_SAMPLES[0].model, "gpt-6.3-astra");
for (const {model, response} of PUBLIC_SAMPLES) {
  assert([...publicRows, ...newRows].some(row => row.requested === model && row.label === model && row.response === response),
    `the ${model} sample must exactly match a correctly identified public response`);
  const result = identifyCodex(response, scoringData, extension);
  assert.equal(result.label, model);
  assert.equal(result.valid, true);
  assert.equal(result.used, 48);
}
for (const id of ["previousSample", "sampleModel", "nextSample", "samplePlot", "loadSample"]) {
  assert(html.includes(`id="${id}"`), `the sample gallery is missing ${id}`);
}
const legacyTemplate = html.match(/<template id="historicalPrompt">([\s\S]*?)<\/template>/);
if (!legacyTemplate) throw new Error("historical question is missing");
const visiblePrompt = normalize(legacyTemplate[1]);
const promptFile = normalize(text("prompts/identity-replacement-v1.txt"));
if (visiblePrompt !== promptFile) throw new Error("visible prompt differs from identity-replacement-v1.txt");
if (hash("src/traceone/data/identity-replacement-v1.txt") !== hash("prompts/identity-replacement-v1.txt")) {
  throw new Error("packaged CLI prompt differs from the current web/collection prompt");
}
if (!visiblePrompt.includes("make 315 independent")
    || !app.includes("identifyWithArtifacts(responseText, artifacts)")
    || !app.includes("identifyCurrentProfile(responseText")
    || !app.includes("await identifyCodexOnline(responseText)")
    || !app.includes("await identifyMixedOnline(responseText)")
    || !app.includes("await identifyAntigravityOnline(responseText)")
    || !app.includes('profileSelect.value === "pairs48" ? PAIRS48_PROMPT')
    || !html.includes('<option value="pairs48">')
    || app.includes("identifyLongWithArtifacts")) {
  throw new Error("the site must default to 48 pairs and preserve both 315-number profiles");
}

for (const marker of ["identifyMode", "degradationMode", "expectedModel", "profileSelect"]) {
  if (!html.includes(`id="${marker}"`)) throw new Error(`${marker} control is missing`);
}
if (!html.includes('id="routeNotice"') || !app.includes('setText("routeNotice", t.routeNotice)')
    || !app.includes("astraOverlapWarning")) {
  throw new Error("the Astra/GPT-6.1 Sol overlap must be disclosed in both languages and modes");
}
if (!html.includes('value="gpt-6.1-sol"') || !app.includes("ambiguousPair")) {
  throw new Error("the eighth option and conservative pair-mismatch verdict are required");
}
if (!app.includes("unreliableCurrentRoute")) {
  throw new Error("current GPT-6.1 Sol comparisons must remain inconclusive");
}
for (const model of ["gpt-6-sol", "gpt-6-luna", "gpt-6.1-terra", "gpt-6.2-sol", "gpt-6.2-astra", "gpt-6.3-astra"]) {
  if (!html.includes(`value="${model}"`) || !app.includes(`"${model}"`)) {
    throw new Error(`${model} is missing from the page`);
  }
}
if (!html.includes('wrap="off"')) throw new Error("response textarea must disable visual wrapping");
const promptRule = css.match(/\.prompt-box\s*\{([^}]*)\}/)?.[1] ?? "";
if (!promptRule.includes("white-space: pre-wrap")) throw new Error("prompt must preserve the numbered lines without horizontal dragging");
if (promptRule.includes("overflow-x: auto")) throw new Error("prompt must not require horizontal dragging");
if (!css.includes("white-space: pre")) throw new Error("response textarea must preserve unwrapped input");
const modelNameRule = css.match(/\.model-name\s*\{([^}]*)\}/)?.[1] ?? "";
if (!modelNameRule.includes("white-space: nowrap")) throw new Error("result title must stay on one line");
if (!modelNameRule.includes("text-align: center")) throw new Error("result title must be centered");
if (app.includes("presentation.verdict")) throw new Error("result subtitle must not be rendered");
const aboutMatch = html.match(/<section class="about-section"[^>]*>([\s\S]*?)<\/section>/);
if (!aboutMatch || normalize(aboutMatch[1]) !== "TraceOne 建立在 ModelTrace 的优秀开源工作之上。") {
  throw new Error("ModelTrace acknowledgement must contain exactly one compact sentence");
}
for (const conclusion of ["指纹一致", "指纹异常", "无法判断"]) {
  if (!app.includes(conclusion)) throw new Error(`${conclusion} conclusion is missing`);
}
for (const overclaim of ["未发现降智", "疑似降智", "No degradation detected", "Suspected degradation"]) {
  if (app.includes(overclaim)) throw new Error(`${overclaim} must not be presented as a web verdict`);
}

const manifest = JSON.parse(text(".openai/hosting.json"));
if (manifest.static?.directory !== "dist") throw new Error("hosting static directory is not dist");
if (!manifest.project_id) throw new Error("hosting project_id is missing");
if (!fs.existsSync(path.join(root, "dist/index.html"))) throw new Error("dist/index.html is missing");

console.log(JSON.stringify({
  mirroredAssets: mirroredAssets.length,
  publicSampleRoutes: PUBLIC_SAMPLES.length,
  promptSynchronized: true,
  dualModeWorkflow: true,
  collapsiblePrompt: true,
  oneLineResultTitle: true,
  hostingManifest: true,
}));

// Gallery deep links cover the intersection of both catalogues and only that set.
const originals = groupOriginals(JSON.parse(text("dist/pelicans.json")));
const links = [...PUBLIC_SAMPLES, ...ANTIGRAVITY_SAMPLES].map(sample => sample.model);
let available = 0;
for (const id of links) {
  const works = originals.find(g => g.id === id)?.works ?? [];
  const fragment = fingerprintPair(id);
  if (!["low", "high"].every(e => works.some(w => w.effort === e))) {
    assert.equal(fragment, null);
    continue;
  }
  const targets = parsePairFragment(fragment, originals);
  assert.deepEqual(targets.map(t => [t.group.id, t.work.effort]), [[id, "low"], [id, "high"]]);
  available++;
}
assert.deepEqual([links.length, available], [18, 15]);
for (const id of [null, "unknown", "claude-opus-5-5-low", "claude-sonnet-5-5-low"]) {
  assert.equal(fingerprintPair(id), null);
}
assert(app.includes("galleryLink(result.label)") && app.includes("fingerprintPair(model)"));
assert(html.includes("app.js?v=" + hash("dist/app.js").slice(0, 12)));
assert(html.includes("styles.css?v=" + hash("dist/styles.css").slice(0, 12)));
assert(app.includes("pelican-models.js?v=" + hash("dist/pelican-models.js").slice(0, 12)));
console.log("Verified Low/High comparison links for", available, "identified models");
