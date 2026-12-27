// Reuse existing covers by source hash. For new originals provide
// <sha256>.webp stills of the sandboxed 1152 x 792 viewport at 448 x 308.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { groupOriginals } from "../dist/pelican-models.js";

const dist = new URL("../dist/", import.meta.url);
const read = file => JSON.parse(readFileSync(new URL(file, dist), "utf8"));
const write = (file, obj) => writeFileSync(new URL(file, dist), JSON.stringify(obj) + "\n");
const wall = "pelican-wall.json", levels = "pelican-levels.json";
const catalogue = read("pelicans.json");
const cached = {
  ...(existsSync(new URL(wall, dist)) ? read(wall).posters : {}),
  ...(existsSync(new URL(levels, dist)) ? read(levels) : {}),
};
const directory = process.argv[2];
const posters = {}, extra = {};
for (const group of groupOriginals(catalogue)) {
  for (const work of group.works) {
    const key = work.sha256;
    const file = directory && join(directory, key + ".webp");
    const url = file && existsSync(file)
      ? "data:image/webp;base64," + readFileSync(file).toString("base64")
      : cached[key];
    if (!url) throw Error("Missing cover for " + work.id + " " + work.effort);
    (work === group.defaultWork ? posters : extra)[key] = url;
  }
}
const outline = ({source, ...info}) => info;
write(wall, {...catalogue, items: catalogue.items.map(outline), variants: catalogue.variants.map(outline), posters});
write(levels, extra);
