import { CONFIG } from "./config.js?v=7";
import { createStore } from "./store.js?v=7";
import { CATEGORIES, catById, resolveItem, fuzzy, stemOf } from "./matcher.js?v=7";
import { buildShoppingList, AISLES, euro, packLabel, toCSV, toText, drinkInfo, servingsOf, itemInfo } from "./shopping.js?v=7";

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const nameKey = (n) => n.trim().replace(/\s+/g, " ").toLowerCase().replace(/[.#$\[\]\/]/g, "_");

// Zwei Bereiche: Essen (nur Mitesser) und Party (alle)
const GROUPS = {
  food: { id: "food", cats: ["raclette", "beilagen"], title: "🍽️ Raclette-Essen", ask: "Was willst du aufs Raclette?", ph: "z. B. Ananas, Champignons, Kräuterbutter …" },
  party: { id: "party", cats: ["getraenke", "snacks", "sonstiges"], title: "🥂 Getränke & Snacks", ask: "Was willst du trinken oder naschen?", ph: "z. B. Sekt, Bier, Chips …" },
};
const isDrinkCat = (cat) => cat === "getraenke";
// Einheiten-Text für Getränke: u = "s" (Portion) oder "p" (Flasche/Kasten)
const unitName = (label, u, long) => { const i = drinkInfo(label); return u === "p" && i.altMl ? (long ? i.altLong : i.altUnit) : (long ? i.unitLong : i.unit); };
const fmt = (n) => (Math.round(n * 10) / 10).toLocaleString("de-DE");
// Stepper + Einheiten-Umschalter (wiederverwendbar)
const stepperHTML = (cls) => `<div class="qty-pick ${cls}" hidden><div class="qp-top"><span class="ql"></span><div class="stepper"><button type="button" data-d="-1" aria-label="Weniger">−</button><b class="qv">1</b><button type="button" data-d="1" aria-label="Mehr">+</button></div></div><div class="unit-tog"></div></div>`;
function paintStepper(el, { label, qty, u, units }) {
  el.querySelector(".ql").textContent = label;
  el.querySelector(".qv").textContent = qty;
  el.querySelector(".unit-tog").innerHTML = units.length > 1
    ? units.map((x) => `<button type="button" data-u="${x.u}" class="${x.u === u ? "on" : ""}">${esc(x.text)}</button>`).join("")
    : "";
}
const drinkUnits = (label) => { const i = drinkInfo(label); return i.altMl ? [{ u: "s", text: i.unitLong }, { u: "p", text: i.altLong }] : [{ u: "s", text: i.unitLong }]; };
const groupOf = (cat) => (GROUPS.food.cats.includes(cat) ? "food" : "party");

const state = {
  data: { users: {}, entries: {}, bring: {}, overrides: {} },
  brings: [],
  clusters: [],
  me: null, // { key, name }
  adders: { food: { cat: "raclette", manual: false }, party: { cat: "getraenke", manual: false, qty: 3, qtyManual: false, u: "s" }, bring: { qty: 1, u: "p", manual: false } },
  shopOpen: false,
  shopTab: "food",
  openId: null,
  pendingKey: null, // Login: wartet auf Esswahl
};
const positions = {};
let store;

const users = () => state.data.users || {};
const eaterKeys = () => Object.keys(users()).filter((k) => users()[k].eats === true);
const iEat = () => !!(state.me && users()[state.me.key]?.eats === true);

// ================= Start =================
async function init() {
  $("#loginLocation").textContent = CONFIG.location;
  $("#heroLocation").textContent = CONFIG.location;
  $("#address span").textContent = CONFIG.address;
  $("#address").href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(CONFIG.mapsQuery);
  document.title = CONFIG.title + " 🎆";
  if (CONFIG.playlistURL) { $("#playlist").href = CONFIG.playlistURL; $("#playlist").hidden = false; }
  startSky();
  startCountdown();
  mountAdder("food");
  mountAdder("party");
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
  if (saved && users()[saved]) afterName(saved);
  else showLogin();
}

// ================= Login =================
function showLogin() {
  $("#app").hidden = true;
  $("#polaroid").hidden = true;
  $("#eatStep").hidden = true;
  $("#loginForm").hidden = false;
  $("#login").hidden = false;
  setTimeout(() => $("#loginName").focus(), 50);
}

function showEatStep(key, isChange) {
  state.pendingKey = key;
  $("#eatHello").textContent = isChange ? "Ändern: Isst du mit?" : `Hey ${users()[key]?.name || ""}! Isst du mit?`;
  $("#loginForm").hidden = true;
  $("#eatStep").hidden = false;
  $("#eatCancel").hidden = !isChange;
  $("#login").hidden = false;
}

// nach Namenseingabe: Esswahl fehlt? -> fragen
function afterName(key) {
  if (typeof users()[key]?.eats !== "boolean") showEatStep(key, false);
  else login(key);
}

async function chooseEat(eats) {
  const key = state.pendingKey;
  if (!key) return;
  const before = users()[key]?.eats;
  await store.setEats(key, eats);
  users()[key] && (users()[key].eats = eats);
  // Wer nicht mehr mitisst: Essenswünsche entfernen
  if (!eats && before === true) {
    const mine = Object.entries(state.data.entries).filter(([, e]) => e.nameKey === key && groupOf(e.cat) === "food");
    await Promise.all(mine.map(([id]) => store.removeEntry(id)));
    if (mine.length) toast("Deine Essenswünsche wurden entfernt");
  }
  state.pendingKey = null;
  login(key);
}

function login(key) {
  state.me = { key, name: users()[key]?.name || key };
  localStorage.setItem("silvester-me", key);
  $("#meName").textContent = state.me.name;
  $("#login").hidden = true;
  $("#app").hidden = false;
  $("#polaroid").hidden = false;
  refresh();
}

// ================= Daten -> Bubbles =================
function buildClusters(entries) {
  const list = Object.entries(entries)
    .map(([id, e]) => ({ id, ...e }))
    .filter((e) => e.text && e.nameKey)
    // Essenswünsche zählen nur von Leuten, die mitessen
    .filter((e) => groupOf(e.cat) !== "food" || users()[e.nameKey]?.eats !== false);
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
    const people = new Map(), qtys = new Map();
    c.entries.forEach((e) => { if (!people.has(e.nameKey)) people.set(e.nameKey, e.name); qtys.set(e.nameKey, { qty: Number(e.qty) > 0 ? Number(e.qty) : 1, u: e.u === "p" ? "p" : "s" }); });
    const topSpelling = Object.entries(c.spellings).sort((a, b) => b[1] - a[1])[0][0];
    const label = c.canon ? c.canon.label : topSpelling.charAt(0).toUpperCase() + topSpelling.slice(1);
    const cat0 = c.canon ? c.canon.cat : Object.entries(c.cats).sort((a, b) => b[1] - a[1])[0][0];
    const cat = catById[cat0] ? cat0 : "sonstiges";
    const isDrink = isDrinkCat(cat);
    const qtySum = isDrink ? Math.round([...qtys.values()].reduce((s, q) => s + servingsOf(label, q.qty, q.u), 0)) : 0;
    return {
      id: c.id, stem: c.stem, label, cat, isDrink, unit: isDrink ? drinkInfo(label).unit : "",
      count: people.size, value: isDrink ? qtySum : people.size,
      people: [...people.entries()].map(([key, name]) => ({ key, name, qty: qtys.get(key).qty, u: qtys.get(key).u })),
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
function bringGroup(b) {
  const c = b.clusterId && state.clusters.find((x) => x.id === b.clusterId);
  if (c) return groupOf(c.cat);
  const { canon } = resolveItem(stripQty(b.text));
  return canon ? groupOf(canon.cat) : "party";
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
  renderMe();
  renderGroups();
  renderLists();
  renderBring();
  renderShop();
  updateDetected("food");
  updateDetected("party");
  if (state.openId) openSheet(state.openId, true);
}

function renderMe() {
  const b = $("#eatPill");
  b.textContent = iEat() ? "🍽️ isst mit" : "🥂 kommt nach dem Essen";
  b.classList.toggle("eats", iEat());
  const e = eaterKeys().length, all = Object.keys(users()).length;
  $("#foodInfo").textContent = `Nur für die, die mitessen · ${e} ${e === 1 ? "Person isst" : "Personen essen"} mit · Kosten werden nur unter ihnen geteilt`;
  $("#partyInfo").textContent = `Für alle · ${all} ${all === 1 ? "Gast" : "Gäste"}`;
  $("#adder-food").hidden = !iEat();
  $("#foodLocked").hidden = iEat();
}

function renderGroups() {
  for (const g of Object.values(GROUPS)) {
    const wrap = document.querySelector(`.boards[data-group="${g.id}"]`);
    g.cats.forEach((cid) => {
      const cat = catById[cid];
      let el = wrap.querySelector(`.board[data-cat="${cid}"]`);
      if (!el) {
        el = document.createElement("section");
        el.className = "card board";
        el.dataset.cat = cid;
        el.innerHTML = `<div class="board-head"><h3>${cat.emoji} ${cat.label}</h3><span class="meta"></span></div><svg></svg><div class="empty" hidden></div>`;
        wrap.appendChild(el);
      }
      const items = state.clusters.filter((c) => c.cat === cid);
      const votes = items.reduce((s, c) => s + c.count, 0);
      el.querySelector(".meta").textContent = items.length ? `${items.length} ${items.length === 1 ? "Sache" : "Sachen"} · ${votes} ${votes === 1 ? "Stimme" : "Stimmen"}` : "";
      const empty = el.querySelector(".empty");
      empty.hidden = items.length > 0;
      empty.textContent = "Noch leer.";
      drawBubbles(el.querySelector("svg"), items, cat);
    });
  }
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

  const list = Object.entries(users()).sort((a, b) => (a[1].ts || 0) - (b[1].ts || 0));
  const e = list.filter(([, u]) => u.eats === true).length;
  $("#guestCount").textContent = list.length;
  $("#guestSplit").textContent = `🍽️ ${e} essen mit · 🥂 ${list.length - e} kommen nach dem Essen`;
  $("#guests").innerHTML = list.map(([k, u]) => `<span class="chip ${k === state.me.key ? "me" : ""}">${u.eats === true ? "🍽️ " : "🥂 "}${esc(u.name)}</span>`).join("");
}

// ================= Eingabe (pro Bereich) =================
function mountAdder(gid) {
  const g = GROUPS[gid];
  const box = $("#adder-" + gid);
  box.innerHTML = `
    <h3>${g.ask}</h3>
    <form class="add-row" autocomplete="off">
      <input type="text" maxlength="40" placeholder="${g.ph}" />
      <button class="btn primary" type="submit" aria-label="Hinzufügen">＋</button>
    </form>
    <div class="detected"></div>
    ${gid === "party" ? stepperHTML("") : ""}
    <div class="suggestions"></div>
    <div class="cats" role="radiogroup" aria-label="Kategorie">${g.cats
      .map((cid) => { const c = catById[cid]; return `<button type="button" class="cat" role="radio" data-cat="${cid}" style="--c:${c.color}">${c.emoji} ${c.label}</button>`; })
      .join("")}</div>`;
  setCat(gid, state.adders[gid].cat);
  const input = box.querySelector("input");
  input.addEventListener("input", () => updateDetected(gid));
  box.querySelector("form").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const v = input.value;
    input.value = "";
    const { qty, u } = state.adders[gid];
    state.adders[gid].manual = false;
    state.adders[gid].qtyManual = false;
    updateDetected(gid);
    await addItem(v, gid, qty, u);
    input.focus();
  });
  box.querySelector(".cats").addEventListener("click", (ev) => {
    const b = ev.target.closest(".cat");
    if (b) { setCat(gid, b.dataset.cat); state.adders[gid].manual = true; updateDetected(gid); }
  });
  const qp = box.querySelector(".qty-pick");
  if (qp) qp.addEventListener("click", (ev) => {
    const a = state.adders[gid];
    const b = ev.target.closest("[data-d]"), t = ev.target.closest("[data-u]");
    if (b) a.qty = Math.max(1, Math.min(99, a.qty + Number(b.dataset.d)));
    else if (t) { a.u = t.dataset.u; a.qty = 1; }
    else return;
    a.qtyManual = true;
    updateDetected(gid);
  });
  box.querySelector(".suggestions").addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-join]");
    if (b) { joinCluster(b.dataset.join); input.value = ""; updateDetected(gid); }
  });
}

function setCat(gid, cid) {
  state.adders[gid].cat = cid;
  document.querySelectorAll(`#adder-${gid} .cat`).forEach((b) => b.setAttribute("aria-checked", b.dataset.cat === cid));
}

function updateDetected(gid) {
  const box = $("#adder-" + gid);
  const val = box.querySelector("input").value;
  const det = box.querySelector(".detected"), sug = box.querySelector(".suggestions");
  const hit = val.trim() ? findCluster(val) : null;
  const qp = box.querySelector(".qty-pick");
  if (qp) {
    const a = state.adders[gid];
    const effCat = hit ? hit.cat : a.cat;
    const show = !!val.trim() && isDrinkCat(effCat);
    qp.hidden = !show;
    if (show) {
      const lbl = hit ? hit.label : "";
      const info = drinkInfo(lbl);
      const mineP = hit && !hit.virtual && hit.people.find((p) => p.key === state.me?.key);
      if (!a.qtyManual) { a.qty = mineP ? mineP.qty : info.def; a.u = mineP ? mineP.u : "s"; }
      if (a.u === "p" && !info.altMl) a.u = "s";
      paintStepper(qp, { label: `Wie viele ${unitName(lbl, a.u)} ca.?`, qty: a.qty, u: a.u, units: drinkUnits(lbl) });
    }
  }
  if (!val.trim()) { det.innerHTML = ""; sug.innerHTML = ""; return; }
  if (hit) {
    const cat = catById[hit.cat];
    const otherGroup = groupOf(hit.cat) !== gid;
    if (!state.adders[gid].manual && !otherGroup) setCat(gid, hit.cat);
    if (otherGroup && groupOf(hit.cat) === "food" && !iEat()) det.innerHTML = `<b>${esc(hit.label)}</b> ist Essen – das ist nur für die, die mitessen 🍽️`;
    else if (hit.virtual) det.innerHTML = `Erkannt: <b>${esc(hit.label)}</b> · ${cat.emoji} ${cat.label}${otherGroup ? " (anderer Bereich)" : ""}`;
    else det.innerHTML = isMine(hit)
      ? (hit.isDrink ? `<b>${esc(hit.label)}</b> hast du schon – ＋ ändert deine Menge` : `<b>${esc(hit.label)}</b> hast du schon drin 👍`)
      : `Kommt in die Bubble <b>${esc(hit.label)}</b> (${hit.value}) · ${cat.emoji}${otherGroup ? " (anderer Bereich)" : ""}`;
  } else det.innerHTML = `Neue Bubble · Kategorie unten wählen`;

  const q = stemOf(val), ql = val.trim().toLowerCase();
  const list = state.clusters
    .filter((c) => groupOf(c.cat) === gid && c !== hit && !isMine(c) && (c.label.toLowerCase().includes(ql) || c.stem.startsWith(q) || c.spellings.some((s) => s.toLowerCase().includes(ql))))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);
  sug.innerHTML = list.map((c) => `<button type="button" class="sugg" data-join="${c.id}">＋ ${esc(c.label)} · ${c.value}</button>`).join("");
}

async function setMyQty(c, qty, u = "s") {
  const mine = c.entries.filter((e) => e.nameKey === state.me.key);
  if (!mine.length) return;
  const [first, ...rest] = mine;
  await store.updateEntry(first.id, { qty, u });
  await Promise.all(rest.map((e) => store.removeEntry(e.id)));
  toast(`${c.label}: auf ${qty} ${unitName(c.label, u)} geändert`);
}

async function addItem(text, gid, qty, u) {
  text = text.trim().replace(/\s+/g, " ").slice(0, 40);
  if (!text) return;
  const hit = findCluster(text);
  const cat = hit ? hit.cat : state.adders[gid].cat;
  if (groupOf(cat) === "food" && !iEat()) { toast("Essen ist nur für die, die mitessen 🍽️"); return; }
  if (hit && !hit.virtual && isMine(hit)) {
    if (isDrinkCat(cat)) return setMyQty(hit, qty, u);
    toast(`${hit.label} hast du schon 👍`); return;
  }
  const entry = { text, cat, name: state.me.name, nameKey: state.me.key };
  if (isDrinkCat(cat)) { entry.qty = qty || drinkInfo(hit ? hit.label : "").def; entry.u = u === "p" ? "p" : "s"; }
  await store.addEntry(entry);
  toast(`${hit ? hit.label : text} eingetragen 🎉`);
  celebrate();
}

async function joinCluster(id, qty, u) {
  const c = state.clusters.find((x) => x.id === id);
  if (!c || isMine(c)) return;
  if (groupOf(c.cat) === "food" && !iEat()) { toast("Essen ist nur für die, die mitessen 🍽️"); return; }
  const entry = { text: c.label, cat: c.cat, name: state.me.name, nameKey: state.me.key };
  if (c.isDrink) { entry.qty = qty || drinkInfo(c.label).def; entry.u = u === "p" ? "p" : "s"; }
  await store.addEntry(entry);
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
  const food = groupOf(c.cat) === "food";
  $("#sheetCat").textContent = `${cat.emoji} ${cat.label}${food ? " · Essen" : ""}`;
  $("#sheetTitle").textContent = c.label;
  $("#sheetCount").textContent = c.value;
  $("#sheetCountLabel").textContent = c.isDrink ? `${c.unit} insgesamt · von ${c.count} ${c.count === 1 ? "Person" : "Personen"}` : c.count === 1 ? "Person will das" : "Personen wollen das";
  $("#sheetNames").innerHTML = c.people.map((p) => `<span class="chip ${p.key === state.me.key ? "me" : ""}">${esc(p.name)}${c.isDrink ? ` · ${p.qty} ${esc(unitName(c.label, p.u))}` : ""}</span>`).join("");
  const notes = [];
  const others = c.spellings.filter((s) => s.toLowerCase() !== c.label.toLowerCase());
  if (others.length) notes.push(`Zusammengefasst aus: ${others.join(", ")}`);
  const bringers = bringersOf(id);
  if (c.isDrink) { const i = drinkInfo(c.label); if (i.altMl) notes.push(`≈ ${fmt(c.value / i.perAlt)} ${i.altLong}`); }
  if (bringers.length) notes.push("🎒 Bringt mit: " + bringers.map((b) => b.name + (Number(b.qty) > 0 ? ` (${bringQtyText(b, c)})` : "")).join(", "));
  $("#sheetVariants").textContent = notes.join(" · ");
  const btn = $("#sheetToggle");
  const mine = isMine(c);
  const sq = $("#sheetQty"), leave = $("#sheetLeave");
  sq.hidden = !c.isDrink;
  leave.hidden = !(c.isDrink && mine);
  if (c.isDrink) {
    const info = drinkInfo(c.label);
    const myP = c.people.find((p) => p.key === state.me.key);
    if (!silent || state.sheetQtyFor !== id) { state.sheetQty = myP ? myP.qty : info.def; state.sheetU = myP ? myP.u : "s"; state.sheetQtyFor = id; }
    if (state.sheetU === "p" && !info.altMl) state.sheetU = "s";
    paintStepper(sq, { label: mine ? "Deine Menge" : "Wie viel möchtest du ca.?", qty: state.sheetQty, u: state.sheetU, units: drinkUnits(c.label) });
    btn.disabled = false;
    btn.className = "btn wide primary";
    const un = unitName(c.label, state.sheetU);
    btn.textContent = mine ? `Auf ${state.sheetQty} ${un} ändern` : `Ich auch – ${state.sheetQty} ${un} 🙋`;
    btn.onclick = () => (mine ? setMyQty(c, state.sheetQty, state.sheetU) : joinCluster(id, state.sheetQty, state.sheetU));
    leave.onclick = () => leaveCluster(id);
  } else if (food && !iEat() && !mine) {
    btn.textContent = "Nur für Mitesser 🍽️";
    btn.className = "btn wide ghost";
    btn.disabled = true;
    btn.onclick = null;
  } else {
    btn.disabled = false;
    btn.textContent = mine ? "Doch nicht 🙅" : "Ich auch! 🙋";
    btn.className = "btn wide " + (mine ? "ghost" : "primary");
    btn.onclick = () => (mine ? leaveCluster(id) : joinCluster(id));
  }
  const myBring = bringers.filter((b) => b.nameKey === state.me.key);
  const bb = $("#sheetBring");
  bb.textContent = myBring.length ? "Bring ich doch nicht mit" : "🎒 Bring ich mit";
  bb.onclick = async () => {
    if (myBring.length) { await Promise.all(myBring.map((b) => store.removeBring(b.id))); toast("Ausgetragen"); return; }
    // Zum Mitbring-Feld springen, Artikel vorausgefüllt -> Menge wählen
    closeSheet();
    const bi = $("#bringInput");
    bi.value = c.label;
    state.adders.bring.manual = false;
    updateBring();
    bi.closest("section").scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => bi.focus({ preventScroll: true }), 400);
  };
  $("#sheet").hidden = false;
}
function closeSheet() { state.openId = null; $("#sheet").hidden = true; }

// ================= Einkaufslisten =================
function currentList(tab = state.shopTab) {
  const g = GROUPS[tab];
  const guests = tab === "food" ? eaterKeys().length : Object.keys(users()).length;
  const clusters = state.clusters.filter((c) => g.cats.includes(c.cat));
  const brings = state.brings.filter((b) => bringGroup(b) === tab);
  return buildShoppingList(clusters, brings, guests, state.data.overrides || {}, tab === "food" ? "pro Mitesser" : "pro Person");
}

function renderShop(force) {
  const f = currentList("food"), p = currentList("party");
  $("#shopTeaser").textContent = `🍽️ Essen ca. ${euro(f.sum)} (${euro(f.perPerson)} p. Mitesser) · 🥂 Getränke & Snacks ca. ${euro(p.sum)} (${euro(p.perPerson)} p. P.)`;
  if (!state.shopOpen) return;
  const ae = document.activeElement;
  if (!force && ae && ae.closest && ae.closest("#shopList") && ae.matches("input.n")) return;
  document.querySelectorAll("#shopTabs button").forEach((b) => b.classList.toggle("on", b.dataset.tab === state.shopTab));
  const food = state.shopTab === "food";
  const list = food ? f : p;
  $("#shopTitle").textContent = food ? "🛒 Einkauf Essen" : "🛒 Einkauf Getränke & Snacks";
  $("#printTitle").textContent = `${food ? "Einkaufsliste Raclette-Essen" : "Einkaufsliste Getränke & Snacks"} · ${CONFIG.title} · ${CONFIG.address} · Stand ${new Date().toLocaleDateString("de-DE")}`;
  $("#shopSum").innerHTML = `<div><b>${euro(list.sum)}</b><span>Summe (geschätzt)</span></div><div><b>${euro(list.perPerson)}</b><span>${food ? "pro Mitesser" : "pro Person"}</span></div><div><b>${list.guests}</b><span>${food ? "essen mit" : "Gäste"}</span></div>`;
  let html = "";
  for (const a of AISLES) {
    const rows = list.rows.filter((r) => r.aisle === a.id).sort((x, y) => x.covered - y.covered || y.votes - x.votes);
    if (!rows.length) continue;
    const sub = rows.filter((r) => !r.covered).reduce((s, r) => s + r.total, 0);
    html += `<div class="aisle"><h3>${a.label}<span>${euro(sub)}</span></h3>`;
    html += rows.map((r) => {
      const bt = r.bringers.map((b) => esc(b.name) + (Number(b.qty) > 0 ? ` (${esc(bringQtyText(b, { label: r.label, cat: r.cat }))})` : "")).join(", ");
      const subTxt = r.covered
        ? `🎒 bringt ${bt} mit`
        : `${r.partly ? `🎒 ${bt} bringt mit – Rest kaufen · ` : ""}${r.isDrink ? `${r.servings} ${esc(r.servUnit)} gewünscht · ` : ""}für ${r.people} ${r.people === 1 ? "Person" : "Pers."}${r.people !== r.votes ? (food ? " (alle Mitesser)" : " (alle Gäste)") : ""}${r.edited ? ` · <span class="edited">angepasst</span> <button class="reset no-print" data-reset="${r.id}">zurücksetzen</button>` : ""}`;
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
  if (!html) html = `<p class="muted">Noch keine Einträge in diesem Bereich.</p>`;
  $("#shopList").innerHTML = html;
}

// ================= UI-Events =================
function bindUI() {
  const ln = $("#loginName"), hint = $("#loginHint");
  ln.addEventListener("input", () => {
    const k = nameKey(ln.value);
    if (!k) { hint.innerHTML = "&nbsp;"; hint.className = "hint"; return; }
    if (users()[k]) { hint.textContent = `✓ Willkommen zurück, ${users()[k].name}!`; hint.className = "hint ok"; }
    else { hint.textContent = "Neuer Name – wird angelegt"; hint.className = "hint"; }
  });
  $("#loginForm").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const name = ln.value.trim().replace(/\s+/g, " ").slice(0, 24);
    const k = nameKey(name);
    if (!k) return;
    if (!users()[k]) {
      try { await store.addUser(k, name); }
      catch (e) { if (!users()[k]) { hint.textContent = "Hat nicht geklappt – nochmal versuchen?"; return; } }
      users()[k] = users()[k] || { name };
    }
    afterName(k);
  });
  $("#eatYes").addEventListener("click", () => chooseEat(true));
  $("#eatNo").addEventListener("click", () => chooseEat(false));
  $("#eatCancel").addEventListener("click", () => { state.pendingKey = null; $("#login").hidden = true; });
  $("#eatPill").addEventListener("click", () => showEatStep(state.me.key, true));
  $("#logout").addEventListener("click", () => { localStorage.removeItem("silvester-me"); state.me = null; ln.value = ""; hint.innerHTML = "&nbsp;"; showLogin(); });

  $("#mine").addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-del]");
    if (b) store.removeEntry(b.dataset.del);
  });
  $("#sheetClose").addEventListener("click", closeSheet);
  $("#sheetQty").addEventListener("click", (ev) => {
    if (!state.openId) return;
    const b = ev.target.closest("[data-d]"), t = ev.target.closest("[data-u]");
    if (b) state.sheetQty = Math.max(1, Math.min(99, (state.sheetQty || 1) + Number(b.dataset.d)));
    else if (t) { state.sheetU = t.dataset.u; state.sheetQty = 1; }
    else return;
    openSheet(state.openId, true);
  });
  $("#sheet").addEventListener("click", (ev) => { if (ev.target.id === "sheet") closeSheet(); });
  document.addEventListener("keydown", (ev) => { if (ev.key === "Escape") closeSheet(); });
  let rt;
  window.addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => state.me && renderGroups(), 150); });
  $("#polaroid").addEventListener("click", () => celebrate());

  // Mitbringen
  const bi = $("#bringInput");
  bi.insertAdjacentHTML("afterend", "");
  $("#bringDetected").insertAdjacentHTML("afterend", stepperHTML("bring-qty"));
  bi.addEventListener("input", () => { state.adders.bring.manual = false; updateBring(); });
  $(".bring-qty").addEventListener("click", (ev) => {
    const a = state.adders.bring;
    const b = ev.target.closest("[data-d]"), t = ev.target.closest("[data-u]");
    if (b) a.qty = Math.max(1, Math.min(99, a.qty + Number(b.dataset.d)));
    else if (t) { a.u = t.dataset.u; a.qty = 1; }
    else return;
    a.manual = true;
    updateBring();
  });
  $("#bringForm").addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const v = bi.value.trim().replace(/\s+/g, " ").slice(0, 60);
    if (!v) return;
    const t = bringTarget(v);
    const b = { text: v, name: state.me.name, nameKey: state.me.key };
    if (t) { b.qty = state.adders.bring.qty; b.u = state.adders.bring.u; }
    bi.value = ""; state.adders.bring.manual = false; updateBring();
    await store.addBring(b);
    toast(`Danke! ${t ? `${b.qty} ${bringUnitName(t, b.u)} ${t.label}` : v} kommt mit 🎒`);
    celebrate();
  });
  $("#bringList").addEventListener("click", (ev) => {
    const b = ev.target.closest("[data-unbring]");
    if (b) store.removeBring(b.dataset.unbring);
  });

  // Einkaufslisten
  const openShop = (tab) => { state.shopTab = tab; state.shopOpen = true; $("#shop").hidden = false; document.body.style.overflow = "hidden"; renderShop(true); };
  $("#openShopFood").addEventListener("click", () => openShop("food"));
  $("#openShopParty").addEventListener("click", () => openShop("party"));
  $("#shopTabs").addEventListener("click", (ev) => { const b = ev.target.closest("[data-tab]"); if (b) { state.shopTab = b.dataset.tab; renderShop(true); } });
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
  const fileBase = () => (state.shopTab === "food" ? "Silvester-Einkauf-Essen" : "Silvester-Einkauf-Getraenke-Snacks");
  $("#exCSV").addEventListener("click", () => {
    const blob = new Blob([toCSV(currentList())], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = fileBase() + ".csv";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  });
  $("#exPrint").addEventListener("click", () => window.print());
  $("#exText").addEventListener("click", async () => {
    const title = (state.shopTab === "food" ? "Raclette-Essen · " : "Getränke & Snacks · ") + CONFIG.title;
    const txt = toText(currentList(), title);
    try { await navigator.clipboard.writeText(txt); toast("Kopiert – ab in die Gruppe 📋"); }
    catch { if (navigator.share) navigator.share({ text: txt }).catch(() => {}); else prompt("Zum Kopieren:", txt); }
  });
}

function drawBubbles(svgEl, items, cat) {
  const svg = d3.select(svgEl);
  const W = svgEl.parentElement.clientWidth - 24;
  if (!items.length) { svg.attr("height", 0).selectAll("*").remove(); return; }
  const n = items.length;
  const H = Math.max(200, Math.min(W * (W < 600 ? 1.05 : 0.6), 120 + n * 55));
  const total = items.reduce((s, c) => s + c.value, 0);
  let k = Math.sqrt((0.5 * W * H) / (Math.PI * total));
  const maxR = Math.min(W, H) / 2.15;
  const rOf = (c) => Math.max(26, Math.min(maxR, k * Math.sqrt(c.value)));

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
  all.attr("aria-label", (d) => d.c.isDrink ? `${d.c.label}: ${d.c.value} ${d.c.unit} von ${d.c.count} Pers.` : `${d.c.label}: ${d.c.count} ${d.c.count === 1 ? "Person" : "Personen"}`);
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
    d3.select(this).text(d.c.value).attr("font-size", fs).attr("y", d.r * 0.3);
  });
}

// ================= Mitbringen =================
// Was wird mitgebracht? (bestehende Bubble oder bekannter Artikel)
function bringTarget(text) {
  const c = findCluster(stripQty(text)) || findCluster(text);
  return c ? { label: c.label, cat: c.cat } : null;
}
function bringUnitName(t, u) {
  if (isDrinkCat(t.cat)) { const i = drinkInfo(t.label); return u === "s" || !i.altMl ? i.unit : i.altUnit; }
  return itemInfo(t.label, t.cat).packText.replace(/ \(.*\)/, "");
}
function bringUnits(t) {
  if (isDrinkCat(t.cat)) { const i = drinkInfo(t.label); return i.altMl ? [{ u: "p", text: i.altLong }, { u: "s", text: i.unitLong }] : [{ u: "s", text: i.unitLong }]; }
  return [{ u: "p", text: itemInfo(t.label, t.cat).packText }];
}
function bringQtyText(b, t) {
  if (!t) return `${b.qty}×`;
  return `${b.qty} ${bringUnitName(t, b.u)}`;
}
function updateBring() {
  const v = $("#bringInput").value.trim();
  const t = v ? bringTarget(v) : null;
  const id = v && bringClusterId(v);
  const c = id && state.clusters.find((x) => x.id === id);
  $("#bringDetected").innerHTML = c ? `Wird bei <b>${esc(c.label)}</b> von der Einkaufsliste abgezogen` : t ? `Erkannt: <b>${esc(t.label)}</b>` : v ? "Kommt auf die Mitbring-Liste" : "";
  const el = $(".bring-qty");
  el.hidden = !t;
  if (!t) return;
  const a = state.adders.bring;
  const units = bringUnits(t);
  if (!a.manual) { a.qty = 1; a.u = units[0].u; }
  if (!units.some((x) => x.u === a.u)) a.u = units[0].u;
  paintStepper(el, { label: "Wie viel bringst du mit?", qty: a.qty, u: a.u, units });
}

function renderBring() {
  const groups = new Map();
  state.brings.forEach((b) => { if (!groups.has(b.nameKey)) groups.set(b.nameKey, { name: b.name, items: [] }); groups.get(b.nameKey).items.push(b); });
  const order = [...groups.entries()].sort((a, b) => (a[0] === state.me.key ? -1 : b[0] === state.me.key ? 1 : 0));
  $("#bringList").innerHTML = order.length
    ? order.map(([k, g]) => `<div class="bring-person"><div class="who ${k === state.me.key ? "me" : ""}">${esc(g.name)}${k === state.me.key ? " (du)" : ""}</div><div class="bring-items">${g.items
        .map((b) => {
          const c = b.clusterId && state.clusters.find((x) => x.id === b.clusterId);
          const qt = Number(b.qty) > 0 ? `${bringQtyText(b, c || bringTarget(b.text))} ` : "";
          return `<span class="bring-item">${esc(qt)}${esc(b.text)}${c && c.label.toLowerCase() !== stripQty(b.text).toLowerCase() ? ` <span class="m">→ ${esc(c.label)}</span>` : ""}${k === state.me.key ? `<button data-unbring="${b.id}" aria-label="Entfernen">✕</button>` : ""}</span>`;
        }).join("")}</div></div>`).join("")
    : `<p class="muted small">Noch bringt niemand etwas mit.</p>`;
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
