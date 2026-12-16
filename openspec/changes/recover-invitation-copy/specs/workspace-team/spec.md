## ADDED Requirements

### Requirement: Recover from clipboard denial without exposing the invitation by default
The app SHALL keep one invitation action and offer manual selection only after authorization, freshness, and explicit reveal checks.
#### Scenario: Clipboard works
- **WHEN** a qualified user copies a current invitation and the browser allows automatic copy
- **THEN** copy the link and confirm no email was sent without showing the link
#### Scenario: Clipboard is blocked
- **WHEN** the automatic copy is rejected
- **THEN** explain how to reveal and manually copy, with no raw link yet
#### Scenario: Operator wants to reveal
- **WHEN** the user chooses Reveal link and the server still permits the same pending invitation
- **THEN** select a read-only same-origin URL in the dialog without copying automatically, sending or navigating
#### Scenario: Invalidated state
- **WHEN** the revision, role, workspace or signed-in account is stale or the dialog exits
- **THEN** withhold or clear the link and allow retry from the member row when still permitted
