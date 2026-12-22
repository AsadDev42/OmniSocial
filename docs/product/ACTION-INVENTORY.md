# OmniSocial Action Inventory, Information Architecture & No-Repeat Audit

**Audit date:** 2026-12-15  
**Scope:** Chunk 1 static inventory of all 10 frontend files (`index.html`, `app.js`, `workspace.js`, `shell-chrome.js`, `composer-media.js`, `whatsapp-inbox.js`, `contacts-crm.js`, `competitors.js`, `sites-funnels.js`, `campaigns-ai.js`) against OmniSocial's No-Repeat Rule (*every action has one home; other screens may link to that home, never clone the control*), updated navigation spine, Connect-First lock model, and state transition locks.  
**Rule:** Everything below distinguishes **current disk state** (exact `file:line` citations) from **target revamp work** assigned to Chunks 4–14. Zero application code was edited in Chunk 1.

---

**Dec 16 navigation change (V-15, partial):** The inventory below is the Dec 15 baseline. Manual DM/comment actions now live only in `#inbox`. Desktop Conversations, mobile More, search, Outreach and WhatsApp link to that one destination. Outreach owns brand follow-ups; WhatsApp retains its separate sign-in and conversation controls. This separation is not a live unified inbox. [Verification](QA.md#manual-inbox-navigation).

**Dec 16 Team change:** Local role labels are for reference, not membership. Change the label only in Team → Local assignees → Edit → Save. The previous duplicate inline selector and its “now has the Admin role” confirmation are gone. Signed-out navigation counts local assignees; signed-in navigation counts active workspace members, never pending invitations. Workspace invitation and role controls stay separate. [Checks and limits](../../openspec/changes/clarify-local-assignee-roles/tasks.md).

## 1. Extraction Summary & Counts

All counts were extracted programmatically from the workspace tree on disk (reproducible via the Chunk 1 audit script).

| Metric | Exact Count | Breakdown / Disk Reference |
|---|---:|---|
| Frontend files scanned | **10** | `index.html`, `app.js`, `workspace.js`, `shell-chrome.js`, `composer-media.js`, `whatsapp-inbox.js`, `contacts-crm.js`, `competitors.js`, `sites-funnels.js`, `campaigns-ai.js` |
| `const ACTIONS` registry entries (`app.js:7179`) | **164** | **161** wired via `data-act` / `data-act2` or dynamic builders (`156` static literal names + `5` dynamic-only names); **2** direct-JS-only entries (`addEmployee`, `openAssigneeWorkspace`); **1** dead unused entry (`cycleOutreach`); **0** broken references |
| Static `data-act` / `data-act2` occurrences | **248** | **236** markup bindings + **12** JS `querySelector` lookups (`122` in `index.html`, `125` in `app.js`, `1` in `whatsapp-inbox.js`: `#wa-inbox-signin`) |
| Dynamic `data-act` builders | **4** | `app.js:1423` (`queueSummaryButton`), `app.js:3174` (`action()`), `app.js:5532` (ternary `useTemplate`/`addTagSet`), `app.js:6816` (`errorRow`) — **13** dynamic call sites total |
| Interactive DOM elements in `index.html` | **264** | **146** `<button>`, **18** `<a>`, **1** `<form>`, **7** `<dialog>`, **50** `<input>`, **33** `<select>`, **5** `<textarea>`, **4** `<details>` across **15** `<section>` containers, shell chrome, and `#bottomnav` |
| Interactive elements rendered by 9 JS modules | **480** | **288** `<button>`, **17** `<a>`, **19** `<form>`, **0** `<dialog>`, **104** `<input>`, **34** `<select>`, **13** `<textarea>`, **5** `<details>` |
| Total DOM interactive elements scanned | **744** | **434** buttons, **35** links, **20** forms, **7** dialogs, **154** inputs, **67** selects, **18** textareas, **9** disclosures |
| Total unique inventoried action rows (Section 3) | **253** | **164** `ACTIONS` registry entries + **82** non-`data-act` shell/module control rows on disk + **7** target/missing controls tracked for Chunks 4–14 |
| **True Duplicate Control Violations** (Section 4.1) | **20** | `V-01` through `V-20` — cloned forms, split homes, overlapping simulators, repeated chrome buttons, and redundant registry entries slated for removal/consolidation in Chunks 4–14 |
| **Allowed Link-Only References** (Section 4.2) | **14** | Sanctioned contextual jumps (`New post`, filtered queue jumps, `Open Contacts`, sign-in jumps, global `Ctrl+K`) that link to a home without cloning its control |

### Interactive Elements by File

| File | Static `data-act` | `<button>` | `<a>` | `<form>` | `<dialog>` | `<input>` / `<select>` / `<textarea>` |
|---|---:|---:|---:|---:|---:|---:|
| `index.html` | 122 | 146 | 18 | 1 | 7 | 50 / 33 / 5 |
| `app.js` | 125 | 121 | 6 | 0 | 0 | 2 / 6 / 1 |
| `workspace.js` | 0 | 0 | 0 | 0 | 0 | 0 / 0 / 0 |
| `shell-chrome.js` | 0 | 10 | 5 | 0 | 0 | 0 / 0 / 0 |
| `composer-media.js` | 0 | 37 | 0 | 4 | 0 | 17 / 3 / 3 |
| `whatsapp-inbox.js` | 1 | 19 | 0 | 1 | 0 | 4 / 3 / 3 |
| `contacts-crm.js` | 0 | 16 | 0 | 3 | 0 | 20 / 6 / 1 |
| `competitors.js` | 0 | 17 | 1 | 3 | 0 | 17 / 4 / 2 |
| `sites-funnels.js` | 0 | 29 | 5 | 2 | 0 | 21 / 3 / 2 |
| `campaigns-ai.js` | 0 | 39 | 0 | 6 | 0 | 23 / 9 / 1 |

---

## 2. Updated Side Navigation Spine & IA Tree (Section 7 + 7.1 Revamp Blueprint)

### Current Disk Navigation vs. Target 3-Group Spine

On disk today (`index.html:52-84`), `#nav` splits **16** buttons across **5** groups (`Planning`, `Messaging`, `Channels and results`, `Growth`, `Workspace`), with `#s-connect` hidden (`index.html:69`) and `#nav-settings` (`index.html:82`) aliasing `#s-library` (`app.js:878`) and scrolling to `#backend-anchor` (`index.html:624`).

The revamped IA consolidates those exact routes into **3 clean groups** — **Daily Loop**, **Growth & Intelligence**, and **Workspace** — merging Connections into `#s-accounts` (no hidden tab bounce) and separating `#s-settings` from `#s-library` so every destination has one honest home. Existing `#hash` routes stay working for bookmarks and deep links.

```text
OmniSocial Workspace Navigation Spine
├── DAILY LOOP
│   ├── Overview       (#dashboard)   — Unlocked always
│   ├── Compose        (#composer)    — Draft/preview unlocked; live auto-publish per-platform
│   ├── Queue          (#queue)       — Badge: Ready ("N ready") · Unlocked locally / Per-platform publish
│   ├── Calendar       (#calendar)    — Unlocked always (shows Queue + Feed Grid toggle)
│   ├── WhatsApp       (#whatsapp)    — Badge: Unread DMs ("N unread") · Live reply locked until WA connected
│   └── Outreach       (#outreach)    — Badge: Follow-ups due ("N due") · Unlocked always (manual tracker)
├── GROWTH & INTELLIGENCE
│   ├── Contacts       (#contacts)    — Unlocked always (CRM pipeline + unified contact records)
│   ├── Analytics      (#analytics)   — Manual records unlocked; live provider sync locked until >=1 connected
│   ├── Competitors    (#competitors) — Manual/public lookup unlocked; auto-suggestions per connected account
│   ├── Sites & Funnels(#sites)       — Unlocked always (owns Link-in-Bio, pages, funnels, HTML export)
│   └── Campaigns & AI (#campaigns)   — Draft/sandbox/MCP unlocked; live ad launch locked until >=1 connected
└── WORKSPACE
    ├── Accounts       (#accounts)    — Badge: Connected ("N connected") · Unlocked always (absorbs #connect)
    ├── Team           (#team)        — Local assignees unlocked; online invites/roles locked until signed in
    ├── Library        (#library)     — Unlocked always (Ideas, Media files/links, Hashtags, Prompts, Templates)
    └── Settings       (#settings)    — Unlocked always (dedicated #s-settings: Server sync, Backups, Slots, Prefs)
```

### Detailed Spine, Live Count Badges & Connect-First Lock States

| Group | Nav Item & Route | Current Disk Badge (`app.js:852-866` / modules) | Target Live Count Badge | Connect-First Lock State (Hybrid Model) |
|---|---|---|---|---|
| **Daily Loop** | **Overview** (`#dashboard`) | None | None (streak & queue summary inside Bento) | **Unlocked always** — shows Connect-First onboarding card until >=1 account connected or manual mode chosen |
| **Daily Loop** | **Compose** (`#composer`) | `#nav-composer`: `"Draft saved"` / `"Draft in this tab"` / `"Draft not saved"` | `"Draft"` indicator when unsaved/saved draft exists | **Per-platform unlock** — drafting, media, previews, signatures, UTM always unlocked; auto-publish toggle locked per unconnected platform (manual copy/schedule remains available) |
| **Daily Loop** | **Queue** (`#queue`) | `#nav-queue`: `N ready` (`app.js:855`) | **`Ready`** (`N ready`, strictly `status === "ready"`) | **Per-platform unlock** — local queue/review always unlocked; server delivery status & auto-publish locked until target account connected |
| **Daily Loop** | **Calendar** (`#calendar`) | `#nav-calendar`: `N upcoming` (`app.js:861`) | Upcoming count (optional) or quiet | **Unlocked always** — reflects Queue items + houses single 3×3 IG Grid view |
| **Daily Loop** | **WhatsApp** (`#whatsapp`) | `#nav-whatsapp`: empty on disk | **`Unread DMs`** (only from verified connected inbox or active local sandbox count, clearly labelled) | **Per-platform unlock** — locked for live Meta replies until WhatsApp companion + verified Meta number connected; explicit local sandbox mode clearly labelled |
| **Daily Loop** | **Outreach** (`#outreach`) | `#nav-outreach`: `N due` or `N new` (`app.js:857`) | **`Follow-ups due`** (`N due`, strictly `dueCount()`) | **Unlocked always** — manual tracker (never auto-sends) |
| **Growth & Intelligence** | **Contacts** (`#contacts`) | `#nav-contacts`: count set by `contacts-crm.js` | Quiet or total contacts count | **Unlocked always** — unified CRM for Outreach, Inbox, WhatsApp, Sites, Campaigns |
| **Growth & Intelligence** | **Analytics** (`#analytics`) | `#nav-analytics`: empty on disk | None | **Locked until >=1 account connected** for live provider refresh (`refreshLiveAnalytics`); manual metric logging & CSV export remain unlocked and labelled Manual |
| **Growth & Intelligence** | **Competitors** (`#competitors`) | `#nav-competitors`: count set by `competitors.js` | None | **Locked until >=1 account connected** for account-triggered auto-suggestions; manual tracking, public API connectors, Bluesky lookup, and Playbook remain unlocked |
| **Growth & Intelligence** | **Sites & Funnels** (`#sites`) | `#nav-sites`: count set by `sites-funnels.js` | None | **Unlocked always** — local visual builder, Link-in-Bio, A/B variants, HTML export; custom-domain hosting requires hosted backend |
| **Growth & Intelligence** | **Campaigns & AI** (`#campaigns`) | `#nav-campaigns`: count set by `campaigns-ai.js:2010` | Pending spend approvals count (if >0) | **Locked until >=1 account connected** for live ad/DM execution; drafts, spend-cap simulation, DM flow simulator, BYO `$0` LLM, and MCP Hub remain unlocked |
| **Workspace** | **Accounts** (`#accounts`, absorbs `#connect`) | `#nav-connect` (hidden): `N connected` (`app.js:858`); `#nav-accounts` empty | **`Connected`** (`N connected` visible directly on `#nav-accounts`, counting verified server connections when signed in, or `0 connected` with local count tooltip in local mode) | **Unlocked always** — primary entry point for Connect-First onboarding |
| **Workspace** | **Team** (`#team`) | `#nav-team`: `N members` (`app.js:3545`) | Active member count when signed in | **Locked until signed in** for online workspaces, invites, role permissions, and audit log; local assignees remain unlocked and clearly marked device-only |
| **Workspace** | **Library** (`#library`) | `#nav-library`: empty on disk | None | **Unlocked always** — owns Ideas Board, Media Files/Links, Hashtag Sets, Prompts, Caption Templates |
| **Workspace** | **Settings** (`#settings`) | No count (`#nav-settings`, `index.html:82`) | Sync warning dot if session expired | **Unlocked always** — dedicated `#s-settings` owning Server Sign-In/Sync, Backups, Queue Time Slots, Browser Notifications, Theme/Shortcut preferences, and Danger Zone |

### Secondary Navigation Surfaces (Aligned to the Same Spine)

| Surface | Source (`file:line`) | Current Items | Revamp Alignment |
|---|---|---|---|
| **Mobile Bottom Nav** (`#bottomnav`) | `index.html:661-667`, `app.js:6896-6918` | `Overview`, `Compose`, `Plan` (`#queue`, badge `#bn-queue` ready), `WhatsApp`, `More` (`#more-open`, badge `#bn-due` outreach due) | Keep 5 thumb targets; keep Calendar mapped under `Plan` (`workspace.js:14-20`); keep badges truthful |
| **Mobile More Sheet** (`dialog#more-sheet`) | `index.html:668-688` | Remaining 10 sections + Settings + Utilities (`Search`, `Switch theme`, `Keyboard shortcuts`, `Help`, `Website`) | Mirror the 3 spine groups (`Daily Loop`, `Growth & Intelligence`, `Workspace`); remove duplicated Utilities that already live in Header Profile (`V-03`, `V-04`, `V-05`) |
| **Command Palette** (`dialog#cmd`, `Ctrl+K`) | `index.html:689-693`, `app.js:6940-7038` | 15 sections + `Settings` + 3 quick actions (`Suggest a posting time`, `Export backup`, `Switch theme`) + live Posts, Accounts, Outreach Brands | Keep as keyboard jump/search hub (allowed global launcher); add Contacts/Ideas search in later pass; merge `Connect accounts` into `Social accounts` once `#s-connect` folds in |
| **Top Header Popovers** (`shell-chrome.js`) | `shell-chrome.js:256-503` | Centered `#cmd-open` search + `#header-notif-btn` (overdue posts, spend approvals, follow-ups due, in-review posts, new leads) + `#header-profile-btn` (workspace status, Settings, Accounts, Team, Theme, Shortcuts, Export backup, 5 footer links) | Keep Notifications as read/jump inbox; trim Profile menu duplicates (`V-03`, `V-04`, `V-05`, `V-06`) so Theme, Shortcuts, Legal links, and Export each have ONE home |

---

## 3. Complete Master Action Inventory Table

Every single entry in `const ACTIONS` (`app.js:7179`, **164 entries**), every static `data-act` / `data-act2` occurrence (**248 occurrences** across `index.html`, `app.js`, and `whatsapp-inbox.js`), all **4** dynamic builders, and every non-`data-act` interactive control across all 10 files is mapped below.

**Status Legend:**
- **Clean** — single home, wired and working, follows the No-Repeat Rule.
- **Duplicate** — violates No-Repeat Rule (cloned control or split home; cross-referenced to `V-01`..`V-20` in Section 4).
- **Dead** — registered or defined with zero live UI callers (`V-19`).
- **Missing** — required by target architecture/flows (Section 7/7.1) and not yet built on disk.

### 3.1 Shell Chrome, Navigation & Global Dialogs

| Action / Control | Source (`file:line`) | Single Home Screen | Allowed Link-Only Screens | Current Status |
|---|---|---|---|---|
| `openSection` (`data-act`) | Def `app.js:875`; sites `index.html:102`, `index.html:128`, `index.html:196`, `index.html:258`, `index.html:290`, `index.html:308`, `index.html:323`, `index.html:354` (×2), `index.html:363`, `index.html:413`, `app.js:1150`, `app.js:1296`, `app.js:1310`, `app.js:1483`, `app.js:4394`, `app.js:6839`, `app.js:7318` | Global Router (`#nav`) | All sections (link-only navigation helper) | **Clean** (except `index.html:308`/`323` bounce disappears when `#s-connect` merges into `#s-accounts`, `V-11`) |
| `openSettings` (`data-act`) | Def `app.js:7157`; sites `index.html:333`, `index.html:414`, `index.html:515`, `app.js:2324`, `app.js:3678`, `whatsapp-inbox.js:69`; direct `app.js:970`, `app.js:7504`, `shell-chrome.js:612` | Settings (`#s-settings`, currently `#s-library#backend-anchor`) | Connect, Analytics, Team, Queue, WhatsApp, Profile menu (when signed out) | **Duplicate** (`V-07`: aliases `#s-library` instead of dedicated `#s-settings`) |
| `closeDialog` (`data-act`) | Def `app.js:7151`; sites `index.html:669`, `index.html:690`, `index.html:701`, `index.html:748`, `app.js:7065` (`[qs]`) | Global Modal Chrome | Any `<dialog>` close button | **Clean** |
| `closeAndOpen` (`data-act`) | Def `app.js:7152`; sites `index.html:671`, `index.html:673`, `index.html:674`, `index.html:676`, `index.html:677`, `index.html:678`, `index.html:680`, `index.html:681`, `index.html:683`, `index.html:684` | Mobile More Sheet (`#more-sheet`) | None (mobile overflow nav) | **Clean** |
| `closeAndSettings` (`data-act`) | Def `app.js:7174`; site `index.html:685` | Mobile More Sheet (`#more-sheet`) | None (mobile nav link to Settings) | **Clean** |
| `closeAndCmd` (`data-act`) | Def `app.js:7156`; site `index.html:686` | Mobile More Sheet (`#more-sheet`) | None (header `#cmd-open` already visible on mobile) | **Duplicate** (`V-04` / `#cmd-open` already in header) |
| `closeAndTheme` (`data-act`) | Def `app.js:7175`; site `index.html:686` | Header Profile / Settings | None | **Duplicate** (`V-03`: 3rd theme toggle) |
| `closeAndShortcuts` (`data-act`) | Def `app.js:7173`; site `index.html:686` | Header Profile / `?` key | None | **Duplicate** (`V-04`: 3rd shortcuts trigger) |
| `debouncedRender` (`data-act`) | Def `app.js:259`; sites `index.html:261`, `index.html:313`, `index.html:337`, `index.html:370`, `index.html:390`, `index.html:447`, `index.html:568` | Global Search Input Helper | All filterable lists | **Clean** (`index.html:337` merges into `#s-accounts` in `V-11`) |
| `copyText` (`data-act`) | Def `app.js:762`; sites `app.js:2379`, `app.js:5529`, `app.js:5530`, `app.js:5532`, `app.js:5572` | Global Clipboard Utility | Queue Share Links, Library items | **Clean** |
| Skip to content link (`a.skip`) | `index.html:45`, `app.js:870-874` | Global Shell | None | **Clean** |
| Sidebar collapse toggle (`#sidebar-toggle`) | `index.html:49`, `app.js:6587-6601` | Global Sidebar | None | **Clean** |
| Primary sidebar nav (`#nav button[data-s]`) | `index.html:55-81`, `app.js:918-924` | Global Sidebar | `#bottomnav`, `#more-sheet`, `#cmd` | **Duplicate** (`V-11`: hidden `data-s="connect"` overlaps `accounts`) |
| Sidebar Settings trigger (`#nav-settings`) | `index.html:82`, `app.js:7504` | Global Sidebar | Profile menu, `#more-sheet` | **Duplicate** (`V-07`: scrolls inside `#s-library` instead of `#s-settings`) |
| Sidebar shortcuts button (`#shortcuts-btn`) | `index.html:88`, `app.js:6602`, `shell-chrome.js:535-541` | Header Profile Popover | None (`?` key global) | **Duplicate** (`V-04`: cloned in `.sidefoot` + Profile + `#more-sheet`) |
| Sidebar theme toggle (`#theme-toggle`) | `index.html:89`, `shell-chrome.js:525-533` | Header Profile Popover / Settings | None (`T` key global) | **Duplicate** (`V-03`: cloned in `.sidefoot` + Profile + `#more-sheet`) |
| Sidebar footer links (Website, Help, Privacy, Terms, GitHub) | `index.html:91`, `shell-chrome.js:543-554` | Sidebar Footer (`.sidefoot`) | None | **Duplicate** (`V-05`: all 5 links cloned in Profile menu `shell-chrome.js:491-501`, 2 in `#more-sheet` `index.html:686`) |
| Header Command Palette trigger (`#cmd-open`) | `index.html:96`, `app.js:7011-7016`, `shell-chrome.js:668` | Global Header (`.app-header`) | `Ctrl+K` / `Cmd+K` | **Clean** |
| Command Palette search/select (`#cmd-input`, `#cmd-opt-*`) | `index.html:689-693`, `app.js:6940-7038` | Command Palette (`dialog#cmd`) | Global `Ctrl+K` | **Clean** |
| Header Notifications button & popover (`#header-notif-btn`, `#header-notif-mark-all`, `[data-notif-idx]`) | `shell-chrome.js:264-268`, `370`, `397`, `562-604` | Global Header | Link-only jump to overdue/review/due/lead homes | **Clean** |
| Header Profile button & menu (`#header-profile-btn`, `[data-profile-act]`) | `shell-chrome.js:271-279`, `463-501`, `569-631` | Global Header | Link-only jumps to Settings, Accounts, Team | **Duplicate** (`V-03`, `V-04`, `V-05`, `V-06`: clones Theme, Shortcuts, Export backup, and 5 footer links) |
| Mobile Bottom Nav (`#bottomnav button[data-s]`, `#more-open`) | `index.html:661-667`, `app.js:6917-6935` | Mobile Shell | None | **Clean** |
| Generic Confirm/Prompt/Choice dialog (`#ask-dialog`, `#ask-ok`, `#ask-cancel`, `#ask-select`, `#ask-link`) | `index.html:726-737`, `app.js:815-849` | Global Utility Dialog | Any confirmation/prompt flow | **Clean** |
| Keyboard Shortcuts dialog (`#shortcuts`, `#shortcuts-off`, `#shortcuts-close`) | `index.html:756-778`, `app.js:6602-6634` | Global Utility Dialog | Opened from single Shortcuts trigger or `?` | **Clean** |
| In-page anchor jump helper (`[data-in-page]`) | `workspace.js:31-39`; sites `index.html:401`, `index.html:415`, `index.html:503`, `index.html:565`, `index.html:566` | Per-section smooth anchor scroll | Analytics, Team, Library | **Duplicate** (`V-07` Library anchors; `V-17` duplicate Analytics `Record metrics` jump) |

### 3.2 Overview (`#s-dashboard`)

| Action / Control | Source (`file:line`) | Single Home Screen | Allowed Link-Only Screens | Current Status |
|---|---|---|---|---|
| `chooseManualPublishing` (`data-act`) | Def `app.js:6842`; site `app.js:6839` | Overview (`#onboard`) | None | **Clean** |
| `skipOnboard` (`data-act`) | Def `app.js:6843`; site `app.js:6837` | Overview (`#onboard`) | None | **Clean** |
| `reopenOnboard` (`data-act`) | Def `app.js:6844`; site `app.js:6835` | Overview (`#onboard`) | None | **Clean** |
| `toggleAllTimes` (`data-act`) | Def `app.js:7176`; site `app.js:5452` | Overview (`#best-times`) | None | **Clean** |
| Overview Queue shortcut buttons (`[data-queue-view]` all/draft/review/ready) | `index.html:106`, `112-114`, `workspace.js:22-55` | Queue (`#s-queue`) | Overview (Allowed Link-Only filtered jump) | **Clean** |
| Overview Outreach due link (`[data-outreach-due]`) | `index.html:123`, `workspace.js:40-45` | Outreach (`#s-outreach`) | Overview (Allowed Link-Only filtered jump) | **Clean** |
| Posting Streak weekly goal form (`#streak-goal-form`, `#streak-goal-save`, `#streak-goal-input`) | `composer-media.js:3011-3085` | Overview (`#overview-streak-card`) | None | **Clean** |
| Overview Growth workspace jump tiles (`#overview-growth-card`, `[data-growth-open]`) | `campaigns-ai.js:1966-2006` | Sidebar Nav (`#nav`) | None (duplicates 5 sidebar items) | **Duplicate** (`V-20`: nav-clone tile strip on Overview) |

### 3.3 Compose & Media (`#s-composer`)

| Action / Control | Source (`file:line`) | Single Home Screen | Allowed Link-Only Screens | Current Status |
|---|---|---|---|---|
| `addPost` (`data-act`) | Def `app.js:1948`; site `index.html:231` (`#add-post-btn`) | Compose (`#s-composer`) | None | **Clean** |
| `cancelEdit` (`data-act`) | Def `app.js:1847`; site `index.html:232` (`#cancel-edit`) | Compose (`#s-composer`) | None | **Clean** |
| `discardComposerDraft` (`data-act`) | Def `app.js:1854`; site `index.html:233` (`#discard-draft`) | Compose (`#s-composer`) | None | **Clean** |
| `loadLatestPersonalDraft` (`data-act`) | Def `app.js:1703`; site `index.html:236` (`#load-latest-draft`) | Compose (`#s-composer`) | None | **Clean** |
| `keepThisPersonalDraft` (`data-act`) | Def `app.js:1716`; site `index.html:237` (`#keep-tab-draft`) | Compose (`#s-composer`) | None | **Clean** |
| `focusComposerReview` (`data-act`) | Def `app.js:7168`; site `index.html:146` | Compose (`#s-composer`) | None | **Clean** |
| `removeComposerMedia` (`data-act`) | Def `app.js:5177`; site `index.html:151` (`#remove-media`) | Compose (`#s-composer`) | None | **Clean** |
| `loadMediaPreview` (`data-act`) | Def `app.js:5187`; site `app.js:5417` | Compose Preview (`#pv-body`) | None | **Clean** |
| `pickPlatform` (`data-act`) | Def `app.js:6867`; sites `app.js:6856`, `app.js:6851` (`[qs]`), `app.js:6859` (`[qs]`) | Compose (`#platform-chips`) | None | **Clean** |
| `toggleAllPlatforms` (`data-act`) | Def `app.js:7177`; sites `app.js:6857`, `app.js:6860` (`[qs]`) | Compose (`#platform-chips`) | None | **Clean** |
| `copyAllPlatforms` (`data-act`) | Def `app.js:2405`; site `index.html:165` | Compose (`#copy-dialog`) | None | **Clean** |
| `doCopySelected` (`data-act`) | Def `app.js:2426`; site `index.html:702` (`dialog#copy-dialog`) | Compose (`dialog#copy-dialog`) | None | **Clean** |
| `addUtm` (`data-act`) | Def `app.js:5119`; site `index.html:166` | Compose (`#utm-builder-form`) | None | **Duplicate** (`V-02`: prompt UTM button duplicates `#utm-builder-form`) |
| `hookHelp` (`data-act`) | Def `app.js:2432`; site `index.html:167` (+ hook option buttons `app.js:2445`) | Compose (`#hook-panel`) | None | **Clean** |
| `bestTime` (`data-act`) | Def `app.js:2634`; site `index.html:203` (direct `app.js:2869`, `app.js:6947`) | Compose (`#s-composer`) | Cmd+K shortcut | **Clean** |
| `bulkAdd` (`data-act`) | Def `app.js:2656`; site `index.html:249` | Compose (`#bulk-text`) | None | **Clean** |
| `addTagSet` (`data-act`) | Def `app.js:6876`; sites `app.js:5537` (`#tag-suggest`), `app.js:5532` (ternary in Library) | Compose (`#p-comment`) | Library `Add to first comment` handoff | **Clean** |
| `useTemplate` (`data-act`) | Def `app.js:5837`; sites `app.js:5849` (`#templates`), `app.js:5532` (ternary in Library) | Compose (`#p-text`) | Library `Use in Composer` handoff | **Clean** |
| `openEmployeeFromComposer` (`data-act`) | Def `app.js:3396`; site `index.html:222` (`#p-add-employee`) | Team (`#s-team`) | None (should link to `#s-team`) | **Duplicate** (`V-08`: clones `#emp-dialog` creation inside Composer) |
| `openAssigneeWorkspace` (`ACTIONS` direct-JS-only) | Def `app.js:1051`; listener `app.js:1048` (`#p-team-members`) | Team (`#s-team`) | Compose (Allowed Link-Only jump to workspace members) | **Duplicate** (`V-19`: redundant in `ACTIONS` registry; never called via `data-act`) |
| Composer Add Account button (`#composer-add-account`) | `index.html:160`, `app.js:7462-7503` | Accounts (`#s-accounts`) | None (should link to `#s-accounts`) | **Duplicate** (`V-01`: clones full Add Account prompt inside Composer) |
| Use next open queue slot (`#queue-slot-btn`) | `index.html:208`, `app.js:7557-7577` | Compose (`#s-composer`) | Settings/Library edits slot list | **Clean** |
| Cross-post platform chips & account selects (`[data-cross]`, `[data-cross-toggle]`, `[data-cross-account]`) | `index.html:171-173`, `app.js:7282-7330` | Compose (`#cross-chips`) | Link-only `Open accounts` (`app.js:7318`) when empty | **Clean** |
| Preview platform / type / account / timezone / extra variants (`#pv-select`, `#p-type`, `#p-account`, `#p-tz`, `#p-variants-extra`, `[data-pv-slide-step]`, `[data-pv-slide-dot]`) | `index.html:184-227`, `app.js:5408`, `5455-5473`, `7632-7639`, `composer-media.js:2314-2330` | Compose (`#s-composer`) | None | **Clean** |
| Media file upload & dropzone (`#p-media-file`, `#media-dropzone`, `#media-add-slides`, `#p-carousel-files`) | `index.html:148`, `app.js:7584-7612`, `composer-media.js:1797-1905` | Compose (`#s-composer`) | None | **Clean** |
| Carousel slide controls (`[data-slide-select]`, `[data-slide-move]`, `[data-slide-del]`) | `composer-media.js:1346-1353`, `1964-1995` | Compose (`#s-composer`) | None | **Clean** |
| Composer Media Library tray (`#media-pick-lib`, `#media-save-lib`, `[data-lib-use]`, `[data-lib-add]`, `[data-lib-del]`) | `composer-media.js:1384-1386`, `1818-1819`, `1908-2006` | Library (`#s-library`) owns asset CRUD; Compose owns picker | Compose read-only picker | **Duplicate** (`V-13`: destructive `data-lib-del` cloned in Composer tray) |
| Feed preview link from Compose (`#composer-ig-grid-toggle`) | `composer-media.js` | Calendar (`#s-calendar`) | Opens the same grid with the Composer workspace and exact account when available | **Link only** (`V-12`) |
| Reusable Signatures form & list (`#sig-utm-bar`, `#sig-add-form`, `#sig-save-btn`, `[data-sig-insert]`, `[data-sig-del]`) | `composer-media.js:3256-3257`, `3286-3328`, `3370-3425` | Compose (`#sig-utm-bar`) | None (consider managing saved signatures in Library later) | **Clean** |
| Auto-UTM Link Builder (`#utm-builder-form`, `#utm-insert-btn`, `#utm-copy-btn`, `#utm-reset-btn`) | `composer-media.js:3334-3357`, `3434-3505` | Compose (`#sig-utm-bar`) | None | **Duplicate** (`V-02`: replaces legacy `addUtm` button at `index.html:166`) |

### 3.4 Queue & Approvals (`#s-queue`)

| Action / Control | Source (`file:line`) | Single Home Screen | Allowed Link-Only Screens | Current Status |
|---|---|---|---|---|
| `renderPosts` (`data-act`) | Def `app.js:1429`; sites `index.html:262`, `index.html:263`, `index.html:264` | Queue (`#s-queue`) | None | **Clean** |
| `toggleQueueFilter` (`data-act`) | Def `app.js:7149`; site `index.html:259` (`#q-filter-toggle`) | Queue (`#s-queue`) | None | **Clean** |
| `setQueueFilter` (`data-act`) | Def `app.js:1360`; site `app.js:1352` (`#q-chips`) | Queue (`#s-queue`) | Overview filtered jumps (`workspace.js:26`), Notif jump (`shell-chrome.js:240`) | **Clean** |
| `setQueueWorkspace` (`data-act`) | Def `app.js:1411`; site `index.html:271` (`#q-workspace`) | Queue (`#s-queue`) | None | **Clean** |
| `setQueueAssignee` (`data-act`) | Def `app.js:1083`; site `index.html:272` (`#q-assignee`) | Queue (`#s-queue`) | Team `filterByEmployee` jump | **Clean** |
| `toggleMyAssignments` (`data-act` dynamic) | Def `app.js:1086`; site `app.js:1516` (`queueSummaryButton`) | Queue (`#s-queue`) | None | **Clean** |
| `toggleRecycleOnly` (`data-act`) | Def `app.js:1524`; site `index.html:273` (`#q-recycle-btn`) | Queue (`#s-queue`) | None | **Clean** |
| `stopAllRecycle` (`data-act` dynamic) | Def `app.js:1525`; site `app.js:1519` (`queueSummaryButton`) | Queue (`#s-queue`) | None | **Clean** |
| `clearQueueDate` (`data-act`) | Def `app.js:2880`; site `index.html:277` (`#q-date-clear`) | Queue (`#s-queue`) | None | **Clean** |
| `clearQueueFilters` (`data-act` + dynamic) | Def `app.js:6639`; sites `app.js:1484`, `app.js:1511` (`queueSummaryButton`) | Queue (`#s-queue`) | None | **Clean** |
| `showMorePosts` (`data-act`) | Def `app.js:1428`; site `app.js:1477` | Queue (`#s-queue`) | None | **Clean** |
| `toggleSelect` (`data-act`) | Def `app.js:6635`; site `app.js:1179` | Queue (`#posts`) | None | **Clean** |
| `pruneSelection` (`data-act`) | Def `app.js:1362`; site `app.js:1380` (`#bulkbar`) | Queue (`#bulkbar`) | None | **Clean** |
| `bulkStatus` (`data-act`) | Def `app.js:6653`; sites `app.js:1381`, `app.js:1382`, `app.js:1383` (`#bulkbar`) | Queue (`#bulkbar`) | None | **Clean** |
| `bulkCopy` (`data-act`) | Def `app.js:6746`; site `app.js:1384` (`#bulkbar`) | Queue (`#bulkbar`) | None | **Clean** |
| `bulkDelete` (`data-act`) | Def `app.js:6752`; site `app.js:1385` (`#bulkbar`) | Queue (`#bulkbar`) | None | **Clean** |
| `clearSelect` (`data-act`) | Def `app.js:6638`; site `app.js:1386` (`#bulkbar`) | Queue (`#bulkbar`) | None | **Clean** |
| `editPost` (`data-act`) | Def `app.js:2179`; sites `app.js:1200`, `app.js:2496` (`[qs]`) | Queue (`#posts`) -> opens Compose | Overview queue rows, Calendar post chip, Cmd+K | **Clean** |
| `cycleStatus` (`data-act`) | Def `app.js:2508`; site `app.js:1204` | Queue (`#posts`) | None | **Clean** |
| `decideTeamReview` (`data-act`) | Def `app.js:2456`; site `app.js:1202` (×2: Approve / Request changes) | Queue (`#posts`) | None | **Clean** |
| `copyPost` (`data-act`) | Def `app.js:2230`; site `app.js:1197` | Queue (`#posts`) | None | **Clean** |
| `copyManualComment` (`data-act`) | Def `app.js:2231`; site `app.js:1198` | Queue (`#posts`) | None | **Clean** |
| `downloadPostMedia` (`data-act`) | Def `app.js:5158`; site `app.js:1193` | Queue (`#posts`) | None | **Clean** |
| `movePost` (`data-act`) | Def `app.js:1241`; sites `app.js:1195`, `app.js:1196`, `app.js:1213`, `app.js:1214` | Queue (`#posts`) | None | **Clean** |
| `toggleMore` (`data-act`) | Def `app.js:6784`; site `app.js:1205` (+ `.more-menu` keyboard `app.js:6791-6810`) | Queue (`#posts`) | None | **Clean** |
| `dupPost` (`data-act`) | Def `app.js:2225`; site `app.js:1207` | Queue (`#posts`) | None | **Clean** |
| `recyclePost` (`data-act`) | Def `app.js:2616`; site `app.js:1208` | Queue (`#posts`) | None | **Clean** |
| `stopPostRepeat` (`data-act`) | Def `app.js:2605`; site `app.js:1209` | Queue (`#posts`) | None | **Clean** |
| `sendToEmployee` (`data-act`) | Def `app.js:3452`; site `app.js:1210` | Queue (`#posts`) | None | **Clean** |
| `editPostResult` (`data-act`) | Def `app.js:2232`; site `app.js:1211` | Queue (`#posts`) | None | **Clean** |
| `sharePostLink` (`data-act`) | Def `app.js:2292`; site `app.js:1212` (+ copy/done `app.js:2275`) | Queue (`#posts`) | None | **Clean** |
| `delPost` (`data-act`) | Def `app.js:2792`; site `app.js:1215` | Queue (`#posts`) | None | **Clean** |
| `viewDeliveryStatus` (`data-act`) | Def `app.js:3663`; site `app.js:1203` | Queue (`#publish-queue`) | None | **Clean** |
| `loadShareLinks` (`data-act`) | Def `app.js:2319`; sites `index.html:282`, `app.js:2388` | Queue (`#share-links-list`) | None | **Clean** |
| `revokeShareLink` (`data-act`) | Def `app.js:2391`; site `app.js:2380` | Queue (`#share-links-list`) | None | **Clean** |
| `sendShareDecision` (`data-act`) | Def `app.js:7105`; sites `index.html:749`, `index.html:750`, `index.html:751`, `app.js:7049` (`[qs]`) | Client Share Dialog (`dialog#share-dialog`) | External client share URL | **Clean** |
| `loadPublishQueue` (`data-act` + dynamic) | Def `app.js:3670`; sites `app.js:3675`, `app.js:3714` (`errorRow`) | Queue (`#publish-queue`) | None | **Clean** |
| `retryPublish` (`data-act`) | Def `app.js:3717`; site `app.js:3709` | Queue (`#publish-queue`) | None | **Clean** |
| Queue post external links (`Open media link`, `Open account`) & post quick-view close | `app.js:1117`, `1192`, `1199` | Queue (`#posts`) | None | **Clean** |
| Planner view switcher (`[data-plan-view]` Queue / Calendar / In review) | `index.html:258`, `index.html:290`, `workspace.js:5-55` | Sidebar (`#nav`) + Queue `#q-chips` | None | **Scoped** (V-14: Queue review uses `#q-chips`; Calendar keeps its shortcut) |
| Feed preview link from Queue (`#queue-ig-grid-toggle`) | `composer-media.js` | Calendar (`#s-calendar`) | Opens the same grid with the Queue workspace | **Link only** (`V-12`) |

### 3.5 Calendar (`#s-calendar`)

| Action / Control | Source (`file:line`) | Single Home Screen | Allowed Link-Only Screens | Current Status |
|---|---|---|---|---|
| `setCalView` (`data-act`) | Def `app.js:2819`; site `index.html:292` (×2: Month / Week) | Calendar (`#s-calendar`) | None | **Clean** |
| `calMove` (`data-act`) | Def `app.js:2825`; sites `index.html:293`, `index.html:294`, `index.html:295` | Calendar (`#s-calendar`) | None | **Clean** |
| `renderCal` (`data-act`) | Def `app.js:2926`; site `index.html:296` (`#cal-workspace`) | Calendar (`#s-calendar`) | None | **Clean** |
| `openCalPost` (`data-act`) | Def `app.js:2873`; site `app.js:2912` | Calendar (`#cal`) | None | **Clean** |
| `calDay` (`data-act`) | Def `app.js:2831`; site `app.js:2918` | Calendar (`#cal`) | None | **Clean** |
| `openQueueDay` (`data-act`) | Def `app.js:2874`; sites `app.js:2921`, `app.js:2924` | Calendar (`#cal`) -> filtered Queue | None | **Clean** |
| 3×3 feed preview (`#cal-ig-grid-toggle`, `#cal-ig-grid-panel`) | `composer-media.js` | Calendar (`#s-calendar`) | Workspace + exact platform/account; separate from real feed delivery | **Canonical home** (`V-12`) |

### 3.6 Accounts & Connections (`#s-accounts` + `#s-connect`)

| Action / Control | Source (`file:line`) | Single Home Screen | Allowed Link-Only Screens | Current Status |
|---|---|---|---|---|
| `renderAccounts` (`data-act`) | Def `app.js:3084`; sites `index.html:313`, `index.html:314` | Accounts (`#s-accounts`) | None | **Clean** |
| `saveNote` (`data-act`) | Def `app.js:3000`; site `app.js:3108` | Accounts (`#accounts-list`) | None | **Clean** |
| `rememberPrev` (`data-act2`) | Def `app.js:7178`; site `app.js:3108` | Accounts (`#accounts-list`) | None | **Clean** |
| `renderConnect` (`data-act`) | Def `app.js:3145`; site `index.html:338` (`#conn-filter`) | Accounts (`#s-accounts`) | None | **Duplicate** (`V-11`: `#s-connect` duplicates `#s-accounts` filter/list) |
| `loadConnections` (`data-act` dynamic) | Def `app.js:3192`; site `app.js:3206` (`errorRow`) | Accounts (`#s-accounts`) | None | **Duplicate** (`V-11`: move into unified `#s-accounts`) |
| `connectPlatform` (`data-act` dynamic) | Def `app.js:3222`; sites `app.js:3180`, `app.js:3183` (`action()`) | Accounts (`#s-accounts`) | None | **Duplicate** (`V-11`: move inline onto `#accounts-list`) |
| `disconnectPlatform` (`data-act` dynamic) | Def `app.js:3269`; sites `app.js:3178`, `app.js:3180`, `app.js:3182` (`action()`) | Accounts (`#s-accounts`) | None | **Duplicate** (`V-11`: move inline onto `#accounts-list`) |
| `addAccountConnect` (`data-act`) | Def `app.js:3210`; sites `index.html:347`, `app.js:3147` (`[qs]`) | Accounts (`#s-accounts`) | None | **Duplicate** (`V-01`: 3rd separate Add Account flow) |
| Add Account header button (`#add-account-btn`) | `index.html:309`, `app.js:7462-7503` | Accounts (`#s-accounts`) | Link-only jump from Compose, Outreach, Onboarding | **Duplicate** (`V-01`: overlaps `#quick-account-form` on same page) |
| Quick Add Account form (`#quick-account-form`, `#qa-clear-samples`) | `composer-media.js:2192-2310` | Accounts (`#s-accounts`) | None | **Duplicate** (`V-01`: unify with `#add-account-btn` into one form; keep `#qa-clear-samples`) |
| Edit / Delete / Open account row (`[data-edit-account]`, `[data-delete-account]`, profile `<a>`) | `app.js:3110`, `7405-7461` | Accounts (`#accounts-list`) | None | **Clean** |
| BulkPublish & docs external links (`Open BulkPublish`, `Connections and team guide`, `Getting started`) | `index.html:330-332` | Accounts (`#s-accounts`, folded from `#s-connect`) | None | **Duplicate** (`V-11`: fold provider panel into `#s-accounts`) |

### 3.7 Outreach & Manual Inbox (`#s-outreach`)

| Action / Control | Source (`file:line`) | Single Home Screen | Allowed Link-Only Screens | Current Status |
|---|---|---|---|---|
| `addOutreach` (`data-act`) | Def `app.js:4102`; site `index.html:366` | Outreach (`#s-outreach`) | None | **Clean** |
| `renderOutreach` (`data-act`) | Def `app.js:4162`; sites `index.html:371`, `index.html:372` | Outreach (`#s-outreach`) | None | **Clean** |
| `setOutreachStatus` (`data-act`) | Def `app.js:4215`; site `app.js:4153` | Outreach (`#outreach-list`) | None | **Clean** |
| `cycleOutreach` (`ACTIONS` dead) | Def `app.js:4196`; sites: **none** (0 callers) | Outreach (`#s-outreach`) | None | **Dead** (`V-19`: superseded by `setOutreachStatus`) |
| `editOutreachDate` (`data-act`) | Def `app.js:4242`; site `app.js:4156` | Outreach (`#outreach-list`) | None | **Clean** |
| `editOutreachNote` (`data-act`) | Def `app.js:4181`; site `app.js:4158` | Outreach (`#outreach-list`) | None | **Clean** |
| `delOutreach` (`data-act`) | Def `app.js:4261`; site `app.js:4160` | Outreach (`#outreach-list`) | None | **Clean** |
| `setOutreachBlock` (`data-act`) | Def `app.js:4059`; sites `app.js:4012`, `app.js:4157` | Outreach (`#outreach-list`) | None | **Clean** |
| `blockOutreachByName` (`data-act`) | Def `app.js:4054`; site `app.js:4011` | Outreach (`#s-outreach`) | None | **Clean** |
| `focusOutreachBlocks` (`data-act`) | Def `app.js:4015`; site `app.js:4157` | Outreach (`#s-outreach`) | None | **Clean** |
| `clearOutreachFilters` (`data-act`) | Def `app.js:4022`; site `app.js:4177` | Outreach (`#s-outreach`) | None | **Clean** |
| `saveOutreachToContacts` (`data-act`) | Def `app.js:4027`; site `app.js:4159` | Contacts (`#s-contacts`) | Link-only `Open in Contacts` once auto-synced | **Duplicate** (`V-09`: clones Contact creation/sync per row) |
| `addInbox` (`data-act`) | Def `app.js:4319`; site `index.html:387` | Inbox / Outreach Manual Log | None | **Duplicate** (`V-15`: Manual Inbox split inside `#s-outreach`) |
| `renderInbox` (`data-act`) | Def `app.js:4364`; site `index.html:391` | Inbox / Outreach Manual Log | None | **Duplicate** (`V-15`) |
| `cycleInbox` (`data-act`) | Def `app.js:4402`; site `app.js:4390` | Inbox / Outreach Manual Log | None | **Clean** |
| `replyInbox` (`data-act`) | Def `app.js:4410`; site `app.js:4391` | Inbox / Outreach Manual Log | None | **Clean** |
| `copyInboxReply` (`data-act`) | Def `app.js:4426`; site `app.js:4392` | Inbox / Outreach Manual Log | None | **Clean** |
| `recordInboxReply` (`data-act`) | Def `app.js:4430`; site `app.js:4393` | Inbox / Outreach Manual Log | None | **Clean** |
| `editInboxAccount` (`data-act`) | Def `app.js:4440`; site `app.js:4396` | Inbox / Outreach Manual Log | None | **Clean** |
| `delInbox` (`data-act`) | Def `app.js:4454`; site `app.js:4397` | Inbox / Outreach Manual Log | None | **Clean** |
| `clearInboxFilters` (`data-act`) | Def `app.js:4342`; site `app.js:4399` | Inbox / Outreach Manual Log | None | **Clean** |
| `saveInboxToContacts` (`data-act`) | Def `app.js:4347`; site `app.js:4395` | Contacts (`#s-contacts`) | Link-only `Open in Contacts` once auto-synced | **Duplicate** (`V-09`: clones Contact sync per row) |

### 3.8 WhatsApp Shared Inbox (`#s-whatsapp`)

| Action / Control | Source (`file:line`) | Single Home Screen | Allowed Link-Only Screens | Current Status |
|---|---|---|---|---|
| `saveWhatsAppUrl` (`data-act`) | Def `app.js:3348`; site `index.html:466` | WhatsApp (`#s-whatsapp`) | None | **Clean** |
| `checkWhatsApp` (`data-act`) | Def `app.js:3315`; site `index.html:467` | WhatsApp (`#s-whatsapp`) | None | **Clean** |
| Companion external dashboard link (`#wa-open`) & guides | `index.html:472-492` | WhatsApp (`#s-whatsapp`) | None | **Clean** |
| Workspace selector & Refresh (`#wa-inbox-workspace`, `#wa-inbox-refresh`) | `whatsapp-inbox.js:62-63` | WhatsApp (`#wa-inbox`) | None | **Clean** |
| Local sandbox inbox toggle & test thread (`#wa-inbox-local-btn`, `#wa-inbox-new-local`) | `whatsapp-inbox.js:64`, `70` | WhatsApp (`#wa-inbox`) | None | **Clean** |
| Triage filter pills & search (`[data-triage]` all/unread/mine/unassigned/resolved, `#wa-inbox-search`) | `whatsapp-inbox.js:81-87`, `1113` | WhatsApp (`#wa-inbox`) | None | **Clean** |
| Thread assignment, Takeover/Resume, Resolve (`#wa-assign-select`, `#wa-takeover-btn`, `#wa-resolve-btn`) | `whatsapp-inbox.js:97-102` | WhatsApp (`#wa-inbox`) | None | **Clean** |
| Save WhatsApp thread to Contacts (`#wa-log-contact-btn`) | `whatsapp-inbox.js:103` | Contacts (`#s-contacts`) | Link-only `Open in Contacts` | **Duplicate** (`V-09`: 4th manual `Save to Contacts` clone) |
| Internal team whisper notes (`#wa-whisper-input`, `#wa-whisper-add-btn`, `[data-whisper-del]`) | `whatsapp-inbox.js:107-116`, `1274` | WhatsApp (`#wa-inbox`) | None | **Clean** |
| Reply / Template composer (`#wa-reply-form`, `#wa-template-select`, `#wa-reply-text`, Reply with AI `#wa-reply-ai-btn`, `#wa-reply-send-btn`) | `whatsapp-inbox.js:118-129` | WhatsApp (`#wa-inbox`) | None | **Clean** |
| Saved Replies library (`#wa-sr-restore-btn`, `#wa-sr-toggle-btn`, `#wa-sr-save-btn`, `#wa-sr-cancel-btn`, `[data-sr-insert]`, `[data-sr-delete]`) | `whatsapp-inbox.js:130-159`, `1335`, `1352` | WhatsApp (`#wa-inbox`) | None | **Clean** |

### 3.9 Contacts CRM (`#s-contacts`)

| Action / Control | Source (`file:line`) | Single Home Screen | Allowed Link-Only Screens | Current Status |
|---|---|---|---|---|
| Sync Outreach & Inbox (`#crm-sync-btn`) | `contacts-crm.js:788`, `847` | Contacts (`#s-contacts`) | None (replaces per-row `Save to Contacts` clones, `V-09`) | **Clean** |
| Contacts CSV Import / Export (`#crm-import-btn`, `#crm-import-file`, `#crm-export-btn`) | `contacts-crm.js:789-791`, `848-850` | Contacts (`#s-contacts`) | None | **Clean** |
| View switcher List / Pipeline (`#crm-view-list`, `#crm-view-pipeline`, `[data-crm-view]`) | `contacts-crm.js:795-796`, `870-874` | Contacts (`#s-contacts`) | None | **Clean** |
| Search, stage filter & clear filters (`#crm-search`, `#crm-stage-filter`, `#crm-clear-filters`, `#crm-clear-filters-board`) | `contacts-crm.js:882-883`, `922`, `934`, `1122`, `1230` | Contacts (`#s-contacts`) | None | **Clean** |
| Add contact form (`#crm-add-form`) | `contacts-crm.js:800-822`, `885` | Contacts (`#s-contacts`) | None | **Clean** |
| Kanban step move & drag/drop (`[data-crm-step]`, `[data-crm-card]`, `[data-crm-col]`, `[data-crm-move]`) | `contacts-crm.js:939-1005`, `1160-1161` | Contacts (`#s-contacts`) | None | **Clean** |
| Select/open contact detail (`[data-crm-select]`) | `contacts-crm.js:926`, `951`, `1162`, `1240` | Contacts (`#s-contacts`) | None | **Clean** |
| Edit contact details, stage, opt-out DNC, delete (`#crm-edit-form`, `#crm-save-detail-btn`, `#crm-detail-stage`, `#crm-toggle-optout`, `#crm-delete-btn`) | `contacts-crm.js:1019-1060`, `1265-1284` | Contacts (`#s-contacts`) | None | **Clean** |
| Contact timeline note form (`#crm-note-form`) | `contacts-crm.js:1103`, `1287-1289` | Contacts (`#s-contacts`) | None | **Clean** |

### 3.10 Analytics (`#s-analytics`)

| Action / Control | Source (`file:line`) | Single Home Screen | Allowed Link-Only Screens | Current Status |
|---|---|---|---|---|
| `setAnalyticsRange` (`data-act`) | Def `app.js:4472`; sites `index.html:404`, `index.html:405`, `index.html:406` | Analytics (`#s-analytics`) | None | **Clean** |
| `refreshLiveAnalytics` (`data-act`) | Def `app.js:4661`; site `index.html:408` | Analytics (`#s-analytics`) | None | **Clean** |
| `selectAnalyticsPlatform` (`data-act`) | Def `app.js:4475`; sites `app.js:4557`, `app.js:4561`, `app.js:4598`, `app.js:4604` | Analytics (`#s-analytics`) | None | **Clean** |
| `focusStatForm` (`data-act`) | Def `app.js:4624`; sites `app.js:4577`, `app.js:4590`, `app.js:4606`, `app.js:4723` | Analytics (`#record-metrics-title`) | None | **Duplicate** (`V-17`: 4 inline jump buttons + 2 `[data-in-page]` anchors) |
| `addStat` (`data-act`) | Def `app.js:4790`; sites `index.html:443`, `app.js:4770` (`[qs]`), `app.js:4786` (`[qs]`) | Analytics (`#record-metrics-title`) | None | **Clean** |
| `cancelStatEdit` (`data-act`) | Def `app.js:4767`; site `index.html:443` (`#a-cancel-edit`) | Analytics (`#record-metrics-title`) | None | **Clean** |
| `editStat` (`data-act`) | Def `app.js:4773`; sites `app.js:4747`, `app.js:4751` | Analytics (`#stats`) | None | **Clean** |
| `delStat` (`data-act`) | Def `app.js:4754`; site `app.js:4747` | Analytics (`#stats`) | None | **Clean** |
| `renderStats` (`data-act`) | Def `app.js:4714`; sites `index.html:448`, `index.html:449` | Analytics (`#stats`) | None | **Clean** |
| `exportAnalyticsCSV` (`data-act`) | Def `app.js:4647`; sites `index.html:450`, `app.js:4719` (`[qs]`) | Analytics (`#s-analytics`) | None | **Clean** |

### 3.11 Competitors (`#s-competitors`)

| Action / Control | Source (`file:line`) | Single Home Screen | Allowed Link-Only Screens | Current Status |
|---|---|---|---|---|
| Bluesky public lookup (`#comp-bsky-form`, `#comp-bsky-btn`, `[data-bsky-track]`, `[data-bsky-fill]`, `[data-bsky-clear]`) | `competitors.js:977-979`, `1185-1189`, `1260`, `1383-1410` | Competitors (`#s-competitors`) | None | **Clean** |
| Niche selector & suggestion shortlist (`#comp-niche`, `#comp-reset-sug`, `[data-sug-accept]`, `[data-sug-dismiss]`) | `competitors.js:1200`, `1247-1248`, `1456-1457`, `1639-1640` | Competitors (`#s-competitors`) | None | **Clean** |
| Add competitor form & platform filter (`#comp-add-form`, `#comp-filter-plat`, `#comp-clear-plat`, `#comp-playbook-clear-plat`) | `competitors.js:1204-1219`, `1258`, `1273-1276`, `1371`, `1540`, `1662` | Competitors (`#s-competitors`) | None | **Clean** |
| Export Competitors CSV (`#comp-export-csv`) | `competitors.js:1229`, `1259` | Competitors (`#s-competitors`) | None | **Clean** |
| Improvement Playbook counter-post handoff (`[data-playbook-draft]`) | `competitors.js:1376`, `1596` | Competitors -> hands off draft to Compose | None | **Clean** |
| Tracked competitor actions (edit pillars/hook form, open public profile, create draft, remove: `[data-comp-edit]`, `[data-comp-edit-form]`, `[data-comp-edit-cancel]`, `[data-comp-draft]`, `[data-comp-del]`) | `competitors.js:1325`, `1362`, `1439-1459`, `1690-1727` | Competitors (`#s-competitors`) | None | **Clean** |

### 3.12 Sites & Funnels (`#s-sites`)

| Action / Control | Source (`file:line`) | Single Home Screen | Allowed Link-Only Screens | Current Status |
|---|---|---|---|---|
| Create website / funnel / page (`#site-new-website`, `#site-new-funnel`, `#site-project-select`, `#site-page-select`, `#site-add-page`, `#site-delete-proj`) | `sites-funnels.js:498-499`, `516`, `519`, `566-650` | Sites & Funnels (`#s-sites`) | None | **Clean** |
| Build Link-in-Bio & edit bio links (`#site-gen-bio-btn`, `#site-open-bio-lib`) | `sites-funnels.js:509-510`, `560-561` | Sites & Funnels (`#s-sites`) | None | **Duplicate** (`V-10`: split between `#s-sites` and `#s-library` bio editor) |
| Save version, rollback & Download HTML (`#site-publish-btn`, `#site-download-btn`, `[data-ver-restore]`) | `sites-funnels.js:517-518`, `618-636`, `754`, `1037` | Sites & Funnels (`#s-sites`) | None | **Clean** |
| Viewport & Editor mode switchers (`[data-site-vp]` desktop/tablet/mobile, `[data-site-mode]` visual/code) | `sites-funnels.js:527-529`, `664-670`, `959-960` | Sites & Funnels (`#s-sites`) | None | **Clean** |
| Funnel A/B variants (`[data-ab-select]`, `[data-ab-clone]`, `[data-ab-compare]`, `[data-ab-promote]`) | `sites-funnels.js:677-713`, `898-936` | Sites & Funnels (`#s-sites`) | None | **Clean** |
| Visual block builder (`[data-add-block]`, `[data-blk-move]`, `[data-blk-del]`, `#site-editor-pane`) | `sites-funnels.js:722-766`, `978`, `1004-1006` | Sites & Funnels (`#s-sites`) | None | **Clean** |
| Download full static project ZIP (`#site-download-project`) | `sites-funnels.js` | Sites & Funnels (`#s-sites`) | Active variants; linked offline HTML | **Verified locally** |
| Run lead test (`#site-test-lead-form`) | `sites-funnels.js` | Sites & Funnels (`#s-sites`), visual lead forms only | Local page and variant counters; no Contacts write or external request | **Verified locally** |

### 3.13 Campaigns & AI (`#s-campaigns`)

| Action / Control | Source (`file:line`) | Single Home Screen | Allowed Link-Only Screens | Current Status |
|---|---|---|---|---|
| 3-tab switcher (`#camp-tab-ads`, `#camp-tab-aidm`, `#camp-tab-mcp`, `[data-camp-tab]`) | `campaigns-ai.js:629-631`, `666` | Campaigns & AI (`#s-campaigns`) | None | **Clean** |
| Ad campaign CRUD & Spend Approval gate (`#camp-create-form`, `[data-camp-act]` submit/approve/pause/results/delete) | `campaigns-ai.js:671`, `776-835` | Campaigns & AI (`#camp-pane-ads`) | Notification jump when pending approval | **Clean** |
| Visual Comment-to-DM Flow Builder (`#flow-builder-form`, `[data-flow-select]`, `#flow-new-btn`, `#flow-reset-starters`, `#flow-delete-btn`, `#flow-channel`) | `campaigns-ai.js:726`, `960-1065`, `1237-1290` | Campaigns & AI (`#camp-pane-aidm`) | None | **Clean** |
| Multi-turn DM Flow Simulator (`#flow-sim-form`, `#flow-sim-reset`, `#flow-sim-t1`, `#flow-sim-t2`, `#flow-sim-t3-stop`, `#flow-sim-t3-esc`, `[data-open-contacts]`) | `campaigns-ai.js:736`, `890`, `1084-1103`, `1303-1545` | Campaigns & AI (`#camp-pane-aidm`) | Link-only `Open Contacts` | **Clean** (designated ONE simulator; merge `#ai-sandbox-form` into this in `V-16`) |
| BYO `$0` LLM Provider settings (`#ai-llm-form`, `#ai-llm-provider`, `#ai-llm-save`, `#ai-llm-test`, `#ai-llm-clear-keys`) | `campaigns-ai.js:1118-1172`, `1550-1574` | Campaigns & AI (`#camp-pane-aidm`) | None | **Clean** |
| AI DM Playbook & FAQ editor (`#ai-config-form`, `#ai-add-faq`, `[data-faq-del]`) | `campaigns-ai.js:717`, `1184-1210`, `1619-1629` | Campaigns & AI (`#camp-pane-aidm`) | None | **Clean** |
| Legacy single-turn AI DM Sandbox (`#ai-sandbox-form`, `#ai-try-price`, `#ai-try-stop`, `#ai-try-esc`, `#ai-copy-reply`, `#ai-log-crm`, `#ai-mark-optout-crm`) | `campaigns-ai.js:1217-1224`, `1649-1675`, `1713-1716` | Campaigns & AI (`#camp-pane-aidm`) | None | **Duplicate** (`V-16` second DM simulator; `V-09` manual `Save to Contacts` clone) |
| AI Agents & MCP Hub (`[data-mcp-filter]`, `[data-mcp-copy]` config/cli, `#mcp-path-input`, `#mcp-userid-input`, tool catalog `<details>`) | `campaigns-ai.js:740-746`, `1883-1957` | Campaigns & AI (`#camp-pane-mcp`) | None | **Clean** |

### 3.14 Team & Roles (`#s-team`)

| Action / Control | Source (`file:line`) | Single Home Screen | Allowed Link-Only Screens | Current Status |
|---|---|---|---|---|
| `toggleEmployeeForm` (`data-act`) | Def `app.js:3391`; sites `index.html:501` (`#emp-open`), `index.html:721` (Cancel in `#emp-dialog`) | Team (`#s-team`) | None | **Clean** |
| `addEmployee` (`ACTIONS` direct-JS-only) | Def `app.js:3397`; submit listener `app.js:5934` (`#emp-form`, `index.html:707`, `722`) | Team (`dialog#emp-dialog`) | None | **Duplicate** (`V-19`: redundant in `ACTIONS` registry; never called via `data-act`) |
| `editEmployee` (`data-act`) | Def `app.js:3448`; sites `app.js:3484`, `app.js:3427` (`[qs]`) | Team (`#emp-list`) | None | **Clean** |
| `changeEmployeeRole` (Dec 15 baseline) | Removed; use `#emp-form` → `#emp-role` | Team → Edit local assignee | Local only | **Replaced** |
| `filterByEmployee` (`data-act`) | Def `app.js:3464`; site `app.js:3483` | Team (`#emp-list`) -> filtered Queue | None | **Clean** |
| `removeEmployee` (`data-act`) | Def `app.js:3431`; site `app.js:3485` | Team (`#emp-list`) | None | **Clean** |
| `switchWorkspace` (`data-act`) | Def `app.js:3580`; site `index.html:518` (`#team-ws-select`) | Team (`#s-team`) | None | **Clean** |
| `createWorkspace` (`data-act`) | Def `app.js:3774`; site `index.html:524` | Team (`#s-team`) | None | **Clean** |
| `loadTeam` (`data-act` + dynamic) | Def `app.js:3732`; sites `index.html:525`, `app.js:3755` (`errorRow`) | Team (`#s-team`) | None | **Clean** |
| `inviteMember` (`data-act`) | Def `app.js:3862`; sites `index.html:538`, `app.js:3509` (`[qs]`) | Team (`#s-team`) | None | **Clean** |
| `acceptInvite` (`data-act`) | Def `app.js:3875`; site `index.html:545` (`#team-accept-details`) | Team (`#s-team`) | Invite URL param | **Clean** |
| `copyPendingInvite` (`data-act`) | Def `app.js:3833`; site `app.js:3539` | Team (`#team-list`) | None | **Clean** |
| `replacePendingInvite` (`data-act`) | Def `app.js:3867`; site `app.js:3540` | Team (`#team-list`) | None | **Clean** |
| `changeRole` (`data-act`) | Def `app.js:3906`; site `app.js:3534` | Team (`#team-list`) | None | **Clean** |
| `transferPrimaryOwner` (`data-act`) | Def `app.js:3923`; site `app.js:3537` | Team (`#team-list`) | None | **Clean** |
| `removeMember` (`data-act`) | Def `app.js:3934`; site `app.js:3541` | Team (`#team-list`) | None | **Clean** |
| Workspace Rename / Leave / Delete (`#ws-rename-btn`, `#ws-leave-btn`, `#ws-delete-btn`) | `index.html:549-551`, `app.js:7511-7542` | Team (`#ws-actions`) | None | **Clean** |

### 3.15 Library (`#s-library` — Content Bank)

| Action / Control | Source (`file:line`) | Single Home Screen | Allowed Link-Only Screens | Current Status |
|---|---|---|---|---|
| `addBio` (`data-act`) | Def `app.js:4843`; site `index.html:576` | Sites & Funnels (`#s-sites`) | None | **Duplicate** (`V-10`: split Link-in-Bio home) |
| `copyBio` (`data-act`) | Def `app.js:4894`; site `index.html:577` (`#copy-bio-btn`) | Sites & Funnels (`#s-sites`) | None | **Duplicate** (`V-10`) |
| `copyBioLink` (`data-act`) | Def `app.js:4891`; site `app.js:4840` | Sites & Funnels (`#s-sites`) | None | **Duplicate** (`V-10`) |
| `editBio` (`data-act`) | Def `app.js:4860`; site `app.js:4839` | Sites & Funnels (`#s-sites`) | None | **Duplicate** (`V-10`) |
| `moveBio` (`data-act`) | Def `app.js:4876`; sites `app.js:4837`, `app.js:4838` | Sites & Funnels (`#s-sites`) | None | **Duplicate** (`V-10`) |
| `delBio` (`data-act`) | Def `app.js:4885`; site `app.js:4841` | Sites & Funnels (`#s-sites`) | None | **Duplicate** (`V-10`) |
| `addCustomItem` (`data-act`) | Def `app.js:5474`; site `index.html:586` | Library (`#s-library`) | None | **Clean** |
| `editBuiltinItem` (`data-act`) | Def `app.js:5502`; sites `app.js:5529`, `app.js:5530` | Library (`#tags`, `#prompts`) | None | **Clean** |
| `editCustomItem` (`data-act`) | Def `app.js:5488`; site `app.js:5532` | Library (`#tags`, `#prompts`) | None | **Clean** |
| `delCustomItem` (`data-act`) | Def `app.js:5519`; site `app.js:5532` | Library (`#tags`, `#prompts`) | None | **Clean** |
| `addMediaLink` (`data-act`) | Def `app.js:5540`; site `index.html:597` | Library (`#media-list`) | None | **Duplicate** (`V-13`: split from uploaded `#lib-media-assets`) |
| `useMediaInComposer` (`data-act`) | Def `app.js:5577`; site `app.js:5572` | Library (`#media-list`) -> Compose | None | **Clean** |
| `delMediaLink` (`data-act`) | Def `app.js:5554`; site `app.js:5573` | Library (`#media-list`) | None | **Clean** |
| Local Media Library upload & assets (`#lib-upload-btn`, `#lib-upload-input`, `[data-lib-compose]`, `[data-lib-dl]`, `[data-lib-del]`) | `composer-media.js:1410-1412`, `2104-2189` | Library (`#s-library`) | Compose read-only picker | **Duplicate** (`V-13`: delete also mounted in Compose tray) |
| Ideas Kanban Board (`#idea-add-form`, `#idea-add-btn`, `[data-idea-stage-select]`, `[data-idea-move]`, `[data-idea-to-post]`, `[data-idea-del]`) | `composer-media.js:2566-2825` | Library (`#ideas-board-band`) | None | **Clean** |

### 3.16 Settings, Backups & Server Sync (Currently Mounted Inside `#s-library:600-655` -> Target Home `#s-settings`)

| Action / Control | Source (`file:line`) | Single Home Screen | Allowed Link-Only Screens | Current Status |
|---|---|---|---|---|
| `exportCSV` (`data-act`) | Def `app.js:5594`; sites `index.html:603` (posts), `index.html:604` (outreach) | Queue / Outreach or Settings Data Export | None | **Duplicate** (`V-18`: detached from Queue & Outreach inside `#s-library`) |
| `importCSV` (`data-act`) | Def `app.js:5647`; sites `index.html:605` (posts), `index.html:606` (outreach) | Queue / Outreach or Settings Data Import | None | **Duplicate** (`V-18`) |
| `enableNotifications` (`data-act`) | Def `app.js:5806`; site `index.html:610` | Settings (`#s-settings`) | None | **Duplicate** (`V-07`: currently buried inside `#s-library`) |
| Save queue time slots (`#slot-times`, `#slot-save`) | `index.html:614-615`, `app.js:7543-7556` | Settings (`#s-settings`) | Compose hint links to Settings | **Duplicate** (`V-07`: currently buried inside `#s-library`) |
| `exportData` (`data-act`) | Def `app.js:4921`; sites `index.html:619`, `index.html:646`; direct `app.js:6948`, `shell-chrome.js:623` | Settings (`#s-settings` Data Backup) | Cmd+K shortcut; Profile menu should link to Settings | **Duplicate** (`V-06`: cloned in Profile popover + 2 buttons in `#s-library`) |
| `importData` (`data-act`) | Def `app.js:4969`; site `index.html:620` | Settings (`#s-settings` Data Backup) | None | **Duplicate** (`V-07`: buried in `#s-library`) |
| Clear local data (`#reset-data-btn`) | `index.html:621`, `app.js:7505-7509` | Settings (`#s-settings` Danger Zone) | None | **Duplicate** (`V-07`: buried in `#s-library`) |
| Delete server account (`#delete-account-btn`) | `index.html:622`, `app.js:7515-7520` | Settings (`#s-settings` Danger Zone) | None | **Duplicate** (`V-07`: buried in `#s-library`) |
| `backendAuth` (`data-act`) | Def `app.js:6147`; sites `index.html:635` (register), `index.html:636` (login) | Settings (`#s-settings` Server Sign-In) | Link-only `Sign in` CTAs on signed-out panels | **Duplicate** (`V-07`: buried in `#s-library`) |
| `backendPush` (`data-act`) | Def `app.js:6316`; site `index.html:637` (`#be-push-btn`) | Settings (`#s-settings`) | None | **Duplicate** (`V-07`) |
| `backendPull` (`data-act`) | Def `app.js:6403`; sites `index.html:638`, `index.html:650` (`#sync-banner`) | Settings (`#s-settings`) | None | **Duplicate** (`V-07`: appears twice inside `#s-library` L638 & L650) |
| `backendLogout` (`data-act`) | Def `app.js:6177`; site `index.html:639` | Settings (`#s-settings`) | None | **Duplicate** (`V-07`) |
| `changePassword` (`data-act`) | Def `app.js:6196`; site `index.html:640` | Settings (`#s-settings`) | None | **Duplicate** (`V-07`) |
| `forgotPassword` (`data-act`) | Def `app.js:6209`; site `index.html:641` | Settings (`#s-settings`) | None | **Duplicate** (`V-07`) |
| `resetWithToken` (`data-act`) | Def `app.js:6226`; site `index.html:642` | Settings (`#s-settings`) | None | **Duplicate** (`V-07`) |
| `verifyEmailFlow` (`data-act`) | Def `app.js:6246`; site `index.html:643` | Settings (`#s-settings`) | None | **Duplicate** (`V-07`) |
| `clearLocalForNewUser` (`data-act`) | Def `app.js:6007`; site `index.html:651` (`#sync-clear-btn`) | Settings (`#s-settings` Sync Conflict Banner) | None | **Duplicate** (`V-07`) |
| `claimLocalData` (`data-act`) | Def `app.js:6017`; site `index.html:652` (`#sync-mine-btn`) | Settings (`#s-settings` Sync Conflict Banner) | None | **Duplicate** (`V-07`) |

### 3.17 Missing / Target Controls Required by Revamp Blueprint (Not Yet on Disk)

| Action / Control | Target Source | Single Home Screen | Allowed Link-Only Screens | Current Status |
|---|---|---|---|---|
| Dedicated `<section id="s-settings">` container | `index.html` + `app.js:openSection` | Settings (`#s-settings`) | `#nav-settings`, Profile menu, signed-out banners | **Missing** (Chunk 14) |
| Connect-First Lock Gate banner & per-platform lock badge | `app.js` / shell lock guard | Accounts (`#s-accounts`) | Locked live controls in Compose, Queue, WhatsApp, Analytics, Campaigns | **Missing** (Chunk 5) |
| Visible `#nav-accounts` live `Connected` badge & `#nav-whatsapp` `Unread DMs` badge | `app.js:renderNavCounts` + `whatsapp-inbox.js` | Sidebar (`#nav`) | None | **Missing** (Chunk 4 / Chunk 9) |
| Unified single Add/Connect Account sheet (replacing 4 clones) | `index.html` + `app.js` + `composer-media.js` | Accounts (`#s-accounts`) | Link-only `Open accounts` from Compose, Outreach, Onboarding | **Missing** (Chunk 5) |
| Dynamic 19-platform caption variant inputs in `#p-variants-extra` | `app.js` (container exists at `index.html:181`, extra persistence/wiring open) | Compose (`#s-composer`) | None | **Missing** (Chunk 6) |
| Wired `direct-publishers.js` scheduler trigger (10 `$0` channels) | `backend/src/scheduler.js` + Queue delivery panel | Queue (`#publish-queue`) | None | **Missing** (Chunk 7 / backend) |
| Local `$0` Voice & Audio Lab controls | Separate unpause gate (`FEEDBACK.md` Dec 15) | Campaigns & AI / Studio | None | **Missing** (On hold per owner `/grill-me`) |

---

## 4. Duplicate Control Violations Register (No-Repeat Rule Fix List for Chunks 4–14)

### 4.1 True Duplicate Control Violations (Remove / Consolidate)

| ID | Repeated Action / Control | Current Locations on Disk (`file:line`) | Designated ONE Home | Exact Fix & Target Chunk |
|---|---|---|---|---|
| **V-01** | **Add Account** (4 separate creation paths) | 1. `#add-account-btn` (`index.html:309`, `app.js:7462`)<br>2. `#quick-account-form` (`composer-media.js:2192-2292`)<br>3. `#composer-add-account` (`index.html:160`, `app.js:7462`)<br>4. `addAccountConnect` (`index.html:347`, `app.js:3210`) | **Accounts (`#s-accounts`)** | Merge `#add-account-btn`, `#quick-account-form`, and `addAccountConnect` into ONE validated Add/Connect form in `#s-accounts`; replace `#composer-add-account` with a link-only `Open accounts` jump (matching `app.js:7318`). **Chunk 5** |
| **V-02** | **UTM Parameter Builder** (2 tools on same screen) | 1. `Add UTM parameters` (`index.html:166`, `data-act="addUtm"`, `app.js:5119`)<br>2. Auto-UTM Link Builder `#utm-builder-form` (`composer-media.js:3334-3357`, `3443-3500`) | **Compose (`#s-composer` -> `#sig-utm-bar`)** | Remove legacy prompt-based `addUtm` button from `Caption tools` and retire `addUtm` from `ACTIONS`; keep the live-preview `#utm-builder-form`. **Chunk 6** |
| **V-03** | **Theme Toggle** (3 visible triggers) | 1. Sidebar footer `#theme-toggle` (`index.html:89`, `shell-chrome.js:525`)<br>2. Profile popover `[data-profile-act="theme"]` (`shell-chrome.js:476-480`)<br>3. Mobile `#more-sheet` `closeAndTheme` (`index.html:686`, `app.js:7175`) | **Header Profile Popover (`#header-profile-menu`)** (plus `T` key & Cmd+K) | Remove `#theme-toggle` from `.sidefoot` and `closeAndTheme` from `#more-sheet`; wire Profile theme item directly to the theme controller. **Chunk 4** |
| **V-04** | **Keyboard Shortcuts & Search triggers** (3 triggers) | 1. Sidebar footer `#shortcuts-btn` (`index.html:88`, `app.js:6602`)<br>2. Profile popover `[data-profile-act="shortcuts"]` (`shell-chrome.js:481-485`)<br>3. Mobile `#more-sheet` `closeAndShortcuts` & `closeAndCmd` (`index.html:686`, `app.js:7156`, `7173`) | **Header Profile Popover** (Shortcuts, plus `?` key) & **Header `#cmd-open`** (Search, plus `Ctrl+K`) | Remove `#shortcuts-btn` from `.sidefoot` and remove `closeAndShortcuts` / `closeAndCmd` from `#more-sheet`. **Chunk 4** |
| **V-05** | **Legal & External Footer Links** (cloned 3×) | 1. `.sidefoot .shell-links` (`index.html:91`: Website, Help, Privacy, Terms, GitHub)<br>2. Profile popover `.shell-menu-links` (`shell-chrome.js:491-501`: exact 5 links)<br>3. `#more-sheet` (`index.html:686`: Help, Website) | **Sidebar Footer (`.sidefoot`)** on desktop / **Profile Popover** on mobile (never both simultaneously) | Remove duplicated 5-link row from `#header-profile-menu` on desktop (or keep links solely in Profile menu and keep `.sidefoot` strictly to `#sync-line`) and drop redundant `#more-sheet` links. **Chunk 4** |
| **V-06** | **Export Personal Backup** (`exportData` cloned 3×) | 1. `#s-library` Data backup (`index.html:619`)<br>2. `#s-library` `#sync-recovery` (`index.html:646`)<br>3. Profile popover `[data-profile-act="export"]` (`shell-chrome.js:486-489`, `622-624`) | **Settings (`#s-settings` -> Data Backup)** | Replace Profile popover direct `exportData()` call with a link-only jump to `Settings -> Backup`; keep `#sync-recovery` strictly conditional or link to the single Backup button. **Chunk 4 & Chunk 14** |
| **V-07** | **Settings & Server Sync buried inside `#s-library`** + duplicate `backendPull` | 1. `#nav-settings` aliases `#s-library` (`index.html:82`, `app.js:878`, `7157`)<br>2. Notifications, Time Slots, Backups, Server Auth, Clear/Delete Account inside `#s-library` (`index.html:608-654`)<br>3. In-page jump links (`index.html:565-566`)<br>4. Duplicate `Download server data` (`index.html:638` and `index.html:650`) | **Dedicated Settings (`#s-settings`)** | Extract `index.html:608-654` into a dedicated `<section id="s-settings">`; leave `#s-library` strictly for content assets; keep `backendPull` once (hide main button while conflict banner is open). **Chunk 14** |
| **V-08** | **Add Local Assignee modal trigger** (cloned in Compose) | 1. `#s-team` `#emp-open` (`index.html:501`, `data-act="toggleEmployeeForm"`)<br>2. `#s-composer` `#p-add-employee` (`index.html:222`, `data-act="openEmployeeFromComposer"`, `app.js:3396`) | **Team (`#s-team`)** | Replace `#p-add-employee` creation trigger in Compose with a link-only `Manage assignees in Team` jump (matching `#p-team-members` at `app.js:1046-1048`). **Chunk 6 & Chunk 13** |
| **V-09** | **"Save to Contacts" / Contact Sync** (cloned in 5 modules) | 1. `#s-contacts` `#crm-sync-btn` (`contacts-crm.js:788`) & `#crm-add-form` (`800`)<br>2. Outreach row `saveOutreachToContacts` (`app.js:4159`)<br>3. Manual Inbox row `saveInboxToContacts` (`app.js:4395`)<br>4. WhatsApp `#wa-log-contact-btn` (`whatsapp-inbox.js:103`)<br>5. Campaigns `#ai-log-crm` & `#ai-mark-optout-crm` (`campaigns-ai.js:1650-1651`) | **Contacts (`#s-contacts`)** | Auto-upsert contacts through one shared contact service on save/reply/opt-out and replace per-row `Save to Contacts` buttons with a link-only `Open in Contacts` button (matching Sites `#sl-open-contacts`). **Chunk 9 & Chunk 10** |
| **V-10** | **Link-in-Bio split across 2 screens** | 1. `#s-library` Link-in-Bio link CRUD (`index.html:569-579`: `addBio`, `copyBio`, `editBio`, `moveBio`, `delBio`, `copyBioLink`)<br>2. `#s-sites` `Build Link in Bio` & `Edit bio links` (`sites-funnels.js:509-510`, `560-561`) | **Sites & Funnels (`#s-sites`)** | Move `sm-bio` link editor inside Sites & Funnels' Link-in-Bio workflow so links and visual page live in ONE place; replace Library's bio section with a link-only reference if needed. **Chunk 12 & Chunk 14** |
| **V-11** | **Accounts & Connections split into 2 full lists** | 1. `#s-accounts` (`index.html:304-317`: search, filters, list, `Manage connections`)<br>2. Hidden `#s-connect` (`index.html:69`, `319-351`: duplicate search, filter, list, `Back to accounts`, `connectPlatform`, `disconnectPlatform`) | **Accounts (`#s-accounts`)** | Fold BulkPublish/provider summary and inline Connect/Reconnect/Disconnect actions directly onto `#accounts-list` in `#s-accounts`; keep `#connect` hash routing cleanly to `#s-accounts` without a second list. **Chunk 5** |
| **V-12** | **3×3 feed preview** | One Calendar grid, account and workspace scoped | **Calendar (`#s-calendar`)** | **Resolved:** Compose and Queue link to the same grid ([browser evidence](QA-CALENDAR-FEED-GRID.md)). |
| **V-13** | **Media Asset Delete & Split Media Lists** | 1. `#s-library` `#lib-media-assets` (`composer-media.js:1412`, `2104-2189`)<br>2. `#s-composer` `#media-lib-tray` destructive `[data-lib-del]` (`composer-media.js:1386`, `2003`)<br>3. `#s-library` separate `Media links` list (`index.html:592-599`: `addMediaLink`, `delMediaLink`) | **Library (`#s-library`)** | Keep Compose's tray strictly read-only (`Use` / `Add slide` + link-only `Manage in Library`, removing `[data-lib-del]`); unify Uploaded Media Files and HTTPS Media Links under one Media tab in `#s-library`. **Chunk 6 & Chunk 14** |
| **V-14** | **Planner View Switcher (`Queue`/`Calendar`/`In review`) & `New post` bar** | 1. `#s-queue` `.workspace-planner-head` (`index.html:258`) duplicates `#nav` + `#q-chips` `In review`<br>2. `#s-calendar` `.workspace-planner-head` (`index.html:290`) clones the same bar | **Sidebar (`#nav`)** + **Queue `#q-chips`** | Queue header duplicate removed; the canonical chip preserves account/workspace/date. Calendar layout and its existing shortcut remain. **Chunk 13** |
| **V-15** | **Dual Inbox Split & Scattered WhatsApp Links** | 1. `Manual inbox` embedded inside `#s-outreach` (`index.html:376-397`, `addInbox`..`delInbox`, plus per-row `Open WhatsApp` `app.js:4394`)<br>2. `#s-outreach` top `WhatsApp automation` button (`index.html:354`)<br>3. `#s-whatsapp` Shared Inbox (`whatsapp-inbox.js`) + companion panel (`index.html:459-493`) | **WhatsApp / Inbox (`#s-whatsapp`)** for conversations; **Outreach (`#s-outreach`)** for brand outreach | Keep `#s-outreach` strictly for Brand Outreach; move or fold Manual DM/Comment logging under Inbox tabs so users do not hunt across two sections for messages. **Chunk 9** |
| **V-16** | **Two AI DM Simulators stacked on the same tab** | 1. Multi-turn Flow Simulator `#flow-sim-form` (`campaigns-ai.js:1084-1104`)<br>2. Legacy Playbook Sandbox `#ai-sandbox-form` (`campaigns-ai.js:1217-1225`, `1649-1675`) | **Campaigns & AI (`#camp-pane-aidm` -> Flow Simulator)** | Consolidate `#ai-sandbox-form` quick tests (`Try pricing DM`, `Try STOP`, `Try escalation`) into the unified multi-turn Flow Simulator and remove the duplicate second form. **Chunk 11** |
| **V-17** | **`Record metrics` jump repeated 6× in Analytics** | 1. Top link `Record metrics` (`index.html:401`)<br>2. Refresh banner `Record metrics manually` (`index.html:415`)<br>3. 4 `focusStatForm` buttons (`app.js:4577`, `4590`, `4606`, `4723`) | **Analytics (`#s-analytics` -> `#record-metrics-title`)** | Keep ONE top `Record metrics` anchor; only render `focusStatForm` inside the empty-state card (`app.js:4723`). **Chunk 8** |
| **V-18** | **Detached Posts/Outreach CSV Import & Export in Library** | 1. `#s-library` `exportCSV`/`importCSV` for posts & brands (`index.html:600-607`)<br>2. Contrast: Analytics (`index.html:450`), Contacts (`contacts-crm.js:789-791`), Competitors (`competitors.js:1229`) host CSV on their own screens | **Domain screen** (Queue/Outreach) OR **Settings -> Import/Export** | Move Posts/Outreach CSV controls out of `#s-library` into Settings Data Portability (alongside JSON backup) or onto Queue/Outreach so CSV ownership is consistent. **Chunk 14** |
| **V-19** | **Dead & Redundant `const ACTIONS` Entries** | 1. Dead: `cycleOutreach` (`app.js:4196`, `7179` — 0 callers)<br>2. Redundant in `ACTIONS`: `addEmployee` (`app.js:3397`, `7179`, form submit only `app.js:5934`) and `openAssigneeWorkspace` (`app.js:1051`, `7179`, direct click listener only `app.js:1048`) | `const ACTIONS` (`app.js:7179`) | Delete dead `cycleOutreach` function + registry key; either remove `addEmployee` / `openAssigneeWorkspace` from `ACTIONS` or wire them via `data-act` consistently. **Chunk 13 / Cleanup** |
| **V-20** | **Overview Growth Nav-Clone Card (`#overview-growth-card`)** | `#overview-growth-card` (`campaigns-ai.js:1966-2006`) mounts 5 buttons (`Contacts CRM`, `Competitors`, `Sites & Funnels`, `Campaigns & AI`, `WhatsApp Inbox`) duplicating the sidebar nav | **Sidebar Navigation (`#nav`)** | Remove `#overview-growth-card` from `#s-dashboard` so Overview stays focused on daily work (Next in Queue, Streak, Rollup, Follow-ups Due, Followers). **Chunk 8** |

### 4.2 Allowed Link-Only References (Keep — Not Violations)

Per Master Prompt Section 7, linking from one screen to another action's home is allowed when it does **not** clone the form, modal, or mutation control:

| # | Control | Where It Appears (`file:line`) | Links To Home | Why Allowed |
|---|---|---|---|---|
| 1 | `New post` CTA | Overview (`index.html:102`), Queue (`index.html:258`), Calendar (`index.html:290`) | Compose (`#s-composer`) | Link-only entry point (`openSection("composer")`); no cloned composer fields |
| 2 | `View queue`, `Open drafts`, `In review`, `Ready to publish` | Overview (`index.html:106`, `112-114`, `workspace.js:22-55`) | Queue (`#s-queue`) | Filtered link-only jump into Queue |
| 3 | `Open follow-ups due` | Overview (`index.html:123`, `workspace.js:40-45`) | Outreach (`#s-outreach`) | Filtered link-only jump into Outreach |
| 4 | `Open analytics` | Overview (`index.html:128`) | Analytics (`#s-analytics`) | Link-only jump from Followers preview card |
| 5 | `Open WhatsApp Automation` (WhatsApp Business selected) | Compose (`index.html:196`) | WhatsApp (`#s-whatsapp`) | Contextual guardrail explaining WhatsApp isn't a feed post; link-only |
| 6 | `Open accounts` (missing cross-post / outreach sending account) | Compose (`app.js:7318`), Outreach (`index.html:363`) | Accounts (`#s-accounts`) | Link-only empty-state redirect (contrast with `#composer-add-account`, which is a violation) |
| 7 | `View workspace members` (`#p-team-members`) | Compose (`app.js:1046-1048`) | Team (`#s-team`) | Link-only jump when workspace selected |
| 8 | `Open Contacts` (`#sl-open-contacts`, `[data-open-contacts]`, Outreach link) | Sites (`sites-funnels.js:551`), Campaigns Flow Sim (`campaigns-ai.js:890`), Outreach (`index.html:354`) | Contacts (`#s-contacts`) | Link-only jump to inspect captured leads/contacts |
| 9 | `Sign in to the server` / `Open sign-in settings` | Connect (`index.html:333`), Analytics (`index.html:414`), Team (`index.html:515`), Queue (`app.js:2324`, `3678`), WhatsApp (`whatsapp-inbox.js:69`) | Settings (`#s-settings`) | Link-only auth prompt when signed out; no cloned login form |
| 10 | `Open connections` (Analytics refresh error banner) | Analytics (`index.html:413`) | Accounts (`#s-accounts`) | Link-only recovery step when provider not connected |
| 11 | Onboarding step jump buttons (`Compose`, `Open queue`, `Connections`) | Overview (`app.js:6830-6839`) | Compose, Queue, Accounts | Link-only guided checklist |
| 12 | Notification items (`[data-notif-idx]`) | Header Notifications (`shell-chrome.js:370`, `590-603`) | Queue, Campaigns, Outreach, Contacts | Link-only inbox jump to the item needing attention |
| 13 | Command Palette (`dialog#cmd`, `Ctrl+K`) | Global (`app.js:6940-7038`) | All sections & records | Global keyboard launcher; never renders duplicate forms |
| 14 | Cross-module draft handoffs (`Turn into post`, `Draft counter-post`, `Create post draft`, `Use in Compose`) | Library Ideas (`composer-media.js:2607`), Competitors (`competitors.js:1596`, `1725`), Library Media/Templates (`composer-media.js:1410`, `app.js:5532`, `5572`) | Compose (`#s-composer`) | Pre-fills Composer and navigates to Compose's single save/schedule flow |

---

## 5. State Transitions Lock Table

Every stateful object in OmniSocial must obey these exact transitions across UI, local storage, and backend APIs (`app.js`, `backend/src/connect-team.js`, `whatsapp-inbox.js`, `contacts-crm.js`, `campaigns-ai.js`). Invalid transitions must be rejected with a plain English reason.

| Domain | Allowed States | Permitted Transitions | Guards / Forbidden Transitions | Disk Citation |
|---|---|---|---|---|
| **Post Status** | `draft`, `review`, `ready`, `posted` | `draft -> review` (all roles)<br>`draft -> ready` (local mode, or team admin/owner with valid date + Reel/Short video check)<br>`review -> ready` (admin/owner via `decideTeamReview`, or authorized client share link with `may_change_status=true`)<br>`review -> draft` (changes requested / edit)<br>`ready -> review` (client `changes` decision or team review return)<br>`ready -> draft` (manual revert, or automatic on workspace delete)<br>`ready -> posted` (verified scheduler delivery OR explicit local manual mark)<br>`posted -> draft` (only via new copy from `recyclePost` / repeat rule; original stays `posted`) | **Forbidden:** Marking `ready` without valid date/time; marking Reel/Short `ready` without attached video; editor/viewer setting `ready` in team workspace (`backend/src/connect-team.js`); auto-marking `posted` on failed/uncertain API response; cross-posting directly to `posted` (`app.js:7339`). **Rule:** `Ready` never means `Published`. | `app.js:322`, `1335`, `2456-2540`, `2616`, `7105-7140`, `7339`; `backend/src/connect-team.js:1059` |
| **Connection Status** | `unconnected` (`disconnected`), `pending`, `connected`, `reconnect_needed`, `disconnected` *(plus non-OAuth display states: `local_mark`, `manual`)* | `unconnected -> pending` (OAuth start)<br>`pending -> connected` (provider callback verified)<br>`pending -> disconnected` (cancelled/expired state)<br>`connected -> connected` (`pending_reconnect=true` while re-auth in flight; keeps active connection intact)<br>`connected -> reconnect_needed` (token expired or refresh failed)<br>`reconnect_needed -> pending -> connected` (targeted reconnect of only the affected account)<br>`connected / reconnect_needed / pending -> disconnected` (deliberate user disconnect, member removal, or role demotion below admin)<br>*Local-only:* `unconnected <-> local_mark` (never treated as server `connected`) | **Forbidden:** Treating `local_mark` or saved handle as `connected`; letting a failed refresh on one account break other accounts; leaving tokens in DB after `disconnected`; connecting `manual` platforms (Facebook Group, Skool) via fake OAuth; allowing editor/viewer to connect/disconnect workspace accounts. | `app.js:3150-3285`; `backend/src/connect-team.js:259-299`, `412-453`, `649`, `906`, `948-965`, `1241-1248`, `1286-1290` |
| **Team Invite Status** | `invited`, `active`, `expired` (derived from `invite_expires_at`), `replaced`, `cancelled`, `removed` | `none -> invited` (owner/admin creates 7-day single-use hashed token)<br>`invited -> replaced` (`replacePendingInvite` issues new `invite_revision`, invalidating old token)<br>`invited -> expired` (clock passes `invite_expires_at`, 7 days)<br>`invited -> active` (`POST /accept` with exact signed-in email + matching token + unexpired)<br>`invited / expired -> cancelled` (`DELETE /members/:id`)<br>`active -> removed` (`DELETE /members/:id` or `POST /leave`) | **Forbidden:** Accepting an invite with a different email; accepting an expired or replaced token; promoting an `invited` (not yet `active`) member to `owner`; removing or demoting the last active `owner`; admin inviting/replacing/removing another `admin` or `owner`. | `app.js:3496-3552`, `3833-3945`; `backend/src/connect-team.js:1149-1294` |
| **Outreach Status** | `sent`, `followup`, `followup2`, `replied`, `closed` *(plus orthogonal `blocked` DNC registry)* | `sent -> followup -> followup2 -> replied -> closed` (normal forward progression)<br>Any open state -> backward status (allowed correction without faking a new DM; dates validated chronologically)<br>`closed -> sent / followup / followup2` (requires explicit confirm; `closed -> sent` resets follow-up dates)<br>Any brand -> `blocked` (Do Not Contact opt-out blocks further status progression until explicitly unblocked) | **Forbidden:** Progressing a `blocked` (DNC) brand without unblocking (`allowOutreachStatus`); auto-sending messages from Outreach; allowing future dates or out-of-order status dates on CSV import. | `app.js:323-324`, `3949-4065`, `4215-4260`, `5772-5782` |
| **Inbox Thread Status** | **Manual Inbox:** `new`, `read`, `replied` (`reply_confirmed`), `closed`<br>**Shared WhatsApp Inbox:** `unread` / `open`, `assigned`, `human_takeover` (`botMuted=true`) / `automation_active` (`botMuted=false`), `resolved`<br>**WA Receipts:** `received`, `draft`, `local_preview`, `template_preview`, `queued`, `sent`, `delivered`, `read`, `failed` | **Manual Inbox:** `new -> read` (mark read or save reply draft); `read -> replied` (`recordInboxReply` after explicit human confirm that reply was already sent externally); `read/replied -> closed`; `closed -> read` (or `replied` if `reply_confirmed`)<br>**WhatsApp Inbox:** `unread -> open` (select thread); `unassigned <-> assigned` (`POST /assign`); `automation_active <-> human_takeover` (`POST /takeover` toggling `botMuted`); `open -> resolved <-> open`; 24h CSW window `open -> expired` (locks free-form reply, requires approved template + billable confirmation) | **Forbidden:** Treating a saved Manual Inbox draft as sent (`reply_confirmed=false` until confirmed); sending free-form WhatsApp text after 24h CSW closes; sending billable WhatsApp template without explicit guard confirmation; letting bot auto-reply while `human_takeover` (`botMuted=true`) is active; showing local preview receipts as live Meta delivery. | `app.js:4364-4455`; `whatsapp-inbox.js:81-104`, `194-208` |
| **Onboarding & Connect-First Lock State** | `arrived`, `onboarded`, `locked`, `partially_unlocked`, `active` | `arrived -> onboarded` (user dismisses/completes initial workspace orientation or chooses local manual mode `chooseManualPublishing`)<br>`onboarded -> locked` (signed in or targeting live publishing with `0` verified provider connections — live delivery, live WA replies, live analytics refresh stay locked)<br>`locked -> partially_unlocked` (`>=1` verified account connected — connected platforms unlock live delivery/sync; unconnected platforms stay locked per-platform)<br>`partially_unlocked -> active` (all selected publishing/inbox channels verified and healthy)<br>`active / partially_unlocked -> locked` (last verified account disconnects or enters `reconnect_needed`) | **Forbidden:** Treating starter sample accounts (`STARTER_ACCOUNTS`) or `local_mark` ticks as `partially_unlocked` or `active`; blocking local offline drafting, previews, manual calendar, Contacts CRM, or Sites builder when `locked` (see Hybrid Lock decision in Section 6). | `app.js:6819-6845` (current 3-step onboard); target Connect-First gate in Chunk 5 |
| **Growth Modules (Addendum)** | **Contacts CRM:** `lead`, `qualified`, `proposal`, `customer`, `opted_out`<br>**Ad Campaigns:** `draft`, `pending_approval`, `approved`, `paused` | **Contacts:** Any stage <-> any stage via pipeline move/edit; `opted_out` (DNC) toggle sets/clears opt-out across timeline<br>**Campaigns:** `draft -> pending_approval -> approved <-> paused` (`Approve spend` requires explicit owner spend-cap gate) | **Forbidden:** Launching or approving an ad campaign straight from `draft` without spend-cap approval; spending real money in local browser mode; messaging an `opted_out` contact in DM flows. | `contacts-crm.js:9-35`; `campaigns-ai.js:675-695`, `811-824` |

---

## 6. Reconciled Disagreements Note

Two historical conflicts existed across OmniSocial's older docs, backend error strings, and newer revamp specs. Both are reconciled below so Chunks 4–14 build against one consistent rule set:

### 1. Tool UI Language: Roman Urdu vs. Plain English
- **Where the conflict came from:** Early architecture notes (`FLOW-LOGIC.md`, Dec 12) and several legacy backend API error responses (for example `backend/src/connect-team.js:961` `"Ye account disconnected hai, pehle connect karo"`, `:963`, `:1182`, `:1184`, `:1216`, `:1305`) were written in Roman Urdu. Later owner decisions (`docs/product/FEEDBACK.md` Dec 13 and Dec 15, plus `docs/product/HUMAN-TOUCH.md`) locked the workspace UI to plain, natural English (`/humanizer` standard) and explicitly forbade surfacing raw Roman Urdu API errors in the interface.
- **Reconciled rule for Chunks 4–14:**
  - **100% of OmniSocial's workspace UI** (navigation labels, buttons, empty states, toasts, confirmation dialogs, and surfaced server error messages) **must be plain, natural English**.
  - Legacy Roman Urdu error messages in `backend/src/` must be translated or mapped to plain English before display (never shown raw to workspace users).
  - Roman Urdu remains strictly scoped to the optional **WhatsApp customer-reply language** inside the separate `whatsapp-tool` assistant (`index.html:490`, replying in Roman Urdu to Urdu messages and English to English messages) and historical developer comments.

### 2. Local Browser Mode vs. Signed-In Connect-First Lock Gate (Hybrid Resolution)
- **Where the conflict came from:** OmniSocial's original positioning (`index.html:10`, `FLOW-LOGIC.md`) promises *"No login, data stays in your browser"* so a brand-new creator can try drafting, previewing, and planning immediately at `$0`. At the same time, Section 7.1 and owner feedback (`FEEDBACK.md` Dec 12–13) require a **Connect-First Lock Gate** so nobody mistakes a local handle or a `Ready` badge for a real connected provider or published post.
- **Reconciled hybrid rule for Chunks 4–14:**
  - **Keep local-first creative and planning tools unlocked with zero forced login:** Overview, Compose drafting/previews/media, Queue/Calendar manual planning, Brand Outreach, Contacts CRM, Competitors manual/public benchmarks, Sites & Funnels, Library/Ideas, and AI DM/MCP local sandbox work right away in the browser, visibly labelled `Local · browser only` and `Ready does not mean published`.
  - **Enforce the Connect-First Lock Gate strictly on live external capabilities:** Automatic publishing (`Ready` auto-delivery), live WhatsApp customer replies, live provider analytics refresh (`refreshLiveAnalytics`), auto-suggested competitors from connected profiles, live ad launch, and online Team workspaces stay **locked** until the user signs in and verifies `>=1` real provider connection (and **per-platform** for each destination account).
  - **One honest escape hatch:** During onboarding, users who intentionally publish by copy-paste can choose `Use manual publishing` (`chooseManualPublishing`, `app.js:6842`), which satisfies onboarding as `Manual · local only` without ever falsely marking any account `Connected` or unlocking server delivery.

## Dec 17 verification addendum (r232)

The tables above are the historical baseline, not current source-line evidence. The current sidebar groups are Daily work, Conversations, Growth, and Workspace. Settings has its own route. Accounts owns the primary entry to Connections; Manual inbox, WhatsApp, and Outreach have separate destinations. Help and support opens the existing desk from Workspace in the sidebar or More on mobile. Search opens that same desk, and the former account-menu duplicate is gone. Small-desktop route targets use 40 px (44 px for touch) in both sidebar modes; no Calendar columns or approved brand assets changed. The full duplicate-action inventory and route redesign are not marked complete.

## Dec 19: canonical action placement

| Job | Canonical home | What changed elsewhere |
|---|---|---|
| Choose and apply a caption template | Library → Captions and prompts | Composer Caption tools links to the list instead of rendering a second list. Bulk paste remains a Composer action, not a duplicate of CSV import. |
| Read WhatsApp or manage its workspace | WhatsApp; the existing account-scoped reader may also appear in Inbox | Inbox's WhatsApp source keeps one contextual link. Outreach's unrelated footer and Inbox's unrelated Analytics/Accounts footer were removed. Comments, Accounts, Analytics and Outreach retain their own destinations. |
| Export a Personal backup | Settings → Data backup | Sync recovery focuses the existing backup section instead of offering a second export button. |
| Look up suggested posting times | Overview → Suggested posting times | Search now opens and focuses that disclosure instead of targeting its removed heading. |

These rows update the relevant current actions. Historical duplicate counts above are not a fresh complete audit.

Sidebar follow-up: **More tools** groups the entry to Campaigns & AI and Sites & Funnels on desktop. Neither route nor data model is merged; direct URLs, search and the mobile menu retain the separate destinations.

### Assistant and support
- **AI Assistant** is a workspace destination in the sidebar, mobile More, and universal search. Known written shortcuts link to the exact existing destination. Chat messages don't execute product actions. The optional handoff uses the existing Compose caption workflow in the same draft scope, with an explicit choice before replacing text.
- **Help and support** is pinned in the desktop sidebar footer and under Workspace on mobile. Search and Assistant can open the same desk. All entries open the same private support desk. The old profile-menu entry is removed.
- **Campaigns:** The same tools wrap on narrow screens instead of hiding later options offscreen; their panels and drafts are unchanged.

The Profile menu is for the signed-in identity, Settings and personal utilities. Accounts and Team belong in Workspace navigation and are no longer repeated in Profile. Compose shows its current workspace without opening Schedule and team.
