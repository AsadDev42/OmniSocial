## ADDED Requirements

### Requirement: Overview carousel opens its saved Queue item

An Overview card for a saved Personal carousel SHALL open the same post in focused Queue view, regardless of the general Queue filters. The route SHALL preserve the user's prior filters and reuse existing Personal post ownership and saved-record checks.

#### Scenario: Earlier Queue search excludes the carousel

- **WHEN** the operator follows See Carousel slides in Queue from Overview with a previous Queue search that excludes that post
- **THEN** Queue shows exactly the requested carousel and its normal carousel media panel
- **AND** Back returns to Overview and reopening the focused URL still shows that same post
- **AND** returning to the general Queue restores the previous search without changing any saved data
