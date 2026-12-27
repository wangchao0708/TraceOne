import { EFFORTS, groupOriginals, stepEffort, pickEffort } from "./pelican-models.js";
import { clockSource } from "./pelican-preview.js";

const $ = id => document.getElementById(id);
const copy = {
  zh: {
    homeLabel: "返回模型识别", here: "鹈鹕测智", language: "EN", title: "鹈鹕测智", edition: "TRACEONE　/　SVG 画廊",
    intro: "同一道题，看看谁的鹈鹕骑得最自然。", compareTitle: "双屏对照",
    prev: "上一款", next: "下一款", restart: "重播", save: "下载原作", back: "全部作品",
    replayText: "同时重播", blind: "盲看一组", reveal: "揭晓型号", shuffleText: "换一组",
    hidden: "隐藏型号", waiting: "揭晓后可下载原作", select: "选择模型", zoom: "放大查看",
    questionTitle: "生成原题", copy: "复制原题", done: "已复制", manual: "请手动复制", close: "关闭",
    hint: "留意脚蹼与踏板、车轮与路面是否同步。单份动画无法代表模型的整体能力。",
    info: "同一道中文题，每个档位展示一份原始 HTML。推理强度是生成时请求的设置。盲看从两款不同模型各抽取一份 Low 原作，揭晓前隐藏型号与档位。",
    missing: "暂无原作的型号：", pending: "待补录", absent: "暂无原作", effort: "推理强度",
    lower: "上一个推理档位", higher: "下一个推理档位", show: "播放预览", hide: "暂停预览",
    retry: "加载失败，请重试", loading: "正在载入动画…",
    coverage: (n, total) => n + " 款模型 · " + total + " 份原作 · 查看说明",
    count: (n, total) => n + " / " + total + " 款已收录",
    loadError: "作品加载失败，请刷新页面重试。",
  },
  en: {
    homeLabel: "Back to model check", here: "Pelican ride", language: "中文", title: "Pelican ride", edition: "TRACEONE　/　SVG GALLERY",
    intro: "One prompt. Whose pelican pedals best?", compareTitle: "Side by side",
    prev: "Previous", next: "Next", restart: "Replay", save: "Download", back: "All works",
    replayText: "Replay both", blind: "Blind pair", reveal: "Reveal models", shuffleText: "Shuffle",
    hidden: "Model hidden", waiting: "Reveal to download", select: "Select a model", zoom: "Enlarge",
    questionTitle: "Original prompt in Chinese", copy: "Copy prompt", done: "Copied", manual: "Select to copy", close: "Close",
    hint: "Watch the feet, pedals and wheels. A single animation cannot establish a model’s overall ability.",
    info: "One Chinese prompt, one original HTML file per setting. Effort is the requested setting. Blind mode picks two different models at Low and hides their names and efforts until reveal.",
    missing: "No original available for ", pending: "Pending", absent: "Unavailable", effort: "Reasoning effort",
    lower: "Previous effort", higher: "Next effort", show: "Play previews", hide: "Pause previews",
    retry: "Failed to load. Retry", loading: "Loading animation…",
    coverage: (n, total) => n + " models · " + total + " originals · Details",
    count: (n, total) => n + " / " + total + " available",
    loadError: "Unable to load artwork. Refresh the page to try again.",
  },
};
let language = new URL(location.href).searchParams.get("lang") === "en" ? "en" : "zh";
const t = () => copy[language];
let catalog, groups, expanded, comparing = false, blind = false;
let paused = matchMedia("(prefers-reduced-motion: reduce)").matches;
const cards = [], players = [];
const viewer = $("viewer");
const childPolicy = '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data:; form-action \'none\'; base-uri \'none\'">';

// The first response includes only default SVGs and a compact index of the other efforts.
async function readAsset(file) {
  const response = await fetch("./" + file);
  if (!response.ok) throw Error("Missing " + file);
  return response.json();
}
let originals;
function sourceFor(work) {
  if (work.source) return work.source;
  originals ??= readAsset("pelicans.json").then(data =>
    new Map([...data.items, ...data.variants].map(item => [item.sha256, item.source]))
  ).catch(error => { originals = null; throw error; });
  return originals.then(sources => {
    const html = sources.get(work.sha256);
    if (!html) throw Error("Unknown original");
    return html;
  });
}
const pending = new WeakMap();
function release(frame) {
  pending.delete(frame);
  frame.onload = null;
  frame.removeAttribute("srcdoc");
  frame.removeAttribute("title");
  frame.parentElement?.removeAttribute("data-message");
  frame.classList.remove("ready");
}
async function mount(frame, work, title, card = null) {
  const ticket = {};
  release(frame);
  pending.set(frame, ticket);
  frame.parentElement.dataset.message = t().loading;
  let html;
  try {
    html = await sourceFor(work);
  } catch {
    if (pending.get(frame) !== ticket) return;
    frame.parentElement.dataset.message = t().retry;
    return;
  }
  if (!frame.isConnected || pending.get(frame) !== ticket) return;
  frame.onload = () => {
    if (pending.get(frame) !== ticket) return;
    frame.classList.add("ready");
    frame.parentElement.removeAttribute("data-message");
    if (card) {
      card.rate = null;
      syncClock(card);
    }
  };
  frame.title = title;
  // Only the sandboxed thumbnail gets the clock. No model code runs in the host page.
  const doctype = html.match(/^\s*<!doctype[^>]*>/i)?.[0] ?? "";
  const clock = card ? "<script>" + clockSource + "<\/script>" : "";
  frame.srcdoc = doctype + childPolicy + clock + html.slice(doctype.length);
}
async function download(work) {
  let source;
  try { source = await sourceFor(work); }
  catch { window.alert(t().retry); return; }
  const link = document.createElement("a");
  link.download = [work.id, work.effort, "pelican.html"].join("-");
  link.href = URL.createObjectURL(new Blob([source], {type: "text/html;charset=utf-8"}));
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
// The 16:11 viewport must accommodate full-page works with a 760px minimum height.
const frameWidth = 1152;
document.documentElement.style.setProperty("--frame-width", frameWidth + "px");
const sizing = new ResizeObserver(entries => {
  for (const {target, contentRect} of entries) {
    if (contentRect.width) target.style.setProperty("--scale", String(contentRect.width / frameWidth));
  }
});

// The tile, enlarged view and comparison share the same selection for a given view.
function strength(root, state, other = null) {
  const box = root.querySelector(".strength");
  if (!box.querySelector(".switcher")) box.replaceChildren($("effort").content.cloneNode(true));
  const {group, work} = state;
  const available = group.works.filter(w => w !== other);
  box.querySelector(".effort-label").textContent = t().effort;
  box.querySelector(".level").textContent = EFFORTS[work.effort];
  box.classList.toggle("single", available.length === 1);
  for (const [name, delta] of [["lower", -1], ["higher", 1]]) {
    const button = box.querySelector("." + name);
    button.hidden = available.length < 2;
    button.setAttribute("aria-label", group.name + " · " + t()[name]);
    button.onclick = () => {
      state.work = stepEffort(group, state.work, delta, other);
      if (comparing) updatePair(state);
      else renderCard(state);
      if (viewer.open) renderViewer();
    };
  }
}
const label = ({group, work}) => group.name + " · " + EFFORTS[work.effort];
const concealed = () => comparing && blind;
function renderViewer() {
  const {group, work} = expanded;
  const hide = concealed();
  $("largeTitle").textContent = hide ? t().hidden : group.name;
  $("origin").textContent = hide ? "" : group.client;
  viewer.querySelector(".strength").hidden = hide;
  if (!hide) strength(viewer, expanded, comparing ? players.find(p => p !== expanded).work : null);
  $("prev").hidden = $("next").hidden = comparing;
  $("save").hidden = hide;
  mount(viewer.querySelector("iframe"), work, hide ? t().hidden : label(expanded));
}
function openViewer(state) {
  expanded = state;
  viewer.showModal();
  updateCards();
  if (comparing) releasePair();
  renderViewer();
}
function moveViewer(delta) {
  if (comparing) return;
  expanded = cards[(cards.indexOf(expanded) + delta + cards.length) % cards.length];
  renderViewer();
}
$("prev").onclick = () => moveViewer(-1);
$("next").onclick = () => moveViewer(1);
$("restart").onclick = renderViewer;
$("save").onclick = () => { if (!concealed()) download(expanded.work); };
viewer.addEventListener("keydown", event => {
  if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
  event.preventDefault();
  const direction = event.key === "ArrowLeft" ? -1 : 1;
  if (event.target.closest(".strength")) {
    viewer.querySelector(direction < 0 ? ".lower" : ".higher").click();
  } else moveViewer(direction);
});
$("close").onclick = () => viewer.close();
viewer.addEventListener("click", e => {
  if (e.target !== viewer) return;
  const r = viewer.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) viewer.close();
});
viewer.addEventListener("close", () => {
  release(viewer.querySelector("iframe"));
  if (comparing && !document.hidden) updatePair("both");
  updateCards();
});

// Load at most one new document per paint. Keep nearby cards warm so reversing
// a scroll or closing the viewer does not rebuild every SVG and restart its script.
let scrolling = false, settle = 0, build = 0, visibleRate = 30;
const pendingCards = new Set();
function blocked() { return comparing || viewer.open || document.hidden; }
function syncClock(card) {
  const {frame} = card;
  if (!frame?.classList.contains("ready")) return;
  const rate = card.visible && !blocked() && !paused && !scrolling ? visibleRate : 0;
  if (card.rate === rate) return;
  card.rate = rate;
  // Opaque sandbox origins require "*". Send only a numeric playback rate.
  frame.contentWindow.postMessage({traceOnePreview: rate}, "*");
}
function drawCard(card) {
  if (card.current === card.work) return;
  if (!card.frame) {
    card.frame = $("card").content.querySelector("iframe").cloneNode();
    card.frame.tabIndex = -1;
    card.frame.setAttribute("aria-hidden", "true");
    card.box.append(card.frame);
  }
  card.current = card.work;
  mount(card.frame, card.work, label(card), card);
}
function drain() {
  build = 0;
  if (blocked()) return;
  const card = [...pendingCards].find(item => item.visible) ?? pendingCards.values().next().value;
  if (!card) return;
  pendingCards.delete(card);
  if (card.near || card.visible) drawCard(card);
  if (pendingCards.size) build = requestAnimationFrame(drain);
}
function updateCards() {
  visibleRate = cards.filter(c => c.visible).length > 3 ? 24 : 30;
  for (const card of cards) {
    syncClock(card);
    if (card.near || card.visible) {
      if (card.current !== card.work) pendingCards.add(card);
    } else {
      pendingCards.delete(card);
    }
  }
  if (pendingCards.size && !build && !blocked()) build = requestAnimationFrame(drain);
}
const lookup = new WeakMap();
const nearViewport = new IntersectionObserver(entries => {
  for (const entry of entries) {
    const card = lookup.get(entry.target);
    card.near = entry.isIntersecting;
    clearTimeout(card.recycle);
    if (!card.near) card.recycle = setTimeout(() => {
      if (card.near || card.visible || !card.frame) return;
      release(card.frame);
      card.frame.remove();
      card.frame = card.current = null;
    }, 550);
  }
  updateCards();
}, {rootMargin: "180px 0px"});
const inView = new IntersectionObserver(entries => {
  for (const entry of entries) lookup.get(entry.target).visible = entry.intersectionRatio >= 0.08;
  updateCards();
}, {rootMargin:"-138px 0px 0px", threshold:0.08});
window.addEventListener("scroll", () => {
  if (!scrolling) {
    scrolling = true;
    updateCards();
  }
  clearTimeout(settle);
  settle = setTimeout(() => { scrolling = false; updateCards(); }, 100);
}, {passive:true});
function releasePair() {
  for (const p of players) release(p.el.querySelector("iframe"));
}
document.addEventListener("visibilitychange", () => {
  updateCards();
  if (document.hidden) {
    if (viewer.open) release(viewer.querySelector("iframe"));
    if (comparing) releasePair();
  } else if (viewer.open) renderViewer();
  else if (comparing) updatePair("both");
});
function renderCard(state) {
  state.el.querySelector(".open-work").setAttribute("aria-label", t().zoom + " " + label(state));
  strength(state.el, state);
  if (state.frame && state.current !== state.work) {
    if (blocked()) pendingCards.add(state);
    else drawCard(state);
  }
}
function newCard(group) {
  const el = $("tile").content.firstElementChild.cloneNode(true);
  const box = el.querySelector(".canvas");
  const state = {el, box, group, work: group.defaultWork, visible:false, near:false};
  cards.push(state);
  lookup.set(box, state);
  const open = el.querySelector(".open-work");
  open.querySelector("span").textContent = group.name;
  open.onclick = () => openViewer(state);
  sizing.observe(box);
  nearViewport.observe(box);
  inView.observe(box);
  return el;
}
function addMissing(name) {
  const el = document.createElement("article");
  el.className = "tile absent";
  const box = document.createElement("div");
  box.className = "canvas";
  const status = document.createElement("span");
  status.dataset.message = name.includes("Carbon") ? "pending" : "absent";
  box.append(status);
  const caption = document.createElement("h3");
  caption.textContent = name;
  el.append(box, caption);
  $("gemini").querySelector(".tiles").append(el);
}
function motion() {
  $("motionText").textContent = paused ? t().show : t().hide;
  $("motion").querySelector("path").setAttribute("d", paused ? "M7 4l12 8-12 8z" : "M8 5v14M16 5v14");
  $("motion").setAttribute("aria-pressed", String(paused));
  updateCards();
}
$("motion").onclick = () => { paused = !paused; motion(); };

// A comparison may use two efforts of one model, never the very same original twice.
function renderPlayer(state, other, reload) {
  const {el, group, work, side} = state;
  const select = el.querySelector("select");
  el.querySelector(".select-shell").hidden = blind;
  select.setAttribute("aria-label", t().select + " " + side);
  select.value = group.id;
  for (const [i, option] of Array.from(select.options).entries()) {
    option.disabled = !pickEffort(groups[i], work.effort, other.work);
  }
  const hidden = el.querySelector(".hidden-name");
  hidden.hidden = !blind;
  hidden.textContent = t().hidden;
  const zoom = el.querySelector(".zoom");
  zoom.setAttribute("aria-label", t().zoom + " " + side);
  const caption = el.querySelector(".strength");
  if (blind) caption.replaceChildren(t().waiting);
  else strength(el, state, other.work);
  const link = el.querySelector(".download");
  link.hidden = blind;
  link.textContent = t().save;
  const frame = el.querySelector("iframe");
  frame.title = side + " · " + (blind ? t().hidden : label(state));
  if (reload && comparing && !viewer.open && !document.hidden) mount(frame, work, frame.title);
}
function updatePair(changed = null) {
  players.forEach((state, i) => renderPlayer(state, players[1-i], changed === state || changed === "both"));
  $("blind").setAttribute("aria-pressed", String(blind));
  $("blindText").textContent = blind ? t().reveal : t().blind;
}
function player(i, group) {
  const el = $("card").content.firstElementChild.cloneNode(true);
  const state = {el, group, work: group.defaultWork, side: i ? "B" : "A"};
  el.querySelector(".letter").textContent = state.side;
  const select = el.querySelector("select");
  for (const model of groups) select.add(new Option(model.name, model.id));
  select.onchange = () => {
    state.group = groups[select.selectedIndex];
    state.work = pickEffort(state.group, state.group.defaultWork.effort, players[1-i].work);
    updatePair(state);
  };
  el.querySelector(".zoom").onclick = () => openViewer(state);
  el.querySelector(".download").onclick = () => { if (!blind) download(state.work); };
  $("stages").append(el);
  sizing.observe(el.querySelector(".canvas"));
  players.push(state);
}
function shuffle() {
  const draw = () => groups[Math.floor(Math.random() * groups.length)];
  let a, b;
  const current = players.map(p => p.group);
  do { a = draw(); b = draw(); }
  while (a === b || (groups.length > 2 && current.includes(a) && current.includes(b)));
  players.forEach((p, i) => { p.group = i ? b : a; p.work = blind ? p.group.works[0] : p.group.defaultWork; });
  updatePair("both");
}
$("blind").onclick = () => { blind = !blind; if (blind) shuffle(); else updatePair(); };
$("shuffle").onclick = shuffle;
$("replay").onclick = () => updatePair("both");

function route() {
  if (!catalog) return;
  // Back/forward navigation should not leave a fullscreen work covering another view.
  if (viewer.open) viewer.close();
  const wasComparing = comparing;
  comparing = location.hash === "#compare";
  $("gallery").hidden = $("wall").hidden = comparing;
  $("compare").hidden = !comparing;
  if (comparing) updatePair("both");
  else if (wasComparing) releasePair();
  updateCards();
  const section = location.hash.slice(1);
  if (["codex", "gemini", "compare", "gallery"].includes(section)) $(section).scrollIntoView();
}
window.addEventListener("hashchange", route);
for (const [id, target] of [["copy", "question"], ["copyOriginal", "original"]]) {
  $(id).onclick = async () => {
    try {
      await navigator.clipboard.writeText($(target).textContent);
      $(id).textContent = t().done;
    } catch {
      const range = document.createRange();
      range.selectNodeContents($(target));
      window.getSelection().removeAllRanges();
      window.getSelection().addRange(range);
      $(id).textContent = t().manual;
    }
    setTimeout(() => { $(id).textContent = t().copy; }, 1800);
  };
}
function translate() {
  document.documentElement.lang = language === "zh" ? "zh-CN" : "en";
  document.title = t().title + " · TraceOne";
  for (const id of [
    "homeLabel", "here", "language", "title", "edition", "intro", "compareTitle",
    "prev", "next", "restart", "save", "back", "replayText", "shuffleText",
    "questionTitle", "copy", "close", "hint", "info",
  ]) $(id).textContent = t()[id];
  $("copyOriginal").textContent = t().copy;
  $("brand").href = $("home").href = language === "zh" ? "./" : "./?lang=en";
  motion();
  if (!catalog) return;
  for (const id of ["codex", "gemini"]) {
    const count = $(id).querySelectorAll(".open-work").length;
    const total = $(id).querySelectorAll(".tile").length;
    $(id + "Count").textContent = total;
    $(id).querySelector("header span").textContent = t().count(count, total);
  }
  document.querySelectorAll(".absent [data-message]").forEach(el => { el.textContent = t()[el.dataset.message]; });
  cards.forEach(renderCard);
  $("coverage").textContent = t().coverage(groups.length, groups.reduce((n, g) => n + g.works.length, 0));
  $("missing").textContent = catalog.missing.length ? t().missing + catalog.missing.join(" · ") : "";
  updatePair();
}
$("language").onclick = () => {
  language = language === "zh" ? "en" : "zh";
  const url = new URL(location.href);
  url.searchParams.set("lang", language);
  history.replaceState(null, "", url);
  translate();
};
translate();
try {
  catalog = await readAsset("pelican-wall.json");
  groups = groupOriginals(catalog);
  for (const group of groups) {
    const family = group.client === "Codex" ? "codex" : "gemini";
    $(family).querySelector(".tiles").append(newCard(group));
  }
  for (const name of catalog.missing) addMissing(name);
  player(0, groups[0]);
  player(1, groups.find(g => g.client === "Antigravity") ?? groups[1]);
  $("question").textContent = catalog.prompt;
  $("status").hidden = true;
  sizing.observe(viewer.querySelector(".canvas"));
  translate();
  route();
  for (const id of ["copy", "blind", "shuffle", "replay"]) $(id).disabled = false;
} catch (err) {
  $("status").textContent = t().loadError;
  console.error(err);
}
