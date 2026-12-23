## Why
Two items on the list of features that commit `64a4794` removed are still missing in v110:
- A team can have several owners, but only the main owner can delete the team and set its e-mail reports. The server can move this to another owner. The app has no way to ask for it, so a main owner who leaves takes it along.
- OmniSocial can be installed as an app, but nothing in the app says so. On an iPhone or a Mac people also need to know that the installed app starts empty.
## What Changes
- **Make main owner** in the menu of another owner on My team, with a question that names the consequences. The label **Main owner** in the list and in Activity.
- "Change role" is not offered for the main owner when a second owner looks at the list, because the server refuses it.
- **Install the app** in Settings, Help and version: a button when the browser offers it, and the right steps for the other browsers.
## Impact
Browser app only (`team.js`, `settings-tabs.js`). No API or database change, no new stored data, no new file for the app to load, and `index.html` stays as it is. Today and Analytics are not touched.
