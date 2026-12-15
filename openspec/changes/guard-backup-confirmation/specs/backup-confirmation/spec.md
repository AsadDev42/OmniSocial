## ADDED Requirements

### Requirement: Backup confirmation must describe and protect its write scope
Restore SHALL name the module categories it will replace, SHALL refuse confirmation after concurrent observed browser-data changes, and SHALL keep unlisted categories unchanged.

#### Scenario: Contacts changes in another tab
- **WHEN** a Contacts backup is being confirmed and another tab saves newer Contacts
- **THEN** nothing from the backup is applied and the operator can review the file again.

#### Scenario: Partial backup
- **WHEN** a backup contains Contacts and no bio links
- **THEN** Contacts are restored after confirmation without touching bio links, even if they are newer than this tab's in-memory copy.

### Requirement: Device media portability disclosure
Settings SHALL disclose that a JSON backup does not contain originals stored separately on the device.

#### Scenario: Restore includes original-media references
- **WHEN** a backup includes a local Carousel or Library entry referring to a device-stored original
- **THEN** confirmation explains that saved previews and links can transfer but the original files are not included.

#### Scenario: Download an original after a metadata-only restore
- **WHEN** an original file is no longer present on the device but a saved preview is present
- **THEN** downloading the original reports it as unavailable and does not silently substitute the preview.
