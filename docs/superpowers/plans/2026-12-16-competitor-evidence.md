# Competitor evidence implementation plan

**Goal:** Let an operator trace a comparison to the public material they saw and the date they saw it, without passing a saved profile or a form submission date off as proof.

**Architecture:** The existing browser-local competitor record carries an optional citation pair. The same normalized pair feeds the tracked record, Playbook, comparison, CSV and existing Personal backup. No service call or database migration.

**Tech stack:** Vanilla JS, Studio forms, localStorage, Playwright and OpenSpec.

**Spec:** [Record competitor evidence](../../../openspec/changes/record-competitor-evidence/specs/competitor-account-scope/spec.md)

## Constraints and review focus

Keep account selection, Personal versus Team Analytics, Calendar, existing handles, starter examples, and draft handoff intact. No external fetches. A public link is not provider verification. Check backdated observations, profile-only records, unsafe links in storage, future dates and browser write failures. UI/UX Pro Max's inline validation and error placement guidance applies: use attached field messages, visible labels and predictable focus.

## Tasks

- [x] Reproduce the gap via the running workspace in scripts/qa_competitor_evidence.py: a profile field exists but no separate cited post or observation date.
- [x] In competitors.js, validate add/edit fields and normalize local records; on write failure retain inputs and prior rows. Preserve separate profile and observation data, even after editing a note.
- [x] Trace each cited competitor in Playbook, comparison, notes and CSV. Confirm a public profile alone does not count as a citation.
- [x] Exercise restore, mobile and desktop flows plus scripts/qa_competitor_account_scope.py and scripts/qa_competitor_handoff.py. Record local proof and limits in the change.
