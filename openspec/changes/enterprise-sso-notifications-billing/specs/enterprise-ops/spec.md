## ADDED Requirements

### Requirement: Opt-In OIDC and Social SSO Login with PKCE, Nonce, State, and SSRF Protection
The backend SHALL provide opt-in SSO flows (`backend/src/oauth-login.js`) for Google, GitHub, Apple, and Generic OIDC (`OMNI_OIDC_ISSUER`). Authorization starts MUST store hashed single-use `state`, hashed `nonce`, and encrypted PKCE `S256` verifiers in `oidc_states`, validate discovery and token URLs against private-network SSRF rules, and verify ID token signatures and claims before issuing session tokens.

#### Scenario: Generic OIDC login validates PKCE, nonce, and single-use state
- **WHEN** a client starts Generic OIDC login and completes the callback with matching `state`, PKCE `code_verifier`, and a signed ID token carrying the expected `nonce`
- **THEN** the callback verifies the JWS signature and claims, consumes the state atomically, provisions or links the verified user, and rejects any subsequent replay of the same `state` or mismatched `nonce`.

#### Scenario: Private-network OIDC issuer is rejected by SSRF guard
- **WHEN** `OMNI_OIDC_ISSUER` points to a loopback, link-local, metadata, or private-IP host
- **THEN** OIDC discovery fails closed with an SSRF error before issuing any outbound HTTP request.

### Requirement: Server Notifications, Batched Email Digests, and Pluggable Pure-Node Mailers
The backend SHALL persist in-app notifications (`notifications`) and preferences (`user_notification_prefs`) for `post.published`, `post.failed`, `approval.requested`, `agent.trust_alert`, and `workspace.invited`. Mail delivery MUST default to `$0` `disabled`, support `console`, `resend`, `smtp`, and AWS `ses` (SigV4) transports via pure Node APIs, escape all HTML output, and format batched digests plus workspace invite emails cleanly.

#### Scenario: Batched digest formats grouped notifications and marks inclusion once delivered
- **WHEN** a user accumulates multiple unread notifications across event types with `digest_frequency` set to `daily` and triggers digest delivery
- **THEN** `formatDigestEmail()` groups items by event type with escaped HTML and plain text, delivers via the configured transport, and sets `digest_included_at` so items are not sent twice.

#### Scenario: Default mail driver incurs zero outbound network calls
- **WHEN** `OMNI_MAIL_DRIVER` is unset or set to `disabled`
- **THEN** notification creation stores the in-app record and skips outbound email delivery with `delivered: false` and zero external requests.

### Requirement: SuperAdmin Diagnostics, Secret-Redacted Debug Export, and Announcements
The backend SHALL restrict `/api/admin/overview`, `/api/admin/posts/:id/debug`, and announcement mutations (`POST`/`DELETE /api/announcements`) strictly to emails listed in `OMNI_SUPERADMIN_EMAILS`. Debug exports MUST strip or replace all tokens, passwords, encrypted ciphertexts, API keys, and credential headers with `[REDACTED]`, while `GET /api/announcements` serves active banners.

#### Scenario: Non-SuperAdmin access fails closed and debug export redacts secrets
- **WHEN** a non-SuperAdmin requests `/api/admin/posts/:id/debug` or `POST /api/announcements`, and a SuperAdmin exports debug JSON for a post with encrypted connection tokens and Bearer headers in queue logs
- **THEN** the non-SuperAdmin receives `403`, and the SuperAdmin receives structured debug JSON with zero leaked secrets or encrypted token blobs.

### Requirement: Headless Workspace Embedding Tokens and White-Label Tenant Config
The backend SHALL store per-workspace white-label settings (`brand_name`, `support_url`, `custom_domain`, `hide_powered_by`) in `tenant_branding` without mutating frozen `brand/*` files. Headless embedding JWTs (`OMNI-EMBED+JWT`) MUST require `OMNI_ENTERPRISE_EMBED=1`, workspace admin authority, domain-separated HMAC signing so embed tokens cannot act as user session JWTs, and origin/scope verification.

#### Scenario: White-label branding updates SQLite only and embed tokens enforce flag and isolation
- **WHEN** a workspace admin updates `tenant_branding` and requests an embed token with `OMNI_ENTERPRISE_EMBED` unset versus set to `1`
- **THEN** branding persists exclusively in SQLite without touching `brand/*`, embed issuance returns `403` when disabled, and issued embed tokens verify for their scoped workspace while failing standard user session `verifyToken()`.

### Requirement: Hard Zero-Dollar Self-Hosted Default and Opt-In SaaS Billing Webhooks
When `OMNI_SAAS_BILLING` is not `'1'`, `getWorkspaceEntitlements()` MUST return `{ plan: 'self_hosted_unlimited', unlimited: true, priceMonthlyUsd: 0 }` and reject SaaS webhook mutations with `403`. When `OMNI_SAAS_BILLING === '1'`, the backend SHALL enforce plan tiers, verify Stripe HMAC-SHA256 `Stripe-Signature` headers with timestamp tolerance and `stripe_webhook_events` replay idempotency, and verify RevenueCat bearer tokens.

#### Scenario: Self-hosted mode stays unlimited at zero cost while SaaS mode verifies Stripe HMAC and idempotency
- **WHEN** `OMNI_SAAS_BILLING` is unset versus set to `'1'` with a valid signed `checkout.session.completed` Stripe webhook delivered twice and a tampered or stale signature
- **THEN** unset mode returns `self_hosted_unlimited` at `$0`, while SaaS mode rejects tampered/stale signatures, upgrades the workspace subscription once, and treats the duplicate `event.id` as an idempotent replay.
