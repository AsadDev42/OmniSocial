## ADDED Requirements

### Requirement: Duplicate an exact saved draft
Sites & Funnels SHALL duplicate only the selected saved page or step into the same project, with independent IDs and an unused export slug.

#### Scenario: Duplicate an existing draft
- **WHEN** the operator duplicates a saved draft with room remaining
- **THEN** the selected copy keeps the authored content but not test counts or built-in form addresses, and neither the original entry nor saved versions change

#### Scenario: Saving fails
- **WHEN** the draft changed in another tab or the copy cannot be saved
- **THEN** the original selection and durable project stay intact and the operator sees the reason
