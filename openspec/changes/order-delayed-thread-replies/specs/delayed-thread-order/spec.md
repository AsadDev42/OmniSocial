## ADDED Requirements

### Requirement: Delayed replies follow verified predecessor order

The scheduler SHALL enter an existing delayed thread's first reply under the exact confirmed root. Subsequent items SHALL use the immediately preceding reply's validated, persisted receipt as parent in the same root thread. An unresolved preceding item SHALL leave later items unsubmitted without consuming their retry budget.

#### Scenario: A preceding reply is confirmed
- **GIVEN** a delayed reply belongs to a known thread and its exact preceding job has a confirmed provider reply receipt
- **WHEN** the remaining reply becomes due
- **THEN** it keeps the original root and uses that predecessor event as its parent, without falling back to the root

#### Scenario: A preceding reply is unresolved
- **GIVEN** an earlier reply is pending, leased or awaiting verification
- **WHEN** a subsequent reply is evaluated
- **THEN** no subsequent dispatch occurs and its prior attempt count and content remain unchanged

#### Scenario: A preceding reply cannot be confirmed
- **GIVEN** an exact prior receipt is missing or the predecessor ended without success
- **WHEN** the subsequent reply is evaluated
- **THEN** it receives a manual result and is not sent as a root reply or a standalone post

### Requirement: A delayed reply must survive restart without an automatic duplicate submission

The scheduler SHALL persist a verification marker on the active lease before submitting a delayed reply. An expired lease carrying that marker SHALL not be automatically retried.

#### Scenario: A worker stops after submission could have occurred
- **GIVEN** the worker marked that exact leased attempt before submitting it
- **WHEN** the worker exits and the lease expires before confirmation is saved
- **THEN** the reply enters verification and later siblings still wait without attempt charges
