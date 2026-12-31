"""Rebuild the multi-effort reference from the pinned TraceAGY training code.

Only GPT / Gemini development data are used. The old release and its tests
remain reproducible. No collection, model calls or downloads are performed.
"""
import argparse
from collections import Counter, defaultdict
import hashlib
import json
import math
from pathlib import Path
import re
import shutil
import statistics
import tempfile
import unicodedata

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "dist/data"
CARBON = "gemini-4-carbon-low"
ARGON = "gemini-pro-orchestrator-argon"
ARCHIVE = {"gemini-3.5-flash-lite", "gemini-3.8-flash-tiered", "gemini-pro-orchestrator-argon"}


def read(path):
    return json.loads(path.read_bytes())


def rows(name):
    return map(json.loads, (ROOT / "data/public" / (name + ".jsonl")).read_bytes().splitlines())


def encode(obj):
    return (json.dumps(obj, separators=(",", ":"), ensure_ascii=False) + "\n").encode()


def parse(text, ranges):
    text = text.strip()
    fence = chr(96) * 3
    if text.startswith(fence) and text.endswith(fence):
        text = text.partition("\n")[2][:-3].strip()
    pairs = json.loads(text)
    assert isinstance(pairs, list) and len(pairs) == 48
    point = {"brand": [], "number": []}
    for (n, name), (lo, hi) in zip(pairs, ranges, strict=True):
        assert type(n) is int and lo <= n <= hi and isinstance(name, str)
        assert 1 <= len(name.strip()) <= 80 and not re.search(r"[\r\n|;]", name)
        brand = "".join(c for c in unicodedata.normalize("NFKD", name).casefold() if c.isalnum())
        assert any(c.isalpha() for c in brand)
        point["brand"].append(brand)
        point["number"].append(n)
    return point


def references(exclude_carbon=False, baseline=False):
    data = read(ASSETS / "pairs48-gemini-v1.json")
    original = data["legacy"]["rank"]
    keep = [i for i, label in enumerate(original["labels"])
            if not (exclude_carbon and label == CARBON)]
    rank = {"params": original["params"] if baseline else [.70, .05, .35]}
    for key in ("labels", "points"):
        rank[key] = [original[key][i] for i in keep]
    routes = [r for r in data["routes"] if not (exclude_carbon and r == CARBON)]
    base = {key: data[key] for key in ("schema", "casefold", "ranges")}
    base.update(routes=routes, legacy={"rank": rank}, expanded={"alpha": data["expanded"]["alpha"]})
    extra = list(rows("development-helium-v1"))
    for row in (() if baseline else rows("development-review48")):
        route = re.sub("-(medium|high|xhigh)$", "-low", row["requested"])
        if not route.startswith("gemini-") or route in ARCHIVE:
            raise ValueError("Only active Gemini development records are eligible")
        if exclude_carbon and route == CARBON:
            continue
        extra.append(dict(route=route, point=parse(row["response"], data["ranges"])))
    if exclude_carbon:
        extra = [r for r in extra if r["route"] != CARBON]
    assert not any(not r.startswith("gemini-") for r in routes)
    return base, extra


def codex_references():
    rank = read(ASSETS / "pairs48-v1.json")["expanded"]["rank"]
    yield from zip(rank["labels"], rank["refs"], strict=True)
    for q in rows("development-astra63-v1"):
        if q["route"] == "gpt-6.3-astra":
            yield q["route"], q


def stats(values):
    return [round(stat(values), 9) for stat in (statistics.mean, statistics.pstdev)]


def profile(points, archived):
    # Leave out a whole answer at once, including all repeats of each number.
    nums = Counter(n for p in points for n in p["number"] if n)
    total = sum(nums.values())
    number_loss = []
    for point in points:
        own = Counter(v for v in point["number"] if v)
        used = sum(own.values())
        number_loss.append(sum(m * math.log((total - used + .5 * 355) / (nums[k] - m + .5))
                               for k, m in own.items()) / used)
    mu, sd = stats(number_loss)
    result = {"num": [nums[i] for i in range(356)], "total": total, "scale": [mu, sd]}
    if archived:
        size = len(points)
        counts = [Counter(q["brand"][i] for q in points) for i in range(48)]
        loss = [sum(math.log((size - .75) / (col[key] - .75))
                    for col, key in zip(counts, q["brand"])) / 48 for q in points]
        bmu, bsd = stats(loss)
        tail = sorted(max((n - mu) / sd, (b - bmu) / bsd) for n, b in zip(number_loss, loss))
        # The empirical upper tail uses (1 + count >= score) / (size + 1).
        result.update(size=size, brandScale=[bmu, bsd], cutoff=round(tail[-((size + 1) // 10)], 9))
    return result


def fit_contrast(groups, ranges):
    """Calibrate the three existing contrast features, omitting the query."""
    from sklearn.linear_model import LogisticRegression

    def counts(refs):
        n = len(refs)
        nums = Counter(k for p in refs for k in p["number"])
        slots = [Counter(p["number"][i] for p in refs) for i in range(48)]
        brands = [Counter(p["brand"][i] for p in refs) for i in range(48)]
        return n, nums, slots, brands

    def contrast(left, right, query):
        features = [0.0, 0.0, 0.0]
        for sign, (n, nums, slots, brands) in ((1, left), (-1, right)):
            for i, (lo, hi) in enumerate(ranges):
                k, b = query["number"][i], query["brand"][i]
                vocab = len(left[3][i].keys() | right[3][i].keys())
                features[0] += sign * math.log((nums[k] + .5) / (48 * n + .5 * 355))
                features[1] += sign * math.log((slots[i][k] + .5) / (n + .5 * (hi - lo + 1)))
                features[2] += sign * math.log((brands[i][b] + .5) / (n + .5 * vocab))
        return features

    a, b = groups[CARBON], groups[ARGON]
    assert all(all(p["number"]) for p in a + b)
    left, right = counts(a), counts(b)
    x = [contrast(counts(a[:i] + a[i+1:]), right, q) for i, q in enumerate(a)]
    x.extend(contrast(left, counts(b[:i] + b[i+1:]), q) for i, q in enumerate(b))
    model = LogisticRegression(C=.1, solver="lbfgs", class_weight="balanced")
    model.fit(x, [1] * len(a) + [0] * len(b))
    return {"coef": [round(v, 9) for v in model.coef_[0].tolist()],
            "intercept": round(float(model.intercept_[0]), 9), "minimum": 2.0}


def compact(data):
    # Store shared references and kernel coefficients only once.
    first = data["legacy"]["rank"]
    second = data["expanded"]["rank"]
    for src, dup in (("points", "refs"), ("labels", "labels"), ("dual", "dual"), ("routes", "routes")):
        if first[src] != second.pop(dup):
            raise ValueError("The two ranking branches no longer share " + src)
    by_route = defaultdict(list)
    for name, point in codex_references():
        by_route[name].append(point)
    for name, point in zip(first["labels"], first["points"], strict=True):
        by_route[name].append(point)
    if CARBON in by_route and ARGON in by_route:
        data["contrast"] = fit_contrast(by_route, data["ranges"])
    data["profiles"] = {k: profile(v, k in ARCHIVE) for k, v in sorted(by_route.items())}
    return data


def rebuild(traceagy, exclude_carbon=False, baseline=False):
    from refit_antigravity import train
    base, extra = references(exclude_carbon, baseline)
    with tempfile.TemporaryDirectory() as path:
        tmp = Path(path)
        for f in ("dist/data/pairs48-v1.json", "data/public/development-astra63-v1.jsonl"):
            (tmp / f).parent.mkdir(exist_ok=True, parents=True)
            shutil.copyfile(ROOT / f, tmp / f)
        source = tmp / "dist/data/base.json"
        more = tmp / "data/public/extra.jsonl"
        source.write_bytes(encode(base))
        more.write_bytes(b"".join(map(encode, extra)))
        data = train(traceagy, source, more)
    if baseline:
        assert exclude_carbon and CARBON not in data["routes"]
        assert data["training_summary"]["total_samples"] == 353
        return data
    data = compact(data)
    expected = 419 if exclude_carbon else 502
    assert data["training_summary"]["total_samples"] == expected
    assert (CARBON in data["profiles"]) != exclude_carbon
    return data


if __name__ == "__main__":
    cmd = argparse.ArgumentParser(description=__doc__)
    cmd.add_argument("--traceagy", required=True, type=Path)
    cmd.add_argument("--exclude-carbon", action="store_true")
    cmd.add_argument("--baseline", action="store_true", help="R2 for the paired Carbon exclusion only")
    cmd.add_argument("--output", required=True, type=Path)
    args = cmd.parse_args()
    if args.baseline and not args.exclude_carbon:
        cmd.error("Use --baseline only with --exclude-carbon")
    if args.output.exists():
        cmd.error("Choose a new filename to preserve the frozen reference")
    blob = encode(rebuild(args.traceagy.resolve(), args.exclude_carbon, args.baseline))
    with args.output.open("xb") as stream:
        stream.write(blob)
    print("sha256", hashlib.sha256(blob).hexdigest(), "bytes", len(blob))
