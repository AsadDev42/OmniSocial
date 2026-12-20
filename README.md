# OmniSocial
[Main workspace, verification and open requirements](docs/product/MAIN-VERIFICATION.md)


Product scope, owner feedback, design rules and current QA: [Product handbook](docs/product/README.md).

OmniSocial is a workspace for drafting social posts, planning a calendar, recording outreach, and tracking metrics. The browser app does not require an account. It provides platform-specific editing and preview formats, not a verified connection to every platform.

- [Open the public browser app](https://asaddev42.github.io/OmniSocial/)
- [Visit the product website](https://asaddev42.github.io/OmniSocial/website/)
- [Read the onboarding guide](ONBOARDING.md)
- [Read the current QA results and release limits](QA-JOURNEYS-2026-12-13.md)

## What works in each setup

| Browser app | Optional backend |
| --- | --- |
| Compose and save posts, review the calendar, and use manual publishing handoff | Authenticated workspaces, team roles, draft assignment and reviews |
| Record outreach and do-not-contact preferences; use the manual inbox without sending messages | Server sync and feedback-only client links, when configured |
| Record analytics manually and export filtered records | Provider data and publishing require separately configured, supported services |
| Back up personal posts and saved items | Team posts reload from the authorized server session, not public Pages |

A post marked **Ready** is not proof of publication. The browser app cannot publish by itself. Facebook Groups use manual handoff. WhatsApp Business messages use a [separate WhatsApp Cloud API companion](WHATSAPP-TOOL.md), not the post queue. Live provider publishing, live WhatsApp delivery, and hosted production behavior were not verified in the current QA run.

## Development

For a separate local browser preview, serve a directory containing only the
published browser assets (`sw.js` and its shell/proof files), not the
configured backend checkout. Do not include `.env`, repository metadata,
or SQLite files. Replace `/path/to/static-preview` with that directory:

```sh
python -m http.server 8080 --bind 127.0.0.1 --directory /path/to/static-preview
```

Open the app at `http://127.0.0.1:8080/` or the marketing site at `/website/`.
For local API access or the server's optional allowlisted same-origin
planner, see [backend setup](BACKEND.md). [Workspaces](CONNECT-TEAM.md)
and [provider publishing](MCP-CONNECT.md) are separate setup steps.

The [current QA report](QA-JOURNEYS-2026-12-13.md) lists the checks and limitations. Older internal reports that cite 419 tests describe a historical baseline, not the current verified result.

[Feature build status and demo evidence](docs/product/FEATURE-BUILD-STATUS.md)

## Repository layout

| Path | What it is |
| --- | --- |
| `index.html`, `app.js`, `app.css`, `sw.js` | The browser app (static, no build step) |
| `website/` | The public marketing website |
| `backend/` | Optional Express and SQLite server for workspaces, roles and provider connections |
| `whatsapp-tool/` | The separate WhatsApp Cloud API companion |
| `docs/` | Documentation index in [docs/README.md](docs/README.md): product handbook, workflows, reports and diagrams |
| `scripts/` | Workflow gate and release checks (`node scripts/workflow-gate.mjs --ci`) |

Root documents such as `BACKEND.md`, `CONNECT-TEAM.md`, `MCP-SETUP.md`, `SECURITY.md` and `CHANGELOG.md` stay in the root because the app, website and tests link to them. Older QA, audit and skills reports live in [docs/reports](docs/reports/).

## UX Design Skill

- **[UX-SKILL.md](UX-SKILL.md)**: every design change is written up as what, why, how, reason, rule and design sense. It also holds the 17 design polish tips (extracted from reel Dg2mDu4Rx75) and the required check that the UI does not look AI-generated. Read it before any UI work.

## License

OmniSocial is proprietary software, not open-source software. Copyright (c) 2026 Asad Farooq. All rights reserved. No copying, modification, distribution, self-hosting, or derivative use is permitted without prior written permission. See [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md).
