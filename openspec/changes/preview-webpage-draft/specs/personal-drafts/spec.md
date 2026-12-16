## ADDED Requirements

### Requirement: Review a webpage before creating a Personal draft
A portable webpage preview link SHALL pass only an explicit HTTPS source URL and optional title to a read-only preview. Accepting the preview SHALL require a current, empty local Personal Composer and SHALL create only a Draft in the browser, with no recipient, schedule or publish attempt.

#### Scenario: Opening or canceling the preview
- **WHEN** an operator opens a valid preview link without confirming
- **THEN** they can see its exact source, but no draft or post is created and the source URL is not fetched

#### Scenario: A draft, signed-in session or browser conflict already exists
- **WHEN** creating a new Personal draft could replace current data
- **THEN** the handoff leaves it unchanged and offers manual copy instead
