## ADDED Requirements

### Requirement: Queue shows one primary path above a readable list

Queue SHALL use a single New post action and separate navigation, filtering and actual results without repeating card framing around each item of chrome.

#### Scenario: Empty queue
- **WHEN** an operator opens Queue with no posts
- **THEN** New post is the only primary creation action and the empty message names it

#### Scenario: Queue filtering on a narrow screen
- **WHEN** a narrow viewport or app rail leaves too little room for one filter row
- **THEN** filters wrap or use the existing mobile disclosure without narrowing the platform or account field below its readable slot

#### Scenario: Navigation and status by keyboard
- **WHEN** an operator selects Queue, Calendar, or a Queue status by keyboard
- **THEN** visible focus and pressed state remain distinct, and Calendar still opens in its existing layout
