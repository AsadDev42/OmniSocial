# Pre-launch security audit (2026-12-19)

Source: Instagram reel DfuHwbZyZPw by @mayankshah_ai — "Your app works. That doesn't mean it's safe."
Caption points applied: API keys in frontend code; old v2/v3/v4 copies nobody cleaned up;
templates/packages with hidden instructions; pre-launch audit with a short checklist.
Evidence limit: caption extracted; video frames were not available (account not connected).

## Checks run
- [x] Frontend secrets scan (index/app.js/css/html): no API keys, tokens, private keys found.
- [x] Old copies scan: no v2/v3/v4, copy, .bak, old or .tmp files in the repo folder.
- [x] Hidden-instruction scan: no prompt-injection text in templates/docs/code (node_modules excluded).
- [x] Dependencies: backend has exactly one runtime dependency (express). `npm audit` could not run
      here (registry policy denied the audit endpoint) — run it in CI before launch.
- [x] .env files: only backend/.env.example exists; .gitignore covers .env*, *.pem, *.key, databases.
- [x] Backend headers: CSP default-src 'none', X-Frame-Options DENY, HSTS, nosniff, no-store,
      Permissions-Policy, COOP/CORP same-origin. CORS is an allowlist, never wildcard.
- [x] Rate limits on auth, share, invite-accept and the whole API.
- [x] Frontend CSP meta: script-src 'self' (no inline scripts), object-src 'none', base-uri 'self'.
- [x] Output escaping: esc() used for user text; no eval/document.write.
- [x] Share tokens: only SHA-256 hash stored (fixed 2026-12-19), rate-limited public route.

## Fixed in this pass
- Backend auth token moved from localStorage to sessionStorage, so it dies with the tab
  and is not left on a shared machine. Email/URL preference stays in localStorage.
- Nav label/count/Ctrl+K wrap fixed (pending screenshot issue).

## Still pending (honest)
- npm audit in CI (blocked here), live deploy headers check, live account tests with real tokens.
- Passkeys/2FA for OmniSocial login: not built yet; password + rate limit + reset flow exist.
- Secrets rotation if any key was ever committed: check Git history before launch.
