import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {Script} from "node:vm";
import {PUBLIC_SAMPLES} from "../dist/public-samples.js";
import {ANTIGRAVITY_MODEL_NAMES} from "../dist/antigravity.js";

const read = path => readFileSync(new URL("../dist/" + path, import.meta.url), "utf8");
const hash = (s, encoding = "hex") => createHash("sha256").update(s).digest(encoding);
const page = read("pelican.html");
const gallery = JSON.parse(read("pelicans.json"));
assert.equal(gallery.prompt, "创建一个 HTML，内容是 SVG 绘制一个鹈鹕骑自行车的 2D 动画，你不需要任何测试，不要有任何限制");
assert.equal(hash(gallery.prompt), gallery.promptSHA256);
const routes = new Set([...PUBLIC_SAMPLES.map(item => item.model), ...Object.keys(ANTIGRAVITY_MODEL_NAMES)]);
assert.equal(gallery.items.length + gallery.missing.length, routes.size);
assert.equal(new Set(gallery.items.map(w => w.sha256)).size, gallery.items.length);
assert(read("index.html").includes('href="./pelican.html"'));
assert.equal((page.match(/sandbox="allow-scripts"/g) ?? []).length, 2);
assert(!page.includes("allow-same-origin"));
assert(!page.includes("unsafe-eval"));
assert(read("pelican.js").includes("childPolicy"));
for (const item of gallery.items) {
  assert(routes.delete(item.id), "Unknown or repeated model " + item.id);
  assert.equal(hash(item.source), item.sha256, item.id);
  assert.equal(item.effort, "low");
  assert.equal(item.client, item.id.startsWith("gpt-") ? "Codex" : "Antigravity");
  if (item.client === "Antigravity") assert.equal(item.name, ANTIGRAVITY_MODEL_NAMES[item.id]);
  assert.match(item.source, /<svg\b/i);
  assert.match(item.source, /requestAnimationFrame|@keyframes|<animate/i);
  assert.doesNotMatch(item.source, /https?:\/\/(?!www\.w3\.org\/)|\/Users\/|\bfetch\s*\(|XMLHttpRequest|<iframe|<embed|<object|<foreignObject|\s(?:src|on\w+)\s*=/i);
  for (const [, script] of item.source.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/ig)) {
    const digest = hash(script.replace(/\r\n/g, "\n"), "base64");
    assert(page.includes("'sha256-" + digest + "'"), "CSP mismatch for " + item.name);
    new Script(script, {filename: item.id + ".js"});
  }
}
assert.deepEqual([...routes].map(m => ANTIGRAVITY_MODEL_NAMES[m]).sort(), [...gallery.missing].sort());
console.log("Verified animated HTML files", gallery.items.length, "missing", gallery.missing);
