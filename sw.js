/* OmniSocial offline cache: app shell only, no data leaves the browser.
   API requests are never cached and never intercepted: backend data must
   always come fresh from the network (or fail honestly when offline). */
const CACHE = "omnisocial-v41-r205"; /* Reconcile Postiz Parity Phases 0-7 (37 channels, v34, 80 tables, hosted tools, opt-in Voice default-OFF) with Flow-Map lock, single-home controls, 4-state coverage & Node 22.13 CI fixes. */
/* Shell ki har file aik hi dafa: "./" aur "./website/" directory entries
   duplicate theen (wahi index.html dobara), hata di hain. */
const SHELL = ["./index.html", "./app.css", "./app.js", "./channel-connect.js", "./composer-rich.js", "./automations-ui.js", "./agents-hub.js", "./trust-audit.js", "./media-studio.js", "./copilot-ui.js", "./i18n-rtl.js", "./voice-copilot.js", "./vendor/voice/elevenlabs-client.js", "./backend/vendor/channel-price.js", "./workspace.css", "./workspace.js", "./modules.css", "./shell-chrome.css", "./shell-chrome.js", "./site-preview.css", "./whatsapp-inbox.js", "./composer-media.js", "./hosted-carousel.js", "./contacts-crm.js", "./competitors.js", "./yt-comments.js", "./sites-funnels.js", "./vendor/fflate/fflate-0.8.4.min.js", "./campaigns-ai.js", "./favicon.svg", "./favicon.ico", "./favicon-32x32.png", "./apple-touch-icon.png", "./brand/icon.svg", "./brand/icon-light.svg", "./brand/icon-dark.svg", "./brand/omnisocial.svg", "./brand/omnisocial-dark.svg", "./backend/vendor/x-text.js", "./backend/vendor/post-clock.js", "./backend/vendor/post-media.js", "./theme.js", "./design-tokens.css", "./shadcn.css", "./vendor/design/geist.woff2", "./vendor/design/workspace-icons.svg", "./vendor/design/lucide-nav.svg", "./preview.css", "./help.html", "./help.css", "./manifest.webmanifest", "./manifest-light.webmanifest",
  "./icon-192.png", "./icon-512.png", "./icon-192-light.png", "./icon-512-light.png", "./website/index.html", "./website/features.html", "./website/publishing.html", "./website/platforms.html", "./website/compare.html", "./website/automation.html", "./website/mcp-setup-example.webp", "./website/changelog.html", "./website/platform-accounts.webp", "./website/pricing.html", "./website/roadmap.html", "./website/faq.html", "./website/website.css", "./website/website.js", "./privacy.html", "./privacy.css",
  "./404.html", "./404.css", "./terms.html", "./terms.css"];
// Public marketing visuals must not block the app shell during a rolling deploy.
const WEBSITE_PROOF = [
  "./website/editorial.css", "./website/platform-icons.svg", "./website/three-stage.css", "./website/three-stage.js", "./website/features-workflows.css", "./website/features-workflows.js", "./website/screens/calendar.webp",
  "./website/screens/calendar-mobile.webp", "./website/screens/composer-mobile.webp", "./website/screens/outreach-mobile.webp", "./website/screens/composer.webp",
  "./website/screens/queue.webp", "./website/screens/outreach.webp",
  "./website/screens/reports.webp", "./website/screens/workspace.webp",
  "./website/tools/index.html", "./website/tools/character-counter.html", "./website/tools/utm-builder.html", "./website/tools/best-time-calculator.html", "./website/tools/tools.css", "./website/tools/tools.js",
];
const CACHEABLE = [...SHELL, ...WEBSITE_PROOF];
self.addEventListener("install", e => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(SHELL);
    // A missing or temporarily unavailable screenshot cannot fail the app install.
    await Promise.allSettled(WEBSITE_PROOF.map(path => cache.add(path)));
    await self.skipWaiting();
  })());
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys =>
    // Cycle 10 (282): sirf apnay puranay cache urtay hain. GitHub Pages
    // par doosray projects ke cache isi origin par hotay hain, wo nahi urtay.
    Promise.all(keys.filter(k => k.startsWith("omnisocial-") && k !== CACHE)
      .map(k => caches.delete(k)))
  ).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  /* Backend API aur health check: cache band, seedha network. */
  if (url.pathname.includes("/api/") || url.pathname.endsWith("/health")) return;
  const scopePath = new URL(self.registration.scope).pathname;
  const isRoot = url.pathname === scopePath;
  const isWebsiteRoot = url.pathname === scopePath + "website/" || url.pathname === scopePath + "website";
  const isToolsRoot = url.pathname === scopePath + "website/tools/" || url.pathname === scopePath + "website/tools";
  const shellPath = isRoot || isWebsiteRoot || isToolsRoot || CACHEABLE.some(p =>
    url.pathname === scopePath + p.replace("./", ""));
  const hasRange = Boolean(e.request.headers.get("range"));
  const freshReq = shellPath && !url.search && !hasRange
    ? fetch(e.request.url, { cache: "no-cache", credentials: "same-origin" })
    : fetch(e.request);
  e.respondWith(
    freshReq.then(res => {
      /* Cycle 6 (210): sirf shell wali files cache hoti hain, har URL
         cache mein jama nahi hota. Query wali request bhi cache nahi. */
      // Cycle 11 (303): sirf apnay scope ki shell files cache hoti hain.
      // Pehle doosray project ki /index.html bhi naam milne par cache
      // ho jati thi, kyun ke jaanch sirf akhir ke naam par thi.
      // Cycle 34 (849): range jawab (206) cache mein nahi jata,
      // cache.put gir jaye to bhi jawab nahi rukta
      if (res.ok && res.status === 200 && shellPath && !url.search && !hasRange) {
        const copy = res.clone();
        const cacheKey = isRoot ? "./index.html" : isWebsiteRoot ? "./website/index.html" : isToolsRoot ? "./website/tools/index.html" : e.request;
        caches.open(CACHE).then(c => c.put(cacheKey, copy)).catch(() => {});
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
          : rel === "website/tools" || rel === "website/tools/" || rel === "website/tools/index.html" ? "./website/tools/index.html"
          : ["website/features.html", "website/publishing.html", "website/platforms.html", "website/compare.html", "website/automation.html", "website/changelog.html", "website/pricing.html", "website/roadmap.html", "website/faq.html", "website/tools/character-counter.html", "website/tools/utm-builder.html", "website/tools/best-time-calculator.html", "help.html", "privacy.html", "terms.html", "404.html"].includes(rel)
            ? "./" + rel : "./404.html";
        const fallback = await caches.match(shell, { ignoreSearch: true });
        if (fallback) return fallback;
      }
      return new Response("", { status: 504, statusText: "Offline" });
    })
  );
});
