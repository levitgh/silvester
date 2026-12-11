// Datenhaltung: Firebase Realtime Database (live für alle) oder lokaler Demo-Modus.
const ROOT = "silvester";
const FB = "https://www.gstatic.com/firebasejs/10.12.2/";

export async function createStore(databaseURL, onData) {
  if (databaseURL) return firebaseStore(databaseURL, onData);
  return localStore(onData);
}

async function firebaseStore(databaseURL, onData) {
  const { initializeApp } = await import(FB + "firebase-app.js");
  const db_ = await import(FB + "firebase-database.js");
  const { getDatabase, ref, onValue, push, set, update, remove, serverTimestamp } = db_;
  const app = initializeApp({ databaseURL });
  const db = getDatabase(app);

  let first = true;
  await new Promise((resolve, reject) => {
    onValue(
      ref(db, ROOT),
      (snap) => {
        onData(normalize(snap.val()));
        if (first) { first = false; resolve(); }
      },
      (err) => { if (first) reject(err); else console.error(err); }
    );
  });

  return {
    mode: "live",
    addUser: (key, name) => set(ref(db, `${ROOT}/users/${key}`), { name, ts: serverTimestamp() }),
    addEntry: (entry) => push(ref(db, `${ROOT}/entries`), { ...entry, ts: serverTimestamp() }),
    removeEntry: (id) => remove(ref(db, `${ROOT}/entries/${id}`)),
    setEats: (key, eats) => set(ref(db, `${ROOT}/users/${key}/eats`), eats),
    updateEntry: (id, obj) => update(ref(db, `${ROOT}/entries/${id}`), obj),
    addBring: (b) => push(ref(db, `${ROOT}/bring`), { ...b, ts: serverTimestamp() }),
    removeBring: (id) => remove(ref(db, `${ROOT}/bring/${id}`)),
    setOverride: (key, obj) => update(ref(db, `${ROOT}/overrides/${key}`), obj),
  };
}

function localStore(onData) {
  const KEY = "silvester-demo-db";
  const chan = "BroadcastChannel" in window ? new BroadcastChannel(KEY) : null;
  const read = () => {
    try { return normalize(JSON.parse(localStorage.getItem(KEY))); } catch { return normalize(null); }
  };
  const write = (d) => {
    try { localStorage.setItem(KEY, JSON.stringify(d)); } catch {}
    onData(read());
    chan && chan.postMessage("changed");
  };
  chan && (chan.onmessage = () => onData(read()));
  onData(read());
  const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  return {
    mode: "demo",
    addUser: async (key, name) => { const d = read(); d.users[key] = { name, ts: Date.now() }; write(d); },
    addEntry: async (entry) => { const d = read(); d.entries[id()] = { ...entry, ts: Date.now() }; write(d); },
    removeEntry: async (eid) => { const d = read(); delete d.entries[eid]; write(d); },
    setEats: async (key, eats) => { const d = read(); if (d.users[key]) { d.users[key].eats = eats; write(d); } },
    updateEntry: async (eid, obj) => { const d = read(); if (d.entries[eid]) { Object.assign(d.entries[eid], obj); write(d); } },
    addBring: async (b) => { const d = read(); d.bring[id()] = { ...b, ts: Date.now() }; write(d); },
    removeBring: async (bid) => { const d = read(); delete d.bring[bid]; write(d); },
    setOverride: async (key, obj) => {
      const d = read(); const cur = { ...(d.overrides[key] || {}) };
      for (const [k, v] of Object.entries(obj)) { if (v === null) delete cur[k]; else cur[k] = v; }
      d.overrides[key] = cur; write(d);
    },
  };
}

function normalize(v) {
  v = v || {};
  return { users: v.users || {}, entries: v.entries || {}, bring: v.bring || {}, overrides: v.overrides || {} };
}
