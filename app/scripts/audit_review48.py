"""Stress the shipped number checks and optionally replay two Carbon exclusions.

All runs are offline. Only the generated control answers go into the scorers.
Pair each exclusion with the reference rebuilt from its own development data.
"""
import argparse
import hashlib
import json
from pathlib import Path
import random
import subprocess

from fit_review48 import ASSETS, ROOT, parse, rows

SCORERS = """
import {readFileSync} from "node:fs";
import {predict, predictR2} from "./scripts/identify_mixed.mjs";
import {preparePairs48} from "./dist/antigravity-pairs48.js";
import {prepareReview} from "./dist/review48.js";
const {checks, excluded} = JSON.parse(readFileSync(0, "utf8"));
const [oldFile,newFile] = excluded.map(path => {
  const data = JSON.parse(readFileSync(path, "utf8"));
  if (data.routes.length !== 6 || data.routes.some(x => x.includes("carbon")) ||
      data.legacy.rank.labels.some(x => x.includes("carbon")) ||
      data.contrast || data.profiles?.["gemini-4-carbon-low"]) throw Error("Carbon was not excluded");
  return data;
});
const r2 = oldFile && preparePairs48(oldFile);
const r3 = newFile && prepareReview(newFile, oldFile);
const totals = {};
for (const {batch, answer} of checks) {
  const total = totals[batch] ??= {n:0, previousAccepted:0, accepted:0};
  const old = predictR2(answer, "auto", r2);
  const next = predict(answer, "auto", r3);
  total.n++;
  total.previousAccepted += Number(!!old.label);
  total.accepted += Number(!!next.label);
}
console.log(JSON.stringify(totals));
"""


def synthetic():
    ranges = json.loads((ASSETS / "pairs48-v1.json").read_bytes())["ranges"]
    rng = random.Random(909)
    # Use one complete in-range historical answer per registered model.
    seeds = {}
    recent = list(rows("confirmation-helium-v1"))
    active = {r["requested"] for r in recent}
    archive = [r for r in rows("confirmation-pairs48-gemini-v1") if r["requested"] not in active]
    for r in [*rows("confirmation-astra63-v1"), *recent, *archive]:
        if r["requested"] in seeds or r.get("failure"):
            continue
        try:
            seeds[r["requested"]] = parse(r["response"], ranges)["brand"]
        except (ValueError, TypeError, AssertionError):
            continue
    assert len(seeds) == 18 and not any(k.startswith("claude-") for k in seeds)
    for brands in seeds.values():
        for kind in ("constant", "uniform", "offset"):
            for i in range(5):
                if kind == "constant":
                    numbers = [lo + i for lo, _ in ranges]
                elif kind == "uniform":
                    numbers = [rng.randint(lo, hi) for lo, hi in ranges]
                else:
                    numbers = [lo + (7 + 23 * j + i) % (hi - lo + 1)
                               for j, (lo, hi) in enumerate(ranges)]
                yield dict(batch=kind, answer=json.dumps(list(zip(numbers, brands)), ensure_ascii=False))


def carbon():
    for name in ("confirmation-pairs48-gemini-v1", "confirmation-helium-v1",
                 "confirmation-mixed48", "replay-review48", "confirmation-review48", "confirmation-review48-r31"):
        for row in rows(name):
            if row["requested"].startswith("gemini-4-carbon-") and not row.get("failure"):
                yield dict(batch=name, answer=row["response"])


def run(excluded):
    manifest = json.loads((ROOT / "config/release-review48.json").read_bytes())
    paths = []
    for name, path in zip(("R2", "R3"), excluded):
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        if digest != manifest["exclusion_sha256"][name]:
            raise ValueError(f"Expected the frozen {name} Carbon exclusion")
        paths.append(str(path.resolve()))
    payload = {"checks": list(carbon() if paths else synthetic()), "excluded": paths}
    result = subprocess.run(["node", "--input-type=module", "-e", SCORERS], cwd=ROOT,
                            input=json.dumps(payload), text=True, stdout=subprocess.PIPE, check=True)
    totals = json.loads(result.stdout)
    if paths:
        assert totals["confirmation-helium-v1"]["n"] == 20
    else:
        assert len(totals) == 3 and all(t["n"] == 90 for t in totals.values())
    key = "exclusion" if paths else "synthetic"
    if key in manifest and totals != manifest[key]:
        raise ValueError("Mismatch in " + key + " results")
    print(json.dumps(totals, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--exclude-carbon", nargs=2, type=Path, metavar=("R2", "R3"), default=[])
    run(cli.parse_args().exclude_carbon)
