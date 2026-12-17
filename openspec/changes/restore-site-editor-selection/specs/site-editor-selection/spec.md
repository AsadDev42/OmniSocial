## ADDED Requirements

### Requirement: Reload preserves the exact validated Sites or Funnels editor selection
After a deliberate editor selection, refreshing the same browser tab SHALL reopen the same available project and its selected page or step. It SHALL NOT change the project chosen for ZIP export. Missing or mismatched saved IDs SHALL NOT retarget export to some other project.

#### Scenario: Switch among a saved website and funnel
- **WHEN** the user opens a later page of a website, leaves and returns, then reloads
- **THEN** that same project and page appear
- **AND** downloading the project ZIP uses that website, not the most recently created funnel

#### Scenario: A previously selected page or project was removed
- **WHEN** the saved selection no longer matches its content
- **THEN** the app does not show or export a different project as if selected
