#!/usr/bin/env node
import { readFileSync } from "node:fs";
import {
  identifyPairs48,
  identifyStrictHoldout,
  preparePairs48,
} from "../dist/antigravity-pairs48.js";

const options = process.argv.slice(2);
const strictMode = options.includes("--strict-holdout");
const archived = options.includes("--without-helium");
const paths = options.filter((arg) => !["--strict-holdout", "--without-helium"].includes(arg));
if ((archived && strictMode) || paths.length > 1 || (paths[0]?.startsWith("-") && paths[0] !== "-")) {
  console.error("Usage: node scripts/identify_antigravity.mjs [--strict-holdout | --without-helium] [answer.json | -]");
  process.exitCode = 2;
} else {
  const response = readFileSync(paths[0] && paths[0] !== "-" ? paths[0] : 0, "utf8");
  // --strict-holdout preserves the original five-route Carbon experiment.
  const version = strictMode || archived ? "v1" : "v2";
  const model = preparePairs48(
    JSON.parse(readFileSync(new URL(`../dist/data/pairs48-gemini-${version}.json`, import.meta.url), "utf8"))
  );
  const result = strictMode
    ? identifyStrictHoldout(response, model)
    : identifyPairs48(response, model);
  console.log(
    JSON.stringify({ ...result, status: result.label ? "identified" : "unknown" }, null, 2)
  );
}
