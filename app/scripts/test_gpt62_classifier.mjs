import fs from "node:fs";
import assert from "node:assert/strict";
import { identifyCurrentProfile } from "../dist/current.js";

const read = (path) => JSON.parse(fs.readFileSync(new URL(`../${path}`, import.meta.url), "utf8"));
const { confirmation } = read("config/release-v0.5.0.json");
const assets = {
  bank: read("dist/data/unified_bank_v2_16.json"),
  adapter: read("dist/data/codex_low_v8_optimized.json"),
  current: { ...read("dist/data/codex_low_current.json"), extension: read("dist/data/codex_low_gpt62.json") },
};
const previous = { ...assets, current: { ...assets.current, extension: undefined } };
const rows = fs.readFileSync(new URL(`../${confirmation.replay.path}`, import.meta.url), "utf8")
  .trim().split("\n").map(JSON.parse);
assert.equal(rows.length, 150);
const counts = Object.fromEntries(Object.keys(confirmation.per_route).map((model) =>
  [model, { calls: 0, incumbent: 0, candidate: 0 }]));
let cleanSample;
for (const row of rows) {
  const result = identifyCurrentProfile(row.text, assets);
  const baseline = identifyCurrentProfile(row.text, previous);
  assert.equal(result.label, row.label, row.sample_id);
  assert.equal(baseline.label, row.baseline_label, row.sample_id);
  const route = counts[row.requested_model];
  route.calls += 1;
  route.incumbent += Number(baseline.label === row.requested_model);
  route.candidate += Number(result.label === row.requested_model);
  if (row.joint) {
    assert.equal(result.supportPath, "gpt62_joint");
    for (const [field, attribute] of [
      ["support_distance", "supportDistance"], ["support_threshold", "supportThreshold"], ["support_p_value", "supportPValue"],
    ]) assert(Math.abs(row.joint[field] - result[attribute]) <= 1e-9, row.sample_id);
    if (result.parsed.valid && result.parsed.numbers.length === 315
        && JSON.parse(row.text).numbers[0][0] >= 10) cleanSample ??= row;
  }
}
for (const [model, values] of Object.entries(confirmation.per_route)) {
  assert.deepEqual(counts[model], { calls: 15, incumbent: values.incumbent, candidate: values.candidate });
}
assert(cleanSample);
const grid = JSON.parse(cleanSample.text).numbers;
const text = JSON.stringify({ numbers: grid });
const first = String(grid[0][0]);
assert(first.length >= 2);
const needle = `[[${first},`;
const decorated = text.replace(needle, `[[\u200b\u200b${first},`);
const recovered = identifyCurrentProfile(decorated, assets);
assert.equal(recovered.label, cleanSample.label);
assert.equal(recovered.parsed.valid, false);
assert.equal(recovered.parsed.numbers.length, 315);
assert(recovered.parsed.repairs.includes("invisible_separator"));
const joined = text.replace(needle, `[[${first[0]}\u200b${first.slice(1)},`);
assert.equal(identifyCurrentProfile(joined, assets).label, null);
const decimal = identifyCurrentProfile(text.replace(needle, `[[${first}.0,`), assets);
assert.equal(decimal.parsed.valid, false);
assert.equal(decimal.parsed.numbers.length, 314);
console.log(JSON.stringify({ cases: rows.length, matches: confirmation.matches, jointAgreement: true }));
