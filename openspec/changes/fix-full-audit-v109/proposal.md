## Why
The owner asked for a full audit: the funnel had no clear path from the other pages, WhatsApp settings looked real but did nothing, platforms disagreed about what was connected, and phone screens overlapped. The audit also found that signing in to a backend broke public YouTube comments and hid the real reason for WhatsApp and Meta errors, because the shared session functions left `app.js` in commit `64a4794` (Dec 19).
## What Changes
- Sites & Funnels opens on a map: where people come from, the steps they see, and the stage each lead reached. People from Messages, Comments, WhatsApp and Outreach join only when the owner picks them. Share links carry a source tag that comes back with the lead.
- WhatsApp has four tabs with working controls: replies, keyword-to-lead rules, follow-up reminders, chat link, broadcast numbers and business profile.
- Messages and Comments stay separate in the sidebar, the More sheet and the bell.
- Accounts, Connect and Write a post report the same connection state. The demo is labelled as a demo.
- Session guard, error status and code, and English error text return to the backend request function.
- My team brands and Settings switches change something real or are gone.
- Layout fixes from 360 to 1440 pixels, light and dark, including the desktop sidebar that scrolled away.
## Impact
Browser app only. No API or database change. Old `wt-*` browser keys move to `sm-*` names on first load and are included in backups.
