# Outreach note reflow

On the Dec 16 pre-Inbox (`18edf84`) and post-Inbox (`5a3c872`) baselines, local Chromium reproduced the touch failure at 390 CSS px: a populated Outreach flex row overflowed and the document widened to 690 px. The focused note input panned the visual viewport; the confirmation button lay outside the original layout bounds and did not advance. The same failure occurred with a mouse click in that emulated viewport. The original opt-out test also assumed a preconfigured workspace; the updated test chooses local mode and uses synthetic account handles.

The fix stacks Outreach rows at mobile widths and allows actions to wrap inside the row at wider widths. The shared dialog, note data, opt-out logic, and approved brand assets were not changed.

`CHROMIUM_PATH=/path/to/chromium python scripts/qa_outreach_opt_out.py` checks the real note flow via touch at 320×568 and 390×844 and mouse at 768×930 and 1440×930. It checks all four prompts, cancel with no partial write, data after reload, no horizontal overflow, exact follow-up dates and existing opt-out/export behavior. No requests outside the test origin. Real-device/browser compatibility and live deployment are not verified by this test.
