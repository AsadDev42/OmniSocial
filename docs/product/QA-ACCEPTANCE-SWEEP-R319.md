# Dec 18 checklist evidence: r319

- Baseline: [exact main r319](https://github.com/AsadDev42/OmniSocial/commit/dd50fde5a3110c8561558c18d3a040b91cebf999) (runtime); two browser test entry points updated where noted. [Existing acceptance register](CHUNK-ACCEPTANCE-2026-12-18.md) still defines the full criteria.
- Scope: local Chromium, local SQLite/APIs, synthetic provider fixtures and public Pages checks. No real client data, messages, publication, ads, OAuth, or provider credentials. This is complementary to the separate [hosted acceptance checklist](LIVE-ACCEPTANCE-CHECKLIST.md), deferred per the owner.
- Result: **36/36 selected suites passed after repairing two stale test entry points.** The suites include **830 backend/trust tests** and **247 companion tests**; do not add the suite count to counts of individual tests. Public Pages returned **17/17** sitemap pages and seven key files matched the release exactly.
- Planning rows 1–11 remain logged as planning only. Fresh checks below are for build/redesign rows 12–30. Rows 31–32 are not signed off.

| Row | Fresh evidence and what it proved | Still needed for whole-row acceptance |
| --- | --- | --- |
| 12 | Workflow gate, complete Node test suite and exact [push CI](https://github.com/AsadDev42/OmniSocial/actions/runs/50329674278). Verified runtime packaging and actual Docker image restart and backup/restore succeeded in Node 24 CI. | Isolated authorized HTTPS backend deployment, production rollback ownership and monitored worker. |
| 13 | `qa_first_run_account_isolation.py`: clean entry handoff, Personal account and draft isolated from another browser. | Full authenticated journey with production assets, roles and failure recovery; every canonical action. |
| 14 | `qa_accounts_connection_details.py`: exact account, same-handle separation, provider status, owner/viewer, Back and reload; supported native profile links. | OAuth, revoked credentials, real reconnect and exact identity on a hosted workspace. |
| 15 | `qa_backup_restore_conflicts.py`: protect newer browser edits; precise backup replacement; CI Docker restore separately. | Hosted credential rotation, workspace permissions and persistent recovery drill. |
| 16 | `qa_whatsapp_workspace_readiness.py`: exact readiness by workspace and approved role; unavailable is not connected. | Bound authorized WhatsApp Business test identity on the hosted service. |
| 17 | `qa_whatsapp_in_app_inbox.py` and `qa_whatsapp_visible_refresh.py`: real loopback owner/editor/viewer access with fictional incoming thread, refresh, stale-thread removal and unread rules. | Real inbound message, exact external conversation/read receipt, authorized hosted account. |
| 18 | `qa_whatsapp_reply_outcome.py` and `qa_whatsapp_customer_window.py`: receipt outcomes, closed/unknown windows, template refusal, draft retention and local-only preview. | Approved external recipient, actual provider receipt and failure recovery. |
| 19 | `qa_whatsapp_rule_takeover_simulation.py` and companion tests: fictional takeover, pause, resume, refresh without a send. | Real opt-in/STOP protections and duplicate-proof automation in hosted workspace. |
| 20 | `OMNI_QA_REPLY=1 qa_meta_inbox_loopback.py`: exact native/linked Instagram and Facebook readers, synthetic Facebook reply outcome. | Real OAuth permissions and eligible external replies; separate provider limits. |
| 21 | `OMNI_QA_COMMENTS=1 qa_meta_inbox_loopback.py`, `qa_public_youtube_comments_loopback.py`, `qa_comments_signin.py`: scoped Instagram and public YouTube reads and sign-in return, real local service, no user action sent to a provider. | Real owned-post reads, supported moderation, reviews and actual acknowledgments. |
| 22 | `qa_analytics_exact_period.py`: account scope, observed zero vs unknown, date and stale/failed response behavior. | Read-only live account source, comparable definitions and exact UI/export values. |
| 23 | `qa_team_competitor_scope.py` and `qa_analytics_csv.py`: explicit workspace competitor boundary and real local CSV/report output. | Current attributed competitor source, actual ad metrics and hosted permissions. |
| 24 | `qa_composer_carousel_roundtrip.py`: exact carousel draft, editing, ordered original files, multi-destination and reload without publishing. | Native large-video/format transport and real connected-media delivery. |
| 25 | `qa_publishing_handoff_modes.py` and `qa_calendar_schedule_context.py`: local/synced distinction, exact delivery details, timezone conflict, move and Undo. | Authorized hosted scheduler delivery, retries and operational rollback. |
| 26 | `qa_fresh_workspace_review_handoff.py` and `qa_team_client_review_version.py`: invite, exact workspace draft, role-based review and revision-bound client decision using disposable users. | Real hosted login, email configuration and multi-reviewer/client-link acceptance. |
| 27 | `qa_support_staff.py`: reporter/operator/requester access, reply/close/reopen and denied unrelated user in local API. Also passed Sites capacity/stale-editor, campaign draft correction and review recall, Outreach stale-note recovery and scoped Contacts CSV. | Hosted staff setup, notifications and outstanding integration parity. |
| 28 | `qa_mobile_navigation.py` and `qa_comments_navigation.py`: canonical navigation, More, and distinct Inbox/Comments/WhatsApp paths. | Independent full source/action inventory and real devices. |
| 29 | `qa_keyboard_accessibility.py` and `qa_account_directory_layout.py`: keyboard/reflow/target and responsive directory checks. Additional engine smoke ran six app routes at 390/1280 in Chromium and WebKit (24 route/viewport combinations), without provider requests or horizontal overflow. | Screen-by-screen design acceptance, physical devices, other engines and assistive technology. |
| 30 | `qa_website_launch_guides.py`, `qa_website_platforms.py`, all 17 sitemap URLs HTTPS 200, seven selected published release files matched exact source bytes. | Owner visual acceptance, real-device performance and proof for every advertised connected capability. |

## Fixed test drift

The two WhatsApp suites initially failed on controls removed intentionally when the signed-out WhatsApp page became a direct destination. The customer-window suite now enters its dedicated sign-in form and asserts the automatic return before reload. The takeover suite verifies the direct page and enters **Try local practice**. The authorization, expiry, draft, pause, resume and no-send assertions remain intact. This is test maintenance, not a new runtime deployment or a change to WhatsApp behavior.

## Reproduction

Run the named browser suites from the repository root with Python Playwright and an installed Chromium (`CHROMIUM_PATH` for a custom binary). Isolated provider fixture tests never use real credentials. The six-route alternate-engine smoke is reproducible with `python scripts/qa_browser_engine_routes.py chromium webkit` after installing those Playwright engines. The offline tests do not replace a physical Safari device, browser zoom, or screen-reader UAT.

Firefox was attempted twice; the headless engine timed out at startup with a framebuffer error before loading any app route. This is **not verified**, not an OmniSocial pass or a reproduced product defect. Chromium and headless WebKit results do not substitute for Firefox or native Safari.
