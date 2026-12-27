import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PAIRS48_PROMPT } from "../dist/pairs48-prompt.js";
import { identifyPairs48, identifyPairs48Online, identifyWithoutAstra, preparePairs48 } from "../dist/pairs48.js";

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

execFileSync(process.execPath, [fileURLToPath(new URL("split_pairs48_assets.mjs", import.meta.url)), "--check"]);
const originalFetch = globalThis.fetch;
const coreURL = new URL("../dist/data/pairs48-v1-core.json", import.meta.url);
const expandedURL = new URL("../dist/data/pairs48-v1-expanded.json", import.meta.url);
const fetches = [];
let failExpansion = true;
globalThis.fetch = async (url) => {
  assert([coreURL.href, expandedURL.href].includes(url.href));
  fetches.push(url.href);
  if (url.href === expandedURL.href && failExpansion) return new Response(null, {status: 503});
  return new Response(readFileSync(url));
};
try {
  const ordinary = rows.find(row => row.baseline && row.baseline === row.label);
  const fallback = rows.find(row => !row.baseline && row.label);
  assert(ordinary && fallback, "public replay must cover both browser scoring paths");
  const scoreTwice = async (row) => {
    const expected = identifyPairs48(row.response, data);
    const results = await Promise.all([identifyPairs48Online(row.response), identifyPairs48Online(row.response)]);
    for (const result of results) assert.deepEqual(result, expected);
  };
  await scoreTwice(ordinary);
  assert.deepEqual(fetches, [coreURL.href]);
  await assert.rejects(identifyPairs48Online(fallback.response), /assets unavailable/);
  failExpansion = false;
  await scoreTwice(fallback);
  for (const row of rows) {
    assert.deepEqual(await identifyPairs48Online(row.response), identifyPairs48(row.response, data));
  }
  assert.deepEqual(fetches, [coreURL.href, expandedURL.href, expandedURL.href]);
} finally {
  globalThis.fetch = originalFetch;
}
console.log("48-pair replay: 150 exact outcomes, 146 current / 142 previous; strictly omitted Astra 7/15, Sol 15/15.");
