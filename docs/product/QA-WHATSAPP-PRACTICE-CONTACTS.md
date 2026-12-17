# WhatsApp practice is not a Contacts source

Before: the local practice thread's Save to Contacts button and Contacts' Sync Outreach & Inbox both created ordinary leads from fictional conversations. A downloaded CSV included the imported practice row.

After: WhatsApp practice keeps its drafts and fictional conversations, but its Save control is hidden and inert. Sync reads Outreach and Manual Inbox only. Practice by itself does not write Contacts storage. Previous Contacts are not changed or deleted. The authorized, currently open shared conversation can still be saved intentionally.

Product QA: `CHROMIUM_PATH=/tmp/chromium python scripts/qa_whatsapp_practice_contacts.py` at 320px touch and 1440px keyboard. A stale button stays inert before/after Exit practice. A practice-only profile leaves Contacts and CSV empty; a positive synthetic Manual Inbox record syncs, exports one record, and survives repeat practice, sync and reload byte-for-byte. No API or outside requests.

Adjacent: `scripts/qa_whatsapp_in_app_inbox.py` uses only two disposable loopback servers and verifies the owner can save the exact synthetic shared thread as a Contact without any Inbox write or copying message text. Editor and viewer cases still run. This is not real provider or hosted delivery.
