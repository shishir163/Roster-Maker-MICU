// Works offline. Newest files first when online; raise the number after changing the file list.
const CACHE = "roster-maker-v6";
const FILES = ["./", "index.html", "styles.css", "js/logic.js", "js/export.js", "js/store.js", "js/firebase-config.js", "js/cloud.js", "js/firebase.js", "js/app.js", "manifest.json", "icon-180.png", "icon-192.png", "icon-512.png", ...["poppins", "lato", "roboto"].flatMap((f) => [`fonts/${f}-400.woff2`, `fonts/${f}-700.woff2`])];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith("roster-maker-") && x !== CACHE).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then((x) => x.put(e.request, c)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match("index.html"))));
});
