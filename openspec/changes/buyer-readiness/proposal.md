## Why
The buyer audit found unclear first tasks, external costs, server configuration and no way to rehearse subscription management.
## What Changes
Guide a sample client job, surface daily work, estimate total cost, optionally host the planner alongside the API and allow primary owners to test checkout and subscription management. Do not collect real payments, grant access from a redirect or invent customer proof.
## Impact
Public home and pricing, Overview, Compose, Team, Settings and authenticated billing routes. Store test session IDs per owner and workspace in an additive SQLite table only on configured hosts. Disable the new flags to roll back. Keep existing API and permissions intact.
