## Decisions

- Use the raw stored Inbox snapshot this tab actually loaded or last saved, as with other browser records. Don't rebase another tab's changes automatically. Successful journal saves update the retained snapshot.
- Validate the actor, active message, browser data and write before closing the reply dialog. A rejected write leaves the text in its original editor and is announced inline. Existing owner gates continue to close and clear private content on a session change.
- The reply stays unsent. No additional persistence or clipboard action is forced. UI/UX Pro Max's inline error and retry guidance fits the existing shared dialog.
