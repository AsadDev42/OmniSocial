## ADDED Requirements

### Requirement: Plan a first post from the public site
The site SHALL distinguish planning in a browser from provider delivery and provide real screenshots, an example preview and a private entry into Compose.

#### Scenario: Inspect the product
- **WHEN** a visitor chooses an example and enlarges it
- **THEN** its matching screenshot opens and closing it returns focus to its trigger

#### Scenario: Continue a draft
- **WHEN** the visitor supplies a caption, platform, link and comment and continues
- **THEN** Compose receives those fields in the same tab without exposing them in the URL or publishing a post

### Requirement: Navigate to setup on any device
Each public marketing page SHALL provide a visible app entry, support keyboard dismissal, and identify a useful next action.

#### Scenario: Explore costs or setup
- **WHEN** the visitor opens the navigation on a narrow phone or desktop and presses Escape
- **THEN** the menu closes and focus returns to the button that opened it
