# Open the selected brand
**Goal:** Let a planner select one saved brand from global search, find its status and notes immediately, then go back or broaden the list. No contact or message is sent.

- [x] Reproduce Closed → Ctrl+K → active brand with a longer look-alike and a matching note. Verify the bug before changing app.js. Also check the existing Competitors and Connections labels.
- [x] Add a single reusable app.js handoff. Recheck the selection and saved list, reject a removed/replaced result. Clear stale status, narrow by identity before the 200-row limit, keep the brand in Search and focus its visible title. Clearing or editing Search restores normal matching. No changes to records or opt-outs.
- [x] Test keyboard and touch, status filters, normal search, Back and reload. Rerun the neighbouring Outreach and navigation cases. Record limitations in the product handbook.

Superpowers planning: use the current action and avoid duplicating a form. UI/UX Pro Max, UX query “keyboard focus search result navigation”: align focus and reading order, retain the native focus indicator. OpenSpec change: open-exact-outreach-result. Preserve navigation destinations, Calendar, brand assets, storage format, roles and API.

## Browser evidence

On the #34 baseline, choosing a Message sent brand returned the previous Closed filter instead of the brand. The regression test now selects an exact record with a similar handle and another brand containing a matching note among 204 synthetic records. Search narrowing happens before truncation. Keyboard focus lands on a visible heading; Tab reaches the associated status selector. Browser Back restores Library. No brand is added to the URL, and a full reload opens the ordinary Outreach list. When an independent tab replaces the brand, selecting the cached result asks for a reload and leaves the replacement unchanged.

Local Chromium: `scripts/qa_outreach_search.py` passed at 320, 390, 768 and 1440 CSS px. Its separate label check verifies that “Competitors” and “Connections” each return one existing section. The adjacent `qa_duplicate_search.py`, `qa_mobile_navigation.py`, `qa_inbox_navigation.py`, `qa_outreach_exact_sender.py`, `qa_outreach_opt_out.py` and `qa_approved_identity.py` checks passed. Run browser scripts with Python Playwright and CHROMIUM_PATH set to a Chromium executable. No external messages were sent. This does not verify hosted sign-in, the production API, provider delivery, browsers beyond Chromium or full platform acceptance.
