/** R4.3 release check. No external requests. Pass --holdouts DIR to redo all
 * exclusions. Without the fitted banks, only audit the archived OOD decisions.
 */
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { PAIRS48_PROMPT } from "../dist/pairs48-prompt.js";
import { ANTIGRAVITY_SAMPLES } from "../dist/antigravity.js";
import { PUBLIC_SAMPLES } from "../dist/public-samples.js";
import { prepareReview } from "../dist/review48.js";
import { prepareOpen, identifyMixedOnline, identifyAntigravityOnline } from "../dist/review48-open.js";
import { loadBundle, compare } from "../open48/replay.mjs";
import { predict as before } from "./identify_mixed.mjs";
import { predict as current } from "./identify_open.mjs";

const {values:{holdouts}}=parseArgs({options:{holdouts:{type:"string"}}});
const read=file=>readFileSync(new URL("../"+file,import.meta.url));
const digest=blob=>createHash("sha256").update(blob).digest("hex");
const json=file=>JSON.parse(read(file));
const rows=file=>read("data/public/"+file).toString().trim().split("\n").map(JSON.parse);
const protocol=json("open48/protocol.json");
const capture=json("open48/capture.json");
const report=json("config/release-open48.json");
const labels=Object.keys(report.names);
const frozen=file=>assert.equal(digest(read(file)),protocol.files["app/"+file],file);
assert.equal(report.protocolSHA256,digest(read("open48/protocol.json")));
assert.equal(report.captureSHA256,digest(read("open48/capture.json")));
assert.equal(report.predictionsSHA256,digest(read("data/public/predictions-open48.jsonl")));
assert.equal(protocol.revision,"TraceOne-open48-4.3");
assert.equal(PAIRS48_PROMPT,read("prompts/identity-pairs48-v1.txt").toString());
assert.equal(digest(PAIRS48_PROMPT),protocol.questionSHA256);
assert.equal(digest(JSON.stringify(protocol.plan,null,2)+"\n"),protocol.planSHA256);
assert.equal(capture.digest,digest(read("data/public/confirmation-open48.jsonl")));
assert(Date.parse(capture.first)>Date.parse(protocol.createdUTC));
assert.deepEqual([capture.attempts,capture.distinct_sessions,capture.complete],[80,80,79]);
for (const f of ["dist/open48-model.js","dist/review48-open.js","dist/data/open48.json",
    "dist/data/open48-prior.json","scripts/identify_open.mjs","open48/policy.json",
    "open48/train.py","open48/build_prior.py","open48/assemble.py","open48/replay.mjs",
    "data/public/development-open48.jsonl"]) frozen(f);

const bank=loadBundle();
const references=b=>b.fresh.renewed.legacy.rank.refs.map((p,i)=>[b.fresh.renewed.legacy.rank.labels[i],p]);
const full=references(bank);
assert.equal(full.length,report.refs);
const identity=point=>JSON.stringify([point.number,point.brand]);
const seen=new Set(full.map(([,p])=>identity(p)));
assert.equal(seen.size,767);
const exclusions=new Map();
if (holdouts) {
  for (const omit of labels) {
    const get=prefix=>{
      const name=prefix+"-"+omit+".json";
      const bytes=readFileSync(join(holdouts,name));
      assert.equal(digest(bytes),protocol.files["holdout/"+name],name);
      return JSON.parse(bytes);
    };
    const r2=get("R2"), r3=get("R3");
    const reduced={omit,old:prepareReview(r3,r2),fresh:prepareOpen(r3,get("open"),get("prior"),r2)};
    assert.deepEqual(references(reduced),full.filter(([label])=>label!==omit));
    assert(!reduced.fresh.routes.includes(omit));
    exclusions.set(omit,reduced);
  }
}
function stats(entries) {
  const returned=entries.filter(e=>e.replySHA256);
  const count=fn=>[0,1].map(j=>returned.filter(e=>fn(e,j)).length);
  return {
    attempts:entries.length,returned:returned.length,
    id:count((e,j)=>!e.idInvalid[j] && e.predicted[j]===e.route),
    wrong:count((e,j)=>!e.idInvalid[j] && e.predicted[j] && e.predicted[j]!==e.route),
    unknown:count((e,j)=>!e.idInvalid[j] && !e.predicted[j]),
    idInvalid:count((e,j)=>e.idInvalid[j]),
    rejected:count((e,j)=>!e.outInvalid[j] && !e.outside[j]),
    fa:count((e,j)=>e.outside[j]),outInvalid:count((e,j)=>e.outInvalid[j])
  };
}
const decisions=rows("predictions-open48.jsonl");
const canonical=route=>route.replace(/-(medium|high|xhigh)$/,"-low");
const reducedHits=Object.fromEntries(labels.map(name=>[name,[0,0]]));
const requested=new Set();
const originalFetch=globalThis.fetch;
globalThis.fetch=async url=>{
  const folder=new URL("../dist/data/",import.meta.url).href;
  assert(url.href.startsWith(folder),"Classifier may only load local JSON assets");
  requested.add(url.href.slice(folder.length));
  return new Response(readFileSync(url));
};
try {
  assert.equal(decisions.length,460);
  for (const [name,expected] of Object.entries(report.panels)) {
    for(const [file,hash] of Object.entries(expected.sources))assert.equal(digest(read("data/public/"+file)),hash);
    const [first,extra]=Object.keys(expected.sources).map(rows);
    const records=first.filter(r=>r.requested.startsWith("gemini-"));
    if (extra) {
      const active=new Set(first.map(q=>q.requested));
      records.push(...extra.filter(r=>!active.has(r.requested)));
    }
    const checks=decisions.filter(q=>q.panel===name);
    assert.equal(checks.length,records.length);
    if(name==="C")assert.deepEqual(records.map(r=>r.requested),protocol.plan.models);
    for (const [i,row] of records.entries()) {
      const d=checks[i], t=row.response||"";
      assert.equal(d.attempt,i+1);
      assert.equal(t?digest(t):null,d.replySHA256);
      assert.equal(!t,!!row.failure);
      if(t && name!=="archive"){
        const pairs=JSON.parse(t.trim().replace(/^\x60\x60\x60[^\n]*\n([\s\S]*?)\x60\x60\x60$/,"$1"));
        assert.equal(pairs.length,48);
        const key=identity({number:pairs.map(x=>x[0]),brand:pairs.map(x=>x[1].normalize("NFKD")
          .toLowerCase().replace(/[^\p{L}\p{N}]/gu,""))});
        assert(!seen.has(key),"Repeated reference or evaluation grid");
        seen.add(key);
      }
      // Neither a requested model nor an effort is passed to any predictor.
      const actual=compare(t,bank);
      const excluded=new Map();
      for (const [id,b] of exclusions) {
        const v=compare(t,b);
        assert.deepEqual(compare(t,b,"antigravity").map(x=>x.label),v.map(x=>x.label));
        excluded.set(id,v);
      }
      d.route=canonical(row.requested);
      d.effort=row.effort||"low";
      assert(labels.includes(d.route));
      assert(!d.outside.includes(d.route));
      assert.deepEqual(d.predicted,actual.map(x=>x.label));
      assert.deepEqual(d.predicted,compare(t,bank,"antigravity").map(x=>x.label));
      if(t)assert.deepEqual(d.idInvalid,actual.map(x=>+(!x.valid && !(name==="archive" && x.label))));
      if(name==="C") {
        assert.deepEqual(await identifyMixedOnline(t),current(t));
        assert.deepEqual(await identifyAntigravityOnline(t),current(t,"antigravity"));
        if(actual[1].path==="open_verified")assert(actual[1].margin>=0);
        if(actual[1].path==="open_unknown")assert(actual[1].margin<0);
      }
      if (holdouts && t) {
        const out=excluded.get(d.route);
        assert.deepEqual(d.outside,out.map(x=>x.label));
        assert.deepEqual(d.outInvalid,out.map(x=>+(!x.valid && !x.label)));
        if(name==="C") for(const [id,choices] of excluded) {
          if(id!==d.route)choices.forEach((x,j)=>{if(x.valid && x.label===d.route)reducedHits[id][j]++;});
        }
      }
    }
    const total=stats(checks);
    assert.deepEqual(total,expected.total);
    for(const [label,group] of Object.entries(expected.byModel)) {
      assert.deepEqual(stats(checks.filter(q=>report.names[q.route]===label)),group);
    }
    for(const [effort,group] of Object.entries(expected.byEffort??{})) {
      assert.deepEqual(stats(checks.filter(q=>q.effort===effort)),group);
    }
    for(const segment of expected.segments??[]) {
      const metrics=stats(checks.slice(segment.start,segment.stop));
      for(const key of ["id","fa","rejected"])if(segment[key])assert.deepEqual(metrics[key],segment[key]);
    }
    console.log(name,expected.role,"correct",total.id,"rejected",total.rejected,"false accepts",total.fa);
  }
  assert.equal(seen.size,767+320);
  if(holdouts)for(const id of labels) {
    assert.deepEqual(reducedHits[id],report.panels.C.retainedStrict[report.names[id]].retained);
  }
  for(const {model,response} of [...PUBLIC_SAMPLES,...ANTIGRAVITY_SAMPLES]) {
    assert.equal(current(response).label,model);
  }
  for(const file of ["open48.json","open48-prior.json"])assert(requested.has(file));
  let hits=0;
  for (const {requested,response} of rows("confirmation-astra63-v1.jsonl")) {
    const v=current(response);
    assert.deepEqual(v,before(response));
    assert.deepEqual(current(response,"codex"),before(response,"codex"));
    hits+=+(v.label===requested);
  }
  assert.equal(hits,161);
  const other=["ood-antigravity-pairs48-gemini-v1","confirmation-mixed48","replay-review48",
    "confirmation-review48","confirmation-review48-r31"].flatMap(file=>rows(file+".jsonl"))
    .filter(x=>x.requested.startsWith("claude-"));
  const valid=other.filter(x=>x.response && !x.failure);
  for(const mode of ["auto","antigravity"]) {
    const replies=valid.map(x=>current(x.response,mode));
    assert.deepEqual([other.length,replies.length,replies.filter(x=>x.valid).length,replies.filter(x=>x.label).length],[151,150,134,0]);
  }
  const c=report.panels.C;
  assert(c.total.id[1]>=67 && c.total.fa[1]<c.total.fa[0]);
  for(const id of ["Neon","Helium"])assert(c.byModel[id].fa[1]<c.byModel[id].fa[0]);
  console.log("18 public samples and GPT/Claude regression checks passed.");
  console.log(holdouts ? "Seven independent refits rescored." : "OOD counts use the saved decisions. Supply --holdouts for a full rerun.");
} finally {
  globalThis.fetch=originalFetch;
}
