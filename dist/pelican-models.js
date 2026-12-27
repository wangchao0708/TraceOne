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
