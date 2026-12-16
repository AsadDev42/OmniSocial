# Repeat draft expiry

**Goal:** Let an owner reuse a successful post without creating drafts that run beyond the campaign's final date.

**Architecture:** Add a date-only cutoff to the existing interval, with current lifecycle guards and explicit error states. Use one eligibility calculation for browser paths and the same inclusive rule for durable server creation. The change does not publish, move, approve or delete anything.

**Spec:** [Repeat expiry](../../../openspec/changes/limit-repeat-drafts/specs/repeat-expiry/spec.md).

- [x] Trace Compose and transient draft, explicit Queue actions and local publication records; add one verified deadline that survives editing and backup.
- [x] Add one SQLite field and validate it under the current authorization and sync rules. Prove old clients cannot silently widen the repeat policy.
- [x] Verify one draft on the last day and none after it, plus explicit retry, role checks, and unchanged adjacent title paths.
- [x] Exercise the real Compose and Queue UI in an isolated browser. Use a synthetic transport for local worker checks, never a real delivery.
