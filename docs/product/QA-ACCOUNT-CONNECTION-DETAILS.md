# Exact account connection details

On #30 (`74a6bf5`), Accounts had a general Connections link but no way to open the matching record from an account. Adding a browser-only mark for a handle that had not been saved to Accounts stored the mark but showed no row to remove it. As a reference, [Buffer](https://support.buffer.com/articles/connecting-and-managing-channels-on-the-buffer-mobile-app-XJgR2AKMnH) and [Hootsuite](https://help.hootsuite.com/s/article/reconnect) put maintenance on the selected account. [Later](https://help.later.com/en/articles/14681153) distinguishes connection states and missing permissions; [Metricool](https://help.metricool.com/the-connected-account-is-not-the-correct-one-orrbl) documents why exact account identity matters. These are workflow references, not claims of parity. The UI/UX review used predictable Back, visible keyboard focus and standard touch targets; the existing design tokens remain in place.

Accounts now links to the exact platform/handle in Connections, without starting the provider. The Connections directory separates pending verification from not connected and reconnect required. Local-only marks remain visible and removable even if the handle is not saved for drafting. The status is not proof of publishing, and a local mark does not become a Composer account.

`scripts/qa_accounts_connection_details.py` exercises 320/390 CSS px via touch and 1440 via mouse in Chromium, with synthetic local, owner and viewer contexts. Verified distinct same-handle records, exact pending/reconnect/verified behavior, server-only account details, Cancel, navigation and reload, mark/remove persistence, no mobile horizontal overflow on details, and no provider or API mutation requests. Real providers, hosted accounts, Safari and physical devices were not tested. Identity, Calendar, backend contracts and Composer account selection are not changed.

First-run account isolation, responsive navigation and Queue/Calendar handoff also passed. Legacy connection-identity, exact-account and lifecycle scripts stop at the same stale setup or iframe-fixture assertions on pristine #30 and this candidate; these scripts were not changed.

### Requested networks and Google Business search

The account picker already includes Facebook Page, Instagram, Google Business Profile, LinkedIn Profile and Page, TikTok, YouTube, Pinterest, Threads, and Bluesky. Facebook Groups have their own manual-only option. The 390px and 1440px journeys used exact same-handle fixtures to verify that network identities stay separate. The local provider handoff remained Pending without configuration; this does not establish live connections.

Search in Accounts and Connections now accepts GBP or GMB for the existing Google Business Profile. No extra card, account, or connection was created. [BulkPublish's current channel list](https://help.bulkpublish.com/hc/bulkpublish/en/categories/channels) includes these networks, but its [free plan](https://www.bulkpublish.com/pricing/) is limited to three accounts total, one per platform. That provider limit does not limit the local planner's account list.

### Back to accounts follows the path the user came from

The visible Back button used to clear search, category and status, drop keyboard focus, and add another history entry. Pressing browser Back could then reopen the exact details that the user had just left. In the first-draft test it took three Back presses to reach the original draft.

The existing button now returns to the proven same-scope Accounts entry, including after a reload. Its filters and heading focus are restored; the next browser Back reaches the previous unfinished draft without reopening the details. Repeated activation cannot traverse twice. From direct or sibling routes, another workspace, or a browser without the needed history interface, the button safely opens the active unfiltered Accounts directory rather than traversing outside the app.

Product QA: `CHROMIUM_PATH=/tmp/chromium python scripts/qa_accounts_visible_back.py` exercises the visible button at 320, 390 and 1440px, includes an explicit compatibility fallback and synthetic read-only workspace cases. No provider, live account or outbound traffic. Existing Accounts directory, exact connection and workspace-history cases are separate adjacent checks.
