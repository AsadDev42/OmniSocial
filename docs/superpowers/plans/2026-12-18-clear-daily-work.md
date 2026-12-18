# Clear daily work: website, composer and engagement

Baseline: main 3ffe220. The owner approved applying all recommendations from the comparative UX review. This is a presentation and journey change, not new provider support.

| Slice | Entry and outcome | Failure and acceptance |
|---|---|---|
| Website | Hero → editable platform preview → exact local draft in Composer; secondary practice and capability guide remain reachable. | A keyboard/mobile visitor can find the editor, choose a preview platform, and reload the transferred draft. No-JS and reduced-motion content remains readable. |
| Compose and Queue | Start a caption, see a preview, disclose optional controls, save, return to the same post. | Invalid hidden fields can be reached; Calendar date, selected account, draft content and existing approval behavior are preserved. Ready, manual, waiting on provider and confirmed outcomes must not be conflated. |
| Accounts and engagement | Connections explain actions and supported paths; Inbox and Comments remain sibling destinations; Analytics explains the source of numbers. | An unconfigured account, expired connection, unsupported operation, an empty enabled feed and browser records are not described as the same thing. No provider state, data, permissions or sends are changed. |

Use existing shadcn controls, typography, spacing and focus styles. Flatten repeated borders where they do not identify a control or a distinct record. Do not touch logo, Calendar interior, sync, API, or storage. Test first visitor, manual publishing, failed prerequisites, keyboard, and mobile overflow. Review browser and provider results separately.

Refs: [Buffer](https://buffer.com/), [Later](https://later.com/social-media-scheduler/), [Typefully](https://typefully.com/), [Planable approvals](https://planable.io/guides/content-approvals-in-planable/), [Pallyy inbox](https://pallyy.com/help/organize-your-inbox), [Metricool Analytics](https://help.metricool.com/how-to-use-and-explore-the-analytics-tab-lmd52).

## Review checklist

- Website: preserve real first-screen proof; maintain `#try-form` and legacy practice links; test actual handoff over a same-origin route.
- Composer and Queue: verify caption, optional inputs, explicit scheduling, selected account, exact post status, local storage recovery and Calendar handoff.
- Engagement: use synthetic provider responses for no source, permission repair, empty and loaded search; verify keyboard route and exact account scope.
- UI/UX Pro Max layout review: visible focus, labelled controls, contextual status messages, and no auto-rotating motion. No design-system token changes.
- Release: strict OpenSpec, brand freeze, CSP and size budgets, automated regression checks, exact Pages assets. Live provider behavior is outside this change.
