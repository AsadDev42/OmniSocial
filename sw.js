/* OmniSocial offline cache: app shell only, no data leaves the browser.
   API requests are never cached and never intercepted: backend data must
   always come fresh from the network (or fail honestly when offline). */
const CACHE = "omnisocial-v9";
/* Shell ki har file aik hi dafa: "./" aur "./website/" directory entries
   duplicate theen (wahi index.html dobara), hata di hain. */
const SHELL = ["./index.html", "./app.css", "./app.js", "./theme.js", "./design-tokens.css", "./preview.css", "./help.html", "./help.css", "./manifest.webmanifest", "./manifest-light.webmanifest",
  "./icon-192.png", "./icon-512.png", "./website/index.html", "./website/website.css", "./website/website.js", "./privacy.html", "./privacy.css",
  "./404.html", "./404.css", "./terms.html", "./terms.css"];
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
      /* Cycle 6 (210): sirf shell wali files cache hoti hain, har URL
         cache mein jama nahi hota. Query wali request bhi cache nahi. */
      const shellPath = SHELL.some(p => url.pathname.endsWith(p.replace("./", "/")));
      if (res.ok && shellPath && !url.search) {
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
