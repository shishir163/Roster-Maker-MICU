// Run: node --test
const test = require("node:test"), eq = require("node:assert").strict;
const L = require("../js/logic.js");
const rnd = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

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
for (const style of ["12", "fri", "mix", "24"]) test("draft " + style + " covers every shift fairly and keeps what is placed", () => {
  const s = L.blankState(), ym = "2027-03";
  L.put(s, ym, "cells", "s1", 1, "M11"); for (const d of [10, 11, 12]) L.put(s, ym, "cells", "s2", d, "X");
  s.reqs.push({ id: "a", pid: "s3", ym, days: [20], note: "", done: false, at: 0 });
  for (const g of s.groups) {
    const o = L.draft(s, ym, g, style, rnd(7)); eq.ok(!(o.s1 || {})[1] && !(o.s2 || {})[11] && !(o.s3 || {})[20]);
    for (const p in o) for (const d in o[p]) L.put(s, ym, "cells", p, +d, o[p][d]);
    eq.deepEqual(L.issues(s, ym, g), []);
    const t = L.roll(s, ym, g.id).map((p) => L.count(s, ym, p.id).total); eq.ok(Math.max(...t) - Math.min(...t) <= 1, String(t));
  }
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
  eq.deepEqual(L.readBlock("JAN\t30\t31\tTOTAL\n\tSAT\tSUN\t\nDR B\tM5\t\t1\n\t\t\t\nDR A\t\tK2\t1\nDR Z\tX\tM5\t1", P, 30), { named: [["b", 30, "M5"], ["a", 30, ""]], unknown: ["DR Z"] });
  eq.equal(L.readBlock("hello there", P, 31), null);
  eq.deepEqual(L.readBlock("\t", P, 31), { cells: [["", ""]] });
});
