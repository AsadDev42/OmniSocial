## 1. Verify and implement

- [x] Use synthetic provider and ordinary authenticated draft edits to reproduce three distinct stale revision races.
- [x] Reuse the exact handoff receipt for the success transaction and keep the successful attempt in history.
- [x] Run the focused scheduler and backend regression checks.

Three regression cases reproduced the incorrect Posted status before the fix. 33/33 focused backend checks and strict, local OpenSpec validation passed after the fix. The checks include no duplicate eligibility after sort/result and Team reassignment edits. All transports were loopback fakes. No real publish or frontend operation was performed.
