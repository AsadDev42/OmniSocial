## Why

An Analytics report loses observations when the user searches for the account's conventional @handle but some dates stored the same handle without @. At 320px, the exact-account 7-day report dropped from three rows and 20 followers to one row and 17 followers; the trend chart disappeared and the CSV silently omitted two observations.

## What changes

- Recognize a non-empty @handle query as an account-prefix search irrespective of leading @ on the saved account.
- Match the same query in browser reports and all authenticated export formats, in addition to existing search behavior.
- Preserve the exact platform/account scope, date bounds, sort and original stored/display/CSV spellings.

## Impact

Analytics search, preview and exports only. No control, design-token, schema, write, permission, provider, or account identity change.
