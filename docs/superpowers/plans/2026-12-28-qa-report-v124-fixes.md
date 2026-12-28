# QA report v124: check and fix

1. Read all 369 findings and check them against the code, the running app and `docs/product/FEEDBACK.md`.
2. Fix real faults with small changes. Skip style themes, repeats, invented findings and anything the owner decided otherwise.
3. Add regression tests, run the full backend suite and the gate, look at the changed parts in the browser.
4. Requirements: `openspec/changes/qa-report-v124-fixes/`. Release (version, push, both hosts) only when the owner asks.
