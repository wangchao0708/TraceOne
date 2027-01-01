"""Fit the experimental Gemini verifier locally. No network or model calls.
The only inputs for fitting are the two checked reference lists and the named
development batches. The answer text, never its originating client, is used at inference.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import math
import re
from pathlib import Path
from collections import Counter
import unicodedata
import numpy as np
from scipy import linalg, sparse
from scipy.ndimage import gaussian_filter1d
from scipy.special import logsumexp

HERE = Path(__file__).resolve().parent
APP = HERE.parent
BANKS = APP / "dist" / "data"
FOLDS = APP.parent / "holdout"
PROMPT = APP / "prompts" / "identity-pairs48-v1.txt"
PROMPT_HASH = "81dbf47a9fe19db4e8d13457992c150b8c667322fa82d076f4d82ef2d2e09dab"
RANGES = [(int(lo),int(hi)) for lo,hi in re.findall(r"^\d+\. (\d+)-(\d+) ",PROMPT.read_text(),re.M)]
C = "gemini-4-carbon-low"
Y = "gemini-4-hydrogen-low"
N = "gemini-4-neon-low"
H = "gemini-helium-low"
A = "gemini-pro-orchestrator-argon"
F = "gemini-3.8-flash-tiered"
L = "gemini-3.5-flash-lite"
ORDER = [C,Y,N,H,A,F,L]
SUPPORTED = set(ORDER[:4])

def check(x, msg):
    if not x:
        raise ValueError(msg)

def digest(f):
    return hashlib.sha256(f.read_bytes()).hexdigest()

def read(path):
    return json.loads(path.read_bytes())

def encode(obj):
    return (json.dumps(obj,ensure_ascii=False,separators=(",",":"),allow_nan=False)+"\n").encode("utf-8")

def items(name):
    path = APP / "data" / "public" / f"{name}.jsonl"
    return [json.loads(line) for line in path.read_bytes().splitlines() if line]

def label(requested):
    return re.sub("-(?:medium|high|xhigh)$","-low",requested)

def parse(reply):
    text = reply.strip()
    if text.startswith("\x60\x60\x60") and text.endswith("\x60\x60\x60") and "\n" in text:
        text = text.split("\n",1)[1][:-3].strip()
    try:
        pairs = json.loads(text)
    except ValueError:
        return None
    if type(pairs) is not list or len(pairs) != 48:
        return None
    words, numbers = [], []
    for i,pair in enumerate(pairs):
        if type(pair) is not list or len(pair) != 2:
            return None
        n,b = pair
        if type(n) is not int or type(b) is not str or len(b.strip())>80 or re.search(r"[\r\n|;]",b):
            return None
        clean = "".join(c for c in unicodedata.normalize("NFKD", b).casefold() if c.isalnum())
        if not any(c.isalpha() for c in clean):
            return None
        words.append(clean)
        a,z = RANGES[i]
        numbers.append(n if a <= n <= z else 0)
    return {"brand":words,"number":numbers}

def identity(p):
    return (tuple(p["brand"]),tuple(p["number"]))

def source(version,omit=None):
    meta = read(APP/"config/release-review48.json")
    if omit is None:
        rel = f"dist/data/pairs48-gemini-v{version}.json"
        path = APP/rel
        expected = meta["assets"][rel]
    else:
        path = FOLDS/f"R{version}-{omit}.json"
        expected, = [checksum for route,v,_,checksum in meta["supplementary_holdouts"]["fits"]
                     if route==omit and v==f"R{version}"]
    check(digest(path)==expected, f"Stale reference file {path.name}")
    data = read(path)
    rank = data["legacy"]["rank"]
    points = rank.get("points",rank.get("refs"))
    check(len(points)==len(rank["labels"]), "Row mismatch")
    check(set(rank["labels"])==set(data["routes"])==set(ORDER)-{omit}, "Wrong retained labels")
    return list(zip(rank["labels"],points,strict=True)),expected

def references(omit=None):
    check(len(RANGES)==48 and digest(PROMPT)==PROMPT_HASH,"Prompt mismatch")
    older,_ = source(2,omit)
    rows,source_hash = source(3,omit)
    check(rows[:len(older)]==older,"Earlier reference prefix mismatch")
    efforts=["low"]*len(older)
    for r in items("development-review48"):
        y=label(r["requested"])
        if y==omit or y not in ORDER:continue
        check((y,parse(r["response"]))==rows[len(efforts)],"Effort alignment mismatch")
        efforts.append(r["effort"])
    check(len(efforts)==len(rows),"Reference effort length mismatch")
    n=len(rows)
    records = []
    # Replay and the first confirmation batches are now development data.
    # The separate confirmation-review48-r31 and new blind batches never enter here.
    for file in ("replay-review48","confirmation-review48","development-open48"):
        for r in items(file):
            y=label(r["requested"])
            if y==omit or y not in SUPPORTED or r.get("failure"):continue
            point=parse(r.get("response",""))
            if point is None or 0 in point["number"]:continue
            records.append((y,point))
            efforts.append(r["effort"])
    rows=rows+records
    check(len({identity(p) for _,p in rows})==len(rows),"Duplicate reference")
    check(omit not in {y for y,_ in rows},"Exclusion failed")
    return dict(rows=rows,efforts=efforts,old=len(older),prefix=n,source=source_hash)

def gram(vectors):
    cols={}; ii=[]; jj=[]; vv=[]
    for i,v in enumerate(vectors):
        f=Counter(v)
        norm=math.sqrt(sum(a*a for a in f.values()))
        for key,value in f.items():
            ii.append(i)
            jj.append(cols.setdefault(key,len(cols)))
            vv.append(value/norm)
    a=sparse.csr_matrix((vv,(ii,jj)),shape=(len(vectors),len(cols)))
    return (a@a.T).toarray()

def kernels(rows,requested):
    numbers=np.array([p["number"] for _,p in rows],int)
    brands=[p["brand"] for _,p in rows]
    matrix={}
    for name in requested:
        if name=="brand":
            values=[list(enumerate(k)) for k in brands]
        elif name=="num":
            values=numbers
        elif name=="pair":
            values=[list(enumerate(k)) for k in numbers]
        elif name=="section":
            values=[[(i//12,v) for i,v in enumerate(k)] for k in numbers]
        elif name=="range":
            values=[list(zip(RANGES,k)) for k in numbers]
        elif name=="diff":
            values=[list(enumerate((k[1:]-k[:-1])//25)) for k in numbers]
        elif name=="early8":
            values=numbers[:,:8]
        elif name in {"h5","h10","h20"}:
            values=numbers//int(name[1:])
        elif name=="sh10":
            values=numbers%10
        elif name in {"g3","g6"}:
            counts=np.zeros((len(rows),356))
            np.add.at(counts,(np.arange(len(rows))[:,None],numbers),1)
            f=gaussian_filter1d(counts,int(name[1:]),axis=1)
            f/=np.linalg.norm(f,axis=1,keepdims=True)
            matrix[name]=f@f.T
            continue
        else:
            raise ValueError("Unknown feature "+name)
        matrix[name]=gram(values)
    return matrix

def round_list(a):
    return np.round(a,11).tolist()

def fit_head(train,routes,mats,rule):
    n=train["old"] if rule.get("historical") else len(train["rows"])
    labs=np.array([routes.index(y) for y,_ in train["rows"][:n]])
    weights=np.array([1. if e=="low" else float(rule["weight"]) for e in train["efforts"][:n]])
    if rule.get("balance"):
        weights*=(100/np.bincount(labs,weights=weights)[labs])**rule["balance"]
    y=np.eye(len(routes))[labs]
    K=sum(w*mats[k][:n,:n] for k,w in rule["kernel"].items())
    # Ridge regression with an unpenalized intercept. Each training row's
    # calibration score is predicted with that entire answer removed.
    ch=linalg.cho_factor(K+np.diag(rule["lambda"]/weights))
    inv=linalg.cho_solve(ch,np.eye(n))
    a=inv.sum(axis=1)
    inv-=np.outer(a,a)/a.sum()
    dual=inv@y
    bias=np.average(y-K@dual,axis=0,weights=weights)
    result=dict(n=n,kernel=rule["kernel"],dual=round_list(dual),bias=round_list(bias))
    if "rawQuantile" in rule:
        loo=y-dual/np.diag(inv)[:,None]
        result["strength"]=round_list(np.array([loo[labs==j,j].mean() for j in range(len(routes))]))
        result["cut"]=round_list(np.array([np.quantile(loo[labs==j,j],rule["rawQuantile"]) for j in range(len(routes))]))
    if "temperature" in rule:
        t=rule["temperature"]
        loo=y-dual/np.diag(inv)[:,None]
        log_share=loo-logsumexp(t*loo,axis=1,keepdims=True)/t
        cut=[np.quantile(log_share[labs==j,j],rule["quantile"]) for j in range(len(routes))]
        result.update(temperature=t,threshold=round_list(np.array(cut)+rule.get("offset",0)))
    return result

def prepare_neighbors(train,routes,mats,config):
    """Repeat the ranking fit with each remaining competitor absent in turn.

    All inputs refer to the current training bank. An outer evaluation exclusion
    has already happened, so the tested label cannot reappear in this step.
    """
    policy=config["policy"]["neighbor"]
    rank=config["heads"]["rank"]
    temperature=policy["temperature"]
    targets=[j for j,r in enumerate(routes) if r in policy["routes"]]
    labs=np.array([routes.index(y) for y,_ in train["rows"]])
    coef=np.array([1. if e=="low" else float(rank["weight"]) for e in train["efforts"]])
    check(not rank.get("balance"),"This rank uses fixed per-effort weights")
    K=sum(weight*mats[feature] for feature,weight in rank["kernel"].items())
    slack={i:[] for i in targets}
    views=[]
    for j in range(len(routes)):
        ids=np.where(labs!=j)[0]
        labels=labs[ids]
        classes=np.array([k for k in range(len(routes)) if k!=j])
        y=(labels[:,None]==classes).astype(float)
        sub=K[np.ix_(ids,ids)]
        w=coef[ids]
        fact=linalg.cho_factor(sub+np.diag(rank["lambda"]/w))
        inv=linalg.cho_solve(fact,np.eye(len(ids)))
        one=inv.sum(axis=1)
        inv-=np.outer(one,one)/one.sum()
        dual=inv@y
        bias=np.average(y-sub@dual,axis=0,weights=w)
        loo=y-dual/np.diag(inv)[:,None]
        logP=loo-logsumexp(temperature*loo,axis=1,keepdims=True)/temperature
        cut=[]
        for k,t in enumerate(classes):
            ref=logP[labels==t,k]
            q=np.quantile(ref,policy["quantile"])
            if t in targets:slack[t].append(ref-q)
            cut.append(q)
        views.append({"drop":j,"dual":round_list(dual),"bias":round_list(bias),"cut":round_list(np.array(cut))})
    rules={}
    for k in targets:
        # The maximum is over competitors, not over samples. The reference
        # order of the target rows is unchanged in every corresponding refit.
        best=np.max(np.stack(slack[k]),axis=0)
        margin=min(policy["buffer"],np.quantile(best,policy["ceiling"]))
        words=[p["brand"] for route,p in train["rows"] if route==routes[k]]
        counts=[Counter(col) for col in zip(*words)]
        n=len(words)
        def leave_one(row):
            return sum(math.log((t[word]-1+.25)/(n-1+.25)) for word,t in zip(row,counts))
        vals=np.array([leave_one(row) for row in words])
        rules[routes[k]]={"n":n,"margin":round(float(margin),11),
                           "mean":round(float(vals.mean()),11),"sd":round(max(.05,float(vals.std())),11)}
    return {"views":views,"rules":rules}

def match_neighbor(a,b):
    check(set(a["rules"])==set(b["rules"]),"Different applicable groups")
    for name,rule in a["rules"].items():
        for k,x in rule.items():np.testing.assert_allclose(x,b["rules"][name][k],rtol=0,atol=1e-8)
    for x,y in zip(a["views"],b["views"],strict=True):
        check(x["drop"]==y["drop"],"Different secondary bank")
        for k in ("dual","bias","cut"):
            np.testing.assert_allclose(x[k],y[k],atol=1e-8,rtol=0)


def fit(config,omit=None,*,subset=None):
    train=references(omit) if subset is None else subset
    routes=[y for y in ORDER if y!=omit]
    requested=sorted(set().union(*(v["kernel"] for v in config["heads"].values())))
    ms=kernels(train["rows"],requested)
    heads={name:fit_head(train,routes,ms,rule) for name,rule in config["heads"].items()}
    prefix=train["prefix"]
    model=dict(id=config["id"],prompt= PROMPT_HASH,source=train["source"],prefix=prefix,
               routes=routes,additional=[x for _,x in train["rows"][prefix:]],
               additionalLabels=[y for y,_ in train["rows"][prefix:]],
               counts=dict(Counter(y for y,_ in train["rows"])),heads=heads,policy=config["policy"])
    check(omit is None or omit not in model["counts"],"Cannot use the omitted class")
    model["neighbor"]=prepare_neighbors(train, routes, ms, config)
    model["policy"]={**config["policy"],"neighbor":{k:v for k,v in config["policy"]["neighbor"].items() if k!="routes"}}
    return model

def filename(omit=None):
    return FOLDS/f"open-{omit}.json" if omit else BANKS/"open48.json"

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("--check",action="store_true",help="Rebuild in memory and compare the shipped parameters")
    ap.add_argument("--full-only",action="store_true")
    args=ap.parse_args()
    config=read(HERE/"policy.json")
    for omit in [None]+([] if args.full_only else ORDER):
        model=fit(config,omit)
        f=filename(omit)
        if args.check:
            saved=read(f)
            for name,head in model["heads"].items():
                for key in ("dual","bias","threshold","cut","strength"):
                    if key in head:
                        a,b=head.pop(key),saved["heads"][name].pop(key)
                        np.testing.assert_allclose(a,b,rtol=0,atol=1e-8)
            match_neighbor(model.pop("neighbor"),saved.pop("neighbor"))
            check(model==saved,"Configuration differs")
        else:
            f.parent.mkdir(exist_ok=True,parents=True)
            f.write_bytes(encode(model))
        print(f.name,sum(model["counts"].values()),digest(f)[:12],flush=True)

if __name__=="__main__":
    main()
