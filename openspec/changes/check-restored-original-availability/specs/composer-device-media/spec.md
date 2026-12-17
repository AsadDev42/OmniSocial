## ADDED Requirements

### Requirement: Restored previews are not described as originals in Compose

The Personal restore review SHALL distinguish saved attachment previews from full-resolution originals stored on the source device. Compose SHALL verify the exact local attachment reference and original bytes before representing an original as available.

#### Scenario: New browser after backup restore
- **WHEN** a user confirms a Personal backup in a browser without the original bytes and reopens the restored post in Compose
- **THEN** the caption, preview and post details survive, and the attachment status identifies the unavailable original and the saved preview
- **AND** requesting the original cannot download a preview or a different local file with the same thumbnail

#### Scenario: Original remains in the same browser
- **WHEN** the exact saved file can be read from the referenced device storage
- **THEN** the original becomes available without substituting a preview

#### Scenario: A read completes after replacement or draft change
- **WHEN** the original check is underway and the user replaces the file or leaves the edit
- **THEN** the earlier read does not repaint the replacement or the newly active draft
- **AND** the UI does not offer an original download before the check finishes
