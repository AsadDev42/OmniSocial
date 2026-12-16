## ADDED Requirements

### Requirement: Daily manual posting activity by network

Analytics SHALL count distinct currently Posted browser-local Personal posts with attributable manual-recording history, grouped by the day recorded in Karachi time and by network within the current Analytics filters. It SHALL keep this distinct from confirmed publication and account snapshots.

#### Scenario: Recorded day differs from the saved posting date
- **WHEN** a user confirms a local Personal post as Posted on a different calendar date from its schedule
- **THEN** the activity view shall count the post once on the supported manual recording day, not the schedule or a provider timestamp.

#### Scenario: Unavailable or ambiguous count
- **WHEN** a date/network cell lacks a matching record or a post has no attributable manual record
- **THEN** the activity view shall not invent a zero or include the ambiguous post.

#### Scenario: Report subset and exports retain scope
- **WHEN** the operator applies an exact account selection and date window
- **THEN** daily activity shall use the selected platform/account pairs and recorded days while the existing account exports remain unchanged.
