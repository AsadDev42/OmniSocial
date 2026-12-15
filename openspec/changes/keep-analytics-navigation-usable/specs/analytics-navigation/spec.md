## ADDED Requirements

### Requirement: Operable analytics navigation on narrow and keyboard layouts
The shared shell SHALL fit the viewport without horizontal document scrolling. Analytics selectors SHALL retain focus and expose the selection state when the data view is redrawn.

#### Scenario: Long analytics account on a narrow screen
- **WHEN** an account has a long handle and multiple recorded metrics
- **THEN** the document fits the viewport while the comparison table can scroll within its own container.

#### Scenario: Select an account by keyboard
- **WHEN** the user activates a comparison or summary selector with the keyboard
- **THEN** keyboard focus remains on that same selector and its resulting selection state is announced.
