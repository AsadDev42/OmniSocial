# Manual inbox: read before recording

**Goal.** A solo operator can pick the right saved message across accounts, read it, draft a reply and record a manual send without confusing it with a live conversation. The current full-width form precedes the inbox; every row repeats its own controls, the first 200 matches hide the rest, and multiline intake is flattened.

**Journey.** Open Inbox from navigation, keyboard, direct link or Outreach. Keep entry gating intact. Find by status, account or text. Select a record without marking it read. Use one reader for the full message, reply, recorded status, contact, account correction and deletion. Return to the filtered results. Use Log message for a separate capture step and choose an exact receiving account. Validation and storage errors retain input. Saved replies still belong to their original record. The existing WhatsApp workspace is the separate route to provider conversations.

**Layout.** Preserve approved brand and shared tokens, buttons, form controls, dialogs and visible focus. The desktop reader sits beside a scrollable results list. Small screens show either results, reader or capture. Use text status and wrap long identities; avoid badges, duplicated actions and provider claims.

**Architecture.** Vanilla app.js and index.html, scoped workspace.css. Reuse sm-inbox, existing sanitization and navigation. No schema, API, MCP, Calendar, Outreach or WhatsApp changes. Contract: openspec/changes/inbox-reader.

- [x] Lock the contract and run existing Chromium scripts with new user-level assertions before implementation.
- [x] Build capture, searchable list and reader with explicit selection, keyboard return, count and full-list access.
- [x] Exercise capture through reload, filter isolation, reply copy/record, deletion recovery, history and responsive layouts. Check adjacent routes and approved assets. Report local evidence separately from live delivery.
