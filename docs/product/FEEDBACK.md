# Owner feedback and decisions

This is the cumulative OmniSocial decision log, scoped to the product; no personal account details belong here. Apply the newest scoped decision when feedback conflicts.

| When | Decision and reason | Keep this from regressing |
|---|---|---|
| Dec 28 (Settings and Today) | Make Settings and Today better, in line with the other pages. The owner chose both. This opens the lock on Today for the order and length only. | Settings: white cards, one row layout, related pages on one menu line, no setting removed. Today keeps its look: "Up next" stays high, three rows per outreach list, only steps that are left. |
| Dec 28 (outside QA report) | Two QA reports by another AI: decide which findings are really valid for this product, fix those, skip the invented ones. The report can be wrong and so can the platform. | A finding is checked in the code or the app before anything changes. Owner decisions win over a report. |
| Dec 28 (live sync & audit) | Audit the live deployment, explain why it looked outdated (Vercel was stuck on Dec 17 with no `version.json`), apply safe fixes, and update Vercel with the latest build. | Keep Vercel (`omnisocial-three.vercel.app`) and GitHub Pages (`main`) on the same version; never let `controllerchange` bust with a stale `APP_VERSION`; keep marketing visits free of background app precaching. |
| Dec 27 (first visit) | A new person starts with an empty app, not with an invented studio. | Data appears only after "Fill this workspace". Existing data is never removed by an update. |
| Dec 27 (final audit) | Audit the live version once more, fix what is found and put that live too. | Compare the page width with the phone width that was set, not with the window: a page that is too wide widens the window as well. |
| Dec 27 (whole platform) | Question every section, button and popup, one picture each, phone first. Fix what is found, put it live, audit again. | Counts are reported as they are. Partial is never called complete. |
| Dec 27 (labels) | No demo or sample label, banner or badge anywhere in the app. It must read like the final product. | Reports still say what is built, tested, live and untested. |
| Dec 27 (phone) | Menus opened in the wrong place, the three dots under the text were dead, switching the workspace was buried. | Menus are sheets on top of everything. "Switch workspace" is in the top bar and in More. |
| Dec 27 (approved parts) | The logo of PR 116, the Today layout, the Analytics design and the Ads & Campaigns page stay. | Only faults are corrected there. |
| Dec 25 (every section of the website) | Many sections looked like AI slop. Take a picture of each one, compare it with good designs, miss none. Add films of the app and pictures of it. | No empty half, no box in a box, no section without real product material where one helps. Films come from the real app with sample data. |
| Dec 25 (home) | Do not redesign the home page fully. Polish it, redesign only the empty parts and add what is missing. | The order of the blocks stays: Analytics first, then the row of four short texts. |
| Dec 25 (films) | Real films in place of still pictures. No play and pause buttons. | Films run by themselves, off screen they stop. The device setting for less movement is respected. |
| Dec 25 (compare) | The page with two pictures looked bad: text in the middle, a real film below it. "Next to other tools" and the closing banner were too plain. | One film, centred words. Prices stand as bars. The closing banner shows a calendar. |
| Dec 25 (website menu) | The top menu was not good. | Each page has an icon and one short line. On a phone every page is reached from one button. |
| Dec 25 (platform row) | No blank place at the end of the moving row. | Copies fill the row at every width. |
| Dec 25 (search engines) | Use every fair way to be found. | Titles and descriptions are unique, page data says only what the page shows. |
| Dec 25 (wide screens) | The app stood on the left of a wide screen. Centre it. | Pages of the app stay in the middle; nothing else moves. |
| Dec 25 (sign in) | There was no page to sign in or create an account. | Sign in, create account and new password are pages of their own, reached from the website. |
| Dec 25 (Analytics) | Analytics is still not good enough, a lot is missing. | The design stays; parts are added in the same style: goals, interactions, what gets results, competitors. A number no platform gives is never shown. |
| Dec 25 (website) | The website was too poor. Look at good modern ones on Behance and Pinterest, compare, and make it right. | Every page shares one header, footer, typeface and `site.css`. Home shows the real app large, coloured panels and original logos, with no empty bands and nothing invented. |
| Dec 25 (whole audit) | Check the whole platform, the user's way through it and the design, list every fault, then fix all of them. | A long queue stays fast. The website shows the app of today, and its prices and number of platforms are those of the app. |
| Dec 25 (post separately, look) | The line with accounts, scroll line and check looked bad. | Accounts are listed under Post to only once. Their tabs appear only when "Post separately" is on, and no scroll line shows there. |
| Dec 25 (folded side bar) | The empty room under the logo looked bad. When something is taken away, the rest must fill the place. | No workspace and no Create post in the folded bar, and its icons reach from the logo to the lower end at every height. |
| Dec 25 (settings and look) | The colour of a workspace did not change anything. It must be fully dynamic. Press every button and say which works. Fix overlaps and places that do not look like the platform. Threads gets its original logo. | A setting without an effect is a fault. Platform logos are the original ones. Search fields and headings look the same on every page. |
| Dec 25 (cut-off rows) | Rows were cut off at the edge, with no way to drag them and no scroll line. | A row that does not fit can be dragged and shows that more follows (`strips.js`). |
| Dec 25 (post separately) | A check beside "Text for" posts separately to every account, and all chosen accounts can be reached with a slider. | One text for all stays the normal case. |
| Dec 25 (MCP for ads) | Everybody can connect the MCP of Meta, TikTok or any other platform in Ads. Own design, nothing that the MCP does not offer, nothing left out, no payments through OmniSocial. The Ad accounts part is liked and stays. | [Ads through MCP](ADS-MCP.md). Tools and forms come from the platform. Tools that move money stay out. |
| Dec 25 (marketer) | Work through the app as a marketer, find where the flow breaks and fix all of it, small faults too. | The way from account to post, client approval, ads, inbox and report is tried in the browser before a release. |
| Dec 24 (short texts) | No long texts in question windows, and none anywhere else in the app. | A question is one short sentence with at most one short line below it. Texts on pages have at most 24 words. Data loss and what cannot be undone are still named. A test keeps it that way. |
| Dec 24 (main owner, Install app) | Continue and complete the list of lost features. After the daily tools come the change of the main owner of a team and an Install app button. | The main owner changes only after a question that names what changes, and both people stay owners. The app says "installed" only when the browser confirms it. A button appears only where it works. |
| Dec 23 (v110) | The platform must feel complete, not broken: check every flow from start to finish and find missing basics without being told. Comment to DM on new and on already posted posts. Photo and video upload in Write a post. Sites & Funnels filled out. Ads & Campaigns page back, its removal was a mistake. Settings show only the tab that was clicked. Several workspaces. Better Analytics bars. Dragging posts works. Premium spacing and corners, missing motion added. All features in sync. | Never remove Ads & Campaigns again unasked. The side bar must not move on a click. WhatsApp says "Reply with AI", not "Draft". An upload button must be visible without opening "More options". Never claim a DM or post was sent when it was only prepared. |
| Dec 23 (lost features) | From the list of features that commit `64a4794` removed, group A comes first: connect accounts, team approval, the published or not published decision, and the do-not-contact list. Two chats work at the same time: everything must end up in one `main`, with nothing broken and nothing done twice. | Restore onto today's screens, never paste the old file back. A post is approved only in the version that was on screen. An unclear delivery is never sent again by itself. A stop on contact always wins. What is still open is in [the plan](../superpowers/plans/2026-12-23-restore-daily-tools.md). |
| Dec 23 (daily tools) | Go on from where the work stopped and finish what was left open. From the remaining lost features the two everyday ones came back: a last day for a repeating post, and queue times for one account. | A repeat never runs past its last day, and stopping it for a team post happens on the server. Every place that picks a queue time passes the post, so its account decides. A detail that this browser never got from the server is never sent as empty. |
| Dec 23 | Full audit. The funnel must show the whole path and how people reach it from the other pages. WhatsApp must work, not just look finished. Messages and Comments stay separate in the sidebar. Fix phone overlaps, duplicates and broken connections, and use the live `main` code as the base. | Add people to a funnel only when the owner picks them. Never show a switch that changes nothing, or a demo as a real connection. Check signed-in pages as well as this-device pages. |
| Dec 20 (latest) | Inbox thread header looked broken: Back sat against the avatar and the name, platform, account and status stacked unevenly beside Mark as done. Back and Mark as done now share one top bar; avatar, name with status, and platform with account picker sit in one aligned block below. | Keep Back visibly separated from the avatar (chevron + spacing), keep the account picker and status visible in narrow thread panes and on phones. |
| Dec 18 | Save portable backend code, schema and reusable configuration in Git without choosing or provisioning a host. List anything that could not be verified in Markdown so a future operator can resume. | [Hosted backend handoff](HOSTED-BACKEND-HANDOFF.md). Keep real data and secrets out of Git. Deferred is not passed. |
| Dec 12–13 | The product manages social accounts together, including accounts, posts, previews, analytics and teams. Connect once, reconnect only the affected account, and allow deliberate disconnect. | Never mistake a saved handle or a status tick for verified connectivity; keep all existing modules and the 19-platform scope. |
| Dec 12–13 | QA has missed core actions before: missing employee/team or media upload buttons. The user should not have to discover basic missing features. | Define the job and its start button, complete the workflow using the UI, and reopen saved results before accepting. |
| Dec 13 | Product UI in English. Treat consent, permissions and real-provider vs local boundaries as part of the product, not footnotes. | Check empty, loading and provider errors as well as happy paths. Do not surface raw Roman Urdu API errors in the interface. |
| Dec 13 | Logo selected: minimal mark plus wordmark, purple as accent, no redesign of the approved brand. Website stays multi-page; later feedback said the marketing site was good and redirected work to the app. | No public site or logo change as a side effect of app work. Preserve functionality while simplifying roles, navigation and search. |
| Dec 13 | User wanted a true workspace redesign, not just polish. Minimal neutral UI, legible spacing, natural motion, centered search if it fits logically, and no decorative clutter. Review existing competitor patterns without copying. | Start with shared tokens, actions and navigation; check long data, mobile and desktop rather than relying on an ideal screenshot. |
| Dec 13 | Requested 48 sequential/rejection-oriented reviews and an Agency-style final review. Reviewer should try to reject with evidence and cover owner, creator, operator and investor perspectives. | Never count research, automated tests, prior passes or hypothetical personas as newly completed independent reviews. Production holds are not approvals. |
| Dec 14 | Superpowers first for planning; UI/UX Pro Max for design consistency and OpenSpec to protect UI/API/data contracts. Work one module at a time. | Record affected contracts before code, then use tests and migrations to enforce them. A spec alone does not enforce runtime behavior. |
| Dec 14 | Dropdown arrows at the edge are an example of widespread small consistency issues. Split the app into chunks. Product QA checks whether the required job can be done; Technical QA separately checks interactions, UI, persistence, permissions and reliability. | No “all good” after only technical QA. Review everyday UI controls and populated states, including pending invitations and long values. |
| Dec 14 | WhatsApp must become a shared in-platform workspace: authorized staff see messages, assign and reply, and can take over automation. | An external owner dashboard or manual logging does not satisfy this requirement. |
| Dec 14 | GoHighLevel is the direct competitor. Add marketing campaigns, ads, funnels, custom multi-page website and code-builder capabilities, AI DM handling, voice messages where supported and inbound/outbound phone agents. | Preserve the social workspace and expand navigation based on jobs, not permanent dead-end links. Provider support, send/call permissions and spend approval are separate. |
| Dec 14 | When an account connects, suggest relevant competitors automatically; show what each side is doing and actionable improvements. | User can accept, reject or add competitors; cite public evidence and don't claim private competitor metrics. |
| Dec 14 | Keep progress, features/functionality, requirements, UI, skills and feedback in Markdown so the owner does not have to repeat decisions. | Update the relevant docs with the code. Include evidence, what is unfinished, and the next check. |
| Dec 14 | After the core flows work, give OmniSocial a human touch: natural wording, real content and intentional variation. The recorded-voice example is about keeping believable characteristics without adding mistakes. Pinterest is a reference for language and discovery, not a visual template. | Keep shared UI rules, alignment, accessibility and behavior consistent. Do not inject noise by default or make AI sound like a person to hide automation. See [Human touch](HUMAN-TOUCH.md). |
| Dec 14 | The owner likes Bento grid layouts. Prototype the pattern on Overview to communicate priority, not as the default shell for every screen. | Keep existing workflows and use data-backed cards. See [Bento layout](UI.md#bento-layout-overview-first). |
| Dec 14 | Put voice and audio work on hold for now. A voice model such as ElevenLabs can be considered when the owner reopens this work. | No provider connection, subscription, voice generation, or audio implementation in the current batch. Keep the human-touch pass for non-audio UI and copy. |
| Dec 14 | Read the full OmniSocial feedback and understand the product before planning screens. Design follows the job, the requirement, and the acceptance test. | Start with the [build plan](BUILD-PLAN.md); every module needs a visible starting action, a provable outcome, and a separate product/technical verdict. |
| Dec 14 | Shell chrome upgrade: add top-right live Notifications and User Profile/Workspace popovers (`shell-chrome.js`/`shell-chrome.css`) and a compact `.sidefoot` with independent `#nav` scroll. | Keep strict CSP (zero inline styles/handlers), equal-height header triggers, keyboard/focus parity, and honest local vs. hosted sync state in `#sync-line`. |
| Dec 14 | Final approved logo and favicon sync: unify the uploaded rounded L+dot logo (`#b99aff`/`#f5f3f8` dark, `#743FE4`/`#19171f` light) and matching theme-aware favicons across the app, marketing website, and support pages without changing website copy or layout. | Preserve the approved rounded L+dot geometry and theme contrast everywhere; do not alter marketing website copy or layout without separate owner approval. |
| Dec 14 | Free-tier research (`research-arindam200`): establish a verified `$0/mo` production architecture in [DEEP RESEARCH (2026-12-14)](DEEP-RESEARCH-2026-12-14.md) and avoid paid or non-commercial traps (Vercel Hobby commercial restrictions, X pay-per-use credits, Supabase free-tier pause, Fly.io PAYG). | Keep `$0/mo` local-first + starter hosted viability, verify vendor limits against primary docs, keep Voice & audio **ON HOLD**, and keep manual/BYO-Key platform boundaries honest. |
| Dec 14–15 | `heydamir/unslop` polish pass: apply Polish-mode craft tightening (strict 4px spacing, Graphite neutrals, nested radii, `tabular-nums`, single easing curve, zero `!` or chrome emojis) while preserving the approved brand and contract tests. | Keep contrast >= 4.5:1 in both themes, keep native select geometry and contract IDs intact, and retain CC BY 4.0 attribution to Damir Sokolovsky (`@heydamir`) in [SKILLS](SKILLS.md). |
| Dec 15 | **Shell chrome and brand sync approved:** Owner approved the top-right Notifications and User Profile/Workspace popovers, the compact `.sidefoot` (`shell-chrome.*`), and the unified rounded L+dot logo plus theme-aware favicons across the app, website, and support pages. Marketing website copy and layout stay untouched unless the owner approves changes. | Keep strict CSP, equal header trigger heights, centered mobile search (`#cmd-open`), WCAG >= 4.5:1 contrast, and the approved rounded L+dot geometry intact in both themes. |
| Dec 15 | **Two-Layer QA standard (formalized):** Every wave or release must pass two separate gates — **Product QA** (walking real owner, creator, and team flows end to end, checking every visible button, form, save/reload, and outcome) and **Technical QA** (design consistency, code health, strict CSP, contracts, persistence, security/secrets hygiene, accessibility, and mobile/desktop parity). | Never treat passing technical checks alone as product approval. Record Product QA and Technical QA verdicts separately in [QA](QA.md) and follow [Human touch](HUMAN-TOUCH.md). |
| Dec 15 | **`/humanizer` natural copy standard:** Workspace labels, helper lines, empty states, toasts, and product docs must read like plain, grounded human English — no robotic AI filler (*seamlessly, leverage, unlock, elevate, streamline, comprehensive, robust, empower*), no hype or `!`, no chrome emojis, natural contractions where helpful, and plain local-browser vs. hosted-connection wording. | Run the copy pass after core flows work without breaking locked DOM IDs, contract strings, or test assertions. See [Human touch](HUMAN-TOUCH.md). |
| Dec 15 | **Competitors Plus Feature — "You vs. Competitors — Improvement Playbook":** Add a side-by-side playbook in `#competitors` comparing the user's real local workspace signals (`sm-posts`, `sm-accounts`, `sm-stats`) against tracked competitors' logged cadence, formats, content pillars, and hook notes, with concrete next moves and 1-click **Draft counter-post** handoff to Compose. | Keep unknown metrics as `—` (never invent figures or claim private competitor data), preserve strict CSP, and stick to ToS-compliant public sources only. |
| Dec 15 | **Voice & Audio status and global Agent Skills wave:** Voice notes and audio/phone agents remain **ON HOLD** per the Dec 14 decision, pending the owner's `/grill-me` confirmation on whether to unpause a local `$0` Voice Lab. Requested open-source Agent Skills (`Humanizer` and the Dec 15 browser/design/security/workflow wave) belong in the global `~/.agents/skills/` directory rather than inside the OmniSocial repository. | Keep paid voice providers and audio code out of the current batch until approved, keep repo `git status` clean of global skill files, and record skill status honestly in [SKILLS](SKILLS.md). |
| Dec 15 | **100% Buffer (`buffer.com`) & `buffer.so` feature parity requirement:** Owner requested full parity tracking for `https://buffer.so/` and Buffer so OmniSocial does not miss any capability Buffer offers. Direct live verification confirmed `buffer.so` is an independent multi-location appointment scheduling SaaS while `buffer.com` is the social media suite; [BUFFER PARITY](BUFFER-PARITY.md) tracks every feature of both against disk status with a phased `$0/mo` build plan. | Keep both `buffer.com` (Ideas Kanban, Streaks/Goals, Post Tags, Per-channel Schedules, Alt Text, Video Covers, Threads, Channel Groups, Composer AI, Takeaways/PDF reports, Comment Score, RSS/Clipper, 2FA/API/MCP) and `buffer.so` (multi-location bookings/event types/availability/public booking block) tracked truthfully without faking hosted/paid API features locally. |
| Dec 15 | **Full Postiz (`postiz.com`) channel and AI Agents/MCP/CLI parity requirement:** Owner requested full parity with Postiz across its 30 publishing channels and 24-entry AI Agents, MCP Server, and CLI menu so OmniSocial covers developer blogs, newsletters, niche communities, and agent workflows without gaps. [POSTIZ PARITY](POSTIZ-PARITY.md) maps all 30 channels (bringing OmniSocial to 35 slots with Snapchat, WhatsApp Business, and Tumblr kept), the 24 agent entries over MCP/CLI/REST+webhooks, and a phased `$0/mo` build plan. | Keep zero-audit `$0` direct channels, Reusable Signatures, Auto-UTM links, Auto-Plug rules, RSS-to-Post, and the AI Agents/MCP/CLI Hub tracked truthfully against disk state; keep Medium (legacy tokens only), Skool (no official API and no session-cookie scraping), Facebook Groups, and X honest about manual or BYO limits. |
| Dec 15 | **`/grill-me` confirmed decisions (3/3):** (1) **Voice & Audio Lab** stays paused during the current core QA and parity wave, then comes next at `$0` (no paid voice subscriptions until separately approved). (2) **Git sync and push:** merge `origin/main` (`7eb0b03`) and sync and push both `redesign/studio-system` and `main` once pre-push security, secret-hygiene, and QA gates clear. (3) **Marketing website (`website/*`):** owner approved targeted bugfixes (mobile `.calmini`, anchored `.mobile-menu`, sticky header scroll margin, 861–1048px desktop nav, theme-aware favicon sync, light-mode X avatar contrast, `.prow:hover`) and honest Features, Roadmap, Publishing, and JSON-LD copy updates while preserving the approved layout and rounded L+dot brand lockups. | Keep voice and audio work queued behind core QA, keep secret-hygiene and tracked-artifact checks green before pushing either branch, and keep website layout, approved L+dot geometry, and strict CSP intact during copy updates. |

## 2026-12-15 — navigation rebuild

- Asad requested a full journey review, including desktop and mobile navigation. Preserve the Calendar design he liked. Keep its date picker, calendar grids, controls, post actions and scheduling behavior intact.
- Update FLOWS.md, BUILD-PLAN.md, FEEDBACK.md, PROGRESS.md and QA.md alongside each increment. Publish verified increments to GitHub. Reserve ready-to-review status for a completed platform review.
- Calendar is a direct mobile destination. WhatsApp remains available in More. Prior references to Plan as the mobile Calendar parent are superseded.
Calendar preservation check, Dec 15. Keep the existing phone date-to-Queue path and desktop post-to-editor path. Reconcile both against the same saved record when changing Compose.
Dec 15. Applied the requested complete navigation journey to the connection handoff. Each confirmed account must be visible in Accounts and selectable in Compose. Sample handles must not appear as verified connections.
Dec 15. Full-flow review found that Queue required a duplicate local record after server connection. Keep a confirmed server-only account usable across Compose and Queue while preserving the original local planner.
Dec 15. Applied the complete-flow requirement to Team. Preserve explicit invitation acceptance and separate local assignment from workspace membership. Do not imply that creating a link sends email.
Dec 15. Following the end-to-end navigation requirement, preserve caption text on an incomplete review and keep placeholder identities out of signed-in destinations and previews. Calendar layout remains unchanged.
Dec 15. Applied the full-journey requirement to anonymous client review. A client decision must be visibly distinct from permission to schedule or publish.

Dec 15. Resumed the existing Work plan from PR #5. Tested follow-ups were added to the same draft while preserving Calendar, and linked workflow, plan, feedback and QA records distinguish checked fixes from open release gates.

Dec 15. Continued the same PR from the last checked work. Preserved Calendar and the approved theme. Applied the owner's browser-secret boundary to AI drafting, and kept Library replacement and manual Inbox status changes explicit rather than silent.
- Sites rollback follows the same no-silent-data-loss rule: retain the selected page and do not show success on a rejected browser storage write.

Dec 15. Continued from PR #5 without touching Calendar or replacing the marketing template. Added a real product visual to the Platforms page, meaningful account evidence instead of demo statistics, and explicit restore/automation outcomes instead of silent or premature success.
- Dec 15. Keep working through verified chunks in order and report progress without waiting for redundant approval. Publish checked changes when the owner requests it, while accurately marking live provider gaps and leaving Calendar unchanged.

Dec 15. Continued from the public release without waiting for routine confirmation. Do not infer a publishing account from a single platform match or describe test/stub output as customer delivery. Publish the browser-facing changes separately from changes that require a hosted service.

## Basics and one home

Do not seed a new creator with the owner’s accounts. Keep manual records and WhatsApp distinguishable until there is a verified unified provider inbox. Do not present an incomplete Carousel as publishable.

### Dec 16: Continue in parallel without duplicating work

The owner asked to continue existing work, keep Git and the flow, plan and feedback notes current, avoid duplicating parallel work, and report completed versus remaining chunks in the final update. Preserve Calendar. Keep provider and hosted release proof separate from verified browser-only fixes.

### Dec 16: Three focused chunks in one batch

The owner requested three separate coding chunks in parallel with GPT-6.3 Astra and extra reasoning, with a consolidated final report. Keep the main release review independent, leave parallel CSV PR #22 untouched, and preserve the existing Calendar layout.

### Dec 16: Requirements first and final brand lock

The owner reaffirmed that the final OmniSocial logo is not to change and asked that earlier written and voice feedback govern the next revamp. Start with verified requirements, four-tool gaps and A–Z flows, then implement features, rebuild navigation, redesign app interiors, and lastly redesign the separate website. Preserve the Calendar layout and final logo and favicons throughout. The owner prefers GPT-6.3 Astra with extra-high reasoning for the work, where model choice is available.

### Dec 16: Redesign means rebuilding the workflow, not polishing it

The owner asked for a functional redesign, not styling on the old forms. [Manual inbox](QA-INBOX-READER.md) now starts with the operator's actual job: find the right message, open it without marking it read, draft and copy a reply or record an external send. Recording a new message is a separate step. Preserve the approved brand, the Calendar and clear boundaries between manual records and provider conversations.

### Dec 16: Navigation, the website, and immediate continuation

Continue from the latest `main`. Address wrong navigation or broken flows, not just surface styling. Treat the public website redesign as its own larger chunk, keep the approved identity and app design system, and distinguish live small fixes from remaining capability tracks in progress updates. Start the next unblocked chunk immediately after verification, without a timed continuation or repeated approval for the already authorized work.

### Dec 16: Reject generic UI and polish that leaves workflows broken

Review the public website against current Buffer, Later, Hootsuite, and Metricool navigation, product examples, and limits. Do not copy their themes or advertise parity. Remove decorative labels, duplicated controls, generic copy, poor hierarchy, and false status when found. Follow real owner and first-visitor paths on phone and desktop. Use ten focused independent review lanes across waves; each needs a distinct scope and proof. Keep the final logo, app design system, and Calendar layout. Finish and merge verified chunks to current main without continuation timers.

### Dec 16: Homepage quality compared with direct competitors

Compare the first real visitor decision and visible product result, not decorative effects. Show a legible example post before feature directories, put the working draft editor within reach, and keep the final logo. Any unsupported proof, provider claim, or fake customer evidence is out of scope. See [homepage visual hierarchy](QA-HOMEPAGE-VISUAL-HIERARCHY.md).

### WhatsApp phone search

Continue from dot’s latest merged release. Improve conversation lookup without changing the approved logo or Calendar.

### Consolidated main release
The owner asked for a review of prior instructions, repair of missing steps, and one main branch containing the verified options. Preserve earlier work where the newer implementation supersedes a branch. Report anything that still requires implementation or separate access.

### Dec 16 — White planner, product audit and prices

Use shadcn/ui on the main app and public site. Preserve the logo, Calendar layout and offline planner. Match Buffer channel prices with OmniSocial features. Review the first impression and commercial gaps from a buyer’s perspective. See [buyer audit](BUYER-AUDIT.md).

### Buyer audit follow-through
Address every identified weakness. Retain public pricing previews, consent boundaries and the existing free planner while improving setup, first-use tasks and verification.

### Everyday usability
The owner prioritizes a professional workspace that is easy to operate across all screens. Keep primary tasks reachable on a phone and preserve form data when moving within a screen. See [the screen review](EVERYDAY-UX.md).

### Dec 17 — Upgraded spec-driven planning stack & website Three.js 3D animation
Keep the current white-first `shadcn/ui` + Geist + violet design system and approved identity unchanged. Upgrade OmniSocial's planning stack with Spec-Kit (`.specify/`), editable Draw.io diagrams (`docs/product/diagrams/`), and Excalidraw canvases alongside Superpowers, UI/UX Pro Max, OpenSpec, and Skill Router. Add self-hosted Three.js 3D animation to `website/index.html` under strict CSP with Light/Dark theme token sync, Pause/Play control, `prefers-reduced-motion` freeze, and static fallback.

### Dec 17 — Metricool-inspired public website redesign, authentic platform logos & locked pricing cards
Redesign the multi-page public marketing website (`website/*`) with Metricool-inspired color-blocked architecture adapted to OmniSocial's violet/plum palette (`#6938dc`, `#21132b`, electric lime `#e6ff5c`, orchid `#f3ccff`, soft sky `#dff3fd`, lavender `#f4eeff`, sage `#e8f1f0`), full Light/Dark parity, uniform heading typography (no mixed-size split `<h1>`), soft violet active nav pills (removing the boxed bottom-shadow pill), and authentic platform SVG logos (`website/platform-icons.svg`) everywhere platforms are referenced. Lock `website/pricing.html` (`section#pricing.plans`), the approved OmniSocial logos/favicons, the main app, and Calendar layout untouched.

### Dec 17 — End-to-end flow, UX, UI & interactive 19-channel 3D studio upgrade
Combine the Metricool-inspired public website redesign and authentic 19-platform SVG logo system with an interactive 19-channel Three.js 3D spotlight studio, unobstructed desktop-only hero 3D horizon, live `#try-meter` & quick platform pills, clickable `#client-example` stepper + status pill, calm closing CTA banner, and non-blocking workspace UX/UI ergonomics (`#toast`, `#s-entry`, `#s-dashboard`, `#s-composer`, `#s-queue`, `.empty`) while keeping `section#pricing.plans`, frozen brand identity, `#s-calendar`, strict CSP, and `< 70,000`-byte `index.html` intact.

### Dec 17: Use Antigravity main; wire the product before redesign

The owner named ten comparison tools: Buffer, Typefully, Later, Planable, Pallyy, Metricool, Publer, Postiz, Vista Social and FeedHive. Audit all advertised workflows against current `main`, reconcile Markdown plans and OpenSpec, and divide missing actions, duplicates, architecture and navigation into tested chunks. Work immediately rather than scheduling. Use GPT-6.3 Astra Ultra for delegated work. Say “ready for redesign” only when the agreed flow/wiring gates are met, then tackle app and website design separately.

### Dec 17 — Full redesign and no lost features

- Rebuild the app and website around complete flows, not a cosmetic polish pass. Once the feature and wiring groundwork is verified, redesign navigation, every workspace interior, and the multipage website. The approved logo stays unchanged.
- Keep every existing feature reachable. Trace all ten competitors’ actual account types and operations (not just platform badges) through the [capability baseline](ACCOUNT-CAPABILITY-BASELINE.md) and [operation register](COMPETITOR-OPERATIONS.md). Carry each remaining operation forward until there is evidence, a precise external limit, or an honest alternative. A demo is not proof of a provider connection.

### Dec 17 — Preserve the approved identity and design system

- Keep the final logo and the current design system unchanged across the app and website. The owner gives full freedom to rebuild layouts, navigation, individual screens and flows around the product requirements. Use the existing tokens, typography, component language and brand assets rather than replacing or restyling the system.

### Dec 18 — Separate conversations and comments

- Inbox and Comments are sibling destinations, not nested. WhatsApp keeps its own conversation view.
- Surface Analytics and Accounts as separate destinations. Profile bio and cover changes go to the original platform unless a verified edit capability exists.
- Keep the live acceptance checklist separate from browser and fixture tests.

### Dec 18 — Apply the website and daily-work research

- Keep the rebuilt hero, approved logo, shadcn/ui and Calendar layout. Give the homepage one editable post demo, keep practice optional, and distinguish browser planning from connected features.
- Put caption and preview first. Keep optional settings reachable; separate editorial status from delivery.
- Keep Inbox and Comments as sibling destinations. Make connection, reconnect, empty data and manual record states distinguishable.

### Dec 18 — Improve the overall workspace UX

Reduce work to find the next real task, find the current mobile page, and reach the exact account. Use the approved styling and keep Calendar, account data and provider behavior intact.

### Dec 18 — Remove unnecessary UI from daily screens

Keep common work visible and place optional planning and creation controls behind labelled disclosures. Do not remove saved data, permission checks, or existing workflows just to reduce visual clutter.

### Dec 19 — One home for repeated or misplaced controls

Keep a task in its natural location and link there only where the link helps the current job. Preserve deep links, existing draft safeguards, and the approved UI system.
- Group sidebar tools where it removes noise, not where it would merge distinct workflows. Keep Inbox and Comments separate.
- Replace unnecessary Library card outlines with list dividers. Preserve focus and component boundaries.

### Dec 19 — Ask for work, find support, cut jargon

Give Assistant and Help and support clear sidebar entries without moving Inbox into Comments. Keep the approved logo. Check real click-to-result journeys and fix overlap or hidden controls; visual polish alone does not count. Do not show a default “Local mode” or “Saved on this device” badge. Explain sign-in and sync requirements where the user needs them.

### Dec 19 — Competitor flows across the product, not only AI

Use the ten named competitors to compare the real workflows end to end, including setup, Compose, Calendar, Inbox and separate Comments, analytics, team roles and approvals, and mobile navigation. AI should do usable work, with exact scope and action confirmation; do not call all actions complete just because chat or draft saving works.

## Dec 19 — Owner prompts and verification

Record each new OmniSocial prompt here in the owner's words, omitting credentials and personal data. Recheck the affected behavior against current main, record the result and remaining gaps, and publish each verified batch to main. See [the full review](FEEDBACK-RECHECK.md).

- “mari git connection manay apni platfrom ko thora update krna ha” and “contation kro phalay” — GitHub access confirmed by fetch and pushes.
- “OmniSocial, frontend dev aur designer ki tarah dekho to ye missing hai”
  - “Design tokens aik jagah nahi, rang aur spacing har page par alag lag sakte hain.”
  - “Component library apni nahi, button aur card har jagah dobara bane hain.”
  - “Responsive check mobile aur tablet par poora nahi.”
  - “Accessibility keyboard aur screen reader check baqi hai.”
  - “Performance bari images aur slow pages ka check baqi hai.”
  - “Visual hierarchy kuch pages par main cheez pehle nazar nahi aati.”
- “make sure krna jo jo changes kro sath sath updating krna please git ko sath sath update kr dana main ko”
- “jojo prompt dan ahu is ko be feedback md ma save kr diakro please and us feedback ko be reverify krna tum be please”
- “aur featurs add krday hn na missign jo thay ?/”
- “feedback md kay saray prompt ko dhkna please reverify saray ko”
- “saare missing features complete add kr do fr” — use the 20-feature comparison as a gap list. Verify working behavior before changing a status.
- “please jo jo changes krty hn documentation be bnaya kro kay ay kia ha asay kia q kia kia ha sab what why then sab”
- “in changes kay lia alg md ho changes kay sanme say” — maintain [CHANGES.md](../../CHANGES.md) separately for every implementation batch.
- 2026-12-22: “اب میں نے دو اور ایشوز دیکھے ہیں، وہ یہ ہیں کہ موبائل اسکرین میں اوورلیپنگ ہوتی ہے، ڈیزائن نہیں صحیح ہوتا، اور ٹیکسٹ کٹ رہے ہوتے ہیں... اور اس کی پینڈنگ چینجز والی میں بھی کافی ساری چیزیں ابھی پڑی ہوئی ہیں، وہ ساری بھی ابھی ہم نے فیکس کرنی ہیں... Please sara check kro har chezzz koi feature remove na kr dana please” — Audit and fix all mobile overlapping, mobile design/contrast issues, text cutoffs, backend/CI/bundler/update bugs, and pending changes using GSD empirical verification while preserving every existing feature (zero feature removal).
- **Dec 23 owner prompt (v109):** “iska complete odit karo omni social ka is ka funnel wala section sai karo us ma bht saray issues han us ma proper funnel bna na ha aur uski user journey proper theek karo and how funnel baqio se kessa data aye ga ya sara bhi sai karo uska bad whatsapp wala feature ko bhi sai karo … DM aur comments ko side bar ma alag alag rtakhan ah … mobile ma overlaping ho rahi ha usko theek krna ha … front end ma user journey check karo aur UI UX ko better karo critical thinking se logical issues bhi fic karo” — Audit every section, build a proper funnel with data from the other pages, fix WhatsApp, separate Messages and Comments, and fix phone overlaps, duplicates and broken connections. Follow-up: use the live Git `main` code as the base.
- **Dec 23 owner prompts (v110):**
  - “please is ka complete plaform ka audit kro kia kia missing ha … manay aik plaform bnaya us manay qa kia to qa approve tha but us ma file upload ka button he ni tha … design easy ha easy for user ha please ya be krna”
  - “ma chat ahu kay tum koi simple qa perform kro … har chezz ka flow end to end check krna ha kay complete ha be kray ni”
  - “please mordern aur new libraay animation dhako … agr ksi jaga koi animation missign ho ya koi be chezz missing ho to hum to be add kr skain”
  - “i think draf ki jaga reply with ai can be a good move”
  - “Sites & Funnels kay is featur ma be qafi kuch missing ha please is ko be sai kro aur … hum new feature be add krain kaya ap kuch be comment kro to hum klo ko kuch chezz dm kain … posted post kay uper be ya laga sku aur new post krty time be”
  - “aik agent kay design ko check kray ga jo is ka kam is ko primunm bnana ha … spacing … roudness ya jo jo be ho skta ha”
  - “ksi be side bar par click krnay say asay bounce hotaha please is ko fix kro”
  - “anylics kay bar mujy ni achay lagay please is kosai kro”
  - “setting be sai kro in par click krnau say scroll ho kay jaga ya ma chat ahu kay jis apr click ho usi ki setting show ho please … setting ma be bohat he chezz missing ha”
  - “ma cahta hu kay workspce multi work space ka seen be ho gay pleas eis ko be implment kro”
  - “aur sab featurs sync ho please plform mujy broken ni lagay”
  - “ma is say drag krkay is ko uper nicahy be ni kr paraha hu (Today, Up next)”
  - “Write a post ab aik main issue dhk lo is ma proper featurs hn he ni manay media ider say uplaod krni ha … asay he issue hn plaform ma boaht jaga please fix all find all and fixx all”
  - “ads and compagin ma be seen hona chataia ha q kay funnel be ha … manay galti sauy remove kr dia tha please is ko be again aff kro”
  - “manay abi tak jo jo be kaha ha please say mi implmentation kro please kuch be miss ni ho make sure”
  - “Ads & Campaigns kay proper flow add ni … please do reseach har chexz dhako”
  - “Sites & Funnels kay be isi tra saray flow dha ko yhar chezzz ko impletemnt krnaha”
  - “platform kay design ko dha ko mostly areamma mujy issue ha … messay aur clutter be lag rha ha … ai slop be qafi jaga par ha”
  - “please is ko mobile app be be dhk lana”
  - “asi ainimation be plform ma add kro jis sa ya alive lagay”
  - “is ko collaps ka button missing ha (side bar)”
  - “Social Integration kay lia asay hum kr skty hn i think this is the easy way”
  - “ads kay phalay connection ho ga … learing kro alll about GHL … kia missing … add kro polish and fix kro”
  - “Analytics wala mara acha ha is ko change ni krna kcuha add krna ha to krdana”
  - “a design thora kharb hotah ajo is ko sai krdana (Posting activity)”
  - “Ye saara kaam complete karke main branch par live karna hai”
- **Dec 23 owner prompts (lost features):**
  - “Pehle A group”
  - “Please continue from where you stopped. Jahan ruke thay wahin se continue karo aur adhoora kaam poora karo.”
  - “please contniue and compelte” (Dec 24: the change of the main owner and the Install app button)
- **Dec 24 owner prompt (short texts), with two screenshots of the question about the main owner:**
  - “please aplease please agre ksi jaga asay anay va bohat azyda text kia hua to to please avoide kro pelasea and make sure kay asy issue sray plform ma ni ho please”
- **Dec 24 owner prompts (v112), with screenshots of Post to, Today and the folded side bar:**
  - “is ma multi account ni select kr parh ahu please is fix kro”
  - “thora issue ha kay spscing ka aur thora issue ha kay font ki heaidng subheading bold hoga ya ni thiora in consistent sa ha pleas ios ko be fix krn ah a”
  - “collaps ma side bar acha ni lagta pleas eis ko be sai kro p”
- **Dec 24 owner prompts (v113), with screenshots of Followers, Up next, the folded side bar and Analytics on a phone:**
  - “ya achay ni ha is ko redesign kro please”
  - “is ko thora easy achi spaing kay sath bnao please design sai ha thora adjsut kro is ko please”
  - “collaps ma is ka color bold kro aur is ka layout and designa nd style be change kro please”
  - “please fix this design issue as well”
  - “please collaps ka icon is kay ander ni bahir rakho pelase”
  - “pelase fix these type of design issue”
- **Dec 24 owner prompts (v114), with a screenshot of Write a post with three Instagram accounts:**
  - “please logicsal and flow dha ko jojo kis kis jaga say incmplete ha please is ko dha ko aur sai kro and please”
  - “is ka aik detrails audit kro”
  - “sab kay lia seprate seprate caption add krnay ka open he ni ha lay sab kay lia seprate seperate kam kr sku just like ghl manay ss be dia ha please vo be add kro”
- **Dec 25 owner prompts (v115):**
  - “please QA and audit kro”
  - “Haan, theek karo” (fix the critical and high findings)
  - “please is ka 20 circle qa kro and is ka qa kro har use ban kay kabi koi kabi koi please do and do it as marketer and dhako kay marketingma kon sa asa isssue jo log ko face hoo sktaha”
  - “user joureny ka be qa krna ha”
