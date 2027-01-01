// Ship only default SVG documents on the first visit. Keep the canonical
// collection and every downloaded byte independent of the gallery scheduler.
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { groupOriginals } from "../dist/pelican-models.js";
import { clockSource } from "../dist/pelican-preview.js";

const dist = new URL("../dist/", import.meta.url);
const read = name => readFileSync(new URL(name, dist), "utf8");
const write = (name, text) => writeFileSync(new URL(name, dist), text);
const catalog = JSON.parse(read("pelicans.json"));
const groups = groupOriginals(catalog);
const initial = new Set(groups.map(group => group.defaultWork));
mkdirSync(new URL("pelicans/", dist), {recursive: true});
for (const group of groups) {
  if (!/^[a-z0-9.-]+$/.test(group.id)) throw Error("Invalid gallery model ID");
  const sources = Object.fromEntries(group.works
    .filter(item => !initial.has(item))
    .map(({sha256, source}) => [sha256, source]));
  if (Object.keys(sources).length) write("pelicans/" + group.id + ".json", JSON.stringify(sources) + "\n");
}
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
// Keep the entry point and static imports on the same revision after upgrades.
function revision(text, name) {
  const stamp = createHash("sha256").update(read(name)).digest("hex").slice(0, 12);
  const link = new RegExp(name.replaceAll(".", "[.]") + "(?:[?]v=[0-9a-f]+)?", "g");
  if (!text.includes(name)) throw Error("Missing asset reference " + name);
  return text.replace(link, name + "?v=" + stamp);
}
const code = ["pelican-models.js", "pelican-preview.js", "pelican-wall.json"]
  .reduce(revision, read("pelican.js"));
write("pelican.js", code);
// The identification page imports the same model list for comparison links.
write("app.js", revision(read("app.js"), "pelican-models.js"));
write("index.html", revision(read("index.html"), "app.js"));
const page = ["pelican.js", "pelican.css"].reduce(revision, read("pelican.html"));
const policy = /script-src 'self' [^;]+; connect-src/;
if (!policy.test(page)) throw Error("Missing gallery script policy");
write("pelican.html", page.replace(policy, "script-src 'self' " + [...hashes].join(" ") + "; connect-src"));
