## 1. Reproduce and protect

- [x] Run both local HTTP services and verify existing Owner, Editor and Viewer journeys with a synthetic inbound event.
- [x] Reproduce that the active Editor is absent from the Owner’s assignment menu.
- [x] Add permanent browser coverage for the failing journey.

## 2. Implement

- [x] Return eligible workspace assignees and store a validated stable member ID.
- [x] Wire the picker and Mine to workspace membership; keep existing local data and labels readable.
- [x] Guard pending responses across thread, workspace and account changes.

## 3. Verify

- [x] Owner assigns, Editor sees it under Mine in a separate browser, and it persists across reload.
- [x] Test duplicate names, inactive/pending/viewer exclusions, unassignment and legacy labels.
- [x] Run affected local Inbox, role and browser suites. Do not mark live Meta as tested.
