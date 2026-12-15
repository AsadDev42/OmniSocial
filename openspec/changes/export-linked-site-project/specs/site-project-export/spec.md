## ADDED Requirements

### Requirement: Navigable static project export

Sites & Funnels SHALL export a local ZIP with an index page and one HTML file per other project page, without uploading or modifying the project.

#### Scenario: Operator opens the downloaded archive
- **WHEN** an operator unzips a visual website or funnel
- **THEN** opening index.html gives navigation to valid relative files, and each filename is unique even when slugs repeat

#### Scenario: Active variants and forms
- **WHEN** the project contains a funnel step with an active variant and a lead form
- **THEN** the export keeps that variant and its destination; the archive provides no automatic A/B routing or live CRM

#### Scenario: Single page
- **WHEN** the operator downloads only one visual page
- **THEN** the file does not show navigation links to missing companion pages
