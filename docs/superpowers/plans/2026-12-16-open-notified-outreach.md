# Open the brand named in a follow-up alert

A planner sees which brand needs a follow-up in the in-app Notifications menu. Choosing that item should open the same brand. Overview → View due is still the way to see the complete list. Neither path sends anything.

- [x] Reproduce two due brands with similar names; select the earlier menu item while another row would be first in Outreach. Check the current focus and filters.
- [x] In shell-chrome.js, bind each individual alert to its ID and saved brand name. Reuse the existing exact handoff; preserve its stale-data and route guards. Keep the full label distinguishable and restore focus to Notifications if a stale alert cannot open.
- [x] Exercise selection, keyboard focus, a long shared name prefix, stale deletion or replacement, browser Back and aggregate View due. Verify no Outreach record changes, external traffic or permission prompts.

Superpowers plan, UI/UX Pro Max focus/keyboard guidance, OpenSpec `open-notified-outreach`. Protect the Calendar, Queue, browser permissions, providers, API and existing records.

## Results

On #38, the alert for the first synthetic brand opened the full Due filter rather than the named brand. The new test now confirms that the same alert narrows the active Outreach list to the saved ID, clears the old status filter and focuses the heading. Two long names that shared the old truncation prefix remain individually identifiable. Use Back to return to Library; View due still lists all four due records; the Queue review alert still opens reviews.

Independent local tab replacement and deletion cases stay on the original screen, request a reload and return focus to Notifications without writing the Outreach list. The in-app read marker retains existing behavior. No OS permission calls or external requests were observed. Nothing was sent.

Run `scripts/qa_outreach_notification.py` with Python Playwright and CHROMIUM_PATH configured. 320/390px touch, 1440px keyboard passed in local Chromium. This does not verify provider messaging, hosted behavior or browser notification delivery.
