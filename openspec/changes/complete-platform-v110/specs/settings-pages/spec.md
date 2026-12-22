## ADDED Requirements

### Requirement: A settings tab shows only its own settings
Settings SHALL show one tab at a time without scrolling the page to it, and each tab SHALL have its own address.
#### Scenario: A tab is chosen
- **WHEN** the user presses Queue times
- **THEN** only the queue times are shown, the address names the tab, and Back returns to the previous one.
#### Scenario: A setting is changed
- **WHEN** a setting is changed
- **THEN** it is saved at once and the pages that use it follow.
