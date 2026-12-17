## 1. Native Instagram read adapter
- [x] Verify exact native grant and professional account before list and message reads.
- [x] Read the documented conversation node and only the newest 20 referenced message details.
- [x] Preserve account-scoped encrypted references, bounds and Facebook behavior; use synthetic test transport.
- [x] Fixture: 23 message references, exact native account verification and 20 newest detail calls; confirm old cursor, wrong-thread, wrong-message, oversized detail and mid-flight revocation never return private data.
