# Keep the Calendar day in Compose

> Use the Superpowers plan for the small user-facing fix, then validate the OpenSpec contract and the running app.

**Goal:** From a populated Calendar day on a phone, a designer can draft another post for the same day without re-entering its date.

**Architecture:** Calendar's selected day/workspace already reaches Queue in history state. The one existing New post action shares Calendar's date planning only for that current filter, retaining Compose permissions and independent drafts. No backend or data model change.

**Spec:** [Preserve Queue day in Compose](../../../openspec/changes/preserve-queue-day-in-compose/).

- [x] Reproduce the dated Queue → blank Compose defect on current main with real Calendar controls.
- [x] Keep exact scope and day for new drafts; cancel or stop on scope changes, unavailable Team permissions, or an uncertain edit. Reuse the existing action, modal, tokens and keyboard focus.
- [x] Verify dates, workspace, draft content, and saved rows via 320px, 390px and desktop Chromium. Check existing Calendar creation, Queue history, and New post edit recovery.
- [x] Record exactly which journeys passed and the provider/hosting boundary in a linked QA note.
