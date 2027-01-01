"""Rebuild TraceOne R4.3 and all seven removal banks without model calls.

Use the pinned Trace_AGY trainer in a trusted local checkout. The output
directory must be new. Never write a partial fit over the production bank.
"""
import argparse
import os
from concurrent.futures import ProcessPoolExecutor
from hashlib import sha256
from pathlib import Path
import sys

for variable in ("OPENBLAS_NUM_THREADS", "OMP_NUM_THREADS", "VECLIB_MAXIMUM_THREADS", "MKL_NUM_THREADS"):
    os.environ[variable] = "1"

APP = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(APP / "open48"))
import train as scoring
from build_prior import rebuild as refit_prior, TRAINER
from audit_gemini_holdouts import rebuild as refit_baseline

FROZEN = scoring.read(APP / "open48/protocol.json")["files"]


def verify(data, name):
    if sha256(data).hexdigest() != FROZEN[name]:
        raise ValueError(f"Unexpected {name}. Check the pinned numerical environment.")


def refit(job):
    omit, upstream, folder = job
    scoring.FOLDS = folder
    if omit:
        for version in ("R2", "R3"):
            refit_baseline((omit, version, upstream, folder))
            path = folder / f"{version}-{omit}.json"
            verify(path.read_bytes(), "holdout/" + path.name)
    rows = scoring.references(omit)["rows"]
    expected = [row for row in scoring.references()["rows"] if row[0] != omit]
    scoring.check(rows == expected, "Incorrect outer training subset")
    policy = scoring.read(APP / "open48/policy.json")
    models = {
        "open": scoring.fit(policy, omit),
        "prior": refit_prior(upstream, omit, rows),
    }
    for key, model in models.items():
        blob = scoring.encode(model)
        if omit:
            filename = f"{key}-{omit}.json"
            verify(blob, "holdout/" + filename)
            (folder / filename).write_bytes(blob)
        else:
            filename = "open48.json" if key == "open" else "open48-prior.json"
            verify(blob, "app/dist/data/" + filename)
            scoring.check(blob == (scoring.BANKS / filename).read_bytes(), "Production bank changed")
    return omit or "full", len(rows)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--traceagy", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--jobs", type=int, default=2)
    args = parser.parse_args()
    upstream = args.traceagy.resolve()
    if scoring.digest(upstream / "scripts/train_pairs48.py") != TRAINER:
        parser.error("Unexpected Trace_AGY trainer")
    if args.jobs < 1:
        parser.error("Use at least one worker")
    target = args.output.resolve()
    target.mkdir(parents=True, exist_ok=False)
    jobs = [(label, upstream, target) for label in [None, *scoring.ORDER]]
    with ProcessPoolExecutor(args.jobs) as workers:
        for label, size in workers.map(refit, jobs):
            print("Verified", label, size, flush=True)
    print("Verified full R4.3 parameters and all 28 exclusion files in", target)
