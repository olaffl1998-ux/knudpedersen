/* Gemmer sidens billeder og skrifter i browseren, så de vises med det samme ved næste besøg.
   Webhotellet sender dem uden besked om, at de må gemmes. Sider, admin, priser og kundeoplysninger gemmes aldrig her. */
const LAGER = "kp-filer-1", MAKS = 500, DAG = 86400000;
const MINE = /^\/(billeder|brands|logo|showroom|fonts)\/.+\.(webp|avif|jpe?g|png|svg|woff2?|css)$/i;
const gem = async (lager, url, svar) => {
  if (svar.status !== 200 || !/^(image|font|text\/css|application\/font)/.test(svar.headers.get("content-type") || "")) return;
  await lager.put(url, svar);
  const alle = await lager.keys();
  if (alle.length > MAKS) await Promise.all(alle.slice(0, 100).map((k) => lager.delete(k)));
};
self.addEventListener("install", (e) => {
  // Alt andet går direkte til serveren uden om denne fil (de browsere, der kan)
  if (e.addRoutes) e.addRoutes([{ condition: { requestMode: "navigate" }, source: "network" }, { condition: { urlPattern: { pathname: "/_serverFn/*" } }, source: "network" }, { condition: { urlPattern: { pathname: "/assets/*" } }, source: "network" }]).catch(() => null);
  self.skipWaiting();
});
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  for (const n of await caches.keys()) if (n.startsWith("kp-filer-") && n !== LAGER) await caches.delete(n);
  await self.clients.claim();
})()));
self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== self.location.origin || !MINE.test(u.pathname) || r.headers.has("range")) return;
  e.respondWith((async () => {
    const lager = await caches.open(LAGER).catch(() => null);
    const gemt = await lager?.match(r.url);
    if (!gemt) {
      const svar = await fetch(r);
      if (lager) e.waitUntil(gem(lager, r.url, svar.clone()).catch(() => null));
      return svar;
    }
    // Er kopien over et døgn gammel, vises den, mens en ny hentes til næste gang
    if (Date.now() - Date.parse(gemt.headers.get("date") || 0) > DAG) e.waitUntil(fetch(r.url, { cache: "reload" }).then((s) => gem(lager, r.url, s)).catch(() => null));
    return gemt;
  })());
});
// Det første besøg: filerne, siden allerede har hentet, lægges i lageret uden at hente dem igen
self.addEventListener("message", (e) => {
  if (!Array.isArray(e.data?.filer)) return;
  e.waitUntil((async () => {
    const lager = await caches.open(LAGER);
    for (const f of e.data.filer.slice(0, 80)) {
      const u = new URL(f, self.location.origin);
      if (u.origin !== self.location.origin || !MINE.test(u.pathname) || (await lager.match(u.href))) continue;
      await fetch(u.href, { cache: "force-cache" }).then((s) => gem(lager, u.href, s)).catch(() => null);
    }
  })());
});
