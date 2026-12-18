## ADDED Requirements

### Requirement: The Campaigns toolbox has one keyboard-reachable active tool
The Campaigns tablist SHALL traverse all its mounted tabs in visual order and SHALL keep exactly one tab selected, one tab in the ordinary focus order and only that tool's panel visible.

#### Scenario: Reach the far end of the tab strip
- **WHEN** the user presses End or moves through the tabs with the arrow keys
- **THEN** the selected tool, including an extension tool, receives visible focus within the strip
- **AND** the user can return to the first tool with Home or use a pointer on any shown tab

#### Scenario: Return from a different tool to an existing Ad draft
- **WHEN** the user switches away from a partly filled local Ad draft and then opens its tool again
- **THEN** the form is still there and the other tool does not remain visible
- **AND** changing tabs neither submits the draft nor changes a connection

#### Scenario: Discover extension tools on a narrow screen
- **WHEN** the user opens Campaigns from the workspace menu with less than one row of available space
- **THEN** every tool label fits inside the visible page width without a sideways gesture
- **AND** wrap order matches the order of keyboard navigation
