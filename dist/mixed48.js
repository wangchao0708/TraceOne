/** Shared one-question pipeline. Decisions depend on response text alone.
 * "auto" can abstain. The two manual modes never switch platforms. */
import { identifyCodexOnline } from "./pairs48.js";
import { loadPairs48, identifyPairs48 } from "./antigravity-pairs48.js";

const CARBON = "gemini-4-carbon-low";
const ARGON = "gemini-pro-orchestrator-argon";
const count = (map, key) => Object.hasOwn(map, key) ? map[key] : 0;
const logRatio = (a, b) => Math.log(a / b);

// Read extra features only after an original scorer accepted the answer.
// A missing or damaged pair is never filled in to enable a tie-break.
function features(text, data) {
  const plain = text.trim().replace(/^```[^\n]*\n([\s\S]*?)```$/, "$1");
  let pairs;
  try { pairs = JSON.parse(plain); } catch { return null; }
  if (!Array.isArray(pairs) || pairs.length !== 48) return null;
  const brand = [], number = [];
  for (const [i, pair] of pairs.entries()) {
    if (!Array.isArray(pair) || pair.length !== 2 || !Number.isSafeInteger(pair[0]) || typeof pair[1] !== "string") return null;
    const [low, high] = data.ranges[i];
    number.push(pair[0] >= low && pair[0] <= high ? pair[0] : 0);
    brand.push(Array.from(pair[1].normalize("NFKD"), c =>
      Object.hasOwn(data.casefold, c) ? data.casefold[c] : c.toLowerCase()).join("").replace(/[^\p{L}\p{N}]/gu, ""));
  }
  return {brand, number};
}

function surprise(point, model) {
  const {size, brand, number, stats} = model;
  const integers = point.number.filter(Boolean);
  if (!integers.length) return Infinity;
  const b = point.brand.reduce((sum, key, i) =>
    sum + logRatio(size + .25, count(brand[i], key) + .25), 0) / 48;
  const n = integers.reduce((sum, key) =>
    sum + logRatio(size + .25, count(number, key) + .25), 0) / integers.length;
  return (b - stats[0][0]) / stats[0][1] + (n - stats[1][0]) / stats[1][1];
}

// Compare positional choices and overall integer frequency. Use the same
// symmetric override rule in both directions, only for already accepted labels.
const cache = new WeakMap();
function contrastBook(data) {
  if (cache.has(data)) return cache.get(data);
  const rank = data.legacy.rank;
  const profiles = [CARBON, ARGON].map(label => {
    const refs = rank.perRoute[rank.routes.indexOf(label)].map(i => rank.refs[i]);
    const global = new Uint16Array(356);
    const local = data.ranges.map(() => new Uint16Array(356));
    const brand = data.ranges.map(() => new Map());
    for (const ref of refs) {
      ref.number.forEach((n, i) => { global[n]++; local[i][n]++; });
      ref.brand.forEach((key, i) => brand[i].set(key, (brand[i].get(key) ?? 0) + 1));
    }
    return {size: refs.length, global, local, brand};
  });
  const vocab = data.ranges.map((_, i) => new Set(profiles.flatMap(p => [...p.brand[i].keys()])).size);
  const result = {profiles, vocab};
  cache.set(data, result);
  return result;
}

export function refineGemini(text, data, result) {
  if (!result.valid || ![CARBON, ARGON].includes(result.label)) return result;
  const pt = features(text, data);
  if (!pt || pt.number.includes(0)) return result;
  const {profiles, vocab} = contrastBook(data);
  let frequency = 0, slot = 0, brand = 0;
  for (const [j, model] of profiles.entries()) {
    const sign = j === 0 ? 1 : -1;
    for (const [i, n] of pt.number.entries()) {
      const [lo, hi] = data.ranges[i];
      frequency += sign * logRatio(model.global[n] + .5, 48 * model.size + .5 * 355);
      slot += sign * logRatio(model.local[i][n] + .5, model.size + .5 * (hi - lo + 1));
      brand += sign * logRatio((model.brand[i].get(pt.brand[i]) ?? 0) + .5, model.size + .5 * vocab[i]);
    }
  }
  const margin = frequency + slot + .5 * brand;
  if (frequency * slot <= 0 || frequency * margin <= 0 || Math.abs(margin) <= 4) return result;
  const label = margin > 0 ? CARBON : ARGON;
  if (result.label === label) return result;
  // The first-stage ranking and its support belonged to the old label.
  return {label, path: "carbon_argon", previousLabel: result.label, used: result.used,
    valid: result.valid, fenced: result.fenced, contrast: Math.abs(margin)};
}

export function selectPlatform(gemini) {
  // Negative Gemini platform evidence is a reason to check Codex, never proof of a GPT.
  if (gemini.path === "invalid") return "codex";
  if (gemini.path !== "platform_guard") return "antigravity";
  return gemini.support <= 1 / (1 + Math.exp(1.5)) ? "codex" : null;
}

function abstain(result, path) {
  return {platform: null, label: null, path, valid: result.valid, used: result.used};
}

export function combine(text, data, guards, gemini, codex) {
  const selected = selectPlatform(gemini);
  if (!selected) return abstain(gemini, "ambiguous_platform");
  if (selected === "antigravity") {
    const result = refineGemini(text, data, gemini);
    return {...result, routes: data.routes, platform: result.label ? selected : null};
  }
  if (!codex.label) return abstain(codex, codex.path === "invalid" ? "invalid" : "unknown");
  const pt = features(text, data);
  if (pt && surprise(pt, guards[codex.label]) > 6) return abstain(codex, "outside_support");
  return {...codex, platform: selected};
}

let pending;
function loadSupport() {
  return pending ??= fetch(new URL("./data/codex-support-v1.json", import.meta.url))
    .then(response => {
      if (!response.ok) throw new Error("Automatic mode support data unavailable");
      return response.json();
    }).catch(error => { pending = undefined; throw error; });
}

// R2: abstain on weak evidence in either direction. Manual selection keeps
// the original Gemini threshold and never routes an answer to another platform.
export function automaticEvidence(text, data) {
  const guard = {...data.platform_guard, cutoff: 1.5};
  return identifyPairs48(text, {...data, platform_guard: guard});
}

export async function identifyMixedOnline(text) {
  const data = await loadPairs48();
  const gemini = automaticEvidence(text, data);
  const [codex, guards] = selectPlatform(gemini) === "codex"
    ? await Promise.all([identifyCodexOnline(text), loadSupport()]) : [];
  return combine(text, data, guards, gemini, codex);
}

export async function identifyGeminiOnline(text) {
  const data = await loadPairs48();
  return {...refineGemini(text, data, identifyPairs48(text, data)), routes: data.routes};
}
