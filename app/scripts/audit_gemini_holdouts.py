"""Supplementary leave-one-model-out tests. Run offline on a trusted TraceAGY checkout.

The primary protocol in release-review48.json was frozen before this diagnostic.
Only this optional refit replays all seven exclusions. It never rewrites a scorer.
"""
import argparse
from concurrent.futures import ProcessPoolExecutor
import hashlib
import importlib.util
import json
from pathlib import Path
import shutil
import subprocess
import tempfile

from fit_review48 import ROOT, CARBON, compact, encode, read, references
from refit_antigravity import train

RELEASE = read(ROOT / "config/release-review48.json")
HELIUM = "gemini-helium-low"


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def without_helium(directory):
    # The pinned R2 trainer always appends Helium after reading the six
    # original routes. For this one exclusion omit only that append in a
    # temporary copy of the verified local trainer, leaving the file intact.
    filename = "scripts/refit_antigravity.py"
    path = ROOT / filename
    if digest(path) != RELEASE["assets"][filename]:
        raise ValueError("Unexpected trainer revision")
    source = path.read_text(encoding="utf-8")
    line = "routes = base['routes'] + ['gemini-helium-low']"
    if source.count(line) != 1:
        raise ValueError("Cannot identify the extra class in the pinned trainer")
    adjusted = directory / "six_original_routes.py"
    adjusted.write_text(source.replace(line, "routes = base['routes']"), encoding="utf-8")
    spec = importlib.util.spec_from_file_location("six_original_routes", adjusted)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module.train


def rebuild(job):
    held, version, upstream, folder = job
    base, extra = references(baseline=(version == "R2"))
    rank = base["legacy"]["rank"]
    keep = [i for i, label in enumerate(rank["labels"]) if label != held]
    for key in ("points", "labels"):
        rank[key] = [rank[key][i] for i in keep]
    base["routes"] = [x for x in base["routes"] if x != held]
    extra = [q for q in extra if q["route"] != held]
    labels = set(rank["labels"]) | {q["route"] for q in extra}
    assert len(labels) == 6 and held not in labels
    with tempfile.TemporaryDirectory() as path:
        tmp = Path(path)
        for name in ("dist/data/pairs48-v1.json", "data/public/development-astra63-v1.jsonl"):
            (tmp / name).parent.mkdir(exist_ok=True, parents=True)
            shutil.copyfile(ROOT / name, tmp / name)
        source = tmp / "dist/data/base.json"
        more = tmp / "data/public/extra.jsonl"
        source.write_bytes(encode(base))
        more.write_bytes(b"".join(map(encode, extra)))
        fit = without_helium(tmp) if held == HELIUM else train
        model = fit(upstream, source, more)
    if version == "R3":
        model = compact(model)
    assert set(model["routes"]) == labels and held not in model.get("profiles", {})
    assert held not in model["legacy"]["rank"]["labels"]
    n = model["training_summary"]["total_samples"]
    assert n == len(keep) + len(extra)
    out = folder / f"{version}-{held}.json"
    out.write_bytes(encode(model))
    return [held, version, n, digest(out)]


# R2's normal contrast needs the Argon group, which is missing in exactly
# one of these seven refits. Skip that comparison without bypassing Auto.
RUN = """
import {readFileSync} from "node:fs";
import {join} from "node:path";
import {preparePairs48} from "./dist/antigravity-pairs48.js";
import {prepareReview} from "./dist/review48.js";
import {automaticEvidence,selectPlatform} from "./dist/mixed48.js";
import {predict,predictR2} from "./scripts/identify_mixed.mjs";
const directory = process.argv[1];
const read = name => readFileSync(name, "utf8");
const rows = name => read("data/public/"+name+".jsonl").trim().split("\\n").map(JSON.parse);
const saved = new Map();
function score(response, id) {
  const load = version => JSON.parse(read(join(directory,version+"-"+id+".json")));
  if (!saved.has(id)) {
    const paired = load("R2");
    saved.set(id, [preparePairs48(paired),prepareReview(load("R3"),paired)]);
  }
  const [before,after] = saved.get(id);
  const g = automaticEvidence(response,before);
  const noPair = id === "gemini-pro-orchestrator-argon" && selectPlatform(g) === "antigravity";
  return [noPair ? g : predictR2(response,"auto",before), predict(response,"auto",after)];
}
function evaluate(records) {
  const results = {};
  for (const {requested,response,failure} of records) {
    if (!requested.startsWith("gemini-")) continue;
    const id = requested.replace(/-(medium|high|xhigh)$/, "-low");
    const cell = results[id] ??= {attempts:0,returned:0,previousAccepted:0,accepted:0,invalid:0};
    cell.attempts++;
    if (failure) continue;
    if (!response) throw Error("Unexpected empty response");
    cell.returned++;
    const [old, next] = score(response,id);
    if ([old.label,next.label].includes(id)) throw Error("Excluded model still eligible");
    cell.previousAccepted += +!!old.label;
    cell.accepted += +!!next.label;
    cell.invalid += +(next.path === "invalid");
  }
  return results;
}
const current = rows("confirmation-helium-v1"), active = new Set(current.map(q=>q.requested));
const past = rows("confirmation-pairs48-gemini-v1").filter(q=>!active.has(q.requested));
const result = {history:evaluate([...current,...past]),pilot:evaluate(rows("replay-review48")),firstGroup:evaluate(rows("confirmation-review48"))};
if (process.argv[2] === "fresh") result.newGroup = evaluate(rows("confirmation-review48-r31"));
console.log(JSON.stringify(result));
"""


def run(upstream, jobs):
    for name, expected in RELEASE["assets"].items():
        if digest(ROOT / name) != expected:
            raise ValueError("Frozen file changed: " + name)
    if digest(upstream / "scripts/train_pairs48.py") != RELEASE["traceagy"]["train_pairs48_py_sha256"]:
        raise ValueError("Use the pinned TraceAGY revision")
    routes = read(ROOT / "dist/data/pairs48-gemini-v3.json")["routes"]
    with tempfile.TemporaryDirectory() as directory:
        tasks = [(id_, v, upstream, Path(directory)) for id_ in routes for v in ("R2", "R3")]
        with ProcessPoolExecutor(max_workers=jobs) as pool:
            runs = list(pool.map(rebuild, tasks))
        for route, version, _, sha in runs:
            if route == CARBON:
                assert sha == RELEASE["exclusion_sha256"][version]
        group = "fresh" if "confirmation_sha256" in RELEASE else "history"
        if group == "fresh":
            assert digest(ROOT / "data/public/confirmation-review48-r31.jsonl") == RELEASE["confirmation_sha256"]
        stdout = subprocess.check_output(["node", "--input-type=module", "-e", RUN, directory, group], cwd=ROOT)
    return {"fits": runs, "results": json.loads(stdout)}


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--traceagy", type=Path, required=True)
    cli.add_argument("--jobs", type=int, default=1)
    args = cli.parse_args()
    observed = run(args.traceagy.resolve(), args.jobs)
    if "supplementary_holdouts" in RELEASE and observed != RELEASE["supplementary_holdouts"]:
        raise ValueError("Holdout evidence differs from the published data")
    print(json.dumps(observed, indent=2))
