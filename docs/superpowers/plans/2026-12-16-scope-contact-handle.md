# Keep contact handles scoped to their channel

A creator with separate Instagram and TikTok conversations must not lose or combine either contact when names happen to match. The app stays browser-local and preserves the current interface and its channel labels.

1. Reproduce using Add contact, then Log message → Save to Contacts from a second platform. Look for the original record changing and the second record missing.
2. In contacts-crm.js scope the existing handle match to the channel, using the app's known platform aliases. Preserve the existing exact email/phone matching, name fallback, and storage format.
3. At mobile and desktop widths, verify Add, Inbox save, reload and CSV import/export. Restore a Settings backup into an isolated browser profile. Use fixture accounts and block non-static network calls.
