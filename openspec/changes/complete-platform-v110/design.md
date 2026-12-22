## Workspaces
`workspaces.js` loads before every other script and gives the page a view of `localStorage` and `sessionStorage` for the open workspace. The first workspace uses the old plain keys, so nothing is moved. The open workspace is fixed when the page loads; switching reloads the page. Two tabs can therefore show two clients without writing into each other. Theme, name and shortcut choices are shared.
Stores in IndexedDB belong to the whole browser. A clean-up reads the data of every workspace first and keeps what another one still uses.
## Comment to DM
The rule is `post.dm`. It travels to the server as `comment_dm`. A rule starts only when the platform's post id is known, the account may send messages and an owner or admin switched it on. Words match as whole words with the same function on both sides. One message for one person and post, and none for comments older than seven days.
## Post media
Files are `post.files`: ids into IndexedDB, never data in `localStorage`. The backup offers a ZIP with the files or a JSON without them.
## Connections
The browser never holds a platform token. The server gives the authorization address, checks the state on return and sends the browser back to `#connect?…`, where the result and the next step are shown.
## Limits
Scheduled posts do not yet go out through approval logins (Instagram, Facebook, LinkedIn, YouTube, TikTok, X). The app says so and offers Copy post. Accounts connected with a key publish on their own.
