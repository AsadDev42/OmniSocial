## ADDED Requirements

### Requirement: Record separate non-final input on an exact review revision
An authorized non-author member SHALL be able to record one advisory opinion for the currently reviewed Team post without changing its publication state.

#### Scenario: Two different members review the same saved post
- **WHEN** two eligible members record opinions on the same exact review revision
- **THEN** the totals reflect both members, a retry or replacement does not add a second count, and the post remains in Review

#### Scenario: The post or membership changed
- **WHEN** the submitted review revision or member access is no longer current
- **THEN** the write fails without updating the post, and prior-revision or former-member opinions are not included in current totals
