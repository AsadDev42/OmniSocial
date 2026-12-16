## ADDED Requirements

### Requirement: Preserve posts moved into Personal data during workspace removal
Workspace deletion SHALL advance the Personal sync revision of each account that receives a retained post, in the same transaction as the move.

#### Scenario: Editing on another device
- **WHEN** a device still has the former Personal snapshot after one or more Team posts became Personal
- **THEN** an upload of that older revision returns the existing sync conflict, without deleting the retained posts

#### Scenario: Review and upload
- **WHEN** the author downloads the current Personal snapshot and includes its retained posts in a later upload
- **THEN** the saved posts keep their IDs and normal editing continues

#### Scenario: Unaffected accounts
- **WHEN** a user's Personal post set did not change, or the deleted workspace had no posts
- **THEN** its Personal revision is not advanced by the deletion
