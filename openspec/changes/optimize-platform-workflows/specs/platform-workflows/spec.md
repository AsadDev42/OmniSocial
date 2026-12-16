## ADDED Requirements

### Requirement: Reliable in-app workflow persistence, handoffs, and error clarity
The browser planner SHALL preserve version snapshots on restore, allow Personal JSON backup restore after same-tab edits without disabling cross-tab conflict detection, resolve all `OmniTasks` quick-jump targets, restrict overdue alerts to Ready posts with exact deep-links, prevent silent write losses across Contacts, Sites, WhatsApp, and Media Library, and present server errors in plain English.

#### Scenario: Restoring a saved Sites & Funnels version after reload
- **WHEN** a user saves a version snapshot in Sites & Funnels, reloads the module, and clicks Restore
- **THEN** the sanitized page array snapshot is preserved and restored intact without stripping pages or reporting success on a storage failure

#### Scenario: Exporting and restoring a Personal backup after same-tab edits
- **WHEN** a user edits a module record or toggles theme in the current tab and imports a valid Personal JSON backup
- **THEN** the restore succeeds without a false cross-tab conflict error and refreshes affected module views immediately, while genuine second-tab edits still abort the restore safely

#### Scenario: Clicking a header notification or quick-jump shortcut
- **WHEN** a user clicks an Overdue post, Pending spend approval, or New lead notification, or selects Schedule/Notes/Preview in `OmniTasks`
- **THEN** the workspace opens the exact destination tab, record, or target heading, and non-Ready drafts are never flagged as overdue

### Requirement: Zero-audit direct channel publishing via scheduler
The backend SHALL allow workspace owners and admins to store encrypted validated direct-publishing credentials for supported zero-audit platforms and dispatch due Ready posts through `backend/src/direct-publishers.js` under the same pause, staleness, and delivery-verification guards as BulkPublish.

#### Scenario: Publishing a due direct-connected post without BulkPublish
- **WHEN** a workspace owner saves a valid direct channel via `POST /api/connections/direct` and a due Ready post targets that platform and handle with no `BULKPUBLISH_API_KEY` set
- **THEN** `scheduler.runOnce()` decrypts the credentials, enforces channel pause and atomic delivery checks, dispatches via `publishDirectPost()`, and marks the post `posted` upon confirmed receipt

### Requirement: Automated cross-platform Git, traceability, and CI workflow gates
The repository SHALL provide a cross-platform unified workflow gate (`scripts/workflow-gate.mjs`), Git branch/commit/secret policy validator (`scripts/git-policy-check.mjs`), tracked `.githooks/`, PR/Issue governance templates, and Linux + Windows CI verification with npm caching.

#### Scenario: Running the unified workflow gate on Windows or Linux
- **WHEN** a contributor or CI job runs `node scripts/workflow-gate.mjs --fast` or `--ci`
- **THEN** JS syntax, HTML byte budget (`< 70,000` LF bytes), strict CSP/zero-CDN, SW precache completeness, Draw.io XML integrity, approved brand identity freeze, and strict OpenSpec validation are verified in one cross-platform command
