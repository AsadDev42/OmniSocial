# Tasks: Optimize platform user workflows and Git/CI delivery pipeline

- [x] Fix Sites & Funnels `sanitizeSiteVersion()` snapshot array preservation, restore validation, `generateLinkInBio()` block preservation, and checked `save()` rollback paths.
- [x] Fix Backup restore `restoreObserved` baseline updates across `store.set()`, theme toggle, and module saves; trigger post-restore module refreshes.
- [x] Fix broken `OmniTasks` quick-jump selectors (`workspace.js`) and `shell-chrome.js` overdue detection (`isOverdueReadyPost`) + exact notification deep-links.
- [x] Harden WhatsApp inbox (`humanTakeover`, reply refresh while typing, `saveManualSource()`, scoped thread meta, `#nav-whatsapp` badge), Contacts CRM capacity/save checks + local WhatsApp sync, and Media Library confirmation/binary guards + Compose read-only picker (`V-13`).
- [x] Add `localizeServerError()`, cross-account `backendPull()` browser-only module warning, inline `#s-accounts` health badges, `#s-connect` `Refresh token` action, delivery quick actions, `bulkAdd()` safety, `n` → `openNewPost()`, and dead `cycleOutreach` cleanup.
- [x] Wire `backend/src/direct-publishers.js` into `backend/src/connect-team.js` and `backend/src/scheduler.js`.
- [x] Add `scripts/git-policy-check.mjs`, `scripts/workflow-gate.mjs`, `scripts/setup-hooks.mjs`, `.githooks/`, `.github/` governance templates, `pr-hygiene.yml`, and upgraded `backend-checks.yml` (npm cache, Windows parity, full WhatsApp build).
- [x] Fix `.gitattributes`, `.vercelignore`, `.gitignore`, `.editorconfig`, `.nvmrc`, cross-platform package/QA scripts, `update-sitemap.py`, `make-images.py`, `docs/WORKFLOW.md`, and `CONTRIBUTING.md`.
- [x] Bump `sw.js` to `omnisocial-v41-r190` and add automated regression tests in `backend/test/workflow-optimization.test.js`.
- [x] Run full verification (`node scripts/workflow-gate.mjs --full`: 9/9 PASS; 585 backend, 212 WhatsApp, 162 OpenSpec, 5/5 live browser Product QA), open PR, pass CI, and deploy to `main` (GitHub Pages).
