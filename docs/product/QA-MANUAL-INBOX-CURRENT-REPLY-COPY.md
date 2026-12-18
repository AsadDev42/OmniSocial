# Manual Inbox: exact reply on Copy

Before: an older Reader tab copied a reply that another tab had already revised and showed success. Reproduced using the real Reader and clipboard at 320px before changing the handler.

After: Copy checks the saved Inbox snapshot first. If an update or unreadable storage prevents confirmation, the clipboard is untouched and the Reader asks the user to reload and reopen. After reload, Copy gets the updated text. This action still sends and records nothing.

Regression: `scripts/qa_manual_inbox_recovery.py` runs at 320, 390 and 1440px, checks exact physical clipboard content, two-tab edits, refused storage reads, quota recovery and manual sent confirmation, with provider calls blocked.
