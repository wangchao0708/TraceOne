import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {predictR2 as predict} from "./identify_mixed.mjs";
import {preparePairs48} from "../dist/antigravity-pairs48.js";
import {combine, identifyMixedOnline, identifyGeminiOnline} from "../dist/mixed48.js";
import {ANTIGRAVITY_SAMPLES} from "../dist/antigravity.js";
import {PUBLIC_SAMPLES} from "../dist/public-samples.js";

const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const sha = path => createHash("sha256").update(read(path)).digest("hex");
const release = JSON.parse(read("config/release-mixed48.json"));
for (const [path, hash] of Object.entries(release.assets)) assert.equal(sha(path), hash, path);
const batch = name => readFileSync(new URL("../data/public/" + name + ".jsonl", import.meta.url), "utf8").trim().split("\n").map(JSON.parse);
const latest = batch("confirmation-helium-v1");
const archive = batch("confirmation-pairs48-gemini-v1");
const current = new Set(latest.map(r => r.requested));
const main = [...batch("confirmation-astra63-v1"), ...latest, ...archive.filter(r => !current.has(r.requested))];
const old = archive.filter(r => current.has(r.requested));
const ood = batch("ood-antigravity-pairs48-gemini-v1");
assert.deepEqual([main.length, old.length, ood.length], [305, 60, 30]);
assert.equal(new Set(main.map(r => r.requested)).size, 18);

const original = globalThis.fetch;
const expected = new Set(["pairs48-gemini-v2", "codex-support-v1", "pairs48-v1-core", "pairs48-v1-expanded", "astra63-v1"]
  .map(s => new URL("../dist/data/" + s + ".json", import.meta.url).href));
let failOnce = true;
globalThis.fetch = async url => {
  assert(expected.has(url.href), "Unexpected network request");
  if (failOnce && url.href.endsWith("codex-support-v1.json")) {
    failOnce = false;
    return new Response(null, {status: 503});
  }
  return new Response(readFileSync(url));
};

async function evaluate(input) {
  // Remove the metadata before the automatic scorer sees any answer.
  const order = input.map((_, i) => i);
  let seed = 87921;
  for (let i = order.length - 1; i > 0; --i) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const j = seed % (i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  const results = [];
  for (const i of order) {
    const text = input[i].response;
    const prediction = await identifyMixedOnline(text);
    assert.deepEqual(prediction, predict(text), "Offline and web results must agree");
    results[i] = prediction;
  }
  return results;
}

try {
  await assert.rejects(identifyMixedOnline(PUBLIC_SAMPLES[0].response), /unavailable/);
  const items = [...main, ...old, ...ood];
  const predictions = await evaluate(items);
  const summary = {};
  let baseline = 0, manual = 0, auto = 0, failed = 0, rejected = 0;
  for (const [i, {requested, response, failure}] of items.entries()) {
    const who = requested.startsWith("gpt-") ? "codex" : "antigravity";
    const previous = predict(response, who === "codex" ? "codex" : "previous");
    const independent = predict(response, who);
    const outcome = predictions[i];
    if (who === "antigravity") {
      const online = await identifyGeminiOnline(response);
      assert.equal(online.label, independent.label);
      assert.equal(online.path, independent.path);
    }
    if (i >= main.length + old.length) {
      assert.equal(previous.label, null);
      rejected += Number(!outcome.label);
      continue;
    }
    assert.equal(outcome.label, independent.label, "Platform selection changed a known-route decision");
    if (outcome.label) assert.equal(outcome.platform, who);
    if (i >= main.length) continue;
    const line = summary[requested] ??= {calls: 0, previous: 0, manual: 0, auto: 0, failures: 0};
    line.calls++;
    baseline += Number(previous.label === requested);
    manual += Number(independent.label === requested);
    auto += Number(outcome.label === requested);
    failed += Number(!!failure);
    line.previous += Number(previous.label === requested);
    line.manual += Number(independent.label === requested);
    line.auto += Number(outcome.label === requested);
    line.failures += Number(!!failure);
  }
  for (const [model, line] of Object.entries(summary)) {
    const ref = release.retrospective.by_model[model];
    assert.deepEqual(line, {calls: ref.n, previous: ref.old, manual: ref.manual, auto: ref.auto, failures: ref.failed});
    assert(line.auto >= line.previous);
  }
  // R1 used the original zero threshold on the Gemini side. R2 applies
  // symmetric abstention. Replay both using the same frozen parameters.
  const gemini = preparePairs48(JSON.parse(read("dist/data/pairs48-gemini-v2.json")));
  const guard = JSON.parse(read("dist/data/codex-support-v1.json"));
  const audit = release.confirmation;
  assert.equal(sha(audit.path), audit.sha256);
  const fresh = read(audit.path).trim().split("\n").map(JSON.parse);
  assert.equal(fresh.length, 66);
  assert(Date.parse(audit.R1.end) < Date.parse(audit.R2.frozen));
  for (const id of ["R1", "R2"]) {
    const trial = audit[id];
    assert(Date.parse(trial.frozen) < Date.parse(trial.start));
    const samples = fresh.filter(x => x.batch === id);
    assert.equal(samples.length, trial.n);
    const automatic = await evaluate(samples);
    const totals = {};
    for (const [i, row] of samples.entries()) {
      const text = row.response;
      const agy = predict(text, "previous");
      const codex = predict(text, "codex");
      const first = combine(text, gemini, guard, agy, codex);
      const truth = row.requested.startsWith("claude-") ? null : row.requested;
      const count = totals[row.requested] ??= {n: 0, failed: 0, old: 0, r1: 0, r2: 0};
      count.n++;
      if (row.failure) {
        assert.equal(text, "");
        count.failed++;
        continue;
      }
      count.old += Number(agy.label === truth);
      count.r1 += Number(first.label === truth);
      count.r2 += Number(automatic[i].label === truth);
    }
    for (const [model, n] of Object.entries(trial.requested)) {
      const observed = totals[model];
      const ref = trial.by_model[model];
      assert.equal(observed.n, n);
      assert.equal(observed.failed, ref.failed);
      assert.equal(observed.old, ref.old);
      assert.equal(observed.r1, id === "R1" ? ref.auto : ref.r1);
      if (id === "R2") assert.equal(observed.r2, ref.auto);
    }
    console.log(id, totals);
  }
  assert.deepEqual([baseline, manual, auto, failed, rejected], [289, 293, 293, 5, 30]);
  for (const {response, model} of [...PUBLIC_SAMPLES, ...ANTIGRAVITY_SAMPLES]) {
    assert.equal((await identifyMixedOnline(response)).label, model);
  }
  for (const invalid of ["[]", "null", "{}", "broken", JSON.stringify(Array(48).fill([0, "Nike"]))]) {
    assert.equal((await identifyMixedOnline(invalid)).label, null);
  }
  console.log({baseline, manual, auto, failed, rejected, browserParity: items.length + fresh.length});
} finally {
  globalThis.fetch = original;
}
