// Einkaufsliste: Mengen pro Person, Packungsgrößen, geschätzte Preise (Discounter-Niveau, Ende 2026)
// [pro Person, Einheit, Packungsgröße, Preis pro Packung, Regal, "alle" = für alle Gäste rechnen]
const T = {
  "Raclettekäse": [200, "g", 400, 4.49, "kuehl", true],
  "Kartoffeln": [250, "g", 1500, 1.99, "gemuese", true],
  "Champignons": [80, "g", 250, 1.49, "gemuese"],
  "Paprika": [70, "g", 500, 2.29, "gemuese"],
  "Zwiebeln": [40, "g", 1000, 1.29, "gemuese"],
  "Frühlingszwiebeln": [20, "g", 100, 0.79, "gemuese"],
  "Mais": [60, "g", 285, 0.99, "trocken"],
  "Ananas": [80, "g", 350, 1.49, "trocken"],
  "Speck": [50, "g", 125, 1.69, "kuehl"],
  "Schinken": [50, "g", 200, 1.99, "kuehl"],
  "Salami": [40, "g", 100, 1.49, "kuehl"],
  "Hähnchen": [120, "g", 400, 3.99, "kuehl"],
  "Rindfleisch": [120, "g", 400, 7.99, "kuehl"],
  "Schweinefleisch": [120, "g", 500, 4.99, "kuehl"],
  "Hackfleisch": [100, "g", 500, 4.49, "kuehl"],
  "Würstchen": [100, "g", 400, 2.49, "kuehl"],
  "Garnelen": [80, "g", 250, 4.99, "kuehl"],
  "Lachs": [80, "g", 250, 4.99, "kuehl"],
  "Thunfisch": [60, "g", 150, 1.69, "trocken"],
  "Tomaten": [80, "g", 500, 1.99, "gemuese"],
  "Zucchini": [80, "g", 500, 1.49, "gemuese"],
  "Brokkoli": [80, "g", 500, 1.79, "gemuese"],
  "Spinat": [50, "g", 450, 1.49, "kuehl"],
  "Aubergine": [80, "g", 350, 1.29, "gemuese"],
  "Oliven": [40, "g", 160, 1.49, "trocken"],
  "Knoblauch": [5, "g", 250, 0.99, "gemuese"],
  "Spiegelei": [1, "Stk", 10, 2.49, "kuehl"],
  "Rührei": [1, "Stk", 10, 2.49, "kuehl"],
  "Feta": [60, "g", 200, 1.49, "kuehl"],
  "Mozzarella": [60, "g", 125, 0.89, "kuehl"],
  "Ziegenkäse": [50, "g", 150, 2.49, "kuehl"],
  "Camembert": [50, "g", 125, 1.29, "kuehl"],
  "Gorgonzola": [40, "g", 200, 2.29, "kuehl"],
  "Halloumi": [80, "g", 225, 2.99, "kuehl"],
  "Birne": [80, "g", 1000, 2.49, "gemuese"],
  "Pfirsich": [80, "g", 250, 1.29, "trocken"],
  "Jalapeños": [30, "g", 200, 1.99, "trocken"],
  "Peperoni": [30, "g", 200, 1.49, "trocken"],
  "Tofu": [100, "g", 200, 1.99, "kuehl"],
  "Gnocchi": [120, "g", 500, 1.49, "kuehl"],
  "Spargel": [80, "g", 300, 2.49, "trocken"],
  "Kidneybohnen": [50, "g", 250, 0.79, "trocken"],
  "Baguette": [0.34, "Stk", 1, 0.99, "brot", true],
  "Kräuterbutter": [25, "g", 125, 1.29, "kuehl"],
  "Butter": [20, "g", 250, 2.29, "kuehl"],
  "Gewürzgurken": [40, "g", 360, 1.29, "trocken"],
  "Gurke": [0.2, "Stk", 1, 0.69, "gemuese"],
  "Silberzwiebeln": [30, "g", 190, 1.29, "trocken"],
  "Grüner Salat": [0.2, "Stk", 1, 1.29, "gemuese"],
  "Kartoffelsalat": [150, "g", 1000, 3.49, "kuehl"],
  "Nudelsalat": [150, "g", 1000, 3.49, "kuehl"],
  "Soßen & Dips": [50, "ml", 250, 1.79, "trocken"],
  "Pesto": [25, "g", 190, 1.99, "trocken"],
  "Reis": [80, "g", 500, 1.49, "trocken"],
  "Sekt": [250, "ml", 750, 3.49, "getraenke"],
  "Champagner": [250, "ml", 750, 24.99, "getraenke"],
  "Prosecco": [250, "ml", 750, 4.49, "getraenke"],
  "Bier": [4000, "ml", 500, 0.89, "getraenke"], // 8 Flaschen à 0,5 l pro Person
  "Radler": [500, "ml", 500, 0.89, "getraenke"],
  "Rotwein": [300, "ml", 750, 4.99, "getraenke"],
  "Weißwein": [300, "ml", 750, 4.99, "getraenke"],
  "Rosé": [300, "ml", 750, 4.99, "getraenke"],
  "Wein": [300, "ml", 750, 4.99, "getraenke"],
  "Glühwein": [400, "ml", 1000, 2.99, "getraenke"],
  "Kinderpunsch": [400, "ml", 1000, 1.99, "getraenke"],
  "Cola": [500, "ml", 1500, 1.49, "getraenke"],
  "Cola Zero": [500, "ml", 1500, 1.49, "getraenke"],
  "Fanta": [500, "ml", 1500, 1.49, "getraenke"],
  "Sprite": [500, "ml", 1500, 1.49, "getraenke"],
  "Spezi": [500, "ml", 1500, 1.49, "getraenke"],
  "Wasser": [750, "ml", 1500, 0.49, "getraenke", true],
  "O-Saft": [300, "ml", 1000, 1.79, "getraenke"],
  "Apfelschorle": [500, "ml", 1500, 1.29, "getraenke"],
  "Mate": [500, "ml", 500, 1.29, "getraenke"],
  "Eistee": [500, "ml", 1500, 1.29, "getraenke"],
  "Energy": [250, "ml", 250, 1.39, "getraenke"],
  "Vodka": [100, "ml", 700, 9.99, "getraenke"],
  "Gin": [100, "ml", 700, 14.99, "getraenke"],
  "Rum": [100, "ml", 700, 11.99, "getraenke"],
  "Jägermeister": [80, "ml", 700, 14.99, "getraenke"],
  "Aperol Spritz": [100, "ml", 700, 11.99, "getraenke"],
  "Hugo": [200, "ml", 750, 3.99, "getraenke"],
  "Pfeffi": [50, "ml", 700, 7.99, "getraenke"],
  "Tequila": [80, "ml", 700, 14.99, "getraenke"],
  "Limo": [500, "ml", 1000, 1.29, "getraenke"],
  "Chips": [0.34, "Pck", 1, 1.79, "snacks"],
  "Flips": [0.25, "Pck", 1, 1.29, "snacks"],
  "Salzstangen": [0.25, "Pck", 1, 0.99, "snacks"],
  "Nüsse": [40, "g", 200, 2.49, "snacks"],
  "Popcorn": [0.25, "Pck", 1, 1.49, "snacks"],
  "Gummibärchen": [0.25, "Pck", 1, 1.19, "snacks"],
  "Schokolade": [0.34, "Pck", 1, 1.29, "snacks"],
  "Berliner": [1, "Stk", 1, 0.79, "brot"],
  "Mousse au Chocolat": [1, "Stk", 4, 2.49, "kuehl"],
  "Tiramisu": [0.25, "Stk", 1, 3.49, "kuehl"],
  "Eis": [0.2, "Pck", 1, 3.49, "kuehl"],
  "Obst": [150, "g", 1000, 2.99, "gemuese"],
  "Glückskekse": [1, "Stk", 12, 1.99, "snacks"],
  "Wunderkerzen": [1, "Stk", 20, 1.99, "sonst"],
  "Raketen": [0, "Pck", 1, 14.99, "sonst"],
  "Böller": [0, "Pck", 1, 9.99, "sonst"],
  "Bleigießen": [0, "Pck", 1, 3.99, "sonst"],
  "Luftschlangen": [0, "Pck", 1, 1.49, "sonst"],
  "Konfetti": [0, "Pck", 1, 1.99, "sonst"],
  "Musikbox": [0, "Stk", 1, 0, "sonst"],
  "Gesellschaftsspiele": [0, "Stk", 1, 0, "sonst"],
};
const DEFAULT = {
  raclette: [80, "g", 200, 1.79, "kuehl"],
  beilagen: [0.25, "Pck", 1, 1.49, "trocken"],
  getraenke: [500, "ml", 1000, 1.29, "getraenke"],
  snacks: [0.34, "Pck", 1, 1.79, "snacks"],
  sonstiges: [0, "Pck", 1, 2.99, "sonst"],
};

// Getränke: [Portion in ml, Portions-Einheit, Vorschlag, (Großeinheit in ml, Großeinheit)]
// Ohne Großeinheit wird die Packung aus der Einkaufstabelle genommen ("Flaschen (0,7 l)").
const DRINKS = {
  "Bier": [500, "Flaschen (0,5 l)", 8, 10000, "Kästen (20 × 0,5 l)"],
  "Radler": [500, "Flaschen (0,5 l)", 4, 10000, "Kästen (20 × 0,5 l)"],
  "Mate": [500, "Flaschen (0,5 l)", 2, 10000, "Kästen (20 × 0,5 l)"],
  "Energy": [250, "Dosen", 1, 6000, "Paletten (24 Dosen)"],
  "Sekt": [100, "Gläser", 2], "Champagner": [100, "Gläser", 2], "Prosecco": [100, "Gläser", 2],
  "Rotwein": [200, "Gläser", 3], "Weißwein": [200, "Gläser", 3], "Rosé": [200, "Gläser", 3], "Wein": [200, "Gläser", 3], "Hugo": [200, "Gläser", 2],
  "Glühwein": [200, "Tassen", 2], "Kinderpunsch": [200, "Tassen", 2],
  "Vodka": [40, "Drinks/Shots", 3], "Gin": [40, "Drinks", 3], "Rum": [40, "Drinks", 3], "Jägermeister": [20, "Shots", 3],
  "Pfeffi": [20, "Shots", 3], "Tequila": [20, "Shots", 3], "Aperol Spritz": [100, "Gläser", 3, 700, "Flaschen Aperol (0,7 l)"],
};
const short = (u) => u.replace(/ \(.*\)/, "");
export function drinkInfo(label) {
  const d = DRINKS[label] || [300, "Gläser (0,3 l)", 3];
  const t = T[label] || DEFAULT.getraenke;
  let altMl = d[3], altLong = d[4];
  if (!altMl && t[2] > d[0]) { altMl = t[2]; altLong = `Flaschen (${packLabel("ml", t[2])})`; }
  return {
    serving: d[0], unit: short(d[1]), unitLong: d[1], def: d[2],
    altMl: altMl || null, altUnit: altLong ? short(altLong) : null, altLong: altLong || null,
    perAlt: altMl ? altMl / d[0] : 1, // Portionen pro Großeinheit
  };
}
// Menge eines Eintrags/Mitbringsels in Portionen
export function servingsOf(label, qty, u) {
  const i = drinkInfo(label);
  return (Number(qty) || 1) * (u === "p" && i.altMl ? i.perAlt : 1);
}
export function itemInfo(label, cat) {
  const [pp, unit, pack, price, aisle] = T[label] || DEFAULT[cat] || DEFAULT.sonstiges;
  return { pp, unit, pack, price, aisle, packText: unit === "Stk" || unit === "Pck" ? (pack === 1 ? (unit === "Stk" ? "Stück" : "Packungen") : `Packungen (${pack}er)`) : `Packungen (${packLabel(unit, pack)})` };
}

export const AISLES = [
  { id: "gemuese", label: "🥦 Obst & Gemüse" },
  { id: "kuehl", label: "🧊 Kühlregal & Fleisch" },
  { id: "brot", label: "🥖 Brot & Backwaren" },
  { id: "trocken", label: "🥫 Konserven & Trockenes" },
  { id: "getraenke", label: "🥤 Getränke" },
  { id: "snacks", label: "🍿 Snacks & Süßes" },
  { id: "sonst", label: "🎆 Sonstiges" },
];

export const euro = (n) => (Math.round(n * 100) / 100).toLocaleString("de-DE", { style: "currency", currency: "EUR" });
const num = (n) => n.toLocaleString("de-DE", { maximumFractionDigits: 2 });

export function packLabel(unit, pack) {
  if (unit === "g") return pack >= 1000 ? `${num(pack / 1000)} kg` : `${pack} g`;
  if (unit === "ml") return pack >= 1000 ? `${num(pack / 1000)} l` : pack >= 100 ? `${num(pack / 1000)} l` : `${pack} ml`;
  if (unit === "Stk") return pack === 1 ? "Stk" : `${pack}er`;
  return "Pck";
}

// clusters: aus app.js; brings: [{id,text,name,nameKey,clusterId}]; overrides: {clusterId:{packs,price,done}}
export function buildShoppingList(clusters, brings, guests, overrides, perLabel = "pro Person") {
  const rows = clusters.map((c) => {
    const [pp, unit, pack, price0, aisle, all] = T[c.label] || DEFAULT[c.cat] || DEFAULT.sonstiges;
    const isDrink = c.cat === "getraenke";
    const people = isDrink ? c.count : all ? Math.max(c.count, guests) : c.count;
    const dinfo = isDrink ? drinkInfo(c.label) : null;
    const bringers = brings.filter((b) => b.clusterId === c.id);
    const fullCover = bringers.some((b) => !(Number(b.qty) > 0)); // alte Einträge ohne Menge = deckt alles
    let servings = 0, brought = 0, auto;
    if (isDrink) {
      servings = c.value;
      brought = bringers.reduce((s, b) => s + (Number(b.qty) > 0 ? servingsOf(c.label, b.qty, b.u) : 0), 0);
      const rest = Math.max(0, servings - brought);
      auto = rest > 0 ? Math.ceil((rest * dinfo.serving) / pack) : 0;
    } else {
      const need = pp > 0 ? Math.max(1, Math.ceil((people * pp) / pack)) : 1;
      brought = bringers.reduce((s, b) => s + (Number(b.qty) > 0 ? Number(b.qty) : 0), 0);
      auto = Math.max(0, need - brought);
    }
    if (fullCover) auto = 0;
    const o = overrides[c.id] || {};
    const packs = Number.isFinite(o.packs) ? o.packs : auto;
    const price = Number.isFinite(o.price) ? o.price : price0;
    const covered = bringers.length > 0 && packs === 0;
    return {
      id: c.id, label: c.label, cat: c.cat, aisle, people, votes: c.count, isDrink, servings, brought, servUnit: dinfo?.unit, unit, pack, packs, auto, price,
      edited: Number.isFinite(o.packs) || Number.isFinite(o.price), done: !!o.done,
      bringers, covered, partly: bringers.length > 0 && !covered, total: packs * price,
    };
  });
  const toBuy = rows.filter((r) => !r.covered);
  const sum = toBuy.reduce((s, r) => s + r.total, 0);
  const extraBrings = brings.filter((b) => !b.clusterId);
  return { rows, sum, perPerson: guests ? sum / guests : sum, guests, extraBrings, perLabel };
}

export function toCSV(list) {
  const q = (s) => `"${String(s).replace(/"/g, '""')}"`;
  const d = (n) => String(Math.round(n * 100) / 100).replace(".", ",");
  const lines = [["Bereich", "Artikel", "Personen", "Gewünschte Menge", "Packungen", "Packungsgröße", "Preis/Packung", "Summe", "Bringt mit", "Gekauft"].join(";")];
  for (const a of AISLES)
    for (const r of list.rows.filter((r) => r.aisle === a.id))
      lines.push([q(a.label.slice(3)), q(r.label), r.people, r.isDrink ? q(`${r.servings} ${r.servUnit}`) : "", r.packs, q(packLabel(r.unit, r.pack)), d(r.price), r.covered ? "0" : d(r.total), q(r.bringers.map((b) => b.name).join(", ")), r.done ? "ja" : ""].join(";"));
  for (const b of list.extraBrings) lines.push([q("Wird mitgebracht"), q(b.text), "", "", "", "", "", "0", q(b.name), ""].join(";"));
  lines.push("");
  lines.push([q("Summe"), "", "", "", "", "", "", d(list.sum)].join(";"));
  lines.push([q(`${list.perLabel} (${list.guests})`), "", "", "", "", "", "", d(list.perPerson)].join(";"));
  return "﻿" + lines.join("\r\n");
}

export function toText(list, title) {
  let out = `🛒 Einkaufsliste – ${title}\n`;
  for (const a of AISLES) {
    const rows = list.rows.filter((r) => r.aisle === a.id && !r.covered);
    if (!rows.length) continue;
    out += `\n${a.label}\n`;
    rows.forEach((r) => (out += `${r.done ? "✅" : "▫️"} ${r.label}: ${r.packs} × ${packLabel(r.unit, r.pack)}${r.isDrink ? ` (${r.servings} ${r.servUnit})` : ""} (≈ ${euro(r.total)})\n`));
  }
  const br = [...list.rows.filter((r) => r.covered).map((r) => `${r.label} (${r.bringers.map((b) => b.name).join(", ")})`), ...list.extraBrings.map((b) => `${b.text} (${b.name})`)];
  if (br.length) out += `\n🎒 Wird mitgebracht\n${br.map((s) => "• " + s).join("\n")}\n`;
  out += `\n💶 Summe ca. ${euro(list.sum)} · ${euro(list.perPerson)} ${list.perLabel} (${list.guests})`;
  return out;
}
