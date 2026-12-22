## ADDED Requirements

### Requirement: Each workspace keeps its own data
The app SHALL keep posts, messages, contacts, funnels, library, analytics, settings and files of each workspace apart, and existing data SHALL become the first workspace unchanged.
#### Scenario: The user switches workspace
- **WHEN** another workspace is chosen in the side bar
- **THEN** every page, the bell, search and the backup show only the data of that workspace.
#### Scenario: One workspace is cleared or deleted
- **WHEN** the user clears or deletes a workspace
- **THEN** the other workspaces keep all data, photos, site pictures and WhatsApp files.
