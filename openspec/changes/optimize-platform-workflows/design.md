# Design: Optimize platform user workflows and Git/CI delivery pipeline

## Context

OmniSocial serves browser-local creators, signed-in team workspaces, and optional hosted backend/WhatsApp companion operators. Workflow reliability requires both runtime state integrity (never dropping user data or misdirecting actions) and repository delivery discipline (catching regressions across Linux and Windows before merging to `main`).

## Key Decisions

1. **Preserve backward compatibility while fixing data safety:**
   - `sites-funnels.js` accepts both current Array page snapshots and legacy `{ pages: [...] }` snapshot objects, sanitizing every page/block without stripping valid data.
   - `app.js` updates `restoreObserved` on in-tab writes via `recordBackupBaseline()` (guarded for non-browser test evaluation via `typeof window !== "undefined"`), keeping cross-tab conflict detection strictly intact.
   - `localizeServerError()` maps known Roman Urdu backend errors to plain English inside `beFetch()` / `retryPublish()`, avoiding breaking 40+ existing backend contract tests that assert legacy error substrings.
2. **Fail-closed `$0/mo` direct publishing integration:**
   - `POST /api/connections/direct` requires active `owner` or `admin` workspace membership, validates config with `validateDirectPublishConfig()`, encrypts credentials with AES-256-GCM (`encryptToken`), and never returns secrets.
   - `scheduler.js` checks direct connections before requiring `BULKPUBLISH_API_KEY`, reusing the exact same handle matching, `channel_publishing` pause/resume holds, `beforeProviderStep` atomic checks, and `VERIFY_DELIVERY_PREFIX` double-send guard.
3. **Cross-platform pure-Node Git & CI governance:**
   - `.githooks/{commit-msg,pre-push}` delegate to pure Node.js (`scripts/git-policy-check.mjs`, `scripts/workflow-gate.mjs`) avoiding bash-only regex differences and Windows path-with-spaces shell bugs (`shell: false`, direct `openspec.js` and `npm-cli.js` invocation).
   - Commit policy accepts both Conventional Commits (with optional Jira/Issue keys) and Gitmoji+Jira formats; strict Jira gating is opt-in via `OMNI_REQUIRE_JIRA=1`.

## Rollback Plan

- Frontend/backend changes are atomic and schema-compatible (zero SQLite table drops or destructive migrations; `social_connections.provider` already supports arbitrary text values).
- Rolling back requires only reverting the merge commit on `main` and letting GitHub Pages redeploy.
