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
    for (let i = 1; i <= 8; i++) people.push({ id: "s" + i, g: "spec", name: "DR SPECIALIST " + i, emp: "", gap: i === 4 });
    for (let i = 1; i <= 6; i++) people.push({ id: "r" + i, g: "rmo", name: "DR MEDICAL OFFICER " + i, emp: "", gap: false });
    return {
      v: 1,
      set: { theme: "blaze", font: "poppins", bold: true, showId: true },
      groups: [
        { id: "spec", name: "Specialist", title: "MICU SPECIALIST ROSTER", m: 2, n: 2 },
        { id: "rmo", name: "RMO", title: "MICU RMO ROSTER", m: 2, n: 1 },
      ],
      people, months: {}, reqs: [],
    };
  }

  // Turns anything read from storage, a backup file or a link into a safe, complete state (or null).
  function clean(o) {
    if (!o || typeof o !== "object" || !Array.isArray(o.groups) || !Array.isArray(o.people)) return null;
    const str = (x, n) => String(x == null ? "" : x).slice(0, n || 80);
    const key = (x) => str(x, 40).replace(/[^\w-]/g, "");
    const num = (x) => Math.max(0, Math.min(50, Math.round(+x) || 0));
    const b = blankState(), s = { v: 1, set: Object.assign(b.set), groups: [], people: [], months: {}, reqs: [] };
    if (o.set) for (const k of ["theme", "font"]) if (o.set[k]) s.set[k] = key(o.set[k]);
    if (o.set) for (const k of ["bold", "showId"]) if (k in o.set) s.set[k] = !!o.set[k];
    for (const g of o.groups) if (g && key(g.id)) s.groups.push({ id: key(g.id), name: str(g.name, 40), title: str(g.title, 90), m: num(g.m), n: num(g.n) });
    if (!s.groups.length) return null;
    const person = (p) => ({ id: key(p.id), g: key(p.g), name: str(p.name, 60), emp: str(p.emp, 30), gap: !!p.gap });
    s.people = o.people.filter((p) => p && key(p.id)).map(person);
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
      m.lock = grid(a.lock, ym, (v) => (v ? 1 : 0));
      m.mark = grid(a.mark, ym, (v) => (["blue", "green", "pink", "yellow"].includes(v) ? v : ""));
      for (const k of ["dir", "title"]) for (const g of Object.keys(a[k] || {})) m[k][key(g)] = str(a[k][g], k === "dir" ? 4000 : 120);
      for (const g of Object.keys(a.need || {})) m.need[key(g)] = { m: num(a.need[g].m), n: num(a.need[g].n) };
      if (Array.isArray(a.roll)) m.roll = a.roll.filter((p) => p && key(p.id)).map(person);
      s.months[ym] = m;
    }
    for (const r of Array.isArray(o.reqs) ? o.reqs : []) {
      if (!r || !/^\d{4}-\d\d$/.test(r.ym)) continue;
      s.reqs.push({ id: key(r.id) || uid(), pid: key(r.pid), ym: r.ym, days: days(r.days, r.ym), note: str(r.note, 500), done: !!r.done, at: +r.at || 0 });
    }
    return s;
  }
  const days = (a, ym) => [...new Set((Array.isArray(a) ? a : []).map(Number))].filter((d) => Number.isInteger(d) && d >= 1 && d <= daysIn(ym)).sort((x, y) => x - y);
  const newMonth = () => ({ cells: {}, lock: {}, mark: {}, dir: {}, title: {}, need: {} });
  const month = (s, ym) => s.months[ym] || newMonth();
  const monthRW = (s, ym) => s.months[ym] || (s.months[ym] = newMonth());
  // A month whose name list was frozen keeps its own names and order.
  const roll = (s, ym, g) => ((s.months[ym] || {}).roll || s.people).filter((p) => p.g === g);
  const get = (s, ym, pid, d) => ((month(s, ym).cells[pid] || {})[d]) || "";
  const flag = (s, ym, k, pid, d) => ((month(s, ym)[k][pid] || {})[d]) || "";
  function put(s, ym, k, pid, d, v) {
    const m = monthRW(s, ym), row = m[k][pid] || (m[k][pid] = {});
    if (v) row[d] = v; else delete row[d];
    if (!Object.keys(row).length) delete m[k][pid];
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
    for (const p of roll(s, ym, g.id)) { const v = DUTY[get(s, ym, p.id, d)]; if (v) { m += v.day; n += v.night; } }
    return { m, n };
  }
  function progress(s, ym, g) {
    const q = need(s, ym, g), N = daysIn(ym); let have = 0;
    for (let d = 1; d <= N; d++) { const c = cover(s, ym, g, d); have += Math.min(c.m, q.m) + Math.min(c.n, q.n); }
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
        const diff = c[k] - q[k], ok = diff < 0 ? spare >= -diff : -spare >= diff;
        out.push({ d, sev: ok || diff > 0 ? "soft" : "bad", kind: "cover", text: `${nm} has ${c[k]}, needs ${q[k]}` + (ok ? (diff < 0 ? " (covered by the other roster)" : " (covering the other roster)") : "") });
      }
      for (const p of roll(s, ym, g.id)) { const i = cellIssue(s, ym, p.id, d); if (i) out.push({ d, pid: p.id, sev: i.sev, kind: "person", text: `${p.name}: ${i.text}` }); }
    }
    return out;
  }

  // ---------- automatic draft ----------
  // Fills only empty cells. Placed duties and X stay. style: "12" | "fri" | "24" | "mix".
  function draft(s, ym, g, style, rnd) {
    rnd = rnd || Math.random;
    const P = roll(s, ym, g.id), n = P.length, N = daysIn(ym), q = need(s, ym, g);
    if (!n) return {};
    const V = ["", "M5", "K2", "M11"], DAY = [0, 1, 0, 1], NIG = [0, 0, 1, 1], PTS = [0, 1, 1, 2];
    const isFri = []; for (let d = 1; d <= N; d++) isFri[d] = dow(ym, d) === 5;
    const pm = shift(ym, -1), nm = shift(ym, 1);
    const free = [], A = [], next = [];
    P.forEach((p, i) => {
      free[i] = []; A[i] = [Math.max(0, V.indexOf(get(s, pm, p.id, daysIn(pm))))];
      next[i] = Math.max(0, V.indexOf(get(s, nm, p.id, 1)));
      for (let d = 1; d <= N; d++) { const v = get(s, ym, p.id, d); A[i][d] = Math.max(0, V.indexOf(v)); free[i][d] = !v && !reqOn(s, ym, p.id, d); }
    });
    const T = (N * (q.m + q.n)) / n;
    const clash = (a, b) => (a && b ? (NIG[a] && DAY[b] ? 3000 : a === 3 && b === 2 ? 500 : 7) : 0);
    function pc(i) {
      const a = A[i]; let c = 0, pts = 0, m5 = 0, k2 = 0, m11 = 0, fri = 0, run = a[0] ? 1 : 0;
      for (let d = 1; d <= N; d++) {
        const v = a[d];
        if (!v) { run = 0; continue; }
        pts += PTS[v]; if (v === 1) m5++; else if (v === 2) k2++; else m11++;
        if (isFri[d]) fri += PTS[v];
        c += clash(a[d - 1], v); if (++run > 2) c += 45;
        if (d > 2 && v === 3 && a[d - 2] === 3) c += 14;
        if (free[i][d]) {
          if (style === "12" && v === 3) c += 60;
          if (style === "24" && v !== 3) c += 30;
          if (style === "fri" && (v === 3) !== isFri[d]) c += 60;
        }
      }
      c += clash(a[N], next[i]);
      return c + 14 * (pts - T) * (pts - T) + 2 * (m5 - k2) * (m5 - k2) + 5 * m11 * m11 + 4 * fri * fri;
    }
    const cm = [], cn = [], dc = (m, k) => 2000 * (Math.abs(m - q.m) + Math.abs(k - q.n));
    for (let d = 1; d <= N; d++) { cm[d] = cn[d] = 0; for (let i = 0; i < n; i++) { cm[d] += DAY[A[i][d]]; cn[d] += NIG[A[i][d]]; } }
    const slots = []; for (let d = 1; d <= N; d++) for (let i = 0; i < n; i++) if (free[i][d]) slots.push([i, d]);
    if (!slots.length) return {};
    const cost = P.map((_, i) => pc(i)), IT = 220000; let tot = 0, best = Infinity, keep = null;
    for (const c of cost) tot += c; for (let d = 1; d <= N; d++) tot += dc(cm[d], cn[d]);
    for (let t = 0; t < IT; t++) {
      const temp = 2500 * Math.pow(0.0004, t / IT), [i, d] = slots[(rnd() * slots.length) | 0], j = (rnd() * n) | 0, r = rnd();
      const oi = A[i][d], oj = A[j][d]; let ni = oi, nj = oj;
      if (r < 0.3 || j === i || !free[j][d]) { ni = (rnd() * 4) | 0; }
      else if (r < 0.75) { ni = oj; nj = oi; }
      else if (oi && oj && oi + oj === 3) { ni = 3; nj = 0; }
      else if (oi + oj === 3) { ni = rnd() < 0.5 ? 1 : 2; nj = 3 - ni; }
      else continue;
      if (ni === oi && nj === oj) continue;
      const m2 = cm[d] + DAY[ni] - DAY[oi] + DAY[nj] - DAY[oj], n2 = cn[d] + NIG[ni] - NIG[oi] + NIG[nj] - NIG[oj];
      A[i][d] = ni; if (j !== i) A[j][d] = nj;
      const ci = pc(i), cj = j !== i ? pc(j) : 0;
      const delta = ci - cost[i] + (j !== i ? cj - cost[j] : 0) + dc(m2, n2) - dc(cm[d], cn[d]);
      if (delta <= 0 || rnd() < Math.exp(-delta / temp)) {
        cost[i] = ci; if (j !== i) cost[j] = cj; cm[d] = m2; cn[d] = n2; tot += delta;
        if (t > IT * 0.6 && tot < best - 1e-6) { best = tot; keep = A.map((a) => a.slice()); }
      } else { A[i][d] = oi; if (j !== i) A[j][d] = oj; }
    }
    const R = keep || A, out = {};
    P.forEach((p, i) => { for (let d = 1; d <= N; d++) if (free[i][d] && R[i][d]) (out[p.id] = out[p.id] || {})[d] = V[R[i][d]]; });
    return out;
  }

  // ---------- copy and paste ----------
  // Reads a block copied from Excel, Sheets or this app (tab separated text).
  // Returns { cells: [[code]] } to place at the chosen box, or { named: [[pid, day, code]], unknown: [names] }
  // when the block brings its own dates and names. null = no duties in it.
  function readBlock(text, people, N) {
    const lines = String(text).replace(/\r\n?/g, "\n").replace(/\n$/, "").split("\n").slice(0, 200).map((l) => l.split("\t").slice(0, 80).map((c) => c.trim().replace(/^"(.*)"$/s, "$1").trim()));
    const code = (c) => { const t = c.toUpperCase().replace(/\s+/g, ""); return DUTY[t] || t === "X" ? t : ["", "OFF", "N/A", "NA", "-", "."].includes(t) ? "" : null; };
    const W = Math.max(...lines.map((l) => l.length)), R = lines.map((l) => Array.from({ length: W }, (_, i) => l[i] || ""));
    const norm = (t) => t.toUpperCase().replace(/[^\p{L}\p{N}]/gu, "");
    const who = (row, end) => { for (let i = 0; i < end; i++) { const t = norm(row[i]); const p = t && people.find((x) => norm(x.name) === t || (x.emp && norm(x.emp) === t)); if (p) return p; } return null; };
    const dayOf = (c) => { const m = c.match(/^(\d{1,2})(?:[/.-]\d{1,2}[/.-]\d{2,4})?$/); return m ? +m[1] : 0; };
    if (!R.some((r) => r.some((c) => code(c)))) return R.some((r) => r.some((c) => code(c) === null)) ? null : { cells: R.map((r) => r.map(() => "")) };
    // A row of running dates: go by dates, and by names when they are there.
    for (let h = 0; h < Math.min(R.length, 6); h++) {
      const a = R[h].findIndex((c, i) => dayOf(c) && dayOf(R[h][i + 1] || "") === dayOf(c) + 1); if (a < 1) continue;
      let b = a; while (b + 1 < W && dayOf(R[h][b + 1]) === dayOf(R[h][b]) + 1) b++;
      const named = [], unknown = []; let hit = 0;
      for (const r of R.slice(h + 1)) {
        const p = who(r, a), lab = r.slice(0, a).find((c) => c);
        if (!p) { if (lab && r.slice(a, b + 1).some((c) => code(c))) unknown.push(lab); continue; }
        hit++; for (let i = a; i <= b; i++) { const d = dayOf(R[h][i]), v = code(r[i]); if (d <= N && v !== null) named.push([p.id, d, v]); }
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

  // ---------- links ----------
  const CH = { M5: "5", K2: "2", M11: "1", X: "X" }, HC = { 5: "M5", 2: "K2", 1: "M11", X: "X" };
  const rowOut = (row, N) => { let t = ""; for (let d = 1; d <= N; d++) t += CH[(row || {})[d]] || "."; return t.replace(/\.+$/, ""); };
  const rowIn = (t, N) => { const r = {}; String(t || "").slice(0, N).split("").forEach((c, i) => { if (HC[c]) r[i + 1] = HC[c]; }); return r; };
  function enc(o) { let b = ""; for (const x of new TextEncoder().encode(JSON.stringify(o))) b += String.fromCharCode(x); return btoa(b).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function dec(t) {
    try {
      const m = String(t).match(/#d=([\w-]+)/) || String(t).trim().match(/^([\w-]{12,})$/); if (!m) return null;
      const o = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1].replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0))));
      return o && ["fill", "duty", "ask", "req"].includes(o.t) && /^\d{4}-(0[1-9]|1[0-2])$/.test(o.ym) ? o : null;
    } catch (e) { return null; }
  }

  root.L = { DUTY, MON, DOW, pad, parse, ymOf, shift, daysIn, dow, label, uid, blankState, clean, days, newMonth, month, monthRW, roll, get, flag, put, need, title, reqOn, freeze, count, cover, progress, rest, cellIssue, issues, draft, rowOut, rowIn, readBlock, enc, dec };
  if (typeof module !== "undefined") module.exports = root.L;
})(typeof window !== "undefined" ? window : globalThis);
