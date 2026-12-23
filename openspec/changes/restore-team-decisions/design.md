## Decisions
- **One Review button, one dialog.** The old card had up to four buttons. The dialog shows the caption that will be published, the team's opinions and the decision together, so nobody approves a post without seeing it.
- **The version decides.** Every opinion and decision sends the `review_decision_version` of the post on screen. When the server answers 409, the app loads the new version and opens the dialog again with a message. It never repeats the decision by itself.
- **"Change status" uses the same path.** Review to Ready opens the dialog. Ready to Review under the two-approval rule goes through `reopen`.
- **A held post is read again before a decision.** The dialog asks for that one post, sends the id of the attempt it showed, and never sends or retries the post. "It is published" is offered only when the server says the saved post is the one that was sent.
- **Do not contact: stopping wins.** A brand on either side is added to the other. A brand is removed only when the person pressed "Allow again", here or on another device that had already shared it. If the server cannot be reached, the list in this browser stays in force and is sent later.
- **Whose list it is.** The list is shared only when this browser's data belongs to the signed-in account (`sm-local-owner`), the same rule as other personal data.
- **One server fix.** "Return to review" writes an entry with its own id in the post history, and the edit check refused entries with more than a date and a text. So a returned post could not be edited. The check now accepts that id, in its exact form only. Everything else uses the server as it was.
## Not included
Team video, client review history and the other groups on the list. The owner has not chosen them yet.
