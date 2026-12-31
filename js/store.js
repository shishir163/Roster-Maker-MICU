// The copy in this browser. cloud.js keeps it the same on every device of the account.
window.Store = (() => {
  const KEY = "roster-maker-v1";
  let ok = true;
  return {
    load(k) { try { const t = localStorage.getItem(k || KEY); return t ? JSON.parse(t) : null; } catch (e) { return null; } },
    save(s, k) { try { localStorage.setItem(k || KEY, JSON.stringify(s)); ok = true; } catch (e) { ok = false; } return ok; },
    clear() { for (const k of [KEY, "roster-maker-online", "roster-maker-sent"]) localStorage.removeItem(k); },
    // Another tab of the app saved something.
    watch(fn) { addEventListener("storage", (e) => { if (e.key === KEY && e.newValue) fn(); }); },
  };
})();
