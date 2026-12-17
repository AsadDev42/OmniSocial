## ADDED Requirements
### Requirement: Social accounts use one directory with a visible main action
Social accounts SHALL expose Add account first, then preserve the existing connection controls and accurate statuses in a readable directory, without repeated bordered containers.

#### Scenario: Search and filters on a small screen
- **WHEN** a user opens Social accounts on a phone
- **THEN** search stays full width, category and connection status share the following row where their labels fit or stack on the narrowest phone, and existing search, filters and account details remain available

#### Scenario: Keyboard opening of an exact platform
- **WHEN** a user selects a platform from the existing available directory
- **THEN** the same account editor opens on that exact platform and returns focus to the trigger on cancel
