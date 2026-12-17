## ADDED Requirements

### Requirement: One entry for project creation
The builder SHALL expose a single New project control with website, funnel and Link in Bio choices. Opening or closing the chooser SHALL NOT save, publish, or change a project.

#### Scenario: Successful creation
- **WHEN** the user chooses a project type and local storage confirms the save
- **THEN** the chooser closes and focus moves to the saved project's name field

#### Scenario: Keyboard cancellation
- **WHEN** the user presses Escape with the chooser open
- **THEN** it closes, focus returns to New project, and no records change

### Requirement: Keep preview separate from publishing
The builder SHALL label the local sandbox preview and SHALL keep HTML exports and version actions available separately from project selection.

#### Scenario: Return to the editor on a narrow screen
- **WHEN** the user follows Back to editor from the preview
- **THEN** focus moves to the current editor without leaving the builder or changing the draft
