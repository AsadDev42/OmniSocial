# Keep delivery recovery actions on the exact Queue post

The operator opens a held attempt, reads the post, and may copy or edit the current saved post. The delivery attempt and browser draft use separate ID spaces. Only an exact loaded server post can provide the handoff.

1. Use the existing loopback role/API fixture with a Team attempt and a browser-only draft that shares its numeric ID. Reproduce the actual wrong clipboard contents and Composer destination before changing the UI.
2. In the existing activity card, resolve Copy and Edit through one match on server ID and workspace. For Personal, verify this browser copy belongs to the signed-in account. Require a unique match, and recheck it when clicked.
3. Do not redirect to an unrelated draft when a Personal attempt has no local server copy. Keep its authorized delivery review. Verify the normal Personal case via the existing explicit download, not a new sync path.
4. Recheck copy and edit for the exact Team and Personal rows, misses, browser ownership, and zero activity writes. The scheduler, receipts, retry and review behavior, existing sync confirmation, theme, logo, and Calendar do not change.
