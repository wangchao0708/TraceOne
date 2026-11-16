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
const oldAssets = { ...assets, current: { ...assets.current, originalFusion: undefined } };
let correct = 0;
for (const [i, row] of rows.entries()) {
  const result = identifyCurrentProfile(row.text, oldAssets);
  const { sample_id, label, status } = evidence.decisions[i];
  assert.equal(row.sample_id, sample_id);
  assert.equal(result.label, label, sample_id);
  assert.equal(result.status, status, sample_id);
  correct += Number(result.label === row.requested_model);
}
assert.equal(correct, 117);
assert.equal(rows.length, 120);
assert.equal(identifyCurrentProfile('{"numbers":[1,2]}', assets).label, null);

const { confirmation } = read("config/release-v0.4.1.json");
const fresh = fs.readFileSync(new URL(`../${confirmation.replay.path}`, import.meta.url), "utf8")
  .trim().split("\n").map(JSON.parse);
const routeCounts = Object.fromEntries(Object.keys(confirmation.per_route).map((model) =>
  [model, { calls: 0, incumbent: 0, candidate: 0 }]));
let repaired = 0;
for (const row of fresh) {
  const before = identifyCurrentProfile(row.text, oldAssets);
  const after = identifyCurrentProfile(row.text, assets);
  assert.equal(before.label, row.baseline_label, row.sample_id);
  assert.equal(after.label, row.label, row.sample_id);
  const counts = routeCounts[row.requested_model];
  counts.calls += 1;
  counts.incumbent += Number(before.label === row.requested_model);
  counts.candidate += Number(after.label === row.requested_model);
  if (before.label !== after.label) {
    assert.equal(after.parsed.valid, false);
    assert.equal(after.parsed.numbers.length, 314);
    assert.deepEqual(after.parsed.repairs, ["outer_brace"]);
    repaired += 1;
  }
}
assert.equal(repaired, 1);
assert.equal(fresh.length, 120);
for (const [model, { calls, incumbent, candidate }] of Object.entries(confirmation.per_route)) {
  assert.deepEqual(routeCounts[model], { calls, incumbent, candidate });
}
console.log(JSON.stringify({ historical: correct, confirmation: 116, samples: fresh.length, browserAgreement: true }));
