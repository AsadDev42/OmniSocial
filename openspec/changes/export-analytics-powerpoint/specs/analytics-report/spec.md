## ADDED Requirements

### Requirement: Download an editable Personal PowerPoint report
The service SHALL generate a native PowerPoint deck only for the authenticated user's matching Personal snapshot. The deck SHALL include all selected observations in their reviewed order.

#### Scenario: Exact Personal snapshot
- **WHEN** the browser submits the preview's matching digest for 1 to 240 observations
- **THEN** a deck with editable text and tables contains that account, date range, ordering, sources, zeros and missing values; no provider is contacted

#### Scenario: No valid snapshot
- **WHEN** the selected rows changed, no rows match, more than 240 rows match, or the session no longer owns the preview
- **THEN** no export starts and the interface explains how to recover without discarding data

#### Scenario: Existing exports
- **WHEN** the user cannot use PowerPoint export from this browser or server
- **THEN** local CSV and browser print stay available, and the supported Markdown API contract is unchanged
