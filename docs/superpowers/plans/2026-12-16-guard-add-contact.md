# Preserve a contact draft on failed save

A person adding a new contact should keep the typed details until browser storage confirms the write. The contact list must not silently lose entries at its limit.

1. Reproduce quota denial and a full list by using Contacts → Add contact with synthetic data.
2. Reuse the strict Contacts persistence already used by Manual Inbox. When save fails, keep every form field and present a specific inline recovery next to Save contact.
3. At 320, 390 and 1440px verify quota, blocked writes, unreadable data and capacity; then retry, reload and verify a genuine same-channel update still works with a full list. No backend, area outside Add contact, design tokens, or record schema changes.
