#!/usr/bin/env node
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import {preparePairs48 as prepareCodex, identifyCodex} from "../dist/pairs48.js";
import {preparePairs48 as prepareGemini, identifyPairs48} from "../dist/antigravity-pairs48.js";
import {automaticEvidence, selectPlatform, combine, refineGemini} from "../dist/mixed48.js";
import {prepareOpen, finishReview, checkCodex} from "../dist/review48-open.js";

const asset = name => JSON.parse(readFileSync(new URL("../dist/data/" + name + ".json", import.meta.url)));
let codex, astra, guards, gemini, reviewData;

function codexCandidate(text) {
  codex ??= prepareCodex(asset("pairs48-v1"));
  astra ??= asset("astra63-v1");
  return identifyCodex(text, codex, astra);
}
const support = () => guards ??= asset("codex-support-v1");

export function predictR2(text, mode = "auto", data) {
  if (mode === "codex") return codexCandidate(text);
  data ??= gemini ??= prepareGemini(asset("pairs48-gemini-v2"));
  const g = mode === "auto" ? automaticEvidence(text, data) : identifyPairs48(text, data);
  if (mode === "previous") return g;
  // The Carbon exclusion has no Carbon references for the pairwise check.
  const omitted = !data.routes.includes("gemini-4-carbon-low");
  if (mode === "antigravity") return omitted ? g : refineGemini(text, data, g);
  if (mode !== "auto") throw new Error("Unrecognized mode");
  if (omitted && selectPlatform(g) === "antigravity") {
    return {...g, platform: g.label ? "antigravity" : null};
  }
  const c = selectPlatform(g) === "codex" ? codexCandidate(text) : null;
  return combine(text, data, c ? support() : null, g, c);
}

export function predict(text, mode = "auto", data) {
  if (mode === "codex") return checkCodex(text, codexCandidate(text), support());
  if (mode === "previous") return predictR2(text, mode);
  if (mode !== "auto" && mode !== "antigravity") throw Error("Unrecognized mode");
  data ??= reviewData ??= prepareOpen(asset("pairs48-gemini-v3"), asset("open48"), asset("open48-prior"));
  const g = automaticEvidence(text, data);
  const c = mode === "auto" && selectPlatform(g) === "codex" ? codexCandidate(text) : null;
  return finishReview(text, mode, data, g, c ? support() : null, c);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const args = process.argv.slice(2);
  const mode = args[0] === "--platform" ? args.splice(0, 2)[1] : "auto";
  if (!["codex", "antigravity", "auto"].includes(mode) || args.length > 1 || args[0]?.startsWith("--")) {
    console.error("Usage: node scripts/identify_open.mjs [--platform auto|codex|antigravity] [answer.json|-]");
    process.exitCode = 2;
  } else {
    const text = readFileSync(args.length && args[0] !== "-" ? args[0] : 0, "utf8");
    const result = predict(text, mode);
    console.log(JSON.stringify({mode, ...result}, null, 2));
  }
}
