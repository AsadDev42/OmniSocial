## ADDED Requirements

### Requirement: Reachable Outreach actions on mobile
A populated Outreach card SHALL fit its viewport without clipping action controls or shifting the note dialog outside the visible page.

#### Scenario: Complete a note by touch
- **WHEN** an operator taps Add a note on a populated Outreach card and confirms all four prompts
- **THEN** all values save to that record and remain after reload, without any message being sent.

#### Scenario: Cancel while editing
- **WHEN** the operator cancels before confirming the last prompt
- **THEN** none of the partially entered values replace the saved notes.
