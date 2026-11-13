import fs from "node:fs";
import assert from "node:assert/strict";
import { identifyCurrentProfile } from "../dist/current.js";

const read = (path) => JSON.parse(fs.readFileSync(new URL(`../${path}`, import.meta.url), "utf8"));
const assets = {
  bank: read("dist/data/unified_bank_v2_16.json"),
  adapter: read("dist/data/codex_low_v8_optimized.json"),
  current: read("dist/data/codex_low_current.json"),
};
const rows = fs.readFileSync(new URL("../data/public/confirmation-current-v1.jsonl", import.meta.url), "utf8")
  .trim().split("\n").map(JSON.parse);
const evidence = read("data/confirmation-current-v1-evaluation.json");
let correct = 0;
for (const [i, row] of rows.entries()) {
  const result = identifyCurrentProfile(row.text, assets);
  const { sample_id, label, status } = evidence.decisions[i];
  assert.equal(row.sample_id, sample_id);
  assert.equal(result.label, label, sample_id);
  assert.equal(result.status, status, sample_id);
  correct += Number(result.label === row.requested_model);
}
assert.equal(correct, 117);
assert.equal(rows.length, 120);
assert.equal(identifyCurrentProfile('{"numbers":[1,2]}', assets).label, null);
console.log(JSON.stringify({ samples: rows.length, matches: correct, browserAgreement: true }));
