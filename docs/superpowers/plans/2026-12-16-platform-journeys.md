# OmniSocial platform journeys implementation plan

> **For agentic workers:** Use Superpowers' subagent-driven-development or executing-plans skill. Each lane must exercise the real browser entry point and satisfy its own acceptance gate.

**Goal:** Help a first-time visitor find the right platform and take the right next step, without putting an existing creator's draft or schedule at risk.

**Architecture:** Keep the approved Press website and existing app shell. Reuse the current routes, local planner, command palette, and storage; do not add provider modes, write APIs, or external dependencies. Integrate the app changes against one exact main revision.

**Review focus:** Exact destination selection, keyboard and mobile reachability, safe empty states, existing content, and navigation/history. UI/UX Pro Max recommends touch targets, deep-link continuity, and explicit feedback. Keep the project's 44px mobile target and existing contrast, no third-party design system.

## Chunks

1. **Public Platforms:** Make all 19 destinations discoverable and usable at 320, 390, and 1440px. Preserve honest manual/provider differences and give visitors a relevant next step. Verify the shareable page and the app it hands off to, not just link strings.
2. **Posting suggestion:** Enter through Compose or its search command. If setup blocks Compose, stop there. Preview the exact selected zone and time, cancel without mutation, then apply deliberately. Verify the Queue and a reopened post.
3. **Website demo handoff:** A browser draft is real work, even if it only has a date or an attachment. Preserve existing fields or require an explicit replacement, reject unsafe destinations, and never send anything automatically. Exercise the website entry point with an existing draft.
4. **Cross-app QA:** Re-run all 17 destination routes and adjacent saved workflows, not old expectations for the Calendar tab or an Inbox alias. Check the canonical routes, current navigation states, at least five viewport widths, both themes, and the 13 approved brand assets. Document exactly which workflows and provider boundaries were not exercised.
5. **Release:** Validate relevant OpenSpec changes, run the Node suite and targeted candidate browser gates, compare staging against latest main, and verify changed assets on public Pages after the authorized merge. A static release does not deploy the hosted backend.

The fixes are discrete slices; none alone closes one of the 21 four-tool acceptance tracks. No timed continuation, real accounts, real outbound actions, logo redraw, app theme replacement, Calendar layout change, or older branch merge.
