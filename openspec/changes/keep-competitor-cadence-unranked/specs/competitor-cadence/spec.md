## ADDED Requirements

### Requirement: Saved cadence does not imply a matched week
The playbook SHALL retain individual posting rates and their source notes without ranking or averaging them, comparing them to the owner's rate or using them as a target. A source note date is not evidence that two seven-day observation windows match.

#### Scenario: An old source and a recent Personal snapshot
- **WHEN** a competitor's saved source is from a different period than the operator's seven-day Analytics observation
- **THEN** the two data points remain visible with context, but the playbook does not present a cadence gap or recommend changing posting frequency

#### Scenario: Missing and zero remain different
- **WHEN** the operator views or exports a peer with no rate and a peer with a recorded zero
- **THEN** the first remains unknown and the second remains zero without declaring the operator a winner

### Requirement: Suggestions use the notes that support them
The playbook SHALL retain format, hook and pillar suggestions based on the operator's queue and saved peer notes. Peer cadence SHALL NOT determine which peer or hook the suggestion cites.

#### Scenario: The highest recorded rate has no supporting hook
- **WHEN** the highest-rate competitor is not the peer whose matching format and actual hook were recorded
- **THEN** a hook suggestion credits the peer who supplied it and opens only an unscheduled draft
