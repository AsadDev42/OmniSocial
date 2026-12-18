# Decluttered Overview, Queue and Library

Before: Overview repeated queue counters; Library showed multiple write forms before saved items; Queue hid search and status on phones while exposing secondary filters on desktop.

| Screen | What changed | Browser evidence |
|---|---|---|
| Overview | Repeat counters removed. Empty secondary outreach disappears, while existing due and recent records still work. Goal and posting times stay available on demand. | Five touch and keyboard cases saved the same goal through reload and expanded 7 → 37 → 7 posting times; four widths verified exact Outreach rows and follow-up handoff. |
| Queue | Search and status are visible by default at all widths. More filters contains less-used choices and discloses how many are active. | Keyboard and visual hierarchy at 320/390/843/1024/1440 in light and dark. Queue and Calendar entry points remain unchanged. |
| Library | Search and saved items take priority, with creation forms and CSV tools in five disclosures. | At 320/390/1440, saved search, original Library tools, and direct Sites and keyboard entry points remain usable. CSV routes handled exact Personal draft and local brand records at 390 and 1440. |

Repeat: `scripts/qa_overview_targets.py`, `scripts/qa_overview_outreach.py`, `scripts/qa_queue_visual_hierarchy.py`, `scripts/qa_library_tool_wayfinding.py`, and `scripts/qa_post_outreach_csv.py` with Chromium. Fixtures use only their disposable workspace or local browser data. No external publishing, delivery, messaging, sync, or provider requests were made. Calendar layout, app logo, shadcn/ui and storage contracts are unchanged.

## Verification boundaries

The broad route and keyboard smoke checked the 17 workspace destinations. Older standalone test journeys for a missing Calendar team fixture, an unopened assignee disclosure, and hidden manual marking also fail at the same earlier steps on r334; they are not counted as verified here.
