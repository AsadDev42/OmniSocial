## ADDED Requirements

### Requirement: Show conversations before companion configuration
The WhatsApp page SHALL put the workspace inbox and local practice before companion setup, and SHALL distinguish reachability from number or delivery verification.

#### Scenario: Rehearse without opening the network
- **WHEN** the workspace is signed out and the user opens local practice
- **THEN** fictional conversations and local rule drafts are available without a provider request or real send

#### Scenario: Inspect readiness without changing workspace state
- **WHEN** the user opens Companion service setup
- **THEN** the setup controls appear without a new request from expanding the disclosure
- **AND** an explicit readiness check cannot mark a workspace connected or a number verified

#### Scenario: Follow an authorized setup recovery
- **WHEN** an unbound workspace owner selects Review workspace setup
- **THEN** the outer companion section and the setup guide open before focus moves to the setup guide summary
