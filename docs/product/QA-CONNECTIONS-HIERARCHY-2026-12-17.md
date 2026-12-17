# Connections access hierarchy

Connections leads with actual access. The status strip stays unboxed. Personalization is secondary and collapsed until opened. The exact-account directory uses a single list at mobile and desktop widths; no account is selected implicitly. Manual routes remain visible but are not promoted to working provider connections.

The existing `renderConnect()` and authorization handlers stay unchanged. The status disclosure clarifies the difference between a local mark and provider authorization. The account route still uses the exact combination of platform and handle. Native search, status filter, local marks, provider/manual state, permission visibility, onboarding, and back/reload behavior remain in place. Provider and MCP facts are now readable on phones instead of hidden by the generic condensed-list rule.

## Verification
- `scripts/qa_connections_hierarchy.py`: 320/390/843/1440 in both themes; verifies local access status, keyboard preferences, manual truth, one-column directory and exact account detail.
- `scripts/qa_accounts_connection_details.py`: signed-in and local fixtures for same-handle isolation, pending/disabled/verified/expired/manual statuses, owner/viewer permissions, history, and zero real provider requests.
- Neither test verifies live OAuth, message delivery, or posting.
