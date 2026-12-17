## 1. Evidence

- [x] 1.1 Trace Studio upload and Compose handoff, exact owner role, persisted draft and expiry with a synthetic WebM on the real local backend.
- [x] 1.2 Record baseline replay at 320, 390 and 1440 pixels in both modes: documented defect and red acceptance test.

## 2. Implementation and review

- [x] 2.1 Lock the Team-only stable-reference field, atomic ownership/status guards and no-public/no-delivery contract in migrations and focused server tests.
- [x] 2.2 Connect existing Studio → Compose → Queue → Edit. Use authorized fresh private preview, preserve draft on failure, and expose a clear detach/reselect action rather than a dead URL.
- [ ] 2.3 Return the fixture green under normal mode; also exercise viewer read, editor write, removed member, missing asset, idempotent and stale edit, public share/repeat/move denial, and unchanged Personal/Carousel behavior.
- [ ] 2.4 Update product evidence, flow/data diagram and release checklist only for checks actually completed; report hosted/provider work separately.
