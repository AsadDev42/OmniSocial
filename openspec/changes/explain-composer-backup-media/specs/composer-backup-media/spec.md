## ADDED Requirements

### Requirement: Personal backup explains non-portable Composer media

A Personal backup containing a Composer draft SHALL state whether attaching its media again may be necessary, without suggesting a portable original where none is included.

#### Scenario: Included Composer draft has a missing local file

- **WHEN** a backup includes an unsaved Personal Composer draft marked as missing its device media
- **THEN** download feedback and the restore confirmation state that the device files are excluded and can be reattached in Compose
- **AND** restore still saves the supported draft fields and leaves original-file recovery to Compose

#### Scenario: Included Carousel draft has a saved media link

- **WHEN** the draft contains a saved link rather than a transferable Carousel slide set
- **THEN** the feedback states that only the saved link transfers, not the full slide set

#### Scenario: Other data is restored

- **WHEN** a backup contains no affected Composer draft or its draft is intentionally skipped
- **THEN** no missing draft-media warning is introduced
- **AND** queued media and existing safe-default cancellation work as before
