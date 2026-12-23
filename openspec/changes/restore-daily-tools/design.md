## Decisions
- **One rule for the next copy.** `nextRepeat` gives the day of the next copy and says whether the repeat has ended. All the places that make a copy use it. A copy may fall on the last day itself.
- **Not knowing is not the same as empty.** A post that never got a last day from the server keeps the field undefined and never sends it as empty. The server then refuses, and the app asks for the posts again before it sends.
- **Stopping belongs to the server for a team post.** The app uses the repeat address of the server, and changes the browser only after the answer.
- **Own times sit with the other choices.** They are saved in `sm-prefs`, under `queue.accounts`, by platform and account name. They go to the other devices of the person and into a backup without a new record.
- **Own times start as a copy.** Switching them on changes no time until one is edited. Switching them off returns to the times of all accounts, with Undo.
- **They follow the account.** A new account name keeps its times. A new workspace made from another one does not take them, because they belong to that client.
- **An old YouTube title is shown, not dropped.** A draft moves it to the Title field and clears the old place, so the post can go out by itself. A planned post keeps it in both places, because the server does not let that change without going back to draft.
## Not included
- The server has its own list of times for each account (`/api/channel-slots`). Only a kind of repeat that the app does not offer uses it, so the app keeps no second copy there.
- The remaining groups on the list: see the plan.
