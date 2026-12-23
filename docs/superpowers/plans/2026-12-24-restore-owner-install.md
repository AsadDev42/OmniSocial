# Restore main owner and Install app (lost features)

Spec: `openspec/changes/restore-owner-install/`. Base: `feat/basics-v110` at `7eea975`, the same as `main`. Branch: `feat/restore-owner-install`.

1. Read the old code (`git show 64a4794^:app.js`, `64a4794^:workspace.js`) and the rules of the server.
2. Change of the main owner on My team.
3. Install the app in Settings, Help and version.
4. Tests, browser check on phone and desktop in light and dark, full server tests, workflow gate.
5. The version number and the push to `main` stay with the session that owns v110.

Still missing, with a recommendation:
- Caption check and stock photos or video cover: later, when the owner wants them.
- Support tickets: only if customers need them.
- The AI assistant on the server: not now, it needs an AI key and can cost money.
