# Analytics screenshot follow-up: exact report and comparison dates

The screenshots describe several features. The existing app had presets (7 days, 30 days and all time), one selected account or all accounts, a single-account followers trend, the latest-by-account comparison, and stored followers/reach/engagement/post snapshots. Queue can record per-post reach/saves/clicks. This is not a multi-account subset, per-network daily chart, period post-volume trend, or a Top performing posts screen. The saved advertising/account data does not contain independent likes, comments, shares or impressions; reach is not substituted for impressions.

## Working slice

- Open **Analytics → Custom dates** and choose exact inclusive report dates. The earlier comparison date pair is optional and can have a different duration. Select one account or an explicit platform total to compare saved latest observations from the same scope and source. The screen identifies the actual sample dates and missing metrics.
- All date changes are view-only, in the current tab like the existing presets. Invalid dates leave the previous report in place. An empty period preserves the filter and disables downloads instead of substituting different rows. Presets remain available.
- The KPI, chart, history and downloads use the same current report period. Later rows do not replace the latest row in a historical report. Current and earlier rows are not pooled, and comparison observations are not added to a file. CSV and authenticated Markdown/PowerPoint/Excel use the existing data and exact filtered-date contract.

## Verification

`CHROMIUM_PATH=<chromium> python scripts/qa_analytics_custom_dates.py` passed **3/3** (320 dark, 390 light, 1440 dark). Real loopback Settings login and SQLite sync, accessibility and validation, history and chart, an actual CSV and digest-checked Markdown download. The current window has two records and latest followers 45 even when a later row has 9,013. The earlier comparison selects 19, not a nearer different-source reading or another channel. Recorded zero and missing reach remain distinct. Cancel and Escape preserve the report; the preset restores its normal scope. No external requests, live provider connection, metrics, or data writes by the dates feature. The test verifies Markdown on the new path; other formats use the same filter path.

## Still missing or partial against the screenshots

| Capability | Evidence / next work |
| --- | --- |
| Exact multi-account subset | Single exact account or all; add an explicit set with a matching backend export contract, not repeated controls. |
| Cross-network daily performance and post counts with trend | Latest-account ranking and exact-account followers chart exist; need comparable daily observations or true posted events and a time-bucketed group view. Do not sum rolling snapshot counts. |
| Likes, comments, shares and impressions by network | Separate values are not saved. Add metric-specific provenance and supported-source availability before charts; do not invent breakdowns from engagement or reach. |
| Top performing posts | Queue's manual reach/saves/clicks provide a starting subset. Need exact posted account/date selection, honest metrics availability and linked post drilldown. |
