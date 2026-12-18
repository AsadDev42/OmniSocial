# First-use redesign: do one useful thing immediately

## Lock

Fresh signed-out landing → Write a draft → Compose caption focused → autosave → return to Overview → Continue draft. The secondary option still goes to the existing workspace sign-in and returns using existing navigation. Deep links to Inbox, Queue, Calendar and other screens keep their destination and access checks. Existing shared workspaces, settings, support, navigation, logos, shadcn/ui, Calendar and API/storage contracts do not change.

Baseline: the user selected local planning, landed on an empty Overview and had to find New post. The setup cards repeated browser-only/sign-in benefits and gave equal space to finding the actual first task. Make the decision explicit: draft on this device or sign in for shared work. Use a plain setup layout and keep provider limitations near the relevant option.

Acceptance: start with genuinely empty browser storage and press an actual entry button; see a focused editable caption with no provider selected/connected by the new flow, type and verify draft survives reload, then resume from Overview. Exercise sign-in and return without opening a local workspace; explicit deep routes remain correct; denied storage leaves the user on the gate. Test mobile and desktop in both themes. No publish, sign-in credential entry or external writes in test.

## Evidence
- 6 fresh-browser tests (320/390/1440, both themes): the visible Write a draft button leads straight to an editable focused caption. Draft returns after reload and via Continue draft on Overview.
- Shared sign-in and Back, local Calendar and Inbox deep links, and storage refusal passed. 19 neighboring navigation and synchronization tests passed; workflow gate 7/7, 299 strict OpenSpec items.
- Security review: entry eligibility checked again at click, existing local opt-in handles storage failure, no token/role/route/provider changes, no outbound sends or actual provider authorization. Real hosted sync and social account setup remain unverified here.

## Next UX priorities, not shipped in this chunk
1. Composer and Queue: keep writing prominent, reveal optional fields later, and distinguish draft, schedule for manual posting and provider delivery before the user commits.
2. Connections: show exactly why an account can't deliver and the fix for that account, not a general "try again".
3. Overview: choose one contextual next action (resume a draft, review due posts or connect an account), and put secondary stats below work that needs attention.
