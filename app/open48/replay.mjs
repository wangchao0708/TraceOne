/** Input is strictly an array of response strings. Labels and usage metadata
 * are attached only by the separate reporting program after scoring.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { predict as released } from "../scripts/identify_mixed.mjs";
import { predict as candidate } from "../scripts/identify_open.mjs";
import { prepareReview } from "../dist/review48.js";
import { prepareOpen } from "../dist/review48-open.js";
import { openEvidence } from "../dist/open48-model.js";

const root=new URL("../", import.meta.url);
const json=(path, digest) => {
  const raw=readFileSync(new URL(path,root));
  if (digest) assert.equal(createHash("sha256").update(raw).digest("hex"),digest);
  return JSON.parse(raw);
};
const manifest=json("config/release-review48.json");
export function loadBundle(omit=null, local=null) {
  const cut=omit ? "../holdout/" : "dist/data/";
  const bank=local ? json(new URL("open-"+(omit??"full")+".json",local)) :
    json(cut+(omit ? "open-"+omit : "open48")+".json");
  function branch(v) {
    if (!omit) return json("dist/data/pairs48-gemini-v"+v+".json",
      manifest.assets["dist/data/pairs48-gemini-v"+v+".json"]);
    const [id,version,n,digest]=manifest.supplementary_holdouts.fits.find(t=>t[0]===omit && t[1]==="R"+v);
    const m=json(cut+version+"-"+id+".json",digest);
    assert.equal(m.legacy.rank.labels.length,n);
    assert.ok(!m.routes.includes(omit) && !m.legacy.rank.labels.includes(omit));
    return m;
  }
  const a=branch(3), b=omit?branch(2):undefined;
  assert.ok(!bank.routes.includes(omit) && !bank.additionalLabels.includes(omit));
  assert.equal(a.routes.length, omit?6:7);
  const sha=omit ? manifest.supplementary_holdouts.fits.find(t=>t[0]===omit&&t[1]==="R3")[3]
    : manifest.assets["dist/data/pairs48-gemini-v3.json"];
  assert.equal(bank.source,sha);
  const renewed=local ? json(new URL("prior-"+(omit??"full")+".json",local)) :
    json(cut+(omit?"prior-"+omit:"open48-prior")+".json");
  assert.ok(!renewed.routes.includes(omit));
  assert.ok(!Object.hasOwn(renewed.profiles,omit));
  return {old:prepareReview(a,b),fresh:prepareOpen(a,bank,renewed,b),omit};
}
function pick(result) {
  return {label:result.label??null,path:result.path,valid:result.valid,used:result.used,
    platform:result.platform??null,recovered:!!result.recovered,margin:result.reviewMargin};
}
export function compare(t,b,mode="auto"){
  const a=released(t,mode,b.old);
  const z=candidate(t,mode,b.fresh);
  if(b.omit) assert.ok(a.label!==b.omit && z.label!==b.omit);
  if (mode==="antigravity") assert.ok(!z.label||z.label.startsWith("gemini-"));
  if (mode==="auto" && a.platform==="codex") assert.deepEqual(z,a);
  return [pick(a),pick(z)];
}
if (fileURLToPath(import.meta.url)===process.argv[1]) {
  const flags=process.argv.slice(2);
  const request=JSON.parse(readFileSync(0,"utf8"));
  const primary=loadBundle();
  const ids=flags.includes("--all")?primary.fresh.open.routes:[];
  const bundles=[primary,...ids.map(id=>loadBundle(id))];
  assert(Array.isArray(request));
  for(const response of request) {
    assert.equal(typeof response,"string");
    const row={};
    for(const b of bundles) {
      const v={auto:compare(response,b,"auto")};
      if(flags.includes("--manual")) v.manual=compare(response,b,"antigravity");
      if(flags.includes("--details") && v.auto[1].used===48 && v.auto[1].valid) {
        let point;
        try {
          const clean=response.trim().replace(/^\x60\x60\x60[^\n]*\n([\s\S]*?)\x60\x60\x60$/, "$1");
          const pairs=JSON.parse(clean);
          point={number:pairs.map(a=>a[0]),brand:pairs.map(a=>a[1].normalize("NFKD").toLowerCase().replace(/[^\p{L}\p{N}]/gu,""))};
        }catch{}
        if (point) v.debug=openEvidence(point,b.fresh,v.auto[0].label);
      }
      row[b.omit??"full"]=v;
    }
    if (flags.includes("--codex")) {
      assert.deepEqual(candidate(response,"codex"), released(response,"codex"));
    }
    console.log(JSON.stringify(row));
  }
}
