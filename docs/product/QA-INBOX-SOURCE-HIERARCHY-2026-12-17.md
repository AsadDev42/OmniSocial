# Inbox source hierarchy — December 17

The Manual inbox search and record list now follow the page title immediately. A single secondary “Other inbox sources” action reveals separate Meta, public YouTube and WhatsApp choices; revealing the choices does not make a request. The manual result list uses unboxed rows; the logo, design tokens and Calendar are unchanged.

- `qa_inbox_source_hierarchy.py`: 8/8 Chromium layouts (320, 390, 843, 1440, both themes), keyboard disclosure, no provider traffic, signed-out setup copy, search, reader, retained filter, manual capture and reload.
- `qa_manual_inbox.py`, `qa_inbox_reader.py`: 6/6 combined width cases, including the WhatsApp route, multiline logging, account filtering, Undo, deep history and record 401.
- `qa_inbox_navigation.py`: 10/10 Chromium layout cases, including reflow and record privacy.
- `qa_meta_inbox_reader.py` and `qa_meta_inbox_loopback.py`: 3/3 contract-fixture widths, 3/3 signed-in read-only loopback and 3/3 fixture reply sequences. The outer disclosure retains in-memory reply text; eligible provider behavior and actual send controls are unchanged.
- `qa_public_youtube_comments.py`: 3/3 signed-in fixture layouts, one signed-out case; both loopback widths pass against a locally seeded adapter.
- Strict OpenSpec: `simplify-inbox-sources` validated. UI/UX Pro Max's accessibility query reinforced visible focus, semantic keyboard operation and disclosure order.

No real provider connection, private inbox, customer message, or external delivery was accessed. Local fixtures do not certify hosted connections or provider delivery.
