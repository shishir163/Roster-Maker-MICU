// The same roster on every device of one account, live, through Firebase.
// The browser copy (store.js) stays the one the screens use. This file sends its changes and brings in the others.
// Firestore: rosters/{account}/parts/main = settings, rosters, doctors, requests; parts/2027-01 = one month.
(function (root) {
  const canon = (v) => (Array.isArray(v) ? v.map(canon) : v && typeof v === "object" ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, canon(v[k])])) : v);
  const same = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));
  const map = (v) => v && typeof v === "object" && !Array.isArray(v);
  const copy = (v) => JSON.parse(JSON.stringify(v));

  // State <-> documents.
  const split = (s) => { const { months, ...main } = copy(s); return { main, ...months }; };
  const join = (docs) => { const { main, ...months } = copy(docs); return { ...main, months }; };
  // What changed from a to b, box by box: [[path], value], value undefined = removed. Lists count as one value.
  function diff(a, b, at = [], out = []) {
    for (const k of new Set([...Object.keys(a || {}), ...Object.keys(b || {})])) {
      const x = (a || {})[k], y = (b || {})[k], p = [...at, k];
      if (map(y) && (map(x) || x === undefined)) { if (x === undefined && !Object.keys(y).length) { if (!at.length) out.push([p, {}]); } else diff(x || {}, y, p, out); }
      else if (y === undefined) { if (!(map(x) && !diff({}, x).length)) out.push([p, undefined]); }
      else if (!same(x, y)) out.push([p, y]);
    }
    return out;
  }
  function apply(docs, ch) {
    const o = copy(docs);
    for (const [p, v] of ch) {
      let x = o; for (const k of p.slice(0, -1)) x = map(x[k]) ? x[k] : (x[k] = {});
      if (v === undefined) delete x[p[p.length - 1]]; else x[p[p.length - 1]] = copy(v);
    }
    return o;
  }
  // Three-way: my changes since the last online copy, put on top of what is online now.
  const merge = (base, mine, online) => { const ch = diff(base, mine); return { ch, docs: apply(online, ch) }; };

  const KEY = "roster-maker-online"; // { uid, docs }: the last online copy seen here
  function start(cfg, h) {
    let F, auth, db, user = null, stop = null, stopQ = () => {}, base = Store.load(KEY), timer = 0, wait = null, asked = false;
    const st = { mode: "loading", email: "", text: "" };
    const set = (mode, text) => { if (st.mode === mode && st.text === (text || "")) return; st.mode = mode; st.text = text || ""; h.status(st); };
    const keep = (docs) => { base = { uid: user.uid, docs }; Store.save(base, KEY); };
    const joined = () => base && user && base.uid === user.uid;

    async function send(ch) {
      if (!ch.length) return;
      const b = F.writeBatch(db), by = {}; for (const [p, v] of ch) (by[p[0]] = by[p[0]] || []).push([p.slice(1), v]);
      for (const id in by) {
        const ref = F.doc(db, "rosters", user.uid, "parts", id), whole = by[id].find((x) => !x[0].length);
        if (whole && whole[1] === undefined) { b.delete(ref); continue; }
        if (whole) { b.set(ref, whole[1]); continue; }
        // Only the boxes that changed are sent, so two devices do not undo each other.
        const o = {}, f = [];
        for (const [p, v] of by[id]) { let x = o; for (const k of p.slice(0, -1)) x = x[k] = x[k] || {}; x[p[p.length - 1]] = v === undefined ? F.deleteField() : copy(v); f.push(new F.FieldPath(...p)); }
        b.set(ref, o, { mergeFields: f });
      }
      try { await b.commit(); } catch (e) { console.error(e); set("error", "Online saving failed: " + (e.code || e.message)); }
    }
    function flush() { clearTimeout(timer); timer = 0; if (joined() && stop) send(diff(base.docs, split(h.get()))); }

    function arrived(snap) {
      const online = {}; snap.forEach((d) => { online[d.id] = d.data(); });
      const none = !online.main, cached = snap.metadata.fromCache;
      if (!joined()) {
        if (cached) return set("waiting", "Connecting");
        if (none) { keep({}); set("saving"); return flush(); } // first device: its roster goes online
        const mine = split(h.get());
        if (h.blank() || same(mine, online)) { keep(online); h.replace(join(online)); return set("ok"); }
        wait = online; if (!asked) { asked = true; h.ask(); } return set("choose", "Choose which roster to keep");
      }
      if (none && (cached || Object.keys(base.docs).length)) { if (!cached) set("error", "The online roster is empty. This device still has its copy."); return; }
      const m = merge(base.docs, split(h.get()), online), news = !!diff(split(h.get()), m.docs).length;
      if (news && h.busy()) { clearTimeout(arrived.t); arrived.t = setTimeout(() => arrived(snap), 700); return; } // not while somebody is typing
      clearTimeout(arrived.t); keep(online);
      if (news) h.replace(join(m.docs));
      if (m.ch.length) send(m.ch);
      set(cached ? "offline" : snap.metadata.hasPendingWrites || m.ch.length ? "saving" : "ok");
    }
    function listen() {
      if (stop) stop(); asked = false; stopQ();
      // Requests that doctors write in the MICU Roster app. Only the admin account may read them all.
      stopQ = F.onSnapshot(F.collection(db, "requests"), { includeMetadataChanges: true }, (q) => { if (!q.metadata.fromCache) h.requests(q.docs.map((d) => d.data())); }, (e) => console.warn("requests", e.code));
      stop = F.onSnapshot(F.collection(db, "rosters", user.uid, "parts"), { includeMetadataChanges: true }, arrived, (e) => { console.error(e); stop = null; set("error", e.code === "permission-denied" ? "Firebase refused. Check that the rules are published." : "Online saving stopped: " + (e.code || e.message)); });
    }
    const words = (e) => ({ "auth/invalid-credential": "The email or password is not right", "auth/wrong-password": "The email or password is not right", "auth/user-not-found": "No account with this email", "auth/email-already-in-use": "This email already has an account. Press Sign in.", "auth/weak-password": "Use a longer password", "auth/invalid-email": "Check the email", "auth/network-request-failed": "No internet", "auth/too-many-requests": "Too many tries. Wait a little.", "auth/operation-not-allowed": "Email sign-in is not switched on in Firebase", "auth/admin-restricted-operation": "New accounts are switched off" }[e.code] || e.code || e.message);
    const tell = (p) => p.catch((e) => { throw new Error(words(e)); });
    const ready = (async () => {
      F = await import(new URL("js/firebase.js", document.baseURI));
      const app = F.initializeApp(cfg, "roster-maker");
      auth = F.initializeAuth(app, { persistence: [F.indexedDBLocalPersistence, F.browserLocalPersistence] });
      db = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) });
      if (cfg.emulator) { F.connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true }); F.connectFirestoreEmulator(db, "127.0.0.1", 8080); }
      F.onAuthStateChanged(auth, (u) => { user = u; st.email = u ? u.email : ""; if (u) { set("waiting", "Connecting"); listen(); } else { stopQ(); if (stop) stop(); stop = null; set("out", base ? "Signed out" : ""); } });
    })();
    ready.catch((e) => { console.error(e); set("error", "Online saving could not start. The roster is still kept here."); });
    addEventListener("pagehide", flush); document.addEventListener("visibilitychange", () => { if (document.hidden) flush(); });
    addEventListener("offline", () => { if (user && st.mode !== "choose") set("offline"); });
    // ----- the MICU Roster app, in the same Firebase project: people/{ID}, roster/{month}_{ID}, months/{month}.base = the roster as uploaded -----
    const hubWords = (e) => { throw new Error(e.code === "permission-denied" ? "Only the MICU Roster admin account can do this" : e.code === "unavailable" ? "No internet" : e.code || e.message); };
    async function hubRead(ym) {
      const get = (q) => F.getDocsFromServer(q), at = F.collection;
      const [p, r, m] = await Promise.all([get(at(db, "people")), get(F.query(at(db, "roster"), F.where("month", "==", ym))), get(F.query(at(db, "months")))]).catch(hubWords);
      const people = p.docs.map((d) => ({ id: d.id, name: d.data().name || "", order: d.data().order || 0 })).sort((a, b) => a.order - b.order), rosters = {}; r.forEach((d) => { rosters[d.data().emp] = d.data().days || {}; });
      const x = m.docs.find((d) => d.id === ym); return { people, rosters, base: (x && x.data().base) || null };
    }
    // rows: [{ id, was, days }]. Nothing is written if a doctor changed one of these rows since it was read (was).
    // base: what counts as the original roster there from now on; without it, the sent rows do.
    async function hubWrite(ym, rows, live, base) {
      await F.runTransaction(db, async (t) => {
        const ref = (id) => F.doc(db, "roster", ym + "_" + id), got = await Promise.all(rows.map((r) => t.get(ref(r.id))));
        got.forEach((d, i) => { if (!same(d.exists() ? d.data().days || {} : {}, rows[i].was)) throw Object.assign(new Error("changed"), { code: "changed" }); });
        for (const r of rows) t.set(ref(r.id), { month: ym, emp: r.id, days: r.days, updatedAt: F.serverTimestamp(), updatedBy: "ADMIN" });
        t.set(F.doc(F.collection(db, "log")), { ts: F.serverTimestamp(), ym, kind: "import", by: "ADMIN", byName: "Admin, from Roster Maker", uid: user.uid, count: rows.length });
        const b = base || { ...live.rosters, ...(live.base || {}), ...Object.fromEntries(rows.map((r) => [r.id, r.days])) };
        t.set(F.doc(db, "months", ym), { base: b, baseAt: F.serverTimestamp() }, { mergeFields: ["base", "baseAt"] });
      }).catch((e) => { if (e.code === "changed") throw e; hubWords(e); });
    }
    return {
      st, hubRead, hubWrite,
      changed() { if (!user || st.mode === "choose") return; if (st.mode === "ok") set("saving"); clearTimeout(timer); timer = setTimeout(flush, 350); },
      reload() { base = Store.load(KEY); }, // another tab moved on
      signIn: async (e, p) => { await ready; await tell(F.signInWithEmailAndPassword(auth, e, p)); },
      signUp: async (e, p) => { await ready; await tell(F.createUserWithEmailAndPassword(auth, e, p)); },
      reset: async (e) => { await ready; await tell(F.sendPasswordResetEmail(auth, e)); },
      retry() { if (user) { set("waiting", "Connecting"); listen(); } },
      choose(online) {
        if (!wait) return; const o = wait; wait = null; asked = false;
        keep(o); if (online) { h.replace(join(o)); set("ok"); } else { set("saving"); flush(); }
      },
      async signOut(clear) { flush(); stopQ(); if (stop) stop(); stop = null; await F.signOut(auth); if (clear) { await F.terminate(db); await F.clearIndexedDbPersistence(db).catch(() => {}); Store.clear(); location.reload(); } },
    };
  }
  root.Cloud = { start, split, join, diff, apply, merge, same };
  if (typeof module !== "undefined") module.exports = root.Cloud;
})(typeof window !== "undefined" ? window : globalThis);
