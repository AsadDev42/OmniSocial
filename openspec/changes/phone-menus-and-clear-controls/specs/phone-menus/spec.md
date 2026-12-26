## ADDED Requirements

### Requirement: Menus on a phone
On a screen up to 760 px wide the app SHALL open every small menu as a sheet at the bottom of the screen, on top of all other parts.

#### Scenario: Opening a menu
- **WHEN** a person taps three dots, Filter or another menu button
- **THEN** the whole menu is visible at the bottom of the screen in full width

#### Scenario: Closing a menu
- **WHEN** a person taps beside the open menu
- **THEN** the menu closes and no button below is pressed

#### Scenario: Writing with the keyboard open
- **WHEN** the keyboard covers the lower part of the screen
- **THEN** no fixed bar lies over the text or its tools

### Requirement: No demo labels
The app SHALL show no label, badge or banner that calls its content a demo or a sample.

#### Scenario: Opening any page
- **WHEN** a person opens a page of the app
- **THEN** no label on it says demo or sample data

### Requirement: Empty first visit
The app SHALL start without invented content, and SHALL fill a workspace only when the person asks for it.

#### Scenario: First visit
- **WHEN** a person opens the app for the first time
- **THEN** no page shows posts, people, projects or numbers

#### Scenario: Update with existing content
- **WHEN** a browser already holds content from an earlier version
- **THEN** that content stays
