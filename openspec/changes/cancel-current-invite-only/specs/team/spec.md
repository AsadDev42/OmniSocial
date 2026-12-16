## ADDED Requirements

### Requirement: Cancel only the exact pending invitation

An authorized Team manager SHALL cancel a pending invitation using its current revision and the exact workspace and membership IDs.

#### Scenario: The pending revision still matches
- **WHEN** an authorized manager confirms a current pending invite
- **THEN** only that link is canceled and the cancellation is audited.

#### Scenario: The team member has already joined or the link was replaced
- **WHEN** an older confirmation submits
- **THEN** refuse the cancel, keep the active membership or replacement link, and let the manager refresh the list.

#### Scenario: A replacement action targets an already replaced link
- **WHEN** a manager submits a Replace confirmation for an older revision
- **THEN** keep the current link active and tell the manager to refresh. A cross-process change from invited to active must never be reversed by invite replacement.
