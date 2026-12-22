## Why
The owner went through the live app and found tasks that could not be finished: no way to upload a photo or video while writing a post, no comment to DM, a funnel section with missing steps, a Settings page that scrolled instead of opening a tab, a side bar that jumped, posts on Today that could not be moved, and no second workspace. The Ads & Campaigns page had been removed by mistake. The request was to find and fix everything of this kind without being told each one.
## What Changes
- Write a post takes photos and videos from the computer, by drop, by paste or from the library.
- A post can carry a Comment to DM rule, while writing it or after it is posted. Without a server the app lists who is waiting for the message; with a server and an approved Meta account the server sends it.
- Several workspaces in one browser, one for each brand or client, each with its own data.
- Settings opens one tab at a time, has its own address for each tab, and gains settings for time, new posts, queue times, AI replies, privacy and shortcuts.
- Ads & Campaigns is back, linked to funnels, contacts and saved reply answers.
- Sites & Funnels gains templates, pictures, forms with a destination, versions and a full page editor.
- Connecting an account names what is needed first, and shows the platform's real answer afterwards.
- Queue, Calendar, Messages, Comments, Outreach, Contacts, WhatsApp, Library, Analytics, the assistant and the bell are completed and agree with each other.
- One look and one kind of movement on all pages. Today keeps its approved look.
## Impact
Browser app and server. The server gains migration 44 (`comment_dm` on posts, post links for rules). An older server keeps working: the app asks `/health` first and keeps the rule in the browser when the server does not know it. Existing `sm-*` data stays where it is and becomes the first workspace. Photos, site pictures and WhatsApp files are in IndexedDB.
