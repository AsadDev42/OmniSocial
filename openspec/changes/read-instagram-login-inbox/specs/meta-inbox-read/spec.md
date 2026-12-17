## ADDED Requirements

### Requirement: Native Instagram Login Inbox uses the professional account and the most recent message details
An eligible workspace user SHALL retrieve native Instagram conversations only when the native token's professional user ID matches the exact recorded connection. No Facebook-login credential or endpoint is substituted.

#### Scenario: Open an exact native Instagram thread
- **WHEN** the selected thread came from the selected native Instagram account's verified listing
- **THEN** read the conversation's message references and fetch only details of up to the most recent 20 messages
- **AND** report that history limit without providing any continuation beyond it or exposing attachments, tokens, or raw paging links

#### Scenario: An Instagram mode, grant, identity, or reference is not eligible
- **WHEN** a connection is linked through Facebook Login, lacks the native grant, returns the wrong professional account, or belongs to a different workspace or connection
- **THEN** fail closed and return no Instagram conversations or messages
