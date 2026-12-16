## ADDED Requirements

### Requirement: Calendar moves preserve newer queue changes
Calendar SHALL verify the saved Personal Queue immediately before saving a drag move and before undoing one. A changed or unreadable queue SHALL leave the stored data untouched and tell the user what to do next.

#### Scenario: Another tab saves during an elapsed-time confirmation
- **WHEN** the operator drops a Ready post on an elapsed time and another tab saves a sibling while confirmation is open
- **THEN** confirmation changes neither the date nor the saved caption, and the newer queue remains intact

#### Scenario: Another tab saves before undoing a move
- **WHEN** the operator moves a date and another tab updates the queue before Undo
- **THEN** Undo does not revert the move or overwrite the sibling edit, and the operator is directed to reload
