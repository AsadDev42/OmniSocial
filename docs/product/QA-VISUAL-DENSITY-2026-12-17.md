# Platform visual hierarchy audit — December 17

Owner evidence: Queue at 843 CSS pixels showed separate boxes for the view switch, filters, status chips, Calendar preview link and the empty-state action. Native labels were shortened despite an available second row. The fix is about hierarchy and task order, not smaller corner radii.

We opened each of the 17 app routes in the local planner at 390 and 1440 CSS pixels. The responsive smoke additionally visits those 17 routes and 14 public/help/legal routes at five widths in Light and Dark. This is evidence of the rendered local surfaces and initial journeys, not approval of each workflow, hosted accounts or provider delivery.

| Surface | What to fix or protect |
| --- | --- |
| Shell | Search plus four similarly weighted boxes stack in the header at phone/tablet widths. Keep Search, language, Copilot, one Notifications entry and profile keyboard-accessible; quiet auxiliary controls and give search a usable width. |
| Overview | New post and Write your first post are two primary entries for the same job; keep one action, retain the useful bento layout and real empty data. |
| Compose | Quick platform buttons, the platform picker and the rich text toolbar all compete before caption entry on phones. Keep account guidance and preview; order the screen around writing. |
| Queue | Fixed the boxed view/status controls, clipped filter row and duplicate empty CTA in r240. Client review and delivery sections still repeat signed-out boxes; future work should consolidate that guidance without losing either section. |
| Calendar | Viewed at both widths. Keep the owner-approved calendar and existing date/Queue handoff. |
| Library | Media studio box, tool switcher and nested information boxes stack before the file inventory. Give saved items and upload precedence, with advanced tools secondary. |
| Inbox | Connection and YouTube panels take space ahead of search and manual list. Keep explicit source boundaries; organize the screen around selecting and reading messages. |
| Contacts | Import, export and sync look more important than Add contact. Put the directory and its primary action first; keep data operations secondary. |
| Outreach | Cross-module links precede the message form on a phone. Treat related modules as links, not peer submit actions. |
| WhatsApp | Inbox and companion service setup look equally ready, although server/configuration requirements differ. Clarify the next step, separate setup from the actual conversations and never imply live delivery. |
| Analytics | Empty posting activity and Top posts panels push the first real measurement below them. Make the source and Record metrics discoverable while retaining results once data exists. |
| Competitors | Comparison, placeholder and public-source cards dilute Track/Compare. Put curated evidence and unmet permissions near each action. |
| Campaigns | Multiple rows of similarly weighted mode toggles appear before the first campaign draft. Group by job and keep one primary task visible. |
| Sites | New website, funnel and Link in Bio compete; controls and cards obscure the editor at mobile width. Establish one starting action and a clear project/preview split. |
| Accounts | Connection notice, framed directory and boxed platform pickers stack. Use readable directory rows and one account creation path, separate from authorization. |
| Connections | Setup guidance and multiple “connect” surfaces compete before the exact account. Keep exact account/provider permissions and free vs optional cost visible. |
| Team | Local assignment and server invitations are distinct; give each a clear action and keep governance details secondary. |
| Settings | Account recovery and other optional actions receive near-primary visual weight. Group by job; keep backup and destructive controls explicit. |

Queue proof: `scripts/qa_queue_visual_hierarchy.py` checks the real Queue, one creation action, native filters, keyboard focus, and Calendar/Compose handoff at 320/390/843/1024/1440 in both appearance modes. `scripts/qa_queue_day_compose.py` independently verifies exact Team day and role scope at 320/390/1440 against a fictional local server. The old `qa_queue_filters.py` script's legacy Team fixture cannot select workspace 11 in the current app; its baseline failure is not a new Queue regression or a pass.

No approved logo, design-system assets, Calendar markup, persisted records, provider flows, or API contracts changed in the Queue slice.

### Analytics continued

- Fresh local Analytics now leads to one Record metrics action; the duplicate first-record card is gone. The manual entry is before the separate Queue-derived activity and rankings, so unrelated empty reports no longer block the first observation.
- Saved reports identify the period and the observation source before the filters. Date ranges retain keyboard selection and use the same underlying report/CSV logic. Analytics no longer stacks outlined report and entry shells.
- `scripts/qa_analytics_visual_hierarchy.py` exercises empty and populated states in Light and Dark at 320/390/843/1440, including the direct record-entry focus, date-range keyboard selection and the downloaded CSV. No data model, integration or actual provider capability changed.

### Contacts and Outreach continued

Contacts now opens directly to the directory. The one Add contact action and global search target both open the same form. Escape returns focus and keeps typed values; successful local persistence closes the form. Pipeline retains the metrics and the data tools are inside a disclosure. See `qa_contacts_hierarchy.py`, `qa_contacts_add_save.py` and `qa_contacts_csv_commit.py` for keyboard, identity, storage recovery and CSV verification.

Outreach keeps log and search ahead of its cross-module links; flatter rows and an unboxed form separate controls from saved records. No message is sent by this flow. `qa_outreach_visual_hierarchy.py` tests 320/390/843/1440 in Light and Dark, with exact sender, save, reload, search and a return from Manual Inbox.

Library now gives upload and inventory precedence and puts specialized tools in a labeled selector. The Media Studio library and device-only Compose attachment store are still distinct and explicitly named. The `qa_library_inventory_first.py` journey saves fictional files to both stores, checks search/alt text, moves between tools, and proves the files survive reload. This is local browser evidence, not a test of hosted media storage.

### Team continued

Local assignees and workspace access now read as separate sections rather than nested cards. Signed-out users still land on local assignment, while signed-in rosters and explicit invitations retain the first position. The member roster comes before workspace maintenance actions; ownership, confirmation and last-owner checks are unchanged. The browser regression covers the local assignment saved to a Compose draft, the incoming invitation sign-in path, and the signed-in Owner/Viewer distinction using isolated fixtures.

A small-screen shortcut moves keyboard focus to the existing Workspace access section without leaving Team, even when the local assignee list is long. Owner maintenance remains below the roster and viewers still cannot invite or delete.

### WhatsApp and Connections continued

WhatsApp now leads with the workspace inbox or a labeled non-sending local practice path. The companion readiness check and setup instructions sit inside a separate disclosure. A reachable companion is not treated as a bound workspace, an authorized number or proof of delivery. `qa_whatsapp_conversations_first.py` checks four widths in both themes and the Manual Inbox return path; local draft and fixture integration checks do not contact any real provider.

Connections puts channel access before optional workspace preferences. Account filters and provider details are a single readable list, including visible manual-route and capability notes on a phone. `qa_connections_hierarchy.py` and `qa_accounts_connection_details.py` verify the layout, exact same-handle isolation and role boundaries with fixtures only.

### Settings and Growth continued

- Settings puts queue scheduling above notifications in the planning section. Existing password/email recovery and removal controls are available in separate disclosures, while backup and the main sign-in action stay visible. A signed-out visitor cannot delete a server account. Original write and confirmation logic is unchanged.
- Competitors leads with tracking and comparison. Optional public sources stay together below review and notes; opening their controls does not fetch anything automatically. Existing data and comparison provenance remain intact.
- Campaigns leads with the local ad-draft form instead of metrics. Narrow screens keep the tool selector on one horizontally scrollable row, not multiple rows above the form. Switching between modes does not submit or erase an unsaved ad draft. The planner cannot launch ads or spend money.

### Calendar List, Queue, and Sites continued

Calendar List now uses one shared filter set. The old List status chips were removed because they duplicated a status select that did not actually filter List. Search keeps focus while results update. Month-only counts and navigation no longer show in List. The date grids are unchanged. Browser proof covers the owner's 871px example plus 320, 390, and 1440 in both themes.

Queue links to server sign-in once, with separate local guidance for client review and publishing. Sites & Funnels starts with one project chooser for website, funnel, or Link in Bio. The preview remains sandboxed and narrow screens provide a return to the editor. Help documents the email-draft invitation and local site export without promising sending or hosting.

Calendar List now stays selected after reload in the same tab, without keeping the previous search or account filters. After a local reschedule, keyboard focus returns to the same post, even if sorting moves the row. The browser suite covers this at 320/390/871/1440 in both themes.

### Exact Planner and account handoffs

Calendar → Queue now carries the same date, workspace, platform and status shown in the calendar. These filters survive history navigation and reload; New post remains a Draft with the exact intended date and workspace. Saving a Personal draft offers Open in Queue for that exact row. Returning to a connection detail from another workspace now shows the current directory instead of quietly substituting a same-named account. See `qa_planner_exact_handoffs.py` and `qa_connection_history_workspace.py` for isolated browser coverage.

### Client-group counts and Queue results

Client-group scope now applies before counts and pagination, not by hiding already-rendered rows. In a synthetic day with 205 posts from another group, the Calendar used to report 211 scheduled even with six matching drafts. Now Month, Week, Day, List, and the scoped Queue agree on six; platform and status also apply in Day. Queue drops selected posts when the client group changes, and an exact saved-draft receipt is not hidden by that filter. The group choice remains in the open tab only. Verified in Chromium at 320, 390, and 1440px using fictional local posts, with no provider traffic or post writes. Actual connected customer workspaces and provider delivery are not verified by this check.

### Client groups after a workspace switch

Team workspace switches now clear the prior client filter and load the new workspace's group names. Calendar has a retry for a failed hosted read; it does not substitute browser-local groups. Late replies from the previous workspace cannot replace the current list. Hosted group changes are not written into the browser-local group store. The Chromium fixture covers two synthetic workspaces, a delayed response, failure/retry, and sign-out at 320, 390 and 1440px. A desktop create test verifies the current workspace and untouched local storage. No real accounts or providers were contacted.

### Explicit Calendar and Queue workspace filters

A client filter remembered for Team A no longer hides Team B or Personal posts when the user explicitly chooses either view. Calendar indicates that the client filter is unavailable in that view; Queue explains the filter is not applied. Returning to the compatible view keeps the active group without changing the Team workspace. Queue clears previous bulk selections on a workspace change or when opening a Calendar date. At 320, 390 and 1440px, Chromium with two disposable workspace fixtures verified four matching posts instead of zero, exact dated Queue entry, Back and reload. Browser actions did not mutate the fixture or contact any provider.

### Dated Queue client filter on reload

Opening a date from a client-filtered Calendar now retains that group in the dated Queue history entry. A reload previously showed five posts rather than the four matching examples. If the group cannot be checked or no longer exists, the dated list does not broaden; Clear client filter keeps the date, workspace, platform and status. Exact saved-post receipts remain independent. Chromium regression at 320, 390 and 1440px uses fictional local records and disposable real-server Team fixtures. The browser did not modify data on the server or contact a provider.
