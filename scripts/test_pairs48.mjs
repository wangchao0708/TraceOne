import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { PAIRS48_PROMPT } from "../dist/pairs48-prompt.js";
import { identifyPairs48, identifyWithoutAstra, preparePairs48 } from "../dist/pairs48.js";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const sha = (value) => createHash("sha256").update(value).digest("hex");
const manifest = JSON.parse(read("config/release-pairs48-v1.json"));
for (const [path, digest] of Object.entries(manifest.assets)) assert.equal(sha(read(path)), digest, path);
assert.equal(PAIRS48_PROMPT, read("prompts/identity-pairs48-v1.txt"));
assert.equal(sha(PAIRS48_PROMPT), "81dbf47a9fe19db4e8d13457992c150b8c667322fa82d076f4d82ef2d2e09dab");
const data = preparePairs48(JSON.parse(read("dist/data/pairs48-v1.json")));
assert(!data.strict.rank.routes.includes("gpt-6-astra"));
assert(!data.strict.rank.labels.includes("gpt-6-astra"));
const rows = read("data/public/confirmation-pairs48-v1.jsonl").trim().split("\n").map((line) => JSON.parse(line));
assert.equal(rows.length, 150);
const routes = new Map(data.legacy.rank.routes.map((route) => [route, {calls: 0, current: 0, previous: 0}]));
let astra = 0, sol = 0;
for (const [i, row] of rows.entries()) {
  const result = identifyPairs48(row.response, data);
  assert.equal(result.label, row.label, `identity row ${i+1}`);
  assert.equal(result.baseline, row.baseline, `predecessor row ${i+1}`);
  const counts = routes.get(row.requested);
  counts.calls++;
  counts.current += result.label === row.requested;
  counts.previous += result.baseline === row.requested;
  if (row.strict !== false) {
    const strict = identifyWithoutAstra(row.response, data);
    assert.equal(strict, row.strict, `strict row ${i+1}`);
    astra += row.requested === "gpt-6-astra" && strict !== null;
    sol += row.requested === "gpt-6.1-sol" && strict === row.requested;
  }
}
assert.deepEqual(Object.fromEntries(routes), manifest.blind.by_route);
assert.equal(astra, 7);
assert.equal(sol, 15);
assert.equal(identifyPairs48('{"numbers":[]}', data).label, null);
assert.equal(identifyWithoutAstra("[]", data), null);
const nonInteger = "[" + data.ranges.map(([lo]) => `[${lo}.0,"brand"]`).join(",") + "]";
assert.equal(identifyPairs48(nonInteger, data).label, null);
console.log("48-pair replay: 150 exact outcomes, 146 current / 142 previous; strictly omitted Astra 7/15, Sol 15/15.");
