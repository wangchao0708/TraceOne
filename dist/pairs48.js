/** Frozen TraceOne one-question, 48-pair classifier. All scoring is local. */
const ASTRA = "gpt-6-astra";
const SOL = "gpt-6.1-sol";
const SIZE = 48;
const SUM = (xs) => xs.reduce((a, b) => a + b, 0);
const MEAN = (xs) => SUM(xs) / xs.length;
const DOT = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const TOP = (xs, n) => MEAN([...xs].sort((a, b) => b - a).slice(0, n));
const ARGMAX = (xs) => xs.indexOf(Math.max(...xs));
const GAP = (xs, j) => xs[j] - Math.max(...xs.filter((_, i) => i !== j));
const ZERO = (n) => Array(n).fill(0);
const SAFE = (obj, key) => Object.hasOwn(obj, key) ? obj[key] : 0;

function cachedAsset(path, prepare) {
  let pending;
  return () => pending ??= fetch(new URL(path, import.meta.url)).then((response) => {
    if (!response.ok) throw new Error("48-pair model assets unavailable");
    return response.json();
  }).then(prepare).catch((error) => { pending = undefined; throw error; });
}

export const loadPairs48 = cachedAsset("./data/pairs48-v1.json", preparePairs48);
const loadCore = cachedAsset("./data/pairs48-v1-core.json", raw => ({raw, ready: preparePairs48(raw)}));
const loadExpanded = cachedAsset("./data/pairs48-v1-expanded.json", model => model);

function frequency(xs) {
  const out = new Map();
  for (const x of xs) out.set(x, (out.get(x) ?? 0) + 1);
  return out;
}

function withNumbers(point, reference = false) {
  const nums = point.number;
  const positive = nums.filter((n) => n > 0);
  const count = frequency(positive);
  const blocks = ZERO(40);
  nums.forEach((n, i) => { if (n) blocks[10 * Math.floor(i / 12) + n % 10]++; });
  const hist = new Map(Array.from(count, ([n, k]) => [n, Math.sqrt(k / positive.length)]));
  return {
    ...point,
    valid: positive.length,
    hist,
    ...(reference ? {} : {numbers: [...hist.keys()], weights: [...hist.values()]}),
    digits: blocks.map((k) => Math.sqrt(k / positive.length)),
  };
}

function prepareReference(point) {
  const reference = withNumbers(point, true);
  const bins = new Float64Array(356);
  for (const [number, weight] of reference.hist) bins[number] = weight;
  return {...reference, bins};
}

function book(rank) {
  const refs = (rank.refs ?? rank.points).map(prepareReference);
  const routes = rank.routes;
  const perRoute = routes.map((r) => rank.labels.flatMap((label, i) => label === r ? [i] : []));
  const totals = Array.from({length: SIZE}, (_, j) => frequency(refs.map((x) => x.brand[j])));
  const brand = perRoute.map((indices) => totals.map((_, j) => frequency(indices.map((i) => refs[i].brand[j]))));
  const mode = brand.map((columns, i) => MEAN(columns.map((c) => Math.max(...c.values()) / perRoute[i].length)));
  const global = frequency(refs.flatMap((p) => p.number.filter(Boolean)));
  const globalDenom = SUM([...global.values()]) + 355;
  const priors = Array.from({length: 356}, (_, n) => ((global.get(n) ?? 0) + 1) / globalDenom);
  const numLog = perRoute.map((indices) => {
    const count = frequency(indices.flatMap((i) => refs[i].number.filter(Boolean)));
    const denom = SUM([...count.values()]) + 200;
    return priors.map((p, n) => n ? Math.log(((count.get(n) ?? 0) + 200 * p) / (denom * p)) : 0);
  });
  return {...rank, refs, perRoute, totals, brand, mode, numLog};
}

export function preparePairs48(data) {
  if (data.schema !== "traceone-pairs48-v1") throw new Error("Unexpected 48-pair asset schema");
  let expanded, heldOut;
  const pairRules = data.legacy.pairs.map((pair) => ({
    ...pair,
    kind: pair.params[0],
    coef: Object.fromEntries(pair.keys.map((key, i) => [key, pair.coef[i]])),
  }));
  return {
    ...data,
    legacy: {...data.legacy, rank: book(data.legacy.rank), pairRules},
    get expanded() {
      const model = data.expanded;
      return expanded ??= {...model, rank: book(model.rank),
        keyMap: new Map(model.rank.keys.map((key, i) => [key, i]))};
    },
    get strict() {
      const strict = data.strict;
      return heldOut ??= {...strict, rank: book(strict.rank),
        near: {...strict.near, refs: strict.near.refs.map(prepareReference)}};
    },
  };
}

function normalizeBrand(text, data) {
  if (typeof text !== "string" || [...text.trim()].length < 1 || [...text.trim()].length > 80 || /[\r\n|;]/.test(text)) return null;
  const normalized = Array.from(text.normalize("NFKD"), (c) => Object.hasOwn(data.casefold, c) ? data.casefold[c] : c.toLowerCase())
    .join("").replace(/[^\p{L}\p{N}]/gu, "");
  return /\p{L}/u.test(normalized) ? normalized : null;
}

function parseJSON(text) {
  // JavaScript JSON numbers collapse 1 and 1.0, whereas the protocol requires an integer literal.
  return JSON.parse(text.replace(/"(?:[^"\\]|\\[\s\S])*"|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/g,
    (token) => token[0] !== '"' && /[.eE]/.test(token) ? "null" : token));
}

function cleanPair(pair, data) {
  if (!Array.isArray(pair) || pair.length !== 2 || !Number.isSafeInteger(pair[0])) return null;
  const name = normalizeBrand(pair[1], data);
  return name === null ? null : [pair[0], name];
}

function align(pairs, data, limit) {
  const point = {brand: [], number: []};
  pairs.forEach(([n, brand], i) => {
    const [lo, hi] = data.ranges[i];
    point.brand.push(brand);
    point.number.push(n >= lo && n <= hi ? n : 0);
  });
  return point.number.filter((n) => !n).length <= limit ? withNumbers(point) : null;
}

function parse(text, data) {
  if (typeof text !== "string") return {point: null, valid: false, plain: ""};
  const input = text.trim();
  const fenced = input.startsWith("```") && input.endsWith("```");
  const plain = fenced ? (input.includes("\n") ? input.slice(input.indexOf("\n") + 1, -3).trim() : "") : input;
  let grid = null;
  try { grid = parseJSON(plain); } catch { return {point: null, valid: false, plain, malformed: true, fenced}; }
  const pairs = Array.isArray(grid) ? grid.map((p) => cleanPair(p, data)) : [];
  if (pairs.length !== SIZE || pairs.some((p) => !p)) return {point: null, valid: false, plain, pairs, fenced};
  const point = align(pairs, data, 6);
  return {point, valid: !fenced && point?.valid === SIZE, plain, pairs, fenced};
}

function numMatch(a, b) {
  let exact = 0, digit = 0, valid = 0;
  for (let i = 0; i < 12; i++) {
    const x = a.number[i], y = b.number[i];
    if (!x || !y) continue;
    valid++;
    exact += x === y;
    digit += (x % 10 === y % 10) + (Math.floor(x / 10) % 10 === Math.floor(y / 10) % 10)
      + (Math.floor(x / 100) % 10 === Math.floor(y / 100) % 10);
  }
  let histogram = 0;
  for (let i = 0; i < a.numbers.length; i++) histogram += a.weights[i] * b.bins[a.numbers[i]];
  let digitHistogram = 0;
  for (let i = 0; i < a.digits.length; i++) digitHistogram += a.digits[i] * b.digits[i];
  return .15 * exact / Math.max(1, valid) + .25 * digit / (3 * Math.max(1, valid))
    + .45 * histogram + .15 * digitHistogram;
}

function z(xs) {
  const mean = MEAN(xs);
  const sd = Math.max(Math.sqrt(MEAN(xs.map((v) => (v - mean) ** 2))), 1e-9);
  return xs.map((v) => (v - mean) / sd);
}

function views(m, p, aligned = false) {
  const bl = p.brand.filter(Boolean).length;
  const denominator = aligned ? bl : SIZE;
  const b = m.refs.map((r) => {
    let matches = 0;
    for (let i = 0; i < SIZE; i++) matches += p.brand[i] === r.brand[i];
    return matches / denominator;
  });
  const n = m.refs.map((r) => numMatch(p, r));
  const mix = m.mix ?? m.params[0];
  const raw = ZERO(m.routes.length);
  for (let i = 0; i < b.length; i++) {
    const sim = Math.exp(mix * b[i] + (1 - mix) * n[i] - 1);
    m.dual[i].forEach((coef, j) => { raw[j] += sim * coef; });
  }
  const prior = p.brand.map((name, i) => ((m.totals[i].get(name) ?? 0) + .25) / (m.refs.length + .25 * (m.totals[i].size + 1)));
  const ll = [], ratio = [];
  m.brand.forEach((columns, j) => {
    let a = 0, b = 0;
    columns.forEach((c, i) => {
      if (aligned && !p.brand[i]) return;
      const value = ((c.get(p.brand[i]) ?? 0) + 2 * prior[i]) / (m.perRoute[j].length + 2);
      a += Math.log(value);
      b += Math.log(value / prior[i]);
    });
    ll.push(a / SIZE);
    ratio.push(b / SIZE);
  });
  const num = m.numLog.map((log) => SUM(p.number.map((x) => log[x])) / p.valid);
  return {b, n, raw, ll, ratio, num};
}

function logistic(guard, x) {
  const total = x.reduce((s, value, i) => s + (value - guard.center[i]) / guard.scale[i] * guard.coefficients[i],
    guard.coefficients[x.length]);
  return 1 / (1 + Math.exp(-total));
}

function legacyScore(model, p, aligned = false) {
  const m = model.rank;
  const {b, n, raw, ll, ratio, num} = views(m, p, aligned);
  const rz = z(ratio), rank = z(raw).map((v, i) => v + m.params[2] * rz[i]);
  const j = ARGMAX(rank), closed = m.routes[j];
  const near = TOP(m.perRoute[j].map((i) => b[i]), 3), nearNum = TOP(m.perRoute[j].map((i) => n[i]), 3);
  const x = [raw[j], GAP(raw, j), GAP(rank, j), ll[j], ratio[j], GAP(ratio, j),
    near, near - m.mode[j], near - Math.max(...b), num[j], GAP(num, j), nearNum, nearNum - Math.max(...n)];
  const support = logistic(model.guard, x);
  const label = support >= model.guard.threshold ? closed : null;
  return {label, closed, support, threshold: model.guard.threshold, scores: rank, near};
}

function featureList(p, kind, scale = .35) {
  const out = [];
  p.brand.forEach((name, i) => { if (name) out.push([`brand${i}=${name}`, 1]); });
  if (kind === "brand") return out;
  p.number.forEach((n, i) => {
    out.push([`x${i}=${n}`, scale]);
    for (const u of [1, 10, 100]) out.push([`d${i}-${u}=${Math.floor(n / u) % 10}`, scale * .7]);
    out.push([`band${i}=${Math.floor(n / 30)}`, scale * .6]);
  });
  for (let i = 0; i < p.number.length - 1; i++) out.push([`jump${i}=${Math.floor((p.number[i+1] - p.number[i]) / 40)}`, scale * .6]);
  for (const [n, count] of frequency(p.number)) out.push([`n=${n}`, scale * count]);
  return out;
}

function pairLogit(pair, p) {
  return pair.intercept + SUM(featureList(p, pair.kind, 1).map(([k, x]) => x * SAFE(pair.coef, k)));
}

function expandedScore(model, p) {
  const m = model.rank;
  const {b, raw, ll, ratio, num} = views(m, p);
  const near = m.perRoute.map((ids) => TOP(ids.map((i) => b[i]), 5));
  const keyMap = model.keyMap;
  const features = featureList(p, m.kind).map(([k, x]) => [keyMap.get(k), x]).filter(([i]) => i !== undefined);
  const lr = m.coef.map((coefs, j) => m.intercept[j] + SUM(features.map(([i, x]) => x * coefs[i])));
  const zz = z(raw), rz = z(ratio), rank = z(lr).map((v, i) => model.alpha * v + (1 - model.alpha) * zz[i] + .20 * rz[i]);
  const j = ARGMAX(rank);
  const x = [lr[j], GAP(lr, j), raw[j], GAP(raw, j), GAP(rank, j), ll[j], ratio[j], GAP(ratio, j), near[j], GAP(near, j), num[j]];
  const support = logistic(model.guard, x);
  return {label: support >= model.guard.threshold ? m.routes[j] : null, support, threshold: model.guard.threshold, scores: rank, near: near[j]};
}

function partialCandidates(parsed, data) {
  if (parsed.fenced) return [];
  if (parsed.pairs?.length === 47 && parsed.pairs.every(Boolean)) {
    const options = [];
    for (let slot = 0; slot < SIZE; slot++) {
      const pairs = [...parsed.pairs.slice(0, slot), [0, ""], ...parsed.pairs.slice(slot)];
      const point = align(pairs, data, 7);
      if (!point) continue;
      const score = SUM(pairs.map(([_, brand], i) => {
        if (!brand) return 0;
        const counts = data.legacy.profiles[i];
        return Math.log((SAFE(counts, brand) + .5) / (SUM(Object.values(counts)) + .5 * (Object.keys(counts).length + 1)))
          - (point.number[i] ? 0 : 2);
      }));
      options.push({score, point});
    }
    if (!options.length) return [];
    const best = Math.max(...options.map((o) => o.score));
    return options.filter((o) => o.score >= best - 2).map((o) => o.point);
  }
  if (!parsed.malformed) return [];
  const lines = parsed.plain.split(/\r?\n/).map((line) => line.trim());
  if (lines.length !== 50 || lines[0] !== "[" || lines.at(-1) !== "]") return [];
  let invalid = 0;
  const pairs = [];
  for (let i = 0; i < SIZE; i++) {
    let line = lines[i+1];
    if (i < 47) {
      if (!line.endsWith(",")) return [];
      line = line.slice(0, -1).trimEnd();
    }
    if (!line.startsWith("[") || !line.endsWith("]")) return [];
    let value;
    try { value = parseJSON(line); }
    catch { invalid++; pairs.push([0, ""]); continue; }
    const pair = cleanPair(value, data);
    if (!pair) return [];
    pairs.push(pair);
  }
  const point = invalid === 1 ? align(pairs, data, 7) : null;
  return point ? [point] : [];
}

function scorePairs48(text, data, deferExpanded) {
  const parsed = parse(text, data);
  const p = parsed.point;
  let baseline = null, label = null, scores = null, status = "invalid", used = p?.valid ?? 0;
  if (p) {
    baseline = legacyScore(data.legacy, p);
    for (const pair of data.legacy.pairRules) {
      const [a, b] = pair.pair;
      if (![a, b].includes(baseline.label)) continue;
      const score = pairLogit(pair, p);
      if (score >= pair.cut + .20) baseline.label = b;
      else if (score <= pair.cut - .20) baseline.label = a;
    }
    label = baseline.label;
    scores = baseline;
    status = "legacy";
    if (!label && !deferExpanded) {
      const extra = expandedScore(data.expanded, p);
      if (extra.label && extra.label === baseline.closed) {
        label = extra.label;
        scores = extra;
        status = "agreement";
      }
    }
    if ([ASTRA, SOL].includes(label)) {
      const shift = pairLogit(data.family, p) - data.family.center;
      if (Math.abs(shift) >= data.family.margin) {
        label = shift > 0 ? SOL : ASTRA;
        status = "family";
      }
    }
  } else {
    const partial = partialCandidates(parsed, data).map((point) => ({...legacyScore(data.legacy, point, true), used: point.valid}));
    used = partial[0]?.used ?? 0;
    if (partial[0]?.label && partial.every((x) => x.label === partial[0].label)) {
      scores = partial[0];
      label = scores.label;
      baseline = scores;
      status = "partial";
    }
  }
  return {label, baseline: baseline?.label ?? null, closed: baseline?.closed ?? null, path: status,
    used, valid: parsed.valid, ...(scores ? {scores: scores.scores, support: scores.support, threshold: scores.threshold, near: scores.near} : {})};
}

export function identifyPairs48(text, data) {
  return scorePairs48(text, data, false);
}

export async function identifyPairs48Online(text) {
  const {raw, ready} = await loadCore();
  const first = scorePairs48(text, ready, !raw.expanded);
  if (!raw.expanded && first.path === "legacy" && !first.label && first.closed) {
    raw.expanded = await loadExpanded();
    return identifyPairs48(text, ready);
  }
  return first;
}

function nearVector(p, refs) {
  const n = refs.length;
  const hits = refs.map((r) => p.brand.map((name, i) => Number(r.brand[i] === name)));
  const matches = p.brand.map((_, i) => SUM(hits.map((row) => row[i])));
  const prob = matches.map((x) => (x + .5) / (n + 1));
  const stable = p.brand.map((_, i) => Math.max(...frequency(refs.map((r) => r.brand[i])).values()) / n);
  const inverse = stable.map((t) => 1 - t);
  const lp = prob.map((v) => Math.log(v)), weights = stable.map((v) => .25 + v * v);
  const score = hits.map((r) => DOT(r, weights) / SUM(weights));
  const surprise = [], weight = [];
  for (let i = 0; i < SIZE; i++) for (let j = i + 1; j < SIZE; j++) {
    const pair = SUM(hits.map((r) => r[i] * r[j]));
    const expected = prob[i] * prob[j];
    surprise.push(Math.log((pair + 3 * expected) / (n + 3) / expected));
    weight.push((.10 + inverse[i]) * (.10 + inverse[j]));
  }
  const cat = [MEAN(lp), DOT(lp, weights) / SUM(weights), DOT(lp, inverse) / Math.max(SUM(inverse), .001),
    MEAN(matches.map((a) => Number(a === 0))), TOP(score, 3), Math.max(...score), MEAN(score),
    DOT(surprise, weight) / SUM(weight), MEAN(surprise.map((t) => Number(t < -.5))),
    MEAN([...surprise].sort((a,b) => a-b).slice(0,48)), ...[0,12,24,36].map((i) => MEAN(lp.slice(i,i+12)))];
  const similarities = refs.map((r) => numMatch(p, r));
  let allExact = 0;
  const digit = refs.map((r) => {
    let valid = 0, count = 0;
    for (let i = 0; i < SIZE; i++) {
      const a = p.number[i], b = r.number[i];
      if (!a || !b) continue;
      valid++;
      allExact += a === b;
      for (const u of [1,10,100]) count += Math.floor(a/u)%10 === Math.floor(b/u)%10;
    }
    return count / Math.max(1, 3*valid);
  });
  const freq = frequency(refs.flatMap((r) => r.number.filter(Boolean))), denom = SUM([...freq.values()]) + 355*.5;
  const log = SUM(p.number.filter(Boolean).map((v) => Math.log(((freq.get(v) ?? 0) + .5) / denom))) / p.valid;
  return [...cat,TOP(similarities,3),MEAN(similarities),Math.max(...digit),MEAN(digit),allExact/(n*SIZE),log,SIZE-p.valid,...lp];
}

function jointScore(p, text, refs, ranges) {
  const score = refs.map((r) => {
    let base = 0, weight = 0, brands = 0;
    for (let i = 0; i < SIZE; i++) {
      const match = r.brand[i] === p.brand[i], a = p.number[i], b = r.number[i];
      brands += match;
      if (!a || !b) continue;
      const w = 1 + 3 * match;
      const [lo, hi] = ranges[i];
      base += (1 - Math.min(1, Math.abs(a-b)/(hi-lo)) + Number(a === b)) * w;
      weight += w;
    }
    return base / Math.max(1, weight) + .50 * brands / SIZE;
  });
  let compact = false;
  try { compact = text === JSON.stringify(JSON.parse(text)); } catch { /* fenced or invalid */ }
  return TOP(score, 5) - (compact ? 0 : .05);
}

export function identifyWithoutAstra(text, data) {
  const parsed = parse(text, data);
  if (!parsed.point) return null;
  const p = parsed.point, {rank, guard, near, joint, reserve} = data.strict;
  const candidate = legacyScore({rank, guard}, p).label;
  if (candidate !== SOL) return candidate;
  const x = nearVector(p, near.refs), s = logistic(near.guard, near.indices.map((i) => x[i]));
  if (s < reserve.raw_cut) return null;
  const j = jointScore(p, text.trim(), joint.refs, data.ranges);
  return (s >= reserve.narrow_cut ? j >= joint.threshold : j >= reserve.joint_cut) ? SOL : null;
}

// The 6.3 extension checks both discriminative evidence and absolute agreement
// with complete reference responses. It never runs on the strict holdout path.
const loadAstra63 = cachedAsset("./data/astra63-v1.json", model => model);

function matchAstra63(text, data, model) {
  const {point, valid} = parse(text, data);
  if (!point || point.valid < model.minimumNumbers) return null;
  let margin = model.intercept;
  for (let i = 0; i < SIZE; i++) {
    margin += SAFE(model.weights, `b${i}:${point.brand[i]}`);
    const n = point.number[i];
    if (!n) continue;
    margin += .45 * SAFE(model.weights, `n${n}`);
    margin += .32 * SAFE(model.weights, `d${i}:${n % 10}`);
    margin += .48 * SAFE(model.weights, `x${i}:${n}`);
    margin += .28 * SAFE(model.weights, `t${i}:${Math.floor(n / 30)}`);
  }
  if (margin < model.margin) return null;
  const overlap = model.refs.map(ref =>
    ref.reduce((matches, brand, i) => matches + Number(brand === point.brand[i]), 0));
  const near = TOP(overlap, 3);
  if (near < model.minimumBrands) return null;
  return {
    label: model.route, closed: model.route, path: "astra63", used: point.valid, valid,
    support: 1 / (1 + Math.exp(-margin)), threshold: 1 / (1 + Math.exp(-model.margin)), near: near / SIZE,
  };
}

export function identifyCodex(text, data, extension) {
  return matchAstra63(text, data, extension) ?? identifyPairs48(text, data);
}

export async function identifyCodexOnline(text) {
  const [{ready}, extension] = await Promise.all([loadCore(), loadAstra63()]);
  return matchAstra63(text, ready, extension) ?? identifyPairs48Online(text);
}
