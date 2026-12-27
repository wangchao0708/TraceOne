// Generate the optional browser downloads from the complete frozen offline asset.
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";

const args = process.argv.slice(2);
const check = args.length === 1 && args[0] === "--check";
if (args.length && !check) throw new Error("Usage: node scripts/split_pairs48_assets.mjs [--check]");

const directory = new URL("../dist/data/", import.meta.url);
const asset = JSON.parse(readFileSync(new URL("pairs48-v1.json", directory), "utf8"));
const { expanded, strict, ...core } = asset;
assert(core.schema === "traceone-pairs48-v1" && core.legacy && expanded && strict, "Unexpected frozen model");

for (const [name, contents] of Object.entries({
  "pairs48-v1-core.json": core,
  "pairs48-v1-expanded.json": expanded,
})) {
  const target = new URL(name, directory);
  const expected = JSON.stringify(contents);
  if (check) {
    assert(readFileSync(target, "utf8") === expected, `${name} differs from the complete frozen model`);
  } else {
    writeFileSync(target, expected);
  }
}
