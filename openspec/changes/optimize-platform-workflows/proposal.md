# Change: Optimize OmniSocial platform user workflows and Git/CI delivery pipeline

## Why

Audits of both OmniSocial's runtime application workflows and its repository delivery workflow uncovered concrete breakages and friction:
- **Sites & Funnels version rollback** failed because `sanitizeSiteVersion()` rejected array-based page snapshots created by `Save version`, silently stripping snapshots to `null`.
- **Personal Backup restore** falsely aborted whenever any module (`sm-contacts`, `sm-sites`, `sm-campaigns`, `sm-competitors`, `sm-media-library`, `sm-wa-*`, `sm-signatures`, `sm-streak-goal`, `sm-theme`) was edited in the same tab because `restoreObserved` was never updated on same-tab writes, and modules did not refresh after restore.
- **Navigation, notifications, and module handoffs** had three broken `OmniTasks` quick-jump selectors (`workspace.js`), false overdue notifications on non-Ready posts (`shell-chrome.js`), imprecise notification deep-links, WhatsApp state/metadata bugs (`humanTakeover`, reply refresh while typing, unscoped thread meta, missing `#nav-whatsapp` badge), unchecked storage writes in Contacts/Sites/Media, unlocalized Roman Urdu server errors leaking to the English UI, cross-account browser-only module bleed on `backendPull`, missing safety guards in `bulkAdd()` and the `n` keyboard shortcut, and orphaned `$0/mo` direct publishers (`backend/src/direct-publishers.js`).
- **Git, Jira/Issue traceability, and CI delivery workflows** lacked local hooks (`.githooks/`), commit/branch/secret validation, a unified cross-platform verification gate (`scripts/workflow-gate.mjs`), Windows CI parity, npm caching, full WhatsApp web/API builds in CI, complete `.gitattributes` LF rules for TypeScript/YAML/SQL/Draw.io files, `.vercelignore` dotfile exclusions, and PR/Issue templates.

## What Changes

- **In-app & backend workflows:**
  - Repair Sites & Funnels array/object version snapshot sanitization, restore guard, `generateLinkInBio()` custom block preservation, and checked `save()` rollbacks.
  - Expose `recordBackupBaseline()` so same-tab writes across `store.set()`, theme toggle, and all module saves update the restore baseline without weakening cross-tab conflict detection; refresh all modules after backup restore.
  - Fix `OmniTasks` selectors (`Schedule`, `Notes`, `Preview`), `shell-chrome.js` overdue detection (`isOverdueReadyPost`) and exact deep-links (Queue post, Campaigns Ads tab, Contacts `openContact`).
  - Fix WhatsApp inbox `humanTakeover` hydration, confirmed-reply timeline refresh while typing, `saveManualSource()` contact handoff, workspace-scoped thread meta, phone-like test lead detection, and `#nav-whatsapp` badge.
  - Harden Contacts CRM capacity/save checks + local WhatsApp sync, remove unconfirmed delete from Compose media tray (`V-13`), require confirmation & checked save before deleting Media Library binaries, guard `[data-lib-compose]` during queued edits.
  - Localize backend Roman Urdu error/note strings inside `beFetch()` / `retryPublish()`, guard cross-account browser-only modules in `backendPull()`, surface inline connection health in `#s-accounts`, wire `Refresh token` in `#s-connect`, add `Edit post`/`Copy caption` quick actions on delivery failures, harden `bulkAdd()`, route `n` to `openNewPost()`, and remove dead `cycleOutreach`.
  - Wire `backend/src/direct-publishers.js` into `backend/src/connect-team.js` (`GET /api/connections/direct/capabilities`, `POST /api/connections/direct`) and `backend/src/scheduler.js` (`publishGuard`, `publishDirectConnectionPost`, `runOnce`).
- **Git, Jira/Issue traceability, CI & cross-platform workflow engine:**
  - Add `scripts/git-policy-check.mjs`, `scripts/workflow-gate.mjs`, `scripts/setup-hooks.mjs`, `.githooks/{commit-msg,pre-push}`, `docs/WORKFLOW.md`, and `CONTRIBUTING.md`.
  - Upgrade `.github/workflows/backend-checks.yml` (npm cache, `workflow_dispatch`, expanded `paths`, safe `main` concurrency, `workflow-gate --ci`, `windows-latest` parity, full WhatsApp builds) and add `.github/workflows/pr-hygiene.yml`, PR/Issue templates, `CODEOWNERS`, and `dependabot.yml`.
  - Fix `.gitattributes`, `.vercelignore`, `.gitignore`, `.editorconfig`, `.nvmrc`, `backend/package.json`, `whatsapp-tool/package.json`, `whatsapp-tool/docs/DEPLOY.md`, `update-sitemap.py`, `make-images.py`, and Windows/temp-path QA scripts; bump `sw.js` to `omnisocial-v41-r185`.

## Explicitly Unchanged Surfaces

- Approved OmniSocial brand assets (`docs/product/APPROVED-BRAND.sha256` / `brand/*.svg` / favicons / manifests).
- Existing Calendar interior layout, grids, date pickers, drag-to-move conflict guards, and mobile date-to-Queue routes.
- Locked white-first `shadcn/ui` + Geist + violet accent design system and strict same-origin CSP (`script-src 'self'`, `style-src 'self'`, zero inline styles/handlers, zero CDNs).
- `index.html` LF byte budget (`< 70,000` bytes; unchanged at `69,639` bytes).
- Voice & audio features remain ON HOLD; existing BulkPublish backend error strings remain backward compatible for existing API tests.
