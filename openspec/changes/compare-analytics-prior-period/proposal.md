## Why

The latest account record and the previous matching record can be days or months apart. The selected reporting range was not enough to tell whether an earlier baseline came from the preceding period or a different source.

## What Changes

- In selected Analytics account detail, compare the latest matching observation with a same-source observation in the immediately preceding 7- or 30-day window.
- Show observation dates, source, missing metrics and true zero change. Do not imply that observations are period totals.
- Leave all-time summaries, other scopes, stored data and existing export formats unchanged.

## Impact

- Affected capability: DATA-01, browser-local analytics reading.
- Affected code: Analytics detail in app.js and focused browser acceptance.
- No refresh requests, backend changes, new dependencies or provider traffic.
