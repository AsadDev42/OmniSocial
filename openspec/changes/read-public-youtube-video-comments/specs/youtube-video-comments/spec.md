## ADDED Requirements

### Requirement: Public YouTube video comments isolate an authorized read
The backend SHALL allow only the configured signed-in server user to read one bounded page of public top-level YouTube comments for an explicitly configured video ID and SHALL not write to YouTube or persist retrieved comments.

#### Scenario: Configured request
- **WHEN** the configured session explicitly requests an allowlisted video ID
- **THEN** the adapter reads one page from the documented YouTube method and returns exact video scope, source, and safe plain-text comment fields

#### Scenario: Disabled, disallowed or unavailable
- **WHEN** configuration is incomplete, credentials are unauthorized, the video is not allowed, or the provider goes offline or denies the request
- **THEN** the adapter stays disabled or reports an explicit error, without claiming an empty feed or returning another video's data

#### Scenario: Session revoked during the read
- **WHEN** the session is revoked while the provider is returning a page
- **THEN** comment data is not returned to that session
