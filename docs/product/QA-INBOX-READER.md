# Manual inbox: read before recording

**Scope.** This is a structural change to the manual Inbox only. On the 5a3c872 baseline at 390px, the recording form filled the first viewport, the redesigned list-first assertion failed, and each record repeated all actions. Results ended at 200. Single-line message and draft inputs stripped line breaks.

**Workflow.** Open Inbox from navigation, More, Ctrl+K, Outreach, or #inbox. First scan the list, narrow by text, account and status, then select a record. The wide layout becomes a list and reader; phones show the reader alone. Opening leaves the new count alone. Mark read or draft a reply, copy it to the original app, and record it as sent only after explicit confirmation. Closed messages remain closed until reopened. A confirmed reply stays attached to the original account. Delete confirms and offers Undo. Back returns to the filtered results; Previous and Next reach every result while keeping at most 200 rows on screen. Searching and filtering cover all saved records.

**Capture.** Log message opens one separate form. Use a saved receiving account, sender, type, received date and body. Enter inserts a new line in the message; Ctrl or Command + Enter saves. Back retains unsaved input in the current page, not across reload. A successful save clears the filters so the new message is visible. Full storage retains the unsaved capture for retry. No storage keys, message schema, provider, API, MCP or logo changes.

**Reproduction.** Run each script with Python, Playwright and CHROMIUM_PATH set to the Chromium executable. The local checks use synthetic data only.

| Test | Local result | What it exercises |
| --- | --- | --- |
| scripts/qa_inbox_navigation.py | 10 passed | 320, 390, 720 at 2× device scale, 768, 1440, each light and dark. Navigation, keyboard selection, distinct counts, Back, reload and global-search privacy. |
| scripts/qa_manual_inbox.py | 3 passed | 320, 390, 1440. First entry, validation, separate accounts with same sender and text, filter, draft, copy, confirmation, close and reopen, cancel, delete, undo, capture preservation, multiline input and reload. |
| scripts/qa_inbox_reader.py | 3 passed | 320, 390, 1440. Touch or mouse, pagination to the 401st record and back (200-row limit), filtering across pages, long text, focus, Back and Forward, account correction, Contacts, control heights, simulated storage-full and retry. |
| scripts/qa_queue_history.py | 2 passed | 390 and 1440. Adjacent Queue, Calendar, Inbox, WhatsApp route and Settings history. |
| scripts/qa_approved_identity.py | passed | 13 frozen assets, 15 HTML pages and 2 manifests. |

**Not proved.** Chromium emulation is not physical-device, screen-reader, literal browser zoom, Firefox or Safari verification. This review does not test hosted sync, WhatsApp delivery, Instagram or Facebook ingestion or an external send; the separate WhatsApp workspace remains the provider handoff. No unified-inbox parity claim.
