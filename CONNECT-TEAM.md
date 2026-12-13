# Workspaces and team access

The public Pages app does not provide an online team backend. [Run the backend](BACKEND.md) and sign in through **Settings** first.

- Owners and admins can create invitations and manage roles. Copy an invitation link and send it yourself to the named email. This flow does not send invitation email.
- A recipient opens the link, signs in to the same server with the intended email, and selects **Join workspace**. Only the current, unexpired link can be used.
- In **Compose**, choose the workspace. Editors can save drafts and submit for review. Owners and admins decide whether they are Ready; Ready is not a delivery receipt.
- Viewers can read their permitted workspace content but cannot edit or approve it. A personal client review link is feedback-only and is not a workspace membership.

Team posts return from the server after access is verified. They are not included in personal backups or CSV exports and are removed from the browser view at sign-out. An unsent Team draft can reopen in the same tab only after the server confirms the same account and workspace membership. Save it to the workspace before closing the tab or signing out.

Role, invitation, and review journeys were tested against an isolated local server. This is not verification of a hosted deployment, email delivery, or all client devices.
