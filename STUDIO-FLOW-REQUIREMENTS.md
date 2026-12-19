# Studio redesign: requirements and flow acceptance

This is the release contract for the Studio redesign, not a claim that every
provider or feature is live. It reconciles the older `REQUIREMENTS.md` and
`FLOW-LOGIC.md` with the current public app, current code and fresh QA.
The public website remains multi-page, the interface remains English, and
no feature, data format, or route is intentionally removed.

## Users, data, and boundaries

- **Independent creator:** can start without signing in. Personal drafts,
  accounts, analytics and outreach records are stored in this browser.
  Export is a deliberate backup action, not cross-device sync.
- **Workspace editor:** works in a signed-in team workspace, drafts and
  submits for review, and only sees data the server allows. Team posts
  do not appear from old browser-local rows without that workspace.
- **Workspace admin or owner:** reviews, approves and manages members
  and connections as their workspace role permits. Owner transfer is
  explicit. UI visibility is not the permission boundary.
- **Viewer or client reviewer:** reads what is explicitly shared.
  A client link has its own review and revoke flow; it is not team login.
- **Manual and connected publishing are different:** Ready is not Posted.
  A saved social handle is not a connected account. A reachable WhatsApp
  service is not proof of Meta account readiness or delivery. The static
  GitHub Pages deployment does not enable any of these server functions.

## Flow acceptance matrix

| Journey | Start to finish | Required failure behavior | Evidence to consult |
| --- | --- | --- | --- |
| First-time use | Overview → New post → write → select the correct account → save → recover after reload. The optional connection step never blocks manual work. | Nothing queued when caption, platform constraints, attachment or device storage fail; actionable error and no false saved status. | `qa_design_system.py`, `qa_draft_persistence.py`, `qa_caption_limits.py`, release smoke |
| Create and schedule | Platform/account → caption/media/variants → date/time/timezone → correct queue status → same record in calendar. | Missing date on Ready or unusable media blocks that action; support text does not imply it published. | `qa_composer_keyboard.py`, `qa_schedule_timezones.py`, `qa_media_validation.py` |
| Queue and publish | Search/filter or select posts → use permitted status or copy action → retain saved state. Manual publish opens the correct profile and only records confirmation. | Uncertain provider response is never treated as Posted or automatically retried. Do not count unauthorized local Team rows. | `qa_manual_publication.py`, `qa_delivery_status.py`; older bulk, queue and calendar fixtures require review |
| Collaborate | Create or join workspace → invite exact email → accepted role → assign/review → decision returns to the right post. | Wrong email and expired/used token fail closed; no false notification or client access. | Loopback invitation and assignment journeys; `qa_team_review_decisions.py`, client share fixture |
| Accounts and data | Add or edit an account → manage existing connection → sign in to server if needed → verify provider and exact account identity → analytics. | Pending, local-only, reconnect, wrong owner/handle, and unconfigured never display as Connected. No live OAuth was exercised here. | `qa_account_lifecycle.py`, `qa_connection_identity.py`, `qa_connection_lifecycle.py`, analytics capture and CSV |
| Outreach and WhatsApp | Log an outreach record → due follow-up or opt out; WhatsApp → set service URL → check status → open separate dashboard. | Opt-out stops follow-ups; Outreach records only an explicit saved sender. WhatsApp drafts cannot be scheduled as feed posts; reaching the service does not verify real delivery. | `qa_outreach_opt_out.py`, `qa_whatsapp_readiness.py` |
| Library and recovery | Save a reusable item or link → find/copy it → export/import a personal backup or resolve a sync conflict without losing unsent work. | No Team/session data in personal exports; rejected import or conflicting sync must preserve originals. | `qa_library_links.py`, `qa_json_backup_restore.py`, loopback sync and session fixtures |
| Public pages and navigation | All app sections and website routes open separately. Search and Back lead to the correct content, including settings. Public try form hands off to Compose without publishing. | Keyboard focus remains visible; no extra scroll or dead desktop filter toggle; users retain each existing action. | `qa_design_system.py`, `qa_mobile_navigation.py`, `qa_public_pages.py`, `qa_public_handoff.py` |

## Reproduce the local acceptance checks

Use Node.js 22.13+ on the 22.x line, or Node.js 24+, the backend dependencies, Python Playwright and a matching Chromium executable. Run from the repository root. Set an explicit port for the loopback server and each script that reads it; their individual defaults are not all the same. Use only synthetic accounts and data.

For static browser checks, the scripts serve their own fixture via request interception:

```sh
export CHROMIUM_PATH=/path/to/chromium
npm --prefix backend test
python scripts/qa_public_handoff.py
python scripts/qa_queue_menu_keyboard.py
python scripts/qa_two_tab_draft.py
python scripts/qa_whatsapp_message_boundary.py
```

For the browser checks that exercise real authorization and persistence on a disposable SQLite database, start the server in one terminal:

```sh
QA_ASSIGNMENT_PORT=8834 node scripts/qa_assignment_server.cjs
```

Then in a second terminal:

```sh
export CHROMIUM_PATH=/path/to/chromium
export QA_ASSIGNMENT_PORT=8834
export NO_PROXY=127.0.0.1,localhost
python scripts/qa_revamp_team_calendar.py
python scripts/qa_workspace_draft_isolation.py
python scripts/qa_backup_active_team.py
```

Stop the fixture server when finished. See [the review ledger](docs/reports/REVAMP-48-REVIEW.md) for measured widths, exceptions, and the evidence behind each verdict. A CSS width check is not actual browser zoom. Loopback is not a deployed tenant and does not contact providers.

## Release gate

Working browser-local and loopback journeys are not hosted production proof.
Provider sign-in, true cross-device deployment, real social delivery, and
WhatsApp sending must be exercised against separately configured services
before claiming they work in production. Some older test fixtures seed Team
posts directly into browser storage or expect outdated review text; leave
them visible and verify the current authorization and copy rather than
relaxing requirements to get a green result.
