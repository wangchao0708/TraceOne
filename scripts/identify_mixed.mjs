#!/usr/bin/env node
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import {preparePairs48 as prepareCodex, identifyCodex} from "../dist/pairs48.js";
import {preparePairs48 as prepareGemini, identifyPairs48} from "../dist/antigravity-pairs48.js";
import {automaticEvidence, selectPlatform, combine, refineGemini} from "../dist/mixed48.js";

const asset = name => JSON.parse(readFileSync(new URL("../dist/data/" + name + ".json", import.meta.url)));
const codex = prepareCodex(asset("pairs48-v1"));
const astra = asset("astra63-v1");
const gemini = prepareGemini(asset("pairs48-gemini-v2"));
const guard = asset("codex-support-v1");

export function predict(text, mode = "auto") {
  if (mode === "codex") return identifyCodex(text, codex, astra);
  const g = mode === "auto" ? automaticEvidence(text, gemini) : identifyPairs48(text, gemini);
  if (mode === "previous") return g;
  if (mode === "antigravity") return refineGemini(text, gemini, g);
  if (mode !== "auto") throw new Error("Unrecognized mode");
  const c = selectPlatform(g) === "codex" ? identifyCodex(text, codex, astra) : null;
  return combine(text, gemini, guard, g, c);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const args = process.argv.slice(2);
  const mode = args[0] === "--platform" ? args.splice(0, 2)[1] : "auto";
  if (!["codex", "antigravity", "auto"].includes(mode) || args.length > 1 || args[0]?.startsWith("--")) {
    console.error("Usage: node scripts/identify_mixed.mjs [--platform auto|codex|antigravity] [answer.json|-]");
    process.exitCode = 2;
  } else {
    const text = readFileSync(args.length && args[0] !== "-" ? args[0] : 0, "utf8");
    const result = predict(text, mode);
    console.log(JSON.stringify({mode, ...result}, null, 2));
  }
}
