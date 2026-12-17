## 1. Enterprise Auth, Mailer & Ops Modules
- [x] Author `openspec/changes/enterprise-sso-notifications-billing` proposal, tasks, and `enterprise-ops` specification passing `--strict` validation.
- [x] Implement `backend/src/oauth-login.js` supporting Google, GitHub, Apple, and Generic OIDC with PKCE `S256`, CSRF `state`, `nonce`, JWS/JWKS verification, and SSRF-safe discovery.
- [x] Implement `backend/src/notifications-mailer.js` with `notifications` / `user_notification_prefs` persistence, batched digest formatting, workspace invite emails, and pure-Node `disabled`/`console`/`resend`/`smtp`/`ses` drivers.
- [x] Implement `backend/src/admin-ops.js` with `OMNI_SUPERADMIN_EMAILS` gating, health overview, secret-redacted post debug JSON export, and `system_announcements` CRUD.

## 2. White-Label, Headless Embed, Opt-In SaaS Billing & Router
- [x] Implement `backend/src/enterprise-api.js` with `OMNI_ENTERPRISE_EMBED=1` workspace-scoped embed JWTs and SQLite-backed `tenant_branding` without touching frozen `brand/*` assets.
- [x] Implement `backend/src/billing-live.js` enforcing the hard `$0` `self_hosted_unlimited` default when `OMNI_SAAS_BILLING !== '1'` and timing-safe Stripe HMAC-SHA256 + idempotent replay protection + RevenueCat webhooks when enabled.
- [x] Implement `backend/src/enterprise-routes.js` exporting `ENTERPRISE_MIGRATION_SQL` (7 additive tables) and `createEnterpriseRouter(db, deps)`.

## 3. Verification
- [x] Write and pass self-contained `backend/test/phase6-enterprise.test.js` covering OIDC PKCE/nonce/state/SSRF, Stripe HMAC/replay, `$0` default entitlements, batched digests, SuperAdmin redaction, and white-label/embed isolation.
- [x] Run `npm run spec --prefix tools/product-workflow -- validate enterprise-sso-notifications-billing --strict` and confirm zero edits to existing repository files.
