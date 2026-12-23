## Decisions
- **An existing owner only.** The server could make an admin the main owner in one step. The app asks for the role Owner first, so one click never gives two kinds of power.
- **The question is built from the connections of the team.** The sentence about personal posts appears for direct accounts, and the sentence about BulkPublish only when it is connected. A test runs the real scheduler to keep the first sentence true.
- **The answer of the server decides.** The label changes only when the server returns the new main owner. When the role changed in the meantime the server refuses, the reason is shown and the list loads again.
- **No undo.** Only the new main owner can give it back. The question says so before it happens.
- **The offer to install is kept, not shown at once.** The browser offers it at a moment of its own. The app holds the offer until the person opens Settings, and uses it once. The small bar that Chrome can show by itself on Android therefore stays away, as in the old app.
- **"Installed" needs a confirmation.** Accepting the question of the browser is not yet an installation, so the text waits for the `appinstalled` event.
- **Safari keeps the data of an installed app apart.** The steps for iPhone, iPad and Mac say that the app starts empty and lead to Backup.
## Not included
- A banner that asks people to install. The place in Settings is enough and does not interrupt.
- The remaining items on the list: see the plan.
