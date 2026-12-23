# OmniSocial forced update rule

Asad's rule (2026-12-21): the installed app and Git must always be the
same version. No user may keep running an old version.

How it works:

- `version.json` on GitHub Pages is the latest version (currently 113).
- `update-check.js` carries `APP_VERSION` (currently "113") and checks
  `version.json` fresh from the network on open, every 60 seconds, and
  when the app returns to the front. A mismatch blocks the whole app
  behind an "Update available" screen with no close button. Update now
  clears old OmniSocial caches, updates the service worker, reloads.
- `sw.js` cache is `omnisocial-v113`. When a new service worker activates
  over an old one, every open window is reloaded onto the new version,
  so even users on a pre-gate version are forced forward.
- `version.json` is never cached and never intercepted by the worker.

Every future release MUST bump all three together, in the same commit:

1. `version.json` -> `"version": "<next>"` and `"cache": "omnisocial-v<next>"`
2. `update-check.js` -> `APP_VERSION = "<next>"`
3. `sw.js` -> `CACHE = "omnisocial-v<next>"`
4. `index.html` -> all `?v=<next>` script/stylesheet queries
5. `docs/product/diagrams/technical-architecture.drawio` -> `sw.js v<next>`

Bumping only one breaks the match: users either never see the update
or get stuck on the update screen. Offline, the gate does not block
(nothing is proven); the next successful check decides.

## v99 fix (2026-12-21, Asad: update click par update nahi ho raha)

Root cause: asset URLs were unversioned and GitHub Pages HTTP cache
served the old `update-check.js` after the Update reload, so the gate
came straight back. Fix: every local JS/CSS asset in `index.html`
carries `?v=<version>`; Update now unregisters all service workers,
deletes our caches, re-fetches shell files with `cache:"reload"` to
bust HTTP cache, then reloads. The service worker precaches with
`cache:"reload"` and fetches with `cache:"no-cache"` so it never
precaches or serves stale shell files. Every future release must also
bump the `?v=` asset queries in `index.html` with the version.
