// Run: node --test
const test = require("node:test"), eq = require("node:assert").strict;
const L = require("../js/logic.js");

test("calendar", () => { eq.equal(L.daysIn("2028-02"), 29); eq.equal(L.dow("2027-01", 1), 5); eq.equal(L.shift("2026-12", 1), "2027-01"); });
test("M11 counts as two duties and covers both shifts", () => {
  const s = L.blankState(), g = s.groups[0];
  L.put(s, "2027-01", "cells", "s1", 1, "M11"); L.put(s, "2027-01", "cells", "s1", 3, "M5"); L.put(s, "2027-01", "cells", "s1", 4, "X");
  const c = L.count(s, "2027-01", "s1"); eq.equal(c.total, 3); eq.equal(c.X, 1); eq.equal(c.fri, 2);
  eq.deepEqual(L.cover(s, "2027-01", g, 1), { m: 1, n: 1 });
});
test("rest rules, also across the month end", () => {
  eq.equal(L.rest("K2", "M5"), "bad"); eq.equal(L.rest("M11", "M11"), "bad"); eq.equal(L.rest("M11", "K2"), "soft"); eq.equal(L.rest("M5", "K2"), "");
  const s = L.blankState(); L.put(s, "2027-01", "cells", "s1", 31, "K2"); L.put(s, "2027-02", "cells", "s1", 1, "M5");
  eq.equal(L.cellIssue(s, "2027-02", "s1", 1).sev, "bad");
});
test("duty in another pool moves to the added line, counts for that roster, and stays in the doctor's total", () => {
  const s = L.blankState(), ym = "2027-03", [spec, rmo] = s.groups;
  L.put(s, ym, "cells", "s7", 4, "M11"); L.monthRW(s, ym).extra["rmo-1"] = ["s7"];
  let R = L.lines(s, ym, "rmo"), ex = R.find((r) => r.ex); eq.equal(R.length, 7); eq.equal(ex.id, "s7");
  L.setVal(s, ym, ex, 4, "M5");
  const home = L.lines(s, ym, "spec").find((r) => r.id === "s7");
  eq.equal(L.text(s, ym, home, 4), "M5"); L.monthRW(s, ym).ltag["rmo-1"] = { s7: "Reg" }; eq.equal(L.text(s, ym, home, 4), "M5 (Reg)"); eq.equal(L.text(s, ym, ex, 4), "M5"); eq.equal(L.count(s, ym, "s7").total, 1);
  eq.deepEqual(L.cover(s, ym, spec, 4), { m: 0, n: 0 }); eq.deepEqual(L.cover(s, ym, rmo, 4), { m: 1, n: 0 });
  L.setVal(s, ym, home, 4, "K2", true); eq.equal(L.text(s, ym, home, 4), "K2 (Reg)"); L.setVal(s, ym, home, 4, "M5 (Reg)"); eq.equal(L.where(s, ym, home, 4), "rmo-1");
  s.set.cross = "mark"; eq.equal(L.lines(s, ym, "rmo").length, 6); L.put(s, ym, "tag", "s7", 4, "abc"); eq.equal(L.text(s, ym, home, 4), "M5 (abc)"); L.setVal(s, ym, home, 5, "K2 (picnic)"); eq.equal(L.text(s, ym, home, 5), "K2 (picnic)"); eq.equal(L.where(s, ym, home, 5), "");
  s.set.cross = "row"; L.setVal(s, ym, home, 4, "K2"); eq.equal(L.where(s, ym, home, 4), "");
  // junior in the senior part of the same sheet
  L.monthRW(s, ym).extra["spec-1"] = ["s6"]; R = L.lines(s, ym, "spec"); eq.equal(R[4].id, "s6"); eq.ok(R[4].gap); L.setVal(s, ym, R[4], 9, "M11"); eq.deepEqual(L.cover(s, ym, spec, 9), { m: 1, n: 1 });
  const low = R.find((r) => r.id === "s6" && !r.ex); eq.equal(L.text(s, ym, low, 9), ""); L.setVal(s, ym, low, 9, ""); eq.equal(L.get(s, ym, "s6", 9), "M11"); // same sheet: only on the added line
});
test("old data with blank lines becomes pools", () => {
  const s = L.clean({ groups: [{ id: "spec", name: "Specialist", m: 2, n: 2 }, { id: "rmo", name: "RMO" }], people: [{ id: "a", g: "spec", name: "A", gap: true }, { id: "b", g: "spec", name: "B" }, { id: "c", g: "rmo", name: "C" }] });
  eq.deepEqual(s.groups.map((g) => g.pools.map((k) => k.name)), [["Senior Specialist", "Junior Specialist"], ["RMO"]]); eq.deepEqual(s.people.map((p) => p.k), ["spec-1", "spec-2", "rmo-1"]);
  eq.deepEqual(L.clean(s), s);
});
test("a reason explains a short day", () => {
  const s = L.blankState(), ym = "2027-03", g = s.groups[1]; L.put(s, ym, "cells", "r1", 2, "M11"); const bad = () => L.issues(s, ym, g).filter((x) => x.d === 2 && x.sev === "bad").length;
  eq.equal(bad(), 1); L.monthRW(s, ym).why[2] = "Picnic"; eq.equal(bad(), 0); eq.match(L.issues(s, ym, g).find((x) => x.d === 2).text, /Picnic/);
});
test("links survive the trip, damaged ones are refused", () => {
  const o = { t: "req", ym: "2027-01", note: "ছুটি" }; eq.deepEqual(L.dec("https://x/#d=" + L.enc(o)), o);
  eq.equal(L.dec("https://x/#d=abc"), null); eq.deepEqual(L.rowIn(L.rowOut({ 2: "M5", 31: "M11" }, 31), 31), { 2: "M5", 31: "M11" });
});
test("clean() drops what does not belong", () => {
  eq.equal(L.clean({}), null); const s = L.blankState(); s.months["2027-02"] = { cells: { s1: { 1: "M5", 30: "M5", 2: "<b>" } } }; s.months.bad = {};
  eq.deepEqual(L.clean(s).months["2027-02"].cells, { s1: { 1: "M5" } }); eq.equal(L.clean(s).months.bad, undefined);
});
test("past months keep their names", () => { const s = L.blankState(); L.put(s, "2027-01", "cells", "s1", 1, "M5"); L.freeze(s, "2027-02"); s.people[0].name = "NEW"; eq.equal(L.roll(s, "2027-01", "spec")[0].name, "DR SPECIALIST 1"); });

test("reads blocks copied from Excel", () => {
  const P = [{ id: "a", name: "DR A", emp: "" }, { id: "b", name: "Dr. B", emp: "77" }];
  eq.deepEqual(L.readBlock("m5\t\tM 11\r\nOFF\tX\tK2\r\n", P, 31), { cells: [["M5", "", "M11"], ["", "X", "K2"]] });
  eq.deepEqual(L.readBlock("DR A\t001\tM5\t\t1\nDR B\t077\t\tK2\t1", P, 31), { cells: [["M5", ""], ["", "K2"]] });
  eq.deepEqual(L.readBlock("JAN\t30\t31\tTOTAL\n\tSAT\tSUN\t\nDR B\tM5\t\t1\n\t\t\t\nDR A\t\tK2\t1\nDR Z\tX\tM5\t1", P, 30), { named: [[1, 30, "M5"], [0, 30, ""]], unknown: ["DR Z"] });
  eq.deepEqual(L.readBlock("M11 (S)\tk2(r)", P, 31), { cells: [["M11 (S)", "K2 (r)"]] });
  eq.equal(L.readBlock("hello there", P, 31), null);
  eq.deepEqual(L.readBlock("\t", P, 31), { cells: [["", ""]] });
});

test("an official X keeps its own colour, and only while it is an X", () => {
  const s = L.blankState(), ym = "2027-01", r = L.lines(s, ym, "spec")[0];
  L.setVal(s, ym, r, 5, "Xo"); eq.equal(L.val(s, ym, r, 5), "X"); eq.equal(L.code(s, ym, r, 5), "Xo"); eq.equal(L.text(s, ym, r, 5), "X");
  eq.equal(L.code(L.clean(JSON.parse(JSON.stringify(s))), ym, r, 5), "Xo");
  L.setVal(s, ym, r, 5, "X"); eq.equal(L.code(s, ym, r, 5), "X");
  L.setVal(s, ym, r, 5, "Xo"); L.setVal(s, ym, r, 5, "M5"); L.setVal(s, ym, r, 5, "X"); eq.equal(L.code(s, ym, r, 5), "X");
});

test("links are squeezed, found inside a message, and old ones still open", async () => {
  const o = { t: "ask", ym: "2027-01", p: [["A", Array.from({ length: 14 }, (_, i) => ["s" + i, "DR NAME " + i])]] }, z = await L.pack(o);
  eq.ok(z.startsWith("#z=") && z.length < L.enc(o).length); eq.deepEqual(await L.unpack(`Hello\nhttps://x.test/${z}\nbye`), o);
  eq.deepEqual(await L.unpack("https://x.test/#d=" + L.enc(o)), o); eq.equal(await L.unpack("#z=abc"), null); eq.equal(await L.unpack(await L.pack({ t: "bad", ym: "2027-01" })), null);
});
test("WhatsApp numbers", () => {
  for (const n of ["01712345678", "+880 1712-345678", "8801712345678", "1712345678", "০১৭১২৩৪৫৬৭৮", "00880 1712345678", "+880 01712345678"]) eq.equal(L.phone(n), "8801712345678");
  eq.equal(L.phone("+960 777 1234"), "9607771234"); for (const n of ["", "abc", "0171", null]) eq.equal(L.phone(n), "");
  const s = L.blankState(); s.people[0].ph = "01712345678"; eq.equal(L.clean(s).people[0].ph, "8801712345678");
});
test("two devices: changes are put together, not over each other", () => {
  const C = require("../js/cloud.js"), ym = "2027-01", s = L.blankState(); L.put(s, ym, "cells", "s1", 1, "M5"); L.put(s, ym, "cells", "s2", 1, "K2");
  const base = C.split(s), a = L.clean(s), b = L.clean(s);
  L.put(a, ym, "cells", "s1", 2, "M11"); L.put(a, ym, "cells", "s2", 1, ""); a.people[0].name = "NEW"; L.put(b, ym, "cells", "s3", 5, "X"); L.put(b, "2027-02", "cells", "s1", 1, "M5");
  const m = L.clean(C.join(C.merge(base, C.split(b), C.split(a)).docs));
  eq.equal(L.get(m, ym, "s1", 2), "M11"); eq.equal(L.get(m, ym, "s2", 1), ""); eq.equal(L.get(m, ym, "s3", 5), "X"); eq.equal(L.get(m, "2027-02", "s1", 1), "M5"); eq.equal(m.people[0].name, "NEW");
  eq.deepEqual(C.diff(C.split(m), C.split(L.clean(m))), []);
});

test("requests from the MICU Roster app", () => {
  const s = L.blankState(), ym = "2027-02", q = { ym, emp: "555", name: "Dr One", days: [7, 8], note: "every Friday M11" }; let k;
  eq.equal(L.takeReqs(s, [q], "2027-01", 1), null); s.people[0].emp = "555"; s.reqs = L.takeReqs(s, [q], "2027-01", 1);
  eq.equal(s.reqs.length, 1); eq.equal(s.reqs[0].pid, s.people[0].id); eq.equal(L.takeReqs(s, [q], "2027-01", 2), null); eq.equal(L.takeReqs(L.clean(s), [q], "2027-01", 2), null);
  s.reqs[0].done = true; s.reqs = L.takeReqs(s, [{ ...q, days: [8, 9] }], "2027-01", 3); k = L.clean(s).reqs[0]; eq.equal(k.done, false); eq.deepEqual(k.was, [7, 8]); eq.deepEqual(k.days, [8, 9]);
  s.reqs[0].done = true; s.reqs = L.takeReqs(s, [], "2027-01", 4); eq.deepEqual(s.reqs[0].was, [8, 9]); eq.deepEqual(s.reqs[0].days, []); s.reqs[0].done = true; eq.equal(L.takeReqs(L.clean(s), [], "2027-01", 5), null);
  eq.equal(L.takeReqs(L.blankState(), [{ ...q, ym: "2026-12" }], "2027-01", 1), null);
});

test("fixed roster repeats every 28 days", () => {
  const row = (i, ym) => Array.from({ length: L.daysIn(ym) }, (_, d) => L.fixed(i, ym, d + 1) || ".").join(" ");
  eq.equal(row(0, "2027-01"), ". K2 . M5 . K2 . . . M5 . K2 . M5 . K2 . M5 . K2 . M11 . M5 . K2 . M5 . K2 .");
  eq.equal(row(1, "2027-01"), "M11 . M5 . K2 . M5 . K2 . M5 . K2 . . . M5 . K2 . M5 . K2 . M5 . K2 . M11 . M5");
  eq.equal(row(2, "2027-01"), ". M5 . K2 . M5 . M11 . K2 . M5 . K2 . M5 . K2 . M5 . . . K2 . M5 . K2 . M5 .");
  eq.equal(row(3, "2027-01"), ". . K2 . M5 . K2 . M5 . K2 . M5 . M11 . K2 . M5 . K2 . M5 . K2 . M5 . . . K2");
  eq.deepEqual([0, 1, 2, 3].map((i) => L.fixCount(i, "2027-01").total), [15, 17, 15, 15]); eq.deepEqual([0, 5, 2, 7].map((i) => L.fixCount(i, "2027-02").total), [14, 14, 14, 14]);
  eq.equal(row(6, "2027-05"), row(2, "2027-05")); eq.equal(L.fixed(2, "2027-03", 5), "M11"); eq.equal(L.fixed(3, "2027-03", 12), "M11"); eq.equal(L.fixed(1, "2026-12", 4), "M11");
  // every day of ten years: two in the morning, two at night; M11 only on Fridays
  for (let y = 2027; y < 2037; y++) for (let m = 0; m < 12; m++) { const ym = L.ymOf(y, m); for (let d = 1; d <= L.daysIn(ym); d++) { const a = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => L.fixed(i, ym, d)).filter(Boolean).sort().join(); eq.equal(a, L.dow(ym, d) === 5 ? "M11,M11" : "K2,K2,M5,M5", ym + "-" + d); } }
  const s = L.blankState(); eq.deepEqual(L.clean({ ...s, fix: undefined }).fix, s.fix); s.fix["2027-06"] = ["s2", "s1", "s3", "s4", "", "s6", "s7", "s8"]; eq.deepEqual(L.clean(s), s); eq.equal(L.fixWho(s, "2027-05")[0], "s1"); eq.equal(L.fixWho(s, "2028-01")[0], "s2"); eq.equal(L.fixWho(s, "2026-01")[0], "s1");
});
test("extra duties are typed by hand and added up", () => {
  const s = L.blankState(), bal = (ym) => ["r1", "r2", "r3"].map((p) => L.balance(s, p, ym));
  for (let d = 1; d <= 28; d++) L.put(s, "2027-02", "cells", "r1", d, "M11"); eq.deepEqual(bal("2027-02"), [0, 0, 0]); // nothing by itself
  s.bal.open = { r1: 5, r2: 6 }; s.bal.months = { "2027-01": { x: { r1: 9 } }, "2027-02": { x: { r1: 1, r3: -7 } }, "2027-04": { x: { r3: 4, r1: 0 } } };
  eq.deepEqual(bal("2027-01"), [5, 6, 0]); eq.deepEqual(bal("2027-02"), [6, 6, -7]); eq.deepEqual(bal("2027-04"), [6, 6, -3]); eq.equal(L.extra(s, "2027-04", "r1"), 0); eq.equal(L.extra(s, "2027-04", "r2"), null);
  eq.deepEqual(L.clean(s), s);
  eq.deepEqual(L.clean({ ...s, bal: { upto: "x", open: { r1: "<b>", r2: "4", r3: "" }, months: { "2027-02": { base: { rmo: 9 }, x: {} } } } }).bal, { upto: "2027-01", open: { r2: 4 }, months: {} });
});

test("a month for the MICU Roster app", () => {
  const s = L.blankState(), ym = "2027-02"; s.people[0].emp = "b1"; s.people[1].emp = "77"; s.people[2].emp = "77"; s.people[8].emp = "500"; s.people[9].emp = "999";
  L.put(s, ym, "cells", "s1", 1, "M11"); L.setWork(s, ym, "s1", 1, "rmo-1"); L.put(s, ym, "tag", "s1", 1, "S"); L.put(s, ym, "cells", "s1", 2, "X"); L.put(s, ym, "cells", "r1", 28, "K2");
  const live = { people: [{ id: "500", name: "R One" }, { id: "B1", name: "S One" }, { id: "77", name: "S Two" }, { id: "9", name: "Other" }], rosters: { B1: { "02": "M5", "03": "K2" }, 77: { "05": "M5" }, 9: { "01": "M5" } }, base: { B1: { "03": "K2" }, 77: { "05": "M5" } } };
  const p = L.livePlan(s, ym, live), one = p.rows.find((r) => r.id === "B1");
  eq.deepEqual(one.days, { "01": "M11" }); eq.deepEqual(one.diff, [{ d: 1, a: "", b: "M11", own: false }, { d: 2, a: "M5", b: "", own: true }, { d: 3, a: "K2", b: "", own: false }]);
  eq.deepEqual(p.rows.map((r) => r.id), ["B1", "77", "500"]); eq.deepEqual(p.rows[1].diff, [{ d: 5, a: "M5", b: "", own: false }]); eq.equal(p.twice.length, 1); eq.deepEqual(p.rest.map((q) => q.id), ["9"]);
  eq.equal(p.miss.length, 10); eq.equal(p.miss.find((m) => m.pid === "r2").emp, "999");
});
