/** Experimental one-answer verifier. It receives no client name or reasoning setting.
 * The numerical and brand features are coordinates of unit vectors. Collapse the
 * fitted duals once, so inference needs only the nonzero coordinates of the reply.
 */
const CARBON_ID = "gemini-4-carbon-low";
const ARGON_ID = "gemini-pro-orchestrator-argon";
const ARCHIVED = new Set(["gemini-3.8-flash-tiered", "gemini-3.5-flash-lite"]);
const maxIndex = vector => vector.indexOf(Math.max(...vector));

function gaussian(numbers, sigma) {
  // Same reflection and four-sigma truncation as gaussian_filter1d.
  const bins = new Float64Array(356);
  const width = sigma * 4;
  for (let d = -width; d <= width; d++) {
    const value = Math.exp(-0.5 * (d / sigma) ** 2);
    for (const n of numbers) {
      const z = n + d;
      bins[z < 0 ? -1 - z : z >= 356 ? 711 - z : z] += value;
    }
  }
  return bins;
}

function coordinates(point, ranges, kinds) {
  const answers = point.number;
  const features = {};
  function put(kind, entries) {
    const freq = new Map();
    for (const key of entries) freq.set(key, (freq.get(key) ?? 0) + 1);
    features[kind] = freq;
  }
  for (const name of kinds) {
    switch (name) {
      case "brand": put(name, point.brand.map((token, i) => i + "/" + token)); break;
      case "pair": put(name, answers.map((n,i) => 356*i + n)); break;
      case "range": put(name, answers.map((n,i) => ranges[i].join("/") + "/" + n)); break;
      case "section": put(name, answers.map((n,i) => 356*Math.floor(i/12) + n)); break;
      case "num": put(name, answers); break;
      case "early8": put(name, answers.slice(0,8)); break;
      case "diff": put(name, answers.slice(1).map((n,i) => 64*i + Math.floor((n-answers[i])/25))); break;
      case "sh10": put(name, answers.map(n => n%10)); break;
      case "h5": case "h10": case "h20":
        put(name, answers.map(n => Math.floor(n / Number(name.slice(1))))); break;
      case "g3": case "g6": features[name] = gaussian(answers, Number(name[1])); break;
      default: throw Error("Unexpected feature " + name);
    }
    const values = features[name];
    let ss = 0;
    for (const x of values.values()) ss += x*x;
    const scale = 1 / Math.sqrt(ss);
    features[name] = Array.from(values.entries(), ([k,v]) => [k,v*scale]).filter(entry => entry[1] !== 0);
  }
  return features;
}

export function compileOpen(data, bank) {
  const {routes,prefix,additional,additionalLabels,heads,policy,neighbor}=bank;
  const prior=data.legacy.rank;
  const labels=prior.labels.concat(additionalLabels);
  if (routes.length !== data.routes.length || routes.some(id=>!data.routes.includes(id)) ||
      new Set(routes).size!==routes.length || prefix!==prior.refs.length ||
      additional.length!==additionalLabels.length || labels.some(id=>!routes.includes(id))) {
    throw Error("Inconsistent Gemini references");
  }
  const refs=prior.refs.concat(additional);
  const positions=labels.map(id=>routes.indexOf(id));
  const kinds=new Set(Object.values(heads).flatMap(rule=>Object.keys(rule.kernel)));
  const postings=Object.fromEntries(Array.from(kinds,key=>[key,new Map()]));
  const counts=new Map();
  for (const id of routes) {
    const n=labels.filter(y=>y===id).length;
    if (n!==bank.counts[id]) throw Error("Inconsistent route sizes");
    if (Object.hasOwn(neighbor.rules,id)) {
      if (n!==neighbor.rules[id].n) throw Error("Inconsistent brand counts");
      counts.set(id, Array.from({length:48},()=>new Map()));
    }
  }
  const validDimensions=(rule,n,width)=>rule.dual.length===n &&
    rule.bias.length===width && rule.dual.every(a=>a.length===width);
  for (const layer of Object.values(heads)) {
    if(layer.n>refs.length || !validDimensions(layer,layer.n,routes.length)) {
      throw Error("Mismatched feature head");
    }
  }
  if(neighbor.views.length!==routes.length) throw Error("Incomplete secondary bank");
  for(const [index,v] of neighbor.views.entries()){
    if(v.drop!==index || !validDimensions(v,refs.length-bank.counts[routes[index]],routes.length-1)) {
      throw Error("Mismatched secondary bank");
    }
  }
  // A single inverted index serves the main and secondary kernels. Do not
  // construct a dense feature table for each competitor deletion.
  for(let i=0;i<refs.length;i++){
    const features=coordinates(refs[i],data.ranges,kinds);
    for(const key of kinds){
      const map=postings[key];
      for(const [slot,x] of features[key]){
        let entries=map.get(slot);
        if(entries===undefined){entries=[]; map.set(slot,entries);}
        entries.push(i,x);
      }
    }
    const columns=counts.get(labels[i]);
    if(columns) refs[i].brand.forEach((word,j)=>{
      const col=columns[j];
      col.set(word,(col.get(word)??0)+1);
    });
  }
  return {routes,policy,kinds,heads,neighbor,postings,positions,counts};
}

function products(point,data) {
  const {kinds,postings,positions}=data.open;
  const f=coordinates(point,data.ranges,kinds);
  const columns={};
  for(const key of kinds) {
    const dot=new Float64Array(positions.length), map=postings[key];
    for(const [slot,x] of f[key]){
      const entries=map.get(slot);
      if(entries) for(let i=0;i<entries.length;i+=2)dot[entries[i]]+=entries[i+1]*x;
    }
    columns[key]=dot;
  }
  return columns;
}
function mix(layer,products) {
  const v=new Float64Array(layer.n);
  for(const [key,w] of Object.entries(layer.kernel)){
    const g=products[key];
    for(let i=0;i<v.length;i++)v[i]+=g[i]*w;
  }
  return v;
}
function project(layer,kernel,positions) {
  const z=layer.bias.slice();
  for(let i=0,r=0;i<kernel.length;i++){
    if(positions && positions[i]===layer.drop)continue;
    const col=layer.dual[r++];
    for(let j=0;j<z.length;j++)z[j]+=kernel[i]*col[j];
  }
  return z;
}
function logShare(values,t) {
  const max=Math.max(...values);
  const scale=Math.log(values.reduce((s,x)=>s+Math.exp((x-max)*t),0))/t;
  return values.map(x=>(x-max)-scale);
}

function subcheck(point,bank,kernel,chosen) {
  const id=bank.routes[chosen];
  const rule=bank.neighbor.rules[id];
  if (!rule) return null;
  let best=-Infinity;
  for(const v of bank.neighbor.views){
    if(v.drop===chosen)continue;
    const j=chosen-Number(v.drop<chosen);
    const scores=project(v,kernel,bank.positions);
    const logp=logShare(scores,bank.policy.neighbor.temperature)[j];
    best=Math.max(best,logp-v.cut[j]);
  }
  const columns=bank.counts.get(id);
  const ll=point.brand.reduce((s,word,i)=>
    s+Math.log(((columns[i].get(word)??0)+.25)/(rule.n+.25)),0);
  return {excess:best-rule.margin,brandZ:(ll-rule.mean)/rule.sd};
}

export function openEvidence(point,data,previous) {
  const {routes,policy,heads}=data.open;
  const dot=products(point,data);
  const kernel=mix(heads.rank,dot);
  const rank=project(heads.rank,kernel);
  const direct=project(heads.direct,mix(heads.direct,dot));
  const broad=project(heads.broad,mix(heads.broad,dot));
  const early=project(heads.early,mix(heads.early,dot));
  const old=routes.indexOf(previous);
  const top=maxIndex(direct);
  const chosen=top===old ? old : maxIndex(rank.map((x,i)=>x+(i===old?policy.prior:0)));
  const broadShare=logShare(broad,heads.broad.temperature);
  const earlyShare=logShare(early,heads.early.temperature);
  const individual=broadShare[chosen]-heads.broad.threshold[chosen];
  const group=[CARBON_ID,ARGON_ID].map(id=>routes.indexOf(id)).filter(i=>i>=0);
  let related=individual;
  let absolute=rank[chosen]-heads.rank.cut[chosen];
  if(group.includes(chosen)) {
    const temp=heads.broad.temperature;
    const total=group.reduce((sum,i)=>sum+Math.exp(temp*broadShare[i]),0);
    related=Math.log(total)/temp-heads.broad.threshold[chosen];
    absolute=group.reduce((sum,i)=>sum+Math.max(rank[i],0),0)-heads.rank.cut[chosen];
  }
  const joint=policy.absolute ? Math.min(related,absolute) : related;
  const historical=Math.max(...earlyShare.map((x,i)=>x-heads.early.threshold[i]));
  const extra=subcheck(point,data.open,kernel,chosen);
  const base=Math.max(joint,historical);
  const margin=extra?Math.min(base+policy.neighbor.allowance,
    Math.max(extra.excess,historical-policy.neighbor.second)):base;
  const unusual=!!extra && extra.brandZ<policy.neighbor.minimumBrand;
  return {label:routes[chosen],margin,unusual,extra,rank,broad,early,direct,joint,historical,absolute};
}


export function reviewOpen(text, data, g, original, parse, normalize, checkProfile, mode) {
  // The R3.1 parser, platform test, partial handling and Codex path run first.
  // No new multi-effort data exist for the two historical Flash models.
  if (!data.open || !g.label || !g.valid || g.used !== 48 || ARCHIVED.has(original.label) ||
      !["legacy","agreement","pair_check"].includes(g.path)) return original;
  const grid = parse(text);
  if (!grid) return original;
  const point = {number:grid.map(pair=>pair[0]),brand:grid.map(pair=>normalize(pair[1],data))};
  const e = openEvidence(point,data,original.label);
  const {valid, used, fenced} = g;
  if(e.unusual) return {label:null,platform:null,path:"open_brand",valid,used,fenced};
  if (e.margin < 0) return {label:null, platform:null, path:"open_unknown", valid, used, fenced,
    reviewMargin:e.margin};
  const updated = {label:e.label, path:"open_verified", valid, used, fenced, routes:data.routes,
    reviewMargin:e.margin};
  if (mode === "auto") updated.platform = "antigravity";
  return checkProfile(text,data,updated);
}

/** The platform has already been chosen by the released detector.
 * Derive this residual correction exclusively from the leave-one-response-out
 * performance of the retained class, without consulting the registry size.
 */
function adjustedMargin(e,open) {
  if (!e.extra) return e.margin;
  const c = open.policy.adjustment;
  const mean = open.heads.rank.strength[open.routes.indexOf(e.label)];
  const delta = Math.min(c.upper,Math.max(c.lower,mean-c.center));
  const corroboration = c.weight*Math.min(c.limit,Math.max(0,e.joint-c.offset));
  return e.margin-delta+corroboration;
}

export function reviseOpen(text, data, earlier, original, g, reference, parse, normalize, checkProfile, mode) {
  if (!g.label || ARCHIVED.has(earlier.label) || ARCHIVED.has(reference.label) ||
      !["legacy","agreement","pair_check"].includes(g.path)) return original;
  const grid = parse(text);
  if (!grid) return original;
  const point = {number:grid.map(pair=>pair[0]),brand:grid.map(pair=>normalize(pair[1],data))};
  const e = openEvidence(point,data,reference.label);
  const {valid, used, fenced} = g;
  const bank = data.open;
  const pick = votes => bank.routes[maxIndex(votes)];
  const direct = pick(e.direct), broad = pick(e.broad), early = pick(e.early);
  const close = id => id === CARBON_ID || id === ARGON_ID;
  const current = id => Object.hasOwn(bank.neighbor.rules,id);
  const vetted = (id,score) => {
    const result={label:id, path:"open_verified",valid,used,fenced,routes:data.routes,reviewMargin:score};
    if (mode==="auto") result.platform="antigravity";
    return checkProfile(text,data.renewed,result);
  };
  if (e.unusual) return {label:null, platform:null, path:"open_brand", valid,used,fenced};
  // With an established result in the historical Carbon/Argon pair, prefer
  // its calibration. These classes have very different amounts of recent data.
  if (original.label && (close(earlier.label)||close(reference.label))) return original;
  let candidate=e.label;
  if (reference.label && broad===early && broad===reference.label) {
    candidate=reference.label;
  } else if (earlier.label && earlier.label===direct && (direct===broad || direct===early)) {
    candidate=earlier.label;
  }
  const adaptive=current(e.label) && current(candidate);
  const margin=adaptive ? adjustedMargin(e,bank) : e.margin;
  if (margin<0) {
    if (!adaptive && original.label) return original;
    return {label:null,platform:null,path:"open_unknown",valid,used,fenced,reviewMargin:margin};
  }
  // The membership test is shared, and the final label must separately pass
  // the original numerical and archive checks with the renewed profiles.
  const first = vetted(e.label,margin);
  return first.label && e.label!==candidate ? vetted(candidate,margin) : first;
}
