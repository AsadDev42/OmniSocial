# Publishing Status Contract Implementation Plan

**Goal:** Detect when Compose, the posts API, and SQLite disagree on a publishing status before a release.
**Architecture:** Treat the status set as a contract across existing layers. Add a small executable regression test; do not introduce runtime dependencies or change persistence or publishing.
**Tech stack:** Static HTML, Node test runner, current Express API, and SQLite.
**Spec:** [OpenSpec change](../../../openspec/specs/publishing-status/spec.md)

## Product flow and boundaries

1. Write a caption and choose an exact account in Compose.
2. Draft or In review stays distinct from Ready, with the existing permissions applying.
3. Queue displays the saved status. Ready does not mean the provider published it.
4. Existing database rows and status vocabulary remain unchanged. Do not send a message, call a real provider, or migrate storage in this change.

## Plan

- [x] Locate Compose's status options, API validation, and the SQLite constraint.
- [x] Compare the current keyboard/status treatment with the UI/UX design review.
- [x] Add an executable consistency guard; use an isolated mismatched fixture to prove it catches drift.
- [x] Validate the OpenSpec proposal and run the guard and relevant backend tests before release.
