// Roster rules and data. No screen code here, so it can be tested with Node (test/logic.test.js).
(function (root) {
  const DUTY = {
    M5: { name: "Morning", time: "7 am to 7 pm", pts: 1, day: 1, night: 0 },
    K2: { name: "Night", time: "7 pm to 7 am", pts: 1, day: 0, night: 1 },
    M11: { name: "24 hours", time: "7 am to 7 am", pts: 2, day: 1, night: 1 },
  };
  const MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const DOW = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
  const pad = (n) => String(n).padStart(2, "0");
  const parse = (ym) => ({ y: +ym.slice(0, 4), m: +ym.slice(5, 7) - 1 });
  const ymOf = (y, m) => { const d = new Date(y, m, 1); return d.getFullYear() + "-" + pad(d.getMonth() + 1); };
  const shift = (ym, k) => { const { y, m } = parse(ym); return ymOf(y, m + k); };
  const daysIn = (ym) => { const { y, m } = parse(ym); return new Date(y, m + 1, 0).getDate(); };
  const dow = (ym, d) => { const { y, m } = parse(ym); return new Date(y, m, d).getDay(); };
  const label = (ym) => MON[parse(ym).m] + " " + parse(ym).y;
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  function blankState() {
    const people = [];
    for (let i = 1; i <= 8; i++) people.push({ id: "s" + i, g: "spec", name: "DR SPECIALIST " + i, emp: "", post: "", k: i > 4 ? "spec-2" : "spec-1" });
    for (let i = 1; i <= 6; i++) people.push({ id: "r" + i, g: "rmo", name: "DR MEDICAL OFFICER " + i, emp: "", post: "", k: "rmo-1" });
    return {
      v: 3,
      set: { theme: "blaze", font: "poppins", bold: true, showId: true, cross: "row" },
      groups: [
        { id: "spec", name: "Specialist", title: "MICU SPECIALIST ROSTER", m: 2, n: 2, pools: [{ id: "spec-1", name: "Senior Specialist", mark: "Sr" }, { id: "spec-2", name: "Junior Specialist", mark: "S" }] },
        { id: "rmo", name: "RMO", title: "MICU RMO ROSTER", m: 2, n: 1, pools: [{ id: "rmo-1", name: "RMO", mark: "R" }] },
      ],
      people, months: {}, reqs: [], fix: { "2027-01": people.slice(0, 8).map((p) => p.id) }, bal: newBal(),
    };
  }
  const newBal = () => ({ upto: "2027-01", open: {}, months: {} });

  // A number as WhatsApp wants it: country code and digits. 01XXXXXXXXX is read as Bangladesh. "" when it cannot be a number.
  function phone(t) {
    let n = String(t == null ? "" : t).replace(/[\u09E6-\u09EF]/g, (c) => c.charCodeAt(0) - 0x9e6).replace(/\D/g, "").replace(/^00/, "");
    if (/^01\d{9}$/.test(n)) n = "88" + n; else if (/^1[3-9]\d{8}$/.test(n)) n = "880" + n; else if (/^88001\d{9}$/.test(n)) n = "880" + n.slice(4);
    return /^[1-9]\d{7,14}$/.test(n) ? n : "";
  }

  // Turns anything read from storage, a backup file or a link into a safe, complete state (or null).
  function clean(o) {
    if (!o || typeof o !== "object" || !Array.isArray(o.groups) || !Array.isArray(o.people)) return null;
    const str = (x, n) => String(x == null ? "" : x).slice(0, n || 80);
    const key = (x) => str(x, 40).replace(/[^\w-]/g, "");
    const num = (x) => Math.max(0, Math.min(50, Math.round(+x) || 0));
    const b = blankState(), s = { v: 3, set: Object.assign(b.set), groups: [], people: [], months: {}, reqs: [] };
    if (o.set) for (const k of ["theme", "font"]) if (o.set[k]) s.set[k] = key(o.set[k]);
    if (o.set && phone(o.set.me)) s.set.me = phone(o.set.me); // own WhatsApp number, for the replies
    if (o.set && o.set.whyOut === false) s.set.whyOut = false;
    if (o.set) for (const k of ["bold", "showId"]) if (k in o.set) s.set[k] = !!o.set[k];
    if (o.set && o.set.cross === "mark") s.set.cross = "mark";
    for (const g of o.groups) if (g && key(g.id)) s.groups.push({ id: key(g.id), name: str(g.name, 40), title: str(g.title, 90), m: num(g.m), n: num(g.n), pools: (Array.isArray(g.pools) ? g.pools : []).filter((k) => k && key(k.id)).map((k) => ({ id: key(k.id), name: str(k.name, 40), mark: str(k.mark, 4) })) });
    if (!s.groups.length) return null;
    const person = (p) => ({ id: key(p.id), g: key(p.g), name: str(p.name, 60), emp: str(p.emp, 30), post: str(p.post, 40), k: key(p.k), gap: !!p.gap, ...(phone(p.ph) ? { ph: phone(p.ph) } : {}) });
    s.people = o.people.filter((p) => p && key(p.id)).map(person);
    // Data from before pools: each blank line between names started a new pool.
    const split = (list) => {
      for (const g of s.groups) {
        let i = 0; const a = list.filter((p) => p.g === g.id), old = a.some((p) => !g.pools.some((k) => k.id === p.k));
        if (old || !g.pools.length) for (const p of a) { p.k = g.id + "-" + (i + 1); if (p.gap) i++; }
        const n = new Set(a.map((p) => p.k)).size || 1;
        for (let j = 1; j <= Math.max(1, i + 1); j++) { const id = g.id + "-" + j; if (g.pools.some((k) => k.id === id) || (g.pools.length && !a.some((p) => p.k === id))) continue; if (j > 1 && !a.some((p) => p.k === id)) continue; g.pools.push(g.id === "spec" && n === 2 && j < 3 ? { id, name: ["Senior Specialist", "Junior Specialist"][j - 1], mark: ["Sr", "S"][j - 1] } : { id, name: n > 1 ? g.name + " " + j : g.name, mark: g.id === "rmo" ? "R" : g.name.slice(0, 1).toUpperCase() }); }
      }
      for (const p of list) delete p.gap;
    };
    split(s.people);
    if (!(o.v >= 2)) for (const g of s.groups) for (const k of g.pools) if (k.id === "rmo-1" && k.mark === "M") k.mark = "R"; // the first letter used for RMO
    const grid = (src, ym, fn) => {
      const out = {}, n = daysIn(ym);
      for (const pid of Object.keys(src || {})) {
        const row = {};
        for (const d of Object.keys(src[pid] || {})) { const v = fn(src[pid][d]); if (+d >= 1 && +d <= n && v) row[+d] = v; }
        if (Object.keys(row).length && key(pid)) out[key(pid)] = row;
      }
      return out;
    };
    for (const ym of Object.keys(o.months || {})) {
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(ym)) continue;
      const a = o.months[ym] || {}, m = newMonth();
      m.cells = grid(a.cells, ym, (v) => (DUTY[v] || v === "X" ? v : ""));
      m.off = grid(a.off, ym, (v) => (v ? 1 : 0)); // the X marks that are for official work
      for (const p of Object.keys(m.off)) { for (const d of Object.keys(m.off[p])) if ((m.cells[p] || {})[d] !== "X") delete m.off[p][d]; if (!Object.keys(m.off[p]).length) delete m.off[p]; }
      for (const g of Object.keys(a.xn || {})) { const x = a.xn[g] || {}; m.xn[key(g)] = { p: str(x.p, 1500), o: str(x.o, 1500) }; }
      m.lock = grid(a.lock, ym, (v) => (v ? 1 : 0));
      m.mark = grid(a.mark, ym, (v) => (["blue", "green", "pink", "yellow"].includes(v) ? v : ""));
      for (const k of ["dir", "title"]) for (const g of Object.keys(a[k] || {})) m[k][key(g)] = str(a[k][g], k === "dir" ? 4000 : 120);
      for (const g of Object.keys(a.need || {})) m.need[key(g)] = { m: num(a.need[g].m), n: num(a.need[g].n) };
      m.work = grid(a.work, ym, (v) => (poolOf(s, v) ? key(v) : ""));
      for (const k of Object.keys(a.extra || {})) if (poolOf(s, k) && Array.isArray(a.extra[k])) m.extra[k] = [...new Set(a.extra[k].map(key))].filter(Boolean);
      m.tag = grid(a.tag, ym, (v) => str(v, 8));
      for (const k of Object.keys(a.ltag || {})) if (poolOf(s, k)) for (const p of Object.keys(a.ltag[k] || {})) if (key(p) && a.ltag[k][p]) (m.ltag[k] = m.ltag[k] || {})[key(p)] = str(a.ltag[k][p], 8);
      // Before v3 the app chose the letter itself: keep what was shown, now as text that can be changed.
      if (!(o.v >= 3)) for (const p of Object.keys(m.work)) for (const k of Object.values(m.work[p])) { const x = poolOf(s, k); if (x.mark) (m.ltag[k] = m.ltag[k] || {})[p] = x.mark; }
      for (const d of Object.keys(a.why || {})) if (+d >= 1 && +d <= daysIn(ym) && a.why[d]) m.why[+d] = str(a.why[d], 120);
      if (Array.isArray(a.roll)) { m.roll = a.roll.filter((p) => p && key(p.id)).map(person); split(m.roll); }
      s.months[ym] = m;
    }
    // Who has which line of the fixed roster, from a month on. Before anybody chose: the order of the doctors list.
    s.fix = {}; for (const ym of Object.keys(o.fix || {})) if (YM.test(ym) && Array.isArray(o.fix[ym])) s.fix[ym] = Array.from({ length: 8 }, (_, i) => key(o.fix[ym][i]));
    if (!Object.keys(s.fix).length && s.groups.some((g) => g.id === "spec")) s.fix["2027-01"] = firstFix(s);
    // Extra duties: the old balance, and what was typed by hand for a month.
    const b0 = o.bal || {}, int = (v) => (v === "" || v == null || !Number.isFinite(+v) ? null : Math.max(-99, Math.min(999, Math.round(+v)))), ints = (a) => Object.fromEntries(Object.keys(a || {}).map((k) => [key(k), int(a[k])]).filter(([k, v]) => k && v != null));
    s.bal = { upto: YM.test(b0.upto) ? b0.upto : newBal().upto, open: ints(b0.open), months: {} };
    for (const ym of Object.keys(b0.months || {})) if (YM.test(ym)) { const x = ints((b0.months[ym] || {}).x); if (Object.keys(x).length) s.bal.months[ym] = { x }; }
    for (const r of Array.isArray(o.reqs) ? o.reqs : []) {
      if (!r || !/^\d{4}-\d\d$/.test(r.ym)) continue;
      s.reqs.push({ id: key(r.id) || uid(), pid: key(r.pid), ym: r.ym, days: days(r.days, r.ym), note: str(r.note, 500), done: !!r.done, at: +r.at || 0, ...(r.sig != null ? { sig: str(r.sig, 700) } : {}), ...(days(r.was, r.ym).length ? { was: days(r.was, r.ym) } : {}), ...(r.hid ? { hid: true } : {}) });
    }
    return s;
  }
  const YM = /^\d{4}-(0[1-9]|1[0-2])$/;
  const days = (a, ym) => [...new Set((Array.isArray(a) ? a : []).map(Number))].filter((d) => Number.isInteger(d) && d >= 1 && d <= daysIn(ym)).sort((x, y) => x - y);
  const newMonth = () => ({ cells: {}, lock: {}, mark: {}, dir: {}, title: {}, need: {}, work: {}, extra: {}, why: {}, tag: {}, ltag: {}, off: {}, xn: {} });
  const month = (s, ym) => s.months[ym] || newMonth();
  const monthRW = (s, ym) => s.months[ym] || (s.months[ym] = newMonth());
  // Pools are the parts of one sheet (Senior Specialist, Junior Specialist, RMO).
  const poolOf = (s, id) => { for (const g of s.groups) { const k = g.pools.find((x) => x.id === id); if (k) return { ...k, g: g.id }; } return null; };
  // A month whose name list was frozen keeps its own names and order.
  const everyone = (s, ym) => (s.months[ym] || {}).roll || s.people;
  function order(s, list, gid) {
    const g = s.groups.find((x) => x.id === gid), at = (p) => Math.max(0, g ? g.pools.findIndex((k) => k.id === p.k) : 0);
    return list.filter((p) => p.g === gid).map((p, i) => [p, i]).sort((a, b) => at(a[0]) - at(b[0]) || a[1] - b[1]).map((x) => x[0]);
  }
  // ----- the fixed roster of the specialists: the same 28 days again and again, from Friday 1 January 2027 -----
  // One text for each line, one letter for each day: M = M5, K = K2, F = M11. Lines 5 to 8 are the same as 1 to 4.
  const CYCLE = [".K.M.K...M.K.M.K.M.K.F.M.K.M", "F.M.K.M.K.M.K...M.K.M.K.M.K.", ".M.K.M.F.K.M.K.M.K.M...K.M.K", "..K.M.K.M.K.M.F.K.M.K.M.K.M."];
  function firstFix(s) { const g = s.groups.find((x) => x.id === "spec"), a = order(s, s.people, "spec"), [x, y] = g && g.pools.length > 1 ? [a.filter((p) => p.k !== g.pools[1].id), a.filter((p) => p.k === g.pools[1].id)] : [a.slice(0, 4), a.slice(4)]; return Array.from({ length: 8 }, (_, i) => ((i < 4 ? x[i] : y[i - 4]) || { id: "" }).id); }
  // Doctors' ids of the 8 lines in a month: the latest choice made for that month or before it.
  const fixWho = (s, ym) => { const k = Object.keys(s.fix || {}).sort(); return k.length ? s.fix[k.filter((x) => x <= ym).pop() || k[0]] : firstFix(s); };
  function fixed(line, ym, d) { const { y, m } = parse(ym), n = Math.round((Date.UTC(y, m, d) - Date.UTC(2027, 0, 1)) / 864e5); return { M: "M5", K: "K2", F: "M11" }[CYCLE[line % 4][((n % 28) + 28) % 28]] || ""; }
  function fixCount(line, ym) { const c = { M5: 0, K2: 0, M11: 0, total: 0 }; for (let d = 1; d <= daysIn(ym); d++) { const v = fixed(line, ym, d); if (v) { c[v]++; c.total += DUTY[v].pts; } } return c; }

  // ----- a finished month for the MICU Roster app: matched by ID, only M5, K2 and M11, one duty a day whatever post it was for -----
  // live = { people: [{id, name}], rosters: { id: { "01": "M5" } }, base: the roster as last uploaded there, or null }
  function livePlan(s, ym, live) {
    const N = daysIn(ym), ids = live.people.map((q) => q.id), low = (x) => String(x || "").trim().toLowerCase(), out = { rows: [], miss: [], twice: [], rest: [] }, seen = {};
    for (const g of s.groups) for (const p of roll(s, ym, g.id)) {
      const now = s.people.find((x) => x.id === p.id), emp = String((now || p).emp || p.emp || "").trim(), id = ids.includes(emp) ? emp : (ids.filter((x) => emp && low(x) === low(emp)).length === 1 && ids.find((x) => low(x) === low(emp))) || "";
      if (!id) { out.miss.push({ pid: p.id, name: p.name, emp, here: !!now }); continue; }
      if (seen[id]) { out.twice.push([seen[id], p.name, id]); continue; } seen[id] = p.name;
      const days = {}, was = live.rosters[id] || {}, base = live.base && live.base[id], diff = [];
      for (let d = 1; d <= N; d++) { const k = pad(d), v = get(s, ym, p.id, d), a = DUTY[was[k]] ? was[k] : "", b = DUTY[v] ? v : ""; if (b) days[k] = b; if (a !== b) diff.push({ d, a, b, own: !!base && a !== (DUTY[base[k]] ? base[k] : "") }); }
      out.rows.push({ pid: p.id, id, name: p.name, live: live.people.find((q) => q.id === id).name || "", was, days, diff });
    }
    for (const q of live.people) if (!seen[q.id]) out.rest.push(q);
    return out;
  }

  // ----- extra duties: typed by hand for each month, plus or minus. The app only adds them to the old balance. -----
  const extra = (s, ym, pid) => { const v = ((s.bal.months[ym] || {}).x || {})[pid]; return ym > s.bal.upto && v != null ? v : null; };
  // Balance of a doctor at the end of a month.
  const balance = (s, pid, to) => Object.keys(s.bal.months).reduce((n, ym) => n + (ym <= to ? extra(s, ym, pid) || 0 : 0), s.bal.open[pid] || 0);
  const roll = (s, ym, gid) => order(s, everyone(s, ym), gid);
  const get = (s, ym, pid, d) => ((month(s, ym).cells[pid] || {})[d]) || "";
  const flag = (s, ym, k, pid, d) => ((month(s, ym)[k][pid] || {})[d]) || "";
  function put(s, ym, k, pid, d, v) {
    const m = monthRW(s, ym), row = m[k][pid] || (m[k][pid] = {});
    if (v) row[d] = v; else delete row[d];
    if (!Object.keys(row).length) delete m[k][pid];
  }
  // Duty in another pool: the pool's id, or "" when it is in the doctor's own pool.
  function where(s, ym, p, d) { const w = flag(s, ym, "work", p.id, d); return w && w !== p.k && DUTY[get(s, ym, p.id, d)] && poolOf(s, w) ? w : ""; }
  const homeOf = (s, ym, pid) => everyone(s, ym).find((p) => p.id === pid);
  // The group a duty is counted for.
  const group = (s, ym, p, d) => { const w = where(s, ym, p, d); return w ? poolOf(s, w).g : p.g; };

  // The lines of a sheet from top to bottom. ex = the pool, when it is an added line for somebody from another pool.
  function lines(s, ym, gid) {
    const g = s.groups.find((x) => x.id === gid), home = roll(s, ym, gid), all = everyone(s, ym), N = daysIn(ym), out = [];
    g.pools.forEach((k, i) => {
      const a = home.filter((p) => p.k === k.id || (!i && !g.pools.some((x) => x.id === p.k))).map((p) => ({ ...p, ex: "" }));
      if (s.set.cross === "row") {
        const want = new Set(month(s, ym).extra[k.id] || []), row = month(s, ym).work;
        for (const pid of Object.keys(row)) if (Object.keys(row[pid]).some((d) => +d <= N && row[pid][d] === k.id)) want.add(pid);
        for (const p of all) if (want.has(p.id) && p.k !== k.id && (Object.keys(row[p.id] || {}).some((d) => where(s, ym, p, d) === k.id) || (month(s, ym).extra[k.id] || []).includes(p.id))) a.push({ ...p, ex: k.id });
      }
      if (a.length && out.length) out[out.length - 1].gap = true;
      a.forEach((r) => out.push({ ...r, pool: k.id, gap: false }));
    });
    return out;
  }
  // What a line shows on a day. A duty done in another roster stays on the doctor's own line.
  // In "row" style a duty in another part of the same sheet is shown on the added line only.
  function val(s, ym, r, d) {
    const v = get(s, ym, r.id, d), w = v && where(s, ym, r, d);
    return r.ex ? (w === r.ex ? v : "") : w && s.set.cross === "row" && poolOf(s, w).g === r.g ? "" : v;
  }
  // The text in brackets is the user's own: of one duty (tag), or of all duties on an added line (ltag). A single space = none.
  function tag(s, ym, r, d) {
    if (!DUTY[get(s, ym, r.id, d)]) return ""; const w = where(s, ym, r, d);
    return (flag(s, ym, "tag", r.id, d) || (w && (month(s, ym).ltag[w] || {})[r.id]) || "").trim();
  }
  const text = (s, ym, r, d) => { const v = val(s, ym, r, d), k = v && !r.ex && tag(s, ym, r, d); return v + (k ? ` (${k})` : ""); };
  // Move a duty to another pool ("" = own pool). The added line stays, even when emptied, until it is removed.
  function setWork(s, ym, pid, d, k) {
    put(s, ym, "work", pid, d, k);
    if (k) { const x = monthRW(s, ym).extra; if (!(x[k] || []).includes(pid)) x[k] = [...(x[k] || []), pid]; }
  }
  // v may carry its brackets, "M11 (S)". keep = a changed duty stays in the pool where it was, with its brackets.
  // "Xo" is an X for official work. A box holds plain "X" either way; only the colour differs.
  const code = (s, ym, r, d) => { const v = val(s, ym, r, d); return v === "X" && flag(s, ym, "off", r.id, d) ? "Xo" : v; };
  function setVal(s, ym, r, d, v, keep) {
    const off = v === "Xo"; if (off) v = "X";
    if (v || val(s, ym, r, d)) put(s, ym, "off", r.id, d, off ? 1 : "");
    const b = String(v).match(/^(M5|K2|M11) ?\((.+)\)$/); let to = "", t = "";
    if (b) { v = b[1]; t = b[2].slice(0, 8); for (const [k, x] of Object.entries(month(s, ym).ltag)) if (!to && x[r.id] === t && poolOf(s, k) && k !== r.k) to = k; }
    if (!v) { if (!val(s, ym, r, d)) return; for (const k of ["cells", "work", "lock", "tag"]) put(s, ym, k, r.id, d, ""); return; }
    put(s, ym, "cells", r.id, d, v);
    if (r.ex ? t || !DUTY[v] : !keep || !DUTY[v]) put(s, ym, "tag", r.id, d, DUTY[v] ? t : "");
    if (!keep || r.ex || !DUTY[v]) setWork(s, ym, r.id, d, DUTY[v] ? r.ex || to : "");
  }
  const need = (s, ym, g) => month(s, ym).need[g.id] || { m: g.m, n: g.n };
  const title = (s, ym, g) => month(s, ym).title[g.id] || `${g.title}, ${label(ym).toUpperCase()}`;
  const reqOn = (s, ym, pid, d) => s.reqs.find((r) => r.ym === ym && r.pid === pid && r.days.includes(d));

  // Keep old months as they were before the doctors list changes.
  function freeze(s, beforeYm) {
    for (const ym of Object.keys(s.months)) if (ym < beforeYm && !s.months[ym].roll && Object.keys(s.months[ym].cells).length) s.months[ym].roll = s.people.map((p) => ({ ...p }));
  }

  function count(s, ym, pid) {
    const c = { M5: 0, K2: 0, M11: 0, X: 0, total: 0, fri: 0 }, row = month(s, ym).cells[pid] || {};
    for (const d of Object.keys(row)) { const v = row[d]; c[v]++; if (DUTY[v]) { c.total += DUTY[v].pts; if (dow(ym, +d) === 5) c.fri += DUTY[v].pts; } }
    return c;
  }
  function cover(s, ym, g, d) {
    let m = 0, n = 0;
    for (const p of everyone(s, ym)) { const v = DUTY[get(s, ym, p.id, d)]; if (v && group(s, ym, p, d) === g.id) { m += v.day; n += v.night; } }
    return { m, n };
  }
  function progress(s, ym, g) {
    const q = need(s, ym, g), N = daysIn(ym); let have = 0;
    for (let d = 1; d <= N; d++) { const c = cover(s, ym, g, d); have += month(s, ym).why[d] && c.m + c.n ? q.m + q.n : Math.min(c.m, q.m) + Math.min(c.n, q.n); }
    const all = N * (q.m + q.n);
    return all ? Math.floor((100 * have) / all) : 100;
  }
  // Rest between two days running: "bad" = no gap at all, "soft" = only 12 hours after a 24 hour duty.
  function rest(prev, v) {
    if (!DUTY[prev] || !DUTY[v]) return "";
    if (DUTY[prev].night && DUTY[v].day) return "bad";
    return prev === "M11" && v === "K2" ? "soft" : "";
  }
  function cellIssue(s, ym, pid, d) {
    const v = get(s, ym, pid, d);
    if (!DUTY[v]) return null;
    const prev = d > 1 ? get(s, ym, pid, d - 1) : get(s, shift(ym, -1), pid, daysIn(shift(ym, -1)));
    const r = rest(prev, v);
    if (r === "bad") return { sev: "bad", text: `${v} starts as soon as the ${prev} of the day before ends` };
    if (reqOn(s, ym, pid, d)) return { sev: "bad", text: `${v} on a day they asked to be off` };
    if (r) return { sev: "soft", text: `${v} on the day after M11` };
    return null;
  }
  function issues(s, ym, g) {
    const out = [], q = need(s, ym, g), N = daysIn(ym);
    for (let d = 1; d <= N; d++) {
      const c = cover(s, ym, g, d);
      for (const [k, nm] of [["m", "Morning"], ["n", "Night"]]) {
        if (c[k] === q[k]) continue;
        // Another group with extra people that day may be covering.
        const spare = s.groups.reduce((t, o) => t + (o.id === g.id ? 0 : cover(s, ym, o, d)[k] - need(s, ym, o)[k]), 0);
        const diff = c[k] - q[k], why = diff < 0 && month(s, ym).why[d], ok = why ? false : diff < 0 ? spare >= -diff : -spare >= diff;
        out.push({ d, sev: ok || why || diff > 0 ? "soft" : "bad", kind: "cover", less: diff < 0, why: why || "", text: `${nm} has ${c[k]}, needs ${q[k]}` + (why ? `: ${why}` : ok ? (diff < 0 ? " (covered by the other roster)" : " (covering the other roster)") : "") });
      }
      for (const p of roll(s, ym, g.id)) { const i = cellIssue(s, ym, p.id, d); if (i) out.push({ d, pid: p.id, sev: i.sev, kind: "person", text: `${p.name}: ${i.text}` }); }
    }
    return out;
  }

  // ---------- copy and paste ----------
  // Reads a block copied from Excel, Sheets or this app (tab separated text).
  // Returns { cells: [[code]] } to place at the chosen box, or { named: [[line, day, code]], unknown: [names] }
  // when the block brings its own dates and names. null = no duties in it.
  function readBlock(text, people, N) {
    const lines = String(text).replace(/\r\n?/g, "\n").replace(/\n$/, "").split("\n").slice(0, 200).map((l) => l.split("\t").slice(0, 80).map((c) => c.trim().replace(/^"(.*)"$/s, "$1").trim()));
    const code = (c) => { const u = c.match(/^(m\s*5|k\s*2|m\s*11)\s*\((.+)\)$/i); if (u) return `${u[1].toUpperCase().replace(/\s/g, "")} (${u[2].trim()})`; const t = c.toUpperCase().replace(/\s+/g, ""); return DUTY[t] || t === "X" ? t : ["", "OFF", "N/A", "NA", "-", "."].includes(t) ? "" : null; };
    const W = Math.max(...lines.map((l) => l.length)), R = lines.map((l) => Array.from({ length: W }, (_, i) => l[i] || ""));
    const norm = (t) => t.toUpperCase().replace(/[^\p{L}\p{N}]/gu, "");
    const used = new Set(), who = (row, end) => { for (let i = 0; i < end; i++) { const t = norm(row[i]); if (!t) continue; const same = (x) => norm(x.name) === t || (x.emp && norm(x.emp) === t); let n = people.findIndex((x, j) => same(x) && !used.has(j)); if (n < 0) continue; used.add(n); return n; } return -1; };
    const dayOf = (c) => { const m = c.match(/^(\d{1,2})(?:[/.-]\d{1,2}[/.-]\d{2,4})?$/); return m ? +m[1] : 0; };
    if (!R.some((r) => r.some((c) => code(c)))) return R.some((r) => r.some((c) => code(c) === null)) ? null : { cells: R.map((r) => r.map(() => "")) };
    // A row of running dates: go by dates, and by names when they are there.
    for (let h = 0; h < Math.min(R.length, 6); h++) {
      const a = R[h].findIndex((c, i) => dayOf(c) && dayOf(R[h][i + 1] || "") === dayOf(c) + 1); if (a < 1) continue;
      let b = a; while (b + 1 < W && dayOf(R[h][b + 1]) === dayOf(R[h][b]) + 1) b++;
      const named = [], unknown = []; let hit = 0;
      for (const r of R.slice(h + 1)) {
        const p = who(r, a), lab = r.slice(0, a).find((c) => c);
        if (p < 0) { if (lab && r.slice(a, b + 1).some((c) => code(c))) unknown.push(lab); continue; }
        hit++; for (let i = a; i <= b; i++) { const d = dayOf(R[h][i]), v = code(r[i]); if (d <= N && v !== null) named.push([p, d, v]); }
      }
      if (hit) return { named, unknown };
    }
    // Otherwise drop name, ID, date and total cells around the duties.
    let rows = R, alien = (c) => code(c) === null;
    let l = 0, r = W - 1; const col = (i) => rows.map((x) => x[i]);
    while (l < r && col(l).some(alien) && !col(l).some((c) => code(c))) l++;
    while (r > l && col(r).some(alien) && !col(r).some((c) => code(c))) r--;
    rows = rows.map((x) => x.slice(l, r + 1)).filter((x) => x.some((c) => code(c)) || !x.some(alien));
    return { cells: rows.map((x) => x.map((c) => code(c) || "")) };
  }

  // ---------- requests from the MICU Roster app ----------
  // list = [{ ym, emp, name, days, note }], every request that is online now. Doctors are known by their ID.
  // Returns the new requests list, or null when nothing changed. was = X days accepted before the doctor changed the request.
  function takeReqs(s, list, thisYm, at) {
    const out = s.reqs.map((r) => ({ ...r })), here = new Set(); let n = 0;
    for (const q of list) {
      const id = `h${q.ym}_${q.emp}`.replace(/[^\w-]/g, ""), d = days(q.days, q.ym), note = String(q.note || "").slice(0, 500), p = s.people.find((x) => x.emp && x.emp === q.emp), sig = d.join() + "|" + note;
      here.add(id); if (!p) continue; const e = out.find((r) => r.id === id);
      if (!e) { if (q.ym >= thisYm && sig !== "|") { out.push({ id, pid: p.id, ym: q.ym, days: d, note, done: false, at, sig }); n++; } }
      else if (e.sig !== sig || e.pid !== p.id) { if (e.done && !e.hid) e.was = e.days; Object.assign(e, { pid: p.id, days: d, note, done: false, at, sig }); delete e.hid; n++; }
    }
    for (const e of out.slice()) if (e.sig && !here.has(e.id)) {
      n++; if (e.done && e.days.length) Object.assign(e, { was: e.days, days: [], note: "Taken back", done: false, sig: "", at }); else out.splice(out.indexOf(e), 1);
    }
    return n ? out : null;
  }
  // The doctor a name most likely means, or null when it is not clear.
  function guess(s, name) {
    const w = (t) => String(t).toLowerCase().replace(/\b(dr|md|prof)\b\.?/g, " ").split(/[^\p{L}\p{N}]+/u).filter((x) => x.length > 2), a = w(name);
    const sc = s.people.filter((p) => !p.emp).map((p) => [w(p.name).filter((x) => a.includes(x)).length, p]).sort((x, y) => y[0] - x[0]);
    return sc.length && sc[0][0] > 0 && (sc.length < 2 || sc[0][0] > sc[1][0]) ? sc[0][1] : null;
  }

  // ---------- links ----------
  const CH = { M5: "5", K2: "2", M11: "1", X: "X" }, HC = { 5: "M5", 2: "K2", 1: "M11", X: "X" };
  const rowOut = (row, N) => { let t = ""; for (let d = 1; d <= N; d++) t += CH[(row || {})[d]] || "."; return t.replace(/\.+$/, ""); };
  const rowIn = (t, N) => { const r = {}; String(t || "").slice(0, N).split("").forEach((c, i) => { if (HC[c]) r[i + 1] = HC[c]; }); return r; };
  const b64 = (u) => { let b = ""; for (const x of u) b += String.fromCharCode(x); return btoa(b).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
  const unb64 = (t) => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
  const enc = (o) => b64(new TextEncoder().encode(JSON.stringify(o)));
  const thru = async (u, s) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(s)).arrayBuffer());
  const good = (o) => (o && ["fill", "duty", "ask", "req"].includes(o.t) && /^\d{4}-(0[1-9]|1[0-2])$/.test(o.ym) ? o : null);
  // The end of a link: "#z=" squeezed, or "#d=" plain when that is shorter or the browser is old.
  async function pack(o) {
    const d = "#d=" + enc(o);
    try { const z = "#z=" + b64(await thru(new TextEncoder().encode(JSON.stringify(o)), new CompressionStream("deflate-raw"))); return z.length < d.length ? z : d; } catch (e) { return d; }
  }
  // Finds and opens a link inside any text, such as a whole WhatsApp message.
  async function unpack(t) {
    const m = String(t).match(/#z=([\w-]{1,40000})/); if (!m) return dec(t);
    try { return good(JSON.parse(new TextDecoder().decode(await thru(unb64(m[1]), new DecompressionStream("deflate-raw"))))); } catch (e) { return null; }
  }
  function dec(t) {
    try {
      const m = String(t).match(/#d=([\w-]+)/) || String(t).trim().match(/^([\w-]{12,})$/); if (!m) return null;
      return good(JSON.parse(new TextDecoder().decode(unb64(m[1]))));
    } catch (e) { return null; }
  }

  root.L = { DUTY, MON, DOW, pad, parse, ymOf, shift, daysIn, dow, label, uid, blankState, clean, days, newMonth, month, monthRW, roll, everyone, order, poolOf, where, group, homeOf, lines, val, code, tag, text, setVal, setWork, get, flag, put, need, title, reqOn, freeze, count, cover, progress, rest, cellIssue, issues, rowOut, rowIn, readBlock, enc, dec, pack, unpack, phone, takeReqs, guess, fixWho, fixed, fixCount, extra, balance, livePlan };
  if (typeof module !== "undefined") module.exports = root.L;
})(typeof window !== "undefined" ? window : globalThis);
