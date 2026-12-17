## ADDED Requirements

### Requirement: Connected Messenger is read only and uses the exact Page
A signed-in workspace editor, admin, or owner SHALL read only from one eligible native Facebook Page OAuth connection in that workspace. OmniSocial SHALL verify the token's Page identity before retrieving private data and reject revoked membership or a changed connection before returning it.

#### Scenario: Provider identity or workspace access is not valid
- **WHEN** the connection is unsupported, disabled, expired, missing permission, incompatible with its Page identity, or no longer accessible
- **THEN** the server provides a scoped setup or access error and no inbox content

#### Scenario: Open or page a previously listed Messenger thread
- **WHEN** a read uses the exact account and a current reference issued by its Messenger conversation listing
- **THEN** return a bounded sanitized message page and only an opaque account-and-thread-bound continuation if supplied by Meta
- **AND** no raw credential, provider paging URL, participant email, or attachment URL is returned
