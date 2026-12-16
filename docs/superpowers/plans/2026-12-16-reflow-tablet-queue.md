# Tablet Queue reflow

**Scope:** sixth item in the navigation and usability audit, added after a populated Queue exposed a narrower tablet layout than the initial single-draft sample. This is not a sixth completed parity track.

**Journey:** open Queue with drafts, review and ready records. Read the caption and the account, inspect the ready actions and More menu, dismiss it and return to the right draft. A tablet user should never have to scroll sideways to find actions.

- [x] Confirm overflow in a reproducible browser fixture on #35.
- [x] Reflow the Queue action group at constrained widths in app.css. Keep controls, DOM order and the existing Calendar layout. No template, brand, data, provider or permission changes.
- [x] Check width, all visible actions, reduced motion, touch activation, keyboard focus, reload and exact Edit handoff. Repeat the neighboring menu and mobile navigation checks.

Superpowers plan: reproduce the complete task before changing styles. UI/UX Pro Max, UX query “responsive overflow touch targets”: use the existing target and spacing tokens. OpenSpec change: reflow-tablet-queue.

## Verification

Baseline d53d59b: a Ready post with a first comment caused a 768px emulated touch browser to lay out at 1016px. With a mouse, the same five-post sample used 968px at 768, 970px at 820 and 1040px at 1024. The first-comment row's caption container measured zero pixels wide at each of those mouse widths. The previous one-draft route smoke did not expose this issue.

The layout change is scoped to Queue post rows above the phone breakpoint. Side-by-side actions are retained when they fit; the browser wraps them onto their own line when the caption would otherwise collapse. No commands removed, no overflow hidden. With the same mouse sample the caption container measured 433px, 482px and 610px respectively; document width equalled viewport width. Inspected local 768px before/after browser screenshots.

Run the scripts from the project root with Python, Playwright and CHROMIUM_PATH pointing at Chromium. Synthetic local records only, including an unsplit 1,000-character caption, Ready with and without first comment, review and draft.

- `scripts/qa_tablet_queue.py`: 761, 768, 820, 1024 plus 390 and 1440; dark with emulated touch, light with mouse. Checks reload, horizontal fit, action availability, target sizes on tablets, More menu, keyboard dismissal and Edit opening the correct caption without changing stored posts.
- `scripts/qa_queue_menu_keyboard.py`: the old assertion demanded a box shadow and failed independently on #35. The refreshed test requires visible focus, solid outline at least 2px and a nontransparent color. Both 390 and 1440 passed, including eight menu actions, arrows, Escape and keyboard Edit.
- `scripts/qa_mobile_navigation.py`, `scripts/qa_revamp_journey.py` and `scripts/qa_approved_identity.py` passed. No Calendar changes. This does not establish a live provider, hosted release, physical tablet or non-Chromium behavior.
