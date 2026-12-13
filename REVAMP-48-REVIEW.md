# OmniSocial revamp: 48-pass release ledger

This is a work queue, not a test result. No pending row is an approval.
PR #2 stays live until the owner separately approves a tested release.
The draft branch preserves the existing logo, English UI, multi-page site,
browser data formats, provider boundaries, and existing features.

## Order and rules

1. **Redesign first.** Reject decorative changes that leave a first action
   missing. Compare sidebar/menu, task hierarchy, theme and responsive layout
   on the actual app entry. Keep color neutral, violet for selection and focus.
2. **Walk the product.** Start with an intent, not a screenshot. Verify
   visible entry, exact account/workspace, completion and error/recovery.
   In particular, a first-time user must find Add team member, create a post,
   see the same record in Queue and Calendar, and understand the WhatsApp
   companion-service status. Do not weaken role protections to fix stale tests.
3. **Independent Agency-style review.** Each pass records an independent
   reviewer or review role, exact commit, scope, expected and observed behavior,
   evidence, severity, proposed fix, and retest verdict. Separate usability,
   maker/maintainability, investor, accessibility and failure-first perspectives.
   A reviewer must reject or block if evidence is missing or a key flow fails.
   A timeout is not a pass. Never count repeats as new reviewers or describe
   simulated roles as humans. Allow follow-up within a day for a blocked or
   rejected pass; don't approve by waiting. Pause launch on any unresolved
   critical requirement; review release boundaries with the owner.
4. **Controls.** Use synthetic records and loopback only. Browser-local behavior
   is not hosted production or real OAuth. No real social/WhatsApp sends, token
   entry, billing, or payment. Security review is defensive only. Never merge
   or deploy without separate owner authorization.

## Tools applied or evaluated

- [IBM Carbon layout](https://github.com/carbon-design-system/carbon) and
  [Lucide](https://github.com/lucide-icons/lucide): version-pinned sources listed
  in Studio system docs; shared layout/control tokens and local nav sprite.
- [UI Unslop](https://github.com/heydamir/unslop/blob/main/skills/unslop/SKILL.md)
  and the [renamed derivative](https://github.com/sickn33/agentic-awesome-skills/blob/main/skills/unslop-ui/SKILL.md):
  manually applied to grouping, duplicate visual weight and obvious next
  actions; counted once, no third-party executable.
- [Unslop writing](https://github.com/Apolotary/unslop-writing/blob/main/SKILL.md):
  plain English labels and factual service states, not generated promises.
- [Apple Sidebar guidance](https://developer.apple.com/design/human-interface-guidelines/sidebars):
  direct navigation and consistent grouping; no visual imitation of a named designer.
- [Agency Reality Checker](https://github.com/msitarzewski/agency-agents/blob/main/testing/testing-reality-checker.md)
  and [Evidence Collector](https://github.com/msitarzewski/agency-agents/blob/main/testing/testing-evidence-collector.md):
  separate implementation from review, reject until evidence, record versioned
  proof. This is not a claim that a separate human agency reviewed the product.
- [Owner toolkit catalog](https://github.com/AsadDev42/mcp-skills-plugins):
  GitHub and Playwright cover this draft. Chrome DevTools, Vercel guidelines,
  frontend design, and the modern-web references are potential aids, not
  installed or certified by this run. Private job trackers, paid services,
  unrelated editing agents and tools requiring credentials are outside scope.

## Passes

| # | Independent review question | Status |
| ---: | --- | --- |
| 01 | Is the visual hierarchy purposeful on first open, not decorative? | Pass after rejection and retest |
| 02 | Is there one consistent typography, spacing and control system? | Pass, sampled screens |
| 03 | Do neutral light and dark themes work with color as accent? | Pass after rejection and retest |
| 04 | Do focus, selected, error, disabled and empty states have meaning? | Pass after rejection and retest |
| 05 | Can dense screens breathe without wasting mobile space? | Pass after rejection and retest |
| 06 | Does the marketing site look like the actual product, and are claims honest? | Pass, static site and handoff |
| 07 | Can a new visitor start a first post without configuring a server? | Pass, signed-out journey |
| 08 | Do desktop and mobile navigation expose the right jobs and support? | Pass, responsive navigation and support |
| 09 | Do exact search results open the right existing record? | Pass after rejection and retest |
| 10 | Do Back/Forward, reload, direct links and active markers agree? | Pass after rejection and retest |
| 11 | Are prerequisites and next actions visible rather than dead ends? | Pass after rejection and retest |
| 12 | Does setup distinguish personal drafts, local team and server workspaces? | Pass after rejection and retest |
| 13 | Can users add and select the exact social account they intended? | Pass on sampled workflows |
| 14 | Can users write/edit a post, preview it and confirm the destination? | Pass after rejection and retest |
| 15 | Do media and platform validations protect authors without losing drafts? | Pass after rejection and retest |
| 16 | Does save/reload/recovery preserve the actual draft? | Pass after rejection and retest |
| 17 | Do date, time, timezone and status survive schedule and edit? | Pass on sampled workflows |
| 18 | Does an interrupted edit keep the originally saved post? | Pass after rejection and retest |
| 19 | Do queue filters show honest counts and preserve exact identity? | Pass on sampled workflows |
| 20 | Does the same queued item appear in Calendar month and open correctly? | Pass after rejection and retest |
| 21 | Does the same item appear in Calendar week and move with correct scope? | Pass on sampled workflows |
| 22 | Do bulk and cross-post operations handle per-destination validation? | Pass after rejection and retest |
| 23 | Do repeat drafts preserve schedule and avoid creating duplicates? | Pass after rejection and retest |
| 24 | Do uncertain delivery, manual confirmation and retry stay distinct? | Pass after rejection and retest |
| 25 | Can people add local assignees versus invite an online teammate? | Pass after rejection and retest |
| 26 | Does an editor submit an exact item to their authorized reviewer? | Pass on sampled workflows |
| 27 | Can an authorized reviewer decide and see persisted status and history? | Pass on sampled workflows |
| 28 | Are non-owner/viewer controls honest without leaking other workspace data? | Pass on sampled workflows |
| 29 | Does WhatsApp setup distinguish unavailable, test and reachable service? | Pass after rejection and retest |
| 30 | Are OAuth, hosted and actual delivery limits honest and separately blocked? | Pass on sampled workflows |
| 31 | Do Analytics sources, missing values and CSV match real saved records? | Pass after rejection and retest |
| 32 | Can outreach/inbox users see due work, opt-out and manual reply limits? | Pending |
| 33 | Do import/export/library links preserve data and permissions? | Pending |
| 34 | Can a user recover from storage loss, sync conflict or account switch? | Pending |
| 35 | Are private sessions, files and links handled according to their scope? | Pending |
| 36 | Do help and public-to-app links land on the intended flows? | Pending |
| 37 | Is first useful action obvious at 320 and 390 px, not below hidden chrome? | Pending |
| 38 | Is tablet navigation usable without edge collisions? | Pending |
| 39 | Are laptop/desktop density and actionable controls consistent? | Pending |
| 40 | Does keyboard/screen-reader flow provide accessible names and visible focus? | Pending |
| 41 | Do reduced motion and zoom/reflow hold without lost actions? | Pending |
| 42 | Is the everyday product responsive with a representative synthetic workload? | Pending |
| 43 | Product viewer: can a first visitor understand value and use one flow? | Pending |
| 44 | Maker: can a maintainer explain the component, state and service boundaries? | Pending |
| 45 | Investor: are readiness, user value and limitations credible from evidence? | Pending |
| 46 | Failure-first reviewer: try to reject the release against the product brief. | Pending |
| 47 | Retest all rejected critical flows against the exact chosen candidate. | Pending |
| 48 | Independent Reality Checker: approve only the proven scope or reject. | Pending |

## Results

**31/48 independent passes accepted.** The remaining 17 are pending; this is not an Agency sign-off.

- **Pass 01 / independent first-open design reviewer.** Initial review rejected UI tree `e9d6ea1b7677fa413ccd35efb8004e799fdfdda3` for signed-out Team controls that could not complete a server job, an empty-Queue detour for Plan a post, and an unavailable WhatsApp service presented with a direct dashboard action. A follow-up also rejected a cramped mobile Service URL field. Fixes: show the real sign-in step, route first-time scheduling to Compose, favor WhatsApp setup before dashboard, and stack the URL field above actions. Independent Chromium rechecked the same UI assets at 320 and 390 px: page heading visible on direct and bottom-nav entry; URL usable at 254/324 px; Team local Add and sign-in present; signed-out online controls hidden. Desktop visual review used 1440 px. The title clipping observed in an earlier capture was after disclosure scrolling, not on page entry. UI retest tree `25545001f3078c963d4b56b7a1ee4b5994df243b`, prior to non-UI test-budget and ledger changes. No live WhatsApp delivery verified.
- Supporting implementation smoke proves a newly created personal draft survives reload and the exact ID opens from Queue and Calendar at 390 and 1440 px. An actual synthetic Add team member action saves across reload. Separate authenticated loopback invitation and assignment scripts verify those paths with distinct roles. Visual check covers 22 pages/routes at five widths in light and dark. The eight prior baseline failures remain open until individually classified and retested.

- **Pass 02 / independent typography, spacing and primary-control reviewer.** Independently ran Chromium on exact UI tree `fcf33baa6e4e9f11ea1aca2e01a11ad367acef90`: Overview, Compose, WhatsApp, public Home and Pricing at 390 and 1440 px in light and dark (20 views, no horizontal overflow). Verified the common system font, 600 heading weight, neutral primary colors, 8 px control corners, 500 action weight, matching mobile page insets and consistent desktop app heading alignment. Larger marketing heroes and buttons were intentional variants. Accepted this sampled scope only; not coverage of every component, final certification or real provider behavior.

- **Pass 03 / independent theme and non-text contrast reviewer.** Rejected dim public preview input borders (1.39:1 light, 1.47:1 dark) and ambiguous selected demo tabs. Reused the actual shared control border and added a distinct accent underline without replacing keyboard focus. Independently retested website CSS blob `5ebe684bf7bf5a1f669f47a520588c02c1c563a9` at 390/1440 in both themes: input border 3.41:1 light / 3.93:1 dark; selected indicator 7.80:1 / 5.76:1 against tab fill. Arrow key selection retained a separate focus ring. Public-to-app theme selection persists on reload. This is sampled, not full accessibility or hosted certification.
- Separate real loopback finding (not an extra reviewer): direct Calendar entry previously failed to render verified Team workspace and posts after async loading. Refreshed active Calendar after authorized workspace/post reads; existing permissions unchanged. New browser test proves editor submits, owner sees same date/record, owner approves and both see Ready after reload at 390/1440, without publishing. The old fixture-based checks still require individual disposition.

- **Pass 04 / independent keyboard and status reviewer.** Rejected Queue status-filter activation: pressing Space to select Ready remounted the focused button and the next Tab jumped back to All. Kept the existing buttons mounted and updated pressed state/counts in place. Independent fresh Chromium retest on app.js `0bdd8762d11e361ef7996f6e820ddfb46d612055` at 390×900 and 1440×900 verified that Ready remains visibly focused and the next Tab advances to Review. Empty Queue, Caption and Team field errors, dialog focus restoration and signed-out server-settings focus also passed. No actual provider test.
- The formerly failing `qa_month_calendar_workspace.py` now passes on both widths with the Calendar sync fix. Keep the other seven baseline failures open for classification; the new real loopback Team handoff covers one core journey, not all old fixture assertions.

- **Pass 05 / independent dense-layout reviewer.** Rejected Calendar chips that showed only platform on 1440 px and obscured caption/time. Moved caption first and time/platform to a separate line; use a two-line caption clamp on desktop. Independently verified app.js `dfad463bb41759c218a566d0658b366e994ba3ce` and final desktop CSS `304f8da5ddce07f8a460775ad32709b274c3705c` using 26 synthetic personal posts, 12 on one day. At 320/390/1440 document width matches; exact Queue editing and Calendar handoff remain. The desktop entry shows a caption lead and time, not the entire caption; longer common prefixes can still truncate. Team local Add dialog usable at all widths. No provider calls.
- Old month and week Calendar scripts now create Team records in an authenticated in-memory loopback server instead of trusting local forged team rows. Both pass all original date, scope, reopen/edit and confirmation paths at 390/1440, with current real record identity assertions; the separate month-workspace check also passed. Five prior baseline scripts remain open: bulk queue, queue filters, repeat drafts, review handoff, and legacy retry. Run the month/week scripts using the local assignment fixture server; no hosted behavior inferred.

- **Pass 06 / independent marketing-to-product reviewer.** Accepted sampled public wording and the real public-to-app draft handoff. Chromium coverage at 320/390/900/1440: preview tabs, attachment validation, draft entry. Static scope already separates local data, manual posting, supported provider connections, costs, and the companion service. Incorporated nonblocking copy improvements after review: metadata now calls the public tool a planner, Publishing links to WhatsApp with setup prerequisites, and Roadmap uses Planned or Manual tools rather than an unsubstantiated completion fraction. No live OAuth, external sending, or hosted certification.

- **Pass 07 / independent signed-out first-post reviewer.** Chromium at 320/390/1440 from empty device storage: Overview → New post, labeled starter was distinguishable from a new fictional Instagram handle, Add account selected it without sign-in/connection, unsaved caption and exact account survived reload, and exactly one draft survived Queue reload and reopened in Edit. App.js `dfad463bb41759c218a566d0658b366e994ba3ce`, app.css `304f8da5ddce07f8a460775ad32709b274c3705c`. Preselected labeled sample account is a nonblocking first-run improvement opportunity. Nothing was posted.
- The authenticated loopback Calendar test also now verifies the editor assigns the exact workspace owner and the owner can locate it under Assigned to me before approval, including message that assignment sends no notification. This is additional coverage, not a separate reviewer count.

- **Pass 08 / independent responsive-navigation reviewer.** Chromium at 320×620, 390×844, 768×768, 1440×900. Every mobile More destination opened correctly and matched active markers. Help and Website reachable from mobile and expanded desktop; shortcuts opened. Desktop collapsed to 68 px with the route list reachable, state persisted after reload, Enter toggled, and expand restored support links. Maintenance checks for history, Settings links, search and touch passed. Exact app.js `dfad463bb41759c218a566d0658b366e994ba3ce`, CSS `304f8da5ddce07f8a460775ad32709b274c3705c`. Compact support requires expanding; no hosted or provider tests.

- **Pass 09 / independent exact-search reviewer.** Rejected matching prefixes rendered as identical options at 390 and 1440 px. Post results now expose account, status and date/time and show a different caption fragment where otherwise-identical rows collide; a record reference disambiguates exact fragment matches. Fresh independent Chromium retest on app.js `56f1825fa3966ad1e6e80457715b0c491084bd8c`: both contrasting suffixes open their exact drafts, identical same-account captions show distinct IDs and open the correct first comment, exact twin accounts switch correctly, Escape restores focus, and Enter after no-match cannot run stale results. No external network requests.
- Extended authenticated editor handoff regression: editor can revise submitted post without overwriting unrelated personal draft; reviewer sees revised exact post, same server ID and Ready after reload following approval. Passed 390/1440. This complements, but does not silently remove, the older handoff fixture check.
- **Pass 10 / independent browser history reviewer.** Rejected dated Queue filters that bled into earlier history entries and disappeared on reload. Each dated entry now restores its own date and workspace. Independent Chromium retest on app.js `196dfb4b7ac86aa773c029a29d39f263504be7f7` at 390 and 1440 px verified exact IDs on Back/Forward/reload, the original unfiltered Queue, Calendar and Settings deep links, and mobile More dismissal. The permanent regression also verifies that clearing a date changes only the current entry. This used synthetic local data, not a hosted provider.
- **Pass 11 / independent setup reviewer.** Rejected WhatsApp account setup when blocked popups left no way to open the provider. Connection setup now offers a deliberate, keyboard-accessible HTTPS link and a separate Verify action. Independent Chromium retest on app.js `6a6d759448a902087645b6a081ea34eafa38d93e` at 390 and 1440 px verified exact link handling, Cancel without verification, unsafe or missing URL rejection, the exact verification request, and Facebook Group staying manual only. The regression additionally verifies isolated new-tab opening and that a failed verification leaves the account unconnected. Synthetic local API responses, not real OAuth or WhatsApp delivery.
- **Pass 12 / independent workspace-scope reviewer.** Rejected Team-to-Personal workspace changes that overwrote a separate Personal draft. The composer now switches to the chosen workspace’s own draft, never copies silently across scopes, and restores the active draft on reload. The fresh server workspace name is English; existing names were not changed. Independent Chromium retest on app.js `d447007a0df0b96065035d62436aba3872eb98c7` at 390 and 1440 px with loopback Express/SQLite confirmed independent Personal and two Team drafts, exact captions and comments after switches/reloads, a Personal save that did not call the server, and a Team save confined to the intended workspace. No provider contact.
- **Pass 13 / independent social-account reviewer.** Chromium at 390 and 1440 px on app.js `d447007a0df0b96065035d62436aba3872eb98c7` verified the identical handle on Instagram and TikTok through account creation, Compose, reload, separate Queue records and exact reopening. Renaming Instagram changed only that account; an existing draft kept its original handle, labeled unavailable rather than silently reassigned. The exact profile URL was inspected as a link, not visited. No provider was contacted.
- **Pass 14 / independent Compose and Calendar reviewer.** Rejected a Calendar day click that replaced the saved Team draft with a blank caption. Calendar now restores the selected workspace’s draft and confirms the date change. Independent retest on app.js `26e7e7df353199d0c6b135fcee8622b47fa8051b` at 390 and 1440 px verified Cancel preserved the date, caption, comment and time, while approval retained the full draft and changed the date. Preview and Queue matched exact cross-post destinations; editing the LinkedIn copy left Instagram untouched. Loopback and synthetic data only, without publishing.
- **Pass 15 / independent media reviewer.** Rejected reloaded drafts that could silently save as Ready after their local attachment dropped. The composer now blocks saving until the author replaces the attachment, adds a valid link, or explicitly chooses Continue without media. Independent Chromium retest on app.js `ad24f4cce22f4c29f88770e4025362bfba7e81d5` at 390 and 1440 px confirmed exact stored captions, dates and status, exact replacement file bytes or HTTPS URL, and deliberate empty-media save. An over-limit X caption and invalid URL likewise stayed recoverable until corrected. No provider traffic.
- **Pass 16 / independent draft-recovery reviewer.** Rejected stale-tab autosave that overwrote a newer Personal caption. The composer now checks the saved version, preserves the attempted edit in its own tab and asks before replacement. Independent Chromium at 390 and 1440 px on app.js `21433c2f3062e538c6bb6040fcf02dc1a5b61fc5` verified exact newer storage, attempted text after same-tab reload, both resolution choices, safe Cancel focus, and no overwrite when the saved draft changed again mid-confirmation. Storage-failure and draft-persistence suites also passed. No provider interaction.
- **Pass 17 / independent scheduling reviewer.** App.js `21433c2f3062e538c6bb6040fcf02dc1a5b61fc5`, Chromium at 390 and 1440 px in a Los Angeles browser timezone. Verified skipped/repeated DST time rejection, default time, overdue by actual instant, Calendar by post-local date and avoiding a colliding instant. Editing a Ready post from Karachi 02:30 to non-existent New York 02:30 did not change the saved record; correcting it to 03:30 kept the same Ready ID and exact date/time/zone after reload. No provider contacted.
- **Pass 18 / independent interrupted-edit reviewer.** Code review found same-item reopening could reset edits and switching with a blank caption did not protect other changed fields. The candidate keeps a same-item edit open, checks every editable field before switching, and warns if a dirty edit is about to be reloaded. Implementation browser regression on app.js `f771f8be09b1397bcb0882dd63e3ee70626db0b5` passed at 390 and 1440 px, preserving the current first comment, both original Queue records and the unrelated Personal draft. The independent reviewer supplied a separate harness, executed on a writable Chromium runner at both widths, and accepted that reopening kept the exact unsaved comment, switching required confirmation even with a blank caption, Cancel preserved the edit, and both original records plus the new draft stayed exact. No provider contacted.
- **Pass 19 / independent Queue reviewer.** Chromium at 390 and 1440 px on app.js `f771f8be09b1397bcb0882dd63e3ee70626db0b5` verified exact search, platform, review status, workspace and Personal combinations using two authorized server workspaces and two browser-local posts. Visible records and all status totals agreed; no-match showed zero and clearing restored all six rows. Express/SQLite loopback only; no provider traffic.
- **Pass 20 / independent Calendar Month reviewer.** Rejected identically labeled desktop chips when the caption, platform, date and time matched. Colliding chips now show the account and, if needed, a unique reference. Independent Chromium retest on app.js `50950ffe99f7302d331bf8ec05be8280e64dd953` opened each of three collisions by accessible name at 1440 px, including repeated handles, and verified visible differentiators and exact stored comments. At 390 px the Month summary routed to the correct day’s Queue and reopened the same records. No provider contacted.
- **Pass 21 / independent Calendar Week reviewer.** Chromium at 390 and 1440 px on app.js `50950ffe99f7302d331bf8ec05be8280e64dd953` verified exact Team overflow Queue scope, local date edits and past-Ready confirmation. Desktop attempted Team drag changed no server rows. For the local post, Undo followed by reload restored the original day, time, timezone, Draft status and Personal ownership. Touch opened the exact Team record for editing. Loopback and synthetic data only; no provider contacted.
- **Pass 22 / independent bulk reviewer.** Rejected invalid DST slots saved as Ready, scheduled WhatsApp feed entries, and guessed handles on unconfigured destinations. Bulk now validates the actual instant, preserves rejected lines with per-line reasons, protects WhatsApp from bulk feed/status actions, and uses saved destinations (including explicitly named handles). Independent Chromium at 390 and 1440 px on app.js `a1d0f3363737579f925b524d4cb44e4096e9ed85` verified corrected schedules, exact accounts, missing and ambiguous account rejection, WhatsApp exclusion, and hidden-selection/cancel/undo behavior. No provider traffic or publishing.
- **Pass 23 / independent repeat reviewer.** Rejected a second identical follow-up when the first repeat draft had already been moved to Ready. Repeat checks now reuse matching scheduled posts regardless of status, within the same Personal or Team scope. Independent Chromium 390/1440 retest on app.js `fad879868c7a473f5b65e540df03a401b116aac9` verified rollover, fields, Undo, DST, and no duplicate after promoting and reloading. With loopback Express/SQLite and backend repeat helper `2847c7f73c2ffef4d7d9e46def0974edc5f3eb4c`, the Team API returned the existing Ready record and did not touch an identical Personal record. No provider contacted.
- **Pass 24 / independent delivery reviewer.** Rejected an exact held-post lookup where a transient error sent Try again back to the unfiltered activity list. Retrying an exact lookup now retains the record, with Show all as a separate action. Independent Chromium 390/1440 on app.js `763186f7b23be9db574f314bbf5d1664ed7518a9` verified a failed exact request retried the same record and recovered provider evidence without any mutation or retry action for unconfirmed delivery. Separate manual status, bulk confirmation and Undo checks passed. Synthetic fixture only; no provider traffic or publishing.
- **Pass 25 / independent Team setup reviewer.** Rejected an ambiguous Add team member action that only created a local assignee. The CTA, confirmation and accessible scope now say local; the separate online link action explains before submission that no email is sent. Independent Chromium 390 and 1440 px on app.js `63db4cd91fc24ddbcb40b290bde58ad108487095` and index.html `c98a506ff010a52066bf7c10882176ba157e9821` verified no server mutation for local assignment and exactly one pending invite for the same email through the online action. Maintained invitation and role/assignment checks passed on real loopback Express/SQLite. No email or provider contacted.
- **Pass 26 / independent editor handoff reviewer.** Chromium 390 and 1440 px on app.js `63db4cd91fc24ddbcb40b290bde58ad108487095` used real loopback Express/SQLite with an editor in two workspaces. Only the current workspace reviewer was offered for that item; the submitted caption, comment, owner and workspace persisted as In review. Wrong workspace owner did not see the item; the correct reviewer opened it under Assigned to me. Author could not approve. Maintained Calendar and authorization work also verified the owner decision and reload. No provider, publication or email.
- **Pass 27 / independent reviewer-decision audit.** Chromium at 390 px as owner and 1440 px as admin on app.js `63db4cd91fc24ddbcb40b290bde58ad108487095`, using real loopback Express/SQLite. Approve moved the exact first item to Ready, not Posted. Request changes moved only the second item to Draft and retained the feedback; the third stayed In review. Reviewer and editor saw the same records and feedback after reload, with exactly one audit history entry per decision. Maintained cancellation, failed recheck and duplicate prevention passed. No providers or publication.
- **Pass 28 / independent role and isolation reviewer.** Real loopback Express/SQLite and Chromium at 390 and 1440 px on app.js `63db4cd91fc24ddbcb40b290bde58ad108487095` verified an Admin in one workspace and Editor in another receive only the correct controls. Owner-only rename/delete, role promotion, audit, approval and Ready restrictions matched scope. A third unrelated workspace did not appear in Team, Queue or Composer. Maintained role-change tests also verified immediate cleanup after revocation. No external invitation or provider traffic.
- **Pass 29 / independent WhatsApp reviewer.** Rejected primary Composer treating WhatsApp as a Ready feed post. WhatsApp now saves a message draft, links to its Automation companion, and withholds feed scheduling and publication actions. Backend stops new feed statuses and explicitly diverts legacy scheduler entries before any provider request. Independent Chromium on app.js `5147ccace06ec3d8d952bee4fa040de7b3540b13` at 390 and 1440 px verified exact draft save and reopen, legacy Queue behavior, clear test-mode navigation, offline/error status and live-settings-only wording. Readiness used synthetic GET only, not Meta credentials or messages. This changes the Composer and scheduler boundary, not the actual WhatsApp integration verification. Additional visible analytics, activity, sync and preview copy was changed to English.
- **Pass 30 / independent hosted-claims reviewer.** Chromium at 390 and 1440 px on app.js `5147ccace06ec3d8d952bee4fa040de7b3540b13` verified the draft public Publishing disclosure, exact handoff to browser-local mode, separate server sign-in with no presumed backend, and local Mark behavior that remained unconnected after reload. No API or external traffic. This accepts the honesty of the sampled UI, not production Pages deployment, hosted permissions, real OAuth, or provider delivery.
- **Pass 31 / independent Analytics reviewer.** Rejected an unlabeled Instagram platform aggregate and a total that silently excluded it. The aggregate is now labeled in cards, details and comparison, and the summary explains named-account precedence and possible partial coverage. Rows that become future-dated after a device date change are excluded from KPIs and CSV and can be corrected separately. Independent touch 390 and desktop 1440 on app.js `3bb90d0085570d8914fb6b5e70f50167229db32e` verified the exact aggregate versus named rows, missing versus zero, actual account CSV, provenance, future exclusion and accessible Edit date. No provider data retrieved.
