# Overview follow-ups implementation plan

**Goal:** Let a phone user check who needs a follow-up and open Compose or Calendar without zooming or hunting for controls.

**Architecture:** Render a summary from the same in-memory Outreach records on Overview. The exact brand and sender stay legible. All edits live in Outreach. The due list and recent activity keep their existing limits and empty states.

**Tech stack:** app.js, workspace.css, native buttons, Chromium/Playwright.

**Spec:** [Overview reflow](../../../openspec/changes/compact-overview-outreach/specs/overview/spec.md)

- [x] Reproduce the populated Overview overflow in scripts/qa_overview_outreach.py before editing app.js.
- [x] Replace the two editable lists with bounded summaries, route to the matching record and preserve the View due filter.
- [x] Verify touch navigation, status wording, keyboard, persistence and no traffic at 320, 390, 768 and 1440 CSS px. Do not alter account data, Calendar, branding, API or permissions.

## Local evidence

Current main at d53d59b, plus the exact Outreach navigation change for retest. With long saved handles, the document was 603, 638, 928 and 1440 pixels wide at the four requested widths. The same fixture now fits 320, 390, 768 and 1440 respectively, including after reload. Touch on both phone sizes and tablet, keyboard on desktop: Compose and Calendar remained reachable. Due, recent and quoted brand names opened their own focused editor. View due reset the exact search, included both due records and excluded the stopped brand. Saved records and stops were unchanged. No outbound requests or provider integration were used.

Recheck: run `python scripts/qa_overview_outreach.py` with Playwright Chromium. This is browser-local evidence only. No new services, deployment or external delivery included.
