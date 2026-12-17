## ADDED Requirements

### Requirement: Algorithm-Agile Agent Identity and Lifecycle
The backend SHALL implement pure-Node asymmetric agent identity issuance, rotation, and revocation (`backend/src/crypto-signer.js`, `backend/src/agent-trust.js`) supporting `Ed25519` and `ECDSA-P256` behind a post-quantum-ready algorithm registry. Credentials MUST enforce max 90-day TTLs (15 minutes for ephemeral subagents), live workspace role ceilings, and never expose private keys in logs or API responses.

#### Scenario: Issuance and zero-downtime key rotation across algorithms
- **WHEN** a workspace owner issues an `Ed25519` agent identity and rotates it to `ECDSA-P256`
- **THEN** the root issuer attestation verifies, the previous public key stays valid during the retiring grace window, and historical evidence records remain verifiable without downtime.

#### Scenario: Revocation propagates across descendant delegations
- **WHEN** an admin revokes an orchestrator agent that delegated scoped authority to downstream subagents
- **THEN** the agent identity and all descendant rows in `agent_delegations` receive `revoked_at` timestamps atomically and subsequent gate checks fail closed.

### Requirement: Multi-Hop Scoped Delegation Verification
The trust engine SHALL verify multi-hop delegation chains (`agent_delegations`) fail-closed across six mandatory checks: cryptographic signature and link hash integrity, `parent_link_hash` continuity, monotonic scope and channel attenuation, live `workspace_members.role` ceiling on `root_user_id`, temporal validity and expiry bounds, and zero revoked ancestors.

#### Scenario: Editor role ceiling and scope escalation fail closed
- **WHEN** an `editor` attempts to delegate `post.publish`, `post.ready`, `post.approve`, or `ads.spend`, or a child link widens parent scopes or channels
- **THEN** `createDelegationLink()` and `verifyDelegationChain()` reject the chain with an explicit failure reason and zero side effects execute.

#### Scenario: Expired link or revoked ancestor invalidates entire chain
- **WHEN** any link in a multi-hop delegation chain is expired, has a forged signature, or references a revoked ancestor agent or link
- **THEN** `verifyDelegationChain()` returns `valid: false` identifying the exact `failurePoint` and `reason`.

### Requirement: Immutable SHA-256 Evidence Ledger and Offline Verifier
The backend SHALL store consequential agent actions in `evidence_ledger` partitioned by `chain_scope` and protected by SQLite `BEFORE UPDATE` and `BEFORE DELETE` triggers raising `evidence_ledger_immutable`. Each record MUST link `prev_record_hash`, compute canonical SHA-256 `record_hash`, carry an asymmetric signature, and export compliance bundles verifiable offline via `backend/scripts/verify-evidence-chain.cjs`.

#### Scenario: SQLite immutability triggers block mutation
- **WHEN** any SQL statement attempts to `UPDATE` or `DELETE` a row in `evidence_ledger`
- **THEN** SQLite aborts the statement with error `evidence_ledger_immutable` and preserves the ledger unchanged.

#### Scenario: One-byte tamper breaks both online and offline verification
- **WHEN** a single byte of an exported compliance bundle or stored ledger record is modified or a sequence entry is omitted
- **THEN** `verifyChain()` returns `valid: false` and `node backend/scripts/verify-evidence-chain.cjs <bundle.json>` exits with code `1` reporting the exact corrupted `chain_seq` and `reason`.

### Requirement: Penalty Trust Scoring and Fail-Closed Action Gate
The backend SHALL compute tenant-isolated penalty trust scores starting at `1.0` (`-0.50` chain tamper, up to `-0.40` outcome failure rate, `-0.10` credential age over 90 days or inactivity over 30 days, `-0.50` scope escalation or revoked replay) and enforce `verifyAndGateAction()` fail-closed under 50ms p99 before any write or publish.

#### Scenario: Multi-tenant trust isolation and autonomous publish threshold
- **WHEN** an agent in workspace A incurs outcome failures or a scope-escalation penalty dropping trust below `0.90` or `0.50`
- **THEN** workspace B agents remain unaffected at `1.0` (`HIGH`), while workspace A writes below `0.50` and autonomous `post.ready`/`post.publish` below `0.90` fail closed with a signed `DENY` ledger record.

#### Scenario: Atomic pre-dispatch intent commit before side effects
- **WHEN** all identity, expiry, scope, trust, and delegation checks pass inside `verifyAndGateAction()`
- **THEN** the gate commits a signed `*.intent` record to `evidence_ledger` before returning `authorized: true`, and fails closed if the ledger write fails.
