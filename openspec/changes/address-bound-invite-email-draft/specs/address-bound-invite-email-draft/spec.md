## ADDED Requirements

### Requirement: Prepare but do not send a workspace invitation email
The Team members list SHALL allow an authorized manager to prepare an email draft for an existing verified invitation. OmniSocial SHALL NOT send the email or change its recipient.

#### Scenario: Hand off a verified invitation
- **WHEN** a manager explicitly opens the email draft for a verified invitation in their current workspace
- **THEN** the email client receives the exact invited address and the current link, and the manager reviews and sends it themselves

#### Scenario: Reject a stale invitation
- **WHEN** the invitation was replaced before the manager requests email sharing
- **THEN** Team explains that the invitation changed and does not expose any email draft action for that request
