## 1. Verify and fix
- [x] Reproduced stale drag confirmation and stale Undo against the real Calendar and a sibling editor in a second Chromium tab.
- [x] Reused the saved Personal Queue check before drag and Undo without changing the Calendar controls, dates, or stored format.
- [x] Verified six desktop cases (drag, confirm, Undo, denied read, denied write, and normal move/cancel/reload), plus the mobile open/date-edit flow at 320 and 390.
- [x] Re-ran Week Calendar with the disposable loopback API at 390/1440, Month Calendar identity at 390/1440, Calendar feed preview at 320/390/1440, and Compose sibling/queue conflict protection at 320/390/1440. The Calendar move test did not use an API or external account.
