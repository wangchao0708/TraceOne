"""Generate the importable R4 variant without modifying the frozen R3.1 files."""
import hashlib
import json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
frozen=json.loads((ROOT/"config/release-review48.json").read_bytes())["assets"]

def base(name):
    path=ROOT/name
    if name not in frozen or hashlib.sha256(path.read_bytes()).hexdigest()!=frozen[name]:
        raise ValueError("Unexpected earlier release "+name)
    return path.read_text()

def change(text,old,new):
    if text.count(old)!=1:raise ValueError("Could not apply "+old)
    return text.replace(old,new)

def outputs():
    text=base("dist/review48.js")
    note="// Generated locally by open48/assemble.py from the pinned R3.1 scorer.\n"
    text=note+'import {compileOpen, reviewOpen, reviseOpen} from "./open48-model.js";\n'+text
    text=change(text,"export function finishReview(", "function firstPass(")
    text=change(text, "async function asset(file) {",
      """export function prepareOpen(data, bank, expanded, prior = published) {
  const ready = prepareReview(data,prior);
  ready.open = compileOpen(ready,bank);
  const old = ready.legacy.rank;
  const points = old.refs.concat(bank.additional);
  const labels = old.labels.concat(bank.additionalLabels);
  const counts = expanded.training_summary.by_route;
  if (expanded.routes.join() !== data.routes.join() ||
      expanded.training_summary.total_samples !== labels.length ||
      bank.routes.some(id=>counts[id] !== bank.counts[id]) ||
      expanded.legacy.rank.dual.length !== labels.length ||
      bank.heads.rank.strength.length !== bank.routes.length) throw Error("First-stage references differ");
  const rank = {...expanded.legacy.rank, points, labels};
  ready.renewed = prepareReview({...expanded, legacy:{...expanded.legacy,rank}},prior);
  return ready;
}

export function finishReview(text, mode, data, gemini, guards, codex) {
  const checked = firstPass(text,mode,data,gemini,guards,codex);
  if (!data.open || !gemini.valid || gemini.used !== 48 ||
      selectPlatform(gemini) !== "antigravity") return checked;
  const original = reviewOpen(text,data,gemini,checked,readGrid,normalize,checkProfile,mode);
  const next = data.renewed;
  const g = automaticEvidence(text,next);
  if (!g.valid || g.used !== 48 || selectPlatform(g) !== "antigravity") return original;
  const reference = firstPass(text,mode,next,g,null,null);
  return reviseOpen(text,data,checked,original,g,reference,readGrid,normalize,checkProfile,mode);
}

async function asset(file) {""")
    text=change(text, 'asset("pairs48-gemini-v3").then(prepareReview)',
      'Promise.all([asset("pairs48-gemini-v3"),asset("open48"),asset("open48-prior")]).then(([d,b,p]) => prepareOpen(d,b,p))')
    cli=base("scripts/identify_mixed.mjs")
    cli=change(cli,'prepareReview, finishReview','prepareOpen, finishReview')
    cli=change(cli,'/review48.js','/review48-open.js')
    cli=change(cli,'prepareReview(asset("pairs48-gemini-v3"))','prepareOpen(asset("pairs48-gemini-v3"), asset("open48"), asset("open48-prior"))')
    cli=cli.replace("identify_mixed.mjs","identify_open.mjs")
    return {"dist/review48-open.js":text,"scripts/identify_open.mjs":cli}
if __name__=="__main__":
    for name,source in outputs().items():
        (ROOT/name).write_text(source)
        print(name)

