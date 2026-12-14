## ADDED Requirements
### Requirement: Reels need video before readiness
OmniSocial SHALL require video media before marking a Reel / Short Ready through Compose, Queue, approval or API. It SHALL let users save incomplete Drafts and submit for review. It SHALL refuse to send legacy Ready Reels whose video does not pass the same checks.

#### Scenario: Missing or wrong video
- **WHEN** a user marks a Reel / Short Ready without qualifying video
- **THEN** the attempt is blocked with guidance, and saved data remains unchanged

#### Scenario: Draft remains editable
- **WHEN** a user saves a Reel / Short with no media as Draft
- **THEN** the draft persists and can be reopened for editing

#### Scenario: Legacy Ready record reaches worker
- **WHEN** a scheduled Reel / Short lacks qualifying video
- **THEN** its attempt fails visibly without calling the provider
