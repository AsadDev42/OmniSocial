## Why

After opening a protected route, a failed request to check workspace connections looks identical to a successful check that found no connected accounts. The entry gate asks people to connect again even if their connection still exists, or sends them through team setup when the problem was only a temporary server error.

## What changes

Distinguish pending, failed, and completed status lookups on the gate. Offer an exact read-only retry after failure, remain on the original route, and resume only when the current workspace's provider-confirmed connection is loaded. Do not change account setup, roles, rate limits, publishing, data, brand, or Calendar.
