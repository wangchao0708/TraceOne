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
const data = preparePairs48(JSON.parse(read("dist/data/pairs48-gemini-v1.json")));
const target = "gemini-helium-low";
const assetPath = "dist/data/pairs48-gemini-v2.json";
const asset = read(assetPath);
const current = preparePairs48(JSON.parse(asset));
const enrolled = [...current.routes].sort();
assert.deepEqual(current.routes, [...data.routes, target]);
assert.deepEqual(current.routes, current.legacy.rank.routes);
assert.deepEqual(current.routes, current.expanded.rank.routes);
assert.equal(ANTIGRAVITY_SAMPLES[0].model, target);
assert.equal(ANTIGRAVITY_MODEL_NAMES[target], "Gemini Helium");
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

// Replay all new calls on both sets of parameters, including failures.
const report = JSON.parse(read("config/release-antigravity-helium-v1.json"));
const digest = file => createHash("sha256").update(read(file)).digest("hex");
for (const [file, hash] of Object.entries(report.freeze.assets)) assert.equal(digest(file), hash, file);
assert.equal(digest(report.replay.path), report.replay.sha256);
assert.equal(report.freeze.repeats, 20);
assert.deepEqual(report.freeze.routes, [target, "gemini-4-hydrogen-low", "gemini-4-neon-low", "gemini-4-carbon-low"]);
assert(Date.parse(report.freeze.frozen_at) < Date.parse(report.audit.first_attempt));
assert.equal(report.audit.duplicate_session_ids, 0);
const dev = rows("development-helium-v1.jsonl");
const raw = JSON.parse(asset);
assert.equal(dev.length, 63);
assert.deepEqual(raw.legacy.rank.points, [...JSON.parse(read("dist/data/pairs48-gemini-v1.json")).legacy.rank.points, ...dev.map(r => r.point)]);
assert.deepEqual(raw.legacy.rank.labels, [...data.legacy.rank.labels, ...dev.map(r => r.route)]);
assert.equal(raw.legacy.rank.points.length, 421);
assert.equal(raw.legacy.rank.labels.filter(r => r === target).length, 39);
assert.deepEqual(raw.legacy.rank.points, raw.expanded.rank.refs);
assert.deepEqual(raw.legacy.rank.labels, raw.expanded.rank.labels);
assert(raw.platform_guard && !data.platform_guard);
const fresh = rows("confirmation-helium-v1.jsonl");
assert.equal(fresh.length, 80);
assert.equal(report.audit.scheduled, fresh.length);
const count = (batch, test) => batch.filter(test).length;
function predict({response}) {
  const next = identifyPairs48(response, current);
  return {previous: identifyPairs48(response, data).label, label: next.label, valid: next.valid, path: next.path};
}
function tally(batch) {
  return {
    calls: batch.length,
    correct: count(batch, r => r.label === r.requested),
    previous: count(batch, r => r.previous === r.requested),
    unknown: count(batch, r => !r.failure && r.label === null),
    previous_unknown: count(batch, r => !r.failure && r.previous === null),
    failures: count(batch, r => r.failure),
    invalid: count(batch, r => !r.failure && !r.valid),
    as_helium: count(batch, r => r.label === target),
  };
}
for (const [index, row] of fresh.entries()) {
  assert(report.freeze.routes.includes(row.requested));
  if (row.failure) assert.equal(row.response, "");
  const {response, requested, failure, ...recorded} = row;
  assert.deepEqual(predict(row), recorded, "confirmation row " + (index + 1));
}
for (const route of report.freeze.routes) {
  const subset = fresh.filter(r => r.requested === route);
  assert.equal(subset.length, report.freeze.repeats);
  assert.deepEqual(tally(subset), report.by_route[route]);
}
assert.deepEqual(tally(fresh), report.summary);
assert.equal(report.audit.completed_with_response + report.summary.failures, report.summary.calls);
assert.deepEqual(Object.fromEntries(Object.entries(Object.groupBy(fresh.filter(r => r.failure),
  row => row.failure)).map(([reason, group]) => [reason, group.length])), report.audit.failures);
assert.deepEqual(tally(fresh.filter(r => r.requested !== target)), report.shared);
assert.equal(report.status, report.by_route[target].correct >= 18 && report.shared.correct >= report.shared.previous
  ? "supported" : "experimental");
for (const source of ["confirmation-pairs48-gemini-v1", "ood-antigravity-pairs48-gemini-v1", "confirmation-astra63-v1"]) {
  const replay = rows(source + ".jsonl").map(r => ({requested: r.requested, ...predict(r)}));
  assert.deepEqual(tally(replay), report.checks[source]);
}
assert.equal(report.checks["ood-antigravity-pairs48-gemini-v1"].unknown, 30);
assert.equal(report.checks["confirmation-astra63-v1"].unknown, 165);
assert.equal(report.checks["confirmation-pairs48-gemini-v1"].correct, 116);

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
    assert((model === target ? fresh : confirmation).some(row => row.requested === model && row.response === response));
    const result = await identifyAntigravity(response);
    assert.deepEqual([result.label, result.valid, result.used], [model, true, 48]);
    assert.deepEqual(result, { ...identifyPairs48(response, current), routes: current.routes });
  }));
  assert.equal((await identifyAntigravity("[]")).label, null);
  for (const row of fresh) {
    assert.deepEqual(await identifyAntigravity(row.response),
      {...identifyPairs48(row.response, current), routes: current.routes});
  }
  assert.equal(requests, 2);
} finally {
  globalThis.fetch = originalFetch;
}
const correct = [...counts.values()].reduce((sum, route) => sum + route.hits, 0);
console.log(`Archived Antigravity replay: ${correct}/120 correct; strict Carbon false accepts ${falseAccepts}/20, enrolled ${strictCorrect}/100; Claude unknown 30/30 (1 invalid).`);
console.log("Gemini v2", report.status, report.summary, "Helium", report.by_route[target]);
