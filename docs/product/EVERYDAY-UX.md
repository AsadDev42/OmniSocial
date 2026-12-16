# Everyday navigation review

The goal was to get people from an intention to a usable control, especially on a phone. The audit used a fresh browser planner, existing fixture journeys and rendered page measurements. It does not measure customer satisfaction or conversion.

## What changed by screen

Search opens from the workspace header or Ctrl/⌘ K. Type a task and choose its Task result. The picker keeps the initial list of sections and existing actions. Selecting a task reuses normal setup gates. Within a screen a shortcut moves focus without navigation or a form submission.

| Screen | Friction observed or boundary to keep | Path to use |
| --- | --- | --- |
| Overview | The suggested hours table follows several panels | Search for Suggested posting times. Keep the existing draft, review and ready links |
| Compose | At 390px the preview started near 1,986px and scheduling near 2,433px | Preview or Schedule from the first screen. More includes media, UTM, review, bulk and caption |
| Queue | Client feedback and delivery can fall below a long list | Search for Client share links or Publishing status |
| Calendar | Preserve the approved planner and date navigation | Search for Filter calendar by workspace |
| Library | Saved media began near 4,232px | Saved media or Hashtags immediately, plus six more tasks |
| Manual inbox | Dates sit in a disclosure | Search for Filter messages by date to open it |
| Contacts | Directory below the complete add form, selection could leave details out of view | Directory and Add contact links. Find formatted numbers. Open a contact and return to the same list or pipeline selection |
| Outreach | Brand search follows message entry | Find brand and Log message |
| WhatsApp | The companion setup follows the shared inbox | Search for WhatsApp service URL. No check is submitted |
| Analytics | Manual measurements sit below reports | Preserve the existing Record metrics link and add the same destination to search |
| Competitors | Tracking and comparison began near 3,069px and 4,168px | Track or Compare, plus source fields and notes |
| Campaigns | Summary tiles push the ad form down on phones | Compact totals and New draft, Preview and Results in the ad panel. Retain separate DM and MCP tabs |
| Sites | The block editor separates preview, test and history | Editor and Preview, plus Test lead and Versions. Test phone uses a telephone keyboard |
| Social accounts | A user can confuse saved accounts with provider access | Find a social account goes to the local account filter |
| Connections | A user needs the provider picker for authorization | Find a provider goes to the connection filter |
| Team | Joining is under a closed invitation disclosure | Join a workspace opens the first invitation field |
| Settings | Backups near 1,394px, queue slots below account actions | Time slots, Backup and Account. Jumping to backup leaves export and restore as separate choices |

## Public pages

The FAQ now filters both questions and answer text locally. Clearing the query restores the list and the complete FAQ remains readable without scripts. The other public routes retained their existing journeys. Responsive coverage includes home, features, publishing, platforms, pricing, comparison, automation, roadmap, changelog, FAQ, help, privacy, terms and the missing-page screen.

## Reproduction and limits

- Use a 390 × 844 CSS pixel viewport and choose local planning. Compare against the same initial state at 891a181. Contacts went from 2,309 to 2,153px and Campaigns from 2,313 to 2,157px. The Contacts heading for adding a person moved from 857 to 701px. Other pages can be taller by the shortcut row. The benefit is reaching a control without scrolling through preceding forms.
- Run `CHROMIUM_PATH=/usr/bin/chromium python scripts/qa_everyday_ux.py` with Playwright. Exercise all 34 local shortcuts, draft retention, Escape, cross-screen search, contact return and FAQ recovery at phone and desktop widths.
- Run `scripts/qa_design_system.py` for 31 routes at 320, 390, 768, 1024 and 1440px in both themes. This checks layout bounds and selected interactions. It does not exercise every combination of data or permissions.
- Local fixtures only. No live delivery, billing, customer records or external service credentials are needed. No API, storage schema, pricing, brand or Calendar changes.
