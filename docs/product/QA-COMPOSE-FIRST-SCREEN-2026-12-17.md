# Compose first-screen evidence · 17 December 2026

A new local planner could not reach the caption above the bottom navigation on a 320 × 568 phone. Compose previously put duplicate destination chips, task jumps, a boxed destination panel, an optional Copilot button, channel variants and formatting ahead of the caption.

- Keep the complete native platform picker and account selector first. Remove only the redundant quick-platform row: all six options remain in the native picker.
- Keep rich formatting, detached channel tabs and task shortcuts below the caption. The optional Copilot drawer remains in Caption tools. Use the approved design tokens and flatter surfaces; keep the preview framed.
- Chromium: caption top moved from approximately 937 to 418 CSS px at 320 × 568 (bottom navigation at 500), 870 to 398 at 390 × 844, 655 to 300 at 843 × 615, and 681 to 322 at 1440 × 900.
- Eight cases passed in `scripts/qa_compose_first_screen.py`: both themes at all four sizes, unobstructed caption focus, six exact stock destination names, Threads preview, optional drawer open and Escape, detached channel panel, and exact local draft on reload. Overview start/resume/discard passed at 320 and 390.
- Public rollout and actual provider writes are not established by these fixture tests. No workflow contract, identity asset, Calendar layout, or persistence format was changed.
