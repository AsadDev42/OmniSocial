/* OmniSocial offline cache: app shell only, no data leaves the browser.
   API requests are never cached and never intercepted: backend data must
   always come fresh from the network (or fail honestly when offline). */
const CACHE = "omnisocial-v120"; /* 2026-12-27: v120 phone menus, WhatsApp, Analytics and team fixes; version must match Git */
/* Shell ki har file aik hi dafa: "./" aur "./website/" directory entries
   duplicate theen (wahi index.html dobara), hata di hain. */
const SHELL = ["./index.html", "./app.css", "./app.js","./walkthrough-2026-12-21.css","./walkthrough-2026-12-21.js","./update-check.css","./update-check.js", "./vendor/gsap.min.js", "./workspaces.js", "./workspaces.css", "./theme.js", "./demo-data.js", "./design-tokens.css", "./preview.css", "./help.html", "./help.css", "./manifest.webmanifest", "./manifest-light.webmanifest",
  "./brand/omnisocial.svg", "./brand/omnisocial-dark.svg", "./brand/icon-light.svg", "./brand/icon-dark.svg", "./favicon.svg", "./favicon.ico", "./favicon-32x32.png", "./apple-touch-icon.png", "./icon-192.png", "./icon-512.png", "./icon-192-light.png", "./icon-512-light.png", "./website/index.html", "./website/website.css", "./website/editorial.css", "./website/site.css", "./vendor/design/geist.woff2", "./website/website.js", "./website/menu.js", "./website/film.js", "./website/menu-icons.svg", "./website/platform-icons.svg", "./privacy.html", "./privacy.css",
  "./404.html", "./404.css", "./terms.html", "./terms.css",
  "./modules.css", "./vendor/design/lucide-nav.svg", "./whatsapp-inbox.js", "./contacts-crm.js", "./campaigns-ai.js", "./ad-extras.js", "./analytics-more.js", "./ads-mcp.js", "./ad-extras.css", "./post-parts.js", "./reply-ai.js", "./assistant-answers.js", "./comment-dm.js", "./team-approval.js", "./team-approval.css", "./delivery-check.js", "./outreach-stops.js", "./comment-dm-inbox.js", "./omni-media.js", "./funnel-templates.js", "./motion.js", "./strips.js", "./sidebar.js", "./sidebar.css", "./settings-tabs.js", "./comment-dm.css", "./omni-media.css", "./settings-tabs.css", "./motion.css", "./premium.css", "./funnel-flow.css", "./funnel-flow.js", "./sites-funnels.js", "./site-preview.css", "./vendor/fflate/fflate-0.8.4.min.js", "./meta-inbox.js", "./yt-comments.js", "./listening.js","./ad-accounts.js", "./team.js", "./mail-settings.js","./qr.js","./links.js","./links.css","./feeds.js","./brand.js","./reviews.js","./brand.css","./sync-records.js","./alive.js","./page-extras.js","./page-extras.css","./client-approval.js","./client-approval.css","./topics.js","./topics.css","./auth.js","./auth.css"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(p => new Request(p, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => {
    // Cycle 10 (282): sirf apnay puranay cache urtay hain. GitHub Pages
    // par doosray projects ke cache isi origin par hotay hain, wo nahi urtay.
    const old = keys.filter(k => k.startsWith("omnisocial-") && k !== CACHE);
    const isUpdate = old.length > 0;
    return Promise.all(old.map(k => caches.delete(k)))
      .then(() => self.clients.claim())
      .then(() => {
        /* Forced update (Asad 2026-12-21): purani version khuli reh kar
           chalti na rahe. Naya worker aate hi har khuli window ko nayi
           version par reload kar do. Pehli install par reload nahi. */
        if (!isUpdate) return;
        return self.clients.matchAll({ type: "window" }).then(clients =>
          Promise.all(clients.map(c => {
            try { return c.navigate(c.url); } catch (err) { return null; }
          })));
      });
  }));
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  /* Backend API aur health check: cache band, seedha network. */
  if (url.pathname.includes("/api/") || url.pathname.endsWith("/health") || url.pathname.endsWith("/version.json")) return; /* version check hamesha fresh network se */
  e.respondWith(
    fetch(e.request, { cache: "no-cache" }).then(res => {
      /* Cycle 6 (210): sirf shell wali files cache hoti hain, har URL
         cache mein jama nahi hota. Query wali request bhi cache nahi. */
      // Cycle 11 (303): sirf apnay scope ki shell files cache hoti hain.
      // Pehle doosray project ki /index.html bhi naam milne par cache
      // ho jati thi, kyun ke jaanch sirf akhir ke naam par thi.
      const scopePath = new URL(self.registration.scope).pathname;
      const shellPath = SHELL.some(p =>
        url.pathname === scopePath + p.replace("./", ""));
      // Cycle 34 (849): range jawab (206) cache mein nahi jata,
      // cache.put gir jaye to bhi jawab nahi rukta
      if (res.ok && res.status === 200 && shellPath
          && !e.request.headers.get("range")) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy)).catch(() => {});
      }
      return res;
    }).catch(async () => {
      const hit = await caches.match(e.request, { ignoreSearch: true });
      if (hit) return hit;
      /* Navigation offline ho aur exact page cache mein na ho to app shell
         kholo: website ke path par website, warna tool. */
      if (e.request.mode === "navigate") {
        // Cycle 11 (303): maloom rastay par wahi page, anjaan rastay
        // par 404 page. Pehle har anjaan rasta tool khol deta tha.
        const scopePath = new URL(self.registration.scope).pathname;
        const rel = url.pathname.startsWith(scopePath)
          ? url.pathname.slice(scopePath.length) : null;
        const shell = rel === "" || rel === "index.html" ? "./index.html"
          : rel === "website" || rel === "website/" || rel === "website/index.html" ? "./website/index.html" /* Cycle 34 (849) */
          : ["help.html", "privacy.html", "terms.html", "404.html"].includes(rel)
            ? "./" + rel : "./404.html";
        const fallback = await caches.match(shell, { ignoreSearch: true });
        if (fallback) return fallback;
      }
      return new Response("", { status: 504, statusText: "Offline" });
    })
  );
});

/* A click on a reminder brings the open app to the front and shows what it was about. */
self.addEventListener("notificationclick", e => {
  e.notification.close();
  const alert = String((e.notification.data || {}).alert || ""), scope = self.registration.scope;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async list => {
    const open = list.find(c => c.url.startsWith(scope) && !c.url.startsWith(scope + "website"));
    if (!open) return self.clients.openWindow(scope);
    const page = await open.focus().catch(() => open);
    page.postMessage({ alert });
  }));
});
