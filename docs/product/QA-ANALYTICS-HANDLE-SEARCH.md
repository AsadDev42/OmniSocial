# Stage 13: Analytics account search and report correctness

**Confirmed on the Stage 12 baseline.** In Chromium at 320px, Analytics → Last 7 days → select the exact Instagram account showed 20 followers, trend values 10, 17, 20 and three CSV rows. Adding the account's @handle as a search reduced the chart to no trend, the KPI to 17 and the CSV to one row. (The two other records used the same account spelling without @.) The local HTTP CSV baseline also dropped the bare spelling.

**Fixed.** A meaningful @handle search additionally matches a saved account prefix with or without @. It follows existing text and Unicode normalization. A bare @ is still literal. Exact platform and account scope always win over fuzzy search. The original saved spellings, filter dates, totals, row order, provenance, snapshot digest, and permissions did not change.

**Browser:** `CHROMIUM_PATH=<chromium> python scripts/qa_analytics_handle_aliases.py` passed at **320/390/1440px** with actual downloaded CSVs. At 7 days, KPI 20 and chart 10, 17, 20 matched all three exact rows for ASCII and Unicode @; 30 days included the fourth observation. An account on another platform, a similarly named account, and the explicit platform total were not included. A recorded 0 and a blank stayed distinct.

**API:** `node --test backend/test/{analytics,analytics-markdown,analytics-excel,analytics-powerpoint}.test.js` passed **24/24**. Added a real localhost Express/SQLite CSV and matching digest Markdown case covering the same spelling difference, date/neighbor/platform boundaries, literal @ and normal source search.

Only synthetic browser and disposable local API data were used. No real provider, new account, external sending, or hosted-availability claim.
