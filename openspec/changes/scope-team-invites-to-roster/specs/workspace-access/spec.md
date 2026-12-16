## ADDED Requirements

### Requirement: Team invitation controls use a verified workspace
The Team screen SHALL hold invitation controls unavailable until a roster for the exact selected workspace and session has been confirmed and the current role allows invitations.

#### Scenario: A manager switches workspace before an unsent invitation is submitted
- **WHEN** the roster is loading for a different workspace
- **THEN** Team names the loading workspace, does not offer invitation actions, and does not carry the previous workspace's unsent invitation into the new one

#### Scenario: The manager returns to the prior workspace or signs out
- **WHEN** the manager returns in the same session
- **THEN** unsent input for that workspace remains in the current tab only and cannot appear after sign-out
