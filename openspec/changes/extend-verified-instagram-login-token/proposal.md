## Why
Native Instagram Login currently requires reconnect after a short-lived grant. Use Meta's optional server-side extension once the exact account is known.

## What Changes
- Ask the official endpoint for an extended credential in the manager flow only.
- Keep the actual short expiry on a failed extension, re-verify the extended subject, and preserve a newer connection.
- Leave automatic renewal, linked Instagram, client links, brand, and inbox functionality unchanged.
