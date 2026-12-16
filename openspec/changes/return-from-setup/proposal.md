## Why
Canceling sign-in from a setup gate can duplicate that gate in browser history, so Back appears not to work. The signed-out Manual inbox also implies a login is required even though its local branch works without login, and announces publishing when opening a message log.

## What changes
- When sign-in was pushed from an app setup gate, Back returns through the existing history entry. Older or isolated settings have an in-app fallback. Clear the password and focus the returning surface.
- Describe the signed-out local choice explicitly. The local Manual inbox confirms that replies are not sent.
- Preserve access rules, providers, record ownership, persisted setup keys, design tokens, and the approved identity.
