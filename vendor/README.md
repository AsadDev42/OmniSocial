# Vendor libraries (Asad rule 2026-12-19: hamesha asal library code use karne ki try karo)

- `gsap.min.js` — GSAP 3.12.5 core (GreenSock), https://gsap.com
  Standard license: https://gsap.com/standard-license (free use, file ke
  andar license header mojood hai). CDN nahi use hua kyun ke app ki CSP
  `script-src 'self'` hai aur offline/PWA shell chahiye — is liye asal
  library file repo mein vendor ki gayi hai, pattern copy nahi hai.
  Use: section stagger entrance, count-up, chart bar stagger, tab
  indicator slide. GSAP load na ho to app seedha solid render hoti hai
  (cards halke nahi rehte), reduced-motion par animation band.
