## ADDED Requirements

### Requirement: Composer describes same-browser attachment recovery truthfully
The Composer SHALL distinguish original device attachments, saved previews, and missing attachments when opening a Personal draft in the same browser.

#### Scenario: Restore the exact original
- **WHEN** the saved reference and original bytes are available after reload
- **THEN** the same preview and original download return without an erroneous attachment warning
- **AND** the UI does not claim the bytes are shared or included in a portable backup

#### Scenario: The original is missing
- **WHEN** the preview survives but the same-browser original cannot be recovered
- **THEN** the preview remains and the media status identifies it as such
- **AND** the original download does not silently provide the preview

#### Scenario: No saved attachment can be recovered
- **WHEN** the stored draft references a previously attached file but no file or preview can be recovered
- **THEN** the app explains that the attachment was not restored and offers the existing reattach, media-link or explicit continue-without-media choices
- **AND** while the check is pending the UI does not describe the file as lost
