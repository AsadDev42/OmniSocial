## Why

OmniSocial's single-user local PWA and self-hosted `$0/mo` core lack enterprise single sign-on, server-persisted notifications with batched email digests, SuperAdmin diagnostics, self-hosted white-label branding with headless embedding tokens, and opt-in commercial SaaS billing hooks (`PZ-113`, `PZ-114`, `PZ-115`, `PZ-117`, `PZ-119`, `PZ-120`). Organizations need these capabilities strictly opt-in behind environment flags so self-hosted deployments remain permanently `$0` and unlimited by default.

## What Changes

1. **Opt-In Multi-Provider SSO & Generic OIDC (`backend/src/oauth-login.js`)**:
   - Adds Google, GitHub, Apple, and Generic OIDC (`OMNI_OIDC_ISSUER`, `OMNI_OIDC_CLIENT_ID`, `OMNI_OIDC_CLIENT_SECRET`) login flows with PKCE `S256`, single-use `state` CSRF validation, OIDC `nonce` checks, JWS/JWKS signature verification, and SSRF-validated discovery fetches.

2. **Server Notifications, Batched Digests & Pluggable Mailers (`backend/src/notifications-mailer.js`)**:
   - Persists in-app notifications (`post.published`, `post.failed`, `approval.requested`, `agent.trust_alert`, `workspace.invited`) and user digest preferences (`instant`, `daily`, `weekly`, `off`), formats escaped plain-text and HTML digests, sends workspace invite emails, and ships zero-dependency `disabled` (`$0` default), `console`, `resend`, `smtp`, and AWS `ses` (SigV4) transports.

3. **SuperAdmin Diagnostics & Announcements (`backend/src/admin-ops.js`)**:
   - Gates diagnostics behind `OMNI_SUPERADMIN_EMAILS`, exposing workspace/queue health overview, deeply secret-redacted post debug JSON exports (`GET /api/admin/posts/:id/debug`), and system announcement CRUD (`GET/POST/DELETE /api/announcements`).

4. **Headless Embedding & White-Label Config (`backend/src/enterprise-api.js`)**:
   - Issues domain-separated workspace-scoped embed JWTs behind `OMNI_ENTERPRISE_EMBED=1` and persists per-workspace white-label config (`brand_name`, `support_url`, `custom_domain`, `hide_powered_by`) in SQLite without mutating frozen `brand/*` files.

5. **Hard `$0` Self-Hosted Default & Opt-In SaaS Billing (`backend/src/billing-live.js`, `backend/src/enterprise-routes.js`)**:
   - Returns `{ plan: 'self_hosted_unlimited', unlimited: true, priceMonthlyUsd: 0 }` whenever `OMNI_SAAS_BILLING !== '1'`, and processes timing-safe HMAC-SHA256 Stripe webhooks (`stripe_webhook_events` replay idempotency) and RevenueCat bearer-authenticated webhooks when enabled.
   - Exports purely additive `ENTERPRISE_MIGRATION_SQL` and standalone `createEnterpriseRouter(db, deps)`.

## What Remains Unchanged

- Existing core files (`backend/src/app.js`, `backend/src/db.js`, `website/pricing.html`, frozen `brand/*` assets, and offline PWA flows) remain completely untouched.
- Local and self-hosted deployments stay `$0/mo` with zero mandatory email, SSO, or billing services.
