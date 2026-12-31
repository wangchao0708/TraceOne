/** Paired R2, R3 and R3.1 checks. Model names and effort are never inputs to the scorers. */
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {predict, predictR2} from "./identify_mixed.mjs";
import {prepareReview, identifyMixedOnline, identifyCodexOnline, identifyAntigravityOnline} from "../dist/review48.js";
import {ANTIGRAVITY_SAMPLES} from "../dist/antigravity.js";
import {PUBLIC_SAMPLES} from "../dist/public-samples.js";

const read = name => readFileSync(new URL("../" + name, import.meta.url), "utf8");
const sha = name => createHash("sha256").update(read(name)).digest("hex");
const rows = name => read("data/public/" + name + ".jsonl").trim().split("\n").map(JSON.parse);
const manifest = JSON.parse(read("config/release-review48.json"));
for (const [path, hash] of Object.entries(manifest.assets)) assert.equal(sha(path), hash, path);
const canonical = route => route.replace(/-(medium|high|xhigh)$/, "-low");
const claude = x => x.requested.startsWith("claude-");
const samples = [...PUBLIC_SAMPLES, ...ANTIGRAVITY_SAMPLES];
const registered = new Set(samples.map(x => x.model));
assert.equal(registered.size, 18);
assert.equal(PUBLIC_SAMPLES.length, 11);
assert.equal(ANTIGRAVITY_SAMPLES.length, 7);
const references = JSON.parse(read("dist/data/pairs48-gemini-v3.json"));
assert.deepEqual(new Set(Object.keys(references.profiles)), registered);
assert.deepEqual(new Set(references.routes), new Set(ANTIGRAVITY_SAMPLES.map(x => x.model)));
assert.equal(references.training_summary.total_samples, 502);
assert(references.legacy.rank.labels.every(k => registered.has(k) && k.startsWith("gemini-")));
const previousBank = JSON.parse(read("dist/data/pairs48-gemini-v2.json"));
const originalR3 = prepareReview(references, null);
const stable = prepareReview(references);
const steps = ["legacy", "expanded"];
assert.deepEqual(steps.map(k => previousBank[k].guard.threshold), [.18, .31]);
assert.deepEqual(steps.map(k => originalR3[k].guard.threshold), [.11, .30]);
assert.deepEqual(steps.map(k => stable[k].guard.threshold), [.18, .31]);
assert.throws(() => prepareReview({...references, routes: []}), /paired R2/);
const development = rows("development-review48");
assert.equal(development.length, 81);
assert(development.every(q => q.requested.startsWith("gemini-") && registered.has(canonical(q.requested))));
const current = rows("confirmation-helium-v1");
const active = new Set(current.map(x => x.requested));
const archive = rows("confirmation-pairs48-gemini-v1").filter(x => !active.has(x.requested));
const history = [...rows("confirmation-astra63-v1"), ...current, ...archive];
const pilot = rows("replay-review48");
const controls = [...rows("ood-antigravity-pairs48-gemini-v1"),
  ...rows("confirmation-mixed48").filter(claude), ...pilot.filter(claude)];
const earlier = pilot.filter(q => !claude(q));
assert.deepEqual([history.length, earlier.length, controls.length], [305, 66, 95]);
assert.deepEqual(new Set(history.map(q => q.requested)), registered);

function describe(values) {
  const count = key => values.filter(r => r[key]).length;
  const result = {n: values.length, previous: count("before"), initial: count("initial"), correct: count("hit"),
    previousManual: count("beforeManual"), manual: count("manual"),
    previousWrong: count("beforeWrong"), wrong: count("wrong"),
    previousInvalid: count("beforeInvalid"), unknown: count("unknown"),
    complete: count("complete"), manualWrong: count("manualWrong"),
    invalid: count("invalid"), failed: count("failed"),
    gained: values.filter(r => r.hit && !r.before).length,
    lost: values.filter(r => !r.hit && r.before).length};
  assert.equal(result.n, result.correct + result.wrong + result.unknown + result.invalid + result.failed);
  assert.equal(result.correct - result.previous, result.gained - result.lost);
  return result;
}

function group(values, key) {
  const groups = {};
  for (const row of values) (groups[row[key]] ??= []).push(row);
  return Object.fromEntries(Object.keys(groups).sort().map(name => [name, describe(groups[name])]));
}

const original = globalThis.fetch;
const urls = new Set(["pairs48-gemini-v3", "codex-support-v1", "pairs48-v1-core", "pairs48-v1-expanded", "astra63-v1"]
  .map(file => new URL("../dist/data/" + file + ".json", import.meta.url).href));
const fetched = [];
let failOnce = true;
globalThis.fetch = async url => {
  assert(urls.has(url.href), "Only the frozen local model assets can be requested");
  fetched.push(url.href);
  if (failOnce && url.href.endsWith("pairs48-gemini-v3.json")) {
    failOnce = false;
    return new Response(null, {status: 503});
  }
  return new Response(readFileSync(url));
};

async function evaluate(records, outside = false) {
  const values = [];
  for (const row of records) {
    const {requested, effort, response, failure} = row;
    assert.equal(claude(row), outside);
    const route = canonical(requested);
    assert.equal(registered.has(route), !outside);
    if (failure) {
      assert.equal(response, "");
      values.push({route, effort, failed: true});
      continue;
    }
    assert(response, "Missing response without a failure marker");
    const auto = predict(response);
    const prior = predictR2(response);
    const initial = predict(response, "auto", originalR3);
    const gpt = requested.startsWith("gpt-");
    const mode = gpt ? "codex" : "antigravity";
    const manual = predict(response, mode);
    const priorManual = predictR2(response, mode);
    assert.deepEqual(await identifyMixedOnline(response), auto);
    assert.deepEqual(await (gpt ? identifyCodexOnline(response) : identifyAntigravityOnline(response)), manual);
    if (auto.label) {
      assert(registered.has(auto.label));
      assert.equal(auto.platform, auto.label.startsWith("gpt-") ? "codex" : "antigravity");
    }
    if (manual.label) assert.equal(manual.label.startsWith("gpt-"), gpt);
    if (gpt) {
      assert.equal(auto.label, prior.label, "Codex replay changed");
      assert.equal(manual.label, priorManual.label, "Manual Codex replay changed");
    }
    // A parse failure cannot earn a successful rejection.
    const success = r => outside ? !r.label && r.path !== "invalid" : r.label === route;
    const wrong = r => !!r.label && !success(r);
    values.push({route, effort, before: success(prior), initial: success(initial), hit: success(auto),
      beforeManual: success(priorManual), manual: success(manual),
      beforeWrong: wrong(prior), wrong: wrong(auto), manualWrong: wrong(manual),
      beforeInvalid: prior.path === "invalid", invalid: auto.path === "invalid",
      complete: auto.valid && !response.trim().startsWith("```"),
      unknown: !outside && !auto.label && auto.path !== "invalid"});
  }
  return {total: describe(values), models: group(values, "route"),
    ...(values.every(v => v.effort) ? {efforts: group(values, "effort")} : {})};
}

try {
  await assert.rejects(identifyAntigravityOnline(ANTIGRAVITY_SAMPLES[0].response), /unavailable/);
  for (const {model, response} of ANTIGRAVITY_SAMPLES) {
    assert.equal((await identifyAntigravityOnline(response)).label, model);
  }
  assert(fetched.length === 2 && fetched.every(url => url.endsWith("pairs48-gemini-v3.json")));
  for (const {model, response} of samples) assert.equal((await identifyMixedOnline(response)).label, model);
  for (const input of ["null", "[]", "{}", "invalid", JSON.stringify(Array(48).fill([0, "Nike"]))]) {
    assert.equal((await identifyMixedOnline(input)).label, null);
    assert.equal((await identifyAntigravityOnline(input)).label, null);
    assert.equal((await identifyCodexOnline(input)).label, null);
  }
  // Use a real answer to test the number gate and both language model groups.
  for (const sample of [PUBLIC_SAMPLES[0], ANTIGRAVITY_SAMPLES[0]]) {
    const plain = sample.response.trim().replace(/^```[^\n]*\n([\s\S]*?)```$/, "$1");
    const pairs = JSON.parse(plain);
    const fixed = JSON.stringify(pairs.map(([, brand], i) => [references.ranges[i][0], brand]));
    assert.equal((await identifyMixedOnline(fixed)).label, null);
    const manual = sample.model.startsWith("gpt-") ? identifyCodexOnline : identifyAntigravityOnline;
    assert.equal((await manual(fixed)).label, null);
    assert.equal((await manual(sample.response)).label, sample.model);
  }
  const replay = await evaluate(history);
  const pilotGemini = await evaluate(earlier);
  const pilotClaude = await evaluate(controls, true);
  assert.deepEqual([replay.total.previous, replay.total.correct, replay.total.failed], [293, 294, 5]);
  // The first 120 replies informed our decision to preserve the R2 floor.
  // They cannot serve as independent evidence for that change.
  const first = rows("confirmation-review48");
  const firstGemini = await evaluate(first.slice(0, 80));
  const firstClaude = await evaluate(first.slice(80), true);
  assert.deepEqual([firstGemini.total.previous, firstGemini.total.initial, firstGemini.total.correct], [54, 73, 71]);
  assert.deepEqual([firstClaude.total.previous, firstClaude.total.initial, firstClaude.total.correct], [40, 39, 40]);
  const results = {replay, pilotGemini, pilotClaude, firstGemini, firstClaude};
  if (!process.argv.includes("--replay-only")) {
    const fresh = rows("confirmation-review48-r31");
    const {gemini, claude: ood} = manifest.protocol.order;
    assert.deepEqual([gemini.length, ood.length], [80, 16]);
    assert.deepEqual(fresh.map(q => q.requested), [...gemini, ...ood]);
    assert(fresh.every(q => q.requested.endsWith("-" + q.effort)));
    if (!process.argv.includes("--report")) {
      assert.equal(sha("data/public/confirmation-review48-r31.jsonl"), manifest.confirmation_sha256);
      for (const {first_start, last_end} of Object.values(manifest.observed_utc)) {
        assert(Date.parse(first_start) > Date.parse(manifest.frozen_utc));
        assert(Date.parse(last_end) >= Date.parse(first_start));
      }
    }
    results.gemini = await evaluate(fresh.slice(0, 80));
    results.claude = await evaluate(fresh.slice(80), true);
  }
  if (process.argv.includes("--report")) console.log(JSON.stringify(results));
  else {
    for (const [name, value] of Object.entries(results)) {
      assert.deepEqual(value, manifest.results[name], name);
      console.log(name, value.total);
    }
  }
} finally {
  globalThis.fetch = original;
}
