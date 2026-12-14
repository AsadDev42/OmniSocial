## Context
Compose offers Draft, In review, Ready, and Posted. The posts API validates those statuses, and SQLite stores the same values. The Queue distinguishes planning readiness from actual delivery.

## Goals / Non-Goals
- Catch a one-layer status change before shipping.
- Keep exact values and the existing authorization flow.
- Do not add a provider or change the schema.

## Decisions
- Compare the three current definitions to the approved vocabulary and guard the Queue's Ready explanation.
- Prove the guard fails for a mismatched SQLite fixture without changing real data.
- Use the existing neutral theme with violet selection and preserve explicit control labels, keyboard focus, and status text. Do not apply the research tool's suggested green accent or mono headings.

## Risks / Trade-offs
This detects vocabulary and copy drift, not live delivery. It complements the existing draft, workspace role, and publishing boundary tests.
