# Find a saved manual Analytics reading outside the report dates

Before: a first user could save an old reading successfully but obtain no record or CSV in the active report. The receipt did not offer a path to the date controls, which could be nearly 1,800 CSS pixels away on a phone.

After: when only the date range excludes the saved item, a persistent inline receipt shows the date and a 44px action to focus the existing date-range control. A custom range focuses Custom dates; nothing widens the report or exports data automatically. A normal included save stays unchanged, and if non-date filters also exclude the item, the generic notice remains accurate.

QA: 320 and 390 touch, 1440 keyboard, exact first and included manual readings, date ranges, record visibility, export file, storage and reload. The CSV preserves zero versus unrecorded blanks. Synthetic browser records only; no shared, connected provider or external writes.

`CHROMIUM_PATH=/tmp/chromium python scripts/qa_first_manual_analytics.py`. On desktop, one Tab after the keyboard Save can reach the inline action. Moving to Accounts hides the old receipt; included saves keep ordinary focus.
