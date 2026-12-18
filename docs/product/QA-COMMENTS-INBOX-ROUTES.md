# Comments, Inbox, and WhatsApp are separate pages

- Comments has an independent desktop/sidebar and mobile More entry. It opens the read-only Instagram and public YouTube readers, without a provider request on entry.
- Inbox keeps the existing Manual log and Connected DMs. Instagram comments and public YouTube are not nested in Inbox. Analytics and Accounts are separate destinations. To edit a provider bio or cover, open the original profile from Accounts where available and edit on that network.
- WhatsApp remains a separate page. A signed-out visit opens its specific sign-in status instead of generic onboarding. A signed-in eligible workspace uses the existing conversations reader; this change supplies no WhatsApp credentials or transport.
- The approved design tokens, logo, Calendar and marketing website are unchanged.

The [live checklist](LIVE-ACCEPTANCE-CHECKLIST.md) records the authorized hosted and provider checks still needed. Browser fixtures do not establish live WhatsApp, publishing or analytics.

## Recheck
- The dedicated-route browser test failed on the missing Comments heading before changes. It now checks separate sidebar/mobile entries, direct URL/reload, no Comments inside Inbox, and the WhatsApp sign-in state at 320/390/1440px.
- The signed browser to loopback API test covers Instagram-owned comments and separate Meta DMs at 320/390/768/1440. YouTube tests preserve read-only request timing, session isolation and literal rendering. Manual Inbox search, capture and reply history remain separate.
- Existing WhatsApp empty-workspace checks cover owner/admin/editor/viewer and an exact setup handoff. None of these tests called a live provider.
