#!/usr/bin/env node
import { readFileSync } from "node:fs";
import {
  identifyPairs48,
  identifyStrictHoldout,
  preparePairs48,
} from "../dist/antigravity-pairs48.js";

const options = process.argv.slice(2);
const strictMode = options.includes("--strict-holdout");
const paths = options.filter((arg) => arg !== "--strict-holdout");
if (paths.length > 1 || (paths[0]?.startsWith("-") && paths[0] !== "-")) {
  console.error("Usage: node scripts/identify_antigravity.mjs [--strict-holdout] [answer.json | -]");
  process.exitCode = 2;
} else {
  const response = readFileSync(paths[0] && paths[0] !== "-" ? paths[0] : 0, "utf8");
  const model = preparePairs48(
    JSON.parse(readFileSync(new URL("../dist/data/pairs48-gemini-v1.json", import.meta.url), "utf8"))
  );
  const result = strictMode
    ? identifyStrictHoldout(response, model)
    : identifyPairs48(response, model);
  console.log(
    JSON.stringify({ ...result, status: result.label ? "identified" : "unknown" }, null, 2)
  );
}
