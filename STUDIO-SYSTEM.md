# Studio design system

OmniSocial has one design system for the workspace and the multi-page public site. The existing logo remains unchanged. Surfaces and primary actions are neutral in both themes. Violet identifies the brand, location, selection and focus; status colors communicate meaning and are always paired with text.

## Sources and ownership

- **Layout:** [IBM Carbon 2x Grid](https://www.carbondesignsystem.com/building-blocks/foundations/2x-grid/overview) and [spacing](https://www.carbondesignsystem.com/building-blocks/foundations/spacing/overview). The project uses the actual published `@carbon/layout@11.64.0` spacing and medium/large control sizes, translated from Sass tokens to CSS custom properties. The local 20px spacing stop remains for UI that already depends on it. Apache-2.0 license in `vendor/design/Carbon-Apache-2.0.txt`.
- **Icons:** [Lucide](https://github.com/lucide-icons/lucide), from `lucide-static@1.91.0`. Only the navigation SVG paths are vendored, as one cached same-origin sprite. Logo and accessible navigation names are unchanged. License in `vendor/design/Lucide-LICENSE.txt`.
- **Accessibility reference:** [WCAG 2.2 Reflow](https://www.w3.org/WAI/WCAG22/Understanding/reflow), alongside the existing keyboard, focus, and touch checks. Neither Carbon nor Lucide requires a CDN or third-party runtime connection.

`design-tokens.css` holds color, paper/shell surfaces, text, spacing, control sizing, card/focus states, and the responsive Studio layout vocabulary. `app.css` and `website/website.css` own their layout composition; they do not fork the primary controls. Keep new features on the shared primitives rather than introducing separate sidebars, palettes, or ad-hoc button styles.

## Component rules

| Component | Rule |
| --- | --- |
| Navigation | Group by Publish, Audience, Channels, Workspace, on desktop and in the mobile menu. One current item, centered Search, consistent icon size. Keep Queue and WhatsApp in the mobile quick bar. |
| Page header | Title, short purpose or status, one primary action where there is one. Use the shared page title and main-column widths. |
| Forms | Visible label first; helper text beside the field; actionable errors; only expose the controls that apply. Compact secondary actions must remain reachable by keyboard and touch. |
| Panels and collections | Consistent inset, radius and surfaces; table and action groups use the same spacing steps. No movement on ordinary list hover. A clearly named action in an empty state is more useful than decorative cards. |
| Website | Separate Home, Features, Publishing, Pricing, Roadmap, FAQ, and support pages remain linked. Use the same logo, typography, button geometry and neutral palette. Preview data is labeled. |

## Journey checkpoints

- **Overview → Compose → Queue → Calendar:** New post opens Compose with the caption first. Select a platform and account, optionally attach media or schedule, then review and save. Queue and Calendar open the same record. Ready is not Posted.
- **Accounts and Connections → Analytics:** account records and provider connection remain distinct; manual analytics and provider refresh remain available.
- **Outreach and WhatsApp:** record sent outreach only for a saved sending account. WhatsApp stays in messaging: Compose can save a message draft, and WhatsApp Automation handles live messaging once separately configured. Readiness checks do not send a message.
- **Team → approval → Settings:** local members and hosted invitations remain separate. Signing in, approvals, and provider status still use the existing backend permissions. Settings keeps its existing deep link.
- **Library → saved content, import and backup:** exports use the existing version 1 Personal JSON format. A backup includes the separate Personal draft even when Team is active; Team drafts and sign-in settings are excluded.
- **Public → app handoff:** the try form still hands selected fields to Compose without publishing.

## Where state lives

| State | Source of truth | What happens when switching or signing out |
| --- | --- | --- |
| Personal unfinished Composer draft | Browser `localStorage`, key `sm-composer-draft-v2`. An unresolved edit made in a stale tab is held separately in that tab’s `sessionStorage` under `sm-personal-draft-conflict`. | The newer saved draft is not replaced without explicit confirmation. Personal export takes the active Personal draft, or the saved Personal draft when Team is active. |
| Team unfinished Composer draft | Membership-scoped browser `sessionStorage` entries under `sm-verified-team-draft:<workspace id>`, with an active-scope marker and a compatibility pointer. These are not saved Team posts. | Restoration checks the current server, signed-in identity, membership and workspace role. Signing out clears Team draft storage. Personal backups never include it. |
| Saved Team post, approval, role or provider state | Authorized server endpoints in `backend/src/app.js` and `backend/src/connect-team.js`; views and deferred loads are in `app.js`. | Switches and sign-out remove data no longer authorized. A hidden button is not an access-control check. |
| WhatsApp readiness | Optional companion service in `whatsapp-tool/`; the app reads its `/ready` response. | Test mode, configured live settings and delivery evidence are separate. Opening the companion does not send a message. |

These checks cover design and interaction, not hosted provider delivery.
