const $ = id => document.getElementById(id);
const language = new URLSearchParams(location.search).get("lang") === "en" ? "en" : "zh";
const messages = {
  zh: {
    home: "模型识别", title: "鹈鹕测智", language: "EN", intro: "同一道题，看看不同模型怎么让鹈鹕骑起来。",
    replay: "同时重播", blind: "盲看一组", reveal: "揭晓型号", shuffle: "换一组", zoom: "放大作品",
    hidden: "隐藏型号", waiting: "揭晓后可下载原作", download: "下载原作", select: "选择模型",
    questionTitle: "生成原题", copy: "复制原题", done: "已复制", manual: "请手动复制", close: "关闭",
    hint: "可以留意脚蹼是否跟着踏板、车轮与地面是否同步。单个作品不能代表模型整体能力。",
    info: "每款展示一份原始 HTML，使用相同题面和 Low 档位。网页只缩放展示窗口。盲看会随机抽取两份不同的作品。",
    coverage: n => "已收录 " + n + " 款 · 查看说明", missing: "当前没有可核实原作的型号：",
    loadError: "作品加载失败，请刷新页面重试。",
  },
  en: {
    home: "Model check", title: "Pelican ride", language: "中文", intro: "One prompt. Two models. Watch how each pelican pedals.",
    replay: "Replay both", blind: "Blind pair", reveal: "Reveal models", shuffle: "Shuffle", zoom: "Enlarge",
    hidden: "Model hidden", waiting: "Reveal to download", download: "Save original", select: "Select a model",
    questionTitle: "Original prompt in Chinese", copy: "Copy prompt", done: "Copied", manual: "Select to copy", close: "Close",
    hint: "Watch the feet, pedals and wheel speed. A single animation cannot establish a model’s overall ability.",
    info: "One original HTML file per model, using the same Chinese prompt at Low. The viewer scales each viewport. Blind mode draws two different works at random.",
    coverage: n => n + " models · Details", missing: "No verified example available for ",
    loadError: "Unable to load the gallery. Refresh the page to try again.",
  },
};
const players = [];
let catalog, pair, blind = false;
const t = () => messages[languageNow];
let languageNow = language;
const childPolicy = '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data:; form-action \'none\'; base-uri \'none\'">';
function mount(frame, work, title) {
  frame.title = title;
  const html = work.source;
  // Preserve the source for download. Only the isolated display copy receives
  // the network-blocking policy. Each frame has a unique, opaque origin.
  const doctype = html.match(/^\s*<!doctype[^>]*>/i)?.[0] ?? "";
  frame.srcdoc = doctype + childPolicy + html.slice(doctype.length);
}
const size = new ResizeObserver(entries => {
  for (const entry of entries) {
    const frame = entry.target.querySelector("iframe");
    frame.style.transform = "scale(" + entry.contentRect.width / 960 + ")";
  }
});
function render(i, reload = false) {
  const el = players[i];
  const work = catalog.items[pair[i]];
  const name = blind ? t().hidden : work.name;
  const side = i ? "B" : "A";
  el.querySelector(".select-shell").hidden = blind;
  const select = el.querySelector("select");
  select.value = work.id;
  select.setAttribute("aria-label", t().select + " " + side);
  for (const option of select.options) option.disabled = option.value === catalog.items[pair[1-i]].id;
  const label = el.querySelector(".hidden-name");
  label.hidden = !blind;
  label.textContent = t().hidden;
  const zoom = el.querySelector(".zoom");
  zoom.title = t().zoom + " " + side;
  zoom.setAttribute("aria-label", zoom.title);
  el.querySelector(".source").textContent = blind ? t().waiting : work.client + " · HTML / SVG";
  const link = el.querySelector(".download");
  link.hidden = blind;
  link.textContent = t().download;
  const frame = el.querySelector("iframe");
  frame.title = side + " · " + name;
  if (reload) mount(frame, work, frame.title);
}
function update(reload = false) {
  for (const i of [0, 1]) render(i, reload);
  $("blind").setAttribute("aria-pressed", String(blind));
  $("blindText").textContent = blind ? t().reveal : t().blind;
}
function swapPair() {
  const n = catalog.items.length;
  const draw = () => Math.floor(Math.random() * n);
  let a, b;
  do { a = draw(); b = draw(); }
  while (a === b || (n > 2 && pair.includes(a) && pair.includes(b)));
  pair = [a, b];
  update(true);
}
function player(i) {
  const el = $("card").content.firstElementChild.cloneNode(true);
  el.querySelector(".letter").textContent = i ? "B" : "A";
  const select = el.querySelector("select");
  for (const item of catalog.items) select.add(new Option(item.name, item.id));
  select.addEventListener("change", () => {
    pair[i] = select.selectedIndex;
    render(i, true);
    render(1-i);
  });
  el.querySelector(".zoom").addEventListener("click", () => {
    const title = el.querySelector("iframe").title;
    $("largeTitle").textContent = title;
    $("viewer").showModal();
    mount($("viewer").querySelector("iframe"), catalog.items[pair[i]], title);
  });
  el.querySelector(".download").addEventListener("click", () => {
    if (blind) return;
    const work = catalog.items[pair[i]];
    const a = document.createElement("a");
    a.download = work.id + "-pelican.html";
    a.href = URL.createObjectURL(new Blob([work.source], {type: "text/html;charset=utf-8"}));
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  });
  $("stages").append(el);
  size.observe(el.querySelector(".canvas"));
  return el;
}
function translate() {
  document.documentElement.lang = languageNow === "zh" ? "zh-CN" : "en";
  document.title = t().title + " · TraceOne";
  for (const id of ["home", "language", "title", "intro", "questionTitle", "copy", "close", "info", "hint"]) {
    $(id).textContent = t()[id];
  }
  $("here").textContent = t().title;
  $("home").href = languageNow === "zh" ? "./" : "./?lang=en";
  $("here").href = languageNow === "zh" ? "./pelican.html" : "./pelican.html?lang=en";
  $("replayText").textContent = t().replay;
  $("shuffleText").textContent = t().shuffle;
  if (catalog) {
    $("coverage").textContent = t().coverage(catalog.items.length);
    $("missing").textContent = catalog.missing.length ? t().missing + catalog.missing.join(" · ") : "";
    update();
  }
}
$("language").addEventListener("click", () => {
  languageNow = languageNow === "zh" ? "en" : "zh";
  translate();
});
$("close").onclick = () => $("viewer").close();
$("viewer").addEventListener("close", () => $("viewer").querySelector("iframe").removeAttribute("srcdoc"));
$("replay").onclick = () => update(true);
$("blind").onclick = () => {
  blind = !blind;
  if (blind) swapPair(); else update();
};
$("shuffle").onclick = swapPair;
$("copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(catalog.prompt);
    $("copy").textContent = t().done;
  } catch {
    const range = document.createRange();
    range.selectNodeContents($("question"));
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    $("copy").textContent = t().manual;
  }
  setTimeout(() => { $("copy").textContent = t().copy; }, 2000);
};

translate();
try {
  const response = await fetch("./pelicans.json");
  if (!response.ok) throw new Error("Missing gallery");
  catalog = await response.json();
  const gemini = catalog.items.findIndex(work => work.client === "Antigravity");
  pair = [0, gemini > 0 ? gemini : 1];
  players.push(player(0), player(1));
  $("question").textContent = catalog.prompt;
  $("status").hidden = true;
  size.observe($("viewer").querySelector(".canvas"));
  translate();
  update(true);
  for (const id of ["copy", "blind", "shuffle", "replay"]) $(id).disabled = false;
} catch (err) {
  $("status").textContent = t().loadError;
  console.error(err);
}
