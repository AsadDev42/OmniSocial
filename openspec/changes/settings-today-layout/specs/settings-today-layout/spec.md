## ADDED Requirements

### Requirement: Related Settings pages share one menu line
The Settings menu SHALL show related pages as one line, and the open page SHALL offer the others as tabs. Every Settings page MUST stay reachable by its own address and by search.

#### Scenario: An old address is opened
- **WHEN** a person opens `#settings/queue`
- **THEN** Queue times is shown, its tab is selected and the line "Posts and times" is marked in the menu

### Requirement: Today puts the next work first
Today SHALL show "Up next" right after the numbers when the queue has posts, and SHALL list only the first steps that are not done.

#### Scenario: One step is left
- **WHEN** the queue has a dated post and no account is added
- **THEN** only "Add an account" is listed, beside "Up next"

### Requirement: Long outreach lists on Today are cut
Today SHALL show at most three brands in each outreach list and SHALL offer the full list when there are more.

#### Scenario: Ten brands
- **WHEN** ten brands belong in Outreach status
- **THEN** three are shown and "See all 10" opens Brand outreach
