## ADDED Requirements

### Requirement: A saved Idea can be reused as a Personal draft caption

The existing Ideas Board SHALL let an operator explicitly copy an idea's title and optional multiline notes into the current Personal Draft without scheduling or changing destinations, dates, media, side captions, or source idea stage.

#### Scenario: Use an idea and save an editable Queue draft
- **WHEN** the operator chooses the idea and confirms replacing existing caption text if needed
- **THEN** the exact draft caption restores on reload
- **AND** explicit Draft save creates the corresponding Queue item for the exact chosen account while the source idea remains reusable

#### Scenario: Preserve concurrent or ineligible work
- **WHEN** the operator cancels, the selected idea or saved draft changes, is editing a queued or Team post, or storage denies the new draft
- **THEN** the view reports the applicable reason and does not overwrite the previous draft or create a post

#### Scenario: Prevent accidental duplicate captures
- **WHEN** equivalent title, channel and notes are entered again
- **THEN** only the original idea is retained
- **AND** a different set of notes or channel can be saved independently
