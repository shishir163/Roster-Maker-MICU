// Excel, PDF and picture output. Everything is made on the device; nothing is uploaded.
(function (root) {
  // The same light colours as the roster page: pale Fridays, tinted duties, thin grey lines.
  const FRI = "FBE6E3", RED = "A62618", LINE = "BDB4AC", INK = "1E1712", XC = "D3EAF2", XO = "DCC6F1", MARK = { blue: "CFE8F1", green: "BFEBC0", pink: "EFD0D0", yellow: "FFF0A8" };
  const TINT = { blaze: ["FFF1C4", "E2E1E0", "EBCFCA"], coffee: ["F5E8D9", "E0DEDD", "DDD0C8"], graphite: ["ECEDEF", "D9D9DA", "C9CBCE"] };
  const DUTIES = ["M5", "K2", "M11"];

  // One plain description of a sheet, used by every format.
  function model(s, ym, g) {
    const N = L.daysIn(ym), people = L.lines(s, ym, g.id), rows = [], tint = TINT[String(s.set.theme).split("-")[0]] || TINT.blaze;
    people.forEach((p, i) => {
      const c = L.count(s, ym, p.id), cells = [];
      for (let d = 1; d <= N; d++) { const v = L.val(s, ym, p, d), m = L.code(s, ym, p, d) !== "Xo" && MARK[L.flag(s, ym, "mark", p.id, d)]; cells.push({ v, t: L.text(s, ym, p, d), bg: m && (v || (!p.ex && !L.get(s, ym, p.id, d))) ? m : v === "X" ? (L.code(s, ym, p, d) === "Xo" ? XO : XC) : L.DUTY[v] ? tint[DUTIES.indexOf(v)] : L.dow(ym, d) === 5 ? FRI : "" }); }
      // Duties shown on another line still belong to the doctor's total.
      const away = {}; for (const k of DUTIES) away[k] = p.ex ? 0 : c[k] - cells.filter((x) => x.v === k).length;
      rows.push({ name: p.name, emp: p.emp, ex: !!p.ex, cells, c, away });
      if (p.gap) rows.push(null);
    });
    const { y, m } = L.parse(ym);
    return {
      N, rows, group: g.name, title: L.title(s, ym, g), corner: L.MON[m].slice(0, 3).toUpperCase() + "." + String(y).slice(2),
      days: Array.from({ length: N }, (_, i) => ({ d: i + 1, w: L.DOW[L.dow(ym, i + 1)], fri: L.dow(ym, i + 1) === 5 })),
      showId: s.set.showId && people.some((p) => p.emp), dir: [(L.month(s, ym).dir[g.id] || "").trim(), s.set.whyOut === false ? "" : Object.keys(L.month(s, ym).why).filter((d) => { const c = L.cover(s, ym, g, +d), q = L.need(s, ym, g); return c.m < q.m || c.n < q.n; }).map((d) => `${d} ${L.MON[m]}: ${L.month(s, ym).why[d]}`).join("\n")].filter(Boolean).join("\n"),
      // What the user wrote about each colour of X.
      xn: [["p", XC], ["o", XO]].map(([q, bg]) => ({ bg, t: ((L.month(s, ym).xn[g.id] || {})[q] || "").trim() })).filter((x) => x.t),
      font: "Lato", bold: s.set.bold,
    };
  }

  // ---------- zip and xlsx ----------
  const CRC = (() => { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc = (b) => { let c = 0xffffffff; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  function join(parts) { let n = 0; for (const p of parts) n += p.length; const o = new Uint8Array(n); n = 0; for (const p of parts) { o.set(p, n); n += p.length; } return o; }
  function zip(files) {
    const te = new TextEncoder(), body = [], dir = []; let at = 0;
    const le = (...a) => { const o = []; for (const [v, n] of a) for (let i = 0; i < n; i++) o.push((v / Math.pow(256, i)) & 255); return new Uint8Array(o); };
    for (const [name, txt] of files) {
      const nb = te.encode(name), b = te.encode(txt), c = crc(b), meta = [[20, 2], [0x800, 2], [0, 2], [0, 2], [0x21, 2], [c, 4], [b.length, 4], [b.length, 4], [nb.length, 2], [0, 2]];
      const h = le([0x04034b50, 4], ...meta);
      body.push(h, nb, b);
      dir.push(le([0x02014b50, 4], [20, 2], ...meta, [0, 2], [0, 2], [0, 2], [0, 4], [at, 4]), nb);
      at += h.length + nb.length + b.length;
    }
    const d = join(dir);
    return join([...body, d, le([0x06054b50, 4], [0, 2], [0, 2], [files.length, 2], [files.length, 2], [d.length, 4], [at, 4], [0, 2])]);
  }
  const xe = (t) => String(t).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const col = (i) => { let t = ""; for (i++; i; i = Math.floor((i - 1) / 26)) t = String.fromCharCode(65 + ((i - 1) % 26)) + t; return t; };

  function workbook(sheets) {
    const reg = (seed) => { const a = seed.slice(); return { a, id: (x) => { let i = a.indexOf(x); if (i < 0) i = a.push(x) - 1; return i; } }; };
    const fonts = reg(['<font><sz val="11"/><name val="Calibri"/></font>']), fills = reg(['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>']);
    const borders = reg(["<border><left/><right/><top/><bottom/><diagonal/></border>"]), xfs = reg(['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>']);
    const side = (n, v) => (v ? `<${n} style="${v}"><color rgb="FF${LINE}"/></${n}>` : `<${n}/>`);
    function style(s) {
      if (!s) return 0;
      const f = fonts.id(`<font>${s.b ? "<b/>" : ""}<sz val="${s.sz || 11}"/><color rgb="FF${s.color || INK}"/><name val="${s.font || "Calibri"}"/></font>`);
      const l = s.bg ? fills.id(`<fill><patternFill patternType="solid"><fgColor rgb="FF${s.bg}"/><bgColor indexed="64"/></patternFill></fill>`) : 0;
      const b = s.bd ? borders.id(`<border>${side("left", s.bd[3])}${side("right", s.bd[1])}${side("top", s.bd[0])}${side("bottom", s.bd[2])}<diagonal/></border>`) : 0;
      return xfs.id(`<xf numFmtId="${s.text ? 49 : 0}" fontId="${f}" fillId="${l}" borderId="${b}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="${s.h || "center"}" vertical="${s.va || "center"}"${s.wrap ? ' wrapText="1"' : ""}/></xf>`);
    }
    const xml = sheets.map((sh) => {
      const rows = sh.rows.map((r, i) => `<row r="${i + 1}"${r.h ? ` ht="${r.h}" customHeight="1"` : ""}>` + r.cells.map((c, j) => {
        if (!c) return "";
        const a = `r="${col(j) + (i + 1)}" s="${style(c.s)}"`;
        if (c.f) return `<c ${a}><f>${xe(c.f)}</f><v>${c.v}</v></c>`;
        if (c.v === "" || c.v == null) return `<c ${a}/>`;
        return typeof c.v === "number" ? `<c ${a}><v>${c.v}</v></c>` : `<c ${a} t="inlineStr"><is><t xml:space="preserve">${xe(c.v)}</t></is></c>`;
      }).join("") + "</row>").join("");
      const m = sh.merges || [];
      return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0"${sh.plain ? "" : ' showGridLines="0"'}>${sh.freeze ? `<pane xSplit="${sh.freeze[0]}" ySplit="${sh.freeze[1]}" topLeftCell="${col(sh.freeze[0]) + (sh.freeze[1] + 1)}" activePane="bottomRight" state="frozen"/>` : ""}</sheetView></sheetViews><cols>${sh.cols.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join("")}</cols><sheetData>${rows}</sheetData>${m.length ? `<mergeCells count="${m.length}">${m.map((x) => `<mergeCell ref="${x}"/>`).join("")}</mergeCells>` : ""}<printOptions horizontalCentered="1"/><pageMargins left="0.3" right="0.3" top="0.4" bottom="0.4" header="0.2" footer="0.2"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="1"/></worksheet>`;
    });
    const H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships", M = "application/vnd.openxmlformats-officedocument.spreadsheetml.";
    const used = [], nm = (t) => { let n = String(t).replace(/[\\/?*[\]:']/g, " ").trim().slice(0, 26) || "Roster", k = n, i = 2; while (used.includes(k.toLowerCase())) k = n + " " + i++; used.push(k.toLowerCase()); return k; };
    const list = (tag, a) => `<${tag} count="${a.length}">${a.join("")}</${tag}>`;
    return zip([
      ["[Content_Types].xml", `${H}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${M}sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${M}styles+xml"/>${xml.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${M}worksheet+xml"/>`).join("")}</Types>`],
      ["_rels/.rels", `${H}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
      ["xl/workbook.xml", `${H}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="${R}"><sheets>${sheets.map((s, i) => `<sheet name="${xe(nm(s.name))}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`],
      ["xl/_rels/workbook.xml.rels", `${H}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${sheets.length + 1}" Type="${R}/styles" Target="styles.xml"/></Relationships>`],
      ["xl/styles.xml", `${H}<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${list("fonts", fonts.a)}${list("fills", fills.a)}${list("borders", borders.a)}<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>${list("cellXfs", xfs.a)}<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
      ...xml.map((x, i) => [`xl/worksheets/sheet${i + 1}.xml`, x]),
    ]);
  }

  function rosterSheet(k) {
    const ids = k.showId ? 1 : 0, first = 1 + ids, W = first + k.N + 4, last = W - 1, end = col(last), base = { font: k.font, b: k.bold };
    const R = [], merges = [];
    const bd = () => ["thin", "thin", "thin", "thin"];
    const n = k.rows.length + 2;
    const line = (i, h, vals) => R.push({ h, cells: vals.map((c, j) => ({ ...c, s: { ...base, sz: 10, ...c.s, bd: bd(i, j, n) } })) });
    R.push({ h: 30, cells: [{ v: k.title, s: { font: k.font, b: true, sz: 16 } }] }); merges.push(`A1:${end}1`);
    const tail = ["M5", "K2", "M11", "TOTAL"];
    line(0, 24, [{ v: k.corner, s: { sz: 12, b: true, color: RED } }, ...(ids ? [{ v: "ID" }] : []), ...k.days.map((d) => ({ v: d.d, s: { b: true, ...(d.fri ? { bg: FRI, color: RED } : {}) } })), ...tail.map((v) => ({ v }))]);
    line(1, 22, [{ v: "" }, ...(ids ? [{ v: "" }] : []), ...k.days.map((d) => ({ v: d.w, s: { sz: 8, b: false, ...(d.fri ? { bg: FRI, color: RED } : {}) } })), ...tail.map(() => ({ v: "" }))]);
    k.rows.forEach((r, i) => {
      const at = R.length + 1, a = col(first) + at, z = col(first + k.N - 1) + at, T = col(first + k.N), U = col(first + k.N + 1), V = col(first + k.N + 2);
      if (!r) return line(i + 2, 22, Array.from({ length: W }, (_, j) => ({ v: "", s: j >= first && j < first + k.N && k.days[j - first].fri ? { bg: FRI } : {} })));
      line(i + 2, 24, [{ v: r.name, s: { sz: 11 } }, ...(ids ? [{ v: r.emp, s: { sz: 9, text: 1 } }] : []),
        ...r.cells.map((c) => ({ v: c.t, s: c.bg ? { bg: c.bg } : {} })),
        ...(r.ex ? ["", "", "", ""].map((v) => ({ v })) : [...DUTIES.map((d) => ({ v: r.c[d], f: `COUNTIF(${a}:${z},"${d}*")` + (r.away[d] ? "+" + r.away[d] : ""), s: { b: false } })), { v: r.c.total, f: `${T + at}+${U + at}+2*${V + at}`, s: { b: true, sz: 11 } }])]);
    });
    if (k.xn.length || k.dir) R.push({ h: 12, cells: [] });
    for (const x of k.xn) {
      const at = R.length + 1, n = x.t.split("\n").reduce((t, l) => t + Math.max(1, Math.ceil(l.length / 130)), 0);
      R.push({ h: Math.min(400, 18 * n + 6), cells: Array.from({ length: W }, (_, j) => ({ v: j ? (j === 1 ? x.t : "") : "X", s: j ? { font: k.font, sz: 11, h: "left", wrap: 1, bd: ["thin", j === last ? "thin" : "", "thin", j === 1 ? "thin" : ""] } : { ...base, bg: x.bg, bd: bd() } })) });
      merges.push(`B${at}:${end}${at}`);
    }
    if (k.dir) {
      const at = R.length + 1, lines = k.dir.split("\n").reduce((t, x) => t + Math.max(1, Math.ceil(x.length / 150)), 0), rows = Math.max(3, lines);
      for (let i = 0; i < rows; i++) R.push({ h: 18, cells: Array.from({ length: W }, (_, j) => ({ v: i || j ? "" : k.dir, s: { font: k.font, sz: 11, h: "left", va: "top", wrap: 1, bd: [i ? "" : "thin", j === last ? "thin" : "", i === rows - 1 ? "thin" : "", j ? "" : "thin"] } })) });
      merges.push(`A${at}:${end}${at + rows - 1}`);
    }
    const wide = Math.max(14, ...k.rows.map((r) => (r ? r.name.length * 1.35 + 2 : 0)));
    return { name: k.group, cols: [wide, ...(ids ? [11] : []), ...k.days.map((_, j) => (k.rows.some((r) => r && r.cells[j].t.length > 3) ? Math.max(7.6, ...k.rows.map((r) => (r ? r.cells[j].t.length * 1.15 : 0))) : 5.4)), 5.4, 5.4, 5.8, 8.5], rows: R, merges, freeze: [first, 3] };
  }
  const xlsx = (models) => workbook(models.map(rosterSheet));

  // The layout that the MICU Central Roster app reads on its upload page.
  function microFile(s, ym) {
    const N = L.daysIn(ym), { y, m } = L.parse(ym), t = { h: "left", text: 1 }, rows = [];
    rows.push({ cells: [{ v: "EMP_DISPLAY_NO", s: t }, { v: "NAME", s: t }, ...Array.from({ length: N }, (_, i) => ({ v: `${L.pad(i + 1)}/${L.pad(m + 1)}/${y}`, s: t }))] });
    for (const g of s.groups) for (const p of L.roll(s, ym, g.id)) if (p.emp) rows.push({ cells: [{ v: p.emp, s: t }, { v: p.name, s: t }, ...Array.from({ length: N }, (_, i) => { const v = L.get(s, ym, p.id, i + 1); return { v: L.DUTY[v] ? v : "OFF", s: t }; })] });
    return workbook([{ name: "Roster", plain: 1, cols: [18, 24, ...Array(N).fill(12)], rows }]);
  }

  // ---------- picture ----------
  async function draw(k, full) {
    const W = 3508, H = 2480, M = 90, fam = `"${k.font}", "Noto Sans Bengali", "Bangla Sangam MN", sans-serif`, wt = k.bold ? 700 : 400;
    try { await Promise.all([document.fonts.load(`400 40px "${k.font}"`), document.fonts.load(`700 40px "${k.font}"`)]); } catch (e) {}
    const cv = document.createElement("canvas"); cv.width = W; cv.height = H;
    let g = cv.getContext("2d");
    const nameW = 430, idW = k.showId ? 170 : 0, tw = 82, totW = 130, dayW = (W - 2 * M - nameW - idW - 3 * tw - totW) / k.N;
    const wrap = (size, width, txt) => { g.font = `${wt} ${size}px ${fam}`; const o = []; for (const p of txt.split("\n")) { let l = ""; for (const w of p.split(" ")) { const t = l ? l + " " + w : w; if (l && g.measureText(t).width > width) { o.push(l); l = w; } else l = t; } o.push(l); } return o; };
    let ds = 44, dl = [], dh = 0, xl = [], xh = 0, bh = 0;
    // Under the table: one line for each colour of X, then the directions box.
    if (k.dir || k.xn.length) for (; ds >= 24; ds -= 4) {
      xl = k.xn.map((x) => ({ bg: x.bg, l: wrap(ds, W - 2 * M - 190, x.t) })); for (const x of xl) x.h = x.l.length * ds * 1.4 + 24;
      xh = xl.reduce((t, x) => t + x.h, 0); dl = k.dir ? wrap(ds, W - 2 * M - 80, k.dir) : []; bh = k.dir ? dl.length * ds * 1.4 + 70 : 0;
      dh = xh + (xh && bh ? 30 : 0) + bh; if (dh < 1000) break;
    }
    const nr = k.rows.length + 2, rh = Math.min(118, (H - 2 * M - 130 - (dh ? dh + 50 : 0)) / nr);
    const used = M + 130 + rh * nr + (dh ? dh + 50 : 0) + M;
    if (!full) { cv.height = Math.ceil(used); g = cv.getContext("2d"); }
    g.fillStyle = "#fff"; g.fillRect(0, 0, W, cv.height);
    const T = (t, x, y, size, o = {}) => { let z = size; g.fillStyle = o.color || "#" + INK; g.textAlign = o.align || "center"; g.textBaseline = "middle"; do g.font = `${o.w || wt} ${z}px ${fam}`; while (o.max && g.measureText(t).width > o.max && --z > 12); g.fillText(t, x, y); };
    T(k.title, W / 2, M + 45, 66, { w: 700, max: W - 2 * M });
    const top = M + 130, x0 = M, xs = [x0, x0 + nameW]; if (idW) xs.push(xs[1] + idW);
    const dx = xs[xs.length - 1]; for (let i = 1; i <= k.N; i++) xs.push(dx + i * dayW);
    for (const w of [tw, tw, tw, totW]) xs.push(xs[xs.length - 1] + w);
    const right = xs[xs.length - 1], fz = Math.min(38, rh * 0.42), tx = dx + k.N * dayW;
    const box = (x, y, w, c) => { g.fillStyle = c; g.fillRect(x, y, w, rh); };
    k.days.forEach((d, i) => { if (d.fri) { g.fillStyle = "#" + FRI; g.fillRect(dx + i * dayW, top, dayW, rh * nr); } });
    T(k.corner, x0 + nameW / 2, top + rh / 2, fz * 1.15, { color: "#" + RED, w: 700 }); if (idW) T("ID", x0 + nameW + idW / 2, top + rh / 2, fz);
    k.days.forEach((d, i) => { const x = dx + (i + 0.5) * dayW; T(String(d.d), x, top + rh / 2, fz, { w: 700, color: d.fri ? "#" + RED : "" }); T(d.w, x, top + rh * 1.5, fz * 0.8, { max: dayW - 6, w: 400, color: d.fri ? "#" + RED : "" }); });
    [...DUTIES, "TOTAL"].forEach((t, i) => T(t, tx + (i < 3 ? (i + 0.5) * tw : 3 * tw + totW / 2), top + rh / 2, fz * 0.92, { max: i < 3 ? tw - 6 : totW - 8 }));
    k.rows.forEach((r, i) => {
      if (!r) return; const y = top + (i + 2) * rh, c = y + rh / 2;
      T(r.name, x0 + nameW / 2, c, fz * 1.05, { max: nameW - 24 }); if (idW) T(r.emp, x0 + nameW + idW / 2, c, fz * 0.86, { max: idW - 12 });
      r.cells.forEach((q, j) => { const x = dx + j * dayW; if (q.bg) box(x, y, dayW, "#" + q.bg); if (q.t !== q.v) { T(q.v, x + dayW / 2, c - fz * 0.45, fz * 0.95, { max: dayW - 6 }); T(q.t.slice(q.v.length + 1), x + dayW / 2, c + fz * 0.55, fz * 0.85, { max: dayW - 6 }); } else if (q.v) T(q.v, x + dayW / 2, c, fz, { max: dayW - 6 }); });
      if (!r.ex) DUTIES.forEach((q, j) => T(String(r.c[q]), tx + (j + 0.5) * tw, c, fz, { w: 400 })); if (!r.ex) T(String(r.c.total), tx + 3 * tw + totW / 2, c, fz * 1.1, { w: 700 });
    });
    g.strokeStyle = "#" + LINE; g.lineWidth = 3; g.beginPath();
    for (let i = 0; i <= nr; i++) { g.moveTo(x0, top + i * rh); g.lineTo(right, top + i * rh); }
    for (const x of xs) { g.moveTo(x, top); g.lineTo(x, top + rh * nr); } g.stroke();
    g.lineWidth = 4; g.strokeRect(x0, top, right - x0, rh * nr);
    let y = top + rh * nr + 50;
    for (const x of xl) { g.fillStyle = "#" + x.bg; g.fillRect(x0, y, 110, x.h); g.lineWidth = 3; g.strokeRect(x0, y, 110, x.h); g.strokeRect(x0, y, right - x0, x.h); T("X", x0 + 55, y + x.h / 2, ds, { w: 700 }); x.l.forEach((t, i) => T(t, x0 + 140, y + 12 + (i + 0.5) * ds * 1.4, ds, { align: "left" })); y += x.h; }
    if (bh) { if (xh) y += 30; g.lineWidth = 4; g.strokeRect(x0, y, right - x0, bh); dl.forEach((t, i) => T(t, x0 + 40, y + 35 + (i + 0.5) * ds * 1.4, ds, { align: "left" })); }
    return cv;
  }
  const toBlob = (cv, type, q) => new Promise((ok, no) => cv.toBlob((b) => (b ? ok(b) : no(new Error("The picture could not be made"))), type, q));
  const png = async (k) => toBlob(await draw(k, false), "image/png");

  async function pdf(models) {
    const te = new TextEncoder(), parts = [], off = []; let at = 0;
    const add = (x) => { const b = typeof x === "string" ? te.encode(x) : x; parts.push(b); at += b.length; };
    const obj = (n, f) => { off[n] = at; add(`${n} 0 obj\n`); f(); add("\nendobj\n"); };
    const P = [842, 595]; add("%PDF-1.4\n");
    obj(1, () => add("<</Type/Catalog/Pages 2 0 R>>"));
    obj(2, () => add(`<</Type/Pages/Count ${models.length}/Kids[${models.map((_, i) => `${3 + i * 3} 0 R`).join(" ")}]>>`));
    for (let i = 0; i < models.length; i++) {
      const cv = await draw(models[i], true), b = new Uint8Array(await (await toBlob(cv, "image/jpeg", 0.93)).arrayBuffer()), n = 3 + i * 3, c = `q ${P[0]} 0 0 ${P[1]} 0 0 cm /I Do Q`;
      obj(n, () => add(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${P[0]} ${P[1]}]/Resources<</XObject<</I ${n + 2} 0 R>>>>/Contents ${n + 1} 0 R>>`));
      obj(n + 1, () => add(`<</Length ${c.length}>>stream\n${c}\nendstream`));
      obj(n + 2, () => { add(`<</Type/XObject/Subtype/Image/Width ${cv.width}/Height ${cv.height}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${b.length}>>stream\n`); add(b); add("\nendstream"); });
      cv.width = cv.height = 1; // hand the memory back (phones)
    }
    const x = at, n = 3 + models.length * 3;
    add(`xref\n0 ${n}\n0000000000 65535 f \n${off.slice(1).map((o) => String(o).padStart(10, "0") + " 00000 n \n").join("")}trailer<</Size ${n}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);
    return join(parts);
  }

  root.X = { FRI, RED, LINE, INK, model, xlsx, microFile, png, pdf, draw };
  if (typeof module !== "undefined") module.exports = root.X;
})(typeof window !== "undefined" ? window : globalThis);
