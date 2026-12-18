# Manual Inbox: copy only the current saved reply

Two tabs can show the same message, but Copy reply currently trusts the older tab even after a newer reply is saved. A teammate using the copied text can send the wrong version manually.

- Reproduce with two fictional browser tabs and an independently seeded clipboard.
- Gate the Copy reply click with the existing exact Inbox snapshot reader. Fail closed if storage is unreadable or the list changed. Keep the older view and in-progress edits intact; explain reload and reopen.
- Reload and verify the exact latest text copies, without recording a send or reaching any provider.
- Keep team/cloud behavior, draft saving, Calendar, layout, branding, clipboard fallback, APIs and storage unchanged.
