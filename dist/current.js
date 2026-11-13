import { identifyWithArtifacts, parseGridResponse } from "./traceone.js";

const TERRA = "gpt-6.1-terra";
const ASTRA = "gpt-6-astra";
const SOL = "gpt-6.1-sol";

function recoverOuterArray(text) {
  try { JSON.parse(text); return [text, false]; } catch { /* inspect only the missing-array case */ }
  const match = text.match(/^\s*\{\s*"numbers"\s*:\s*([\s\S]*?)\s*\}\s*$/u);
  if (!match) return [text, false];
  const body = match[1];
  // JSON.parse would treat 1.0 and 1e0 as integers. Python's recovery accepts
  // only integer tokens, so check the syntax before decoding this path.
  if (!/^[\s\d,\[\]-]+$/u.test(body)) return [text, false];
  let rows;
  try { rows = JSON.parse(`[${body}]`); } catch { return [text, false]; }
  if (rows.length !== 9 || rows.some((r) => !Array.isArray(r) || r.length !== 35 || r.some((v) => !Number.isInteger(v)))) {
    return [text, false];
  }
  return [`{"numbers":[${body}]}`, true];
}

function identifyCurrent(text, bank, baseline, candidate) {
  const old = identifyWithArtifacts(text, { bank, adapter: baseline });
  const [effective, repaired] = recoverOuterArray(text);
  const base = repaired ? identifyWithArtifacts(effective, { bank, adapter: baseline }) : old;
  const next = identifyWithArtifacts(effective, { bank, adapter: candidate });
  let result = base;
  if ((next.label === TERRA && [null, "gpt-5.6-terra", ASTRA, SOL, "gpt-6-sol"].includes(base.label))
      || (next.label === ASTRA && [null, SOL].includes(base.label))
      || (next.label === SOL && base.label === null)) result = next;
  if (repaired) result = { ...result, parsed: { ...result.parsed, valid: false, repairedOuterArray: true } };
  return [result, old];
}

function recover(text) {
  const [effective, outer] = recoverOuterArray(text);
  if (outer) return [effective, ["missing_outer_array"]];
  try { JSON.parse(text); return [text, []]; } catch { /* inspect bare words in a complete grid */ }
  const match = text.match(/^\s*\{\s*"numbers"\s*:\s*([\s\S]*?)\s*\}\s*$/u);
  if (!match) return [text, []];
  let discarded = 0;
  const body = match[1].replace(/(?<=[\[,])\s*([^\s\[\],{}"\-\p{Nd}]+)\s*(?=[,\]])/gu, (token, atom) => {
    if (["null", "false", "true"].includes(atom) || !/^[\p{L}\p{M}]+$/u.test(atom)) return token;
    discarded += 1;
    return "null";
  });
  if (discarded < 1 || discarded > 9) return [text, []];
  if (!/^[\s\d,\[\]n ul-]+$/u.test(body)) return [text, []];
  let rows;
  try { rows = JSON.parse(body); } catch { return [text, []]; }
  if (!Array.isArray(rows) || rows.length !== 9 || rows.some((r) => !Array.isArray(r) || r.length < 25 || r.length > 45
    || r.some((n) => n !== null && !Number.isInteger(n)))) return [text, []];
  return [`{"numbers":${body}}`, Array(discarded).fill("discarded_bare_word")];
}

function identifyCurrentV2(text, bank, baseline, candidate) {
  const [effective, repairs] = recover(text);
  let [result, original] = identifyCurrent(effective, bank, baseline, candidate);
  if (result.label === null) {
    const next = identifyWithArtifacts(effective, { bank, adapter: candidate });
    if (next.label !== null && next.label === original.adapter.label) result = next;
  }
  if (repairs.length) {
    original = identifyWithArtifacts(text, { bank, adapter: baseline });
    result = { ...result, parsed: { ...result.parsed, valid: false, repairs } };
  }
  return [result, original];
}

function branchEvidence(numbers, artifact) {
  const counts = Array(355).fill(0);
  for (const value of numbers) counts[value - 1] += 1;
  const terra = artifact.models.indexOf(TERRA);
  return Object.fromEntries(Object.entries(artifact.branches).map(([family, branch]) => {
    const score = branch.probability.map((probabilities) => {
      const sum = probabilities.reduce((acc, p, i) => acc + (family === "count"
        ? counts[i] * Math.log(p)
        : counts[i] ? Math.log(p) : Math.log1p(-p)), 0);
      return sum / (family === "count" ? numbers.length : counts.length);
    });
    const gap = score[terra] - Math.max(...score.filter((_, i) => i !== terra));
    return [family, score[terra] >= branch.min_score - 1e-12 && gap > branch.min_gap + 1e-12];
  }));
}

function usableNumbers(text) {
  const [effective] = recover(text);
  let grid;
  try { grid = JSON.parse(effective); } catch { return []; }
  if (grid && !Array.isArray(grid) && Object.keys(grid).length === 1 && Object.hasOwn(grid, "numbers")) {
    grid = grid.numbers;
  }
  const integer = (value) => Number.isInteger(value) && value >= 1 && value <= 355;
  if (!Array.isArray(grid) || grid.length !== 9 || grid.some((row) => {
    if (!Array.isArray(row)) return true;
    const count = row.filter(integer).length;
    return count < 25 || count > 45;
  })) return [];
  const { numbers } = parseGridResponse(effective);
  return numbers.length >= 280 && numbers.length <= 350 ? numbers : [];
}

function identifyLikelihood(text, bank, baseline, head, artifact) {
  const [old, base] = identifyCurrentV2(text, bank, baseline, head);
  let label = old.label;
  if (label !== TERRA) {
    const values = usableNumbers(text);
    if (values.length) {
      const evidence = branchEvidence(values, artifact);
      if (evidence.presence && (label === null || evidence.count)) label = TERRA;
    }
  }
  return [label, old.label, base.label];
}

function identifyLuna(text, bank, baseline, head, terra, luna) {
  const [incumbent, , published] = identifyLikelihood(text, bank, baseline, head, terra);
  if (incumbent !== null) return [incumbent, incumbent, published];
  const numbers = usableNumbers(text);
  if (!numbers.length) return [null, incumbent, published];
  const target = "gpt-5.6-luna";
  const index = luna.models.indexOf(target);
  const counts = Array(355).fill(0);
  for (const number of numbers) counts[number - 1] += 1;
  const passes = luna.branches.every((branch) => {
    const scores = branch.probability.map((row) =>
      row.reduce((sum, p, i) => sum + Math.log(p) * counts[i], 0) / numbers.length);
    const gap = scores[index] - Math.max(...scores.filter((_, i) => i !== index));
    return scores[index] >= branch.min_score - 1e-12 && gap > branch.min_gap + 1e-12;
  });
  return [passes ? target : null, incumbent, published];
}

// The classifier components are frozen together with the confirmation run.
function decision(text, bank, baseline, profile) {
  const { head, terra, luna, mixture, envelope, correction, abstention, joint } = profile;
  const related = ["gpt-6.1-terra", "gpt-6.1-sol", "gpt-6-astra"];
  const branches = mixture.branches.map((branch) => ({
    thresholds: branch.thresholds,
    logProbability: branch.probability.map((model) => model.map((row) => row.map(Math.log))),
  }));

  function identify(text) {
    const [incumbent, , published] = identifyLuna(text, bank, baseline, head, terra, luna);
    const before = [incumbent, incumbent, published];
    if (incumbent !== null && !related.includes(incumbent)) return before;
    const numbers = usableNumbers(text);
    if (!numbers.length) return before;
    const counts = Array(355).fill(0);
    for (const number of numbers) counts[number - 1] += 1;
    let allowed = incumbent === null ? ["gpt-5.6-luna"] : related.filter((model) => model !== incumbent);
    for (const branch of branches) {
      const scores = branch.logProbability.map((model) => Math.max(...model.map((row) =>
        row.reduce((sum, logp, i) => sum + logp * counts[i], 0) / numbers.length)));
      const idx = scores.indexOf(Math.max(...scores));
      const route = mixture.models[idx];
      if (!allowed.includes(route)) return before;
      const [minScore, minGap] = branch.thresholds[route];
      const gap = scores[idx] - Math.max(...scores.filter((_, i) => i !== idx));
      if (scores[idx] < minScore - 1e-12 || gap <= minGap + 1e-12) return before;
      allowed = [route];
    }
    return [allowed[0], incumbent, published];
  }

  function summary(text, numbers, normalization = envelope) {
    const [effective] = recover(text);
    const payload = JSON.parse(effective);
    const grid = Array.isArray(payload) ? payload : payload.numbers;
    const counts = Array(355).fill(0);
    const digits = Array(10).fill(0);
    const bins = Array(16).fill(0);
    const jumps = Array(16).fill(0);
    const valid = (value) => Number.isInteger(value) && value > 0 && value <= 355;
    for (const value of numbers) {
      counts[value - 1] += 1;
      digits[value % 10] += 1;
      bins[Math.floor((value - 1) * 16 / 355)] += 1;
    }
    let reversing = 0;
    let triplets = 0;
    let crossing = 0;
    let pairs = 0;
    const rowCoverage = grid.map((row) => {
      const values = row.filter(valid);
      for (let i = 1; i < row.length; i += 1) {
        if (!valid(row[i - 1]) || !valid(row[i])) continue;
        const delta = row[i] - row[i - 1];
        jumps[Math.min(Math.floor(Math.abs(delta) * 16 / 355), 15)] += 1;
        pairs += 1;
        crossing += Number((row[i] > 178) !== (row[i - 1] > 178));
        if (i > 1 && valid(row[i - 2])) {
          reversing += Number(delta * (row[i - 1] - row[i - 2]) < 0);
          triplets += 1;
        }
      }
      return new Set(values).size / values.length;
    });
    const mean = (values) => values.reduce((a, b) => a + b, 0) / values.length;
    const std = (values, center) => Math.sqrt(mean(values.map((x) => (x - center) ** 2)));
    const count = numbers.length;
    const average = mean(numbers);
    const rowAverage = mean(rowCoverage);
    const root = (values, denominator) => values.map((v) => Math.sqrt(v / denominator));
    const expected = count / 355;
    const result = [
      new Set(numbers).size / count, rowAverage, std(rowCoverage, rowAverage), average / 355,
      std(numbers, average) / 355, numbers.filter((v) => v % 2 === 0).length / count,
      reversing / triplets, crossing / pairs,
      ...root(jumps, pairs), ...root(bins, count), ...root(digits, count),
      mean(counts.map((c) => (c - expected) ** 2 / expected)),
    ];
    return result.map((value, i) => (value - normalization.center[i]) / normalization.scale[i]);
  }

  function localDistance(input, references) {
    const distances = references.map((row) => row.reduce((sum, value, i) => sum + (value - input[i]) ** 2, 0));
    distances.sort((a, b) => a - b);
    return (distances[0] + distances[1] + distances[2]) / 3;
  }

  function identifyEnvelope(text) {
    const [candidate, , baseline] = identify(text);
    if (candidate === null || candidate === baseline) return [candidate, candidate, baseline];
    if (!Object.hasOwn(envelope.routes, candidate)) return [baseline, baseline, baseline];
    const input = summary(text, usableNumbers(text));
    const { references, ceiling } = envelope.routes[candidate];
    const average = localDistance(input, references);
    return [average <= ceiling + 1e-12 * Math.max(1, ceiling) ? candidate : null, candidate, baseline];
  }

  const correctionLog = correction?.probabilities.map((p) => p.map((m) => m.map((row) => row.map(Math.log))));
  function identifyDisagreement(text) {
    const [candidate, , baseline] = identifyEnvelope(text);
    const unchanged = [candidate, candidate, baseline];
    if (!["gpt-5.6-terra", "gpt-6-astra", "gpt-6-sol", "gpt-6.1-sol"].includes(candidate)) return unchanged;
    const [effective] = recover(text);
    const { adapter } = identifyWithArtifacts(effective, { bank, adapter: head });
    const target = "gpt-6.1-terra";
    const targetScore = adapter.adapterScores[target];
    if (targetScore === undefined || Object.values(adapter.adapterScores).filter((s) => s > targetScore).length > 1) {
      return unchanged;
    }
    const numbers = usableNumbers(text);
    if (!numbers.length) return unchanged;
    const counts = Array(355).fill(0);
    for (const number of numbers) counts[number - 1] += 1;
    for (const branch of correctionLog) {
      const scores = branch.map((model) => Math.max(...model.map((row) =>
        row.reduce((sum, logp, i) => sum + logp * counts[i], 0))));
      if (mixture.models[scores.indexOf(Math.max(...scores))] !== target) return unchanged;
    }
    const input = summary(text, numbers, correction);
    const support = Object.fromEntries(Object.entries(correction.support).map(([model, { references, ceiling }]) =>
      [model, localDistance(input, references) / ceiling]));
    if (support[target] <= 1 && Object.entries(support).every(([m, d]) => m === target || support[target] < d)) {
      return [target, candidate, baseline];
    }
    return unchanged;
  }

  const recoveryBranches = abstention?.branches.map(({ p, minimum_terra_score }) => ({
    logProbability: p.map((model) => model.map((row) => row.map(Math.log))), minimumScore: minimum_terra_score,
  }));
  function identifyAbstention(text) {
    // Mirror the Python fallback for a label lacking a current support profile.
    const [proposal, , published] = identify(text);
    if (proposal !== null && proposal !== published && !Object.hasOwn(envelope.routes, proposal)) {
      return [published, published, published];
    }
    const [before, , baseline] = identifyDisagreement(text);
    const unchanged = [before, before, baseline];
    if (![null, "gpt-5.6-terra", "gpt-5.6-sol", "gpt-6-astra", "gpt-6-sol", "gpt-6.1-sol"].includes(before)) return unchanged;
    const target = "gpt-6.1-terra";
    const [effective] = recover(text);
    const { adapter } = identifyWithArtifacts(effective, { bank, adapter: head });
    const score = adapter.adapterScores[target];
    const maxBetter = before === null ? 0 : 1;
    if (score === undefined || Object.values(adapter.adapterScores).filter((s) => s > score).length > maxBetter) return unchanged;
    const numbers = usableNumbers(text);
    if (!numbers.length) return unchanged;
    const counts = Array(355).fill(0);
    for (const number of numbers) counts[number - 1] += 1;
    for (const { logProbability, minimumScore } of recoveryBranches) {
      const scores = logProbability.map((model) => Math.max(...model.map((row) =>
        row.reduce((sum, logp, i) => sum + logp * counts[i], 0) / numbers.length)));
      const best = scores.indexOf(Math.max(...scores));
      if (mixture.models[best] !== target || (before === null && scores[best] < minimumScore)) return unchanged;
    }
    const input = summary(text, numbers, abstention);
    const distances = Object.fromEntries(Object.entries(abstention.support).map(([label, { references, ceiling }]) =>
      [label, localDistance(input, references) / ceiling]));
    if (distances[target] <= (before === null ? 1.1 : 1)
        && Object.entries(distances).every(([label, d]) => label === target || distances[target] < d)) {
      return [target, before, baseline];
    }
    return unchanged;
  }

  const jointLog = joint?.branches.map(({ p, floors }) => ({
    logProbability: p.map((model) => model.map((row) => row.map(Math.log))), floors,
  }));

  function lagTwo(values) {
    const left = values.slice(0, -2);
    const right = values.slice(2);
    const mean = (x) => x.reduce((a, b) => a + b, 0) / x.length;
    const a = mean(left);
    const b = mean(right);
    let cov = 0;
    let varLeft = 0;
    let varRight = 0;
    for (let i = 0; i < left.length; i += 1) {
      cov += (left[i] - a) * (right[i] - b);
      varLeft += (left[i] - a) ** 2;
      varRight += (right[i] - b) ** 2;
    }
    return cov / Math.sqrt(varLeft * varRight);
  }

  function identifyJoint(text) {
    const [before, , baseline] = identifyAbstention(text);
    const unchanged = [before, before, baseline];
    if (before !== null) return unchanged;
    const numbers = usableNumbers(text);
    if (!numbers.length) return unchanged;
    const point = summary(text, numbers, joint);
    if (!point.every(Number.isFinite)) return unchanged;
    const radius = joint.support.map(({ references, ceiling }) => localDistance(point, references) / ceiling);
    const nearest = radius.indexOf(Math.min(...radius));
    const [effective] = recover(text);
    const { adapter } = identifyWithArtifacts(effective, { bank, adapter: head });
    const ranking = mixture.models.map((model) => adapter.adapterScores[model] ?? -Infinity);
    if (ranking.indexOf(Math.max(...ranking)) !== nearest) return unchanged;
    const route = mixture.models[nearest];
    const sol = route === "gpt-6.1-sol";
    if (sol && radius[nearest] <= 1 && lagTwo(numbers) <= joint.sol_lag_ceiling) return [route, before, baseline];
    if (radius[nearest] > (sol ? 1.2 : 1.35)) return unchanged;
    const counts = Array(355).fill(0);
    for (const value of numbers) counts[value - 1] += 1;
    for (const { logProbability, floors } of jointLog) {
      const scores = logProbability.map((models) => Math.max(...models.map((profile) =>
        profile.reduce((sum, value, i) => sum + value * counts[i], 0) / numbers.length)));
      if (scores.indexOf(Math.max(...scores)) !== nearest || scores[nearest] < floors[nearest] - 1e-12) return unchanged;
    }
    return [route, before, baseline];
  }
  return identifyJoint(text)[0];
}

let currentPromise;
export function loadCurrentProfile() {
  if (!currentPromise) {
    currentPromise = fetch(new URL("./data/codex_low_current.json", import.meta.url))
      .then((response) => {
        if (!response.ok) throw new Error("Unable to load current model profiles");
        return response.json();
      })
      .catch((error) => {
        currentPromise = undefined;
        throw error;
      });
  }
  return currentPromise;
}

export function identifyCurrentProfile(text, { bank, adapter, current }) {
  const label = decision(text, bank, adapter, current);
  const [effective, repairs] = recover(text);
  const original = identifyWithArtifacts(text, { bank, adapter });
  const kernel = identifyWithArtifacts(effective, { bank, adapter: current.head });
  if (!repairs.length && label === original.label && !kernel.parsed.numbers.length) return original;
  const source = label !== null && label === original.label ? original : kernel;
  const sameCandidate = label !== null && label === source.label;
  return {
    ...source,
    status: label === null ? "unknown" : "identified",
    label,
    supportPassed: label !== null,
    supportPath: sameCandidate ? source.supportPath
      : label === null ? source.label === null ? source.supportPath : "optimized_rejected" : "current_agreement",
    supportDistance: sameCandidate ? source.supportDistance : null,
    supportThreshold: sameCandidate ? source.supportThreshold : null,
    supportPValue: sameCandidate ? source.supportPValue : null,
    parsed: repairs.length ? { ...kernel.parsed, valid: false, repairs } : source.parsed,
    adapter: { ...source.adapter, adapterScores: kernel.adapter.adapterScores },
  };
}
