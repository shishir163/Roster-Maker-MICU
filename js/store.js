// Where the data lives. Today: this browser. To move to Firebase later, replace these functions only.
window.Store = (() => {
  const KEY = "roster-maker-v1";
  let ok = true;
  return {
    load(k) { try { const t = localStorage.getItem(k || KEY); return t ? JSON.parse(t) : null; } catch (e) { return null; } },
    save(s, k) { try { localStorage.setItem(k || KEY, JSON.stringify(s)); ok = true; } catch (e) { ok = false; } return ok; },
    // Another tab of the app saved something.
    watch(fn) { addEventListener("storage", (e) => { if (e.key === KEY && e.newValue) fn(); }); },
  };
})();
