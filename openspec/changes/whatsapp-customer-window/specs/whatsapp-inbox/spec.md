## ADDED Requirements

### Requirement: Reply only in a verified customer window
The browser SHALL use the newest valid inbound timestamp for the current thread to permit a regular companion request for less than 24 hours. It SHALL NOT infer a quota or allow an unverified template to send. Local previews and drafts SHALL NOT send anything.
#### Scenario: An older outbound reply or draft is present
- **WHEN** the latest customer message is exactly 24 hours old, missing, or unverifiable, or the selected template lacks approval evidence
- **THEN** the browser blocks the request, explains the next step and keeps the draft available, also on keyboard submit.
#### Scenario: A reply is still eligible
- **WHEN** a regular reply is composed inside the customer window
- **THEN** the existing authenticated companion route stays available, independent of old local usage counts, with dry-run outcomes explicitly unsent.
