## ADDED Requirements

### Requirement: Preserve a single Personal video
The browser SHALL preserve its local media reference when one device video is saved into a Personal post. It SHALL distinguish the poster from the exact original.

#### Scenario: A Personal video survives Queue and Edit
- **WHEN** a user attaches a device video, saves the post and reloads
- **THEN** the original can be downloaded unchanged and the video preview opens again in Edit

#### Scenario: The binary no longer exists
- **WHEN** a saved reference exists but the original file is missing
- **THEN** the application does not substitute a poster, claim an original download, or mark that Reel Ready based solely on metadata

### Requirement: Do not send a device reference in workspace sync
The application SHALL keep these Personal device videos out of sync and not imply that browser-local Ready means provider delivery.

#### Scenario: Local video is Ready for manual planning
- **WHEN** the user confirms a Personal Reel with a verified device video
- **THEN** Ready remains local, and no server mutation or provider send follows
