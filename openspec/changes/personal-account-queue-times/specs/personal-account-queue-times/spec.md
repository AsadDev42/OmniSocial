## ADDED Requirements

### Requirement: Personal accounts can have separate daily queue suggestions

Settings SHALL allow a saved Personal account to override or restore the common daily times. The override SHALL be scoped to the platform and normalized account handle and only apply to Personal Composer. Team Composer keeps the browser's default times.

#### Scenario: Two Personal accounts use distinct times
- **WHEN** an override is saved for one account
- **THEN** Composer shows its times in the draft's chosen time zone
- **AND** another account still uses the default unless it has its own override
- **AND** the suggestion does not write a post, change approval state or contact a provider

#### Scenario: Restore the default or back up
- **WHEN** an account override is reset
- **THEN** the next suggestion follows the browser default

#### Scenario: Restore from backup
- **WHEN** a validated Personal backup is exported or restored
- **THEN** the account settings can be carried without including Team settings
