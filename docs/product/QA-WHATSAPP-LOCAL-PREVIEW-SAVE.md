# WhatsApp local preview save recovery

Baseline: main after #39 (`29c14bb`). If a local save fails, the composer keeps the edited reply and selected mode, and the previous draft and thread are unchanged. The failure notice offers a retry or copy. A successful Save preview records one unsent preview; it does not send a WhatsApp message.

## Evidence

- Chromium 320, 390 and 1440 CSS px: deny the thread write, verify the original saved snapshot, timeline and takeover/preview count are unchanged, then retry without typing again. Both text and template previews survive reload with the correct local-only state.
- Adjacent browser evidence: 3 local draft widths, 4 workspace/role paths against a local test server, 2 message-boundary paths and 2 customer-window paths.
- No real provider connection, customer data, send or production deployment. The readiness GET from the setup pane was blocked in the preview fixture.
