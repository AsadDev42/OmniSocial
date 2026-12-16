# Platform journeys and website directory

Baseline: main after PR #49, fa5935fe2ff62e9be4ca58d7902ec580053c073d.

| Journey | Before | Candidate acceptance |
|---|---|---|
| Finding a destination | Scan 19 rows; generic Accounts entry doesn't preserve the visitor's choice | Search and category filters, specific caption preview for each of the 18 posting destinations; WhatsApp opens its separate messaging workspace. Setup and restrictions remain visible. The reference directory is readable with JS off. |
| Suggesting a posting time | Command palette changed the draft even behind the setup gate; local clock did not represent the published Pakistan-time guidance | Reach either Compose or its setup gate, review date/time in the draft zone, and apply only on confirmation. Back/Cancel, DST, second-tab changes, queued edit and reload are separate checks. |
| Opening a website trial in Compose | A matching caption could overwrite a draft and silently keep cross-post recipients | Review replacement or safe recovery before changing existing data; the incoming draft does not inherit other destinations. No Queue write or send from the handoff. |
| Returning from Sites & Funnels | Preview repaint added a browser history entry, hiding the real previous page and discarding Forward | One Back/Forward step per workspace route while the builder is edited, including preview controls. Preserve preview isolation and exported site behavior. |
| Reaching Overview controls | Weekly goal and Show all times measured 36px on common touch widths | 44px tap targets, readable phone number input, keyboard at desktop, goal persists on reload, timings expand and collapse without overflow. |

## Cross-platform product coverage

- Browser matrix: all 17 sections activate their own canonical route at 320, 390, 768, 1024 and 1440px, in light and dark. Populated Overview actions, Queue status, Calendar's existing mobile tab, Outreach → Inbox → Back, WhatsApp entry and Analytics metric form were exercised; a separate empty-device walk covered the onboarding gate → local planner → New post.
- History matrix: 17 routes × 320, 390, 768 and 1440px in a synthetic local workspace. Before, Sites failed Back, Accounts failed Forward after returning via Sites, and the following Connections check was blocked by the wrong current page. After the Sites fix the Accounts → Connections control and the other routes were rechecked.
- Marketing: existing 10-page Press regression, product images, contrast, page anchors, cold offline, and site → app are distinct checks. A directory preview verifies the user can prepare a draft, not a provider accepting a post.
- Limits: Chromium only for this pass. No existing real account, external send, authorization, provider publishing, email, payment, or hosted server deployment was tested. Route reachability is not end-to-end validation of every button or each role. The 21 broader capability tracks have not been closed.

## Reproduce

`CHROMIUM_PATH=/path/to/chromium` with `python scripts/qa_workspace_views.py`, `qa_destination_finder.py`, `qa_posting_time_review.py`, `qa_website_draft_guard.py`, `qa_site_history.py`, and `qa_overview_targets.py` in `scripts/`. Run `python scripts/qa_approved_identity.py` separately. The fixtures write only to their own browser storage (or to a synthetic local service where explicitly noted).
