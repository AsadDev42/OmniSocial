## ADDED Requirements

### Requirement: Native Instagram Login records the verified professional identity
OmniSocial SHALL treat the returned grant and verified professional account ID as the credential contract, independently of requested scopes and other Meta login modes.

#### Scenario: Meta returns a successful one-row Instagram exchange
- **WHEN** an authorized workspace connect flow receives a token, its app-scoped user ID and the actual basic grant
- **THEN** OmniSocial verifies the same app-scoped subject on the native Instagram host, stores the distinct professional ID and actual scopes, and keeps the token encrypted

#### Scenario: A reconnect changes account or its manager loses access
- **WHEN** a callback cannot prove the same account, returns no real basic grant, changes credential mode without a compatible prior binding, or the acting manager loses workspace access
- **THEN** OmniSocial keeps any existing connection unchanged and shows a safe error
