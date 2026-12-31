// Screens and taps. Rules are in logic.js, files in export.js, saving in store.js.
(() => {
  const $ = (q, el) => (el || document).querySelector(q), $$ = (q, el) => [...(el || document).querySelectorAll(q)];
  const esc = (t) => String(t == null ? "" : t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const { DUTY, MON, DOW } = L, CODES = ["M5", "K2", "M11"];
  const THEMES = [["blaze", "Blaze", "#0C0A0A,#FFC917,#B03824,#FFFFFF"], ["blaze-white", "Blaze White", "#FFFFFF,#FFC917,#B03824,#1C1817"], ["coffee", "Coffee", "#17100C,#7B4B2A,#D7A56B,#FFFFFF"], ["coffee-white", "Coffee White", "#FBF6F0,#7B4B2A,#D7A56B,#17100C"], ["graphite", "Graphite", "#0E0E10,#5B5F66,#B9BDC4,#FFFFFF"], ["graphite-white", "Graphite White", "#FFFFFF,#B9BDC4,#5B5F66,#0E0E10"]];
  const FONTS = [["poppins", "Poppins"], ["lato", "Lato"], ["roboto", "Roboto"]];
  const P = { home: "M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z", grid: "M3 5h18v15H3zM3 10h18M8 5v15M14 5v15M3 15h18", year: "M4 5h16v16H4zM4 10h16M8 2v5M16 2v5M8 14h3M14 14h2M8 17h3", inbox: "M4 4h16v16H4zM4 14h5l1.5 2.5h3L15 14h5", team: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-4 3-7 7-7s7 3 7 7M16 3.5a4 4 0 0 1 0 7M18 14.5c2.500 1 4 3.500 4 6.500", gear: "M4 7h10M18 7h2M4 17h2M10 17h10M16 4.500v5M8 14.500v5", undo: "M8 5L3 10l5 5M3 10h11a6 6 0 0 1 0 12h-3", redo: "M16 5l5 5-5 5M21 10H10a6 6 0 0 0 0 12h3", left: "M15 5l-7 7 7 7", right: "M9 5l7 7-7 7", out: "M12 15V3M7 8l5-5 5 5M4 14v6h16v-6", link: "M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1", warn: "M12 3l10 18H2zM12 10v5M12 18v.5", ok: "M4 12l5 5L20 6", up: "M12 20V5M6 11l6-6 6 6", down: "M12 4v15M6 13l6 6 6-6", plus: "M12 5v14M5 12h14", more: "M5 12h.01M12 12h.01M19 12h.01", lock: "M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3", x: "M6 6l12 12M18 6L6 18" };
  P.cloud = "M7 18a4.5 4.5 0 0 1-.4-9A6 6 0 0 1 18 8.600a4.700 4.700 0 0 1-.5 9.400z"; P.star = "M12 3l2.7 5.7 6.2.8-4.5 4.3 1.1 6.2L12 17l-5.5 3 1.1-6.2L3.1 9.5l6.2-.8z"; P.chat = "M4 20l1.2-3.9A8.2 8.2 0 1 1 8.2 19zM8.5 10.5h7M8.5 13.7h4.5";
  const ic = (n) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[n]}"/></svg>`;
  const btn = (act, txt, o = {}) => `<button class="btn ${o.c || ""}" data-act="${act}" ${o.d || ""}>${o.i ? ic(o.i) : ""}<span>${txt}</span></button>`;
  const icb = (act, i, lab, d = "") => `<button class="icb" data-act="${act}" aria-label="${lab}" title="${lab}" ${d}>${ic(i)}</button>`;

  let S = L.clean(Store.load()) || L.blankState(), guest = null, past = [], future = [], cur = "";
  const now = () => new Date(), today = () => L.ymOf(now().getFullYear(), now().getMonth());
  const ui = { tab: "home", ym: today(), g: "", brush: "", sel: null, who: "", stats: true, modal: null, mode: false, rng: null, open: "" };
  let tab = null; // last whole table copied here: { text, info }
  let clip = null; // last block copied here: { cells, text }
  // From the 15th on, the roster being made is next month's.
  if (now().getDate() >= 15) ui.ym = L.shift(ui.ym, 1);
  const G = () => S.groups.find((g) => g.id === ui.g) || S.groups[0];
  const person = (id) => (L.month(S, ui.ym).roll || []).find((p) => p.id === id) || S.people.find((p) => p.id === id);
  const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;

  let cloud = null; // online saving, when Firebase is set up
  function persist() {
    if (guest) return Store.save(S, guest.key);
    if (!Store.save(S)) toast("Not saved: this browser has no space or blocks storage. Download a backup now.");
    if (cloud) cloud.changed();
  }
  // Every change goes through here, so every change can be undone.
  function change(fn, msg) {
    past.push(JSON.stringify(S)); if (past.length > 80) past.shift(); future = [];
    fn(); persist(); render(); if (msg) toast(msg, true);
  }
  function travel(from, to) { if (!from.length) return; to.push(JSON.stringify(S)); S = JSON.parse(from.pop()); persist(); render(); hubIn(); }
  let tt;
  function toast(t, undo) { const e = $("#toast"); e.innerHTML = `<span>${esc(t)}</span>${undo ? '<button data-act="undo">Undo</button>' : ""}`; e.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => e.classList.remove("on"), undo ? 5000 : 4000); }

  // ---------- online ----------
  const CL = { loading: ["Connecting", "warn"], waiting: ["Connecting", "warn"], out: ["Sign in for online saving", "bad"], ok: ["Saved online", "ok"], saving: ["Saving online", "warn"], offline: ["No internet. Changes wait on this device.", "warn"], choose: ["Choose which roster to keep", "bad"], error: ["Online saving has a problem", "bad"] };
  const cloudBtn = () => { const [t, c] = CL[cloud.st.mode]; return `<button class="icb cl ${c}" data-act="online" aria-label="${t}" title="${t}">${ic("cloud")}<i></i></button>`; };
  const DEFAULT = JSON.stringify(L.blankState().people);
  // Requests from the MICU Roster app join the list here. Not while somebody is typing.
  let hub = null, hubT = 0;
  const typing = () => (!!ui.modal && ui.modal[0] !== "online") || /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || "");
  function hubIn() {
    clearTimeout(hubT); if (!hub || !cloud || !cloud.st.email) return;
    if (typing() || !["ok", "saving"].includes(cloud.st.mode)) { hubT = setTimeout(hubIn, 1000); return; }
    const a = L.takeReqs(S, hub, today(), Date.now()); if (a) { S.reqs = a; persist(); }
    if (a || (ui.tab === "reqs" && strangers().length)) render();
  }
  const strangers = () => (hub || []).filter((q) => q.ym >= today() && !S.people.some((p) => p.emp && p.emp === q.emp));
  function startCloud() {
    if (!window.ROSTER_FIREBASE || cloud) return;
    cloud = Cloud.start(window.ROSTER_FIREBASE, {
      get: () => S,
      blank: () => JSON.stringify(S.people) === DEFAULT && !S.reqs.length && !Object.values(S.months).some((m) => Object.keys(m.cells).length),
      busy: typing,
      replace(o) { const s = L.clean(o); if (!s) return; S = s; past = []; future = []; Store.save(S); render(); hubIn(); },
      requests(a) { hub = a; hubIn(); },
      ask() { openModal("online"); },
      status() { const e = $("#cl"); if (e && cloud) e.innerHTML = cloudBtn(); if (cloud && ui.modal && ui.modal[0] === "online" && !$("#modal input")) drawModal(); else if (cloud && cloud.st.email && ui.modal && ui.modal[0] === "online") drawModal(); },
    });
    render();
  }

  // ---------- frame ----------
  const TABS = [["home", "Home", "home"], ["sheet", "Roster", "grid"], ["year", "Year", "year"], ["reqs", "Requests", "inbox"], ["team", "Doctors", "team"]];
  function render() {
    const r = document.documentElement, sc = $("#scroll"), x = sc && [sc.scrollLeft, sc.scrollTop], y = scrollY, view = ui.tab + ui.ym + ui.g;
    if (cur !== view) { ui.rng = null; ui.open = ""; if (ui.tab !== "sheet") ui.mode = false; }
    r.dataset.theme = S.set.theme; r.dataset.font = S.set.font; r.dataset.weight = S.set.bold ? "bold" : "normal";
    const bg = getComputedStyle(r).getPropertyValue("--bg").trim(); $('meta[name="theme-color"]').content = bg;
    const open = S.reqs.filter((q) => !q.done).length;
    if (guest) $("#app").innerHTML = guestTop() + `<main class="wide">${sheetView()}</main>`;
    else $("#app").innerHTML = `<header class="top"><div class="brand"><i class="logo gl m5"></i><b>Roster Maker</b></div><div class="tools">${icb("undo", "undo", "Undo", past.length ? "" : "disabled")}${icb("redo", "redo", "Redo", future.length ? "" : "disabled")}${cloud ? `<span id="cl">${cloudBtn()}</span>` : ""}${icb("settings", "gear", "Settings")}</div></header>
      <nav class="nav">${TABS.map(([k, t, i]) => `<button data-act="tab" data-v="${k}" ${(["fixed", "extra"].includes(ui.tab) ? "year" : ui.tab) === k ? 'aria-current="page"' : ""}>${ic(i)}<span>${t}</span>${k === "reqs" && open ? `<em>${open}</em>` : ""}</button>`).join("")}</nav>
      <main class="${["sheet", "fixed"].includes(ui.tab) ? "wide" : ""}">${{ home, sheet: sheetView, year: yearView, reqs: reqView, team: teamView, fixed: fixedView, extra: extraView }[ui.tab]()}</main>`;
    const s2 = $("#scroll"); if (s2 && x && cur === view) { s2.scrollLeft = x[0]; s2.scrollTop = x[1]; }
    if (cur === view) scrollTo(0, y); else if (cur.replace(/\d{4}-\d\d.*/, "") !== ui.tab) scrollTo(0, 0);
    cur = view; if (ui.modal) drawModal();
  }
  const monthNav = () => `<div class="mnav">${icb("mon", "left", "Previous month", 'data-v="-1"')}<button class="mname" data-act="pickMonth">${L.label(ui.ym)}</button>${icb("mon", "right", "Next month", 'data-v="1"')}</div>`;
  const groupSeg = () => `<div class="seg" role="tablist">${S.groups.map((g) => `<button role="tab" data-act="group" data-v="${g.id}" aria-selected="${g.id === G().id}">${esc(g.name)}</button>`).join("")}</div>`;
  const chip = (v) => `<b class="chip gl ${v.toLowerCase()}">${v}</b>`;

  // The specialists have a fixed roster; for the others the extra duties are counted.
  const fixG = () => S.groups.find((g) => g.id === "spec"), extG = () => S.groups.filter((g) => g.id !== "spec");
  const links = (tile) => [fixG() && ["fixed", "grid", "Fixed roster", `Fixed roster of ${esc(fixG().name)}, any date`, "m5"], extG().length && ["extra", "plus", "Extra duties", `Extra duties of ${extG().map((g) => esc(g.name)).join(", ")}`, "m11"]].filter(Boolean).map(([k, i, t, l, c]) => tile ? `<button class="tile gl ${c}" data-act="tab" data-v="${k}"><b>${ic(i)}</b><span>${l}</span></button>` : btn("tab", t, { i, d: `data-v="${k}"` })).join("");

  // ---------- home ----------
  function home() {
    const ym = ui.ym, h = now().getHours(), base = now(); if (h < 7) base.setDate(base.getDate() - 1);
    const tm = L.ymOf(base.getFullYear(), base.getMonth()), td = base.getDate(), night = h >= 19 || h < 7;
    const pr = S.groups.map((g) => L.progress(S, ym, g)), all = Math.floor(pr.reduce((a, b) => a + b, 0) / pr.length);
    const reqs = S.reqs.filter((r) => r.ym === ym && !r.hid), open = S.reqs.filter((r) => !r.done).length;
    const cards = S.groups.map((g, i) => {
      const is = L.issues(S, ym, g), bad = is.filter((x) => x.sev === "bad").length, n = L.roll(S, ym, g.id).length;
      return `<button class="gcard gl ${["c1", "c2", "c3"][i % 3]}" data-act="openGroup" data-v="${g.id}"><div><h2>${esc(g.name)} roster</h2><p>${plural(n, "doctor")}</p></div>${ring(pr[i])}
        <div class="gfoot"><span>${pr[i] === 0 ? "Not started" : bad ? ic("warn") + plural(bad, "thing") + " to fix" : pr[i] >= 100 ? ic("ok") + "Ready to send" : "No clashes so far"}</span><span class="go">Open ${ic("right")}</span></div></button>`;
    }).join("");
    const on = S.groups.flatMap((g) => L.everyone(S, tm).filter((p) => L.group(S, tm, p, td) === g.id).map((p) => ({ p, g, v: L.get(S, tm, p.id, td) }))).filter((x) => DUTY[x.v] && (night ? DUTY[x.v].night : DUTY[x.v].day));
    return `<section class="hero gl c3"><div>${monthNav()}<p>${all >= 100 ? "Every shift is covered." : all ? "Shifts covered so far." : "Nothing placed yet. Start with a roster below."}</p></div><div class="big">${all}<small>%</small></div><div class="bar"><i style="width:${all}%"></i></div></section>
      <section class="gcards">${cards}</section>
      <section class="tiles">
        <button class="tile gl k2" data-act="tab" data-v="reqs"><b>${open}</b><span>New ${open === 1 ? "request" : "requests"} from doctors</span></button>
        <button class="tile gl m5" data-act="shareFill"><b>${ic("link")}</b><span>Blank sheet link: can place everything</span></button>
        <button class="tile gl m11" data-act="export"><b>${ic("out")}</b><span>Send Excel, PDF, picture</span></button>
        <button class="tile gl k2" data-act="tab" data-v="year"><b>${L.parse(ym).y}</b><span>Year calendar</span></button>${links("tile")}</section>
      <div class="two"><section class="card"><h3>${night ? "On duty tonight" : "On duty now"} <small>${td} ${MON[L.parse(tm).m]}</small></h3>${on.length ? `<ul class="list">${on.map((x) => `<li>${chip(x.v)}<span>${esc(x.p.name)}</span><small>${esc(x.g.name)}</small></li>`).join("")}</ul>` : `<p class="mute">No roster is placed for ${MON[L.parse(tm).m]} yet.</p>`}</section>
      ${S.groups.map((g) => `<section class="card"><h3>${esc(g.name)} balance <small>${L.label(ym)}</small></h3>${balance(ym, g)}</section>`).join("")}</div>
      ${reqs.length ? `<section class="card"><h3>Requests for ${L.label(ym)}</h3>${reqList(reqs)}</section>` : ""}`;
  }
  const ring = (v) => `<svg class="ring" viewBox="0 0 64 64" role="img" aria-label="${v}% covered"><circle cx="32" cy="32" r="27"/><circle class="v" cx="32" cy="32" r="27" stroke-dasharray="${(v / 100) * 169.6} 170" transform="rotate(-90 32 32)"/><text x="32" y="37" text-anchor="middle">${v}%</text></svg>`;
  function balance(ym, g) {
    const rows = L.roll(S, ym, g.id).map((p) => ({ p, c: L.count(S, ym, p.id) })), max = Math.max(1, ...rows.map((r) => r.c.total));
    if (!rows.length) return '<p class="mute">Add doctors first.</p>';
    return `<div class="bal">${rows.map(({ p, c }) => `<div title="${esc(p.name)}: ${c.M5} M5, ${c.K2} K2, ${c.M11} M11, total ${c.total}"><span>${esc(p.name)}</span><i class="track">${CODES.map((k) => (c[k] ? `<i class="${k.toLowerCase()}" style="width:${(100 * c[k] * DUTY[k].pts) / max}%"></i>` : "")).join("")}</i><b>${c.total}</b></div>`).join("")}</div><div class="key">${CODES.map((k) => `<span><i class="${k.toLowerCase()}"></i>${k}</span>`).join("")}<span>M11 counts as 2</span></div>`;
  }

  // ---------- roster sheet ----------
  function sheetView() {
    const ym = ui.ym, g = G(), N = L.daysIn(ym), people = L.lines(S, ym, g.id), q = L.need(S, ym, g), m = L.month(S, ym), isNow = ym === today(), td = now().getDate();
    const D = Array.from({ length: N }, (_, i) => i + 1), fri = (d) => L.dow(ym, d) === 5;
    const inR = (i, d) => ui.rng && i >= ui.rng.r1 && i <= ui.rng.r2 && d >= ui.rng.c1 && d <= ui.rng.c2;
    const cls = (d) => (fri(d) ? " fri" : "") + (isNow && d === td ? " tdy" : "");
    // Beside the totals: what the fixed roster gives (specialists), or the extra duties so far (others).
    const fx = !guest && g.id === "spec" ? L.fixWho(S, ym) : null, ext = !guest && !fx && ym > S.bal.upto, xt = fx ? 5 : ext ? 6 : 4;
    const xcol = (p, c) => { if (fx) { const i = fx.indexOf(p.id), n = i < 0 ? "" : L.fixCount(i, ym).total; return `<td class="t xt${n !== "" && c.total && n !== c.total ? " df" : ""}">${n}</td>`; } if (!ext) return ""; const e = L.extra(S, ym, p.id); return `<td class="t xt xn2"><button data-act="exMonth" data-v="${ym}" data-g="${g.id}" aria-label="Extra of ${esc(p.name)}">${e == null ? "+" : sgn(e)}</button></td><td class="t tot">${L.balance(S, p.id, ym)}</td>`; };
    const xhead = fx ? '<th class="t xt"><button data-act="tab" data-v="fixed" title="Total in the fixed roster">Fixed</button></th>' : ext ? `<th class="t xt"><button data-act="exMonth" data-v="${ym}" data-g="${g.id}" title="Extra or less in this month, written by you">Extra</button></th><th class="t xt"><button data-act="tab" data-v="extra" title="Old balance and every month added">Balance</button></th>` : "";
    const head = `<tr><th class="nm corner">${ui.mode ? '<button data-act="rngAll">Select all</button>' : `${MON[L.parse(ym).m].slice(0, 3).toUpperCase()}.${String(L.parse(ym).y).slice(2)}`}</th>${D.map((d) => `<th class="dh${cls(d)}"><button data-act="day" data-d="${d}" aria-label="${d} ${MON[L.parse(ym).m]}">${d}<small>${DOW[L.dow(ym, d)]}</small>${m.why[d] ? "<i></i>" : ""}</button></th>`).join("")}<th class="t">M5</th><th class="t">K2</th><th class="t">M11</th><th class="t tot">Total</th>${xhead}</tr>`;
    const body = people.map((p, i) => {
      const c = L.count(S, ym, p.id), last = !people[i + 1] || people[i + 1].pool !== p.pool;
      const cells = D.map((d) => {
        const v = L.val(S, ym, p, d), full = L.get(S, ym, p.id, d), gone = !p.ex && !v && full, mt = v && !p.ex && L.tag(S, ym, p, d), aw = v && !p.ex && L.where(S, ym, p, d), is = v && L.cellIssue(S, ym, p.id, d), rq = L.reqOn(S, ym, p.id, d), mk = !p.ex && !gone && L.code(S, ym, p, d) !== "Xo" && L.flag(S, ym, "mark", p.id, d), lk = v && L.flag(S, ym, "lock", p.id, d), sel = ui.sel && ui.sel.pid === p.id && ui.sel.ex === p.ex && ui.sel.d === d;
        return `<td class="c${cls(d)}${sel && !ui.mode ? " sel" : ""}${inR(i, d) ? " rs" : ""}${mk ? " mk-" + mk : ""}" data-act="cell" data-p="${p.id}" data-x="${p.ex}" data-d="${d}" data-i="${i}"${gone ? ` title="${full} in ${esc(L.poolOf(S, L.where(S, ym, p, d)).name)}"` : aw && !is ? ` title="In ${esc(poolName(aw))}"` : is ? ` title="${esc(is.text)}"` : ""}>${v ? `<b class="${v === "X" ? (L.code(S, ym, p, d) === "Xo" ? "x xo" : "x") : "gl " + v.toLowerCase()}${is ? " is-" + is.sev : ""}${mt ? " two" : ""}${aw ? " aw" : ""}">${v}${mt ? `<small>(${esc(mt)})</small>` : ""}</b>` : gone ? `<b class="gone">${full}</b>` : rq && !p.ex ? '<b class="rq">ask</b>' : ""}${lk ? '<i class="lk"></i>' : ""}</td>`;
      }).join("");
      const add = last && S.set.cross === "row" && !guest ? `<button data-act="addLine" data-v="${p.pool}">+ Add name</button>` : "";
      return `<tr${p.ex ? ' class="ex"' : ""}><th class="nm"><button data-act="${guest ? "none" : p.ex ? "exLine" : "editPerson"}" data-v="${p.id}" data-i="${i}" data-x="${p.ex}"><span>${esc(p.name)}</span>${p.ex ? `<small>${esc(poolName(p.k, p.g))}</small>` : S.set.showId && p.emp ? `<small>${esc(p.emp)}</small>` : ""}</button></th>${cells}${p.ex ? `<td colspan="${xt}"></td>` : `<td class="t">${c.M5}</td><td class="t">${c.K2}</td><td class="t">${c.M11}</td><td class="t tot">${c.total}</td>${xcol(p, c)}`}</tr>${p.gap || add ? `<tr class="gap${add ? " add" : ""}"><th class="nm">${add}</th>${D.map((d) => `<td class="${cls(d)}"></td>`).join("")}<td colspan="${xt}"></td></tr>` : ""}`;
    }).join("");
    const cv = (k, t) => `<tr class="cov"><th class="nm">${t} <small>needs ${q[k]}</small></th>${D.map((d) => { const n = L.cover(S, ym, g, d)[k]; return `<td class="${n === q[k] ? "ok" : n < q[k] ? (n + L.cover(S, ym, g, d)[k === "m" ? "n" : "m"] && m.why[d] ? "why" : "low") : "hi"}"${n < q[k] && m.why[d] ? ` title="${esc(m.why[d])}"` : ""}>${n}</td>`; }).join("")}<td colspan="${xt}"></td></tr>`;
    const is = L.issues(S, ym, g), placed = people.some((p) => m.cells[p.id]);
    const pal = ui.mode ? `<div class="pal two-row" role="toolbar" aria-label="Copy and paste"><div class="ptop"><span id="rinfo">${rngText()}</span>${btn("copyTable", "Copy with names")}</div>${[["copy", "Copy", "m5"], ["cut", "Cut", "k2"], ["pasteHere", "Paste", "m11"], ["rngClear", "Clear", "er"], ["selMode", "Done", "er"]].map(([a, t, c]) => `<button class="gl ${c}" data-act="${a}">${t}</button>`).join("")}</div>`
      : `<div class="pal" role="toolbar" aria-label="Duty to place">${CODES.map((k) => `<button class="gl ${k.toLowerCase()}" data-act="brush" data-v="${k}" aria-pressed="${ui.brush === k}">${k}</button>`).join("")}${XS.map(([k, t]) => `<button class="gl ${xc(k)}" data-act="brush" data-v="${k}" aria-pressed="${ui.brush === k}">X<small>${t}</small></button>`).join("")}<button class="gl er" data-act="brush" data-v="-" aria-pressed="${ui.brush === "-"}">Erase</button><button class="gl er" data-act="selMode">Copy</button></div>`;
    return `${guest ? `<p class="full1">${ic("star")}<span><b>Blank sheet for ${L.label(ym)}.</b> You can place M5, K2, M11 and X for everybody. Then press Send back.</span></p>${S.groups.length > 1 ? `<div class="bar1">${groupSeg()}</div>` : ""}` : `<div class="bar1">${monthNav()}${groupSeg()}</div>
      <div class="acts">${btn("export", "Excel, PDF", { i: "out", c: "gl m11" })}${btn("shareFill", "Blank sheet link", { i: "link" })}${btn("sheetMore", "More", { i: "more" })}${btn("live", "Send to MICU Roster", { i: "up" })}</div>`}
      <h1 class="stitle">${guest ? esc(L.title(S, ym, g)) : `<button data-act="editTitle" title="Change the title">${esc(L.title(S, ym, g))}</button>`}</h1>
      ${m.roll && !guest ? `<div class="note">This month keeps the names it was made with. ${btn("unfreeze", "Use the present doctors list")}</div>` : ""}
      ${people.length ? `<div class="scroll" id="scroll" tabindex="0" aria-label="Roster sheet"><table class="sheet"><thead>${head}</thead><tbody>${body}${cv("m", "Morning")}${cv("n", "Night")}</tbody></table></div>` : `<div class="card empty"><p>No doctors in this roster yet.</p>${btn("addPerson", "Add doctor", { i: "plus", c: "gl m5" })}</div>`}
      ${pal}<p class="hint">${ui.mode ? "Tap a box, then the last box of the block. Tap a name for its row, a date for its column." : ui.brush ? `Tap the boxes to ${ui.brush === "-" ? "empty them" : "place " + (ui.brush === "Xo" ? "an official X" : ui.brush === "X" ? "a personal X" : ui.brush)}. Tap the button again to stop.` : "Choose a duty below, then tap the boxes. Or tap one box to pick its duty."}</p>
      ${guest ? "" : `<div class="two"><section class="card"><h3>Directions under the sheet</h3><textarea id="dir" data-in="dir" rows="5" placeholder="Written under the table in Excel, PDF and picture">${esc(m.dir[g.id] || "")}</textarea>${prevDir(g) ? btn("copyDir", "Copy from last month") : ""}
      <h3 class="xh">What each X is for</h3>${XS.map(([k, t]) => `<label class="xn"><b class="chip ${xc(k)}">X</b><textarea data-in="xn" data-k="${k === "X" ? "p" : "o"}" rows="2" maxlength="1500" aria-label="${t} X" placeholder="${k === "X" ? "Personal: leave, exam" : "Official: training, conference"}">${esc((m.xn[g.id] || {})[k === "X" ? "p" : "o"] || "")}</textarea></label>`).join("")}</section>
      <section class="card"><h3>To check <small>${is.length || "Nothing"}</small></h3>${!placed ? '<p class="mute">Checks appear once duties are placed.</p>' : is.length ? `<ul class="list chk">${is.slice(0, 60).map((x) => `<li class="${x.sev}"><button data-act="goto" data-d="${x.d}" data-p="${x.pid || ""}"><b>${x.d}</b><span>${esc(x.text)}</span></button>${x.less ? `<button class="whyb" data-act="day" data-d="${x.d}">${x.why ? "Edit" : "Add reason"}</button>` : ""}</li>`).join("")}</ul>` : `<p>${ic("ok")} Every shift is covered and everybody has rest.</p>`}</section></div>`}`;
  }
  const XS = [["X", "Personal"], ["Xo", "Official"]], xc = (k) => (k === "Xo" ? "x xo" : "x");
  const prevDir = (g) => { const d = L.month(S, L.shift(ui.ym, -1)).dir[g.id]; return !L.month(S, ui.ym).dir[g.id] && d; };

  const poolName = (k, gid) => { const x = L.poolOf(S, k), g = S.groups.find((y) => y.id === gid); return x ? x.name : g ? g.name : ""; };
  // r = a line of the sheet: { id, ex }
  function place(r, d, v) {
    const p = L.homeOf(S, ui.ym, r.id), was = L.get(S, ui.ym, r.id, d), w = p && L.where(S, ui.ym, p, d), keep = !r.ex && !!L.val(S, ui.ym, { ...p, ex: "" }, d), moved = v && DUTY[was] && S.set.cross === "row" && !keep && w !== r.ex;
    change(() => L.setVal(S, ui.ym, r, d, v, keep), moved ? `Moved here from ${w ? poolName(w) : "the usual line"}` : "");
  }
  const base = (pid, d) => guest && (guest.base[pid] || {})[d];
  function tapCell(r, d) {
    const was = L.code(S, ui.ym, r, d), a = { pid: r.id, ex: r.ex, d };
    ui.sel = a;
    if (base(r.id, d)) { render(); return toast("This one was already placed. Leave it as it is."); }
    if (!ui.brush) { render(); return openModal("cell", a); }
    if (L.flag(S, ui.ym, "lock", r.id, d) && !guest) { render(); toast("This duty is locked"); return openModal("cell", a); }
    const v = ui.brush === "-" || was === ui.brush ? "" : ui.brush;
    if (v !== was) place(r, d, v); else render();
    const q = DUTY[v] && L.reqOn(S, ui.ym, r.id, d); if (q) toast(`${person(r.id).name} asked to be off on ${d} ${MON[L.parse(ui.ym).m]}`, true);
  }

  // ---------- choosing a block, copy, cut, paste ----------
  const rows = () => L.lines(S, ui.ym, G().id);
  const box = (a, b) => ({ r1: Math.min(a[0], b[0]), r2: Math.max(a[0], b[0]), c1: Math.min(a[1], b[1]), c2: Math.max(a[1], b[1]), a, b });
  function rngText() {
    const g = ui.rng; if (!g) return clip ? "Copied. Tap where to paste." : "Tap a box, name or date";
    const r = g.r2 - g.r1 + 1, c = g.c2 - g.c1 + 1; return r === 1 && c === 1 ? "1 box" : `${plural(r, "row")}, ${plural(c, "day")}`;
  }
  function paintRng() {
    const g = ui.rng; for (const t of $$("td.c")) t.classList.toggle("rs", !!g && +t.dataset.i >= g.r1 && +t.dataset.i <= g.r2 && +t.dataset.d >= g.c1 && +t.dataset.d <= g.c2);
    const e = $("#rinfo"); if (e) e.textContent = rngText();
  }
  // First tap starts a block, the next tap of the same kind ends it.
  function mark2(kind, a, b, more) {
    if ((ui.open === kind || more) && ui.rng) { const o = ui.rng; ui.rng = box([Math.min(a[0], o.a[0]), Math.min(a[1], o.a[1])], [Math.max(b[0], o.b[0]), Math.max(b[1], o.b[1])]); ui.rng.a = o.a; ui.rng.b = o.b; ui.open = more ? kind : ""; }
    else { ui.rng = box(a, b); ui.open = kind; }
    paintRng();
  }
  // The block to work on: the chosen one, or the single box last used.
  function target() {
    if (ui.rng) return ui.rng;
    const i = ui.sel ? rows().findIndex((p) => p.id === ui.sel.pid && p.ex === ui.sel.ex) : -1; return i < 0 ? null : box([i, ui.sel.d], [i, ui.sel.d]);
  }
  const fixed = (pid, d) => (guest ? !!(guest.base[pid] || {})[d] : !!L.flag(S, ui.ym, "lock", pid, d));
  // What copied text does not say: the colour of an X, where a duty is worked, brackets kept on the usual line.
  const about = (r, d) => ({ pid: r.id, c: L.code(S, ui.ym, r, d), w: r.ex ? "" : L.where(S, ui.ym, r, d), t: r.ex ? L.flag(S, ui.ym, "tag", r.id, d) : "" });
  function grab() {
    const g = target(); if (!g) { toast("Choose the boxes first"); return null; }
    const a = rows(), cells = [], out = [], info = [];
    for (let i = g.r1; i <= g.r2; i++) {
      const r = []; for (let d = g.c1; d <= g.c2; d++) r.push(L.text(S, ui.ym, a[i], d)); cells.push(r);
      info.push(r.map((_, j) => about(a[i], g.c1 + j))); out.push(r.join("\t"));
      if (a[i].gap && i < g.r2) out.push(r.map(() => "").join("\t")); // the blank line of the sheet, so rows match in Excel
    }
    clip = { cells, info, text: out.join("\n") }; ui.open = "";
    return { g, n: cells.length * cells[0].length };
  }
  function toClipboard(text, html) {
    const old = () => { const t = document.createElement("textarea"); t.value = text; t.style.cssText = "position:fixed;top:0;opacity:0"; document.body.append(t); t.select(); quiet = true; const ok = document.execCommand("copy"); quiet = false; t.remove(); if (!ok) throw new Error("blocked"); };
    try {
      if (html && window.ClipboardItem && navigator.clipboard.write) return navigator.clipboard.write([new ClipboardItem({ "text/plain": new Blob([text], { type: "text/plain" }), "text/html": new Blob([html], { type: "text/html" }) })]).catch(old);
      if (navigator.clipboard) return navigator.clipboard.writeText(text).catch(old);
      old(); return Promise.resolve();
    } catch (e) { return Promise.reject(e); }
  }
  let quiet = false;
  function wipe(g, v) {
    const a = rows(); let skip = 0, n = 0; const todo = [];
    for (let i = g.r1; i <= g.r2; i++) for (let d = g.c1; d <= g.c2; d++) { const w = L.val(S, ui.ym, a[i], d) === "X" ? L.code(S, ui.ym, a[i], d) : L.text(S, ui.ym, a[i], d); if (w === v) continue; if (fixed(a[i].id, d)) skip++; else { todo.push([a[i], d]); n++; } }
    if (n) change(() => { for (const [r, d] of todo) L.setVal(S, ui.ym, r, d, v); });
    return { n, skip };
  }
  const locked = (k) => (k ? ` ${plural(k, "locked box").replace("boxs", "boxes")} left as ${k === 1 ? "it was" : "they were"}.` : "");
  function pasteText(text) {
    text = String(text || "").replace(/\r\n?/g, "\n").replace(/\n$/, "");
    const a = rows(), N = L.daysIn(ui.ym), own = clip && text === clip.text, o = own ? { cells: clip.cells } : L.readBlock(text, a, N);
    if (!o) return toast("There are no duties (M5, K2, M11, X) in what was copied");
    const put = []; let lost = 0, done = null;
    if (o.named) put.push(...o.named.map(([i, d, v]) => [a[i], d, v, tab && tab.text === text && tab.info[[a[i].id, a[i].ex, d]]]));
    else {
      const g = target(); if (!g) return toast("Tap the box where the paste should start, then press Paste");
      const H = o.cells.length, W = o.cells[0].length, gh = g.r2 - g.r1 + 1, gw = g.c2 - g.c1 + 1;
      // A bigger block than what was copied is filled by repeating it, as Excel does.
      const ry = gh > H && gh % H === 0 ? gh / H : 1, rx = gw > W && gw % W === 0 ? gw / W : 1; let i = g.r1, last = g.r1, passed = -1;
      for (let k = 0; k < H * ry; k++) {
        const r = o.cells[k % H];
        // The blank line of an Excel sheet falls on the blank line of this one.
        if (!own && H > 1 && i > g.r1 && i !== passed && a[i - 1] && a[i - 1].gap && r.every((v) => !v)) { passed = i; continue; }
        for (let c = 0; c < W * rx; c++) { const d = g.c1 + c, v = r[c % W]; if (a[i] && d <= N) put.push([a[i], d, v, own && clip.info[k % H][c % W]]); else if (v) lost++; }
        if (a[i]) last = i; i++;
      }
      done = box([g.r1, g.c1], [last, Math.min(N, g.c1 + W * rx - 1)]);
    }
    const away = (r, d, v, f) => f && f.w && f.pid === r.id && !r.ex && L.where(S, ui.ym, r, d) !== f.w;
    let skip = 0; const todo = put.filter(([r, d, v, f]) => { if (L.text(S, ui.ym, r, d) === v && !(f && v === "X" && L.code(S, ui.ym, r, d) !== f.c) && !away(r, d, v, f)) return false; if (fixed(r.id, d)) { skip++; return false; } return true; });
    ui.open = ""; if (done && ui.mode) ui.rng = done;
    if (todo.length) change(() => { for (const [r, d, v, f] of todo) { L.setVal(S, ui.ym, r, d, f && v === "X" ? f.c : v); if (away(r, d, v, f)) L.setWork(S, ui.ym, r.id, d, f.w); if (f && f.t && f.pid === r.id && r.ex) L.put(S, ui.ym, "tag", r.id, d, f.t); } }); else render();
    toast((todo.length ? "Pasted." : "Nothing changed.") + locked(skip) + (lost ? ` ${plural(lost, "duty").replace("dutys", "duties")} did not fit in the sheet.` : "") + (o.unknown && o.unknown.length ? ` Not in this roster: ${o.unknown.slice(0, 4).join(", ")}.` : ""), !!todo.length);
  }
  // The chosen rows and days with names, dates and totals, coloured like the Excel sheet.
  function tableOut() {
    const a = rows(), N = L.daysIn(ui.ym), g = ui.rng || box([0, 1], [a.length - 1, N]), k = X.model(S, ui.ym, G()), full = g.c1 === 1 && g.c2 === N, D = k.days.slice(g.c1 - 1, g.c2), T = [];
    const pre = (x, y) => [[x], ...(k.showId ? [[y]] : [])], tail = (v) => (full ? v.map((x) => [x]) : []), none = ["", "", "", ""], F = (d) => (d.fri ? X.FRI : "");
    T.push([...pre(k.corner, "ID"), ...D.map((d) => [d.d, F(d)]), ...tail(["M5", "K2", "M11", "TOTAL"])], [...pre("", ""), ...D.map((d) => [d.w, F(d)]), ...tail(none)]);
    let i = -1;
    for (const r of k.rows) {
      if (r) i++; if (i < g.r1 || i > g.r2 || (!r && i === g.r2)) continue;
      T.push(r ? [...pre(r.name, r.emp), ...r.cells.slice(g.c1 - 1, g.c2).map((c) => [c.t, c.bg]), ...tail(r.ex ? none : [r.c.M5, r.c.K2, r.c.M11, r.c.total])] : [...pre("", ""), ...D.map((d) => ["", F(d)]), ...tail(none)]);
    }
    return { text: T.map((r) => r.map((c) => c[0]).join("\t")).join("\n"), html: `<table style="border-collapse:collapse;font-family:Lato">${T.map((r) => `<tr>${r.map(([v, s], j) => `<td style="border:1px solid #${X.LINE};text-align:center;font-family:Lato;font-weight:bold;${s ? `background:#${s};` : ""}${k.showId && j === 1 ? "mso-number-format:'\\@';" : ""}">${esc(v)}</td>`).join("")}</tr>`).join("")}</table>` };
  }
  // Laptop: drag over boxes to choose them.
  let drag = null, dragged = false;
  document.addEventListener("pointerdown", (e) => { dragged = false; const c = e.pointerType === "mouse" && !e.button && !e.shiftKey && !ui.brush && e.target.closest("td.c"); drag = c ? [+c.dataset.i, +c.dataset.d] : null; });
  document.addEventListener("pointerover", (e) => {
    const c = drag && e.target.closest && e.target.closest("td.c"); if (!c) return;
    const b = [+c.dataset.i, +c.dataset.d]; if (!dragged && b[0] === drag[0] && b[1] === drag[1]) return;
    dragged = true; ui.rng = box(drag, b); ui.open = ""; paintRng();
  });
  document.addEventListener("pointerup", () => { if (drag && dragged && !ui.mode) { ui.mode = true; setTimeout(render); } drag = null; });
  for (const k of ["copy", "cut"]) document.addEventListener(k, (e) => {
    if (quiet || ui.tab !== "sheet" || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName || "") || String(getSelection()) || !target() || (guest && guest.t !== "fill")) return;
    e.preventDefault(); if (ui.modal) close(); const r = grab(); e.clipboardData.setData("text/plain", clip.text);
    if (k === "cut") { const w = wipe(r.g, ""); toast("Cut." + locked(w.skip), !!w.n); } else toast("Copied");
  });
  document.addEventListener("paste", (e) => {
    if (ui.tab !== "sheet" || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName || "") || (guest && guest.t !== "fill")) return;
    e.preventDefault(); if (ui.modal) close(); pasteText(e.clipboardData.getData("text/plain"));
  });

  // ---------- year ----------
  function yearView() {
    const y = L.parse(ui.ym).y, g = G(), people = L.order(S, S.people, g.id), who = people.find((p) => p.id === ui.who);
    const minis = MON.map((name, i) => {
      const ym = L.ymOf(y, i), N = L.daysIn(ym), used = L.roll(S, ym, g.id).some((p) => L.month(S, ym).cells[p.id]), q = L.need(S, ym, g), pr = used ? L.progress(S, ym, g) : 0;
      let c = "<i></i>".repeat(L.dow(ym, 1));
      for (let d = 1; d <= N; d++) {
        let k = "";
        if (who) k = L.get(S, ym, who.id, d).toLowerCase() + (L.flag(S, ym, "off", who.id, d) ? " xo" : "");
        else if (used) { const v = L.cover(S, ym, g, d); k = v.m >= q.m && v.n >= q.n ? "full" : v.m + v.n ? "part" : ""; }
        c += `<i class="${k}${L.dow(ym, d) === 5 ? " f" : ""}${ym === today() && d === now().getDate() ? " now" : ""}">${d}</i>`;
      }
      return `<button class="mini" data-act="openMonth" data-v="${ym}"><b>${name}<small>${used ? pr + "%" : "Empty"}</small></b><span class="cal">${"SMTWTFS".split("").map((x, j) => `<u${j === 5 ? ' class="f"' : ""}>${x}</u>`).join("")}${c}</span></button>`;
    }).join("");
    const tot = people.map((p) => { const t = { M5: 0, K2: 0, M11: 0, total: 0, fri: 0 }; for (let i = 0; i < 12; i++) { const c = L.count(S, L.ymOf(y, i), p.id); for (const k in t) t[k] += c[k]; } return [p, t]; });
    return `<div class="acts">${links()}</div><div class="bar1"><div class="mnav">${icb("mon", "left", "Previous year", 'data-v="-12"')}<span class="mname">${y}</span>${icb("mon", "right", "Next year", 'data-v="12"')}</div>${groupSeg()}</div>
      <label class="field row"><span>Show</span><select id="who" data-in="who"><option value="">Whole roster</option>${people.map((p) => `<option value="${p.id}" ${p === who ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</select></label>
      <div class="key">${who ? CODES.map((k) => `<span><i class="${k.toLowerCase()}"></i>${k}</span>`).join("") + XS.map(([k, t]) => `<span><i class="${xc(k)}"></i>X ${t.toLowerCase()}</span>`).join("") : '<span><i class="full"></i>All shifts covered</span><span><i class="part"></i>Partly placed</span>'}</div>
      <section class="minis">${minis}</section>
      <section class="card"><h3>${y} totals <small>${esc(g.name)}</small></h3><div class="scroll plain"><table class="tbl"><thead><tr><th>Doctor</th><th>M5</th><th>K2</th><th>M11</th><th>Fridays</th><th>Total</th></tr></thead><tbody>${tot.map(([p, t]) => `<tr><th>${esc(p.name)}</th><td>${t.M5}</td><td>${t.K2}</td><td>${t.M11}</td><td>${t.fri}</td><td><b>${t.total}</b></td></tr>`).join("")}</tbody></table></div></section>`;
  }

  // ---------- fixed roster ----------
  const kc = (v) => (v ? `<b class="gl ${v.toLowerCase()}">${v}</b>` : "");
  function fixedView() {
    const g = fixG(); if (!g) { ui.tab = "year"; return yearView(); }
    const ym = ui.ym, y = L.parse(ym).y, N = L.daysIn(ym), D = Array.from({ length: N }, (_, i) => i + 1), isNow = ym === today(), td = now().getDate(), fri = (d) => L.dow(ym, d) === 5;
    const who = L.fixWho(S, ym), nm = (id) => { const p = person(id); return p ? esc(p.name) : "Not set"; }, cl = (d) => (fri(d) ? " fri" : "") + (isNow && d === td ? " tdy" : "") + (ui.fd === `${ym}-${L.pad(d)}` ? " sel" : "");
    const row = (id, i) => { const c = L.fixCount(i, ym); return `<tr><th class="nm"><button data-act="fixWho">${nm(id)}</button></th>${D.map((d) => `<td class="c${cl(d)}">${kc(L.fixed(i, ym, d))}</td>`).join("")}<td class="t">${c.M5}</td><td class="t">${c.K2}</td><td class="t">${c.M11}</td><td class="t tot">${c.total}</td><td class="t xt">${id ? L.count(S, ym, id).total || "" : ""}</td></tr>${i === 3 ? `<tr class="gap"><th class="nm"></th>${D.map((d) => `<td class="${cl(d)}"></td>`).join("")}<td colspan="5"></td></tr>` : ""}`; };
    const fd = ui.fd || `${ym}-01`, fy = fd.slice(0, 7), dd = +fd.slice(8), fw = L.fixWho(S, fy), on = ["M5", "K2", "M11", ""].map((k) => [k, fw.filter((id, i) => id && L.fixed(i, fy, dd) === k)]).filter((x) => x[1].length);
    const line = Math.max(0, Math.min(7, ui.fl || 0));
    const minis = MON.map((name, m) => { const v = L.ymOf(y, m); let c = "<i></i>".repeat(L.dow(v, 1)); for (let d = 1; d <= L.daysIn(v); d++) c += `<i class="${L.fixed(line, v, d).toLowerCase()}${L.dow(v, d) === 5 ? " f" : ""}${v === today() && d === td ? " now" : ""}">${d}</i>`; return `<button class="mini" data-act="fixMonth" data-v="${v}"><b>${name}<small>${L.fixCount(line, v).total}</small></b><span class="cal">${"SMTWTFS".split("").map((x, j) => `<u${j === 5 ? ' class="f"' : ""}>${x}</u>`).join("")}${c}</span></button>`; }).join("");
    const yr = who.map((id, i) => [id, MON.map((_, m) => L.fixCount(i, L.ymOf(y, m)).total)]);
    return `<div class="bar1">${monthNav()}<div class="acts">${btn("fixWho", "Change names", { i: "team" })}</div></div>
      <h1 class="stitle">Fixed ${esc(g.name)} roster, ${L.label(ym)}</h1>
      <div class="scroll" id="scroll" tabindex="0" aria-label="Fixed roster"><table class="sheet fx"><thead><tr><th class="nm corner">${MON[L.parse(ym).m].slice(0, 3).toUpperCase()}.${String(y).slice(2)}</th>${D.map((d) => `<th class="dh${cl(d)}"><button data-act="fixDay" data-v="${ym}-${L.pad(d)}" aria-label="${d} ${MON[L.parse(ym).m]}">${d}<small>${DOW[L.dow(ym, d)]}</small></button></th>`).join("")}<th class="t">M5</th><th class="t">K2</th><th class="t">M11</th><th class="t tot">Total</th><th class="t xt"><button data-act="fixSheet" title="Total in the roster you make">Placed</button></th></tr></thead><tbody>${who.map(row).join("")}</tbody></table></div>
      <p class="hint">Only for your own count. It is not sent to anybody and not in the Excel. Placed is the total in the roster you make.</p>
      <div class="two"><section class="card"><h3>Who is on duty on a date</h3><label class="field"><span>Date</span><input type="date" data-in="fd" id="fd" value="${fd}"></label><h4>${DOW[L.dow(fy, dd)]}, ${dd} ${L.label(fy)}</h4><ul class="list">${on.map(([k, a]) => `<li>${k ? chip(k) : '<b class="chip">Off</b>'}<span>${a.map((id) => esc((L.homeOf(S, fy, id) || person(id) || { name: "Not set" }).name)).join(", ")}</span></li>`).join("")}</ul></section>
      <section class="card"><h3>Totals of ${y}</h3><div class="scroll plain"><table class="tbl"><thead><tr><th>Doctor</th>${MON.map((m) => `<th>${m.slice(0, 3)}</th>`).join("")}<th>Total</th></tr></thead><tbody>${yr.map(([id, a]) => `<tr><th>${nm(id)}</th>${a.map((n) => `<td>${n}</td>`).join("")}<td><b>${a.reduce((x, n) => x + n, 0)}</b></td></tr>`).join("")}</tbody></table></div></section></div>
      <section class="card"><h3>Whole year of one doctor</h3><label class="field row"><span>Doctor</span><select id="fl" data-in="fl">${who.map((id, i) => `<option value="${i}" ${i === line ? "selected" : ""}>${nm(id)}</option>`).join("")}</select></label><div class="key">${CODES.map((k) => `<span><i class="${k.toLowerCase()}"></i>${k}</span>`).join("")}</div></section><section class="minis">${minis}</section>`;
  }

  // ---------- extra duties ----------
  const sgn = (n) => (n > 0 ? "+" + n : String(n));
  function extraView() {
    const up = S.bal.upto, last = [...Object.keys(S.months), ...Object.keys(S.bal.months), ui.ym].sort().pop();
    const all = []; for (let m = L.shift(up, 1); m <= last; m = L.shift(m, 1)) all.push(m);
    const ms = all.slice(-12), before = L.shift(ms[0] || L.shift(up, 1), -1);
    return `<section class="hero gl c1"><div><h1>Extra duties</h1><p>Write for each month who did more or less, such as +1 or -3. The app adds it to the old balance.</p></div></section>
      ${extG().map((g) => { const ps = L.order(S, S.people, g.id), end = Object.fromEntries(ps.map((p) => [p.id, L.balance(S, p.id, last)])), hi = Math.max(1, ...Object.values(end).map(Math.abs));
        if (!ps.length) return "";
        return `<section class="card"><div class="ch"><h3>${esc(g.name)} balance</h3>${btn("exOpen", "Old balance", { i: "plus", c: Object.keys(S.bal.open).length ? "" : "gl m5", d: `data-v="${g.id}"` })}</div>
          <div class="bal ext">${ps.map((p) => `<div><span>${esc(p.name)}</span><i class="track"><i class="${end[p.id] < 0 ? "x" : "m11"}" style="width:${(100 * Math.abs(end[p.id])) / hi}%"></i></i><b>${end[p.id]}</b></div>`).join("")}</div>
          <div class="scroll plain"><table class="tbl exm"><thead><tr><th>Doctor</th><th><button data-act="exOpen" data-v="${g.id}">Till ${lab3(before)}</button></th>${ms.map((m) => `<th><button data-act="exMonth" data-v="${m}" data-g="${g.id}">${lab3(m)}</button></th>`).join("")}<th>Balance</th></tr></thead>
          <tbody>${ps.map((p) => `<tr><th>${esc(p.name)}</th><td>${L.balance(S, p.id, before)}</td>${ms.map((m) => { const e = L.extra(S, m, p.id); return `<td>${e == null ? '<span class="mute">-</span>' : sgn(e)}<small>${plural(L.count(S, m, p.id).total, "duty").replace("dutys", "duties")}</small></td>`; }).join("")}<td><b>${end[p.id]}</b></td></tr>`).join("")}</tbody></table></div>
          <p class="mute">Tap a month to write its numbers.</p></section>`; }).join("")}`;
  }
  const lab3 = (ym) => `${MON[L.parse(ym).m].slice(0, 3)} ${String(L.parse(ym).y).slice(2)}`;

  // ---------- requests ----------
  const reqList = (a) => `<ul class="reqs">${a.map((r) => { const p = S.people.find((x) => x.id === r.pid); return `<li class="${r.done ? "done" : ""}"><div><b>${p ? esc(p.name) : "General note"}</b><small>${L.label(r.ym)}${r.days.length ? ": " + r.days.join(", ") : ""}</small>${r.was ? `<p>Changed. Before: X on ${r.was.join(", ")}</p>` : ""}${r.note ? `<p>${esc(r.note)}</p>` : ""}</div><div class="ra">${r.done ? "<small>On the sheet</small>" : btn("reqOk", r.days.length ? "Put X on sheet" : r.was ? "Remove old X" : "Done", { c: "gl m5", d: `data-v="${r.id}"` })}${icb("reqDel", "x", "Delete request", `data-v="${r.id}"`)}</div></li>`; }).join("")}</ul>`;
  function reqView() {
    const a = S.reqs.filter((r) => !r.hid).sort((x, y) => x.done - y.done || y.ym.localeCompare(x.ym) || y.at - x.at);
    return `<section class="hero gl c2"><div><h1>Requests</h1><p>Doctors mark X on the days they need off and write notes. They cannot place duties. This is for ${L.label(ui.ym)}.</p></div></section>
      <div class="acts">${btn("newReq", "Write one yourself", { i: "plus", c: "gl m5" })}${btn("paste", "Paste a reply link", { i: "inbox" })}</div>
      ${strangers().map((q) => { const g = L.guess(S, q.name), f = S.people.filter((p) => !p.emp); return `<section class="card"><h3>Who is ${esc(q.name)}?</h3><p class="mute">This doctor sent a request in the MICU Roster app with ID ${esc(q.emp)}. Choose the name here once, and the ID is saved.</p><div class="acts"><select id="who-${esc(q.emp)}" aria-label="Doctor"><option value="">Choose</option>${f.map((p) => `<option value="${p.id}" ${g === p ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</select>${btn("whoIs", "Save", { c: "gl m5", d: `data-v="${esc(q.emp)}"` })}</div></section>`; }).join("")}
      <section class="card">${a.length ? reqList(a) : `<p class="mute">No requests yet. Doctors send them in the MICU Roster app: Roster, Notes, Roster request. They arrive here by themselves.</p>`}</section>`;
  }

  // ---------- doctors ----------
  function teamView() {
    return `<section class="hero gl c1"><div><h1>Doctors</h1><p>Change names, IDs, posts and serial any time. Past months keep the names they were made with.</p></div></section>
      ${postCount()}
      ${S.groups.map((g) => { const a = L.order(S, S.people, g.id); return `<section class="card"><div class="ch"><h3>${esc(g.name)} <small>${a.length}</small></h3>${btn("addPerson", "Add doctor", { i: "plus", c: "gl m5", d: `data-g="${g.id}"` })}</div>
        ${g.pools.map((k) => `<div class="poolh"><b>${esc(k.name)}</b>${icb("editPool", "more", "Edit " + esc(k.name), `data-v="${k.id}"`)}</div><ol class="team">${a.filter((p) => p.k === k.id).map((p) => { const i = a.indexOf(p); return `<li><span class="no">${i + 1}</span><input data-in="name" data-p="${p.id}" id="n-${p.id}" value="${esc(p.name)}" aria-label="Name" maxlength="60"><input class="emp" data-in="emp" data-p="${p.id}" id="e-${p.id}" value="${esc(p.emp)}" placeholder="ID" aria-label="ID" maxlength="30"><span class="mv">${icb("move", "up", "Move up", `data-p="${p.id}" data-v="-1" ${i ? "" : "disabled"}`)}${icb("move", "down", "Move down", `data-p="${p.id}" data-v="1" ${i < a.length - 1 ? "" : "disabled"}`)}${icb("editPerson", "more", "More for " + esc(p.name), `data-v="${p.id}"`)}</span><button class="post" data-act="editPerson" data-v="${p.id}">${p.post ? esc(p.post) : "Set post"}</button></li>`; }).join("") || '<li class="mute none">Nobody here yet</li>'}</ol>`).join("")}
        <button class="need" data-act="editGroup" data-v="${g.id}">Each day: <b>${g.m}</b> morning, <b>${g.n}</b> night <u>Change</u></button></section>`; }).join("")}
      ${btn("addGroup", "Add another roster", { i: "plus" })}`;
  }
  const POSTS = ["Associate Consultant", "Senior Specialist", "Specialist", "Registrar", "CA", "SMO", "RMO"];
  const postsIn = () => [...new Set([...POSTS, ...S.people.map((p) => p.post).filter(Boolean)])];
  function postCount() { const c = postsIn().map((t) => [t, S.people.filter((p) => p.post === t).length]).filter((x) => x[1]); return c.length ? `<p class="posts">${c.map(([t, n]) => `<span><b>${n}</b> ${esc(t)}</span>`).join("")}</p>` : ""; }
  const poolOpts = (on) => S.groups.map((g) => `<optgroup label="${esc(g.name)}">${g.pools.map((k) => `<option value="${k.id}" ${k.id === on ? "selected" : ""}>${esc(k.name)}</option>`).join("")}</optgroup>`).join("");
  const editPeople = (fn, msg, upto) => change(() => { L.freeze(S, upto || today()); fn(); }, msg);

  // ---------- windows ----------
  const F = (id, lab, val, o = {}) => `<label class="field"><span>${lab}</span>${o.area ? `<textarea id="${id}" rows="4" ${o.x || ""}>${esc(val)}</textarea>` : `<input id="${id}" value="${esc(val)}" type="${o.type || "text"}" ${o.x || ""}>`}</label>`;
  const val = (id) => $("#" + id).value.trim();
  const dayGrid = (ym, on) => `<div class="cal pick">${"SMTWTFS".split("").map((x, j) => `<u${j === 5 ? ' class="f"' : ""}>${x}</u>`).join("")}${"<i></i>".repeat(L.dow(ym, 1))}${Array.from({ length: L.daysIn(ym) }, (_, i) => `<button data-act="pick" data-d="${i + 1}" aria-pressed="${on.has(i + 1)}">${i + 1}</button>`).join("")}</div>`;
  // Free text in brackets, with the texts already in use as quick choices.
  const tagsUsed = () => { const m = L.month(S, ui.ym), a = [...Object.values(m.tag), ...Object.values(m.ltag)].flatMap((x) => Object.values(x)).map((x) => x.trim()).filter(Boolean); return [...new Set(a)].slice(0, 6); };
  const tagField = (k, v, lab) => `<label class="field"><span>${lab}</span><input id="tg" data-in="${k}" value="${esc(v)}" maxlength="8" placeholder="Write anything, or leave empty" autocomplete="off"></label>${tagsUsed().length ? `<div class="acts tags">${tagsUsed().map((t) => btn("tagFill", esc(t), { d: `data-v="${esc(t)}"` })).join("")}</div>` : ""}`;
  function writeTag(k, t) {
    if (!ui.wrote) { past.push(JSON.stringify(S)); future = []; ui.wrote = true; }
    const { pid, d, ex } = ui.modal[1], m = L.monthRW(S, ui.ym); t = t.trim();
    if (k === "ltag") { m.ltag[ex] = { ...(m.ltag[ex] || {}) }; if (t) m.ltag[ex][pid] = t; else delete m.ltag[ex][pid]; }
    else { const w = L.where(S, ui.ym, L.homeOf(S, ui.ym, pid), d), line = w && (m.ltag[w] || {})[pid]; L.put(S, ui.ym, "tag", pid, d, t === (line || "") ? "" : t || " "); }
    persist();
  }
  // Plus and minus buttons, as phone keyboards often have no minus.
  const numRow = (id, lab, sub, v, ph) => `<div class="phr"><label for="${id}">${lab}${sub ? `<small>${sub}</small>` : ""}</label><span class="step"><button data-act="step" data-v="-1" aria-label="One less">&minus;</button><input id="${id}" type="number" min="-99" max="999" value="${v == null ? "" : v}" placeholder="${ph}"><button data-act="step" data-v="1" aria-label="One more">+</button></span></div>`;
  const fridays = (i) => Array.from({ length: L.daysIn(ui.ym) }, (_, d) => d + 1).filter((d) => L.fixed(i, ui.ym, d) === "M11").join(", ") || "no Friday this month";
  const linkBox = (url) => `<input id="lnk" class="lnk" readonly value="${esc(url)}" aria-label="Link">`;
  const W = {
    cell({ pid, d, ex }) {
      const v = L.get(S, ui.ym, pid, d), p = L.homeOf(S, ui.ym, pid) || person(pid), w = L.where(S, ui.ym, p, d) || (!DUTY[v] && ex) || "", is = L.cellIssue(S, ui.ym, pid, d), r = L.reqOn(S, ui.ym, pid, d), lk = L.flag(S, ui.ym, "lock", pid, d), mk = L.flag(S, ui.ym, "mark", pid, d), dis = lk && !guest ? "disabled" : "";
      return [`${p.name}`, `<p class="sub">${DOW[L.dow(ui.ym, d)]}, ${d} ${L.label(ui.ym)}</p>${r ? `<p class="note">Asked to be off${r.note ? ": " + esc(r.note) : ""}</p>` : ""}${is ? `<p class="note bad">${esc(is.text)}</p>` : ""}
        <div class="picks">${CODES.map((k) => `<button class="gl ${k.toLowerCase()}" ${dis} data-act="set" data-v="${k}" aria-pressed="${v === k}"><b>${k}</b><small>${DUTY[k].name}<br>${DUTY[k].time}</small></button>`).join("")}${XS.map(([k, t]) => `<button class="gl ${xc(k)}" ${dis} data-act="set" data-v="${k}" aria-pressed="${v === "X" && L.code(S, ui.ym, { ...p, ex: "" }, d) === k}"><b>X</b><small>${t}<br>${k === "X" ? "leave, exam" : "training, conference"}</small></button>`).join("")}<button class="gl er" ${dis} data-act="set" data-v=""><b>Empty</b><small>No duty</small></button></div>
        ${guest ? "" : `<label class="field"><span>Works this duty in</span><select id="wk" data-in="work" ${DUTY[v] && !lk ? "" : "disabled"}><option value="">${esc(poolName(p.k, p.g))} (usual)</option>${S.groups.map((g) => g.pools.filter((k) => k.id !== p.k).map((k) => `<option value="${k.id}" ${k.id === w ? "selected" : ""}>${esc(k.name)}</option>`).join("")).join("")}</select></label>${DUTY[v] ? tagField("tag", L.tag(S, ui.ym, p, d), "In brackets beside the duty") : ""}`}
        ${guest ? "" : `<div class="acts"><span class="sw" role="group" aria-label="Box colour">${["", "blue", "green", "pink", "yellow"].map((c) => `<button class="mk-${c || "none"}" data-act="mark" data-v="${c}" aria-label="${c || "No"} colour" aria-pressed="${mk === c}"></button>`).join("")}</span>${v ? btn("lock", lk ? "Unlock" : "Lock", { i: "lock" }) : ""}</div>`}`];
    },
    day({ d }) {
      const g2 = S.groups.map((g) => { const c = L.cover(S, ui.ym, g, d), q = L.need(S, ui.ym, g), a = L.everyone(S, ui.ym).filter((p) => L.group(S, ui.ym, p, d) === g.id).map((p) => [p, L.get(S, ui.ym, p.id, d)]).filter((x) => x[1]); return `<h4>${esc(g.name)} <small>morning ${c.m} of ${q.m}, night ${c.n} of ${q.n}</small></h4><ul class="list">${a.map(([p, v]) => `<li>${v === "X" ? `<b class="chip ${xc(L.code(S, ui.ym, { ...p, ex: "" }, d))}">X</b>` : chip(v)}<span>${esc(p.name)}</span></li>`).join("") || '<li class="mute">Nobody placed</li>'}</ul>`; }).join("");
      return [`${d} ${L.label(ui.ym)}`, `<p class="sub">${DOW[L.dow(ui.ym, d)]}</p>${g2}${guest ? "" : `<h4>Fewer people this day? Write why</h4><input id="why" value="${esc(L.month(S, ui.ym).why[d] || "")}" maxlength="120" placeholder="Picnic, conference"><div class="acts quick">${["Picnic", "Conference"].map((t) => btn("whyFill", t, { d: `data-v="${t}"` })).join("")}${btn("saveWhy", "Save reason", { c: "gl m5" })}</div>`}`];
    },
    pickMonth: () => [String(L.parse(ui.ym).y), `<div class="mnav">${icb("mon", "left", "Previous year", 'data-v="-12"')}<span class="mname">${L.parse(ui.ym).y}</span>${icb("mon", "right", "Next year", 'data-v="12"')}</div><div class="months">${MON.map((m, i) => { const ym = L.ymOf(L.parse(ui.ym).y, i); return `<button class="btn ${ym === ui.ym ? "gl m5" : ""}" data-act="setMonth" data-v="${ym}">${m}</button>`; }).join("")}</div>`],
    export: () => {
      const one = ui.exp === "one", nid = S.people.filter((p) => !p.emp).length;
      return ["Excel, PDF, picture", `<p class="sub">${L.label(ui.ym)}</p><div class="seg">${[["one", esc(G().name) + " only"], ["all", "All rosters"]].map(([v, t]) => `<button data-act="expScope" data-v="${v}" aria-selected="${(one ? "one" : "all") === v}">${t}</button>`).join("")}</div>
        <div class="stack">${[["xlsx", "Excel", "Your usual sheet, with working totals"], ["pdf", "PDF", "A4, one page for each roster"], ["png", "Picture", "To drop straight into the group"]].map(([k, t, s]) => `<div class="opt two2"><span><b>${t}</b><small>${s}</small></span>${btn("save", "Save", { c: "gl m5", d: `data-v="${k}"` })}${btn("send", "WhatsApp", { i: "chat", c: "gl wa", d: `data-v="${k}"` })}</div>`).join("")}<p class="mute">Press WhatsApp, then choose your group.</p>
        <div class="opt two2"><span><b>MICU Roster app</b><small>Everybody sees the month there. Or save it as a file${nid ? ` (${plural(nid, "doctor")} without an ID will be left out)` : ""}</small></span>${btn("live", "Send", { i: "up", c: "gl m5" })}${btn("save", "File", { d: 'data-v="micu"' })}</div></div>`];
    },
    // A link that a guest sends back.
    link: ({ url, title, text, msg }) => [title, `<p class="sub">${text}</p><div class="acts">${waBtn(guest && guest.me, msg, "Send on WhatsApp")}${btn("copyLink", "Copy link", { i: "link" })}</div>${linkBox(url)}`],
    full: ({ url, text }) => { const a = S.groups.map((g) => [g, L.order(S, S.people, g.id).filter((p) => p.ph)]).filter((x) => x[1].length); return ["Blank sheet link", `<p class="sub">${L.label(ui.ym)}, all rosters. Whoever opens it can place M5, K2, M11 and X for everybody and send it back to you. Only a blank sheet with the names goes out, nothing you have placed.</p>${a.length ? `<label class="field"><span>Send to</span><select id="to" data-in="to"><option value="">Choose in WhatsApp</option>${a.map(([g, b]) => `<optgroup label="${esc(g.name)}">${b.map((p) => `<option value="${p.ph}">${esc(p.name)}</option>`).join("")}</optgroup>`).join("")}</select></label>` : ""}<div class="acts">${waBtn("", text, "Send on WhatsApp")}${btn("copyLink", "Copy link", { i: "link" })}</div>${linkBox(url)}`]; },
    back: () => ["Send back", `<p class="sub">Write your name, so the person who makes the roster knows who sent it.</p>${F("bn", "Your name", guest.sn, { x: 'maxlength="60" autocomplete="name"' })}${btn("backGo", "Next", { c: "gl m5" })}`],
    fixWho: () => { const w = L.fixWho(S, ui.ym), ps = L.order(S, S.people, "spec"); return ["Names in the fixed roster", `<p class="sub">From ${L.label(ui.ym)} on. Earlier months stay as they are.</p>${w.map((id, i) => `${i === 4 ? "<hr>" : ""}<label class="phr"><span>Line ${i + 1}<small>M11 on ${fridays(i)}</small></span><select id="fw${i}"><option value="">Not set</option>${ps.map((p) => `<option value="${p.id}" ${p.id === id ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</select></label>`).join("")}<div class="acts">${btn("fixSave", "Save", { c: "gl m5" })}</div>`]; },
    exOpen: ({ g }) => { const ms = Array.from({ length: 25 }, (_, i) => L.shift(today(), i - 18)); if (!ms.includes(S.bal.upto)) ms.push(S.bal.upto); return ["Old balance", `<p class="sub">Write how many extra duties each one has so far. You write the months after it one by one.</p><label class="phr"><span><b>Counted up to the end of</b></span><select id="xu">${ms.sort().map((m) => `<option value="${m}" ${m === S.bal.upto ? "selected" : ""}>${L.label(m)}</option>`).join("")}</select></label>${L.order(S, S.people, g.id).map((p) => numRow("xp-" + p.id, esc(p.name), "", S.bal.open[p.id], "0")).join("")}<div class="acts">${btn("exOpenSave", "Save", { c: "gl m5" })}</div>`]; },
    exMonth: ({ g, ym }) => [`${g.name}, ${L.label(ym)}`, `<p class="sub">Write how many each one did more or less this month. Minus for less. Leave it empty when there is nothing.</p>${L.roll(S, ym, g.id).map((p) => numRow("xp-" + p.id, esc(p.name), `${plural(L.count(S, ym, p.id).total, "duty").replace("dutys", "duties")} this month, balance before ${L.balance(S, p.id, L.shift(ym, -1))}`, L.extra(S, ym, p.id), "0")).join("")}<div class="acts">${btn("exMonthSave", "Save", { c: "gl m5" })}</div>`],
    live: (a) => {
      const t = `Send ${L.label(a.ym)} to MICU Roster`;
      if (a.err) return [t, `<p class="note bad">${esc(a.err)}</p><div class="acts">${btn("live", "Try again", { c: "gl m5" })}</div>`];
      if (a.done) return ["Sent to MICU Roster", `<p>${ic("ok")} ${a.done}</p><div class="acts">${btn("close", "Done", { c: "gl m5" })}${a.back ? btn("liveBack", "Put back as it was") : ""}</div>`];
      if (!a.live || a.busy) return [t, `<p class="mute">${a.busy ? "Sending…" : "Reading the MICU Roster app…"}</p>`];
      const p = a.plan, ch = p.rows.filter((r) => r.diff.length), go = ch.filter((r) => !a.skip.has(r.id)), own = ch.some((r) => r.diff.some((x) => x.own)), n = p.rows.reduce((s, r) => s + Object.keys(r.days).length, 0), old = Store.load(SENT), pr = S.groups.map((g) => [g, L.progress(S, a.ym, g)]).filter((x) => x[1] < 100);
      const day = (x) => `<span${x.own ? ' class="own"' : ""}><b>${x.d}</b> ${x.a || "off"} ${ic("right")} ${x.b || "off"}</span>`;
      const miss = p.miss.length ? `<h4>Who are they in MICU Roster?</h4><p class="mute">These doctors have no ID here, or the ID is not in MICU Roster. They are not sent until you choose. The ID is saved, so this is asked once.</p>${p.miss.map((m) => m.here ? `<label class="phr"><span>${esc(m.name)}${m.emp ? `<small>ID ${esc(m.emp)} not found there</small>` : ""}</span><select data-miss="${m.pid}"><option value="">Choose</option>${p.rest.map((q) => `<option value="${esc(q.id)}" ${a.guess[m.pid] === q.id ? "selected" : ""}>${esc(q.name)}, ${esc(q.id)}</option>`).join("")}</select></label>` : `<p>${esc(m.name)}: no longer in your doctors list, not sent.</p>`).join("")}${p.miss.some((m) => m.here) ? `<div class="acts">${btn("liveIds", "Save these IDs", { c: "gl m5" })}</div>` : ""}` : "";
      return [t, `<p class="sub">Matched by ID, so the order does not matter. Only M5, K2 and M11 go. No X, no brackets, no notes.</p>
        ${pr.length ? `<p class="note">${pr.map(([g, v]) => `${esc(g.name)} roster is ${v}% placed`).join(". ")}.</p>` : ""}${p.twice.map(([x, y, id]) => `<p class="note bad">${esc(x)} and ${esc(y)} have the same ID ${esc(id)}. Only the first is sent.</p>`).join("")}${miss}
        <h4>What will change there</h4>${own ? '<p class="note bad">The marked days were changed in the MICU Roster app after the last upload. Sending replaces them. Take the tick off to leave a doctor as they are there.</p>' : ""}
        ${ch.length ? `<div class="lv">${ch.map((r) => `<div><label class="check"><input type="checkbox" data-in="skip" data-v="${esc(r.id)}" ${a.skip.has(r.id) ? "" : "checked"}><span><b>${esc(r.name)}</b><small>ID ${esc(r.id)}${r.live && r.live.trim().toLowerCase() !== r.name.trim().toLowerCase() ? `, there: ${esc(r.live)}` : ""}</small></span></label><p>${r.diff.map(day).join("")}</p></div>`).join("")}</div>` : `<p>${ic("ok")} ${p.rows.length ? "Nothing. MICU Roster already has the same duties." : "Nobody is matched yet."}</p>`}
        ${p.rest.length && !p.miss.length ? `<p class="mute">Not in this roster, so left as they are there: ${p.rest.map((q) => esc(q.name)).join(", ")}.</p>` : ""}
        <div class="acts">${go.length ? btn("liveGo", `Send ${plural(go.length, "doctor")}`, { i: "up", c: "gl m11", d: n ? "" : "disabled" }) : ""}${btn("close", "Not now")}</div>${n ? "" : '<p class="mute">No duties are placed in this month.</p>'}
        ${old && old.ym === a.ym && old.uid === cloud.st.email ? `<div class="acts">${btn("liveBack", `Undo the last sending (${esc(old.at)})`)}</div>` : ""}`];
    },
    phones: () => ["WhatsApp numbers", `<p class="sub">Kept only ${cloud && cloud.st.email ? "in your account" : "in this browser"} and in your backup file. Numbers starting with 01 are read as Bangladesh. For another country, write its code first.</p><label class="phr"><span><b>Your own number</b><small>Sheets sent back come here. It is inside the links you send.</small></span><input type="tel" data-in="ph" data-p="" value="${S.set.me ? "+" + S.set.me : ""}" placeholder="01XXXXXXXXX" maxlength="24"></label>${S.groups.map((g) => `<h4>${esc(g.name)}</h4>${L.order(S, S.people, g.id).map((p) => `<label class="phr"><span>${esc(p.name)}</span><input type="tel" data-in="ph" data-p="${p.id}" value="${p.ph ? "+" + p.ph : ""}" placeholder="01XXXXXXXXX" maxlength="24"></label>`).join("")}`).join("")}<div class="acts">${btn("close", "Done", { c: "gl m5" })}</div>`],
    ready: ({ f, saved }) => ["Send on WhatsApp", `<p>${saved ? `${f.length > 1 ? "The files are" : `<b>${esc(f[0].name)}</b> is`} saved on this device. This browser cannot hand ${f.length > 1 ? "them" : "it"} to WhatsApp, so open WhatsApp, choose the group and attach ${f.length > 1 ? "them" : "it"} there.` : "The file is ready. Press Send, then choose WhatsApp and the group."}</p><div class="acts">${saved ? "" : btn("sendReady", "Send", { i: "chat", c: "gl wa" })}<a class="btn ${saved ? "gl wa" : ""}" target="_blank" rel="noopener" href="https://wa.me/">${ic("chat")}<span>Open WhatsApp</span></a></div>`],
    paste: () => ["Paste a reply link", `<p class="sub">Paste the link here, or the whole WhatsApp message.</p>${F("pst", "Link", "", { area: 1 })}${btn("readPaste", "Open it", { c: "gl m5" })}`],
    take: ({ o, a, b }) => o.t === "req" ? ["New request", `<p><b>${esc(a)}</b> for ${L.label(o.ym)}</p><p>Days off: <b>${o.days.join(", ") || "none"}</b></p>${o.note ? `<p class="note">${esc(o.note)}</p>` : ""}<div class="acts">${btn("takeIt", "Add request", { c: "gl m5" })}${btn("close", "Not now")}</div>`]
      : ["Duties received", `<p>${plural(a, "duty box").replace("boxs", "boxes")} for ${L.label(o.ym)}${o.sn ? `, from <b>${esc(String(o.sn).slice(0, 60))}</b>` : ""}.</p>${b ? `<p class="note bad">${b} of them replace something you already placed.</p>` : ""}<p class="mute">They will be locked, so they cannot be changed by mistake.</p><div class="acts">${btn("takeIt", "Place them", { c: "gl m5" })}${btn("close", "Not now")}</div>`],
    req: ({ pid, days, ym }) => ["Write a request", `<label class="field"><span>Doctor</span><select id="rp"><option value="">General note</option>${S.groups.map((g) => `<optgroup label="${esc(g.name)}">${S.people.filter((p) => p.g === g.id).map((p) => `<option value="${p.id}" ${p.id === pid ? "selected" : ""}>${esc(p.name)}</option>`).join("")}</optgroup>`).join("")}</select></label><p class="sub">Days off in ${L.label(ym)}</p>${dayGrid(ym, days)}${F("rn", "Note", ui.draftNote || "", { area: 1 })}${btn("saveReq", "Save request", { c: "gl m5" })}`],
    person: ({ p, isNew }) => [isNew ? "Add doctor" : "Edit doctor", `${F("pn", "Name", p.name, { x: 'maxlength="60"' })}${F("pe", "ID", p.emp, { x: 'maxlength="30"' })}<label class="field"><span>Post</span><select id="po" data-in="post"><option value="">Not set</option>${postsIn().map((t) => `<option ${t === p.post ? "selected" : ""}>${esc(t)}</option>`).join("")}<option value="+">Another post</option></select></label><label class="field" id="pxl" hidden><span>Name of the post</span><input id="px" maxlength="40"></label><label class="field"><span>Place on the roster</span><select id="pg">${poolOpts(p.k)}</select></label><div class="acts">${btn("savePerson", "Save", { c: "gl m5" })}${isNew ? "" : btn("delPerson", "Delete doctor", { c: "danger" })}</div>`],
    del: ({ p }) => { const a = Object.keys(S.months).filter((ym) => ym >= today() && S.months[ym].cells[p.id]).sort(); return [`Delete ${p.name}?`, `<p class="sub">Past months stay as they are.</p><div class="stack"><button class="opt" data-act="delNow" data-v="all"><b>Remove now</b><small>${a.length ? "Also clears duties in " + a.map(L.label).join(", ") : "Not on any present or coming roster"}</small></button>${a.length ? `<button class="opt" data-act="delNow" data-v="keep"><b>Keep in ${L.label(a[a.length - 1])} and before</b><small>Leaves from ${L.label(L.shift(a[a.length - 1], 1))}</small></button>` : ""}${btn("close", "Cancel")}</div>`]; },
    group: ({ g, isNew }) => { const q = isNew ? g : L.need(S, ui.ym, g); return [isNew ? "Add roster" : `${g.name} roster`, `${F("gn", "Name", g.name)}${F("gt", "Sheet title", g.title)}<div class="pair">${F("gm", "Morning, each day", q.m, { type: "number", x: 'min="0" max="50" inputmode="numeric"' })}${F("gk", "Night, each day", q.n, { type: "number", x: 'min="0" max="50" inputmode="numeric"' })}</div>${isNew ? "" : `<label class="check"><input type="checkbox" id="go"> Use these numbers only for ${L.label(ui.ym)}</label>`}<p class="mute">M11 counts in both morning and night.</p>${isNew ? "" : btn("addPool", "Add a part to this sheet", { i: "plus" })}<div class="acts">${btn("saveGroup", "Save", { c: "gl m5" })}${isNew || S.groups.length < 2 ? "" : btn("delGroup", "Delete roster", { c: "danger" })}</div>`]; },
    pool: ({ k, g, isNew }) => [isNew ? "Add a part" : k.name, `<p class="sub">A part of the ${esc(g.name)} sheet, with a blank line before the next one.</p>${F("kn", "Name", k.name, { x: 'maxlength="40"' })}<div class="acts">${btn("savePool", "Save", { c: "gl m5" })}${isNew || g.pools.length < 2 ? "" : btn("delPool", "Delete part", { c: "danger" })}</div>`],
    addLine: ({ k }) => { const x = L.poolOf(S, k), on = new Set(rows().filter((r) => r.pool === k).map((r) => r.id)); return [`Add a name under ${x.name}`, `<p class="sub">For a doctor who works some duties here this month. A duty placed on the new line also stays in the doctor's own roster and counts once in the total.</p>${tagField("none", "", "What to write in brackets in their own roster")}${S.groups.map((g) => { const a = L.roll(S, ui.ym, g.id).filter((p) => !on.has(p.id)); return a.length ? `<h4>${esc(g.name)}</h4><div class="months">${a.map((p) => `<button class="btn" data-act="lineFor" data-v="${p.id}"><span>${esc(p.name)}${p.post ? `<small>${esc(p.post)}</small>` : ""}</span></button>`).join("")}</div>` : ""; }).join("")}`]; },
    exLine: ({ pid, ex }) => [person(pid).name, `<p class="sub">Added under ${esc(poolName(ex))} for ${L.label(ui.ym)}.</p>${tagField("ltag", (L.month(S, ui.ym).ltag[ex] || {})[pid] || "", "In brackets in their own roster, for every duty on this line")}<div class="stack"><button class="opt" data-act="dropLine" data-v="back"><b>Remove this line</b><small>Its duties go back to the usual line</small></button><button class="opt" data-act="dropLine" data-v="del"><b>Remove this line and its duties</b><small></small></button>${btn("close", "Cancel")}</div>`],
    title: () => ["Sheet title", `${F("st", "Title for " + L.label(ui.ym), L.title(S, ui.ym, G()))}<div class="acts">${btn("saveTitle", "Save", { c: "gl m5" })}${L.month(S, ui.ym).title[G().id] ? btn("resetTitle", "Use the usual title") : ""}</div>`],
    more: () => [`${G().name}, ${L.label(ui.ym)}`, `<div class="stack">${[["lockAll", "Lock everything placed", "Tapping, pasting and clearing will not change it"], ["unlockAll", "Unlock everything", ""], ["clearOpen", "Clear duties that are not locked", "X stays"], ["clearAll", "Clear the whole sheet", "Locked duties and X too"], ["needMonth", "People needed each day", "For this month or every month"], ["cross", S.set.cross === "row" ? "Show other posts on the usual line only" : "Show other posts on an added line", S.set.cross === "row" ? "No added lines, only what you write in brackets" : "The name is added under the group where they work"], ["paste", "Paste a reply link", "Duties or a request sent to you"]].map(([a, t, s]) => `<button class="opt" data-act="${a}"><b>${t}</b><small>${s}</small></button>`).join("")}</div>`],
    settings: () => ["Settings", `<h4>Theme</h4><div class="themes">${THEMES.map(([k, t, c]) => `<button data-act="theme" data-v="${k}" aria-pressed="${S.set.theme === k}"><span>${c.split(",").map((x) => `<i style="background:${x}"></i>`).join("")}</span>${t}</button>`).join("")}</div>
      <h4>Font</h4><div class="seg">${FONTS.map(([k, t]) => `<button data-act="font" data-v="${k}" style="font-family:${t}" aria-selected="${S.set.font === k}">${t}</button>`).join("")}</div><div class="seg">${[["", "Normal"], ["1", "Bold"]].map(([k, t]) => `<button data-act="weight" data-v="${k}" aria-selected="${S.set.bold === !!k}">${t}</button>`).join("")}</div>
      <label class="check"><input type="checkbox" data-in="showId" id="sid" ${S.set.showId ? "checked" : ""}> Show IDs on the sheet and in files</label><label class="check"><input type="checkbox" data-in="whyOut" id="wo" ${S.set.whyOut === false ? "" : "checked"}> Print the reasons for short days under the sheet</label>
      ${cloud ? `<h4>Phone and laptop</h4><p class="mute">${cloud.st.email ? `Signed in as ${esc(cloud.st.email)}. ${CL[cloud.st.mode][0]}.` : "Sign in to have the same roster on every device."}</p><div class="acts">${btn("online", cloud.st.email ? "Account" : "Sign in", { i: "cloud", c: "gl m5" })}</div>` : ""}<h4>WhatsApp numbers</h4><p class="mute">Yours, so sheets come back to you, and those of the doctors you send links to.</p><div class="acts">${btn("phones", "Numbers", { i: "chat" })}</div><h4>Backup</h4><p class="mute">${cloud ? "A file with all rosters, to keep in a safe place." : "The rosters are kept in this browser only. Use a backup file to move them to your other device."}</p><div class="acts">${btn("backup", "Download backup", { c: "gl m5" })}<label class="btn"><span>Open backup</span><input type="file" id="file" data-in="restore" accept=".json,application/json" hidden></label></div>`],
    online: ({ out }) => {
      const st = cloud.st, how = CL[st.mode][0];
      if (st.mode === "choose") return ["Two different rosters", `<p>This device has one roster and your online account has another. Which one do you want to keep everywhere? The other one will be replaced.</p><div class="acts">${btn("backup", "First save this device's roster as a file", { i: "out" })}</div><div class="stack"><button class="opt" data-act="cloudPick" data-v="1"><b>Keep the online roster</b><small>This device gets what is online</small></button><button class="opt" data-act="cloudPick" data-v=""><b>Keep this device's roster</b><small>It replaces what is online</small></button></div>`];
      if (out) return ["Sign out", `<div class="stack"><button class="opt" data-act="cloudOut" data-v=""><b>Sign out</b><small>The roster stays on this device</small></button>${st.mode === "ok" ? '<button class="opt" data-act="cloudOut" data-v="1"><b>Sign out and remove the roster from this device</b><small>For a shared computer. It stays online in your account.</small></button>' : '<p class="note">Not everything is saved online yet, so the roster can only stay on this device for now.</p>'}</div>`];
      if (st.email) return ["Phone and laptop", `<p><b>${how}.</b> ${st.mode === "error" ? esc(st.text) : ""}</p><p class="mute">Signed in as ${esc(st.email)}. Sign in with the same email on your other device. Only this account can open the roster.</p><div class="acts">${st.mode === "error" ? btn("cloudRetry", "Try again", { c: "gl m5" }) : ""}${btn("cloudLeave", "Sign out")}</div>`];
      return ["Same roster on phone and laptop", `<p class="sub">Sign in with your MICU Roster admin email and password, on both devices.</p>${st.mode === "error" ? `<p class="note bad">${esc(st.text)}</p>` : ""}${F("ce", "Email", "", { type: "email", x: 'autocomplete="username" maxlength="100"' })}${F("cp", "Password, at least 8 letters or numbers", "", { type: "password", x: 'autocomplete="current-password" maxlength="100"' })}<div class="acts">${btn("cloudIn", "Sign in", { c: "gl m5" })}${btn("cloudReset", "Forgot password")}</div>`];
    },
    pasteBox: () => ["Paste", `<p class="sub">Your browser did not hand over what you copied. Press and hold in the box, choose Paste, then press the button.</p>${F("pbx", "Copied boxes", "", { area: 1 })}${btn("pasteBoxGo", "Place on the sheet", { c: "gl m5" })}`],
    guestHelp: () => ["Place your duties", `<p>This is the roster for ${L.label(ui.ym)}. Choose M5, K2, M11 or X at the bottom, then tap the boxes, for any doctor. You can also tap one box to pick its duty. When you finish, press <b>Send back</b>.</p>${btn("close", "Start", { c: "gl m5" })}`],
  };
  function openModal(k, a) { ui.modal = [k, a || {}]; drawModal(true); }
  function drawModal(first) {
    const [k, a] = ui.modal, [t, h] = W[k](a), m = $("#modal"), y = m.scrollTop;
    m.innerHTML = `<div class="mh"><h2>${esc(t)}</h2>${icb("close", "x", "Close")}</div>${h}`; m.setAttribute("aria-label", t);
    m.classList.add("on"); $("#overlay").classList.add("on"); if (first) { m.scrollTop = 0; m.focus({ preventScroll: true }); } else m.scrollTop = y;
  }
  function close() { const redo = ui.wrote; ui.modal = null; ui.wrote = false; if (redo) render(); ui.draftNote = ""; $("#modal").classList.remove("on"); $("#overlay").classList.remove("on"); }

  // ---------- links ----------
  const linkTo = async (o) => location.href.split("#")[0] + (await L.pack(o));
  // WhatsApp opens with the text ready. Without a number it asks which chat or group.
  const waUrl = (ph, text) => `https://wa.me/${ph || ""}?text=${encodeURIComponent(text)}`;
  const waBtn = (ph, text, lab) => `<a class="btn gl wa" target="_blank" rel="noopener" href="${esc(waUrl(ph, text))}">${ic("chat")}<span>${lab || "WhatsApp"}</span></a>`;
  const some = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v && (typeof v !== "object" || Object.keys(v).length)));

  // The link carries only the names, never what is already on the sheet. Whoever gets it can place M5, K2, M11 and X for everybody, in every roster.
  async function shareFill() {
    const ym = ui.ym, all = L.everyone(S, ym);
    const url = await linkTo(some({
      t: "fill", ym, g: G().id, me: S.set.me, cr: S.set.cross === "mark" && "mark", set: S.set.theme !== "blaze" && S.set.theme,
      gs: S.groups.map((g) => { const q = L.need(S, ym, g); return [g.id, g.name, q.m, q.n, g.pools.map((k) => [k.id, k.name, all.filter((p) => p.g === g.id && L.roll(S, ym, g.id).includes(p) && p.k === k.id).map((p) => [p.id, p.name])]), L.title(S, ym, g)]; }),
    }));
    openModal("full", { url, text: `Blank roster for ${L.label(ym)}. Place M5, K2, M11 and X for everybody, then press Send back.\n${url}` });
  }
  function receive(o) {
    if (o.t === "ask") return toast("This link is no longer used. Send requests in the MICU Roster app.");
    if (o.t === "fill") return startGuest(o);
    if (guest) return;
    if (o.t === "req") {
      const p = S.people.find((x) => x.id === o.pid) || S.people.find((x) => x.name === o.name);
      if (!p) return toast(`${String(o.name || "This doctor").slice(0, 60)} is not in your doctors list`);
      o.pid = p.id; o.days = L.days(o.days, o.ym); o.note = String(o.note || "").slice(0, 500); ui.ym = o.ym; render(); return openModal("take", { o, a: p.name });
    }
    const g = S.groups.find((x) => x.id === o.g) || S.groups[0], N = L.daysIn(o.ym);
    const put = []; for (const p of L.everyone(S, o.ym)) { const r = L.rowIn((o.c || {})[p.id], N); for (const d in r) put.push([p.id, +d, r[d], ""]); }
    for (const p of L.everyone(S, o.ym)) { const r = o.w && o.w[p.id]; if (r && typeof r === "object") for (const d of L.days(Object.keys(r), o.ym)) { const e = L.rowIn((o.c || {})[p.id], N)[d], k = L.poolOf(S, r[d]); if (!e || !k) continue; const x = put.find((y) => y[0] === p.id && y[1] === d); if (x) x[3] = k.id; else put.push([p.id, d, e, k.id]); } }
    if (!put.length) return toast("No duties in this link");
    ui.ym = o.ym; ui.g = g.id; ui.tab = "sheet"; render();
    openModal("take", { o, put, a: put.length, b: put.filter(([p, d, v]) => { const w = L.get(S, o.ym, p, d); return w && w !== v; }).length });
  }
  function startGuest(o) {
    const N = L.daysIn(o.ym), theme = THEMES.some((t) => t[0] === o.set) ? o.set : "blaze", list = (a) => (Array.isArray(a) ? a : []);
    const s = { v: o.gs && !o.tg ? 1 : 3, groups: [], people: [], set: { theme, font: "poppins", bold: true } };
    if (o.t === "fill" && !o.p) {
      // Every roster, with the names inside their parts.
      s.v = 3; s.set.cross = o.cr; const cells = {}, title = {};
      s.groups = list(o.gs).map((x) => { title[x[0]] = x[5]; return { id: x[0], name: x[1], title: "", m: x[2], n: x[3], pools: list(x[4]).map((k) => { for (const p of list(k[2])) { s.people.push({ id: p[0], name: p[1], g: x[0], k: k[0] }); if (p[2]) cells[p[0]] = L.rowIn(p[2], N); } return { id: k[0], name: k[1] }; }) }; });
      s.months = { [o.ym]: { work: o.w, extra: o.ex, tag: o.tg, ltag: o.lt, off: o.of, title, cells } };
    } else {
      s.groups = [{ id: o.g, name: o.n, title: "", m: (o.q || {}).m, n: (o.q || {}).n }]; s.people = list(o.p).map((p) => ({ id: p[0], g: o.g, name: p[1], gap: p[2], ...(p[4] ? { g: p[3], k: p[4] } : {}) }));
      if (Array.isArray(o.gs)) s.groups = o.gs.map((x) => ({ id: x[0], name: x[1], title: "", m: x[2], n: x[3], pools: list(x[4]).map((k) => ({ id: k[0], name: k[1], mark: k[2] })) }));
      s.set.cross = o.cr;
      s.months = { [o.ym]: { work: o.w, extra: o.ex, tag: o.tg, ltag: o.lt, off: o.of, title: { [o.g]: o.title }, cells: Object.fromEntries(Object.keys(o.c || {}).map((k) => [k, L.rowIn(o.c[k], N)])) } };
    }
    const c = L.clean(s); if (!c) return toast("This link is damaged. Ask for it again.");
    let h = 0; for (const x of JSON.stringify(o)) h = (h * 31 + x.charCodeAt(0)) | 0;
    guest = { t: o.t, key: "roster-maker-guest-" + (h >>> 0).toString(36), base: JSON.parse(JSON.stringify(L.month(c, o.ym).cells)), me: L.phone(o.me), sn: String(o.sn || "").slice(0, 60) };
    S = L.clean(Store.load(guest.key)) || c; past = []; future = []; ui.ym = o.ym; ui.g = o.g; ui.tab = "sheet"; render();
    if (S === c) openModal("guestHelp");
  }
  const guestTop = () => `<header class="top"><div class="brand"><i class="logo gl m5"></i><b>Roster Maker</b></div><div class="tools">${icb("undo", "undo", "Undo", past.length ? "" : "disabled")}${btn("sendBack", "Send back", { i: "out", c: "gl m11" })}</div></header>`;

  // ---------- files ----------
  async function makeFiles(k) {
    const gs = ui.exp === "one" ? [G()] : S.groups, ms = gs.map((g) => X.model(S, ui.ym, g)), tag = `${L.MON[L.parse(ui.ym).m]}-${L.parse(ui.ym).y}`, nm = gs.length === 1 ? gs[0].name.replace(/[^\w-]+/g, "-") + "-" : "";
    const XL = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
    if (k === "xlsx") return [new File([X.xlsx(ms)], `${nm}Roster-${tag}.xlsx`, { type: XL })];
    if (k === "micu") return [new File([X.microFile(S, ui.ym)], `MICU-Central-${tag}.xlsx`, { type: XL })];
    if (k === "pdf") return [new File([await X.pdf(ms)], `${nm}Roster-${tag}.pdf`, { type: "application/pdf" })];
    const out = []; for (let i = 0; i < ms.length; i++) out.push(new File([await X.png(ms[i])], `${gs[i].name.replace(/[^\w-]+/g, "-")}-Roster-${tag}.png`, { type: "image/png" })); return out;
  }
  async function download(files) {
    const dl = window.claude && window.claude.use ? await window.claude.use("downloads") : null;
    for (const f of files) {
      if (dl) { await dl.save({ filename: f.name, data: f }); continue; }
      const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      if (files.length > 1) await new Promise((r) => setTimeout(r, 400));
    }
  }
  async function output(k, share) {
    toast("Making the file…"); await new Promise((r) => setTimeout(r, 30));
    try {
      const f = await makeFiles(k);
      if (share && navigator.share && navigator.canShare && navigator.canShare({ files: f })) { $("#toast").classList.remove("on"); await navigator.share({ files: f }).catch((e) => { if (e.name !== "AbortError") openModal("ready", { f }); }); }
      else if (share) { await download(f); $("#toast").classList.remove("on"); openModal("ready", { f, saved: true }); }
      else { await download(f); toast(f.length > 1 ? "Files saved" : `Saved ${f[0].name}`); }
    } catch (e) { console.error(e); toast("The file could not be made: " + e.message); }
  }

  // ---------- to the MICU Roster app ----------
  const SENT = "roster-maker-sent"; // what was there before the last sending, to put it back
  const isLive = (a) => ui.modal && ui.modal[1] === a;
  async function liveOpen(ym) {
    if (!cloud || !cloud.st.email) { openModal("online"); return toast("First sign in with the MICU Roster admin account"); }
    const a = { ym, skip: new Set() }; openModal("live", a);
    try { a.live = await cloud.hubRead(ym); livePlan(a); } catch (e) { console.error(e); a.err = "Could not read the MICU Roster app: " + e.message; }
    if (isLive(a)) drawModal(true);
  }
  function livePlan(a) {
    a.plan = L.livePlan(S, a.ym, a.live); a.guess = {};
    for (const q of a.plan.rest) { const p = L.guess(S, q.name); if (p && !a.guess[p.id]) a.guess[p.id] = q.id; }
  }
  async function liveSend(a, rows, base, back) {
    a.busy = true; drawModal();
    try {
      await cloud.hubWrite(a.ym, rows, a.live, base);
      if (back) { Store.save(null, SENT); a.done = `${L.label(a.ym)} in MICU Roster is again as it was before.`; }
      else {
        const t = now(); a.back = Store.save({ ym: a.ym, uid: cloud.st.email, at: `${t.getDate()} ${MON[t.getMonth()].slice(0, 3)}, ${L.pad(t.getHours())}:${L.pad(t.getMinutes())}`, rows: rows.map((r) => ({ id: r.id, was: r.days, days: r.was })), base: a.live.base || a.live.rosters }, SENT);
        a.done = `${plural(rows.length, "doctor")} updated in ${L.label(a.ym)}. Everybody can see it in the MICU Roster app now.`;
      }
    } catch (e) { if (e.code !== "changed") console.error(e); a.err = e.code === "changed" ? "Somebody changed this month in the MICU Roster app just now, so nothing was sent. Press Try again to see the present duties." : "Nothing was sent: " + e.message; }
    a.busy = false; if (isLive(a)) drawModal(true); else toast(a.err || "Sent to MICU Roster");
  }

  const enter = (how) => { const e = val("ce"), p = $("#cp").value; if (!e || p.length < 8) return toast(e ? "The password needs at least 8 letters or numbers" : "Write your email"); cloud[how](e, p).then(() => { if (cloud.st.mode !== "choose" && ui.modal && ui.modal[0] === "online") close(); toast("Signed in"); }, (x) => toast(x.message)); };

  // ---------- actions ----------
  const A = {
    none(b) { if (ui.mode && b.dataset.v) A.rowPick(b); }, close,
    selMode() { ui.mode = !ui.mode; ui.brush = ""; ui.rng = null; ui.open = ""; ui.sel = null; render(); },
    rngAll() { ui.rng = box([0, 1], [rows().length - 1, L.daysIn(ui.ym)]); ui.open = ""; paintRng(); },
    rowPick(b, e) { const i = +b.dataset.i; mark2("row", [i, 1], [i, L.daysIn(ui.ym)], e && e.shiftKey); },
    copy() { const r = grab(); if (r) toClipboard(clip.text).then(() => toast("Copied. Paste it here or in Excel."), () => toast("Copied for this app only. The browser did not allow copying outside.")); },
    cut() { const r = grab(); if (!r) return; const p = toClipboard(clip.text), w = wipe(r.g, ""); p.catch(() => {}).then(() => toast("Cut." + locked(w.skip), !!w.n)); },
    rngClear() { const g = target(); if (!g) return toast("Choose the boxes first"); const w = wipe(g, ""); toast((w.n ? "Cleared." : "Nothing to clear.") + locked(w.skip), !!w.n); },
    pasteHere() {
      const ask = () => openModal("pasteBox");
      if (navigator.clipboard && navigator.clipboard.readText) navigator.clipboard.readText().then((t) => (t.trim() || (clip && t === clip.text) ? pasteText(t) : clip ? pasteText(clip.text) : toast("Nothing has been copied yet")), () => (clip ? pasteText(clip.text) : ask()));
      else clip ? pasteText(clip.text) : ask();
    },
    pasteBoxGo() { const t = $("#pbx").value; close(); pasteText(t); },
    copyTable() { const t = tableOut(); tab = { text: t.text, info: {} }; rows().forEach((r) => { for (let d = 1; d <= L.daysIn(ui.ym); d++) tab.info[[r.id, r.ex, d]] = about(r, d); }); toClipboard(t.text, t.html).then(() => toast("Copied with names, dates and totals. Paste it in Excel."), () => toast("The browser did not allow copying")); }, undo() { travel(past, future); $("#toast").classList.remove("on"); }, redo() { travel(future, past); },
    tab(b) { ui.tab = b.dataset.v; ui.sel = null; render(); }, group(b) { ui.g = b.dataset.v; ui.who = ""; ui.sel = null; render(); },
    mon(b) { ui.ym = L.shift(ui.ym, +b.dataset.v); ui.sel = null; render(); }, pickMonth() { openModal("pickMonth"); }, setMonth(b) { ui.ym = b.dataset.v; close(); render(); },
    openGroup(b) { ui.g = b.dataset.v; ui.tab = "sheet"; render(); }, openMonth(b) { ui.ym = b.dataset.v; ui.tab = "sheet"; render(); },
    settings() { openModal("settings"); }, export() { ui.exp = ui.tab === "sheet" ? "one" : "all"; openModal("export"); }, expScope(b) { ui.exp = b.dataset.v; drawModal(); },
    save(b) { output(b.dataset.v); }, send(b) { output(b.dataset.v, true); },
    cell(b, e) { if (dragged) return; const at = [+b.dataset.i, +b.dataset.d]; if (e.shiftKey && !ui.mode) { const t = target(); ui.mode = true; ui.brush = ""; render(); ui.rng = t || box(at, at); } if (ui.mode) return mark2("cell", at, at, e.shiftKey); tapCell(rows()[at[0]], at[1]); }, brush(b) { ui.brush = ui.brush === b.dataset.v ? "" : b.dataset.v; render(); }, day(b, e) { if (ui.mode) return mark2("col", [0, +b.dataset.d], [rows().length - 1, +b.dataset.d], e.shiftKey); openModal("day", { d: +b.dataset.d }); },
    set(b) { const { pid, d, ex } = ui.modal[1], w = L.where(S, ui.ym, L.homeOf(S, ui.ym, pid), d); close(); place({ id: pid, ex: S.set.cross === "row" ? w || ex : "" }, d, b.dataset.v); },
    mark(b) { const { pid, d } = ui.modal[1]; change(() => L.put(S, ui.ym, "mark", pid, d, b.dataset.v)); },
    lock() { const { pid, d } = ui.modal[1]; change(() => L.put(S, ui.ym, "lock", pid, d, L.flag(S, ui.ym, "lock", pid, d) ? 0 : 1)); },
    goto(b) { const p = b.dataset.p, d = b.dataset.d; if (p) { const h = L.homeOf(S, ui.ym, p); ui.sel = { pid: p, d: +d, ex: "" }; if (S.set.cross === "row" && L.group(S, ui.ym, h, +d) === G().id) ui.sel.ex = L.where(S, ui.ym, h, +d); } render(); const c = $(p ? `td[data-p="${p}"][data-x="${ui.sel.ex}"][data-d="${d}"]` : `.dh button[data-d="${d}"]`); if (c) c.scrollIntoView({ block: "center", inline: "center", behavior: "smooth" }); },
    addLine(b) { if (ui.mode) return; openModal("addLine", { k: b.dataset.v }); },
    lineFor(b) { const k = ui.modal[1].k, t = val("tg"); close(); change(() => { const m = L.monthRW(S, ui.ym), x = m.extra; x[k] = [...(x[k] || []), b.dataset.v]; if (t) (m.ltag[k] = m.ltag[k] || {})[b.dataset.v] = t; }, `${person(b.dataset.v).name} added. Place the duties on the new line.`); },
    tagFill(b) { const i = $("#tg"); i.value = b.dataset.v; if (i.dataset.in !== "none") writeTag(i.dataset.in, i.value); },
    exLine(b, e) { if (ui.mode) return A.rowPick(b, e); openModal("exLine", { pid: b.dataset.v, ex: b.dataset.x }); },
    dropLine(b) { const { pid, ex } = ui.modal[1]; close(); change(() => { const m = L.monthRW(S, ui.ym), r = { ...(m.work[pid] || {}) }; m.extra[ex] = (m.extra[ex] || []).filter((x) => x !== pid); if (m.ltag[ex]) delete m.ltag[ex][pid]; for (const d in r) if (r[d] === ex) { L.put(S, ui.ym, "work", pid, d, ""); L.put(S, ui.ym, "tag", pid, d, ""); if (b.dataset.v === "del") for (const k of ["cells", "lock"]) L.put(S, ui.ym, k, pid, d, ""); } }, "Line removed"); },
    cross() { close(); change(() => { S.set.cross = S.set.cross === "row" ? "mark" : "row"; }, S.set.cross === "row" ? "Other posts now show on the usual line only" : "Other posts now show on an added line"); },
    whyFill(b) { $("#why").value = b.dataset.v; },
    saveWhy() { const d = ui.modal[1].d, t = val("why"); close(); change(() => { const w = L.monthRW(S, ui.ym).why; if (t) w[d] = t; else delete w[d]; }, t ? "Reason saved" : "Reason removed"); },
    editPool(b) { const g = S.groups.find((x) => x.pools.some((k) => k.id === b.dataset.v)); openModal("pool", { g, k: g.pools.find((k) => k.id === b.dataset.v) }); },
    addPool() { const g = ui.modal[1].g; openModal("pool", { g, isNew: true, k: { id: "k" + L.uid(), name: "", mark: "" } }); },
    savePool() { const { g, k, isNew } = ui.modal[1], n = val("kn"); if (!n) return toast("Write the name first"); const v = { ...k, name: n, mark: k.mark || "" }; close(); change(() => { const x = S.groups.find((y) => y.id === g.id); if (isNew) x.pools.push(v); else Object.assign(x.pools.find((y) => y.id === k.id), v); }, "Saved"); },
    delPool() { const { g, k } = ui.modal[1]; close(); editPeople(() => { const x = S.groups.find((y) => y.id === g.id); x.pools = x.pools.filter((y) => y.id !== k.id); for (const l of [S.people, ...Object.values(S.months).map((m) => m.roll || [])]) for (const p of l) if (p.k === k.id) p.k = x.pools[0].id; }, `${k.name} deleted, its doctors are in ${g.pools.find((y) => y.id !== k.id).name}`); },
    sheetMore() { openModal("more"); }, needMonth() { openModal("group", { g: G() }); },
    lockAll() { close(); change(() => eachCell((p, d, v) => DUTY[v] && L.put(S, ui.ym, "lock", p, d, 1)), "Placed duties are locked"); },
    unlockAll() { close(); change(() => eachCell((p, d) => L.put(S, ui.ym, "lock", p, d, 0)), "Everything is unlocked"); },
    clearOpen() { close(); change(() => eachCell((p, d, v) => { if (DUTY[v] && !L.flag(S, ui.ym, "lock", p, d)) for (const k of ["cells", "work", "tag"]) L.put(S, ui.ym, k, p, d, ""); }), "Unlocked duties cleared"); },
    clearAll() { close(); change(() => { const m = L.monthRW(S, ui.ym); for (const p of L.roll(S, ui.ym, G().id)) for (const k of ["cells", "lock", "mark", "work", "tag", "off"]) delete m[k][p.id]; for (const k of G().pools) { delete m.extra[k.id]; delete m.ltag[k.id]; } }, "Sheet cleared"); },
    editTitle() { openModal("title"); }, saveTitle() { const t = val("st"); close(); change(() => { L.monthRW(S, ui.ym).title[G().id] = t; }); }, resetTitle() { close(); change(() => { delete L.monthRW(S, ui.ym).title[G().id]; }); },
    unfreeze() { change(() => { delete S.months[ui.ym].roll; }, "This month now follows the doctors list"); },
    copyDir() { const d = prevDir(G()); change(() => { L.monthRW(S, ui.ym).dir[G().id] = d; }); },
    shareFill, paste() { openModal("paste"); }, async readPaste() { const o = await L.unpack(val("pst")); if (!o) return toast("That is not a Roster Maker link"); close(); receive(o); },
    copyLink() { const t = $("#lnk"); (navigator.clipboard ? navigator.clipboard.writeText(t.value) : Promise.reject()).catch(() => { t.select(); if (!document.execCommand("copy")) throw 0; }).then(() => toast("Link copied"), () => toast("Press and hold the link to copy it")); },
    online() { openModal("online"); }, cloudLeave() { openModal("online", { out: true }); }, cloudRetry() { cloud.retry(); },
    cloudIn() { enter("signIn"); },
    cloudReset() { const e = val("ce"); if (!e) return toast("Write your email first"); cloud.reset(e).then(() => toast("A link to set a new password was sent to your email"), (x) => toast(x.message)); },
    cloudPick(b) { cloud.choose(!!b.dataset.v); close(); toast("Done. Both devices will show the same roster."); },
    cloudOut(b) { close(); cloud.signOut(!!b.dataset.v).then(() => toast("Signed out")); },
    phones() { openModal("phones"); },
    fixWho() { openModal("fixWho"); }, fixDay(b) { ui.fd = b.dataset.v; render(); }, fixMonth(b) { ui.ym = b.dataset.v; render(); scrollTo(0, 0); }, fixSheet() { ui.g = "spec"; ui.tab = "sheet"; render(); },
    fixSave() { const a = Array.from({ length: 8 }, (_, i) => val("fw" + i)), u = a.filter(Boolean); if (new Set(u).size < u.length) return toast("The same doctor is in two lines"); close(); change(() => { const k = Object.keys(S.fix).sort(); S.fix = { ...S.fix, [k.length && ui.ym < k[0] ? k[0] : ui.ym]: a }; }, "Names saved"); },
    exOpen(b) { openModal("exOpen", { g: S.groups.find((g) => g.id === b.dataset.v) }); }, exMonth(b) { openModal("exMonth", { g: S.groups.find((g) => g.id === b.dataset.g), ym: b.dataset.v }); },
    exOpenSave() { const { g } = ui.modal[1], v = L.order(S, S.people, g.id).map((p) => [p.id, val("xp-" + p.id)]), u = $("#xu").value; close(); change(() => { S.bal.upto = u; for (const [k, x] of v) setNum(S.bal.open, k, x); }, "Old balance saved"); },
    exMonthSave() { const { g, ym } = ui.modal[1], v = L.roll(S, ym, g.id).map((p) => [p.id, val("xp-" + p.id)]); close(); change(() => { const t = S.bal.months[ym] || (S.bal.months[ym] = { x: {} }); for (const [k, x] of v) setNum(t.x, k, x); if (!Object.keys(t.x).length) delete S.bal.months[ym]; }, "Saved"); },
    step(b) { const i = b.parentNode.querySelector("input"); i.value = Math.max(-99, Math.min(999, (+i.value || 0) + +b.dataset.v)); },
    live() { liveOpen(ui.modal && ui.modal[0] === "live" ? ui.modal[1].ym : ui.ym); },
    liveIds() { const a = ui.modal[1], v = $$("[data-miss]").map((x) => [x.dataset.miss, x.value]).filter((x) => x[1]); if (!v.length) return toast("Choose the names first"); if (new Set(v.map((x) => x[1])).size < v.length) return toast("The same person is chosen twice"); change(() => { for (const [p, id] of v) S.people.find((x) => x.id === p).emp = id; }, "IDs saved"); livePlan(a); drawModal(); },
    liveGo() { const a = ui.modal[1]; liveSend(a, a.plan.rows.filter((r) => r.diff.length && !a.skip.has(r.id))); },
    liveBack() { const a = ui.modal[1], o = Store.load(SENT); if (!o) return; a.done = ""; liveSend(a, o.rows, o.base, true); },
    sendReady() { const f = ui.modal[1].f; navigator.share({ files: f }).then(close, async (e) => { if (e.name === "AbortError") return; await download(f); openModal("ready", { f, saved: true }); }); },
    takeIt() {
      const { o, put } = ui.modal[1]; close();
      if (o.t === "req") { ui.tab = "reqs"; return change(() => { S.reqs = S.reqs.filter((r) => r.done || r.pid !== o.pid || r.ym !== o.ym || String(r.days) !== String(o.days)); S.reqs.push({ id: L.uid(), pid: o.pid, ym: o.ym, days: o.days, note: o.note, done: false, at: Date.now() }); }, "Request added"); }
      change(() => { for (const [p, d, v, w] of put) { L.put(S, o.ym, "cells", p, d, v); L.put(S, o.ym, "off", p, d, v === "X" && ((o.of || {})[p] || {})[d] ? 1 : ""); L.setWork(S, o.ym, p, d, DUTY[v] ? w : ""); if (DUTY[v]) L.put(S, o.ym, "lock", p, d, 1); } }, `${put.length} placed`);
    },
    newReq() { ui.draftNote = ""; openModal("req", { pid: "", days: new Set(), ym: ui.ym }); },
    pick(b) { const set = ui.modal[1].days, d = +b.dataset.d; set.has(d) ? set.delete(d) : set.add(d); b.setAttribute("aria-pressed", set.has(d)); },
    saveReq() { const a = ui.modal[1], pid = val("rp"), note = val("rn"), days = pid ? L.days([...a.days], a.ym) : []; if (!days.length && !note) return toast(pid ? "Pick at least one day or write a note" : "Write the note first"); close(); change(() => S.reqs.push({ id: L.uid(), pid, ym: a.ym, days, note, done: false, at: Date.now() }), "Request saved"); },
    whoIs(b) { const id = $("#who-" + CSS.escape(b.dataset.v)).value; if (!id) return toast("Choose the name"); change(() => { S.people.find((p) => p.id === id).emp = b.dataset.v; }, "ID saved"); hubIn(); },
    reqOk(b) { const r = S.reqs.find((x) => x.id === b.dataset.v), busy = r.days.filter((d) => DUTY[L.get(S, r.ym, r.pid, d)]); change(() => { r.done = true; for (const d of r.was || []) if (!r.days.includes(d) && L.get(S, r.ym, r.pid, d) === "X") for (const k of ["cells", "off"]) L.put(S, r.ym, k, r.pid, d, ""); delete r.was; for (const d of r.days) if (!L.get(S, r.ym, r.pid, d)) L.put(S, r.ym, "cells", r.pid, d, "X"); }, busy.length ? `Already on duty on ${busy.join(", ")}. The other days have X.` : r.days.length ? "X placed on the sheet" : "Marked done"); },
    reqDel(b) { const r = S.reqs.find((x) => x.id === b.dataset.v); change(() => { const ds = r.days, dn = r.done; if (r.sig != null) Object.assign(r, { hid: true, done: true, days: [], note: "" }); else S.reqs = S.reqs.filter((x) => x !== r); if (dn) for (const d of ds) if (L.get(S, r.ym, r.pid, d) === "X") for (const k of ["cells", "off"]) L.put(S, r.ym, k, r.pid, d, ""); }, "Request deleted"); },
    addPerson(b) { openModal("person", { isNew: true, p: { id: "p" + L.uid(), g: b.dataset.g || G().id, k: (S.groups.find((g) => g.id === b.dataset.g) || G()).pools.slice(-1)[0].id, name: "", emp: "", post: "" } }); },
    editPerson(b, e) { if (ui.mode && ui.tab === "sheet") return A.rowPick(b, e); const p = S.people.find((x) => x.id === b.dataset.v); if (p) openModal("person", { p }); else toast("This doctor is no longer in the list"); },
    savePerson() { const { p, isNew } = ui.modal[1], n = val("pn"); if (!n) return toast("Write the name first"); const v = { name: n, emp: val("pe"), k: $("#pg").value, g: L.poolOf(S, $("#pg").value).g, post: $("#po").value === "+" ? val("px") : $("#po").value }; close(); editPeople(() => { if (isNew) S.people.push({ ...p, ...v }); else Object.assign(S.people.find((x) => x.id === p.id), v); }, isNew ? `${n} added` : "Saved"); },
    delPerson() { openModal("del", { p: ui.modal[1].p }); },
    delNow(b) {
      const p = ui.modal[1].p, keep = b.dataset.v === "keep", last = Object.keys(S.months).filter((ym) => S.months[ym].cells[p.id]).sort().pop(); close();
      editPeople(() => { S.people = S.people.filter((x) => x.id !== p.id); for (const ym in S.months) if (!S.months[ym].roll) for (const k of ["cells", "lock", "mark", "work", "tag", "off"]) delete S.months[ym][k][p.id]; S.reqs = S.reqs.filter((r) => r.pid !== p.id || r.done); }, `${p.name} deleted`, keep ? L.shift(last, 1) : today());
    },
    move(b) {
      const v = +b.dataset.v;
      editPeople(() => {
        const a = L.order(S, S.people, S.people.find((x) => x.id === b.dataset.p).g), i = a.findIndex((x) => x.id === b.dataset.p), p = a[i], o = a[i + v]; if (!o) return;
        if (p.k !== o.k) p.k = o.k; // over the blank line into the next part
        else { a[i] = o; a[i + v] = p; }
        S.people = S.people.filter((x) => x.g !== p.g).concat(a);
      });
    },
    editGroup(b) { openModal("group", { g: S.groups.find((g) => g.id === b.dataset.v) }); }, addGroup() { openModal("group", { isNew: true, g: { id: "g" + L.uid(), name: "", title: "", m: 1, n: 1 } }); },
    saveGroup() {
      const { g, isNew } = ui.modal[1], n = val("gn"), num = (id) => Math.max(0, Math.min(50, Math.round(+val(id)) || 0)), q = { m: num("gm"), n: num("gk") }, t = val("gt"), only = !isNew && $("#go").checked;
      if (!n) return toast("Write the name first"); close();
      change(() => {
        if (isNew) return S.groups.push({ ...g, pools: [{ id: g.id + "-1", name: n, mark: n.slice(0, 1).toUpperCase() }], name: n, title: t || n.toUpperCase() + " ROSTER", ...q });
        const x = S.groups.find((y) => y.id === g.id); x.name = n; x.title = t || x.title;
        if (only) { L.monthRW(S, ui.ym).need[x.id] = q; return; }
        // Past months keep the numbers they were made with.
        for (const ym in S.months) if (ym < today()) { if (!S.months[ym].need[x.id]) S.months[ym].need[x.id] = { m: x.m, n: x.n }; }
        delete L.monthRW(S, ui.ym).need[x.id]; Object.assign(x, q);
      }, "Saved");
    },
    delGroup() { const g = ui.modal[1].g; close(); change(() => { const ids = new Set(S.people.filter((p) => p.g === g.id).map((p) => p.id)); S.groups = S.groups.filter((x) => x.id !== g.id); S.people = S.people.filter((p) => p.g !== g.id); S.reqs = S.reqs.filter((r) => !ids.has(r.pid)); ui.g = ""; }, `${g.name} roster deleted`); },
    theme(b) { S.set.theme = b.dataset.v; persist(); render(); }, font(b) { S.set.font = b.dataset.v; persist(); render(); }, weight(b) { S.set.bold = !!b.dataset.v; persist(); render(); },
    backup() { download([new File([JSON.stringify(S)], `Roster-Backup-${now().getFullYear()}-${L.pad(now().getMonth() + 1)}-${L.pad(now().getDate())}.json`, { type: "application/json" })]).then(() => toast("Backup saved"), (e) => toast("Backup was not saved: " + e.message)); },
    sendBack() { const c = L.month(S, ui.ym).cells; for (const p in c) if (Object.keys(c[p]).some((d) => (guest.base[p] || {})[d] !== c[p][d])) return openModal("back"); toast("Place at least one duty first"); },
    async backGo() {
      guest.sn = val("bn");
      const N = L.daysIn(ui.ym), c = {}, w = {}; let n = 0;
      for (const p of S.people) { const r = {}, a = L.month(S, ui.ym).cells[p.id] || {}; for (const d in a) if ((guest.base[p.id] || {})[d] !== a[d]) { r[d] = a[d]; n++; const k = L.where(S, ui.ym, p, d); if (k) (w[p.id] = w[p.id] || {})[d] = k; } if (Object.keys(r).length) c[p.id] = L.rowOut(r, N); }
      const of = {}; for (const p in c) { const o = L.month(S, ui.ym).off[p]; if (o) of[p] = o; }
      const url = await linkTo(some({ t: "duty", ym: ui.ym, g: G().id, sn: guest.sn, c, w, of }));
      openModal("link", { url, title: "Send back", text: `${n} placed. Send it to the person who makes the roster.`, msg: `Roster for ${L.label(ui.ym)}${guest.sn ? " from " + guest.sn : ""}: ${n} placed.\n${url}` });
    },
  };
  const setNum = (o, k, v) => { if (v === "" || !Number.isFinite(+v)) delete o[k]; else o[k] = Math.max(-99, Math.min(999, Math.round(+v))); };
  function eachCell(fn) { for (const p of L.roll(S, ui.ym, G().id)) { const r = L.month(S, ui.ym).cells[p.id] || {}; for (const d of Object.keys(r)) fn(p.id, +d, r[d]); } }

  document.addEventListener("click", (e) => { const b = e.target.closest("[data-act]"); if (b && !b.disabled && A[b.dataset.act]) A[b.dataset.act](b, e); });
  document.addEventListener("input", (e) => {
    const t = e.target;
    if (t.dataset.in === "xn") { const m = L.monthRW(S, ui.ym), g = G().id; m.xn[g] = { ...(m.xn[g] || {}), [t.dataset.k]: t.value }; persist(); }
    if (t.dataset.in === "dir") { L.monthRW(S, ui.ym).dir[G().id] = t.value; persist(); }
    if (t.dataset.in === "tag" || t.dataset.in === "ltag") writeTag(t.dataset.in, t.value);
    if (t.id === "rn") ui.draftNote = t.value;
  });
  document.addEventListener("change", (e) => {
    const t = e.target, k = t.dataset.in;
    if (k === "skip") { const a = ui.modal[1]; t.checked ? a.skip.delete(t.dataset.v) : a.skip.add(t.dataset.v); drawModal(); }
    if (k === "fl") { ui.fl = +t.value; render(); }
    if (k === "fd" && /^\d{4}-\d\d-\d\d$/.test(t.value)) { ui.fd = t.value; ui.ym = t.value.slice(0, 7); render(); }
    if (k === "who") { ui.who = t.value; render(); }
    if (k === "work") { const { pid, d } = ui.modal[1], w = t.value; ui.sel = null; change(() => { L.setWork(S, ui.ym, pid, d, w); if (!w) L.put(S, ui.ym, "tag", pid, d, ""); }, w ? `This duty is in ${poolName(w)}` : "This duty is in the usual place"); }
    if (k === "post") { $("#pxl").hidden = t.value !== "+"; if (t.value === "+") $("#px").focus(); }
    if (k === "to") $("a.wa").href = waUrl(t.value, ui.modal[1].text);
    if (k === "ph") { const n = L.phone(t.value); if (t.value.trim() && !n) { t.classList.add("bad"); return toast("Check this number"); } t.classList.remove("bad"); t.value = n ? "+" + n : ""; const p = S.people.find((x) => x.id === t.dataset.p); if (p) p.ph = n; else S.set.me = n; persist(); }
    if (k === "whyOut") { S.set.whyOut = t.checked; persist(); }
    if (k === "showId") { S.set.showId = t.checked; persist(); render(); }
    if (k === "name" || k === "emp") { const v = t.value.trim(), p = S.people.find((x) => x.id === t.dataset.p); if (k === "name" && !v) { t.value = p.name; return toast("The name cannot be empty"); } past.push(JSON.stringify(S)); future = []; L.freeze(S, today()); p[k] = v; persist(); $('[data-act="undo"]').disabled = false; }
    if (k === "restore" && t.files[0]) t.files[0].text().then((x) => { const s = L.clean(JSON.parse(x)); if (!s) throw 0; close(); change(() => { S = s; ui.g = ""; }, "Backup opened"); }).catch(() => toast("That file is not a Roster Maker backup"));
  });
  // Laptop: arrows move, 5 = M5, 2 or K = K2, 1 = M11, X = X, Delete empties.
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { if (ui.modal) close(); else if (ui.mode) A.selMode(); else if (ui.brush) { ui.brush = ""; render(); } return; }
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); return e.shiftKey ? A.redo() : A.undo(); }
    if (ui.tab === "sheet" && !e.altKey && !ui.modal && (ui.rng || (e.shiftKey && ui.sel)) && !(guest && guest.t !== "fill")) {
      const st = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key], fill = { 5: "M5", m: "M5", 2: "K2", k: "K2", 1: "M11", x: "X", delete: "", backspace: "", 0: "" }[e.key.toLowerCase()];
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "a") { e.preventDefault(); return A.rngAll(); }
      if (e.ctrlKey || e.metaKey) return;
      if (st) {
        e.preventDefault(); const g = target(), end = g.b, lim = (v, a, b) => Math.max(a, Math.min(b, v)), nx = [lim(end[0] + st[0], 0, rows().length - 1), lim(end[1] + st[1], 1, L.daysIn(ui.ym))];
        if (!ui.mode) { ui.mode = true; ui.brush = ""; render(); } ui.rng = e.shiftKey ? box(g.a, nx) : box(nx, nx); ui.open = ""; paintRng();
        const c = $(`td.c[data-i="${nx[0]}"][data-d="${nx[1]}"]`); if (c) c.scrollIntoView({ block: "nearest", inline: "nearest" }); return;
      }
      if (fill !== undefined && ui.rng) { e.preventDefault(); const w = wipe(ui.rng, fill); if (w.skip) toast(locked(w.skip).trim()); return; }
    }
    if (ui.mode) return;
    if (ui.tab !== "sheet" || !ui.sel || e.ctrlKey || e.metaKey || e.altKey || (ui.modal && ui.modal[0] !== "cell")) return;
    const a = rows(), i = a.findIndex((p) => p.id === ui.sel.pid && p.ex === ui.sel.ex), mv = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] }[e.key];
    if (i < 0) return;
    const v = { 5: "M5", m: "M5", 2: "K2", k: "K2", 1: "M11", x: "X", Delete: "", Backspace: "", 0: "" }[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (mv) { e.preventDefault(); close(); const d = Math.max(1, Math.min(L.daysIn(ui.ym), ui.sel.d + mv[1])); const r = a[Math.max(0, Math.min(a.length - 1, i + mv[0]))]; ui.sel = { pid: r.id, ex: r.ex, d }; render(); $("td.sel").scrollIntoView({ block: "nearest", inline: "nearest" }); }
    else if (v !== undefined) {
      e.preventDefault(); const { pid, d } = ui.sel; if (guest && (guest.base[pid] || {})[d]) return toast("This one was already placed. Leave it as it is.");
      if (!guest && L.flag(S, ui.ym, "lock", pid, d)) return toast("This duty is locked"); close(); place(a[i], d, v);
    }
  });
  const readHash = async () => { const o = /#[dz]=/.test(location.hash) && (await L.unpack(location.hash)); if (o) { if (o.t === "duty" || o.t === "req") history.replaceState(null, "", location.href.split("#")[0]); receive(o); } else if (/#[dz]=/.test(location.hash)) toast(window.DecompressionStream ? "This link is damaged. Ask for it again." : "This browser is too old for the link. Update it, or open the link in Chrome."); };
  addEventListener("hashchange", () => { if (/#[dz]=/.test(location.hash)) location.reload(); });
  Store.watch(() => { if (!guest) { const s = L.clean(Store.load()); if (s) { if (cloud) cloud.reload(); S = s; past = []; future = []; render(); } } });
  render(); readHash().then(() => { if (!guest) startCloud(); });
  if ("serviceWorker" in navigator && location.protocol === "https:" && !(window.claude && window.claude.use)) navigator.serviceWorker.register("service-worker.js").catch(() => {});
})();
