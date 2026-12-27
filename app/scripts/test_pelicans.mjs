import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {Script} from "node:vm";
import {PUBLIC_SAMPLES} from "../dist/public-samples.js";
import {ANTIGRAVITY_MODEL_NAMES} from "../dist/antigravity.js";
import {clockSource} from "../dist/pelican-preview.js";
import {EFFORTS, groupOriginals, pickEffort, stepEffort} from "../dist/pelican-models.js";

const read = path => readFileSync(new URL("../dist/" + path, import.meta.url), "utf8");
const hash = (s, encoding = "hex") => createHash("sha256").update(s).digest(encoding);
const page = read("pelican.html");
const gallery = JSON.parse(read("pelicans.json"));
assert.equal(gallery.prompt, "创建一个 HTML，内容是 SVG 绘制一个鹈鹕骑自行车的 2D 动画，你不需要任何测试，不要有任何限制");
assert.equal(hash(gallery.prompt), gallery.promptSHA256);
const routes = new Set([...PUBLIC_SAMPLES.map(item => item.model), ...Object.keys(ANTIGRAVITY_MODEL_NAMES)]);
assert.equal(gallery.items.length + gallery.missing.length, routes.size);
assert(read("index.html").includes('href="./pelican.html"'));
assert(read("index.html").includes('src="./pelican-rider.svg"'));
assert(read("pelican-rider.svg").includes("@keyframes"));
assert(page.includes('src="./pelican-coast.svg"'));
assert(read("pelican-coast.svg").includes("prefers-reduced-motion"));
const banner = page.match(/<section class="hero" id="gallery">([\s\S]+?)<\/section>/)[1];
assert(!banner.includes('href="#compare"'));
assert(!page.includes('id="promptButton"'));
assert.equal(banner.match(/<p id="original"[^>]*>([^<]+)<\/p>/)[1], gallery.prompt);
assert(banner.includes('id="copyOriginal"'));
for (const id of ["codex", "gemini", "effort", "compare", "tile", "viewer"]) assert(page.includes('id="' + id + '"'));
assert.equal((page.match(/sandbox="allow-scripts"/g) ?? []).length, 2);
assert(!page.includes("allow-same-origin"));
assert(!page.includes("unsafe-eval"));
assert(read("pelican.js").includes("childPolicy"));
for (const item of gallery.items) {
  assert(routes.delete(item.id), "Unknown or repeated model " + item.id);
  assert.equal(item.effort, "low");
  assert.equal(item.client, item.id.startsWith("gpt-") ? "Codex" : "Antigravity");
  if (item.client === "Antigravity") assert.equal(item.name, ANTIGRAVITY_MODEL_NAMES[item.id]);
}
assert.deepEqual([...routes].map(m => ANTIGRAVITY_MODEL_NAMES[m]).sort(), [...gallery.missing].sort());
const levels = ["low", "medium", "high", "xhigh", "max"];
assert.deepEqual(Object.keys(EFFORTS), levels);
const models = groupOriginals(gallery);
const originals = models.flatMap(g => g.works);
const wall = JSON.parse(read("pelican-wall.json"));
const defaults = new Set(models.map(g => g.defaultWork.sha256));
function previewEntry({source, ...properties}) {
  return defaults.has(properties.sha256) ? {...properties, source} : properties;
}
assert.deepEqual(wall, {
  ...gallery,
  items: gallery.items.map(previewEntry),
  variants: gallery.variants.map(previewEntry),
}, "Load the exact original for every default effort, and only metadata for all others");
assert(read("pelican-wall.json").length < read("pelicans.json").length / 2);
assert(!/poster|data:image\/webp|pelican-levels/i.test(page + read("pelican.js")));
assert(page.includes('id="homeLabel">返回模型识别'));
assert(read("pelican-rider.svg").includes("prefers-reduced-motion"));

// Exercise the sandbox clock independently of any generated model code.
{
  const listeners = {}, parent = {}, queue = new Map();
  let id = 0, frames = 0, cssPaused = false, svgPaused = false;
  const listen = (type, fn) => { listeners[type] = fn; };
  const window = {
    parent, addEventListener: listen,
    requestAnimationFrame(fn) { queue.set(++id, fn); return id; },
    cancelAnimationFrame(key) { queue.delete(key); },
  };
  const document = {
    addEventListener: listen,
    getAnimations: () => [{playState: "running", pause() { cssPaused = true; }, play() { cssPaused = false; }}],
    querySelectorAll: () => [{pauseAnimations() { svgPaused = true; }, unpauseAnimations() { svgPaused = false; }}],
  };
  new Script(clockSource).runInNewContext({document, window, performance: {now: () => 0}});
  const send = (rate, source = parent) => listeners.message({source, data: {traceOnePreview: rate}});
  function animate() {
    frames++;
    window.requestAnimationFrame(animate);
  }
  window.requestAnimationFrame(animate);
  window.cancelAnimationFrame(window.requestAnimationFrame(() => assert.fail("Cancelled callback ran")));
  listeners.DOMContentLoaded();
  assert.deepEqual([frames, queue.size, cssPaused, svgPaused], [1, 0, true, true]);
  send(30, {});
  send(120);
  assert.equal(queue.size, 0, "Ignore messages from other frames and invalid rates");
  for (const rate of [30, 24]) {
    frames = 0;
    send(rate);
    assert(!cssPaused && !svgPaused);
    for (let i = 0; i < 120; i++) {
      assert.equal(queue.size, 1);
      const [key, tick] = queue.entries().next().value;
      queue.delete(key);
      tick(1000 * i / 120);
    }
    assert.equal(frames, rate);
    send(0);
    assert.equal(queue.size, 0);
    assert(cssPaused && svgPaused);
  }
}

assert.equal(new Set(originals.map(w => w.sha256)).size, originals.length);
const scripts = new Set(["'sha256-" + hash(clockSource, "base64") + "'"]);
for (const item of originals) {
  assert.equal(hash(item.source), item.sha256, item.id + " " + item.effort);
  assert(item.version && Number.isInteger(item.attempts) && item.attempts > 0);
  assert.match(item.source, /<svg\b/i);
  assert.match(item.source, /requestAnimationFrame|@keyframes|<animate/i);
  assert.doesNotMatch(item.source, /https?:\/\/(?!www\.w3\.org\/)|\/Users\/|\bfetch\s*\(|XMLHttpRequest|<iframe|<embed|<object|<foreignObject|\s(?:src|on\w+)\s*=|@import|\burl\((?!#)|\beval\(|postMessage|WebSocket|sendBeacon|<form\b/i);
  for (const [, script] of item.source.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/ig)) {
    const digest = hash(script.replace(/\r\n/g, "\n"), "base64");
    scripts.add("'sha256-" + digest + "'");
    new Script(script, {filename: item.id + "-" + item.effort + ".js"});
  }
}
assert.deepEqual(new Set(page.match(/'sha256-[A-Za-z0-9+/=]+'/g)), scripts);
for (const group of models) {
  const list = group.works;
  assert.equal(group.defaultWork.effort, group.client === "Codex" ? "high" : "low");
  assert.equal(list[0].effort, "low"); // Blinded pairs use the common baseline.
  const names = list.map(w => w.effort);
  assert.deepEqual(names, group.client === "Codex" ? levels : ["low"], group.name);
  for (const current of list) {
    const next = stepEffort(group, current, 1);
    assert.equal(stepEffort(group, next, -1), current);
    assert.equal(pickEffort(group, current.effort), current);
    if (list.length === 1) {
      assert.equal(pickEffort(group, current.effort, current), undefined);
    } else {
      assert.notEqual(pickEffort(group, current.effort, current), current);
      const remaining = new Set();
      let work = next;
      for (let i = 0; i < list.length - 1; i++) {
        assert.notEqual(work, current);
        remaining.add(work);
        work = stepEffort(group, work, 1, current);
      }
      assert.equal(remaining.size, list.length - 1);
      assert.equal(work, next);
    }
  }
}
const sample = gallery.variants[0];
for (const invalid of [sample, {...sample, id:"unregistered"}, {...sample, effort:"ultra"}]) {
  assert.throws(() => groupOriginals({...gallery, variants: [...gallery.variants, invalid]}));
}
console.log("Verified", originals.length, "originals from", models.length, "models. Missing", gallery.missing);
