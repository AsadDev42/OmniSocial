## ADDED Requirements

### Requirement: Honest Library caption save confirmation
Library SHALL distinguish template use in a saved draft, a failed write, and an uncommitted edit.

#### Scenario: Caption cannot be saved
- **WHEN** the user applies a template but draft storage rejects it
- **THEN** the previous caption remains unchanged
- **AND** the app states that the template was not saved
