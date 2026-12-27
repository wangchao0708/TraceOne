import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import {
  identifyCodex, identifyCodexOnline, identifyPairs48, identifyWithoutAstra, preparePairs48,
} from "../dist/pairs48.js";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const hash = str => createHash("sha256").update(str).digest("hex");
const batch = path => read(path).trim().split("\n").map(JSON.parse);
const {freeze, audit, replay, summary, by_route, strict, controls} = JSON.parse(read("config/release-astra63-v1.json"));
for (const [path, digest] of Object.entries(freeze.sha)) assert.equal(hash(read(path)), digest, path);
assert.equal(hash(read(replay.path)), replay.sha256);
const model = preparePairs48(JSON.parse(read("dist/data/pairs48-v1.json")));
const gate = JSON.parse(read("dist/data/astra63-v1.json"));
assert.equal(gate.route, "gpt-6.3-astra");
assert.equal(gate.refs.length, 32);
assert(gate.refs.every(ref => ref.length === 48));
assert.deepEqual(freeze.routes, [...model.legacy.rank.routes, gate.route]);
assert.equal(freeze.repeats, 15);
const rows = batch(replay.path);
assert.equal(rows.length, 165);
assert.equal(audit.attempts, rows.length);
assert.equal(audit.reused_session_ids, 0);
assert.equal(new Set(rows.map(r => r.requested)).size, 11);
const count = (list, predicate) => list.filter(predicate).length;
const hit = r => r.label === r.requested;
const before = r => r.previous === r.requested;
const counts = list => ({
  calls: list.length,
  correct: count(list, hit),
  previous: count(list, before),
  unknown: count(list, r => !r.label && !r.failure),
  failures: count(list, r => r.failure),
});
assert.deepEqual(summary, {
  ...counts(rows),
  gained: count(rows, r => hit(r) && !before(r)),
  lost: count(rows, r => !hit(r) && before(r)),
});
for (const route of freeze.routes) {
  const group = rows.filter(r => r.requested === route);
  assert.equal(group.length, freeze.repeats);
  assert.deepEqual(by_route[route], {...counts(group), changedTo63: count(group, r => r.label === gate.route)});
}
const astra = rows.filter(r => r.requested === "gpt-6-astra");
const sol = rows.filter(r => r.requested === "gpt-6.1-sol");
assert.deepEqual(strict, {
  astraFalseAccepts: count(astra, r => r.strict !== null),
  solCorrect: count(sol, r => r.strict === r.requested),
  astraMissing: count(astra, r => r.failure),
  solMissing: count(sol, r => r.failure),
});

// Exercise the browser's split assets independently of the offline model.
const originalFetch = globalThis.fetch;
const asset = "dist/data/astra63-v1.json";
const paths = new Map([asset, "dist/data/pairs48-v1-core.json", "dist/data/pairs48-v1-expanded.json"]
  .map(path => [new URL("../" + path, import.meta.url).href, path]));
let failOnce = true;
globalThis.fetch = async url => {
  const path = paths.get(url.href);
  assert(path, "unexpected request " + url.href);
  if (path === asset && failOnce) {
    failOnce = false;
    return {ok: false};
  }
  return {ok: true, json: async () => JSON.parse(read(path))};
};
try {
  await assert.rejects(identifyCodexOnline("[]"), /assets unavailable/);
  for (const [i, row] of rows.entries()) {
    assert(Object.keys(row).every(key => ["response", "requested", "failure", "label", "previous", "strict"].includes(key)));
    if (row.failure) assert.equal(row.response, "");
    const result = identifyCodex(row.response, model, gate);
    assert.equal(result.label, row.label, "new label at " + i);
    assert.equal(identifyPairs48(row.response, model).label, row.previous, "prior label at " + i);
    assert.deepEqual(await identifyCodexOnline(row.response), result, "web parity at " + i);
    if (astra.includes(row) || sol.includes(row)) {
      assert.equal(identifyWithoutAstra(row.response, model), row.strict);
    }
  }
  for (const text of ["[]", "null", "not JSON", JSON.stringify(Array(48).fill([0, "Nike"]))]) {
    assert.equal((await identifyCodexOnline(text)).label, null);
  }
} finally {
  globalThis.fetch = originalFetch;
}
for (const name of ["confirmation-pairs48-v1", "confirmation-pairs48-gemini-v1", "ood-antigravity-pairs48-gemini-v1"]) {
  const control = batch("data/public/" + name + ".jsonl");
  const labels = control.map(r => identifyCodex(r.response, model, gate).label);
  assert.deepEqual(labels, control.map(r => identifyPairs48(r.response, model).label));
  assert.deepEqual(controls[name], {
    calls: labels.length, unknown: count(labels, l => !l), as63: count(labels, l => l === gate.route),
    correct: count(control, (r, i) => r.requested === labels[i]),
  });
}
console.log(JSON.stringify({summary, astra63: by_route[gate.route], strict, browserParity: rows.length}));
