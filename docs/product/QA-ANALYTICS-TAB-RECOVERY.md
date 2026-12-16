# Analytics: a second tab cannot wipe newer records

## Confirmed on #62

At 320px, two Chromium tabs shared one browser profile. Tab A opened the December 14 observation (60 followers) and typed 99. Tab B then saved a different observation for December 15 (77). Saving in Tab A overwrote the December 14 record and silently removed December 15 from browser storage. This was a product defect, not a missing chart or design preference.

## Change

The browser compares saved Analytics records against the version the tab loaded or last saved before accepting edits, deletes, undo, replacement confirmation or report export. A stale form stays filled and says to copy unsaved values and reload. An open report preview closes if another tab changes the records and discards its print copy. In the same tab, successful Analytics imports or server downloads advance the saved version instead of making the next local edit appear stale. A server download that does not return Analytics leaves that category alone.

## Evidence and limits

Using the [Agency Reality Checker](https://github.com/msitarzewski/agency-agents/blob/main/testing/testing-reality-checker.md) as an evidence checklist, ran `scripts/qa_analytics_stale_records.py` against actual Chromium pages at 320, 390 and 1440px. The newer 77-follower record and original 60-follower record survive; typed 99 stays in the earlier tab. A change made while confirmation was open, stale Delete and Undo, stale CSV/PDF, and an open PDF preview all refuse the old data. After reload, a CSV contains the five surviving dated observations with their exact values and a new PDF preview agrees.

Existing Analytics capture, scope, download, PDF, real loopback SQLite download, Settings ownership, and JSON backup/restore checks ran with synthetic data only. This is a local stale-write check, not an automatic merge, cross-device sync verification, provider test, or claim of atomicity for writes started at exactly the same instant.
