# Canonical workspace actions

Baseline r335. No changes to protected brand assets, Calendar, API, publishing, provider access, role checks, or data ownership.

- **Settings:** Actual loopback sync, 390 and 1440px. There is one Export backup mutation. The recovery shortcut focuses its heading, does not download data, and the separately activated export contains the previous owner's exact synthetic records. Cancel and confirmed replacement tests preserve the expected ownership and data boundaries.
- **Search:** 320, 390 and 1440px. Keyboard command opens and focuses suggested posting times. Existing gated Calendar, Accounts, Connections, Settings, Inbox and exact-record results still work.
- **Inbox / Outreach:** Manual read, save, search, undo and navigation passed on phone and desktop. Comments remains separate. WhatsApp moves the same reader after the contextual link, without adding a provider request merely from opening Inbox. Provider behavior was tested only with isolated fixtures.
- **Compose / Library:** The browse link focuses the caption list. Existing saved caption and examples are reachable once in Library; exact draft handoff and bulk paste use their separate actions. The seeded Library test detected off-screen template actions at 320px; the fixed rows stack the text and action without clipping. Template and bulk keyboard journeys passed at 320, 390 and 1440px.

The older full sync-conflict script still needs its fixture Composer access updated to satisfy the modern signed-in connection gate; it is not claimed as an end-to-end pass. The targeted sync ownership and backup flow used a real local server with fictional accounts.

The follow-up groups Campaigns & AI and Sites & Funnels under More tools in the desktop rail. Each retains its original destination. Library results use simple dividers under the existing design system.

## Pattern references

- [W3C APG disclosure navigation](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/): ordinary navigation stays navigation; a disclosure reveals related destinations and marks the current page. We used native details, not a custom ARIA menu.
- [GOV.UK Details](https://design-system.service.gov.uk/components/details/): disclose secondary information only. Core routes remain visible and the selected tool is revealed when opened directly.
- [Material Design Lists](https://m3.material.io/components/lists/overview): scan consistent text and actions in rows. OmniSocial uses its own shadcn/ui tokens, not Material components.
- [Buffer's Ideas guidance](https://support.buffer.com/en-us/articles/creating-ideas-in-buffer-7gu7n0Hyyq) distinguishes reusable material and work in progress. [Typefully's account guidance](https://support.typefully.com/en/articles/8717684-social-sets-and-accounts) keeps context and fast navigation explicit. We keep the Library reusable and recheck that taking a caption into Compose preserves the exact open draft.

These are pattern references, not evidence from a usability study with external participants. The checks here are real browser journeys using disposable test records.

Implementation reuses the existing shadcn/ui styling, native controls and shared task navigation. The dedicated Composer template handler was removed in favor of the existing in-page shortcut code. No new runtime dependency or public asset was added.
