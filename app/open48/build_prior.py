"""Offline R4.3 first-stage refits. Requires a trusted checkout of Trace_AGY.
The packed data share the verified feature rows in the R3 and R4 banks.
"""
import argparse
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from tempfile import TemporaryDirectory
import sys
import shutil
from train import APP, BANKS, FOLDS, ORDER, H, references, encode, read, digest, check
sys.path.insert(0,str(APP/"scripts"))
from refit_antigravity import train
from fit_review48 import references as base_references, compact
from audit_gemini_holdouts import without_helium

TRAINER = "acf35ebc815ba087e8efcaae83e522e2f40e9055e9548b4a9d151b956b453936"

def destination(omit):
    return FOLDS/("prior-"+omit+".json") if omit else BANKS/"open48-prior.json"

def trim(data, expected, omit):
    rank=data["legacy"]["rank"]
    check(list(zip(rank.pop("labels"),rank.pop("points"),strict=True))==expected,"Wrong training order")
    check(set(data["routes"])==set(ORDER)-{omit},"Missing or extra prior label")
    check(data["training_summary"]["total_samples"]==len(expected),"Sample count")
    check(omit not in data["profiles"],"Excluded profile")
    check(("contrast" in data)==all(x in data["routes"] for x in (ORDER[0],ORDER[4])),"Contrast labels")
    data["rowsSHA256"]=__import__("hashlib").sha256(encode(expected)).hexdigest()
    return data

def rebuild(upstream,omit,source):
    check(digest(upstream/"scripts/train_pairs48.py")==TRAINER,"Unexpected Trace_AGY code")
    base,_=base_references()
    rank=base["legacy"]["rank"]
    ids=[j for j,x in enumerate(rank["labels"]) if x!=omit]
    for key in ("points","labels"):
        rank[key]=[rank[key][i] for i in ids]
    check(list(zip(rank["labels"],rank["points"],strict=True))==source[:len(ids)],"Incorrect base records")
    base["routes"]=[rid for rid in base["routes"] if rid!=omit]
    extra=[dict(route=y,point=p) for y,p in source[len(ids):]]
    check(omit not in {y for y,_ in source},"Excluded label found in training")
    with TemporaryDirectory() as folder:
        tmp=Path(folder)
        for file in ("dist/data/pairs48-v1.json","data/public/development-astra63-v1.jsonl"):
            (tmp/file).parent.mkdir(parents=True,exist_ok=True)
            shutil.copyfile(APP/file,tmp/file)
        first,more=tmp/"dist/data/base.json",tmp/"data/public/extra.jsonl"
        first.write_bytes(encode(base))
        more.write_bytes(b"".join(encode(row) for row in extra))
        function=without_helium(tmp) if omit==H else train
        result=compact(function(upstream,first,more))
    return trim(result,source,omit)

def run(job):
    upstream,omit,verify=job
    model=rebuild(upstream,omit,references(omit)["rows"])
    path=destination(omit)
    blob=encode(model)
    if verify:check(path.read_bytes()==blob,"Prior differs: "+path.name)
    else:path.write_bytes(blob)
    return [path.name,digest(path)]

if __name__=="__main__":
    p=argparse.ArgumentParser()
    p.add_argument("--traceagy",required=True,type=Path)
    p.add_argument("--check",action="store_true")
    p.add_argument("--jobs",type=int,default=2)
    args=p.parse_args()
    jobs=[(args.traceagy.resolve(),k,args.check) for k in [None,*ORDER]]
    with ProcessPoolExecutor(args.jobs) as pool:
        for result in pool.map(run,jobs):print(*result,flush=True)
