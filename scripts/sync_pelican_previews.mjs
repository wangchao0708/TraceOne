// Ship only default SVG documents on the first visit. Keep the canonical
// collection and every downloaded byte independent of the gallery scheduler.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { groupOriginals } from "../dist/pelican-models.js";
import { clockSource } from "../dist/pelican-preview.js";

const dist = new URL("../dist/", import.meta.url);
const read = name => readFileSync(new URL(name, dist), "utf8");
const write = (name, text) => writeFileSync(new URL(name, dist), text);
const catalog = JSON.parse(read("pelicans.json"));
const initial = new Set(groupOriginals(catalog).map(group => group.defaultWork));
function entry(work) {
  if (initial.has(work)) return work;
  const {source, ...metadata} = work;
  return metadata;
}
const wall = {...catalog, items: catalog.items.map(entry), variants: catalog.variants.map(entry)};
write("pelican-wall.json", JSON.stringify(wall) + "\n");

const hashes = new Set();
function allow(script) {
  const digest = createHash("sha256").update(script.replace(/\r\n/g, "\n")).digest("base64");
  hashes.add("'sha256-" + digest + "'");
}
for (const item of [...catalog.items, ...catalog.variants]) {
  for (const match of item.source.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi)) allow(match[1]);
}
allow(clockSource);
const page = read("pelican.html");
const policy = /script-src 'self' [^;]+; connect-src/;
if (!policy.test(page)) throw Error("Missing gallery script policy");
write("pelican.html", page.replace(policy, "script-src 'self' " + [...hashes].join(" ") + "; connect-src"));
