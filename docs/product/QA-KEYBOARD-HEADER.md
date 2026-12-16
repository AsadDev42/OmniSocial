# Short-screen keyboard navigation

Local Chromium on the #53 source (3b8942a), then the patched checkout. No provider sign-in or sends. The Press site, app theme, logo and Calendar are unchanged.

| Journey | Before | After |
|---|---|---|
| Scroll with the arrow keys in Ctrl+K, dismiss and reopen | At 320×280 the selected first result was 591 px above the viewport after 17 Down presses. Enter could execute an invisible choice. | Reopening or typing a fresh query resets the result list. The selected first result begins at y=90. Enter on Settings opens its heading; browser Back restores Overview. |
| Enter workspace search by keyboard | The focused combobox computed no outline and no shadow. | The existing two-pixel outline appears. |
| Profile → End → Escape → reopen | At 1440×320 the last link started at y=389. At 320×280 the bottom bar covered that link and the first action on reopening started at y=−31. | The last link starts at y=265 on desktop. On the small screen its center is clickable and reopening focuses Settings at y=133. |

Run `python scripts/qa_keyboard_header.py` and `python scripts/qa_mobile_navigation.py` with Playwright and an optional CHROMIUM_PATH. The first checked reduced-motion keyboard journeys, including the Press top menu, screenshot close-up, and mobile More at 320×280, 390×320, 720×320 DPR 2, and 1440×320. All four passed. The 720×320 case approximates reflow on 1440×640 at 200%; it is **not** native browser zoom. The second passed at 320, 390, 768 and 1440 widths including touch, Back/Forward, exact search, and deep links. No native zoom, screen reader, Safari, Firefox or live deployment claim.
