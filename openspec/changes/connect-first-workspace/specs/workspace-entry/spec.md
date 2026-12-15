## ADDED Requirements
### Requirement: Account setup precedes workspace actions
The workspace SHALL distinguish provider-confirmed access from explicit local planning.
#### Scenario: New browser opens Compose
- **WHEN** the visitor has no connection or local workspace
- **THEN** show Connect your accounts and a sign-in path before editor actions
#### Scenario: Existing local work
- **WHEN** a browser-only user has saved posts
- **THEN** keep the posts accessible without representing local accounts as verified
#### Scenario: Daily work
- **WHEN** a user opens an active workspace
- **THEN** show the queue, status filters and follow-ups with accurate empty states
