import { readFileSync } from "node:fs";
import { identifyCodex, identifyWithoutAstra, preparePairs48 } from "../dist/pairs48.js";

const options = process.argv.slice(2);
const withoutAstra = options.includes("--without-astra");
const paths = options.filter((arg) => arg !== "--without-astra");
if (paths.length > 1 || (paths[0]?.startsWith("-") && paths[0] !== "-")) {
  console.error("Usage: node scripts/identify_pairs48.mjs [--without-astra] [answer.json | -]");
  process.exitCode = 2;
} else {
  const response = readFileSync(paths[0] && paths[0] !== "-" ? paths[0] : 0, "utf8");
  const model = preparePairs48(JSON.parse(readFileSync(new URL("../dist/data/pairs48-v1.json", import.meta.url))));
  const result = withoutAstra
    ? {label: identifyWithoutAstra(response, model)}
    : identifyCodex(response, model, JSON.parse(readFileSync(new URL("../dist/data/astra63-v1.json", import.meta.url))));
  console.log(JSON.stringify({...result, status: result.label ? "identified" : "unknown"}, null, 2));
}
