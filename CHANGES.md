# OmniSocial changes

Use this file for implementation notes. [Owner prompts](docs/product/FEEDBACK.md) and [verification by request](docs/product/FEEDBACK-RECHECK.md) stay separate. Each entry describes what shipped to Git, why it matters, how to use it, and what still needs verification. Git publication alone does not confirm production deployment.

## Dec 29 — GSD v126 Settings and Today in line with the other pages

- **Settings**: every group of rows is in a white card, with one row layout in every tab. The menu has 13 lines instead of 20: pages that belong together share a line and stand as tabs on top (`PAIRS` in `settings-tabs.js`). No setting is gone, and every old address (`#settings/queue`) still opens its page.
- **Today**: the same look. With posts in the queue, "Up next" comes right after the numbers and the steps that are left stand beside it. Finished steps are not listed. Follow-up due and Outreach status show three brands, "See all" opens the rest.
- **Tests**: `backend/test/settings-today-layout.test.js`. Seen in the browser at 1366, 1000 and 390 px, light and dark.
- **Not tested**: a real phone, a screen reader, Settings with a real server login.

## Dec 28 — GSD v125 QA report on v124: the real faults fixed

- **How it was decided**: 369 findings of an outside report were checked against the code, the running app and the owner's decisions. Many repeat one theme, some are wrong, some go against a decision.
- **Server**: sign-in codes and refresh tokens work once, also with two servers. Webhooks, feeds, sign-in providers and link shorteners check the address they really connect to (`pinned-fetch.js`). The mail login is not sent without encryption; `SMTP_STARTTLS=0` allows it. Sign-in with a company account comes back only to this server's own address.
- **Two old addresses** (`/api/complete/team/invite`, `/team/role`) said "ok" without saving. They now answer 501 and name the right address.
- **App**: failed saves say so. The API tester keeps the sign-in for its own server. "Write a tweet" picks X. A server address must look like one. "250,50" is 250.50.
- **Website**: the thread tool cuts after sentences, spreadsheet cells that look like formulas are text, calendar files are right at 11 pm, old `/OmniSocial/` links work on Vercel (`vercel.json`), US spelling.
- **Help, Privacy and Terms** have the menu, the footer and the theme button of the 404 page.
- **Open from the report**: a consent screen for connected apps, stricter limits in the WhatsApp tool, the best-time table and small links on phones, the time zone on the Calendar, and a clean-up of the CSS.
- **WhatsApp tool**: switching chats fast no longer shows the wrong messages, and a sent message shows once.
- **Tests**: `backend/test/qa-report-v124.test.js`, the full backend suite and the gate.
- **Not tested**: real mail server, real sign-in providers, real webhooks, real WhatsApp, a real phone. The WhatsApp tool was type-checked, not run.

## Dec 28 — GSD v124 Live update-check fix, website SW trim, and Vercel sync

- **`update-check.js`**: On `controllerchange`, fetches `version.json` fresh instead of passing `"new"` (which fell back to the old `APP_VERSION` when busting HTTP caches). Unknown target versions now bust with `?omni-bust=<timestamp>`.
- **`website/website.js`**: Removed the unconditional `load + 1500ms` registration of `../sw.js` so visitors reading only the marketing website no longer download the 113-file app shell in the background (`audit #77`). Opening `index.html` still registers `sw.js` after load.
- **`website/index.html`**, **`website/pricing.html`**, **`website/changelog.html`**, **`sitemap.xml`**: Fixed the FAQ backup path (`Settings > Backup`), clarified pricing meta descriptions (`no limits today`, paid plans not charged yet), added separate changelog entries for PR #163 (v122), PR #164 (v123), and v124, and synced `dateModified` / `lastmod` to `2026-12-28`.
- **`.roo/memory-bank/`**: Caught up from `v108` to `v124`.
- **Deployment**: Redeploying Vercel (`omnisocial-three.vercel.app`, previously stuck on Dec 17) alongside GitHub Pages (`main`).
- **Still open**: Live backend (`SERVER_URL = ""`), root-host `robots.txt` (`404` at `asaddev42.github.io/robots.txt`), Analytics no-account note (`#38`), Backup SVG library restore (`#50`), films with old labels, Dependabot PR #155, and full `app.js` `innerHTML` scan + backend suite on Colab.

## Dec 27 — GSD v123 A new workspace starts empty

- **First visit**: no invented posts, people or numbers. Every page says what to do first. The project in Sites & Funnels that nobody made is gone too.
- **People who already use the app**: nothing is removed. "Empty this workspace" in Settings clears what it came with.
- **Fill this workspace** in Settings still puts a ready studio on every page, only when asked.
- **Comments** without comments use the full width.

## Dec 27 — GSD v122 The final audit, and sharing into the app

- **How it was found**: 40 roles looked at v121 one after the other. 81 findings: 1 blocker, 28 major, 52 minor.
- **Phone**: Messages was 862 px wide and the hashtag window was broken. Both fit now, also at 320 px. A photo or text can be shared into the app from the phone.
- **Queue and Calendar**: Approve stands in the row. Posting to several accounts by hand leads to the next one. A post in another time zone says so, and moving many posts no longer puts them on one minute.
- **Write a post**: a reload keeps the picture, the crop and the right time. Lines with a date that does not exist are reported.
- **Numbers**: reports count views where a platform gives no reach, on the page and in the e-mail. Growth is compared over the same days. An ad that sells more is not turned off for its cost per lead.
- **AI assistant**: it keeps the topic, answers how many people are in a funnel and who waits longest, and Ask AI brings the prompt along.
- **Data**: Clear all also removes the workspace name, Import brings it back.
- **Website**: dark mode stays, one violet, one answer about passwords, and a clear page without internet.
- **Open**: the server address, the limits in the price plans, films with old labels, robots.txt and Search Console, one form style for adding things, and loading only the page in use.
- **Not tested**: a real phone, and real posts, messages, comments, emails, WhatsApp and live numbers.

## Dec 27 — GSD v121 Write a post, Accounts, Settings, and the website

- **Write a post**: a photo can be cropped (Original, 4:5, 1:1, 1.91:1, 9:16) and the whole photo comes back. One platform card at a time on a phone. A saved post offers View and Undo.
- **Accounts and Sign in**: the form comes first. `SERVER_URL` in `app.js` is the one place for the server address; it is empty now, so the forms still ask for it.
- **Settings and Library**: the second half of the audit list.
- **Every section and control in one picture each**: 4,180 pictures looked at, 217 remarks, 158 put in (app and website).
- **Website**: arrows on every list box, a plan table with names that stay, readable films on phones, "Recommended" in place of "Most popular", links high enough for a thumb.
- **Open**: the server address, films with old labels, sharing into the app from a phone, one form style for adding things, and loading only the page in use.
- **Not tested**: a real phone, and real posts, messages, comments, emails, WhatsApp and live numbers.

## Dec 27 — GSD v120 Phone menus and the first audit fixes

- **How it was found**: 30 audits, then a second round that tried to disprove each finding. 529 findings, 505 real, 24 dropped. This version holds more than half of the fixes: 263 seen working, 16 changed but not seen on the page. The rest is not done yet.
- **Phone menus**: every three-dot menu, filter and small menu opens as a sheet at the bottom, on top of everything, full width. A tap outside, Escape or the X closes it, and that tap no longer presses a button below.
- **Writing on a phone**: the bar with "Add to queue" no longer lies over the text and the three dots while the keyboard is open. The tools stand in one row.
- **Workspaces**: a clear "Switch workspace" sheet from the top bar and from More.
- **No demo or sample labels**: the banner, the badges and the wording are gone from every page. The starter workspace is one invented studio. Private account names are gone from the code.
- **Queue, Calendar, Today**: 45 findings fixed. A post menu says which post it belongs to, the numbers on Today open their list.
- **Outreach, Contacts, Sites, Messages, Comments**: 91 findings fixed, among them mark as sent with undo, load new messages, export and notes.
- **WhatsApp, Analytics, Competitors, My team**: 59 findings fixed, among them clear words in place of developer terms, one reminder form, invites that can be accepted, and dates that can be picked.
- **Still open in this version**: Write a post, Accounts and Sign in, the second half of Settings, and part of the shared styles.
- **Not tested**: a real phone, and real posts, messages, comments, emails, WhatsApp and live numbers.

## Dec 25 — GSD v119 Website section by section, sign-in pages

- **Every section of all 14 website pages** was looked at and compared with work on Pinterest, Dribbble, Behance and Awwwards. Sections that looked like a template are drawn again: Features, Platforms, Pricing, Compare, Publishing, MCP, Roadmap, FAQ, Changelog and the four tools pages. Ideas were taken, no design was copied.
- **Films of the app** (`website/screens/*.mp4`, recorded in the app with sample data, no sound): calendar, writing, queue, follow-up, views, accounts, messages, competitors, analytics, assistant and the three tools. They run by themselves on screen, stop off screen (`film.js`) and stay still when the device asks for less movement. No pause buttons.
- **Home**: same page, polished. New parts: On your phone, Three free tools. "What works today" is now two lists, the sample week uses the full width.
- **Menu**: Product, Pricing, Compare, Resources, with an icon and a line for each page (`menu.js`, `menu-icons.svg`).
- **Search engines**: own title and description for each page, quick answers that are also in the page data, `llms.txt`, sitemap dates, prices in USD as shown.
- **FAQ**: the search field works. It had been hidden, because no script used it.
- **App**: pages stand in the middle of a wide screen. Sign in, create account, forgotten password and new password are pages of their own (`auth.js`, `auth.css`). They need an OmniSocial server.
- **Removed**: `features-workflows.js` and `.css`, no page used them.
- **Tests**: `backend/test/website-pages.test.js` (films, links, titles, questions, MCP tools).
- **Not checked**: the older browser scripts `scripts/qa_*.py` need Playwright, which is not on this computer. Some still look for the old pages.

## Dec 25 — GSD v118 Analytics opens after a refresh

- **Fixed**: Analytics stayed empty when it was the first page opened (a refresh or a link to `#analytics`), a fault of v117. `analytics-more.js` now loads after `app.js` and draws the page again.

## Dec 25 — GSD v117 More in Analytics

New file `analytics-more.js`. The design of the page is the same; four parts are added in it.

- **Goals**: followers, weekly reach, engagement rate and posts a month, with how far you are and, for followers, the day you reach it at this pace. Kept in `sm-prefs` of the workspace.
- **Interactions**: likes, comments, shares, saves and clicks of the period, against the period before.
- **What gets results**: format, hashtag and text length by average reach. A post is measured against its own account, so a big account does not decide the winner.
- **You and your competitors**: followers, growth and posts a week, from the numbers noted in Competitors.
- **What worked best** also ranks by likes, comments and shares.
- **Fixed**: the server sent the shares of a post and the app dropped them. They are kept now.
- **Reports**: interactions and formats are in the Client report and the text report. The CSV has two new columns, type and shares.
- **Not there**: age, gender and city of followers. No connection reads them yet, so nothing is shown.
- **Compared with**: Metricool, Sprout Social, Hootsuite and Socialinsider.

## Dec 25 — GSD v116 New website

- **Home (`website/index.html`, new `website/site.css`)**: written again. The calendar of the app stands large under one headline, the features are coloured panels with the real screens in them, and Ads and MCP have their own part. All 14 pages now share one header, footer and typeface (Geist, already in `vendor/design`).
- **Inner pages**: one coloured panel at the top, lists with lines in place of boxes in boxes, larger pictures, two columns on Platforms. Works in light and dark, on a computer and a phone.
- **Compared with**: Buffer, Later and Metricool, and the landing pages on Behance and Pinterest. Taken from them: large calm type, the product in the first screen, colour panels, original logos. No invented customers, numbers or quotes.
- **Paid plans**: Starter and Pro say "Ask about", because nothing is on sale yet.
- **Picture `website/screens/hero.webp`**: the calendar of this app with sample posts.

## Dec 25 — GSD v115 No double sending, safer edits, roles in the API

- **Posts (`backend/src/app.js`, `publish-delivery-receipts.js`, `channels/auto-publish.js`)**: a sync while a post was going out could send it a second time. Settings an app does not send are now left alone, and an empty value and no value count as the same.
- **Comment to DM and plugs (`automations-engine.js`, `plugs-engine.js`, `job-store.js`, new `delivery-errors.js`)**: when the platform gives no clear answer, the reply waits for a check by a person. Before, it was tried again and people could get the same reply several times.
- **Editing (`app.js`, `sync-records.js`)**: a post that changed while its editor was open keeps those changes, and a post that went out stays posted.
- **Restore (`app.js`)**: saving no longer needs room for a second copy of everything. If a backup does not fit, all lists stay as they were.
- **STOP (`contacts-crm.js`, `funnel-flow.js`)**: a person who wrote STOP in WhatsApp is not offered as a lead and gets no reminder.
- **API and AI apps (`public-api-v1.js`, `mcp-core.js`, `mcp-widgets.js`, `oauth-provider.js`)**: the roles of the app count here too. A key works only in its own workspace, only for its rights, and ends when its maker leaves the team. Personal posts of the maker stay reachable for their own key.
- **Platform tokens in `.env` (`native-engine.js`, `complete-routes.js`)**: they work only for the server owner. Set `OMNI_SUPERADMIN_EMAILS` to the owner's address and confirm that address, or these tokens stop working for the direct publish and WhatsApp routes.
- **MCP for ads (new `ads-mcp.js`, `backend/src/ads-mcp.js`, `mcp-places.js`)**: Ads & Campaigns has a tab MCP. Meta and TikTok connect to their official servers, Google, LinkedIn and others by address. The page shows what the platform offers for that login. See [Ads through MCP](docs/product/ADS-MCP.md).
- **Write a post (`omni-media.js`)**: one line says "Same text for all 9" with a switch "Post separately". Switched on, each account gets a tab with its picture, name and platform, and a dot when it has its own text. The tabs move with arrows, dragging or a swipe.
- **Cut-off rows (new `strips.js`)**: rows that do not fit can be dragged, have a thin scroll line and arrows, and fade at the edge.
- **Folded side bar (`sidebar.css`)**: no workspace and no Create post. The icons share the whole height, with no empty room.
- **Settings and colours (`settings-tabs.js`, `brand.js`, `workspaces.js`)**: the colour of a workspace changes the whole app, light and dark, and the main brand colour can do the same. A workspace colour chosen by hand stays. The default account from Posting is now used in Write a post. The brand editor is back after a reload. All platform logos are the original ones, Threads too.
- **Marketing work (`app.js`, `contacts-crm.js`, `campaigns-ai.js`, `team.js`)**: a plan copied from a sheet becomes one post per row, a post says which photo is missing, late posts are named, one phone number in two forms is one contact, a renamed account takes its history along, and a team post that got no answer is not made twice.
- **Server (`scheduler.js`, `app.js`, `enterprise-routes.js`, `oauth-login.js`)**: a post with several parts is not sent in half, a client's approval also covers options and parts, and an invite mail can only link to this app.
- **Look (`modules.css`)**: search fields are the same on every page, and the small line in a number card no longer crosses the number.
- **Speed (`app.js`)**: the due time of a post is worked out once. With 1500 posts the queue opens in about half a second instead of 6.6 seconds, and typing no longer lags.
- **Flow (`app.js`, `modules.css`, `demo-data.js`)**: Write a post puts the cursor in the text. After a login that started in Connect, the same platform opens again. A message with Undo survives a new step in a window. An approved client link says so and Approve is off. Buttons of empty pages stand in the middle, and Accounts shows no Demo note without accounts.
- **Website (`website/`, `help.html`)**: one price list everywhere (Free, Starter $15, Pro $39, Enterprise), 37 platforms everywhere, a working search on Platforms, new pictures of the present app, readable columns on Features, and the two missing help sections. The character counter knows all 37 as well.
- **First visit (`app.js`)**: the copy for offline use starts after the page has arrived, so nothing is loaded twice at once.
- **Plans on the server (`billing-live.js`)**: Starter $15 and Pro $39 with no limit on posts and seats, as on the pricing page. Billing stays off unless `OMNI_SAAS_BILLING=1`.
- Tests: `backend/test/audit-critical-high.test.js`, 19 checks; 17 of them fail on v114. Tested with a local server and invented platforms, not with live accounts. Also `backend/test/speed-and-website.test.js`.

## Dec 24 — GSD v114 Own text for every account, audit of all flows

- **Own text for every account (`app.js`, `omni-media.js`)**: with two or more accounts chosen, Write a post shows a tab for all accounts and one per account, also for several accounts of one platform. Text typed in a tab goes only to that account. Length, preview, drafts and Undo follow the account.
- **Posts and queue**: platform choices survive a sync, an import can be undone, Stop repeat also stops the copies, and a repeat is made for each account. The CSV holds the platform choices and the live link.
- **Messages, WhatsApp and Contacts**: STOP counts everywhere, in imported chats, new leads and Contacts too. Adding several people keeps tag, message and Undo. A person can belong to several funnels.
- **Ads and Sites**: Link in Bio shows only posts that are out. Deleting an online project offers Archive and saves its leads first. One person counts for one campaign, and entering the same day twice asks first.
- **Numbers**: a platform total is no longer added to its accounts. Follow-ups count the same in the list, side bar and bell.
- **Settings and backups**: saved website versions survive a restore, imported accounts apply at once, and clearing one part pauses sync so the data does not come back.
- **Server (`backend/`)**: a client can approve only the version they saw and sees its pictures. Two people editing one team post get a question instead of a silent overwrite. Buttons follow the role. Keys for AI apps can be made and revoked in Settings.
- Two new nullable columns: `share_links.shown_version` and `posts.live_url`.
- Tests: `caption-per-account` and six `audit-*` files in `backend/test`. Own text was checked in the browser at 1200 and 390 wide. Server flows were tested with a local test server, not on a live one.

## Dec 24 — GSD v113 Followers list, bold folded side bar, phone controls

- **Followers on Today (`app.js`, `page-extras.css`)**: the cards are now one list, biggest account first: name, line of the records, total, and change since the record before. The total of all accounts stands on top. Eight rows at most, then a link to Analytics.
- **Up next (`app.js`, `page-extras.css`)**: same design with more air. Dates read "Today 19:00" or "Wed 23 Dec 19:00".
- **Folded side bar (`sidebar.css`)**: a dark violet rail with round corners that stands free of the edge. White icons, the open page is a white tile, amber dots mark what waits. The button that opens the bar stands outside, beside the rail.
- **Analytics on phones (`page-extras.css`)**: the five periods share one track, the account has its own row, and the three buttons are equal. The link of a notice no longer sticks out of its card.
- **Phones 320 wide**: Library stays inside the screen, and the menu of a comment is no longer cut off.
- Tests: `backend/test/followers-list.test.js`. Checked in the browser at 1440, 1000, 390 and 320 wide; dark at 1440 and 1000.

## Dec 24 — GSD v112 Several accounts while editing, Today, folded side bar

- **Several accounts while editing (`app.js`, `omni-media.js`)**: with a saved post open, every tick in Post to replaced the one before. Now the open post keeps the first account and each other account gets a new post on save. The button says it: "Update and add 2 more". Select all, Clear and account groups work here too. Undo takes the new posts back.
- **Today (`page-extras.css`)**: headings have one weight (700), titles and values one (600), the rest is plain. Every section has 32 above its heading and 12 below, and both columns start on one line. Follower cards share one background, and their bars now show the real share of the growth; before, every bar was full.
- **Folded side bar (`sidebar.css`)**: one column of equal tiles, larger icons, and only Create post is filled. The open page is clearly tinted, also in the wide side bar, where an old rule hid the tint. In a low window the list now scrolls; before, its rows were squeezed to 15 high.
- Tests: `backend/test/edit-more-accounts.test.js`. Checked in the browser at 1440, 1280 and 390 wide, light and dark. Saving to a team server was tested with a stand-in server, not on a live one.

## Dec 24 — GSD v111 Short texts everywhere

The question about the main owner was five sentences long. The owner asked for no such text anywhere in the app.

- **Question windows (`app.js`, `app.css`)**: one short question in bold, and below it at most one short line in normal type. All 117 question windows of the app were read, and the long ones rewritten. A button says what it does ("Get data", "Import") instead of OK.
- **Pages**: hints, empty pages, notes and errors are at most 24 words long, most are under 20. The AI assistant answers in one or two sentences.
- **What stayed**: what is lost, what cannot be undone and who sees something is still said. Messages to clients, the instructions for AI models, the consent text of LinkedIn and the texts on published pages did not change.
- **Cancel is the first choice again** where a mistake costs work: Enter now closes such a question. The callers asked for this all along, but the window had lost it in `64a4794`.
- **It stays this way**: `scripts/long-texts.cjs` reads every text of the app, and `backend/test/short-texts.test.js` fails when a page text has more than 24 words or a question more than 22.

## Dec 24 — GSD v111 Lost features: main owner of a team, and Install app

Two small things from the list of lost features. The server already knew both sides of the first one; only the screen was missing.

### The main owner of a team can hand over
- **Where (`team.js`)**: My team, People, the menu of another owner, **Make main owner**. Only the main owner sees it. A person who is not an owner yet gets the role Owner first.
- A short question comes first: only the new main owner can give it back. When the team has direct accounts or BulkPublish, one more line says which posts stop.
- Both stay owners. The list shows **Main owner** when a team has more than one owner, and Activity says "now the main owner".
- "Change role" no longer appears for the main owner in the menu of a second owner. The server always refused it.

### Install app
- **Where (`settings-tabs.js`)**: Settings, Help and version, **Install the app**. The search in Settings finds it with "install", "home screen" or "phone".
- The button appears when the browser offers to install. Other browsers get the steps that work there: iPhone and iPad, Safari on a Mac, or the menu of the browser.
- On an iPhone, an iPad and in Safari on a Mac the installed app starts empty, because it keeps its own data. The text says so and leads to Backup.
- It says "installed" only after the browser has confirmed it.
- The small install bar that Chrome can show by itself on Android no longer appears. This button takes its place, as in the old app.

### Verification
- `backend/test/main-owner-app.test.js` and `backend/test/install-app-setting.test.js`: eleven tests. The first six use the real server code in memory, and one of them runs the real scheduler before and after the change.
- Backend suite with the server work of `main` (`5db017a`) merged in: 1227 tests, 1227 pass. Workflow gate 7 of 7.
- Browser: My team and Settings on phone and desktop, in light and dark, with a temporary local server and made-up people. New controls are at least 44 px high on a phone.
- Not tried: a real installation (the offer of the browser was made by hand in the test), a real iPhone or Mac, and the hosted server.
- No change to the database, the API or `index.html`.

## Dec 24 — Ready to put the server online
- **`render.yaml`, `docs/SERVER-ONLINE.md`**: one page on Render with every setting filled in and the secrets made there.
- **`Dockerfile`**: uploaded photos and videos are now kept on the disk. Before, they were inside the container and every new deploy lost them.
- **`backend/src/start-container.js`**: takes over a disk that belongs to root, drops root before the server starts, and learns the public address from the host.
- **`backend/src/registration.js`**: `ALLOW_REGISTRATION=first` lets only the first person create an account. The company sign-in now follows the same setting; before, it ignored `false`, `no` and `off`.
- **Still open**: no server is online yet. The owner has to open the hosting account.

## Dec 23 — GSD v110 Complete platform: every task from start to finish

### Write a post takes photos and videos
- **`omni-media.js`, `composer-media.js`, `post-parts.js`**: add files from the computer, by drop, by paste or from the library; order, replace, describe or remove them. They stay with the post after a reload. Before, only a web link could be added.
- **How to use**: Write a post, Add photo or video.

### Comment to DM on new and posted posts
- **`comment-dm.js`, `comment-dm-inbox.js`, `backend/src/comment-dm.js`, `backend/src/meta-post-link.js`**: choose words, a message and a link. Turn it on while writing, or later from the post in Queue. Comments lists who is waiting for the message.
- Without a server you copy and send each message yourself. With a server and an approved Meta account the server sends it once for each person and post.

### Several workspaces
- **`workspaces.js`, `workspaces.css`**: one workspace for each brand or client, switched at the top of the side bar. Posts, messages, contacts, funnels, library, settings and files stay apart. Existing data is the first workspace.
- Each workspace signs in to the server on its own, so each client needs its own email. A backup holds one workspace.

### Settings opens one tab at a time
- **`settings-tabs.js`**: no scrolling to a section; each tab has its own address and works with Back. New: time and dates, new posts, queue times for each weekday, AI replies, privacy and data, shortcuts.

### Sites & Funnels
- **`sites-funnels.js`, `funnel-flow.js`, `funnel-templates.js`, `backend/src/funnel-pages.js`**: start from a template or a goal; pictures, forms, look, privacy page, versions, A/B, copy and undo. With a server a funnel can be online there, with its visits and leads. Without one it is exported as files.

### Ads & Campaigns
- **`campaigns-ai.js`, `ad-accounts.js`**: the page is back after it was removed by mistake. First connect an ad account (Meta, Google, TikTok, LinkedIn), then plan, approve the budget, link a funnel, add results and see the cost for each lead.
- The app never switches an ad on and never raises a budget. A campaign it creates is paused.

### Posts go out by themselves
- **`backend/src/channels/auto-publish.js`, `docs/AUTOPOST.md`**: a Ready post of a connected account is sent with its photos and videos. A slow video is waited for, a limit is tried again later, and nothing is sent twice. Queue says who sends each post and what is missing.
- The server needs a public https address for photos and videos. Until TikTok and Pinterest approve the app, their posts are visible only to the owner of the account.

### The same data on every device
- **`sync-records.js`, `backend/src/sync-records.js`, `docs/SYNC.md`**: after signing in, contacts, funnels, campaigns, chats, settings and the rest travel by themselves. Changes from two devices are joined field by field. What could not be joined is listed in Settings, Server login. Passwords and keys never travel.

### Topics, client approval and best time
- **`topics.js`, `topics.css`**: a topic holds posts, accounts, days and times, and fills the queue 14 days ahead while the app is open. Up to five texts for one post, stop at the end or start again. Queue, Topics.
- **`client-approval.js`, `backend/src/share-sets.js`**: one link for many posts. The client approves or asks for a change without a login, with an optional password. An approved post with a date is ready; an account that posts by itself then sends it.
- **Best time** uses the results of that account. Without enough results it says that it is a general estimate.

### Ads: posts, people and lead forms
- **`ad-extras.js`, `ad-extras.css`**: run a posted post as an ad, lists of people who agreed to ads, questions for a form inside the ad platform, leads from a CSV file, and own templates. Lists and forms are carried to the platform by hand.

### Pages: popup, bar, quiz and payment
- **`page-extras.js`, `page-extras.css`**: a popup, a bar at the top or bottom, a form with one question at a time, a quiz with results, where a price plan is paid, and saved blocks.

### Repeats and queue times
- A repeating post can have a last day, and the repeat of one post can be stopped. **Settings, Queue times** can hold own times for one account.

### Links, brand, reviews and e-mail
- **`links.js`, `qr.js`**: short links that count presses, QR codes, saved words and news feeds in the Library.
- **`brand.js`, `reviews.js`**: name, logo, colours, fonts and tone in one place, used by pages, AI and review links. Ask for reviews and answer them under Contacts.
- **`mail-settings.js`, `backend/src/mail*`**: notices and a report by e-mail, when the server has a mail account.

### Other pages completed
- **Today and Queue**: posts move up and down by mouse, touch and keyboard. The look of Today is unchanged.
- **WhatsApp**: Reply with AI in place of Draft; add chats by number, from Contacts or from an export; files, labels, reminders, keyword replies with a test box.
- **Outreach, Contacts, Messages, Comments, Library, Competitors, the assistant and the bell**: missing steps added, with Undo and empty states.
- **Accounts and Connect**: each platform says what it needs first and shows its real answer afterwards. 34 of 37 platforms were refused before, because the app sent a name the server did not know.
- **Analytics**: bars redrawn, a clear legend, one Export menu.

- **Comments** are grouped by post. **My team** has roles, work lists and approvals. **Phone**: each page has its own layout, with a More sheet.

### Look and movement
- **`premium.css`, `modules.css`**: one spacing, corner, card and tab style; calm movement; the side bar no longer jumps when pressed.
- **`motion.js`, `alive.js`, `motion.css`**: small movements for the bell, icons, saved and sent moments, numbers and charts, with GSAP. Settings, Look lowers or stops all of it.

### Verification
- Server tests: 1,212 of 1,212 pass on Node 22 and on Node 26, after every part was joined.
- GitHub's own run on Node 22 and 24 found a fault after the first push of v110: a second sync of a post without Comment to DM ended in a server error, and on Node 26 it removed the kept text of a rule that was off. Fixed in `backend/src/app.js`, with a test. The hosted package check also asked for a list that `sw.js` no longer has.
- Pages: all 19 open signed in. Two devices joined with a test server: 7 of 7 and 4 of 4 steps, with repeats, times of one account, topics and saved blocks.
- Flows pressed through in a real browser at 390 and 1440: Write a post, Queue, Calendar, drag, Topics, Library, WhatsApp, Contacts, Ads, Sites, Settings, Competitors, Analytics and Back. A funnel was published to a test server, a visitor finished its quiz and the lead arrived once.
- Text running out of its box: every page scanned at 390, 768, 1024 and 1440. What it still lists are long names that end in "…" and menus lying open over a list.
- HTML and script put into names, messages, files and AI answers never ran on any page.
- Known small thing: deleting a file and pressing Undo at once can write one harmless line in the browser console.

### Known limits
- Posting, results and ads on real platforms need a developer app, its approval and keys for each platform. None of that was tried with a real account.
- Each workspace signs in with its own e-mail address. A backup holds one workspace.
- E-mail was tried only against a test mail server. No real phone was used.

## Dec 23 — GSD v110 Lost features, group A: team decisions

Commit `64a4794` (Dec 19) removed these by accident. The server still had them. Connecting accounts and the list in the browser were already back in v110; this adds the rest.

### Team approval in the Queue
- **Where (`team-approval.js`, `team-approval.css`)**: a team post that is In review has a **Review** button in the Queue. It opens the whole caption, the first comment and the media link, with what the team says.
- Owners and admins approve, or ask for changes with a short note that shows on the post. Editors give an opinion. Viewers only look.
- If the post changed after it was opened, nothing is approved and the new version is shown. A missing account, date or time is asked for first, and a time that has passed needs a yes.
- **Two approvals**: My team has a rule, "Two people must approve every post". An owner turns it on. Ready then opens after two people other than the author agree, and "Return to review" clears the approvals.

### Did this post go out?
- **Where (`delivery-check.js`)**: when a platform gives no clear answer, the post is held. The Queue says so on the post and in Publishing status, with **Check delivery** in place of Requeue.
- The bell says "check if it went out" for such a post, never "was not published".
- Look at the account, then record that the post is there (it becomes Posted, with its link) or that it is not (you can then press Requeue). Recording sends nothing.

### Do not contact, on every device
- **Where (`outreach-stops.js`)**: the list in Brand outreach is saved with the sign-in as well as in the browser. Both lists are joined, so a stop on one device counts on all. A brand leaves the list only after "Allow again". Without a server the list works as before.

### Server
- A post that was returned to review could not be edited any more: the server refused the entry it had written in the history itself. Fixed in `backend/src/app.js`. The hosted server needs this version before the two-approvals rule is used.

### Verification
- `backend/test/team-decisions.test.js`: ten tests run the real screens' code against the real server code in memory, as owner, admin, two editors, viewer and an outsider.
- Backend suite with v110 part 5 merged in: 1002 of 1003 tests pass. The one that fails (`cycle16.test.js`) looks for an exact line in `omni-media.js` and fails on v110 without this change too.
- Browser: Queue, both dialogs, My team and Brand outreach on phone and desktop, in light and dark, on a temporary local server with made-up people.
- No real platform, brand or team member was contacted.

## Dec 23 — GSD v110 Lost features, daily tools: last day of a repeat, times for one account

The rest of the list was checked against v110. Most of it is back. These two were still missing, and one fault turned up on the way.

### A repeat can end by itself
- **Where (`app.js`, `omni-media.js`, `index.html`)**: Write a post, Type, team and repeat. Under Repeat there is now **Last day (optional)**, and a line that says how many copies still fit. Queue shows "Repeats every 7 days until Wed 20 Jan 2027".
- A copy may fall on the last day. After it no copy is made, and the app says that this was the last repeat.
- **Stop repeating** is in the menu of each repeating post, with Undo. Before, only "Stop all series" existed, and for a team post it changed this browser only, so the server brought the repeat back.
- A repeating team post that you mark as posted by hand now gives the team its next draft. Before, nothing followed.
- CSV files can have a `recycle_until` column.

### An account can have its own queue times
- **Where (`settings-tabs.js`, `app.js`)**: Settings, Queue times, **Times for**. Choose an account and turn on "Own times for this account". They start as a copy of the general times and can differ by weekday.
- Next free time in Write a post, Queue, the Calendar and the assistant uses the times of the account of that post. A new account name keeps its times. A new workspace does not take them from another client.

### Personal posts save online again
- The server refuses the whole list when one personal post has a last day, or a YouTube title from the old title field, that the app does not send back. The old title was tried on the app before this change: after that nothing personal was saved on the server any more.
- **Where (`app.js`, `sync-records.js`)**: both are now read, shown and sent back. An old title appears in the Title field of the post. A browser that never got them loads the server's posts first, so nothing is overwritten.

### Verification
- `backend/test/repeat-end-app.test.js` and `backend/test/account-queue-times.test.js`: twenty-one tests with the real app code, four of them against the real server code in memory.
- Backend suite with v110 part 39 merged in: 1212 tests, 1212 pass. The speed test in `phase2-agentic-trust.test.js` ran after the others: on a busy computer it can go just over its 50 ms limit (50.85 ms in one earlier run). Workflow gate 7 of 7.
- Browser: Write a post, Queue and Settings on phone and desktop, in light and dark, and a sign-in to a temporary local server with made-up people.
- Not tried: a real platform, the hosted server, or a real old YouTube title of the owner.

## Dec 23 — GSD v109 Full audit: funnel, WhatsApp, connections and layout

### Sites & Funnels follows a person from source to customer
**Why and where**
The section was a page editor. It did not say where people came from, who had joined, or what to do next, and nothing from the other pages reached it.
- **Flow (`funnel-flow.js`, `funnel-flow.css`)**: the section opens on a map with people coming in, the steps they see, and the stage each lead reached. The first problem that stops leads shows on top with a button that fixes it.
- **People from other pages (`contacts-crm.js`)**: pick people from Messages, Comments, WhatsApp or Outreach and add them to a funnel. They appear once in Contacts with their source. Undo is available, and people who opted out are left out.
- **Share links**: each place gets its own link with a source tag. The tag stays through the steps and comes back with the lead.
- **Form leads**: the exported page posts to your form service. Import its CSV and each lead joins the right funnel.
- **How to use**: open Sites & Funnels, fix the top message, share the links under Flow, then import leads or add people.

### WhatsApp controls do something real
- **Automation and Tools (`walkthrough-2026-12-21.js`, `whatsapp-inbox.js`)**: written replies, keyword rules that add people to Contacts, follow-up reminders in the bell, a chat link, broadcast numbers and a business profile. Switches that changed nothing are gone and old entries were moved over.
- Chats save to Contacts, and the menu count matches the unread chats.

### Pages agree on what is connected
- **Signed-in pages were broken**: commit `64a4794` (Dec 19) dropped shared session functions from `app.js`. Public YouTube comments stopped working after sign-in, and WhatsApp and Meta pages could not say why a request failed. The functions are back, with a guard that drops an answer meant for a previous account.
- Server errors show in English. A second tap on delete or status no longer runs twice.
- Accounts, Connect and Write a post read the same connection state. The demo says it is a demo.

### Layout, duplicates and settings
- Messages and Comments are separate in the sidebar, the More sheet and the bell, each with its own count.
- The desktop sidebar scrolled away on long pages. It now stays in view.
- Fixed covered controls, cut text and uneven columns from 360 to 1440 pixels in light and dark.
- My team uses your own brands, and the brand in use picks the account in Write a post. Bell choices in Settings work. The profile circle no longer shows fixed initials.
- Backup and Clear include the new data.
- **Today**: its content is unchanged. The shared phone header is about 24 pixels shorter.

### Verification
- Backend suite: 911 of 929 tests pass. Untouched `main` fails 19 of its tests; no new test fails.
- Browser: 18 pages at 360, 390, 768, 1024 and 1440 pixels, with dark at 390, plus the funnel, WhatsApp, brands, settings and ZIP export flows. No page overflow and no page errors.
- Sign-in was tested on a temporary local server with a test account. No real platform, message or form service was contacted.
- `workflow-gate.mjs --ci`, the carousel smoke test and the mobile bundle pass.

### Known limits
- Commit `64a4794` cut `app.js` from 14,758 to 4,829 lines. Only the parts that broke pages in use are back. Most of the 18 failing tests describe the rest.
- 126 scripts in `scripts/qa_*.py` look for an entry screen the app no longer has. They were not run.
- Visits and clicks are not counted, because an exported page has nothing that measures them.

## Dec 23 — GSD v108 Unslop WhatsApp 4-Tab Single-Page Hub & Global P0 Design Fixes

### Complete WhatsApp workspace redesign (zero feature removal, zero overlap, zero AI slop)
**Why and where**
The prior `#s-whatsapp` page stacked five disconnected sections vertically (~2,188px desktop / ~3,209px mobile) with three duplicate headings, four overlapping `<details>`/input geometries, raw unformatted contact rows, full-width flat messages instead of left/right bubbles, buried `Internal note` and `Saved replies` accordions, and zero chats visible above `#bottomnav` on mobile.
- **4-Tab Single-Page Hub (`walkthrough-2026-12-21.js`, `walkthrough-2026-12-21.css`)**: Organized every WhatsApp feature onto one calm, manageable screen with four tabs (`Chats`, `Automation`, `Tools & Profile`, `Setup`), reparenting live DOM nodes without removing any ID, listener, or backend hook:
  - **Chats**: Master-Detail split workspace on Desktop (`h = 765px`, all 6 conversations visible beside the active thread) and native list → full-screen thread drill-down on Mobile & `html.phone-shell` (4 chats visible above `#bottomnav`; open thread hides outer chrome so the sticky composer sits cleanly above `#bottomnav`).
  - **Automation**: Balanced 2×2 card grid combining Automation rule preview/drafts, Agent preferences (`#wa-agent`, `#wa-limit`, `#wa-welcome`, `#wa-away`), Quick automations toggles, and Custom logic & CRM rules (with persisted list + remove).
  - **Tools & Profile**: Schedule message & labels (with persisted scheduled list + remove) and Business profile editor with live preview card.
  - **Setup**: Meta Cloud API / Phone connection guidance, Companion service URL reachability checker (`#wa-companion`), setup steps, and Manual inbox link.
- **WhatsApp Chat Ergonomics (`whatsapp-inbox.js`)**: Upgraded conversation rows with circular initials avatars, timestamps, 1-line last-message previews, and semantic status chips (`unread`, `Assigned`, `Takeover`, `24h closed`, `Resolved`); upgraded message timeline to true left/right bubbles (`.wa-msg-in` / `.wa-msg-out`) + centered amber internal whisper notes + auto-scroll; added visible header controls (`Take over`, `Resolve`, `Assign & more`) and an inline sticky composer tab strip (`Reply` · `Internal note` · `Saved replies`) with Enter-to-send and auto-return to Reply when inserting a snippet.

### Global P0 Design Audit Fixes (`design-tokens.css`, `walkthrough-2026-12-21.css`, `walkthrough-2026-12-21.js`)
- **Flush Mobile `#bottomnav` Safe-Area Dock**: Eliminated scrolled text bleeding underneath the floating bottom navigation bar across all 18 mobile screens (`bnGap = 0`).
- **100% WCAG AA Contrast Pass Across All 18 Screens (Light & Dark)**: Aligned `:root[data-theme=light]` `--color-accent` to OmniSocial Violet (`#6d28d9`), introduced `--wt-violet-solid: #7c3aed` (`5.7:1`) in Dark Mode, fixed Analytics `.ad-hm.lv4` & Competitors `.comp-add-plus` dark contrast (`1.85:1 → 5.7:1`), darkened light `.ghost.danger` to `#b91c1c` (`6.0:1`), and Composer `.pv-avatar` to `#c1255b` (`5.5:1`).
- **My Team Subtitle Fix**: Inserted `#wt-team` after `.sub` instead of `.pagetitle` so the page subtitle is no longer orphaned below the workspace cards.
- **Release Lockstep (`v108`)**: Bumped `version.json`, `update-check.js`, `sw.js`, `index.html` (`?v=108`), `docs/product/diagrams/technical-architecture.drawio`, and `FORCED-UPDATE.md`.

### Verification
- Ralph Loop (2 empirical Headless Chromium iterations) across Desktop `1440×900` Light/Dark, Mobile `390×844` Light/Dark, `360×800`, and `html.phone-shell` (`980×1700`) × all 4 WhatsApp tabs + open thread + interactive Saved Reply insert / Send reply / Internal note / Schedule message / Custom rule flows: **`0` overlaps, `0` horizontal overflow, `0` clips, `0` `<44px` mobile targets, `0px` bottom-nav gap, `100%` composer-above-nav (`dockOk=true`)**.
- Full 18-screen Light/Dark overall design audit re-run: **`0` contrast failures across all 18 screens on Desktop and Mobile**.
- New `backend/test/whatsapp-unslop-v108.test.js` + `inbox-comments-ux-v107.test.js` + `workflow-gate.mjs --ci` (`7/7`) + `mobile/bundle.mjs` + carousel smoke + WhatsApp & security backend suites all passing.

## Dec 23 — GSD v107 Messages (DM) & Comments UX revamp (Master-Detail Desktop + Native Mobile Drill-Down)

### Industry-standard DM & Comments ergonomics (zero brand drift, zero feature removal, separate sidebar tabs preserved)
**Why and where**
Live baseline Headless Chromium diagnostics across Desktop (`1440×900` Light/Dark) and Mobile (`360×800`, `390×844` Light/Dark, `html.phone-shell`) showed that Messages (`#s-inbox`) and Comments (`#s-comments`) suffered from: (1) heavy setup/log blocks pushing the first message down to `y = 471px` on Desktop and `572–616px` on Mobile (slicing the first comment behind `#bottomnav`); (2) no Master-Detail split view on Desktop (opening a thread erased the list and forced Back-button ping-pong); (3) mobile open threads keeping outer headers/rails above the chat so the reply composer fell off-screen behind `#bottomnav`; (4) no visible Send button beside the reply box; (5) a competing `.wt-cardwrap` overlay in `walkthrough-2026-12-21.js` causing duplicate reaction labels, misplaced timestamps, and `localStorage` vs in-memory state desync; (6) `meta-inbox.js` failing to restore the `Facebook and Instagram messages` panel when returning from Comments; and (7) squashed 8px desktop sidebar `.count.alert` badges.
- **Separate Sidebar Tabs Preserved**: `Messages` (`#s-inbox`) and `Comments` (`#s-comments`) remain completely distinct sidebar destinations and screens.
- **Desktop Master-Detail Split Workspace (`app.js`, `walkthrough-2026-12-21.css`)**: Replaced the double-sidebar vertical rail with a sleek horizontal channel filter strip (`All`, `Instagram`, `Facebook Page`, `LinkedIn`, `YouTube`, `TikTok`, `X`) unlocking a side-by-side 2-pane split view: independently scrollable scannable conversation list on the left (`310–375px`) with corner platform badges on avatars, active violet highlight, unread dot, and right-aligned timestamps; active thread pane on the right with sticky header, full-width `POST` context banner (Comments), full sender history timeline, inline quick reactions, quick-reply chips, visible violet `Send` button (`Enter` to send / `Shift+Enter` newline), `Copy for DM` helper (Comments), and `Mark done / Unread / Delete` controls.
- **Mobile Focused Thread Drill-Down (`< 960px` & `html.phone-shell`)**: Compact page header + horizontal channel pills + secondary connected-sources dock below the workspace bring conversations cleanly above the fold (`>= 3` full threads visible above `#bottomnav`). Tapping any conversation opens a focused full-screen thread view (`data-thread-open="true"`) with `← Back` (`Escape` supported), `>= 44px` touch targets, and the sticky reply composer + violet `Send` button + footer sitting cleanly ABOVE `#bottomnav`.
- **Single Source of Truth & Bug Fixes (`app.js`, `meta-inbox.js`, `walkthrough-2026-12-21.js`)**: Retired the duplicate `.wt-cardwrap` / `quickActions()` overlay so all DM quick emoji reactions, Comment platform-native reactions, replies, statuses, and account changes persist through `app.js` + `sm-inbox` with zero desync. Fixed `meta-inbox.js` so `Facebook and Instagram messages` reliably docks into `#inbox-sources` whenever returning from Comments, and fixed `#nav button .count.alert` pill height so sidebar unread counters render cleanly.
- **Release Lockstep (`v107`)**: Bumped `version.json`, `update-check.js`, `sw.js`, `index.html` (`?v=107`), `docs/product/diagrams/technical-architecture.drawio`, and `FORCED-UPDATE.md`, and recorded architectural decisions in `.roo/memory-bank/`.

### Verification
- Ralph Loop (3 empirical Headless Chromium iterations) across Desktop `1440×900` Light/Dark, Mobile `390×844` Light/Dark, `360×800` Light, and `html.phone-shell` (`980×1700`) for both `#s-inbox` and `#s-comments` (List + Thread + Interactive Reply/Reaction/Reload persistence): **`0` horizontal overflow, `0` row overlaps, `0` right-edge clips, `0` `<44px` mobile targets, `0` text cutoffs, composer & footer cleanly above `#bottomnav` on every mobile & phone-shell viewport, and `100%` reply/reaction persistence across reload**.
- Full 18-screen mobile non-regression audit (`0` console/CSP errors, `0` dark-mode contrast issues, `0` regressions on any other screen) + new `backend/test/inbox-comments-ux-v107.test.js` + `node scripts/workflow-gate.mjs --ci` (`7/7` PASS) + `node mobile/bundle.mjs` + backend contract suites.

## Dec 22 — GSD v106 full mobile overhaul, dark-mode contrast, backend security hardening, CI & pending feature fixes

### Mobile layout, overlapping & text-cutoff fixes (zero feature removal)
**Why and where**
Empirical headless Chromium audits across `320×568`, `360×800`, `390×844` (Light & Dark), Android Desktop-Site portrait (`html.phone-shell` `980×1700`), `768×1024`, and `1440×900` surfaced real visual overlaps, clipped text, a 700px blank gap on mobile Messages, and 175 dark-mode contrast failures on walkthrough cards/buttons.
- **Messages & Comments (`walkthrough-2026-12-21.css`, `walkthrough-2026-12-21.js`)**: Switched mobile & `phone-shell` to full-width single-column layout with a sleek horizontal scrollable platform pill bar (eliminating the 700px blank gap, squeezed 220px cards, and truncated `All pl...`/`Instag...` names). Removed `-webkit-line-clamp: 2` text cutoffs, hid closed `.wt-react-pop` with `visibility: hidden` and positioned it cleanly above the card, re-attached the desktop rail toggle on re-renders, and replaced the per-card `document` `pointerdown` listener leak with one delegated listener.
- **Dashboard KPI cards, Composer, Date picker & 768px Header**: Converted `#dash-stats > div` to a 2-column internal grid so ring/badge overlays never collide with big KPI numbers; stopped `.composer-actions` from floating sticky over `textarea#p-text` on phones; moved `.dp-open` beside `<input type="date">` as a 44×44px button; fixed `.topbar` / `#cmd-open` collision with `#notif-btn` at `768px–1024px`; fixed Competitors card overflow at `768px`; raised mobile controls (`iconbtn`, `summary`, `.wa-triage-btn`, `#crm-view-*`, `#wa-template-select`, action buttons) to >=44px touch targets.
- **Dark Mode & Persistence**: Added full `[data-theme="dark"]` surface/text/border tokens across all walkthrough cards, buttons, bubbles, and platform pills (dark-mode low-contrast count dropped from `175` to `0`), fixed Queue active chip counter contrast, persisted Inbox/Comments quick replies & emoji reactions to `sm-inbox`, persisted WhatsApp Tools (`wt-wa-tools-v1` + `sm-contacts`) and Settings Profile/Notifications/Agent-MCP toggles (`wt-settings-v1`), and reduced loader splash delay to 650ms with click-to-dismiss.

### Backend security, async safety, CI identity, bundler & forced-update fixes
- **`/api/complete` hardening (`backend/src/app.js`, `backend/src/complete-routes.js`)**: Passed SQLite `db` into `completeRouter` (eliminating fallback to shared unlocked JSON), enforced strict per-workspace / per-user (`user:<id>`) tenant isolation across `/approvals/:id*`, `/whatsapp/*`, and `/reports/dispatch-due` (eliminating global `wa:default:*` and cross-tenant IDOR), mounted public fail-closed `GET/POST /api/complete/whatsapp/webhook` (503 when `WHATSAPP_APP_SECRET`/`META_APP_SECRET` is unset) and rate-limited `POST /api/complete/approvals/:id/share-decide` outside `requireAuth`, verified stored approvals server-side on `POST /publish-now`, blocked arbitrary client-supplied schedule/approver email relay, and wrapped all 16 async routes in `complete-routes.js` plus 3 async routes in `public-api-v1.js` with `asyncRoute`.
- **SSRF & timing safety (`backend/src/native-engine.js`, `backend/src/whatsapp-automation.js`)**: Reused `validatePublicHttpsUrl` + `verifyPublicDnsHost` + `redirect: "error"` on `native-engine.js` outbound calls; added `timingSafeEqual` on `verifyWebhook` and URL validation + `AbortSignal.timeout` + `redirect: "error"` on `createQrClient`.
- **CI, Mobile Bundler & Update Gate (`manifest.webmanifest`, `mobile/bundle.mjs`, `update-check.js`, `sw.js`, `version.json`, `index.html`, `docs/product/diagrams/technical-architecture.drawio`, `FORCED-UPDATE.md`)**: Restored frozen `icon-192.png`/`icon-512.png` in `manifest.webmanifest`, fixed `mobile/bundle.mjs` (`WEBSITE_PROOF` crash + `?v=` query stripping + wordmarks/favicons/`version.json`), replaced hardcoded `?v=101` busting in `update-check.js` with dynamic target-version busting across all shell assets, added approved wordmarks/favicons to `sw.js` `SHELL`, and bumped all lockstep release files to `v106`.

### Restored pending features & website honesty (`app.js`, `website/index.html`)
- Restored `analyticsMetrics` + `analyticsRollup` + `analyticsPriorPeriod` (eliminating bare-`@` double-counting), `window.recordBackupBaseline` / `window.recordBackupBaselineKey`, full Calendar controls (platform/status filters, Best times overlay, RFC 5545 `Export .ics`, undated-draft dock with drag-and-drop & `Next slot`, UTC civil-date weekday), `manualYoutubeFields` / `copySelection` manual copy formatting, full-inventory `renderMediaLinks(q)` search, multi-timezone `queueDateLabel`, and manual-platform connect guard (`Facebook Group`, `Snapchat`, `Medium`).
- Replaced the stale "Meta ads — Connector exists" claim in `website/index.html` `#agents` with honest local/backend-pending workflow status and added Schema.org free-tier `Offer`.

### Verification & boundaries
- Headless Chromium empirical audit across 8 viewport/theme configs (`320`, `360`, `390` Light & Dark, `phone-shell`, `768`, `1440` Light & Dark) × 18 screens: **`0` overlaps, `0` edge overflows, `0` mobile text cutoffs, `0` dark-mode contrast failures, `0` console/CSP errors** (screenshots visually inspected).
- `node scripts/workflow-gate.mjs --ci`: **`7/7` PASS** (including `qa_approved_identity.py`, `index.html = 67,755 / 70,000` LF bytes, `310/310` OpenSpec strict); `node mobile/bundle.mjs`: **49 shell assets staged**; `npm run smoke:carousel-release --prefix backend`: **PASS**; `whatsapp-tool`: **0 TS errors, `247/247` Vitest**; `backend`: **+18 passing tests** (new `gsd-security-hardening.test.js` 5/5 + 13 restored contract suites including `gis-qa-integrity`, `model-qa`, `frontend-regression`, `manual-copy-contract`, `cycle6/14/15/22/37`). Live hosted deployment, third-party OAuth/SMTP/Meta credentials, and physical iOS/Android hardware remain separate staging/production gates.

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
