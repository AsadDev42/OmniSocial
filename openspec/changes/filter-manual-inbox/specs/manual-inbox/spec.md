## ADDED Requirements

### Requirement: Filter the Manual inbox without fetching messages
The Manual inbox SHALL let users filter by stored message type and inclusive received dates alongside the existing search, status and exact receiving-account filters.

#### Scenario: Filter comments among mixed records and platforms
- **WHEN** the user chooses Comments and sets a date interval alongside another filter
- **THEN** only local records whose kind, received date (inclusive), and other filters match appear, without provider activity or data writes

#### Scenario: Enter an invalid interval or clear filters
- **WHEN** the end date is earlier than the start date, or the date entry is invalid
- **THEN** the UI explains the problem and still shows the last valid interval, with one action to clear all filters
