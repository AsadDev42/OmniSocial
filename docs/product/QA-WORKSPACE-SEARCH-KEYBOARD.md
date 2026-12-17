# Workspace Search keyboard landing

**Baseline:** r285, `e839b79`. In a fresh local planner, Tab to Search workspace, press Enter, type “Social accounts”, then press Enter. At 320, 390 and 1440 CSS px, Accounts opened but browser and accessibility focus returned to Search. The next Tab reached Language, and Add account took five Tabs. Opening Search with Ctrl+K from a caption instead left focus on the document when Compose became hidden.

**After:** The ordinary keyboard result focuses the visible destination heading, or the real workspace setup heading if the page is locked. The next Tab on Social accounts reaches Add account. Connections, Manual inbox and Settings keep existing targeted focus; Escape still returns to the opener. The original draft remains intact after browser Back. Touch and mouse section selection and exact account/post/brand actions are unchanged.

**Evidence:** `scripts/qa_search_keyboard_landing.py` passed at 320/390 touch-emulated and 1440 desktop widths in Chromium. The test visits the actual lock and local Help routes, checks visible browser and accessibility-tree heading focus, follows the real Tab order and checks exact fixture data. No external requests, API writes or browser errors. It does not certify a real phone, physical assistive technology, other browsers or hosted accounts.

Adjacent mobile navigation passed 320/390/768/1440; duplicate draft search passed 390/1440. Two older suites fail unchanged on baseline and candidate: the broad keyboard fixture waits for retired Analytics card markup, and the Outreach fixture expects only one “Competitors” search result although one section and two distinct tasks are now available.
