# Anti-slop and navigation review

Treat a failed journey as a product bug, even when the control looks polished. Use the published app and a synthetic local profile. No external sends, test accounts, or purchasing.

| Lane | What to walk | What counts |
|---|---|---|
| 1 | Public pages and the four official competitor sites | A visitor chooses an understandable job and reaches the right screen; limits beside claims. |
| 2 | Overview, the app shell, and sidebar | One meaningful next action; exact destination and focus at narrow widths. |
| 3 | Manual Inbox and Outreach | Clear action words, visible saved/failed state, and recoverable handoffs. |
| 4 | Queue, Calendar handoff, and history | Status and schedule agree; a published or unapproved post never looks past due. |
| 5 | Analytics and Competitors | Tell recorded evidence apart from an empty queue or unavailable numbers. |
| 6 | Compose, preview, and Media Library | Append and replace are distinct; an explicit cancel preserves existing work. |
| 7 | Accounts and Connections | Exact destination, clear local/provider difference, safe back and reload. |
| 8 | Team and Settings | Role boundaries, simple next steps, and clear effects of storage actions. |
| 9 | WhatsApp and Campaigns | Separate manual and live capabilities; no claims or outbound activity from a local demo. |
| 10 | Independent visual and keyboard review | Focus, readable controls, no loss of content at narrow widths, app and marketing identity preserved. |

## Evidence in this release

- Public Features: the five tasks are visible sooner on narrow phones, product evidence sits beside each job, and direct routes support manual use honestly. [Official sources and remaining gaps](QA-VISITOR-COMPETITIVE-REVIEW.md).
- Queue: an elapsed scheduled time only becomes Overdue for a valid, Ready feed post. Published, Draft and Review keep their truth; held or uncertain delivery stays distinct. Calendar layout and interactions are unchanged.
- Overview: the empty metrics card links and focuses the record form rather than taking both calls to the top of Analytics. Once metrics exist it shows one report link. Normal setup and backed access gates still apply.

- Inbox and Outreach: the contact handoff only says saved after the browser stored it. Storage failure, corrupt stored data, and capacity keep existing records intact.
- Competitors: a blank local queue cannot prove an inactive account. Recorded Analytics, zero, unavailable data, and local drafting all remain distinct.
- Compose media: attach, append, and replace have explicit language. Replacing an existing selection requires a safe confirmation; cancelled and newer edits stay intact.

## Second wave evidence

- Accounts and Connections: successful browser save is acknowledged only after persistence; saved records are not hidden under stale results. Exact destination and long name reflow are covered.
- Team: local roles describe people assigned on this device, not server permissions. The local role is editable in one place; local totals no longer look like sharing grants.
- Local WhatsApp: test takeover does not claim a bot was really running or paused. Denied storage leaves the thread and draft unchanged and provides a retry path. Live connection and delivery remain separate.
- Keyboard: [command, profile and short viewport](QA-KEYBOARD-HEADER.md). Chromium viewport × scale reflow is a useful separate check, not native 200% zoom or a Safari/device test.
