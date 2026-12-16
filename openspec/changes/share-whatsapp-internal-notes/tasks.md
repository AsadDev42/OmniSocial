## 1. Verify and build
- [x] Verify that existing hosted-mode notes only save in browser storage.
- [x] Implement scoped persistence in the existing thread, with active membership, an idempotent add, a bounded timeline and authorized removal.
- [x] Verify durable handoff with synthetic owner and editor on real loopback Express/SQLite; cover role/installation isolation, outage/retry and no outbound calls.
- [x] Chromium at 390 px: exercise the thread, internal note, handoff/refresh, separation between conversations and the customer reply, lost-response retry, and removal.
- [x] Repeat the browser check at 1440 px. No live companion, hosted backend, or WhatsApp delivery was tested.
