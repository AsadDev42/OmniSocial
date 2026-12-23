# Sync

A signed-in workspace is the same on every device. Everything is saved in the browser first, then sent. Without a server login nothing here runs and nothing changes.

## The two roads

1. `/api/sync` (older, code in `app.js`): posts, brands, messages, saved sets, media links, bio links, numbers, account notes. One list each, private to the account.
2. `/api/workspaces/:id/records` (code in `sync-records.js` and `backend/src/sync-records.js`): everything else, and the fields of the older lists that have no column on the server. One JSON record for each item.

`sync-records.js` runs both, one after the other. A server without the second road (`record_sync_schema` is missing in `/health`) works as before, with the buttons under Settings, Server login.

## When

- 2.5 seconds after a change, at most 15 seconds after the first one.
- When the window gets focus or the connection is back, and every minute while the window is visible.
- Only one tab does the work.
- A list is not replaced while someone types on its page or has a dialog open. It is taken over a few seconds later.
- Offline changes stay in the browser and are sent later.

## How two versions are joined

Each side is compared with the last version both knew.

- Changed on one side: that version is used.
- Changed on both sides, different fields: both changes stay. Lists inside a record (pages, blocks, steps, messages) are joined by the `id` of their items.
- The same field changed on both sides: the newer one is used, the other text is listed under Settings, Server login, Changed on two devices, with Use this version. A post keeps both texts as two posts.
- Deleted on one side, untouched on the other: it is removed and listed with Bring back.
- Deleted on one side, changed on the other: it stays.
- Items that were never sent are never removed.
- A list that vanished from the browser is fetched again. It does not empty the server.

The lists of set-aside versions are kept in the browser only (IndexedDB `omni-sync`).

## Who sees what

- *Team*: one copy for everybody in the server workspace. A viewer reads and can not change it.
- *Team, not for viewers*: the same, but a viewer does not get it.
- *Own*: only for the account that is signed in.

If the server workspace has more members and this browser already holds contacts, sites, campaigns, competitors or chats, the app asks once before it shares them.

Every workspace in the browser has its own login and its own sync state. The same login can not be used in two workspaces of one browser. If someone else signs in, the data that is already there moves to a workspace of its own.

A post without a team is private. Its extra fields are *own*. In a shared team its files stay on the device where they were added.

## Limits of the server

2 MB for one record, 200 records in one push, 500 in one page, 20,000 records and 60 MB for one workspace or account, 240 reads and 120 writes a minute. Text or fields that look like a password, token or key are refused, and the item is listed under Only on this device.

## Files

Photos and videos go to the media storage of the server (`/api/media`), images up to its limit of 10 MB. The record of kind `file` connects the local file with the file on the server. Without media storage, or when a file is too big, the other device says "The file is on the device where you added it". Files of WhatsApp chats stay on their device.

## A new kind

One line in `KINDS` in `sync-records.js` and one in `KINDS` in `backend/src/sync-records.js`. Fields the app does not know are carried along. The page has to read its key again when a `storage` event names it, or it could save an old list over a new one.

## Every storage key

### Older road

| Key | What |
| --- | --- |
| `sm-posts` | Posts. Files, live link, assignee and other new fields: `post-more` (own) and `team-post-more` (team) |
| `sm-outreach` | Brands. Person, email, contact and other new fields, and brands not written to yet: `brand-more` |
| `sm-inbox` | Messages and comments. Linked post, draft, date of the DM: `message-more` |
| `sm-custom` | Saved sets. Folder, use: `saved-set-more` |
| `sm-bio` | Bio links. Hidden: `link-more` |
| `sm-media`, `sm-stats`, `sm-notes`, `sm-connected` | Media links, numbers, account notes and marks |

### Records

| Key | Kind | Who | Stays on the device |
| --- | --- | --- | --- |
| `sm-contacts` | `contact` | Team | |
| `sm-sites` | `site` (pages, funnels, leads) | Team | |
| `sm-campaigns` | `campaign` (with ads) | Team | |
| `sm-ad-templates` | `ad-template` | Team | |
| `sm-site-blocks` | `site-block` | Team | |
| `sm-competitors` | `competitor` | Team | |
| `sm-competitors-meta` | `competitor-setup` | Team | |
| `sm-ai-dm` | `voice` | Team | `llm` (which AI is connected) |
| `sm-outreach-templates` | `template` | Team | |
| `sm-ideas` | `idea` | Team | |
| `sm-signatures` | `signature` | Team | |
| `sm-saved-replies` | `saved-reply` | Team | |
| `sm-assignees` | `person` | Team | |
| `sm-brands` | `group` | Team | `active` |
| `sm-brand` | `look` (logo, colours, fonts) | Team | |
| `sm-reviews` | `reviews` | Team | |
| `sm-topics` | `topic` | Own | The posts a topic plans are normal posts and travel as posts |
| `sm-links` | `short-link` | Team | Counted links have their own address, `/api/short-links` |
| `sm-comment-posts` | `comment-post` | Team | Likes, shares and totals, and rows read from a connected account |
| `sm-media-files` | `library-file`, `file` | Team | |
| `sm-wa-local-threads` | `wa-chat` | Team, not for viewers | |
| `sm-wa-thread-meta` | `wa-chat-note` (labels, notes) | Team, not for viewers | |
| `sm-wa-saved-replies` | `wa-reply` | Team, not for viewers | |
| `sm-wa-tools` | `wa-tools` | Team, not for viewers | |
| `sm-wa-local-rule-drafts` | `wa-rules` | Team, not for viewers | |
| `sm-whatsapp` | `wa-setup` | Team, not for viewers | |
| `sm-outreach-drafts` | `brand-draft` | Own | |
| `sm-accounts-list` | `account` | Own | |
| `sm-team` | `team-work` | Own | |
| `sm-prefs` | `prefs` | Own | Role, photo, look, clock, muted notices, reminders, quiet hours, last settings tab, queue times by weekday and for single accounts |
| `sm-queue-slots` | `queue-times` | Own | |
| `sm-tz` | `time-zone` | Own | |
| `sm-streak-goal` | `goal` | Own | |
| `sm-notif-state` | `seen` | Own | Whether alerts are allowed |
| `sm-ai-chats` | `assistant-chat` | Own | |

### Not in this sync

| Key | Why |
| --- | --- |
| `sm-outreach-opt-outs` | Left out on purpose. It is connected to its own server address, `/api/outreach/opt-outs` |
| `sm-backend`, `sm-backend-token`, `sm-backend-host`, `sm-ai-dm-keys`, `sm-pending-invites`, `sm-team-invite` | Sign-in and keys. Never sent |
| `sm-theme`, `sm-theme-version`, `sm-sidebar`, `sm-locale`, `sm-time-format`, `sm-shortcuts-off`, `sm-queue-sort`, `sm-team-tab`, `sm-wa-tab`, `sm-sites-view-v1`, `sm-sites-selection-v1`, `sm-chat-collapsed`, `omni-calendar-list-view`, `wt-*` | How this device shows the app |
| `sm-me`, `sm-profile-name`, `sm-notif-prefs-local`, `sm-dismissed-announcements`, `sm-shell-notif-read` | The person at this device |
| `sm-composer-draft`, `sm-composer-draft-v2`, `sm-composer-workspace`, `sm-bulk-text`, `sm-recent-platforms`, `sm-try-caption`, `sm-wa-server-drafts`, `sm-crm-drafts` | Unfinished text |
| `sm-demo`, `sm-demo-off`, `sm-demo-removed`, `sm-demo-toast` | Sample data. A sample record travels only after someone made it their own |
| `sm-sync-state`, `sm-sync-touched`, `sm-sync-rows`, `sm-sync-hashes`, `sm-local-owner`, `sm-workspace-id`, `sm-save-marker`, `sm-last-backup`, `sm-onboard-done`, `sm-share-seen`, `sm-connect-return`, `sm-whatsapp-url`, `sm-probe`, `omni-ws*` | Bookkeeping of this browser. The sync state is not in a backup either |
| `sm-employees`, `sm-custom-accounts`, `sm-account-overrides`, `sm-media-library` | Old forms that the app reads once and saves in a newer key |
| `sm-reminders`, `omni-funnel-leads` | Names of locks between tabs, no data |
