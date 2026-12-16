## ADDED Requirements

### Requirement: Download an editable Personal Excel report
The service SHALL generate an Excel workbook only for the authenticated user's matching Personal preview and SHALL not silently truncate or broaden its selection.

#### Scenario: Matching rows
- **WHEN** a signed-in Personal operator requests Excel for the exact ordered preview
- **THEN** the workbook contains the reviewed scope, latest metrics and each matching observation, preserves numeric zero separately from unset cells, and includes no formulas or external content

#### Scenario: Non-matching scope
- **WHEN** authentication, row ownership, matching digest or export limits fail
- **THEN** no workbook downloads, no scope is broadened, and no stored data changes

#### Scenario: Existing formats remain accessible
- **WHEN** the operator chooses a different format or has no compatible authenticated server
- **THEN** Markdown and PowerPoint keep their existing contracts and local CSV/Print still work
