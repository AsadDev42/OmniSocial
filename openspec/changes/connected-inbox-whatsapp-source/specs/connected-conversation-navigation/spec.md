## ADDED Requirements
### Requirement: Connected WhatsApp is readable from Inbox
The app SHALL reuse the workspace-scoped WhatsApp reader within Inbox while the source is open. Closing or leaving SHALL clear the active reader, stop polling and ignore late responses. The shared Inbox SHALL restrict the reader to the active workspace.
#### Scenario: Use a connected WhatsApp source
- **WHEN** an authorized member opens WhatsApp messages in Connected DMs
- **THEN** the reader loads only the active workspace and stays on Inbox
#### Scenario: Leave for Comments
- **WHEN** the member opens the separate Comments destination or closes Connected DMs
- **THEN** no WhatsApp or direct message reader is shown on Comments and the WhatsApp session is stopped
### Requirement: Setup points to existing connection controls
Inbox and Comments SHALL link to Accounts connections and WhatsApp setup SHALL show the manual Meta action separately from the unavailable unapproved phone flow.
#### Scenario: An account cannot be linked with a phone confirmation
- **WHEN** a user reviews WhatsApp setup on a deployment without Meta Embedded Signup
- **THEN** the app shows that phone setup is unavailable, offers the existing Cloud API instructions, and never presents a successful connection or a fake QR code
