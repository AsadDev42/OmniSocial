## ADDED Requirements

### Requirement: Comment automations bind one eligible Meta connection
The server SHALL keep new rules paused unless an authorized workspace manager explicitly enables a rule for one eligible Instagram or Facebook Page connection with the matching provider, account, and action scopes. No other automation surface changes.

#### Scenario: The user saves a draft
- **WHEN** an editor saves a rule without selecting a verified eligible connection
- **THEN** the rule is saved paused, with no outbound work scheduled

#### Scenario: A connection is not eligible or is outside the workspace
- **WHEN** a manager enables a rule without a matching, connected, unexpired, unpaused OAuth connection and its required scopes
- **THEN** the rule stays unchanged and the workspace receives safe setup guidance without exposing any credentials

#### Scenario: A signed event or queued job does not match its bound account
- **WHEN** the webhook account mismatches or the exact connection is no longer eligible at dispatch
- **THEN** no provider call occurs; a queued job blocked by this check records the reason and is not automatically retried

#### Scenario: A bound Facebook Page or Instagram rule sends a public reply
- **WHEN** a valid bound comment triggers a public reply
- **THEN** Facebook Page uses the Graph Comment comments edge, Instagram uses the IG Comment replies edge, and both provide the message text field
- **AND** a private reply still uses the bound account's messages edge with the comment ID as recipient and text as the message
