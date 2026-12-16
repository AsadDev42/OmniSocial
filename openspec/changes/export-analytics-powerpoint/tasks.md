## 1. Authenticated export

- [x] Test role and exact report boundaries through Express and SQLite, including invalid selection, digest mismatch and a bounded export.
- [x] Add the pinned generator and route; verify that extracted deck cells remain editable and complete, preserve provenance and exclude overlapping totals.

## 2. Review and download

- [x] Add PowerPoint to the existing report preview; preserve owned-storage and session checks plus other report actions.
- [x] Exercise real demo sign-in and scoped download at 320px, inspect all pages of a generated presentation locally and record the API regression evidence.
- [ ] Finish the full viewport and theme matrix and signed-out print recheck.
