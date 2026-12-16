## ADDED Requirements

### Requirement: Visible keyboard destinations
The workspace SHALL show the focused profile destination and the active command on short viewports.
#### Scenario: Scrolled profile menu
- **WHEN** a keyboard user opens their profile, presses End, dismisses with Escape and reopens
- **THEN** the last link is in reach on End and the first action has visible focus on reopening
#### Scenario: Searching again
- **WHEN** a keyboard user scrolls down using arrow keys and changes the query or reopens search
- **THEN** the input has a visible focus ring and the selected first result is in view before Enter is pressed
