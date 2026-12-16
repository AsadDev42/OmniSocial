## ADDED Requirements

### Requirement: Queue dates distinguish overdue schedules from history
Queue SHALL use Overdue only for Ready feed posts with a valid schedule in the past, excluding posts with unconfirmed delivery. Other dated posts SHALL be grouped by date under the Post date sort.

#### Scenario: Past publication appears as history
- **WHEN** an operator filters the Queue to Posted
- **THEN** past publications are grouped by date, not displayed as overdue

#### Scenario: A schedule is overdue while planning work is not
- **WHEN** the Queue contains drafts, posts in review, and Ready feed posts with elapsed schedules
- **THEN** only the elapsed Ready feed posts appear under Overdue and carry an Overdue badge
