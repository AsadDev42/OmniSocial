# OmniSocial owner build playbook

**Product:** Connect social accounts once, then manage publishing, scheduling, Inbox, analytics, team and approvals from one workspace. Preserve the existing navigation decisions and sound provider boundaries. Comments and WhatsApp are separate destinations from Inbox.

**Final design decision:** `shadcn-ui/ui` is the only component design system. Keep the approved logo, Geist, theme tokens and light/dark behavior. UI/UX Pro Max may improve layout, spacing and consistency; it does not replace or restyle the design system.

## Choose tools by job

These are the owner's references, not a claim that all packages are installed, verified, or needed for every task. Verify the exact upstream path, version, license and install behavior before adopting a new dependency. Do not execute unrelated skills.

| Work | Owner's tools and limits |
|---|---|
| Planning and building | Superpowers (`obra/superpowers`) for planning, user flow and small build steps; Get Shit Done (`gsd-build/get-shit-done`) for task breakdown and completion tracking; existing OpenSpec and route map for change contracts. The requested GSD repo is archived; use its planning practices as a reference rather than adding it to the release dependency chain. |
| Product and browser QA | Webapp Testing (`anthropics/skills`) and Playwright (`lackeyjb/playwright-skill`) for the actual user entry point, buttons, failure states and cross-screen completion. Retest at narrow and wide widths with isolated data. |
| Tooling and future native app | MCP Builder (`anthropics/skills`) for OmniSocial MCP; Skill Creator (`anthropics/skills`) only when a new skill is needed; Expo Skills (`expo/skills`) and iOS Simulator (`conorluddy/ios-simulator-skill`) only when there is a native mobile app. |
| Release security | Static Analysis, Sharp Edges, Differential Review, Variant Analysis, FP Check, Supply Chain Risk Auditor and Insecure Defaults (`trailofbits/skills`); ffuf Web Fuzzing (`jthack/ffuf_claude_skill`) for authorized isolated input/route validation when the diff changes that surface. No offensive testing or probing external providers. Record applicable checks and out-of-scope checks separately. |
| UI and motion | Frontend Design and Canvas Design (`anthropics/skills`) for interface and visuals; UI/UX Pro Max (`nextlevelbuilder/ui-ux-pro-max-skill`) for layout/spacing consistency; shadcn/ui for components; UI Animation (`mblode/agent-skills`) for restrained transitions, hover, loading, modals, toasts and micro-interactions. Keep reduced motion, speed and visible focus. |
| Visual assets and previews | Web Asset Generator (`alonw0/web-asset-generator`) for new icons/favicon/social artwork only when needed, with approved assets protected; Web Artifacts Builder (`anthropics/skills`) for prototypes/preview pages; Frontend Slides (`zarazhangrui/frontend-slides`) for presentation or pitch pages only. |
| Copy and marketing | Copywriting (`coreyhaines31/marketingskills`) for website and app copy; Content Strategy, SEO Audit, AI SEO and Programmatic SEO for the website/blog; Marketing Psychology for pricing/onboarding wording; Pricing Strategy for plans and pricing; A/B Testing for landing/onboarding variants. Use no invented data or paid service by default. |
| Video | Remotion, Remotion Captions and Remotion Maps (`remotion-dev/skills`) for product films, captions and maps; FFmpeg (`kajisho5/ffmpeg-skill`) for trimming and compression; HyperFrames (`heygen-com/hyperframes`) for HTML motion/captions; video-use (`browser-use/video-use`) for transcript-driven edits; Video Edit (`calesthio/OpenMontage`) for editing workflow; Slack GIF Creator (`anthropics/skills`) only for small GIFs. |

## Release order

1. Lock the plan, user flow, navigation map, screen list and design system before application code.
2. Build one small chunk. Keep one home per action. Every link and control must do what it says.
3. Verify the actual user journey, keyboard/mobile behavior, wrong scope, empty and error cases. Use fictional fixtures only in QA, never as claimed live results. If an API cannot do something, state it and show the best supported route.
4. Check token/password/API-key boundaries, permissions, team roles and connected-account scope. Never expose secrets in frontend code, logs, or Git. Review dependencies and changed defaults. Run the repository workflow gate and appropriate scoped tests. Do not run fuzzing against production or report unrun checks as passes.
5. Report done, remaining, and blocked. The owner authorized proceeding with available work while the hosted backend is blocked; label unavailable live tests **not verified** instead of marking them done. See the [ordered live checklist](LIVE-ACCEPTANCE-CHECKLIST.md) and [19-row register](CHUNK-ACCEPTANCE-2026-12-18.md).

## Required evidence record for each chunk

Use the [PR template](../../.github/PULL_REQUEST_TEMPLATE.md) even for a direct main update: keep the same evidence in the chunk QA Markdown. Do not mark a check passed without a test result or concrete review evidence.

| Step | Record |
|---|---|
| Before coding | Plan, user flow, navigation map, screen list and existing design system references; affected and explicitly unchanged routes and controls. |
| Skills | Which named tool was actually used, the result it produced and where to find the evidence. Applicability is not installation; installation is not use. |
| Product | Exact entry point and action, success/failure/reload evidence and the device/theme used when relevant. Record duplicate, dead or misleading controls rather than treating screenshots as proof. |
| Defensive security | Map Static Analysis, Sharp Edges, Differential Review, Variant Analysis, FP Check, Supply Chain Risk Auditor and Insecure Defaults to evidence or a reason they do not apply. Review credential locations/logging, role and workspace boundaries, connection scope and defaults. Use controlled local allow/deny and input-contract tests, no offensive or external-provider probing. |
| Release | Exact commit, automated test results, product QA, and separate done/remaining/blocked notes. Distinguish synthetic, browser-local, and connected-provider evidence. |

The **Change secret hygiene** GitHub Actions job checks added lines in each introduced commit on PRs and pushes to main against the existing repository credential patterns; it does not print matching values. This is a limited detector, not a substitute for review, preventive push protection, or rotation if a credential is exposed. Documentation-only changes still receive this check. Dependency review is required if manifests, lockfiles or upstream tooling change.

First application: [owner workflow and release evidence plan](../superpowers/plans/2026-12-18-owner-release-evidence.md). No product/UI changes, new package installations, or connected-provider checks are implied by this workflow update.
