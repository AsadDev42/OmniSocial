## ADDED Requirements

### Requirement: Queue times of one account
Settings SHALL let a person give one account its own queue times, the same for every day or by weekday. Every place that picks a free queue time for a post SHALL use the times of the account of that post.

#### Scenario: Next free time
- **WHEN** an account has times of its own and a post for it takes the next free time
- **THEN** the time comes from that account, and posts for other accounts use the general times

#### Scenario: A day without posts
- **WHEN** a weekday of that account is empty
- **THEN** no time is picked for that account on that day, and other accounts are not affected

#### Scenario: Switched off
- **WHEN** the person turns off the own times
- **THEN** the account uses the times of all accounts again and Undo brings its own times back

#### Scenario: New name
- **WHEN** the account gets a new name
- **THEN** its times stay with it
