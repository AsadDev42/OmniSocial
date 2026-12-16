# Manual Inbox and Outreach: truthful Contacts saves

Required action: a person who copies a reply to another app or records a manual brand follow-up can then save that source's contact, check the result in Contacts and reload without losing context.

| Check | Before (#51, bdfd135) | After (local) |
|---|---|---|
| Reject just the Contacts write | Browser reported "Saved" on both source screens; reloading Contacts found no record | Inline error says no save and how to retry. The source draft, message, brand and status remain unchanged. |
| Retry and reload | Could save when storage was available | Both sources save in this browser, and both records survive reload. Failed updates retain the previously saved copy. |
| Contacts at capacity or unreadable | A new add at capacity could displace the last contact | New add rejected at 2,000, exact existing update allowed without dropping another contact. Malformed Contacts storage left untouched. |
| App wording and contrast | Reply uses Write reply draft, Copy reply and Record as sent; no provider delivery promise. Outreach shows dates and status repeatedly. | Reply copy, overdue follow-up logic and controls unchanged. Inline failure text meets 4.5:1. Due badge measures 9.51:1 in light and 6.82:1 in dark. |

Product QA: Chromium 320/390/1440px, light and dark; six synthetic browser runs before and six after. Mobile actions used touch, Outreach save also exercised keyboard focus and activation. Browser network allowed only local app assets. No provider, real contact, hosted sync or publishing evidence.

Technical QA: Local Contacts persistence contract, targeted quota refusal, capacity, unreadable list, syntax and OpenSpec. This change doesn't change the Contacts matching rules, storage format, or other contact import paths.
