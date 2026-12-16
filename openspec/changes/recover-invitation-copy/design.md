## Approach
The normal path validates the exact authenticated workspace, invitation role, and current pending member revision with the server before copying. On clipboard rejection, open the existing confirmation dialog with a native Reveal link button and a private-screen warning. Recheck the same revision and role at reveal time. Display a same-origin, read-only URL for explicit manual use only.

## Privacy and scope
Do not expose the link by default, navigate to it, send it, cache it again or add it to history, URLs, messages, audit events or logs. Clear temporary link material on cancel, when navigating or leaving the page, workspace/sign-in changes, and no later than 60 seconds. Existing invitation lifetime, accepted identity and administrator permissions still apply.

## UX
UI/UX Pro Max guidance: actionable error recovery, explicit native controls, visible focus and readable narrow dialog. Retain existing styling and touch targets; never capture the revealed link in screenshots.
