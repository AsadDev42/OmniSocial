## Why
Calendar List used a boxed month toolbar, a second status filter, and an unrelated month count. The list ignored the visible platform and status selections.

## What Changes
- Reuse the visible Calendar platform, status, workspace and client filters in List.
- Keep one stable search/sort toolbar, one count and flat rows. Hide month-only controls in List.
- Keep Month, Week and Day behavior unchanged.

## Capabilities
### New Capabilities
- `calendar-list-hierarchy`: exact filters and stable search in Calendar List.

### Modified Capabilities
None.

## Impact
Calendar List browser UI only; no change to scheduler, provider or stored records.
