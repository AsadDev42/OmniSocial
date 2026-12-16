# Keep Outreach API Dates Consistent Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans to follow the tasks in order.

**Goal:** Let a signed-in operator edit first-message and follow-up dates through the existing Personal Outreach endpoint without copying the same date into multiple fields.

**Architecture:** In `backend/src/app.js`, reconcile only the existing Outreach partial request before checking the complete merged record. Keep same-day records, date chronology, exact owner, and opt-out restrictions. Do not change UI, create, full snapshots, SQLite schema, or delivery.

**Spec:** [Keep Outreach API dates consistent](../../../openspec/changes/keep-outreach-api-dates-consistent/proposal.md).

- [x] Make a synthetic Outreach record and reproduce create, same-key retry, one-field date changes, and a new follow-up through actual HTTP.
- [x] Add focused tests in `backend/test/outreach-activity-dates.test.js`. Verify valid corrections and chronology, date-only rejections with no persisted mutation, session reload, and preservation of unrelated history.
- [x] Reconcile API dates before validating the merged row. Leave the existing record and sync revision intact for rejected requests.
- [x] Run the focused tests and adjacent chronology/date regressions, validate OpenSpec, and record limits in the product QA cycle notes.
