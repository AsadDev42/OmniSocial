## ADDED Requirements

### Requirement: Delayed thread items require a bound reply
The workflow worker SHALL NOT send a delayed thread item as a standalone post. If there is no supported reply transport, valid root ID, or matching saved destination, the job SHALL record an explicit manual result that explains that no reply was sent.

#### Scenario: A queued thread item cannot be bound
- **WHEN** its destination changed, its Nostr root ID is missing or invalid, or its platform has no wired reply transport
- **THEN** the worker records manual completion, retains the item for review, and calls no provider transport

#### Scenario: A bound Nostr item is due
- **WHEN** the item has a valid root event ID and its original destination has one eligible direct connection
- **THEN** the worker uses the Nostr reply transport with the original root ID and records publication only on confirmed success
