## ADDED Requirements

### Requirement: Recheck the saved post at the last reversible delivery step
The worker SHALL compare the prepared post to the current saved Ready record and confirm its authorized due destination before making the final publishing request.

#### Scenario: Saved change during preparation
- **WHEN** the owner changes a caption, returns a post to Draft or reschedules it before the final provider handoff
- **THEN** the worker releases the unsubmitted claim without publishing the old contents or changing the new record

#### Scenario: Confirmed and unconfirmed handoffs
- **WHEN** a still-current post is submitted
- **THEN** only an explicit publication receipt makes it Posted, and ambiguous delivery remains held without retrying the original unconfirmed request
