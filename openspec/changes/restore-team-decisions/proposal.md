## Why
Commit `64a4794` (Dec 19) removed 579 functions from `app.js`. The owner saw the list of lost features and chose group A first. v110 already rebuilt two parts of it: connecting accounts, and the do-not-contact list inside the browser. Three parts are still missing, and the server still supports all of them:
- An owner or admin cannot approve a team post or ask for changes with a note, and the two-approval rule cannot be switched on. With the rule on, "Change status" only returns an error.
- When the server is not sure that a post went out, the post is held. The app offers only "Requeue", which the server refuses, so the post stays stuck.
- The do-not-contact list is saved in one browser. Another device can still show a reminder for that brand.
## What Changes
- **Review** on team posts in Queue: read the exact post, see what the team said, then approve it or send it back with a note.
- **Approval rule** in My team: an owner can require two people other than the author.
- **Check delivery** on a held post: record "it is published" or "it is not there". Requeue shows only when the server allows it.
- The do-not-contact list is kept with the signed-in account as well as in the browser.
## Impact
Browser app only. New files `team-approval.js`, `delivery-check.js`, `outreach-stops.js` and `team-approval.css`, with small calls from `app.js`. No API or database change. Today, Connect, Calendar and Write a post are not touched.
