// A gallery entry is a model. An original is identified by both model and effort.
export const EFFORTS = { low: "Low", medium: "Medium", high: "High", xhigh: "XHigh", max: "Max" };

export function groupOriginals({items, variants = []}) {
  const groups = new Map();
  for (const item of items) {
    if (item.effort !== "low" || groups.has(item.id)) throw Error("Invalid default original");
    groups.set(item.id, {id: item.id, name: item.name, client: item.client, works: [item]});
  }
  for (const item of variants) {
    const group = groups.get(item.id);
    if (!group || !Object.hasOwn(EFFORTS, item.effort) || group.works.some(w => w.effort === item.effort)) {
      throw Error("Unknown or repeated model / effort");
    }
    group.works.push(item);
  }
  const order = Object.keys(EFFORTS);
  for (const group of groups.values()) {
    group.works.sort((a, b) => order.indexOf(a.effort) - order.indexOf(b.effort));
    group.defaultWork = pickEffort(group, group.client === "Codex" ? "high" : "low");
  }
  return [...groups.values()];
}

export function stepEffort(group, current, delta, other) {
  const choices = group.works.filter(w => w !== other);
  const i = choices.indexOf(current);
  if (i < 0) throw Error("Unavailable effort");
  return choices[(i + delta + choices.length) % choices.length];
}

export function pickEffort(group, preferred, other) {
  const choices = group.works.filter(w => w !== other);
  return choices.find(w => w.effort === preferred) ?? choices[0];
}

// A public comparison contains only catalogue keys. Never put HTML or
// the identity of a hidden pair in the URL.
const routeKey = group => group.id.replace(/-low$/, "");
export function pairFragment(players, blind) {
  if (blind) return "#compare";
  return "#compare/" + players.map(({group, work}) => routeKey(group) + "/" + work.effort).join("/");
}

export function parsePairFragment(hash, groups) {
  const parts = hash.split("/");
  if (parts[0] !== "#compare" || parts.length !== 5) return null;
  const pair = [1, 3].map(i => {
    const group = groups.find(g => routeKey(g) === parts[i]);
    const work = group?.works.find(w => w.effort === parts[i+1]);
    return work ? {group, work} : null;
  });
  if (pair.includes(null) || pair[0].work === pair[1].work) return null;
  return pair;
}

// Small allowlist so the classifier never needs to fetch the artwork catalogue.
// The site test compares this list with the originals at both effort levels.
const linked = new Set([
  "gpt-6.3-astra", "gpt-6.2-astra", "gpt-6.2-sol",
  "gpt-6.1-terra", "gpt-6.1-sol", "gpt-6-luna",
  "gpt-6-sol", "gpt-6-astra", "gpt-5.6-sol",
  "gpt-5.6-terra", "gpt-5.6-luna", "gemini-helium-low",
  "gemini-4-neon-low", "gemini-4-hydrogen-low", "gemini-4-carbon-low",
]);

export function fingerprintPair(id) {
  if (!linked.has(id)) return null;
  return pairFragment(["low", "high"].map(effort => ({group: {id}, work: {effort}})), false);
}
