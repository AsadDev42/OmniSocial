## ADDED Requirements

### Requirement: The primary Personal photo description stays with the intended photo
The browser-local composer SHALL let the user add an optional description next to the attached primary photo and SHALL use that description for that photo in Compose and Queue. The existing post metadata SHALL carry it through reload and JSON backup. The app SHALL NOT attach an old photo's description to a different image or imply a backup preview is the original.

#### Scenario: Preserve a description in a local draft
- **WHEN** a user attaches a primary photo, adds a description and reloads the draft
- **THEN** the same photo preview and description are available for editing
- **AND** saving to Queue and reopening the same draft preserves the description

#### Scenario: Restore and manually publish a backup
- **WHEN** the user restores a backup that includes an eligible photo preview and description
- **THEN** that preview uses the restored description without implying the original file is present
- **AND** where manual posting is available its separate photo description can be copied without changing the caption or post status

#### Scenario: Change the pictured content
- **WHEN** the user removes or replaces the primary photo
- **THEN** the new image never reuses the removed image's description
- **AND** unrelated thread or carousel descriptions are not overwritten

#### Scenario: A restored working draft lacks the original image
- **WHEN** an unqueued backup kept only the description, not the photo
- **THEN** the old description is read-only until an image is chosen
- **AND** a new image starts with a blank description and a caption-only save carries no image description
