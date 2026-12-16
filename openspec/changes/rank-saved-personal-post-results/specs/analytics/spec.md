## ADDED Requirements

### Requirement: Scoped Personal Top posts

Analytics SHALL rank eligible saved Personal posts by the operator's chosen recorded reach, saves or clicks within the active report scope. It SHALL not present unknown, unbound or Team metrics as recorded performance.

#### Scenario: Match the selected scope and source
- **WHEN** a named account, platform and saved date range match a Personal Posted row with a current recorded result
- **THEN** the chosen positive metric participates in ranking with its local Queue source disclosed and a link to open that exact row.

#### Scenario: Do not borrow an observation
- **WHEN** there is no eligible positive result, the selected scope is a platform total, browser ownership needs review or the post changed after recording
- **THEN** the view shall explain the applicable limit and shall not substitute a different post, amount or account.

#### Scenario: Focus the exact saved Queue post
- **WHEN** the Personal post link opens
- **THEN** Queue shall validate the current browser ownership and exact saved Personal row, or show an unavailable state without opening another row.
