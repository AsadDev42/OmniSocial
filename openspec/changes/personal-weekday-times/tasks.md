## Personal scheduling
- [x] Add scripts/qa_weekday_time_sets.py and reproduce absent weekday inputs through Settings.
- [x] In app.js and app.css, add the optional editor and preserve it across save, reload and Personal restore.
- [x] In app.js, update the Composer hint and choose the first free draft-local slot without changing existing records.
- [x] Run the focused flow, neighbouring queue tests and strict OpenSpec; separate browser-local from untested external behavior.

## Local verification
- Before: the new Settings test timed out locating the posting days disclosure on main 0a61e68.
- After: scripts/qa_weekday_time_sets.py passed at 320, 390 and 1440 CSS pixels in Chromium. The browser was on Tuesday while the New York draft was on Monday. With Monday 22:00 occupied, the suggestion was 23:00; switching the draft to UTC selected Tuesday 07:20. Other checks covered clearing, deselecting, another account, mixed invalid input, a simulated full browser store, reload, JSON export, invalid import and confirmed restore.
- Adjacent checks: scripts/qa_personal_account_queue_times.py and scripts/qa_personal_posting_days.py passed at 390 and 1440. Strict validation and node --check app.js passed.
- Scope: isolated synthetic Personal browser contexts. No hosted account, Team change, external publishing, sync or provider delivery verified by this test. Recheck the deployed app separately.
