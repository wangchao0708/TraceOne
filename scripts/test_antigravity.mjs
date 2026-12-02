import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { ANTIGRAVITY_MODEL_NAMES, ANTIGRAVITY_SAMPLES, identifyAntigravity } from "../dist/antigravity.js";
import { identifyPairs48, identifyStrictHoldout, preparePairs48 } from "../dist/antigravity-pairs48.js";
import { PAIRS48_PROMPT } from "../dist/pairs48-prompt.js";

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const rows = path => read(`data/public/${path}`).trim().split("\n").map(line => JSON.parse(line));
const manifest = JSON.parse(read("config/release-antigravity-gemini-v1.json"));
for (const [file, expected] of Object.entries(manifest.assets)) {
  assert.equal(createHash("sha256").update(read(file)).digest("hex"), expected, file);
}
assert.equal(PAIRS48_PROMPT, read("prompts/identity-pairs48-v1.txt"));
const assetPath = "dist/data/pairs48-gemini-v1.json";
const asset = read(assetPath);
const data = preparePairs48(JSON.parse(asset));
const enrolled = [...data.routes].sort();
assert.deepEqual(Object.keys(ANTIGRAVITY_MODEL_NAMES).sort(), enrolled);
assert.deepEqual(ANTIGRAVITY_SAMPLES.map(item => item.model).sort(), enrolled);
assert.deepEqual(data.routes, manifest.protocol.routes);
assert.deepEqual(data.legacy.rank.routes, data.routes);
assert.deepEqual(data.expanded.rank.routes, data.routes);
const excluded = manifest.blind.strict_holdout.excluded_route;
assert.equal(data.strict.excluded_route, excluded);
assert(!data.strict.rank.routes.includes(excluded));
assert(!data.strict.rank.labels.includes(excluded));

const confirmation = rows("confirmation-pairs48-gemini-v1.jsonl");
const ood = rows("ood-antigravity-pairs48-gemini-v1.jsonl");
const counts = new Map(data.routes.map(route => [route, { calls: 0, hits: 0, unknown: 0 }]));
let heldOut = 0, falseAccepts = 0, strictCorrect = 0;
for (const row of confirmation) {
  const result = identifyPairs48(row.response, data);
  assert.deepEqual([result.label, result.baseline, result.path], [row.label, row.baseline, row.path]);
  const tally = counts.get(row.requested);
  tally.calls++;
  tally.hits += Number(result.label === row.requested);
  tally.unknown += Number(result.label === null);
  const strict = identifyStrictHoldout(row.response, data);
  assert.equal(strict.label, row.strict);
  if (row.requested === excluded) {
    heldOut++;
    falseAccepts += Number(strict.label !== null);
  } else {
    strictCorrect += Number(strict.label === row.requested);
  }
}
for (const [route, {calls, hits, unknown}] of counts) {
  const expected = manifest.blind.by_route[route];
  assert.deepEqual([calls, hits, unknown], [expected.calls, expected.current, expected.unknown], route);
}
assert.equal(confirmation.length, 120);
assert.deepEqual([heldOut, falseAccepts, strictCorrect], [20, 17, 99]);
assert.equal(ood.length, 30);
let invalid = 0;
for (const row of ood) {
  assert(!counts.has(row.requested));
  const result = identifyPairs48(row.response, data);
  assert.equal(result.label, null);
  assert.equal(row.label, result.label);
  assert.equal(row.path, result.path);
  invalid += Number(result.path === "invalid");
}
assert.equal(invalid, 1);
const originalFetch = globalThis.fetch;
let requests = 0;
try {
  globalThis.fetch = async url => {
    assert.equal(url.href, new URL(`../${assetPath}`, import.meta.url).href);
    requests++;
    return requests === 1 ? new Response(null, {status: 503}) : new Response(asset);
  };
  await assert.rejects(identifyAntigravity("[]"), /assets unavailable/);
  await Promise.all(ANTIGRAVITY_SAMPLES.map(async ({model, response}) => {
    assert(confirmation.some(row => row.requested === model && row.response === response));
    const result = await identifyAntigravity(response);
    assert.deepEqual([result.label, result.valid, result.used], [model, true, 48]);
    assert.deepEqual(result, { ...identifyPairs48(response, data), routes: data.routes });
  }));
  assert.equal((await identifyAntigravity("[]")).label, null);
  assert.equal(requests, 2);
} finally {
  globalThis.fetch = originalFetch;
}
const correct = [...counts.values()].reduce((sum, route) => sum + route.hits, 0);
console.log(`Antigravity replay: ${correct}/120 correct; strict Carbon false accepts ${falseAccepts}/20, enrolled ${strictCorrect}/100; Claude unknown 30/30 (1 invalid).`);
