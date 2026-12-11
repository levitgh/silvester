import { CONFIG } from "./config.js?v=3";
import { createStore } from "./store.js?v=3";
import { CATEGORIES, catById, resolveItem, fuzzy, stemOf } from "./matcher.js?v=3";
import { buildShoppingList, AISLES, euro, packLabel, toCSV, toText } from "./shopping.js?v=3";

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nameKey = (n) => n.trim().replace(/\s+/g, " ").toLowerCase().replace(/[.#$\[\]\/]/g, "_");

const state = {
  data: { users: {}, entries: {}, bring: {}, overrides: {} },
  brings: [],
  shopOpen: false,
  me: null, // { key, name }
  clusters: [],
  cat: "raclette",
  catManual: false,
  filter: "all",
  openId: null,
};
const positions = {}; // Bubble-Positionen pro Kategorie merken (für sanfte Updates)
let store;

// ================= Start =================
async function init() {
  $("#loginLocation").textContent = CONFIG.location;
  $("#heroLocation").textContent = CONFIG.location;
  $("#address span").textContent = CONFIG.address;
  $("#address").href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(CONFIG.mapsQuery);
  document.title = CONFIG.title + " 🎆";
  startSky();
  startCountdown();
  buildCatPicker();
  buildFilter();
  bindUI();

  try {
    store = await createStore(CONFIG.databaseURL, (data) => {
      state.data = data;
      refresh();
    });
  } catch (e) {
    console.error(e);
    $("#loading").innerHTML = `<div class="card login-card"><h2>Verbindung fehlgeschlagen 😕</h2><p class="muted">Die Datenbank ist gerade nicht erreichbar. Lad die Seite gleich nochmal.</p></div>`;
    return;
  }
  const pill = $("#modePill");
  pill.className = "pill " + store.mode;
  pill.textContent = store.mode === "live" ? "live" : "Demo – nur in diesem Browser";
  $("#loading").hidden = true;

  const saved = localStorage.getItem("silvester-me");
  if (saved && state.data.users[saved]) login(saved);
  else showLogin();
}

// ================= Login =================
function showLogin() {
  $("#app").hidden = true;
  $("#polaroid").hidden = true;
  $("#login").hidden = false;
  setTimeout(() => $("#loginName").focus(), 50);
}

function login(key) {
  state.me = { key, name: state.data.users[key]?.name || key };
  localStorage.setItem("silvester-me", key);
  $("#meName").textContent = state.me.name;
  $("#login").hidden = true;
  $("#app").hidden = false;
  $("#polaroid").hidden = false;
  refresh();
}

// ================= Daten -> Bubbles =================
function buildClusters(entries) {
  const list = Object.entries(entries).map(([id, e]) => ({ id, ...e })).filter((e) => e.text && e.nameKey);
  list.sort((a, b) => (a.ts || 0) - (b.ts || 0));
  const map = new Map();
  for (const e of list) {
    const { stem, canon } = resolveItem(e.text);
    if (!stem) continue;
    let id;
    if (canon) id = "c:" + canon.id;
    else {
      let best = null, bd = Infinity;
      for (const c of map.values()) {
        if (c.canon) continue;
        const d = fuzzy(stem, c.stem);
        if (d < bd) { bd = d; best = c; }
      }
      id = best ? best.id : "u:" + stem;
    }
    if (!map.has(id)) map.set(id, { id, stem, canon, entries: [], spellings: {}, cats: {} });
    const c = map.get(id);
    c.entries.push(e);
    const sp = e.text.trim();
    c.spellings[sp] = (c.spellings[sp] || 0) + 1;
    c.cats[e.cat] = (c.cats[e.cat] || 0) + 1;
  }
  return [...map.values()].map((c) => {
    const people = new Map();
    c.entries.forEach((e) => { if (!people.has(e.nameKey)) people.set(e.nameKey, e.name); });
    const topSpelling = Object.entries(c.spellings).sort((a, b) => b[1] - a[1])[0][0];
    const label = c.canon ? c.canon.label : topSpelling.charAt(0).toUpperCase() + topSpelling.slice(1);
    const cat = c.canon ? c.canon.cat : Object.entries(c.cats).sort((a, b) => b[1] - a[1])[0][0];
    return {
      id: c.id, stem: c.stem, label, cat: catById[cat] ? cat : "sonstiges",
      count: people.size, people: [...people.entries()].map(([key, name]) => ({ key, name })),
      entries: c.entries, spellings: Object.keys(c.spellings),
    };
  });
}

function findCluster(text) {
  const { stem, canon } = resolveItem(text);
  if (!stem) return null;
  if (canon) return state.clusters.find((c) => c.id === "c:" + canon.id) || { virtual: true, label: canon.label, cat: canon.cat };
  let best = null, bd = Infinity;
  for (const c of state.clusters) {
    if (c.id.startsWith("c:")) continue;
    const d = fuzzy(stem, c.stem);
    if (d < bd) { bd = d; best = c; }
  }
  return best;
}

// "2 Flaschen Sekt" -> "Sekt"
const stripQty = (t) => String(t).trim()
  .replace(/^(ca\.?\s*)?\d+([.,]\d+)?\s*(x|×)?\s*/i, "")
  .replace(/^(ein|eine|einen|zwei|drei|vier|fünf|paar|ein paar)\s+/i, "")
  .replace(/^(flaschen?|packungen?|packs?|pck\.?|tüten?|kisten?|kasten|kästen|dosen?|gläser|glas|kg|g|l|liter|stück|stk\.?|beutel|becher|tafeln?|netze?|bund)\s+/i, "");

function bringClusterId(text) {
  const c = findCluster(stripQty(text)) || findCluster(text);
  return c && !c.virtual ? c.id : null;
}
const bringersOf = (id) => state.brings.filter((b) => b.clusterId === id);

const isMine = (c) => state.me && c.people.some((p) => p.key === state.me.key);

// ================= Render =================
function refresh() {
  state.clusters = buildClusters(state.data.entries);
  state.brings = Object.entries(state.data.bring || {})
    .map(([id, b]) => ({ id, ...b }))
    .filter((b) => b.text && b.nameKey)
    .sort((a, b) => (a.ts || 0) - (b.ts || 0))
    .map((b) => ({ ...b, clusterId: bringClusterId(b.text) }));
  if (!state.me) return;
  renderBoards();
  renderLists();
  renderBring();
  renderShop();
  updateDetected();
  if (state.openId) openSheet(state.openId, true);
}

function renderBoards() {
  const wrap = $("#boards");
  const cats = state.filter === "all" ? CATEGORIES : CATEGORIES.filter((c) => c.id === state.filter);
  // Abschnitte anlegen/aktualisieren
  wrap.querySelectorAll(".board").forEach((el) => { if (!cats.some((c) => c.id === el.dataset.cat)) el.remove(); });
  cats.forEach((cat, i) => {
    let el = wrap.querySelector(`.board[data-cat="${cat.id}"]`);
    if (!el) {
      el = document.createElement("section");
      el.className = "card board";
      el.dataset.cat = cat.id;
      el.innerHTML = `<div class="board-head"><h2>${cat.emoji} ${cat.label}</h2><span class="meta"></span></div><svg></svg><div class="empty" hidden></div>`;
    }
    wrap.appendChild(el); // Reihenfolge
    const items = state.clusters.filter((c) => c.cat === cat.id);
    const votes = items.reduce((s, c) => s + c.count, 0);
    el.querySelector(".meta").textContent = items.length ? `${items.length} ${items.length === 1 ? "Sache" : "Sachen"} · ${votes} ${votes === 1 ? "Stimme" : "Stimmen"}` : "";
    const empty = el.querySelector(".empty");
    empty.hidden = items.length > 0;
    empty.textContent = "Noch leer – trag als Erste*r was ein!";
    drawBubbles(el.querySelector("svg"), items, cat);
  });
}

function drawBubbles(svgEl, items, cat) {
  const svg = d3.select(svgEl);
  const W = svgEl.parentElement.clientWidth - 24;
  if (!items.length) { svg.attr("height", 0).selectAll("*").remove(); return; }
  const n = items.length;
  const H = Math.max(200, Math.min(W * (W < 600 ? 1.05 : 0.6), 120 + n * 55));
  const total = items.reduce((s, c) => s + c.count, 0);
  let k = Math.sqrt((0.5 * W * H) / (Math.PI * total));
  const maxR = Math.min(W, H) / 2.15;
  const rOf = (c) => Math.max(26, Math.min(maxR, k * Math.sqrt(c.count)));

  const prev = positions[cat.id] || {};
  const nodes = items.map((c) => {
    const p = prev[c.id];
    return { c, id: c.id, r: rOf(c), x: p ? p.x * W : W / 2 + (Math.random() - 0.5) * 40, y: p ? p.y * H : H / 2 + (Math.random() - 0.5) * 40 };
  });
  const sim = d3.forceSimulation(nodes)
    .force("x", d3.forceX(W / 2).strength(0.06))
    .force("y", d3.forceY(H / 2).strength(0.09))
    .force("collide", d3.forceCollide((d) => d.r + 4).strength(1).iterations(3))
    .stop();
  for (let i = 0; i < 260; i++) {
    sim.tick();
    nodes.forEach((d) => {
      d.x = Math.max(d.r + 2, Math.min(W - d.r - 2, d.x));
      d.y = Math.max(d.r + 2, Math.min(H - d.r - 2, d.y));
    });
  }
  positions[cat.id] = Object.fromEntries(nodes.map((d) => [d.id, { x: d.x / W, y: d.y / H }]));

  svg.attr("viewBox", `0 0 ${W} ${H}`).attr("height", H);
  let defs = svg.select("defs");
  if (defs.empty()) {
    defs = svg.append("defs");
    const g = defs.append("radialGradient").attr("id", "g-" + cat.id).attr("cx", "35%").attr("cy", "30%").attr("r", "75%");
    g.append("stop").attr("offset", "0%").attr("stop-color", d3.color(cat.color).brighter(0.7));
    g.append("stop").attr("offset", "100%").attr("stop-color", cat.color);
  }

  const t = svg.transition().duration(650).ease(d3.easeBackOut.overshoot(1.1));
  const sel = svg.selectAll("g.node").data(nodes, (d) => d.id);
  sel.exit().transition(t).attr("transform", (d) => `translate(${d.x},${d.y}) scale(0)`).remove();
  const enter = sel.enter().append("g").attr("class", "node")
    .attr("transform", (d) => `translate(${d.x},${d.y}) scale(0)`)
    .attr("tabindex", 0).attr("role", "button")
    .on("click", (_, d) => openSheet(d.id))
    .on("keydown", (ev, d) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); openSheet(d.id); } });
  enter.append("circle").attr("class", "ball").attr("fill", `url(#g-${cat.id})`);
  enter.append("circle").attr("class", "mine-ring");
  enter.append("text").attr("class", "lbl");
  enter.append("text").attr("class", "cnt");
  enter.append("text").attr("class", "bring-badge");

  const all = enter.merge(sel);
  all.attr("aria-label", (d) => `${d.c.label}: ${d.c.count} ${d.c.count === 1 ? "Person" : "Personen"}`);
  all.transition(t).attr("transform", (d) => `translate(${d.x},${d.y}) scale(1)`);
  all.select("circle.ball").transition(t).attr("r", (d) => d.r);
  all.select("circle.mine-ring").attr("opacity", (d) => (isMine(d.c) ? 0.9 : 0)).transition(t).attr("r", (d) => d.r - 5);
  all.select("text.lbl").each(function (d) {
    const fs = Math.max(11, Math.min(24, d.r / 3.3));
    const maxChars = Math.max(3, Math.floor((d.r * 1.7) / (fs * 0.56)));
    const txt = d.c.label.length > maxChars ? d.c.label.slice(0, maxChars - 1) + "…" : d.c.label;
    d3.select(this).text(txt).attr("font-size", fs).attr("y", -d.r * 0.22);
  });
  all.select("text.bring-badge").text((d) => (bringersOf(d.id).length ? "🎒" : "")).attr("y", (d) => -d.r * 0.62).attr("font-size", (d) => Math.max(12, d.r / 4));
  all.select("text.cnt").each(function (d) {
    const fs = Math.max(14, Math.min(54, d.r / 1.9));
    d3.select(this).text(d.c.count).attr("font-size", fs).attr("y", d.r * 0.3);
  });
}

function renderLists() {
  const mine = Object.entries(state.data.entries)
    .filter(([, e]) => e.nameKey === state.me.key)
    .sort((a, b) => (a[1].ts || 0) - (b[1].ts || 0));
  $("#mineCount").textContent = mine.length;
  $("#mine").innerHTML = mine.length
    ? mine.map(([id, e]) => {
        const cl = state.clusters.find((c) => c.entries.some((x) => x.id === id));
        const cat = catById[cl?.cat || e.cat] || catById.sonstiges;
        return `<li><span class="dot" style="background:${cat.color}"></span><span class="t">${esc(e.text)}</span><button data-del="${id}" aria-label="Entfernen">✕</button></li>`;
      }).join("")
    : `<li class="muted">Noch nichts eingetragen.</li>`;

  const users = Object.entries(state.data.users).sort((a, b) => (a[1].ts || 0) - (b[1].ts || 0));
  $("#guestCount").textContent = users.length;
  $("#guests").innerHTML = users.map(([k, u]) => `<span class="chip ${k === state.me.key ? "me" : ""}">${esc(u.name)}</span>`).join("");
}

// ================= Eingabe =================
function buildCatPicker() {
  $("#catPicker").innerHTML = CATEGORIES.map(
    (c) => `<button type="button" class="cat" role="radio" data-cat="${c.id}" style="--c:${c.color}" aria-checked="${c.id === state.cat}">${c.emoji} ${c.label}</button>`
  ).join("");
}
function setCat(id) {
  state.cat = id;
  document.querySelectorAll("#catPicker .cat").forEach((b) => b.setAttribute("aria-checked", b.dataset.cat === id));
}
function buildFilter() {
  const opts = [{ id: "all", label: "Alles", emoji: "✨" }, ...CATEGORIES];
  $("#filter").innerHTML = opts.map((c) => `<button data-f="${c.id}" class="${c.id === state.filter ? "on" : ""}">${c.emoji} ${c.id === "all" ? c.label : c.short}</button>`).join("");
}

function updateDetected() {
  const val = $("#addInput").value;
  const det = $("#detected"), sug = $("#suggestions");
  if (!val.trim()) { det.innerHTML = ""; sug.innerHTML = ""; return; }
  const hit = findCluster(val);
  if (hit) {
    if (!state.catManual) setCat(hit.cat);
    const cat = catById[hit.cat];
    if (hit.virtual) det.innerHTML = `Erkannt: <b>${esc(hit.label)}</b> · ${cat.emoji} ${cat.label}`;
    else det.innerHTML = isMine(hit)
      ? `<b>${esc(hit.label)}</b> hast du schon drin 👍`
      : `Kommt in die Bubble <b>${esc(hit.label)}</b> (${hit.count}) · ${cat.emoji}`;
  } else det.innerHTML = `Neue Bubble · Kategorie unten wählen`;

  // Vorschläge aus vorhandenen Bubbles
  const q = stemOf(val), ql = val.trim().toLowerCase();
  const list = state.clusters
    .filter((c) => c !== hit && !isMine(c) && (c.label.toLowerCase().includes(ql) || c.stem.startsWith(q) || c.spellings.some((s) => s.toLowerCase().includes(ql))))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
  sug.innerHTML = list.map((c) => `<button type="button" class="sugg" data-join="${c.id}">＋ ${esc(c.label)} · ${c.count}</button>`).join("");
}

async function addItem(text, cat) {
  text = text.trim().replace(/\s+/g, " ").slice(0, 40);
  if (!text) return;
  const hit = findCluster(text);
  if (hit && !hit.virtual && isMine(hit)) { toast(`${hit.label} hast du schon 👍`); return; }
  const useCat = hit ? hit.cat : cat;
  await store.addEntry({ text, cat: useCat, name: state.me.name, nameKey: state.me.key });
  toast(`${hit ? hit.label : text} eingetragen 🎉`);
  celebrate();
}

async function joinCluster(id) {
  const c = state.clusters.find((x) => x.id === id);
  if (!c || isMine(c)) return;
  await store.addEntry({ text: c.label, cat: c.cat, name: state.me.name, nameKey: state.me.key });
  toast(`Bei ${c.label} dabei 🎉`);
  celebrate();
}

async function leaveCluster(id) {
  const c = state.clusters.find((x) => x.id === id);
  if (!c) return;
  const mine = c.entries.filter((e) => e.nameKey === state.me.key);
  await Promise.all(mine.map((e) => store.removeEntry(e.id)));
  toast(`${c.label} entfernt`);
}

// ================= Detail-Sheet =================
function openSheet(id, silent) {
  const c = state.clusters.find((x) => x.id === id);
  if (!c) { if (silent) closeSheet(); return; }
  state.openId = id;
  const cat = catById[c.cat];
  $("#sheetCat").textContent = `${cat.emoji} ${cat.label}`;
  $("#sheetTitle").textContent = c.label;
  $("#sheetCount").textContent = c.count;
  $("#sheetCountLabel").textContent = c.count === 1 ? "Person will das" : "Personen wollen das";
  $("#sheetNames").innerHTML = c.people.map((p) => `<span class="chip ${p.key === state.me.key ? "me" : ""}">${esc(p.name)}</span>`).join("");
  const others = c.spellings.filter((s) => s.toLowerCase() !== c.label.toLowerCase());
  $("#sheetVariants").textContent = others.length ? `Zusammengefasst aus: ${others.join(", ")}` : "";
  const btn = $("#sheetToggle");
  const mine = isMine(c);
  btn.textContent = mine ? "Doch nicht 🙅" : "Ich auch! 🙋";
  btn.className = "btn wide " + (mine ? "ghost" : "primary");
  btn.onclick = () => (mine ? leaveCluster(id) : joinCluster(id));
  const bringers = bringersOf(id);
  const myBring = bringers.filter((b) => b.nameKey === state.me.key);
  if (bringers.length) $("#sheetVariants").textContent = ($("#sheetVariants").textContent ? $("#sheetVariants").textContent + " · " : "") + "🎒 Bringt mit: " + bringers.map((b) => b.name).join(", ");
  const bb = $("#sheetBring");
  bb.textContent = myBring.length ? "Bring ich doch nicht mit" : "🎒 Bring ich mit";
  bb.onclick = async () => {
    if (myBring.length) { await Promise.all(myBring.map((b) => store.removeBring(b.id))); toast("Ausgetragen"); }
    else { await store.addBring({ text: c.label, name: state.me.name, nameKey: state.me.key }); toast(`Danke! Du bringst ${c.label} mit 🎒`); celebrate(); }
  };
  $("#sheet").hidden = false;
}
function closeSheet() { state.openId = null; $("#sheet").hidden = true; }

// ================= UI-Events =================
function bindUI() {
  const ln = $("#loginName"), hint = $("#loginHint");
  ln.addEventListener("input", () => {
    const k = nameKey(ln.value);
    if (!k) { hint.innerHTML = "&nbsp;"; hint.className = "hint"; return; }
    if (state.data.users[k]) { hint.textContent = `✓ Willkommen zurück, ${state.data.users[k].name}!`; hint.className = "hint ok"; }
    else { hint.textContent = "Neuer Name – wird angelegt"; hint.className = "hint"; }
  });
  $("#loginForm").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const name = ln.value.trim().replace(/\s+/g, " ").slice(0, 24);
    const k = nameKey(name);
    if (!k) return;
    if (!state.data.users[k]) {
      try { await store.addUser(k, name); }
      catch (e) { if (!state.data.users[k]) { hint.textContent = "Hat nicht geklappt – nochmal versuchen?"; return; } }
      state.data.users[k] = state.data.users[k] || { name };
    }
    login(k);
    celebrate("Hallo " + state.data.users[k].name + "!");
  });
  $("#logout").addEventListener("click", () => { localStorage.removeItem("silvester-me"); state.me = null; ln.value = ""; hint.innerHTML = "&nbsp;"; showLogin(); });

  const input = $("#addInput");
  input.addEventListener("input", updateDetected);
  $("#addForm").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const v = input.value;
    input.value = "";
    state.catManual = false;
    updateDetected();
    await addItem(v, state.cat);
    input.focus();
  });
  $("#catPicker").addEventListener("click", (ev) => {
    const b = ev.target.closest(".cat");
    if (b) { setCat(b.dataset.cat); state.catManual = true; }
  });
  $("#suggestions").addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-join]");
    if (b) { joinCluster(b.dataset.join); input.value = ""; updateDetected(); }
  });
  $("#filter").addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-f]");
    if (!b) return;
    state.filter = b.dataset.f;
    document.querySelectorAll("#filter button").forEach((x) => x.classList.toggle("on", x === b));
    renderBoards();
  });
  $("#mine").addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-del]");
    if (b) store.removeEntry(b.dataset.del);
  });
  $("#sheetClose").addEventListener("click", closeSheet);
  $("#sheet").addEventListener("click", (ev) => { if (ev.target.id === "sheet") closeSheet(); });
  document.addEventListener("keydown", (ev) => { if (ev.key === "Escape") closeSheet(); });

  let rt;
  window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => state.me && renderBoards(), 150); });

  $("#polaroid").addEventListener("click", () => celebrate());

  // Mitbringen
  const bi = $("#bringInput");
  bi.addEventListener("input", () => {
    const v = bi.value.trim();
    const id = v && bringClusterId(v);
    const c = id && state.clusters.find((x) => x.id === id);
    $("#bringDetected").innerHTML = c ? `Wird bei <b>${esc(c.label)}</b> von der Einkaufsliste abgezogen` : v ? "Kommt auf die Mitbring-Liste" : "";
  });
  $("#bringForm").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const v = bi.value.trim().replace(/\s+/g, " ").slice(0, 60);
    if (!v) return;
    bi.value = ""; $("#bringDetected").innerHTML = "";
    await store.addBring({ text: v, name: state.me.name, nameKey: state.me.key });
    toast(`Danke! ${v} kommt mit 🎒`);
    celebrate();
  });
  $("#bringList").addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-unbring]");
    if (b) store.removeBring(b.dataset.unbring);
  });

  // Einkaufsliste
  $("#openShop").addEventListener("click", () => { state.shopOpen = true; $("#shop").hidden = false; document.body.style.overflow = "hidden"; renderShop(true); });
  $("#shopClose").addEventListener("click", () => { state.shopOpen = false; $("#shop").hidden = true; document.body.style.overflow = ""; });
  const sl = $("#shopList");
  sl.addEventListener("change", (ev) => {
    const el = ev.target, id = el.closest(".row")?.dataset.id;
    if (!id) return;
    if (el.type === "checkbox") store.setOverride(id, { done: el.checked });
    else if (el.classList.contains("n")) {
      const v = parseFloat(String(el.value).replace(",", "."));
      store.setOverride(id, { [el.dataset.f]: Number.isFinite(v) && v >= 0 ? v : null });
    }
  });
  sl.addEventListener("focusout", () => setTimeout(() => renderShop(), 0));
  sl.addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-reset]");
    if (b) store.setOverride(b.dataset.reset, { packs: null, price: null });
  });
  $("#exCSV").addEventListener("click", () => {
    const blob = new Blob([toCSV(currentList())], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "Silvester-Einkaufsliste.csv";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });
  $("#exPrint").addEventListener("click", () => window.print());
  $("#exText").addEventListener("click", async () => {
    const txt = toText(currentList(), CONFIG.title);
    try { await navigator.clipboard.writeText(txt); toast("Kopiert – ab in die Gruppe 📋"); }
    catch { if (navigator.share) navigator.share({ text: txt }).catch(() => {}); else prompt("Zum Kopieren:", txt); }
  });
}

// ================= Mitbringen =================
function renderBring() {
  const groups = new Map();
  state.brings.forEach((b) => { if (!groups.has(b.nameKey)) groups.set(b.nameKey, { name: b.name, items: [] }); groups.get(b.nameKey).items.push(b); });
  const order = [...groups.entries()].sort((a, b) => (a[0] === state.me.key ? -1 : b[0] === state.me.key ? 1 : 0));
  $("#bringList").innerHTML = order.length
    ? order.map(([k, g]) => `<div class="bring-person"><div class="who ${k === state.me.key ? "me" : ""}">${esc(g.name)}${k === state.me.key ? " (du)" : ""}</div><div class="bring-items">${g.items
        .map((b) => {
          const c = b.clusterId && state.clusters.find((x) => x.id === b.clusterId);
          return `<span class="bring-item">${esc(b.text)}${c && c.label.toLowerCase() !== stripQty(b.text).toLowerCase() ? ` <span class="m">→ ${esc(c.label)}</span>` : ""}${k === state.me.key ? `<button data-unbring="${b.id}" aria-label="Entfernen">✕</button>` : ""}</span>`;
        }).join("")}</div></div>`).join("")
    : `<p class="muted small">Noch bringt niemand etwas mit.</p>`;
}

// ================= Einkaufsliste =================
function currentList() {
  return buildShoppingList(state.clusters, state.brings, Object.keys(state.data.users).length, state.data.overrides || {});
}

function renderShop(force) {
  const list = currentList();
  $("#shopTeaser").textContent = list.rows.length ? `${list.rows.filter((r) => !r.covered).length} Artikel · ca. ${euro(list.sum)} · ${euro(list.perPerson)} p. P.` : "Mengen, Preise, Export";
  if (!state.shopOpen) return;
  const ae = document.activeElement;
  if (!force && ae && ae.closest && ae.closest("#shopList") && ae.matches("input.n")) return; // nicht beim Tippen neu zeichnen
  $("#printTitle").textContent = `${CONFIG.title} · ${CONFIG.address} · Stand ${new Date().toLocaleDateString("de-DE")}`;
  $("#shopSum").innerHTML = `<div><b>${euro(list.sum)}</b><span>Summe (geschätzt)</span></div><div><b>${euro(list.perPerson)}</b><span>pro Person</span></div><div><b>${list.guests}</b><span>Gäste</span></div>`;
  let html = "";
  for (const a of AISLES) {
    const rows = list.rows.filter((r) => r.aisle === a.id).sort((x, y) => x.covered - y.covered || y.votes - x.votes);
    if (!rows.length) continue;
    const sub = rows.filter((r) => !r.covered).reduce((s, r) => s + r.total, 0);
    html += `<div class="aisle"><h3>${a.label}<span>${euro(sub)}</span></h3>`;
    html += rows.map((r) => {
      const subTxt = r.covered
        ? `🎒 bringt ${esc(r.bringers.map((b) => b.name).join(", "))} mit`
        : `für ${r.people} ${r.people === 1 ? "Person" : "Pers."}${r.people !== r.votes ? " (alle Gäste)" : ""}${r.edited ? ` · <span class="edited">angepasst</span> <button class="reset no-print" data-reset="${r.id}">zurücksetzen</button>` : ""}`;
      return `<div class="row ${r.done ? "done" : ""} ${r.covered ? "covered" : ""}" data-id="${r.id}">
        <input type="checkbox" ${r.done ? "checked" : ""} aria-label="${esc(r.label)} gekauft" />
        <div><div class="name">${esc(r.label)}</div><div class="sub">${subTxt}</div></div>
        <div class="qty"><input class="n" data-f="packs" inputmode="decimal" value="${r.packs}" aria-label="Anzahl" /> × ${packLabel(r.unit, r.pack)} à <input class="n p" data-f="price" inputmode="decimal" value="${r.price.toFixed(2).replace(".", ",")}" aria-label="Preis pro Packung" /> €</div>
        <div class="tot">${euro(r.total)}</div>
      </div>`;
    }).join("");
    html += `</div>`;
  }
  if (list.extraBrings.length)
    html += `<div class="aisle"><h3>🎒 Wird zusätzlich mitgebracht<span></span></h3>${list.extraBrings.map((b) => `<div class="row covered" style="opacity:.85"><span>🎒</span><div><div class="name">${esc(b.text)}</div><div class="sub">${esc(b.name)}</div></div><div></div><div></div></div>`).join("")}</div>`;
  if (!html) html = `<p class="muted">Noch keine Einträge – sobald Wünsche drin sind, erscheint hier die Liste.</p>`;
  $("#shopList").innerHTML = html;
}

// ================= Gimmicks =================
const SAYS = ["Mehr Käse!", "Ananas? Mutig.", "Guter Geschmack 👌", "Ich bring nix mit 😇", "Raclette > alles", "Prost Neujahr!", "Approved ✓", "Läuft bei dir.", "Noch mehr Käse!"];
let sayT;
function celebrate(text) {
  const p = $("#polaroid"), b = $("#polaroidSays");
  p.classList.remove("pop"); void p.offsetWidth; p.classList.add("pop");
  b.textContent = text || SAYS[Math.floor(Math.random() * SAYS.length)];
  b.classList.add("show");
  clearTimeout(sayT);
  sayT = setTimeout(() => b.classList.remove("show"), 2200);
  const r = p.getBoundingClientRect();
  burst(r.left + r.width / 2, r.top, 1.4);
  burst(window.innerWidth * (0.25 + Math.random() * 0.5), window.innerHeight * (0.15 + Math.random() * 0.25), 1.2);
}

function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove("show"), 2000);
}

function startCountdown() {
  const target = new Date(CONFIG.countdownTo).getTime();
  const el = $("#countdown");
  const tick = () => {
    let s = Math.floor((target - Date.now()) / 1000);
    if (s <= 0) { el.innerHTML = `<div class="party">🎆 Frohes neues Jahr! 🎆</div>`; return; }
    const d = Math.floor(s / 86400); s %= 86400;
    const h = Math.floor(s / 3600); s %= 3600;
    const m = Math.floor(s / 60); s %= 60;
    const u = (n, l) => `<div class="unit"><div class="num">${String(n).padStart(2, "0")}</div><div class="lbl">${l}</div></div>`;
    el.innerHTML = u(d, "Tage") + u(h, "Std") + u(m, "Min") + u(s, "Sek");
  };
  tick();
  setInterval(tick, 1000);
}

// Feuerwerk im Hintergrund
let particles = [], ctx, dpr = 1;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
function startSky() {
  const cv = $("#sky");
  ctx = cv.getContext("2d");
  const size = () => { dpr = Math.min(2, devicePixelRatio || 1); cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; };
  size();
  addEventListener("resize", size);
  const stars = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 1.3 + 0.2, p: Math.random() * 6 }));
  let last = 0, next = 800;
  const loop = (t) => {
    const dt = Math.min(50, t - last); last = t;
    ctx.clearRect(0, 0, cv.width, cv.height);
    stars.forEach((s) => {
      ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t / 900 + s.p);
      ctx.fillStyle = "#fff";
      ctx.beginPath(); ctx.arc(s.x * cv.width, s.y * cv.height, s.r * dpr, 0, 7); ctx.fill();
    });
    if (!reduced && !document.hidden) {
      next -= dt;
      if (next <= 0) { burst(Math.random() * innerWidth, innerHeight * (0.08 + Math.random() * 0.35), 0.7); next = 1400 + Math.random() * 2200; }
    }
    particles = particles.filter((p) => p.life > 0);
    particles.forEach((p) => {
      p.vx *= 0.985; p.vy = p.vy * 0.985 + 0.035; p.x += p.vx; p.y += p.vy; p.life -= dt / p.dur;
      ctx.globalAlpha = Math.max(0, p.life) * p.a;
      ctx.fillStyle = p.c;
      ctx.beginPath(); ctx.arc(p.x * dpr, p.y * dpr, p.s * dpr, 0, 7); ctx.fill();
    });
    ctx.globalAlpha = 1;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
function burst(x, y, power = 1) {
  if (reduced) return;
  const colors = ["#FFD36E", "#FF7EB6", "#5EC8FF", "#7DDB8F", "#B9A0FF", "#ffffff"];
  const c = colors[Math.floor(Math.random() * colors.length)];
  const n = Math.round(46 * power);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, sp = (1.2 + Math.random() * 2.2) * power;
    particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, dur: 900 + Math.random() * 700, s: 1.4 + Math.random() * 1.4, c: Math.random() < 0.2 ? "#fff" : c, a: power > 1 ? 1 : 0.7 });
  }
}

init();
