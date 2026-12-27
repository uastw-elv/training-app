/* Service Worker der Trainings-App. Version: 62-c90028cd16c3
   Alle Dateien werden beim Installieren geladen (offline nutzbar). Bei Updates werden nur geänderte Dateien neu geladen. */
const FILES = {
 "app.enc": "a94cc6b60904",
 "apple-touch-icon.png": "8b491599dcce",
 "icon-192.png": "1ca1335a1c89",
 "icon-512.png": "87821397c367",
 "icon-maskable-512.png": "7a37a98ca8f6",
 "index.html": "0eaf6901cd15",
 "manifest.webmanifest": "adffd7c700ee"
};
const APP = "tp-app";
const scope = () => self.registration.scope;
const keyOf = (p, h) => new URL(p, scope()).href + "?v=" + h;
self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const c = await caches.open(APP);
    for (const [p, h] of Object.entries(FILES)) {
      const k = keyOf(p, h);
      if (await c.match(k)) continue;
      const r = await fetch(k, { cache: "no-store" });
      if (!r.ok) throw new Error("Laden fehlgeschlagen: " + p);
      await c.put(k, r);
    }
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    const keep = new Set(Object.entries(FILES).map(([p, h]) => keyOf(p, h)));
    const c = await caches.open(APP);
    for (const req of await c.keys()) if (!keep.has(req.url)) await c.delete(req);
    for (const n of await caches.keys()) if (n !== APP) await caches.delete(n);
    await self.clients.claim();
  })());
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin || !url.href.startsWith(scope())) return;
  let p = url.pathname.slice(new URL(scope()).pathname.length);
  if (p === "" || req.mode === "navigate") p = "index.html";
  const h = FILES[p];
  if (!h) return;
  e.respondWith((async () => (await caches.match(keyOf(p, h))) || fetch(req))());
});
/* Morgen-Mitteilung: Text kommt verschlüsselt an und ist hier schon entschlüsselt. Safari verlangt, dass jede Nachricht angezeigt wird. */
self.addEventListener("push", e => {
  let m = {};
  try { m = e.data.json(); } catch (x) {}
  e.waitUntil(self.registration.showNotification(m.t || "Training", { body: m.b || "Dein Programm für heute steht in der App.", icon: "icon-192.png", tag: "morgen", lang: "de" }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close();
  e.waitUntil((async () => {
    const offen = (await self.clients.matchAll({ type: "window", includeUncontrolled: true })).find(c => c.url.startsWith(scope()));
    return offen ? offen.focus() : self.clients.openWindow(scope());
  })());
});
