## ADDED Requirements

### Requirement: One Comments sign-in entry
Signed-out Comments SHALL offer one action to the existing sign-in form and return to Comments on authenticated success.

#### Scenario: Login to use the Comments page
- **WHEN** a signed-out user selects the Comments sign-in action and authenticates successfully
- **THEN** the app returns to Comments without opening Inbox or publishing setup
- **AND** the app has not fetched any provider comments

#### Scenario: Provider-specific prerequisites
- **WHEN** a user opens either source without usable credentials or permissions
- **THEN** the source names its own prerequisite without offering a dead lookup or duplicate sign-in
