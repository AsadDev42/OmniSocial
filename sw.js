/* OmniSocial offline cache: app shell only, no data leaves the browser.
   API requests are never cached and never intercepted: backend data must
   always come fresh from the network (or fail honestly when offline). */
const CACHE = "omnisocial-v2";
/* Shell ki har file aik hi dafa: "./" aur "./website/" directory entries
   duplicate theen (wahi index.html dobara), hata di hain. */
const SHELL = ["./index.html", "./design-tokens.css", "./manifest.webmanifest",
  "./icon-192.png", "./icon-512.png", "./website/index.html", "./privacy.html"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys =>
    Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
  ).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  /* Backend API aur health check: cache band, seedha network. */
  if (url.pathname.includes("/api/") || url.pathname.endsWith("/health")) return;
  e.respondWith(
    fetch(e.request).then(res => {
      /* Sirf kamyab jawab cache hota hai: 404/500 wali ghalti shell ki
         jagah save nahi hogi. */
      if (res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
      }
      return res;
    }).catch(async () => {
      const hit = await caches.match(e.request, { ignoreSearch: true });
      if (hit) return hit;
      /* Navigation offline ho aur exact page cache mein na ho to app shell
         kholo: website ke path par website, warna tool. */
      if (e.request.mode === "navigate") {
        const shell = url.pathname.includes("/website/")
          ? "./website/index.html" : "./index.html";
        const fallback = await caches.match(shell, { ignoreSearch: true });
        if (fallback) return fallback;
      }
      return new Response("", { status: 504, statusText: "Offline" });
    })
  );
});
