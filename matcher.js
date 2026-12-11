// Schlaues Zusammenfassen: Rechtschreibung, Umlaute, Plural & Tippfehler egal.

export const CATEGORIES = [
  { id: "raclette", short: "Raclette", label: "Aufs Raclette", emoji: "🧀", color: "#F7C548" },
  { id: "beilagen", short: "Beilagen", label: "Beilagen & Soßen", emoji: "🥖", color: "#7DDB8F" },
  { id: "getraenke", short: "Getränke", label: "Getränke", emoji: "🥂", color: "#5EC8FF" },
  { id: "snacks", short: "Snacks", label: "Snacks & Süßes", emoji: "🍬", color: "#FF7EB6" },
  { id: "sonstiges", short: "Sonstiges", label: "Sonstiges", emoji: "🎆", color: "#B9A0FF" },
];

// [Anzeigename, Kategorie, ...Varianten]
const DICT = [
  // --- Raclette
  ["Raclettekäse", "raclette", "raclettekäse", "raclette käse", "käse", "kaese", "raclette"],
  ["Kartoffeln", "raclette", "kartoffel", "pellkartoffeln", "drillinge", "erdäpfel", "kartoffl"],
  ["Champignons", "raclette", "champignon", "champions", "champis", "pilze", "pilz", "schampignons"],
  ["Paprika", "raclette", "paprika", "paprikas", "paprikaschote"],
  ["Zwiebeln", "raclette", "zwiebel", "zwiebeln", "rote zwiebeln", "rote zwiebel"],
  ["Frühlingszwiebeln", "raclette", "frühlingszwiebel", "lauchzwiebeln", "lauchzwiebel"],
  ["Mais", "raclette", "mais", "maiskörner"],
  ["Ananas", "raclette", "ananas"],
  ["Speck", "raclette", "speck", "bacon", "speckwürfel", "schinkenspeck"],
  ["Schinken", "raclette", "schinken", "kochschinken"],
  ["Salami", "raclette", "salami", "peperoni salami"],
  ["Hähnchen", "raclette", "hähnchen", "hühnchen", "hähnchenbrust", "hühnerbrust", "chicken", "pute", "putenbrust", "geflügel"],
  ["Rindfleisch", "raclette", "rindfleisch", "rind", "steak", "rumpsteak", "rinderhüfte"],
  ["Schweinefleisch", "raclette", "schweinefleisch", "schwein", "schweinefilet", "nackensteak"],
  ["Hackfleisch", "raclette", "hackfleisch", "hack", "hackbällchen", "frikadellen"],
  ["Würstchen", "raclette", "würstchen", "wurst", "mini würstchen", "cocktailwürstchen", "wiener", "wienerle"],
  ["Garnelen", "raclette", "garnele", "garnelen", "shrimps", "scampi", "gambas", "krabben", "prawns"],
  ["Lachs", "raclette", "lachs"],
  ["Thunfisch", "raclette", "thunfisch"],
  ["Tomaten", "raclette", "tomate", "tomaten", "cherrytomaten", "kirschtomaten", "cocktailtomaten"],
  ["Zucchini", "raclette", "zucchini", "zuchini", "zucchinis"],
  ["Brokkoli", "raclette", "brokkoli", "broccoli", "brokoli"],
  ["Spinat", "raclette", "spinat", "blattspinat"],
  ["Aubergine", "raclette", "aubergine", "auberginen"],
  ["Oliven", "raclette", "olive", "oliven"],
  ["Knoblauch", "raclette", "knoblauch", "knobi"],
  ["Spiegelei", "raclette", "spiegelei", "ei", "eier"],
  ["Feta", "raclette", "feta", "schafskäse", "hirtenkäse", "fetakäse"],
  ["Mozzarella", "raclette", "mozzarella", "mozarella", "mozzarela"],
  ["Ziegenkäse", "raclette", "ziegenkäse"],
  ["Camembert", "raclette", "camembert", "brie"],
  ["Gorgonzola", "raclette", "gorgonzola", "blauschimmelkäse"],
  ["Halloumi", "raclette", "halloumi", "grillkäse"],
  ["Birne", "raclette", "birne", "birnen"],
  ["Pfirsich", "raclette", "pfirsich", "pfirsiche"],
  ["Jalapeños", "raclette", "jalapeno", "jalapenos", "jalapeños"],
  ["Peperoni", "raclette", "peperoni", "peperoncini", "chili"],
  ["Tofu", "raclette", "tofu"],
  ["Gnocchi", "raclette", "gnocchi", "gnoccis"],
  ["Spargel", "raclette", "spargel"],
  ["Kidneybohnen", "raclette", "kidneybohnen", "bohnen"],
  ["Rührei", "raclette", "rührei"],
  // --- Beilagen
  ["Baguette", "beilagen", "baguette", "baguettes", "brot", "weißbrot", "ciabatta", "fladenbrot"],
  ["Kräuterbutter", "beilagen", "kräuterbutter", "knoblauchbutter"],
  ["Butter", "beilagen", "butter"],
  ["Gewürzgurken", "beilagen", "gewürzgurke", "gewürzgurken", "cornichons", "saure gurken", "essiggurken"],
  ["Gurke", "beilagen", "gurke", "salatgurke"],
  ["Silberzwiebeln", "beilagen", "silberzwiebel", "silberzwiebeln", "perlzwiebeln"],
  ["Grüner Salat", "beilagen", "salat", "grüner salat", "blattsalat", "feldsalat", "rucola"],
  ["Kartoffelsalat", "beilagen", "kartoffelsalat"],
  ["Nudelsalat", "beilagen", "nudelsalat"],
  ["Soßen & Dips", "beilagen", "soße", "soßen", "sauce", "saucen", "dip", "dips", "knoblauchsoße", "aioli", "cocktailsoße"],
  ["Pesto", "beilagen", "pesto"],
  ["Reis", "beilagen", "reis"],
  // --- Getränke
  ["Sekt", "getraenke", "sekt", "crémant", "sektchen"],
  ["Champagner", "getraenke", "champagner", "champagne"],
  ["Prosecco", "getraenke", "prosecco", "proseco"],
  ["Bier", "getraenke", "bier", "pils", "biere", "helles", "weizen", "weizenbier"],
  ["Radler", "getraenke", "radler", "alster"],
  ["Rotwein", "getraenke", "rotwein", "roter wein"],
  ["Weißwein", "getraenke", "weißwein", "weisswein", "weißer wein"],
  ["Rosé", "getraenke", "rosé", "rose", "roséwein"],
  ["Wein", "getraenke", "wein"],
  ["Glühwein", "getraenke", "glühwein"],
  ["Kinderpunsch", "getraenke", "kinderpunsch", "punsch"],
  ["Cola", "getraenke", "cola", "coke", "coca cola", "pepsi"],
  ["Cola Zero", "getraenke", "cola zero", "coke zero", "zero", "cola light"],
  ["Fanta", "getraenke", "fanta"],
  ["Sprite", "getraenke", "sprite"],
  ["Spezi", "getraenke", "spezi", "mezzo mix", "mezzomix"],
  ["Wasser", "getraenke", "wasser", "mineralwasser", "sprudel", "sprudelwasser", "stilles wasser"],
  ["O-Saft", "getraenke", "osaft", "o saft", "orangensaft", "saft"],
  ["Apfelschorle", "getraenke", "apfelschorle", "schorle", "apfelsaft"],
  ["Mate", "getraenke", "mate", "club mate", "clubmate"],
  ["Eistee", "getraenke", "eistee", "ice tea", "icetea"],
  ["Energy", "getraenke", "energy", "red bull", "redbull", "monster", "energydrink"],
  ["Vodka", "getraenke", "vodka", "wodka"],
  ["Gin", "getraenke", "gin", "gin tonic"],
  ["Rum", "getraenke", "rum", "cuba libre"],
  ["Jägermeister", "getraenke", "jägermeister", "jäger", "jägi"],
  ["Aperol Spritz", "getraenke", "aperol", "aperol spritz", "spritz"],
  ["Hugo", "getraenke", "hugo"],
  ["Pfeffi", "getraenke", "pfeffi", "pfefferminzlikör"],
  ["Tequila", "getraenke", "tequila"],
  ["Limo", "getraenke", "limo", "limonade"],
  ["Tee", "getraenke", "tee"],
  ["Kaffee", "getraenke", "kaffee", "kaffe", "espresso"],
  // --- Snacks
  ["Chips", "snacks", "chips", "paprikachips", "pringles"],
  ["Flips", "snacks", "flips", "erdnussflips"],
  ["Salzstangen", "snacks", "salzstangen", "salzbrezeln", "brezeln"],
  ["Nüsse", "snacks", "nüsse", "erdnüsse", "cashews", "nuss"],
  ["Popcorn", "snacks", "popcorn"],
  ["Gummibärchen", "snacks", "gummibärchen", "haribo", "fruchtgummi", "gummibären", "weingummi"],
  ["Schokolade", "snacks", "schokolade", "schoki", "schokolade"],
  ["Berliner", "snacks", "berliner", "pfannkuchen", "krapfen", "kreppel"],
  ["Mousse au Chocolat", "snacks", "mousse au chocolat", "mousse"],
  ["Tiramisu", "snacks", "tiramisu"],
  ["Eis", "snacks", "eis", "eiscreme"],
  ["Obst", "snacks", "obst", "obstteller", "weintrauben", "trauben"],
  ["Glückskekse", "snacks", "glückskekse", "glückskeks"],
  // --- Sonstiges
  ["Wunderkerzen", "sonstiges", "wunderkerze", "wunderkerzen"],
  ["Raketen", "sonstiges", "rakete", "raketen", "feuerwerk"],
  ["Böller", "sonstiges", "böller", "knaller", "kracher"],
  ["Bleigießen", "sonstiges", "bleigießen", "wachsgießen", "zinngießen"],
  ["Luftschlangen", "sonstiges", "luftschlangen", "luftschlange"],
  ["Konfetti", "sonstiges", "konfetti", "tischfeuerwerk"],
  ["Musikbox", "sonstiges", "musikbox", "box", "lautsprecher", "boombox"],
  ["Gesellschaftsspiele", "sonstiges", "spiele", "brettspiele", "gesellschaftsspiele", "kartenspiele"],
];

// ---------- Normalisierung ----------
export function stemOf(text) {
  let s = String(text || "").toLowerCase().trim();
  s = s.replace(/ß/g, "ss");
  s = s.normalize("NFD").replace(/[̀-ͯ]/g, ""); // ä -> a, é -> e
  s = s.replace(/[^a-z0-9]/g, "");
  s = s.replace(/ae/g, "a").replace(/oe/g, "o").replace(/ue/g, "u"); // "kaese" == "käse"
  s = s.replace(/ph/g, "f").replace(/ck/g, "k").replace(/th/g, "t");
  s = s.replace(/(.)\1+/g, "$1"); // doppelte Buchstaben egal
  if (s.length > 4 && s.endsWith("s")) s = s.slice(0, -1); // Plural
  if (s.length > 4) {
    if (s.endsWith("en")) s = s.slice(0, -2);
    else if (s.endsWith("n") || s.endsWith("e")) s = s.slice(0, -1);
  }
  return s;
}

// Damerau-Levenshtein (mit Buchstabendreher)
function osa(a, b) {
  const m = a.length, n = b.length;
  const d = Array.from({ length: m + 1 }, (_, i) => [i, ...Array(n).fill(0)]);
  for (let j = 0; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++) {
      const c = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  return d[m][n];
}

// Distanz, falls "ähnlich genug" – sonst Infinity
export function fuzzy(a, b) {
  if (a === b) return 0;
  const m = Math.min(a.length, b.length);
  const t = m <= 3 ? 0 : m <= 6 ? 1 : m <= 10 ? 2 : 3;
  if (t === 0 || Math.abs(a.length - b.length) > t) return Infinity;
  if (m <= 6 && a[0] !== b[0]) return Infinity; // kurze Wörter: Anfangsbuchstabe muss passen
  const d = osa(a, b);
  return d <= t ? d : Infinity;
}

const ALIAS = new Map(); // stem -> canon
DICT.forEach(([label, cat, ...aliases]) => {
  const canon = { id: stemOf(label), label, cat };
  [label, ...aliases].forEach((a) => {
    const st = stemOf(a);
    if (st && !ALIAS.has(st)) ALIAS.set(st, canon);
  });
});

// Ordnet Text einem bekannten Eintrag zu (oder null)
export function resolveItem(text) {
  const stem = stemOf(text);
  if (!stem) return { stem, canon: null };
  if (ALIAS.has(stem)) return { stem, canon: ALIAS.get(stem) };
  let best = null, bd = Infinity;
  for (const [s, c] of ALIAS) {
    const d = fuzzy(stem, s);
    if (d < bd) { bd = d; best = c; }
  }
  return { stem, canon: best };
}

export const catById = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));
