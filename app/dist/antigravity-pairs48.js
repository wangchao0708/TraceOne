/** Frozen TraceAGY one-question, 48-pair Gemini classifier. All scoring runs locally. */
const SIZE = 48;
const SUM = (xs) => xs.reduce((a, b) => a + b, 0);
const MEAN = (xs) => SUM(xs) / xs.length;
const DOT = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const TOP = (xs, n) => {
  const k = Math.min(n, xs.length);
  return MEAN([...xs].sort((a, b) => b - a).slice(0, k));
};
const ARGMAX = (xs) => {
  let bestI = 0;
  let bestV = xs[0];
  for (let i = 1; i < xs.length; i++) {
    if (xs[i] > bestV) {
      bestV = xs[i];
      bestI = i;
    }
  }
  return bestI;
};
const GAP = (xs, j) => xs[j] - Math.max(...xs.filter((_, i) => i !== j));
const ZERO = (n) => Array(n).fill(0);
const SAFE = (obj, key) => (Object.hasOwn(obj, key) ? obj[key] : 0);

let pending;
export function loadPairs48() {
  pending ??= fetch(new URL("./data/pairs48-gemini-v2.json", import.meta.url))
    .then((response) => {
      if (!response.ok) throw new Error("48-pair Gemini model assets unavailable");
      return response.json();
    })
    .then(preparePairs48)
    .catch((error) => {
      pending = undefined;
      throw error;
    });
  return pending;
}

function frequency(xs) {
  const out = new Map();
  for (const x of xs) out.set(x, (out.get(x) ?? 0) + 1);
  return out;
}

function withNumbers(point) {
  const nums = point.number;
  const positive = nums.filter((n) => n > 0);
  const count = frequency(positive);
  const blocks = ZERO(40);
  nums.forEach((n, i) => {
    if (n > 0) blocks[10 * Math.floor(i / 12) + (n % 10)]++;
  });
  const denom = Math.max(1, positive.length);
  return {
    ...point,
    valid: positive.length,
    hist: new Map(Array.from(count, ([n, k]) => [n, Math.sqrt(k / denom)])),
    digits: blocks.map((k) => Math.sqrt(k / denom)),
  };
}

function book(rank) {
  const refs = (rank.refs ?? rank.points).map(withNumbers);
  const routes = rank.routes;
  const perRoute = routes.map((r) =>
    rank.labels.flatMap((label, i) => (label === r ? [i] : []))
  );
  const totals = Array.from({ length: SIZE }, (_, j) =>
    frequency(refs.map((x) => x.brand[j]))
  );
  const brand = perRoute.map((indices) =>
    totals.map((_, j) => frequency(indices.map((i) => refs[i].brand[j])))
  );
  const mode = brand.map((columns, i) =>
    MEAN(columns.map((c) => Math.max(...c.values()) / perRoute[i].length))
  );
  const global = frequency(refs.flatMap((p) => p.number.filter((n) => n > 0)));
  const globalDenom = SUM([...global.values()]) + 355;
  const priors = Array.from(
    { length: 356 },
    (_, n) => ((global.get(n) ?? 0) + 1) / globalDenom
  );
  const numLog = perRoute.map((indices) => {
    const count = frequency(
      indices.flatMap((i) => refs[i].number.filter((n) => n > 0))
    );
    const denom = SUM([...count.values()]) + 200;
    return priors.map((p, n) =>
      n ? Math.log(((count.get(n) ?? 0) + 200 * p) / (denom * p)) : 0
    );
  });
  const keyMap = rank.keys
    ? new Map(rank.keys.map((k, i) => [k, i]))
    : undefined;
  return { ...rank, refs, perRoute, totals, brand, mode, numLog, keyMap };
}

export function preparePairs48(data) {
  if (data.schema !== "traceagy-pairs48-v1") {
    throw new Error(`Unexpected 48-pair asset schema: ${data.schema}`);
  }
  return {
    ...data,
    legacy: { ...data.legacy, rank: book(data.legacy.rank) },
    expanded: { ...data.expanded, rank: book(data.expanded.rank) },
    ...(data.strict
      ? { strict: { ...data.strict, rank: book(data.strict.rank) } }
      : {}),
  };
}

function normalizeBrand(text, data) {
  if (
    typeof text !== "string" ||
    [...text.trim()].length < 1 ||
    [...text.trim()].length > 80 ||
    /[\r\n|;]/.test(text)
  ) {
    return null;
  }
  const normalized = Array.from(text.normalize("NFKD"), (c) =>
    Object.hasOwn(data.casefold, c) ? data.casefold[c] : c.toLowerCase()
  )
    .join("")
    .replace(/[^\p{L}\p{N}]/gu, "");
  return /\p{L}/u.test(normalized) ? normalized : null;
}

function parseJSON(text) {
  return JSON.parse(
    text.replace(
      /"(?:[^"\\]|\\[\s\S])*"|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/g,
      (token) => (token[0] !== '"' && /[.eE]/.test(token) ? "null" : token)
    )
  );
}

function cleanPair(pair, data) {
  if (!Array.isArray(pair) || pair.length !== 2 || !Number.isSafeInteger(pair[0])) {
    return null;
  }
  const name = normalizeBrand(pair[1], data);
  return name === null ? null : [pair[0], name];
}

function align(pairs, data, limit) {
  const point = { brand: [], number: [] };
  pairs.forEach(([n, brand], i) => {
    const [lo, hi] = data.ranges[i];
    point.brand.push(brand);
    point.number.push(n >= lo && n <= hi ? n : 0);
  });
  return point.number.filter((n) => !n).length <= limit
    ? withNumbers(point)
    : null;
}

function parse(text, data) {
  if (typeof text !== "string") {
    return { point: null, valid: false, plain: "", fenced: false };
  }
  const input = text.trim();
  const fenced = input.startsWith("```") && input.endsWith("```");
  const plain = fenced
    ? input.includes("\n")
      ? input.slice(input.indexOf("\n") + 1, -3).trim()
      : ""
    : input;
  let grid = null;
  try {
    grid = parseJSON(plain);
  } catch {
    return { point: null, valid: false, plain, malformed: true, fenced };
  }
  const pairs = Array.isArray(grid) ? grid.map((p) => cleanPair(p, data)) : [];
  if (pairs.length !== SIZE || pairs.some((p) => !p)) {
    return { point: null, valid: false, plain, pairs, fenced };
  }
  const point = align(pairs, data, 6);
  return {
    point,
    valid: Boolean(point && point.valid === SIZE),
    strictUnwrapped: Boolean(!fenced && point && point.valid === SIZE),
    plain,
    pairs,
    fenced,
  };
}

function numMatch(a, b) {
  let exact = 0;
  let digit = 0;
  let valid = 0;
  for (let i = 0; i < 12; i++) {
    const x = a.number[i];
    const y = b.number[i];
    if (!x || !y) continue;
    valid++;
    exact += x === y ? 1 : 0;
    for (const u of [1, 10, 100]) {
      digit += Math.floor(x / u) % 10 === Math.floor(y / u) % 10 ? 1 : 0;
    }
  }
  let histogram = 0;
  for (const [n, x] of a.hist) histogram += x * (b.hist.get(n) ?? 0);
  const v = Math.max(1, valid);
  return (
    (0.15 * exact) / v +
    (0.25 * digit) / (3 * v) +
    0.45 * histogram +
    0.15 * DOT(a.digits, b.digits)
  );
}

function z(xs) {
  const mean = MEAN(xs);
  const sd = Math.max(Math.sqrt(MEAN(xs.map((v) => (v - mean) ** 2))), 1e-9);
  return xs.map((v) => (v - mean) / sd);
}

function views(m, p, aligned = false) {
  const bl = p.brand.filter(Boolean).length;
  const denomB = aligned ? bl : SIZE;
  const b = m.refs.map(
    (r) => SUM(p.brand.map((name, i) => Number(name === r.brand[i]))) / denomB
  );
  const n = m.refs.map((r) => numMatch(p, r));
  const mix = m.mix !== undefined ? m.mix : m.params[0];
  const raw = ZERO(m.routes.length);
  for (let i = 0; i < b.length; i++) {
    const sim = Math.exp(mix * b[i] + (1 - mix) * n[i] - 1);
    m.dual[i].forEach((coef, j) => {
      raw[j] += sim * coef;
    });
  }
  const prior = p.brand.map(
    (name, i) =>
      ((m.totals[i].get(name) ?? 0) + 0.25) /
      (m.refs.length + 0.25 * (m.totals[i].size + 1))
  );
  const ll = [];
  const ratio = [];
  m.brand.forEach((columns, j) => {
    let a = 0;
    let rSum = 0;
    columns.forEach((c, i) => {
      if (aligned && !p.brand[i]) return;
      const value =
        ((c.get(p.brand[i]) ?? 0) + 2 * prior[i]) / (m.perRoute[j].length + 2);
      a += Math.log(value);
      rSum += Math.log(value / prior[i]);
    });
    ll.push(a / SIZE);
    ratio.push(rSum / SIZE);
  });
  const num = m.numLog.map(
    (log) => SUM(p.number.map((x) => log[x])) / Math.max(1, p.valid)
  );
  return { b, n, raw, ll, ratio, num };
}

function logistic(guard, x) {
  const total = x.reduce(
    (s, value, i) =>
      s + ((value - guard.center[i]) / guard.scale[i]) * guard.coefficients[i],
    guard.coefficients[x.length]
  );
  if (total >= 0) return 1 / (1 + Math.exp(-total));
  const ez = Math.exp(total);
  return ez / (1 + ez);
}

function legacyScore(model, p, aligned = false) {
  const m = model.rank;
  const { b, n, raw, ll, ratio, num } = views(m, p, aligned);
  const rz = z(ratio);
  const rank = z(raw).map((v, i) => v + m.params[2] * rz[i]);
  const j = ARGMAX(rank);
  const closed = m.routes[j];
  const near = TOP(m.perRoute[j].map((i) => b[i]), 3);
  const nearNum = TOP(m.perRoute[j].map((i) => n[i]), 3);
  const x = [
    raw[j],
    GAP(raw, j),
    GAP(rank, j),
    ll[j],
    ratio[j],
    GAP(ratio, j),
    near,
    near - m.mode[j],
    near - Math.max(...b),
    num[j],
    GAP(num, j),
    nearNum,
    nearNum - Math.max(...n),
  ];
  const support = logistic(model.guard, x);
  const label = support >= model.guard.threshold ? closed : null;
  return {
    label,
    closed,
    support,
    threshold: model.guard.threshold,
    scores: rank,
    near,
  };
}

function featureList(p, kind, scale = 0.35) {
  const out = [];
  p.brand.forEach((name, i) => {
    if (name) out.push([`brand${i}=${name}`, 1]);
  });
  if (kind === "brand") return out;
  p.number.forEach((n, i) => {
    out.push([`x${i}=${n}`, scale]);
    for (const u of [1, 10, 100]) {
      out.push([`d${i}-${u}=${Math.floor(n / u) % 10}`, scale * 0.7]);
    }
    out.push([`band${i}=${Math.floor(n / 30)}`, scale * 0.6]);
  });
  for (let i = 0; i < p.number.length - 1; i++) {
    out.push([
      `jump${i}=${Math.floor((p.number[i + 1] - p.number[i]) / 40)}`,
      scale * 0.6,
    ]);
  }
  for (const [n, count] of frequency(p.number)) {
    out.push([`n=${n}`, scale * count]);
  }
  return out;
}

function pairLogit(pair, p) {
  const coef = Array.isArray(pair.coef)
    ? Object.fromEntries(pair.keys.map((k, i) => [k, pair.coef[i]]))
    : pair.coef;
  const kind = pair.kind ?? pair.params[0];
  return (
    pair.intercept +
    SUM(featureList(p, kind, 1).map(([k, x]) => x * SAFE(coef, k)))
  );
}

function expandedScore(model, p) {
  const m = model.rank;
  const { b, raw, ll, ratio, num } = views(m, p);
  const near = m.perRoute.map((ids) => TOP(ids.map((i) => b[i]), 5));
  const features = featureList(p, m.kind)
    .map(([k, x]) => [m.keyMap.get(k), x])
    .filter(([i]) => i !== undefined);
  const lr = m.coef.map(
    (coefs, j) => m.intercept[j] + SUM(features.map(([i, x]) => x * coefs[i]))
  );
  const zz = z(raw);
  const rz = z(ratio);
  const rank = z(lr).map(
    (v, i) => model.alpha * v + (1 - model.alpha) * zz[i] + 0.2 * rz[i]
  );
  const j = ARGMAX(rank);
  const x = [
    lr[j],
    GAP(lr, j),
    raw[j],
    GAP(raw, j),
    GAP(rank, j),
    ll[j],
    ratio[j],
    GAP(ratio, j),
    near[j],
    GAP(near, j),
    num[j],
  ];
  const support = logistic(model.guard, x);
  const closed = m.routes[j];
  return {
    label: support >= model.guard.threshold ? closed : null,
    closed,
    support,
    threshold: model.guard.threshold,
    scores: rank,
    near: near[j],
  };
}

function partialCandidates(parsed, data) {
  if (parsed.pairs?.length === 47 && parsed.pairs.every(Boolean)) {
    const options = [];
    for (let slot = 0; slot < SIZE; slot++) {
      const pairs = [
        ...parsed.pairs.slice(0, slot),
        [0, ""],
        ...parsed.pairs.slice(slot),
      ];
      const point = align(pairs, data, 7);
      if (!point) continue;
      const score = SUM(
        pairs.map(([_, brand], i) => {
          if (!brand) return 0;
          const counts = data.legacy.profiles[i];
          return (
            Math.log(
              (SAFE(counts, brand) + 0.5) /
                (SUM(Object.values(counts)) + 0.5 * (Object.keys(counts).length + 1))
            ) - (point.number[i] ? 0 : 2)
          );
        })
      );
      options.push({ score, point });
    }
    if (!options.length) return [];
    const best = Math.max(...options.map((o) => o.score));
    return options.filter((o) => o.score >= best - 2).map((o) => o.point);
  }
  if (!parsed.malformed) return [];
  const lines = parsed.plain.split(/\r?\n/).map((line) => line.trim());
  if (lines.length !== 50 || lines[0] !== "[" || lines.at(-1) !== "]") {
    return [];
  }
  let invalid = 0;
  const pairs = [];
  for (let i = 0; i < SIZE; i++) {
    let line = lines[i + 1];
    if (i < 47) {
      if (!line.endsWith(",")) return [];
      line = line.slice(0, -1).trimEnd();
    }
    if (!line.startsWith("[") || !line.endsWith("]")) {
      invalid++;
      pairs.push([0, ""]);
      continue;
    }
    let value;
    try {
      value = parseJSON(line);
    } catch {
      invalid++;
      pairs.push([0, ""]);
      continue;
    }
    const pair = cleanPair(value, data);
    if (!pair) return [];
    pairs.push(pair);
  }
  const point = invalid === 1 ? align(pairs, data, 7) : null;
  return point ? [point] : [];
}

export function identifyPairs48(text, data) {
  const parsed = parse(text, data);
  const p = parsed.point;
  // Archived v1 and its strict Carbon experiment have no platform guard.
  const partials = p ? [] : partialCandidates(parsed, data);
  const guard = data.platform_guard;
  if (guard && (p || partials.length)) {
    const margins = (p ? [p] : partials).map(point =>
      guard.intercept + SUM(featureList(point, "joint").map(([k, x]) => x * SAFE(guard.weights, k))));
    const margin = Math.min(...margins);
    if (margin < guard.cutoff) {
      return {
        label: null, baseline: null, closed: null, path: "platform_guard",
        valid: parsed.valid, fenced: parsed.fenced, used: (p ?? partials[0]).valid,
        support: 1 / (1 + Math.exp(-margin)), threshold: 1 / (1 + Math.exp(-guard.cutoff)),
      };
    }
  }
  let baseline = null;
  let label = null;
  let scores = null;
  let path = "invalid";
  let used = p?.valid ?? 0;

  if (p) {
    baseline = legacyScore(data.legacy, p);
    for (const pair of data.legacy.pairs ?? []) {
      const [a, b] = pair.pair;
      if (![a, b].includes(baseline.label)) continue;
      const sc = pairLogit(pair, p);
      const margin = pair.margin ?? 0.2;
      if (sc >= pair.cut + margin) baseline.label = b;
      else if (sc <= pair.cut - margin) baseline.label = a;
    }
    label = baseline.label;
    scores = baseline;
    path = "legacy";
    if (!label) {
      const extra = expandedScore(data.expanded, p);
      if (extra.label && extra.label === baseline.closed) {
        label = extra.label;
        scores = extra;
        path = "agreement";
      }
    } else {
      for (const pair of data.pair_checks ?? []) {
        const [a, b] = pair.pair;
        if ([a, b].includes(label)) {
          const shift = pairLogit(pair, p) - pair.center;
          if (Math.abs(shift) >= pair.margin) {
            label = shift > 0 ? b : a;
            path = "pair_check";
          }
        }
      }
    }
  } else {
    const partial = partials.map((point) => ({
      ...legacyScore(data.legacy, point, true),
      used: point.valid,
    }));
    used = partial[0]?.used ?? 0;
    if (
      partial[0]?.label &&
      partial.every((x) => x.label === partial[0].label)
    ) {
      scores = partial[0];
      label = scores.label;
      baseline = scores;
      path = "partial";
    }
  }
  return {
    label,
    baseline: baseline?.label ?? null,
    closed: baseline?.closed ?? null,
    path,
    used,
    valid: parsed.valid,
    fenced: parsed.fenced,
    ...(scores
      ? {
          scores: scores.scores,
          support: scores.support,
          threshold: scores.threshold,
          near: scores.near,
        }
      : {}),
  };
}

export function identifyStrictHoldout(text, data) {
  if (!data.strict) throw new Error("No strict holdout branch in model asset");
  const parsed = parse(text, data);
  if (!parsed.point) {
    return {
      label: null,
      closed: null,
      support: null,
      threshold: data.strict.guard.threshold,
    };
  }
  const res = legacyScore(data.strict, parsed.point);
  return {
    label: res.label,
    closed: res.closed,
    support: res.support,
    threshold: res.threshold,
    scores: res.scores,
  };
}
