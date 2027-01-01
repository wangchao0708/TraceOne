// Generated locally by open48/assemble.py from the pinned R3.1 scorer.
import {compileOpen, reviewOpen, reviseOpen} from "./open48-model.js";
/** R3.1. A shared Gemini check in Auto and manual Antigravity.
 * The manual path cannot select or load a Codex classifier. */
import {preparePairs48} from "./antigravity-pairs48.js";
import {PAIRS48_PROMPT} from "./pairs48-prompt.js";
import {identifyCodexOnline as rankCodexOnline} from "./pairs48.js";
import {automaticEvidence, selectPlatform, refineGemini, combine} from "./mixed48.js";

// Keep the support thresholds of the last published reference as floors.
// Pass the matching R2 refit for model exclusions and null only for R3 replay.
// No extra network request is needed for the standard seven-model bank.
const published = {legacy: {guard: {threshold: .18}}, expanded: {guard: {threshold: .31}}};
export function prepareReview(data, prior = published) {
  if (prior === published && data.routes.length !== 7) throw Error("Missing paired R2 refit");
  if (prior?.routes && prior.routes.join() !== data.routes.join()) throw Error("Different model lists");
  const {points: refs, labels, routes, dual} = data.legacy.rank;
  const rank = {...data.expanded.rank, refs, labels, routes, dual};
  const guard = key => {
    const original = data[key].guard;
    if (!prior) return original;
    return {...original, threshold: Math.max(original.threshold, prior[key].guard.threshold)};
  };
  return preparePairs48({...data,
    legacy: {...data.legacy, guard: guard("legacy")},
    expanded: {...data.expanded, rank, guard: guard("expanded")},
  });
}

const z = (loss, [mean, sd]) => (loss - mean) / sd;
function abstain(result, path) {
  return {label: null, platform: null, path, valid: result.valid, used: result.used, fenced: result.fenced};
}

const ranges = Array.from(PAIRS48_PROMPT.matchAll(/^\d+\. (\d+)-(\d+) /gm), m => [+m[1], +m[2]]);
// For each of the four ranges, compare the smoothed reference frequencies
// with uniform draws. This is an anomaly score, not an identity probability.
const intervals = new Map();
for (const [i, [lo, hi]] of ranges.entries()) {
  const key = lo + "-" + hi;
  if (!intervals.has(key)) intervals.set(key, {lo, hi, indices: []});
  intervals.get(key).indices.push(i);
}
function unusualNumbers(numbers, counts) {
  if (new Set(numbers).size < 24) return true;
  let score = 0, regular = 0;
  for (const {lo, hi, indices} of intervals.values()) {
    const width = hi - lo + 1;
    let total = width * .5;
    for (let i = lo; i <= hi; i++) total += counts[i] ?? 0;
    const steps = new Set();
    let previous;
    for (const index of indices) {
      const n = numbers[index];
      score += Math.log(((counts[n] ?? 0) + .5) * width / total);
      if (previous !== undefined) steps.add((n - previous + width) % width);
      previous = n;
    }
    if (steps.size <= 2) regular++;
  }
  return regular >= 3 || score < -Math.log(1e4);
}

function normalize(raw, data) {
  return Array.from(raw.normalize("NFKD"), c =>
    Object.hasOwn(data.casefold, c) ? data.casefold[c] : c.toLowerCase())
    .join("").replace(/[^\p{L}\p{N}]/gu, "");
}
function readGrid(text) {
  const input = text.trim();
  const plain = input.startsWith('```')
    ? input.slice(input.indexOf("\n") + 1, -3) : input;
  let pairs;
  try { pairs = JSON.parse(plain); } catch { return null; }
  return Array.isArray(pairs) && pairs.length === 48 ? pairs : null;
}

// Use only the existing 847 GPT development references when Codex is selected.
// Manual selection permits more latitude than Auto when neither signal is extreme.
export function checkCodex(text, result, guards) {
  if (!result.label) return result;
  if (result.path === "partial") {
    return result.support < .5 ? abstain(result, "weak_partial") : result;
  }
  const pairs = readGrid(text);
  if (!pairs) return result;
  const model = guards[result.label];
  const nums = new Set();
  let brand = 0, number = 0, used = 0;
  for (const [i, [n, raw]] of pairs.entries()) {
    const key = raw.normalize("NFKD").toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
    const counts = model.brand[i];
    brand += Math.log((model.size + .25) / ((Object.hasOwn(counts, key) ? counts[key] : 0) + .25));
    if (n < ranges[i][0] || n > ranges[i][1]) continue;
    nums.add(n);
    number += Math.log((model.size + .25) / ((model.number[n] ?? 0) + .25));
    used++;
  }
  if (nums.size < 24 || (used === 48 && unusualNumbers(pairs.map(pair => pair[0]), model.number))) {
    return abstain(result, "number_mismatch");
  }
  const b = z(brand / 48, model.stats[0]), n = z(number / used, model.stats[1]);
  return b + n > 6 && Math.max(b, n) > 4 ? abstain(result, "outside_support") : result;
}

// Only the original parsers accept data. This check can withhold a label,
// never recover one from a malformed or unsupported answer.
function checkProfile(text, data, result) {
  if (!result.valid) return result;
  const pairs = readGrid(text);
  if (!pairs) return result;
  const numbers = pairs.map(pair => pair[0]);
  if (!result.label) return result;
  const profile = data.profiles[result.label];
  if (result.platform !== "codex" && unusualNumbers(numbers, profile.num)) return abstain(result, "number_mismatch");
  const n = numbers.reduce((v, k) => v + Math.log((profile.total + .5 * 355) / (profile.num[k] + .5)), 0);
  const numeric = z(n / 48, profile.scale);
  const currentGemini = result.label.startsWith("gemini-") && !profile.brandScale;
  if (numeric > (currentGemini ? 6 : 4)) return abstain(result, "number_mismatch");
  if (profile.brandScale && numeric > 0) {
    const rank = data.legacy.rank;
    const columns = rank.brand[rank.routes.indexOf(result.label)];
    const b = pairs.reduce((sum, pair, i) => {
      const key = normalize(pair[1], data);
      return sum + Math.log((profile.size + .25) / ((columns[i].get(key) ?? 0) + .25));
    }, 0);
    const brand = z(b / 48, profile.brandScale);
    if (brand > 0 && Math.max(numeric, brand) > profile.cutoff) return abstain(result, "outside_archive");
  }
  return result;
}

// Only revisit a close pair when the existing frequency/slot rule did not
// already change it. Require agreement of two sources and a large logit.
function calibratedPair(text, data, result) {
  const ids = ["gemini-4-carbon-low", "gemini-pro-orchestrator-argon"];
  if (!data.contrast || !result.valid || !ids.includes(result.label) || result.path === "carbon_argon") return result;
  const pairs = readGrid(text);
  if (!pairs) return result;
  const book = data.legacy.rank;
  const evidence = [0, 0, 0];
  const columns = ids.map(id => book.brand[book.routes.indexOf(id)]);
  ids.forEach((id, index) => {
    const rows = book.perRoute[book.routes.indexOf(id)];
    const n = rows.length;
    const sign = index ? -1 : 1;
    pairs.forEach(([k, raw], i) => {
      const [lo, hi] = data.ranges[i];
      const b = normalize(raw, data);
      const vocab = new Set(columns.flatMap(col => [...col[i].keys()])).size;
      const matches = rows.reduce((sum, j) => sum + Number(book.refs[j].number[i] === k), 0);
      evidence[0] += sign * Math.log((data.profiles[id].num[k] + .5) / (48 * n + .5 * 355));
      evidence[1] += sign * Math.log((matches + .5) / (n + .5 * (hi - lo + 1)));
      evidence[2] += sign * Math.log(((columns[index][i].get(b) ?? 0) + .5) / (n + .5 * vocab));
    });
  });
  const {coef, intercept, minimum} = data.contrast;
  const score = evidence.reduce((sum, v, i) => sum + v * coef[i], intercept);
  const label = ids[score > 0 ? 0 : 1];
  if (label === result.label || Math.abs(score) < minimum || evidence.filter(v => v * score > 0).length < 2) return result;
  return {label, path: "carbon_argon", previousLabel: result.label, used: result.used,
    valid: result.valid, fenced: result.fenced, calibratedGap: Math.abs(score)};
}

function firstPass(text, mode, data, gemini, guards, codex) {
  let result;
  if (mode === "antigravity" || selectPlatform(gemini) === "antigravity") {
    // The contrast requires both reference groups. Skip it in the exclusion test.
    const both = data.routes.includes("gemini-4-carbon-low") && data.routes.includes("gemini-pro-orchestrator-argon");
    const choice = both ? calibratedPair(text, data, refineGemini(text, data, gemini)) : gemini;
    result = {...choice, routes: data.routes};
    if (mode === "auto") result.platform = result.label ? "antigravity" : null;
  } else {
    result = combine(text, data, guards, gemini, codex);
    if (result.label) result = checkCodex(text, result, guards);
  }
  return checkProfile(text, data, result);
}

export function prepareOpen(data, bank, expanded, prior = published) {
  const ready = prepareReview(data,prior);
  ready.open = compileOpen(ready,bank);
  const old = ready.legacy.rank;
  const points = old.refs.concat(bank.additional);
  const labels = old.labels.concat(bank.additionalLabels);
  const counts = expanded.training_summary.by_route;
  if (expanded.routes.join() !== data.routes.join() ||
      expanded.training_summary.total_samples !== labels.length ||
      bank.routes.some(id=>counts[id] !== bank.counts[id]) ||
      expanded.legacy.rank.dual.length !== labels.length ||
      bank.heads.rank.strength.length !== bank.routes.length) throw Error("First-stage references differ");
  const rank = {...expanded.legacy.rank, points, labels};
  ready.renewed = prepareReview({...expanded, legacy:{...expanded.legacy,rank}},prior);
  return ready;
}

export function finishReview(text, mode, data, gemini, guards, codex) {
  const checked = firstPass(text,mode,data,gemini,guards,codex);
  if (!data.open || !gemini.valid || gemini.used !== 48 ||
      selectPlatform(gemini) !== "antigravity") return checked;
  const original = reviewOpen(text,data,gemini,checked,readGrid,normalize,checkProfile,mode);
  const next = data.renewed;
  const g = automaticEvidence(text,next);
  if (!g.valid || g.used !== 48 || selectPlatform(g) !== "antigravity") return original;
  const reference = firstPass(text,mode,next,g,null,null);
  return reviseOpen(text,data,checked,original,g,reference,readGrid,normalize,checkProfile,mode);
}

async function asset(file) {
  const response = await fetch(new URL("./data/" + file + ".json", import.meta.url));
  if (!response.ok) throw Error("Reference data unavailable");
  return response.json();
}
let pending, support;
function loadSupport() {
  return support ??= asset("codex-support-v1").catch(error => { support = null; throw error; });
}
export async function identifyCodexOnline(text) {
  const [result, guards] = await Promise.all([rankCodexOnline(text), loadSupport()]);
  return checkCodex(text, result, guards);
}

async function online(text, mode) {
  const data = await (pending ??= Promise.all([asset("pairs48-gemini-v3"),asset("open48"),asset("open48-prior")]).then(([d,b,p]) => prepareOpen(d,b,p))
    .catch(error => { pending = null; throw error; }));
  const gemini = automaticEvidence(text, data);
  const useCodex = mode === "auto" && selectPlatform(gemini) === "codex";
  const [codex, guards] = useCodex ? await Promise.all([rankCodexOnline(text), loadSupport()]) : [];
  return finishReview(text, mode, data, gemini, guards, codex);
}

export const identifyMixedOnline = text => online(text, "auto");
export const identifyAntigravityOnline = text => online(text, "antigravity");
