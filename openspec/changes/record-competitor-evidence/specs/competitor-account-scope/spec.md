## ADDED Requirements

### Requirement: Trace manual competitor evidence

The workspace SHALL distinguish an explicitly cited public observation from a profile URL, a save date, a starter example and a provider lookup.

#### Scenario: Backdated manual citation
- **WHEN** an operator saves a public source URL and its actual observation date then edits notes and reloads
- **THEN** the Playbook, comparison, tracked notes, CSV and Personal backup retain the same citation and date separately from the profile link
- **AND** no link is fetched or reported as verified

#### Scenario: Missing or invalid citation
- **WHEN** the citation is incomplete, unsafe or future dated
- **THEN** the operator can correct it without losing prior data and restored invalid citations are not shown as links

#### Scenario: Legacy and starter records
- **WHEN** an uncited local record or starter example is loaded
- **THEN** a profile or old save date alone cannot become a citation and examples remain outside observed comparisons

#### Scenario: Write blocked
- **WHEN** the browser cannot save an observation or the record limit prevents adding it
- **THEN** no prior row is evicted and the operator can recover the entered values
