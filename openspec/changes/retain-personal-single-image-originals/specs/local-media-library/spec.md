## ADDED Requirements

### Requirement: Personal post attached image original stays accessible after save
The browser SHALL retain an exact locally stored image reference on a single-image Personal post. The Queue SHALL distinguish the original file from a smaller preview and SHALL NOT substitute the preview or a visually similar file for an unavailable original.

#### Scenario: Single attached image survives reload
- **WHEN** a user attaches a single image file and saves a Personal post
- **THEN** Queue can download the exact stored bytes, including after reload and a caption edit
- **AND** its preview is a separately labelled file

#### Scenario: Missing bytes and older previews
- **WHEN** the known original is unavailable or its metadata does not match
- **THEN** the user sees the missing state and may explicitly download the preview
- **AND** legacy preview-only posts do not claim original recovery

#### Scenario: Referenced Library original
- **WHEN** the file's Library entry is removed after saving the Personal post
- **THEN** the reference still protects the original file

#### Scenario: Confirmed server replacement
- **WHEN** downloading server data would discard Personal references that do not transfer
- **THEN** its existing confirmation names that consequence and lets the user cancel to keep the local references
- **AND** unrelated Personal server posts can still be downloaded with the user's confirmation
