# Homepage: go from a product example to a real task

Baseline: main `82fd8e0` (PR #103). Nothing below changes the app, its
approved logo, sign-in gates, the draft handoff, or publishing behavior.

## Visitor’s problem

A creator inspecting the homepage needs to know what a task looks like
before opening an unfamiliar workspace, then get to the exact next step.
The current homepage already had a functional draft handoff and a legible
mobile Calendar crop. But its other two proof tabs put 1280px desktop
screens into a 340px frame on a 390px phone, with no contextual destination
in any of the three panels. The job-specific route was elsewhere.

[Buffer's homepage](https://buffer.com/) pairs actual task views with
specific next steps for publishing, creation, community and insights.
[HighLevel's homepage](https://www.gohighlevel.com/) presents tasks in the
order the buyer does them. The decision here is more modest: show actual
proof of the selected task, link to the next relevant screen; do not
borrow their branding, trial promise, claims or customer metrics.

## Scope and acceptance

- Calendar keeps its opening position and genuine existing screenshot;
  the proof now links directly into the app's Calendar.
- Compose shows an actual mobile Instagram preview, including the sample
  caption and first comment. The link opens the focused Compose guidance.
  The hero's original Try a draft action remains the only demo entry.
- Outreach shows an actual mobile sample follow-up record and leads to
  the only Outreach workspace. The text says it logs messages sent
  elsewhere. A first visitor can choose a local planner, add a sending
  account, return, save a sample record and see the due date after reload.
- Desktop assets are unchanged. The new WebP crops are ~20 KB combined,
  from isolated 390px Chromium, not mockups or actual account information.
  The example clock was fixed to Dec 16, 2026 so the example shows its
  real due-date UI. Local fixture only; no message or provider connection.
- Existing keyboard focus/zoom, reduced motion, and static Calendar
  fallback are preserved. If an optional mobile crop is missing, the
  desktop asset and task destination remain usable. No new storage, API,
  provider call, or client-data path.

## Verification

Local Chromium: 320px dark touch, 390px light touch, 1440px dark keyboard.
Observed the expected picture asset and visible action, zoom, return
focus and no page overflow. Clicked each exact destination and verified
the first Outreach record through explicit local account, save, reload
and due date; blocked unexpected requests. Also exercised JavaScript-off
Calendar navigation and a deliberately unavailable mobile photo.
See `scripts/qa_home_proof_actions.py`. This does not certify a deployed
release or any third-party integration.
