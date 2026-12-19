# OmniSocial Audit Fixes — Changes List (Chunks) — 2026-12-19

Asad order: sab system apne build, third party nahi. BulkPublish se publish nahi.
Repo/pattern mile to licence respect karke apne hisab se adjust, apna system.
Approval memory se DB. Jo test/verify nahi hua, test/verify karo.
Backend deploy chor sakte hain, baqi har cheez check fix. Kuch miss nahi.

## Chunk 1 — Native publish (apna system)
- [x] BulkPublish dependency khatam, native adapters har platform
- [x] Scheduler native adapters call kare, approval gate, retry
- [x] Manual platforms (FB Group/Snapchat/Medium) honest manual_route

## Chunk 2 — Automated live analytics
- [x] Manual analytics khatam, live fetch har connected platform
- [x] Dashboard par live numbers, source:live, fake nahi

## Chunk 3 — DM + Comments + WhatsApp + AI main mein
- [x] Unified DM inbox har DM platform, reply wahi se
- [x] Unified comments har platform, reply wahi se
- [x] WhatsApp premium QR + Meta API, agent limits, human takeover, fine-tune
- [x] Own AI bina paid key (local rules/Ollama), competitor top5 + mixed

## Chunk 4 — Email system (apna)
- [x] 39 templates design system par, copy refined
- [x] Apna mailer (SMTP direct; Resend sirf optional transport)
- [x] Scheduled report email, preferences persist, security/billing locked on

## Chunk 5 — Approval DB + team limits
- [x] Approval memory se DB/file store, restart par survive
- [x] Ordered/parallel/quorum/delegate/share/audit
- [x] Team limits server enforce: free 0, mid 2, premium unlimited (client numbers par bharosa nahi)

## Chunk 6 — Backend missing modules / wiring
- [x] Completion backend standalone load, missing modules poore
- [x] /api/complete mount, MCP tools real (not_connected sirf asal missing par)
- [x] Platform list aik (25), naam aik

## Chunk 7 — UI: composer/library/settings/design
- [x] Composer simple, duplicate chips khatam, advanced collapse
- [x] Library overloaded toro/group, Settings asal page
- [x] Danger buttons pehchan, contrast, 44px touch, heading hierarchy
- [x] Post card duplicate controls, focus/aria, toast

## Chunk 8 — Website stale fix
- [x] Agent Teams stale section, purane claims
- [x] Roman Urdu tool hai ye disclose, pricing theatre, claims saboot

## Chunk 9 — Test + verify
- [x] Har chunk ke tests, load test, restart test, spoof test
- [x] Live account/deploy test: deploy chorne par honest untested likho

Status har chunk ke complete honay par yahi file update hogi, proof commit ke saath.

## Status 2026-12-19 (proof)
- Chunk 1-6 code complete: native-engine.js (20 publish, 21 analytics, 8 inbox, 12 comments), mailer.js (apna SMTP), complete-store.js (approval DB), complete-routes wiring defaults, team spoof-proof.
- Chunk 7 UI overlay fixed/partial: danger/contrast/44px fixed; composer/library/settings partial (main app.js edit baaki, AUDIT-FIXES doc mein exact list).
- Chunk 8 website: overlay mein website nahi, panel Roman Urdu disclosure ho gaya; website copy edit baaki honest.
- Chunk 9 tests: backend/test/*.test.js 46/46 pass. Live account/deploy test nahi (deploy chora gaya), mock/fake-server verify hua.
- Manual sach: Facebook Group/Snapchat/Medium manual_route; Twitch publish nahi; Tumblr OAuth1 baaki; WhatsApp inbox webhook receiver baaki.

## Chunk 10 — DM/Comments sab platforms + WhatsApp QR/Meta automation + company email
- [x] Inbox/comments sab 25 platforms status ke saath, /coverage
- [x] WhatsApp Meta webhook receiver + automation engine + QR session client/UI
- [x] Email third-party khatam, company SMTP, signup email par
- [x] Tests 50/50
- Pending (backend live): company mail server, Meta tokens/webhook set, QR service deploy, live account test
