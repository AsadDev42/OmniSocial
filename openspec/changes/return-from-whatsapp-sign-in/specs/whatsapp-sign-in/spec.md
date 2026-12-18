## ADDED Requirements

### Requirement: Return to WhatsApp after its sign-in
The signed-out WhatsApp workspace entry SHALL open the existing sign-in form with the WhatsApp return destination.

#### Scenario: Successful sign-in
- **WHEN** a user signs in from the WhatsApp entry
- **THEN** the app opens the authorized WhatsApp workspace reader without another navigation click
- **AND** no local practice message or live provider send follows from the handoff
