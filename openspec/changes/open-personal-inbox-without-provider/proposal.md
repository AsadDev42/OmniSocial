## Why
Features links to a manual message log that needs no provider. Signed-in users without a connected channel are currently sent to the publishing setup and cannot log a received message.

## What changes
- Keep the canonical Manual Inbox route and one Log message action. Separate its personal browser ownership check from publishing connection setup.
- Allow a matching saved session to reach the log immediately, or return to it after sign-in. If browser ownership needs review, link to the existing Settings recovery; never claim existing data or show rows belonging to a different signed-in account.
- No changes to WhatsApp access, provider connection, public site, post workflows, Team roles, server schema, sync or backup APIs.
