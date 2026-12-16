# Workspace UI rules

Use the final approved theme-aware rounded L+dot wordmark/icon and matching favicons (`#b99aff`/`#f5f3f8` dark, `#743FE4`/`#19171f` light), neutral Graphite surfaces, restrained violet accent, [Design System](../../DESIGN-SYSTEM.md), [Studio components](../../STUDIO-SYSTEM.md), and [tokens](../../design-tokens.css). Leave the marketing website's copy and layout untouched unless the owner approves changes.

- Shared controls: native single-selects, one 12px chevron inset and 36px end reserve; maintain centered icons, accessible names, visible keyboard focus and native forced-colors styling. Use a picker for a known finite set instead of unvalidated free text. Use one action-row wrapping pattern when its contents are longer than the panel.
- Place the most common action at the point of work. Label actual outcomes: New post, Upload media, Create invitation link, Assign conversation. State why an action is unavailable and how to complete it.
- Match inputs, tab/selected states, icon baselines, borders, type, spacing and feedback across sections. Avoid badge clutter and decorative typography. Do not remove working navigation to make the panel look smaller.
- Verify 320, 390, tablet and laptop/desktop in both themes, phone touch, populated and empty states, long names, focus order, and actual 200% browser zoom separately from merely resizing. Test reduced motion and forced colors; report Safari or device testing separately.
- Current workspace navigation (`index.html`) ships 4 sidebar groups fitting scrollbar-free at `1440×900`: **Daily work** (Overview, Compose, Queue, Calendar, Library), **Conversations** (Manual Inbox, Contacts, Outreach, WhatsApp), **Growth** (Analytics, Competitors, Campaigns & AI, Sites & Funnels), and **Workspace** (Accounts, Team, Settings; Connections reachable from Accounts and Connect-first entry). Locked routes show a crisp `16px` Lucide `lock` mask (`[data-needs-setup]`). Top-right header chrome (`shell-chrome.js`/`shell-chrome.css`) provides live Notifications (`#header-notif-*`) and User Profile/Workspace (`#header-profile-*`) popovers aligned at `y: 14px` with an `8px`-radius `#cmd-open` search trigger inside a `64px` desktop header (`60px` mobile header, `68px` mobile `#bottomnav`, `44px` `.sidefoot`). All cards unify on `12px` (`--card-radius`), headings and KPI figures unify on `500` (`--weight-medium`), and `.section .toolbar` uses concentric `16px` corners (`8px` inner controls + `8px` pad). See [DESIGN-SYSTEM.md](../../DESIGN-SYSTEM.md) for the complete 2026-12-15 verified token, layout, contrast, and `/unslop` contract.

## Human touch without inconsistency

Use the same control labels, spacing, focus and state behavior for the same job. Give individual surfaces character through the real content they show, honest examples, and hierarchy matched to the task. Follow the `/humanizer` natural copy standard and Two-Layer QA rules in [Human touch](HUMAN-TOUCH.md).

## Bento layout: Overview first

**Status: implemented on Overview, verified locally.** Use mixed-size panels to show which work matters most. Keep the approved logo, neutral surfaces, restrained violet accent, and familiar controls. Do not apply the pattern to Compose, Planner, Inbox threads, settings, or other sequential and dense workspaces.

```text
Wide                         Phone (one column)
Overview        New post     Overview / New post
┌────────────┬───────────┐   Next in your queue
│ Next in    │ Pick up   │   Pick up where you left off
│ your queue │ your work │   Workspace at a glance
├────────────┴───────────┤   Follow-ups due
│ Workspace at a glance  │   Followers by platform
├───────────┬────────────┤
│ Follow-ups│ Followers  │
└───────────┴────────────┘
```

- The widest top panel is the existing queue list: real items reopen the same record and “View queue” opens Planner. For a genuinely empty workspace, show the next useful setup step, not sample posts disguised as the user's.
- The smaller action panel keeps drafts, review and ready shortcuts on the existing filtered Planner routes. Use one follow-up affordance if the shortcut and existing panel lead to the same job; keep the underlying outreach route and records reachable. Show no unread WhatsApp count before a real, permission-checked shared inbox exists.
- Keep the existing rollup and charts below actionable work. Label manual or sample data; never use placeholder counts to fill space. Preserve posting guidance and reminders; regroup them only if they remain easy to find. Analytics may adopt the pattern later if it improves the comparison task.
- Use native CSS Grid on Overview only: a flexible wider queue track plus a narrower action track, an edge-to-edge rollup, and two readable secondary panels. Reuse existing spacing and surface tokens. Collapse to one column when the content no longer fits; let long content determine height. No masonry, fixed equal heights, or dense packing. Keep DOM, visual and keyboard order aligned ([grid accessibility](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Grid_layout/Accessibility)).
- Acceptance: run empty and populated Overview at 320/390/768/1024/1440 and actual 200% zoom; verify both themes, long captions, keyboard order, scoped roles, and that New post, queue rows, filtered shortcuts, follow-up and analytics open the intended destinations. Compare the default Overview to the branch baseline before calling it an improvement. No new backend schema or provider behavior for this layout.

The [current anti-slop review](QA-ANTI-SLOP-DEC-16.md) checks the actual outcome instead of treating typography, green tests, or screenshots as proof. The approved logo, design-system character, and Calendar layout remain unchanged.
