## ADDED Requirements

### Requirement: Rotate a separate copy of a saved photo

The Library SHALL let the user preview quarter-turn rotation of a supported browser-local static PNG or JPEG, save a new PNG with rotated original-size pixels and keep the original file and card intact.

#### Scenario: Review, save and use a derivative
- **WHEN** a user rotates a supported Library photo and selects Save rotated copy
- **THEN** both distinct files remain available after reload
- **AND** the derivative can be downloaded and attached to the browser-local Composer while leaving the current caption and destination unchanged

#### Scenario: Cancel or fail safely
- **WHEN** the user cancels, a source is missing or changed, validation fails, the list is full, or the browser cannot finish writing the copy
- **THEN** the existing media and Composer draft are not replaced
- **AND** no thumbnail or unpersisted derivative is presented as a saved original
