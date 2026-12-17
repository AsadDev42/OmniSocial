## ADDED Requirements

### Requirement: Preserve existing media at Library capacity
The browser Library SHALL retain existing records and original files when an upload or a save would exceed its existing cap.

#### Scenario: Full Library contains an original referenced by Queue
- **WHEN** a user uploads a file with no available Library slot
- **THEN** none of the new batch is saved and the existing originals remain available in Queue after reload

#### Scenario: A slot is explicitly freed
- **WHEN** a user removes a chosen, unreferenced item and uploads within the free space
- **THEN** the upload succeeds without displacing other files

#### Scenario: Direct attachment in Compose
- **WHEN** the user attaches a local file in Compose or tries to save it to a full Library
- **THEN** the cap does not prevent attachment or change the new draft, existing Library entries or saved media
