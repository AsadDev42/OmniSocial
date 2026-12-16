## 1. Verify and fix
- [x] Reproduce ambiguous Queue grouping with the current app in Chromium. Four rows were grouped as Overdue with only one actual elapsed Ready feed post; past published history also received an Overdue date heading.
- [x] Correct group and row wording without changing any Calendar or status action.
- [x] Run `qa_queue_due_grouping.py`: 320/390/1440 Chromium, past Ready/draft/review/posted/WhatsApp, ambiguous schedule, mixed time zones, filter counts, and local record/reload/Edit/Calendar.
- [x] Run `qa_queue_history.py` and `qa_schedule_timezones.py`: 390/1440 Chromium.
- [x] Run `qa_delivery_status.py` and `qa_team_review_decisions.py`: 390/1440 Chromium, synthetic provider/account fixtures, no actual sends or OAuth.
- [x] Run `qa_authorized_queue_filters.py`: 390/1440 Chromium with a disposable local API and synthetic connections. No hosted or provider verification.
