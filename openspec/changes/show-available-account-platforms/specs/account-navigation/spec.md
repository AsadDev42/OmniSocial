## ADDED Requirements

### Requirement: Browse available platforms separately from saved accounts
Social accounts SHALL show available platforms separately from saved identities. Shortcuts SHALL use the existing Add account editor, preselecting the exact displayed platform and never treating availability as a real connection.

#### Scenario: Open a platform choice and cancel
- **WHEN** a visitor chooses Facebook Page, LinkedIn Profile, or another available platform
- **THEN** the same Add account dialog opens with that exact selection and Cancel leaves the saved account count unchanged

#### Scenario: Expand the rest of the catalog and save an account
- **WHEN** a visitor reveals the other platforms, chooses a LinkedIn Page or a Facebook Group, and saves a valid local handle
- **THEN** exactly one saved identity appears for the chosen platform, remains there after reload, and is not represented as connected
