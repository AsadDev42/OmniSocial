## Why
Commit `64a4794` (Dec 19) removed 579 functions from `app.js`. Group A of the list of lost features is back. Checked against v110, two everyday tools are still missing, and one thing that only the server remembers now gets in the way:
- A post can repeat every 7, 14 or 30 days, but nobody can say when the repeat ends. "Stop all series" is the only way to stop one, and for a team post it changed only this browser, so the server brought the repeat back.
- Queue times are the same for every account. An account that posts at its own hours cannot use Next free time.
- The server refuses the whole list of personal posts when one of them has a last day, or a YouTube title from the old title field, that the app does not send back. From then on no personal post is saved online.
## What Changes
- **Last day** under Repeat in Write a post, with the number of copies that still fit. Queue, the post details and CSV files show and carry it.
- **Stop repeating** in the menu of a single post, with Undo. For a team post it is done on the server.
- A repeating team post that someone marks as posted by hand gets its next draft for the team.
- **Times for** in Settings, Queue times: all accounts, or one account with times of its own, also by weekday.
- Personal posts sync again when the server holds a last day or an old YouTube title. The old title appears in the Title field of today.
## Impact
Browser app only. No API or database change, no new file for the app to load. Today, Analytics, Connect and the ads page are not touched.
