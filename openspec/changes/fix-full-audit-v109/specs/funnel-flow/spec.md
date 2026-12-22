## ADDED Requirements

### Requirement: Follow a person from source to customer
The Sites & Funnels page SHALL show the sources, the steps and the pipeline stages of the selected funnel, and SHALL add a person to a funnel only after the owner selects them.
#### Scenario: Someone who commented is added
- **WHEN** the owner reviews waiting people and adds one
- **THEN** that person appears once in Contacts with their source and the funnel, and the action can be undone.
#### Scenario: A person opted out
- **WHEN** a waiting person is marked as opted out in Contacts
- **THEN** the funnel does not list or add them.
#### Scenario: Form leads come back
- **WHEN** a CSV with a funnel name and `utm_source` is imported
- **THEN** each lead joins the matching funnel and keeps its source.
