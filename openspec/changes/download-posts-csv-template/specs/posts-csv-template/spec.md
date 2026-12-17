## ADDED Requirements

### Requirement: The Posts CSV importer offers an example file
A new user SHALL find a single downloadable template at the canonical Library Posts CSV importer. The download SHALL be a spreadsheet-readable static file and SHALL NOT use the signed-in account or create any posts on its own.

#### Scenario: Download from an empty browser
- **WHEN** the user opens Library and chooses Download posts CSV template
- **THEN** they receive the example CSV with valid header names, safe cell content, explicit Draft status and no account or date/time
- **AND** the download does not write to the Queue or contact a provider

#### Scenario: Import the downloaded file
- **WHEN** the user chooses the actual downloaded CSV in a fresh browser
- **THEN** the normal preview offers one Personal draft, and Cancel writes nothing
- **AND** explicit import creates the exact browser draft without scheduling it; a second upload reports a duplicate
