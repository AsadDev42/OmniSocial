# OmniSocial changes

Use this file for implementation notes. [Owner prompts](docs/product/FEEDBACK.md) and [verification by request](docs/product/FEEDBACK-RECHECK.md) stay separate. Each entry describes what shipped to Git, why it matters, how to use it, and what still needs verification. Git publication alone does not confirm production deployment.

## Dec 19 — Caption checks, report branding and session replies

### Caption review

**Why and where**
Writers need to catch missing brand phrases before sending a draft for approval. Open Compose → Caption tools → Check caption and brand wording. Enter optional words to include or avoid, separated by commas. Choose Check main caption.

**Behavior and limits**
The signed-in server receives the current platform, main caption and optional terms through POST `/api/caption-check`. The existing rules engine scores the draft and returns suggestions. No external model runs, no draft is saved and no post is published by this check. The score measures rule compliance. It does not predict engagement or automatically learn a brand voice. Editing the caption clears the result. The endpoint requires the matching backend deployment.

**Verification**
The authenticated API test covers missing credentials, blank text and both keyword lists. The loopback browser test uses a simulated connected account and a real API to confirm that the missing word appears and the result clears after editing.

### Client reports

**Why and where**
A client needs to recognize a report. In Analytics, filter records, choose Preview report, enter a name and choose Print / Save as PDF. Clearing the field restores OmniSocial.

**Behavior and limits**
The preview and printable copy update together using plain text. This name lasts for one preview. It does not relabel CSV, server downloads or source data. Scheduled email delivery is still open.

**Verification**
Chromium generated PDFs at 320, 390 and 1440 px. Extracted PDF text included the custom name and correct filtered accounts. A 210-record report included the last record. CSV, missing values, keyboard focus and scope checks passed.

### Facebook reply shortcuts

**Why and where**
Operators can reuse a frequent answer without sending it accidentally. In Inbox open an eligible Facebook conversation, write a reply, then open Saved replies. Save current reply stores it in memory. Insert reply appends to the draft. Forget reply removes the template only. Review the text before choosing Send reply.

**Behavior and limits**
Up to 15 replies per receiving account remain in the open reader session. Closing the reader or changing workspace clears them. The same length, permission, pending delivery and reply-window checks apply. No cross-account sharing or persistent customer text was added.

**Verification**
Read-only and reply-enabled browser fixtures passed at 320, 390 and 1440 px against a loopback API. The reply fixture verified save, insert, forget, draft retention and an unconfirmed send. No customer received a message.

## Dec 19 — Public bio pages

**What and why**
Library held a private list of links. A creator can now share a public page without uploading a whole website. Publication requires an explicit review. Deleting or editing a Library record does not silently change the published page.

**How to use it**
1. Save 1–20 named HTTPS links in Library. Check every destination for private query parameters before sharing.
2. Sign in. Open Settings → Public bio page → Check page and clicks. The Library shortcut leads to the same controls. Settings remains accessible after a social connection expires.
3. Enter a title, choose Light or Dark, and choose Review and publish. Review the entire list and server hostname before confirming.
4. Share the returned URL. Refresh to see click counts. Publish again to replace the snapshot. Unpublish removes the page and counts while keeping Library links.

**Implementation and data**
The authenticated GET, PUT and DELETE endpoints at `/api/public-bio` operate on one page per user. SQLite stores a random page ID, version, snapshot and counters. Versions prevent stale replacement or deletion. Account deletion cascades and the account export includes the page. The public route `/bio/:id` escapes titles and labels and displays destination hosts. Versioned redirect links count GET requests, including bots or repeated visits. Reordering or replacing a destination resets its counter. Old redirect URLs expire when the page changes.

**Verification and release**
The Node test covers account separation, URL rejection, markup escaping, counters, stale edits and removal. The Chromium test exercises real local registration, review, publication, public retrieval, unpublish and a subsequent 404 on a disposable database. Deploy the matching backend and frontend together. Back up SQLite before migration. Roll back with matching code and database backups. No production page was published.

## Dec 19 — Mobile projects and Calendar · 141a2bb

**What and why**
A browser planner needed an installation path and native project setup. The Calendar queue button also repeated the date after an earlier label change.

**How it works and how to use it**
Settings → Install OmniSocial offers the browser prompt when available and platform instructions otherwise. The [mobile build guide](mobile/README.md) covers Capacitor project generation, packaging the approved app shell and producing launcher assets. The native bundle skips browser installation and service-worker registration. Calendar creation and queue actions now have separate accessible names.

**Verification and limits**
Android and iOS project generation and sync succeeded. Browser tests verified the simulated install event, packaged assets and Compose. Calendar return tests passed on mobile and desktop. Device builds, push credentials, store signing, provider redirects and on-device QA remain open.

## Dec 19 — Social listening and Team approvals · 144da6a

**What and why**
A creator can find brand mentions in comments already available to them and identify changes in volume. The Team QA script also needed to follow the current Schedule and team disclosure.

**How to use it**
Open Comments, load Instagram or YouTube comments and open Social listening. Choose a source, enter comma-separated keywords and optionally filter by tone. For pasted mentions, enter one per line with an optional YYYY-MM-DD prefix. Clear analysis resets the panel. Leaving Comments clears pasted input.

**How it works and limits**
Matching is case-insensitive and uses any keyword. The English word list estimates tone. A spike requires at least three matches in the latest seven UTC dates and at least twice the prior seven days. Undated records count toward matches only. The tool analyzes the loaded sample in the browser. Continuous network monitoring, sentiment model validation and background alerts remain open.

**Verification**
Chromium checked both simulated provider lists, filtering, spikes, markup safety, clear and mobile width. Team review passed for owner and admin with retry, cancellation and explicit confirmation.

## Dec 19 — Frontend foundation · f91116e and a01a37b

**What and why**
The shared theme had competing definitions. Overview repeated four cards and three Queue actions. Visible labels differed from accessible names on several controls.

**How it works and how to use it**
Edit design-tokens.css for the shared palette, spacing and radii. Edit tools/ui/components/overview.tsx for Overview and run `npm run build --prefix tools/ui`. The generated static page keeps the queue first and widens the main action on phones. Geist is preloaded. Keyboard users can navigate named main content and controls that include visible text.

**Verification and limits**
Two builds produced identical output. Eleven destinations passed the local width and axe checks at 360, 768 and 1440 px. Keyboard checks passed at four widths. [Results and timings](docs/product/QA-WORKSPACE-UI.md) cover local browser runs. Manual screen-reader testing, production speed and complete component migration remain open.

## Dec 19 — Feedback tracking and test maintenance · 08ab25f and follow-ups

**What and why**
The owner wanted prompts preserved and earlier claims rechecked. The project handbook now links this log and the line-by-line review. The pricing test follows the first-visit Write a draft action and opens scheduling before changing dates. Assistant QA uses a function predicate compatible with the app's Content Security Policy.

**How to verify**
Run the relevant scripts with CHROMIUM_PATH set to Chromium. Pricing passed at 320, 390 and 1440 px. Assistant passed 32 size, theme and service-state cases. See the feedback review for remaining provider and workflow checks.
